import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { requireAuth, requireAdmin, type AuthRequest } from './src/server/firebaseAdmin.ts';
import { generateStructuredJson, generateTextResponse, AI_SCHEMAS } from './src/server/aiService.ts';

dotenv.config();

const PORT = 3000;
const UPLOAD_ROOT = path.resolve(process.cwd(), 'storage', 'uploads');
const CONTACT_LOG = path.resolve(process.cwd(), 'storage', 'contact_inquiries.json');
fs.mkdirSync(UPLOAD_ROOT, { recursive: true });

// Simple sliding-window rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests: number, windowMs: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'unknown'}:${(req as AuthRequest).user?.uid || 'anon'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait briefly before retrying.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

// Magic-byte verification for uploaded files
function detectFileType(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 4) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  const textSample = buf.subarray(0, 2048).toString('utf8').trim();
  if (textSample.startsWith('<svg') || (textSample.startsWith('<?xml') && textSample.includes('<svg'))) {
    const fullSvg = buf.toString('utf8');
    if (/<script|on\w+\s*=|javascript:/i.test(fullSvg)) {
      return null; // Reject unsafe SVG
    }
    return { ext: 'svg', mime: 'image/svg+xml' };
  }
  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

function resolveSafeUploadPath(uid: string, filename: string): string | null {
  if (!SAFE_ID_RE.test(uid) || !/^[a-zA-Z0-9_-]+\.(png|jpg|webp|pdf|svg)$/.test(filename)) {
    return null;
  }
  const userDir = path.resolve(UPLOAD_ROOT, uid);
  const fullPath = path.resolve(userDir, filename);
  if (!fullPath.startsWith(userDir + path.sep)) return null;
  return fullPath;
}

const TOOL_CREDITS: Record<string, number> = {
  collection: 4,
  garment: 2,
  pattern: 3,
  textile: 2,
  color: 1,
  virtual_model: 2,
  try_on: 3,
  lookbook: 3,
  branding: 2,
  photography_mockup: 2,
  trend: 2,
  production: 2,
  stylist: 1,
  support_assistant: 0,
};

const MINOR_SAFETY_RE = /\b(child|kid|toddler|baby|minor|underage|teenager|young girl|young boy)\b/i;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fashion-verse-ai', timestamp: new Date().toISOString() });
  });

  app.get('/api/providers/status', (_req, res) => {
    res.json({
      gemini: {
        configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
        model: 'gemini-4-hydrogen',
      },
      stripe: {
        configured: Boolean(process.env.STRIPE_SECRET_KEY),
        webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
      },
      shopify: {
        configured: Boolean(process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET),
      },
      woocommerce: {
        configured: Boolean(process.env.WOOCOMMERCE_CONSUMER_KEY && process.env.WOOCOMMERCE_CONSUMER_SECRET),
      },
      videoRendering: {
        configured: false,
        note: 'Connect an external video rendering provider (e.g. Gemini Omni Flash / Runway) to render live MP4 runway clips.',
      },
    });
  });

  // Public contact inquiry route with Zod validation
  const contactSchema = z.object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    topic: z.string().trim().min(2).max(100),
    message: z.string().trim().min(10).max(2000),
  });

  app.post('/api/contact', rateLimit(15, 60_000), (req, res) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all contact fields with a valid email address.' });
      return;
    }
    const entry = {
      id: `inq_${crypto.randomUUID().slice(0, 8)}`,
      ...parsed.data,
      createdAt: new Date().toISOString(),
    };
    try {
      const existing = fs.existsSync(CONTACT_LOG)
        ? (JSON.parse(fs.readFileSync(CONTACT_LOG, 'utf8')) as unknown[])
        : [];
      existing.unshift(entry);
      fs.writeFileSync(CONTACT_LOG, JSON.stringify(existing.slice(0, 200), null, 2));
      res.status(201).json({ ok: true, referenceId: entry.id });
    } catch (err) {
      console.error('Contact save error:', err);
      res.status(500).json({ error: 'Failed to store contact inquiry.' });
    }
  });

  // Secure File Upload & Retrieval (Private per user UID, magic-byte checked)
  app.post('/api/uploads', requireAuth, rateLimit(30, 60_000), upload.single('file'), (req: AuthRequest, res) => {
    const uid = req.user?.uid;
    if (!uid || !SAFE_ID_RE.test(uid)) {
      res.status(401).json({ error: 'Invalid user identifier.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file attached.' });
      return;
    }
    const detected = detectFileType(req.file.buffer);
    if (!detected) {
      res.status(400).json({ error: 'Unsupported or unsafe file content. Allowed: PNG, JPG, WEBP, PDF, safe SVG.' });
      return;
    }
    const purpose = String(req.body?.purpose || 'reference');
    const consentConfirmed = req.body?.consentConfirmed === 'true' || req.body?.consentConfirmed === true;
    if ((purpose === 'model_photo' || purpose === 'garment_photo') && !consentConfirmed) {
      res.status(400).json({ error: 'Explicit image usage consent is required before uploading model or garment photos.' });
      return;
    }

    const fileId = `${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}.${detected.ext}`;
    const userDir = path.resolve(UPLOAD_ROOT, uid);
    fs.mkdirSync(userDir, { recursive: true });
    const fullPath = resolveSafeUploadPath(uid, fileId);
    if (!fullPath) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    fs.writeFileSync(fullPath, req.file.buffer);
    res.status(201).json({
      fileId,
      mimeType: detected.mime,
      sizeBytes: req.file.buffer.length,
      purpose,
      url: `/api/uploads/${uid}/${fileId}`,
    });
  });

  app.get('/api/uploads/:uid/:fileId', requireAuth, (req: AuthRequest, res) => {
    const uid = String(req.params.uid || '');
    const fileId = String(req.params.fileId || '');
    if (req.user?.uid !== uid) {
      res.status(403).json({ error: 'Access denied to private file.' });
      return;
    }
    const fullPath = resolveSafeUploadPath(uid, fileId);
    if (!fullPath || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(fullPath);
  });

  app.delete('/api/uploads/:uid/:fileId', requireAuth, (req: AuthRequest, res) => {
    const uid = String(req.params.uid || '');
    const fileId = String(req.params.fileId || '');
    if (req.user?.uid !== uid) {
      res.status(403).json({ error: 'Access denied.' });
      return;
    }
    const fullPath = resolveSafeUploadPath(uid, fileId);
    if (!fullPath || !fs.existsSync(fullPath)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    fs.unlinkSync(fullPath);
    res.json({ deleted: true, fileId });
  });

  // Centralized AI Generation Route
  const aiGenSchema = z.object({
    tool: z.enum([
      'collection',
      'garment',
      'pattern',
      'textile',
      'color',
      'virtual_model',
      'try_on',
      'lookbook',
      'branding',
      'photography_mockup',
      'trend',
      'production',
    ]),
    prompt: z.string().trim().min(3).max(2000),
    options: z.record(z.string(), z.unknown()).optional(),
    uploadFileId: z.string().max(100).optional(),
  });

  app.post('/api/ai/generate', requireAuth, rateLimit(40, 60_000), async (req: AuthRequest, res) => {
    const parsed = aiGenSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid AI generation payload.', issues: parsed.error.issues });
      return;
    }

    const { tool, prompt, options = {}, uploadFileId } = parsed.data;
    const uid = req.user!.uid;

    // Safeguard against underage virtual model generation
    if ((tool === 'virtual_model' || tool === 'try_on') && MINOR_SAFETY_RE.test(prompt)) {
      res.status(400).json({ error: 'Virtual models and try-on previews are restricted to adult (18+) fashion presentations.' });
      return;
    }

    let imagePart: { data: string; mimeType: string } | undefined;
    if (uploadFileId) {
      const fullPath = resolveSafeUploadPath(uid, uploadFileId);
      if (fullPath && fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        const det = detectFileType(buf);
        if (det && det.mime.startsWith('image/') && det.mime !== 'image/svg+xml') {
          imagePart = { data: buf.toString('base64'), mimeType: det.mime };
        }
      }
    }

    const startedAt = Date.now();
    try {
      let data: unknown;
      const optJson = JSON.stringify(options);

      if (tool === 'collection') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are Fashion Verse AI Creative Director. Generate cohesive, commercially realistic fashion collection concepts, stories, HEX color palettes, fabrics, and 6-8 distinct items covering garments, footwear, bags, and accessories. Do not fabricate supplier certifications.',
          prompt: `Create a fashion collection from this brief: ${prompt}\nConfiguration: ${optJson}`,
          schema: AI_SCHEMAS.collection,
          imagePart,
        });
      } else if (tool === 'garment') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are Fashion Verse AI Senior Garment Designer. Generate exact garment specs, fabric recommendations, stitching details, construction notes, and 3 valid 6-digit HEX colors (#RRGGBB). If editing an existing spec, preserve unaffected attributes.',
          prompt: `Design or refine garment: ${prompt}\nControls: ${optJson}`,
          schema: AI_SCHEMAS.garment,
          imagePart,
        });
      } else if (tool === 'pattern') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are a Technical Apparel Patternmaker. Generate realistic pattern pieces with realistic widthCm/heightCm for the requested size, BOM items, stitching steps, and fabric consumption estimate in meters. Always emphasize physical muslin fitting.',
          prompt: `Draft technical pattern & BOM for: ${prompt}\nMeasurements & Options: ${optJson}`,
          schema: AI_SCHEMAS.pattern,
        });
      } else if (tool === 'textile') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are a Textile Engineer. Describe seamless repeat textile artwork, 4 valid 6-digit HEX colors, care guidelines, and honest sustainability considerations without claiming unverified certifications.',
          prompt: `Generate textile pattern concept: ${prompt}\nOptions: ${optJson}`,
          schema: AI_SCHEMAS.textile,
          imagePart,
        });
      } else if (tool === 'color') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are a Fashion Colorist. Extract or generate 5 harmonious 6-digit HEX colors (#RRGGBB), descriptive names, color roles, and Pantone-style reference notes (labeled as approximate reference suggestions).',
          prompt: `Generate or extract color palette: ${prompt}\nOptions: ${optJson}`,
          schema: AI_SCHEMAS.colorPalette,
          imagePart,
        });
      } else if (tool === 'lookbook') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are an Editorial Fashion Art Director. Create a 5-page fashion lookbook plan (cover, manifesto, look, materials, linesheet) with crisp headings, editorial copy, and valid 6-digit HEX accent colors.',
          prompt: `Create lookbook pages for: ${prompt}\nOptions: ${optJson}`,
          schema: AI_SCHEMAS.lookbook,
        });
      } else if (tool === 'branding') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are a Luxury Fashion Brand Strategist. Create original brand identity concepts, story, typography pairing, 4 valid HEX colors, and packaging/hang-tag recommendations.',
          prompt: `Create brand identity kit for: ${prompt}\nOptions: ${optJson}`,
          schema: AI_SCHEMAS.brandKit,
        });
      } else if (tool === 'trend') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are a Fashion Market Strategist. Analyze user-provided context honestly. Explicitly state uncertainty Notice that forecasts are qualitative directional signals rather than live scraped sales feeds. Never invent fake scrape percentages.',
          prompt: `Analyze fashion market direction: ${prompt}\nContext: ${optJson}`,
          schema: AI_SCHEMAS.trend,
        });
      } else if (tool === 'production') {
        data = await generateStructuredJson({
          systemInstruction:
            'You are an Apparel Production Planner & Sustainability Advisor. Provide realistic BOM estimates, timeline in weeks, QC checklist, and transparent carbon/material assumptions clearly labeled as estimates requiring supplier quotation.',
          prompt: `Create production & sustainability plan: ${prompt}\nParameters: ${optJson}`,
          schema: AI_SCHEMAS.production,
        });
      } else {
        const text = await generateTextResponse({
          systemInstruction:
            'You are Fashion Verse AI Visual Styling & Photography Director. Provide concise, actionable studio styling, lighting, composition, and visual-only preview notes (strictly adult 18+ presentation, noting visual try-on is not physical fit prediction).',
          prompt: `Tool (${tool}): ${prompt}\nOptions: ${optJson}`,
          imagePart,
        });
        data = { analysis: text };
      }

      res.json({
        ok: true,
        tool,
        model: 'gemini-4-hydrogen',
        provider: 'Google Gemini API',
        creditCost: TOOL_CREDITS[tool] ?? 1,
        latencyMs: Date.now() - startedAt,
        data,
      });
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      const message = err instanceof Error ? err.message : 'AI generation failed.';
      console.error(`AI generation error (${tool}):`, err);
      if (code === 'AI_PROVIDER_NOT_CONFIGURED') {
        res.status(503).json({
          error: 'Gemini AI provider is not configured on this server. Add GEMINI_API_KEY in Secrets to run live AI generations.',
          code,
        });
        return;
      }
      res.status(502).json({ error: message, code: 'AI_UPSTREAM_ERROR' });
    }
  });

  // Personal Stylist & Documentation-Grounded Support Assistant
  app.post('/api/ai/stylist', requireAuth, rateLimit(30, 60_000), async (req: AuthRequest, res) => {
    const schema = z.object({
      message: z.string().trim().min(2).max(1500),
      occasion: z.string().max(100).optional(),
      season: z.string().max(60).optional(),
      wardrobeContext: z.string().max(1000).optional(),
      uploadFileId: z.string().max(100).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a styling question.' });
      return;
    }

    let imagePart: { data: string; mimeType: string } | undefined;
    if (parsed.data.uploadFileId) {
      const fullPath = resolveSafeUploadPath(req.user!.uid, parsed.data.uploadFileId);
      if (fullPath && fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        const det = detectFileType(buf);
        if (det && det.mime.startsWith('image/') && det.mime !== 'image/svg+xml') {
          imagePart = { data: buf.toString('base64'), mimeType: det.mime };
        }
      }
    }

    try {
      const reply = await generateTextResponse({
        systemInstruction:
          'You are Fashion Verse AI Personal Stylist. Suggest complete coordinated outfits (top, bottom/dress, outerwear, footwear, accessories, color balance, and fabric pairing) tailored to occasion, season, and saved wardrobe pieces.',
        prompt: `Occasion: ${parsed.data.occasion || 'General'}\nSeason: ${parsed.data.season || 'All-season'}\nWardrobe Context: ${parsed.data.wardrobeContext || 'None'}\nQuestion: ${parsed.data.message}`,
        imagePart,
      });
      res.json({ ok: true, reply, creditCost: 1, model: 'gemini-4-hydrogen' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Stylist unavailable.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/ai/support', rateLimit(20, 60_000), async (req, res) => {
    const schema = z.object({ message: z.string().trim().min(2).max(1000) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a support question.' });
      return;
    }
    const needsEscalation = /\b(refund|charge|billing|invoice|hacked|delete account|bug|broken|error|safety|abuse|gdpr)\b/i.test(
      parsed.data.message
    );
    try {
      const reply = await generateTextResponse({
        systemInstruction:
          'You are Fashion Verse AI Help Assistant. Answer strictly based on Fashion Verse AI capabilities: 5 subscription tiers (Free 25 credits, Starter, Professional, Fashion Studio, Enterprise), Studio tools (Collection Generator, Clothing Designer, Sewing Pattern Tech Studio requiring physical fitting, Textile Studio, Color Studio, Adult-only Virtual Try-On with instant photo delete, Lookbooks PDF, Branding Studio, Production Planner), Google Sign-In auth, and Firestore persistence. If the issue involves billing disputes, refunds, account deletion, safety reports, or technical bugs, clearly recommend opening a human support ticket.',
        prompt: parsed.data.message,
      });
      res.json({ ok: true, reply, suggestEscalation: needsEscalation });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Support AI unavailable.';
      res.status(502).json({ error: message });
    }
  });

  // Billing Checkout & Webhook verification (never fake confirmations)
  app.post('/api/billing/checkout', requireAuth, (req: AuthRequest, res) => {
    const { planTier, billingCycle } = req.body || {};
    if (!process.env.STRIPE_SECRET_KEY) {
      res.json({
        configured: false,
        planTier,
        billingCycle,
        message:
          'Stripe billing provider is not yet configured on this server (STRIPE_SECRET_KEY missing). Configure Stripe credentials and STRIPE_WEBHOOK_SECRET in server environment variables to process real card checkouts.',
      });
      return;
    }
    res.json({
      configured: true,
      message: 'Stripe key detected. Connect Stripe SDK price IDs to issue live Checkout URLs.',
    });
  });

  app.post('/api/webhooks/stripe', (req, res) => {
    const sig = req.headers['stripe-signature'];
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) {
      res.status(503).json({ error: 'STRIPE_WEBHOOK_SECRET not configured.' });
      return;
    }
    if (!sig || typeof sig !== 'string') {
      res.status(400).json({ error: 'Missing Stripe signature.' });
      return;
    }
    const expected = crypto.createHmac('sha256', secret).update(JSON.stringify(req.body)).digest('hex');
    if (!sig.includes(expected)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }
    res.json({ received: true });
  });

  // Admin verification check route
  app.get('/api/admin/verify', requireAuth, requireAdmin, (req: AuthRequest, res) => {
    res.json({ admin: true, email: req.user?.email, uid: req.user?.uid });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fashion Verse AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Fashion Verse AI server:', err);
  process.exit(1);
});
