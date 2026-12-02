import React, { useEffect, useState } from 'react';
import {
  Layers,
  Shirt,
  PenTool,
  Scissors,
  Grid,
  Palette,
  Camera,
  UserCheck,
  Sparkles,
  BookOpen,
  Award,
  Film,
  TrendingUp,
  ClipboardList,
  Leaf,
  Store,
  Check,
  Send,
  LifeBuoy,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUBSCRIPTION_PLANS } from '../data/fashionCatalog';
import { listOwnedDocs, newId, saveOwnedDoc } from '../services/firestoreService';
import type { SupportTicketDoc } from '../types/fashion';
import type { PublicRoute } from '../components/PublicNavbar';

const STUDIO_DIRECTORY = [
  { title: 'Fashion Collection Generator', tab: 'collections', icon: Layers, desc: 'Prompt-to-collection concepts, stories, mood boards, palettes, and line items.' },
  { title: 'AI Clothing Designer', tab: 'designer', icon: Shirt, desc: '20+ garment types with silhouette, neckline, sleeve, fabric & targeted edits.' },
  { title: 'AI Fashion Sketch Generator', tab: 'designer', icon: PenTool, desc: 'Technical flat sketches, front/back/side drawings & SVG/PNG/PDF exports.' },
  { title: 'AI Sewing Pattern & Tech Studio', tab: 'patterns', icon: Scissors, desc: 'Calibrated XXS–XXL & custom body measurements, seam allowances, grading & BOM.' },
  { title: 'AI Textile & Fabric Designer', tab: 'textiles', icon: Grid, desc: 'Seamless repeatable tile patterns (grid, half-drop, brick, mirror) & swatches.' },
  { title: 'AI Fabric Recommendation Engine', tab: 'textiles', icon: Leaf, desc: 'Comfort, durability, breathability, stretch & estimated wholesale cost ranges.' },
  { title: 'AI Color Studio', tab: 'textiles', icon: Palette, desc: 'HEX, RGB, HSL palette generator & multimodal image color extraction.' },
  { title: 'AI Product Mockup & Photography', tab: 'lookbooks', icon: Camera, desc: 'Flat-lay, hanging, editorial & e-commerce presentation framing.' },
  { title: 'AI Virtual Model Generator', tab: 'models', icon: UserCheck, desc: 'Adult-only (18+) inclusive virtual models with lighting & pose styling.' },
  { title: 'AI Virtual Try-On', tab: 'models', icon: Sparkles, desc: 'Consent-verified visual try-on previews with instant private photo deletion.' },
  { title: 'AI Hairstyle & Makeup Designer', tab: 'models', icon: Sparkles, desc: 'Editorial beauty & jewelry coordination paired with virtual models.' },
  { title: 'AI Lookbook & Catalog Creator', tab: 'lookbooks', icon: BookOpen, desc: 'Multi-page editable lookbooks with real jsPDF export.' },
  { title: 'AI Branding Studio', tab: 'lookbooks', icon: Award, desc: 'Brand story, logo emblem SVG, hang tags & packaging with trademark notices.' },
  { title: 'AI Runway & Fashion Video', tab: 'business', icon: Film, desc: 'Show choreography plans & external video provider status checks.' },
  { title: 'AI Personal Stylist', tab: 'business', icon: Sparkles, desc: 'Conversational outfit coordination using occasion & wardrobe context.' },
  { title: 'AI Fashion Trend Analyzer', tab: 'business', icon: TrendingUp, desc: 'Directional trend summaries with transparent uncertainty labels.' },
  { title: 'AI Production & Sustainability', tab: 'business', icon: ClipboardList, desc: 'Editable BOM, QC checklist, timeline & transparent carbon assumptions.' },
  { title: 'Fashion E-Commerce Builder', tab: 'business', icon: Store, desc: 'Product SKUs, variants & Shopify/WooCommerce configuration status.' },
];

export function ExplorePage({ onNavigate }: { onNavigate: (route: PublicRoute, studioTab?: string) => void }) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="space-y-2 border-b border-white/10 pb-6">
        <p className="text-xs font-mono uppercase tracking-widest text-[#00D4FF]">Complete Platform</p>
        <h1 className="text-3xl font-display font-bold">Explore All 18 Fashion Verse AI Studios</h1>
        <p className="text-sm text-slate-400 max-w-2xl">
          Every studio connects directly to your Firestore workspace and server-side Gemini AI engine.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {STUDIO_DIRECTORY.map((tool, i) => {
          const Icon = tool.icon;
          return (
            <button
              key={tool.title}
              type="button"
              onClick={() => onNavigate('studio', tool.tab)}
              className="text-left rounded-2xl border border-white/10 bg-[#0B1B4B]/50 hover:border-[#00D4FF]/60 p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-lg bg-[#8A2BE2]/20 border border-[#8A2BE2]/40 flex items-center justify-center text-[#A855F7]">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono text-xs text-slate-500">{String(i + 1).padStart(2, '0')}</span>
                </div>
                <h2 className="font-display font-bold text-base text-white">{tool.title}</h2>
                <p className="text-xs text-slate-400 leading-relaxed">{tool.desc}</p>
              </div>
              <span className="text-xs font-semibold text-[#F4B400] inline-flex items-center gap-1">
                Open Studio <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PricingPage({ onNavigate }: { onNavigate: (route: PublicRoute, studioTab?: string) => void }) {
  const { user, userProfile, providerStatus, apiFetch, notify } = useApp();
  const [annual, setAnnual] = useState(true);
  const [checkingTier, setCheckingTier] = useState<string | null>(null);

  const handleSelectPlan = async (tier: string) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    setCheckingTier(tier);
    try {
      const res = await apiFetch<{ configured: boolean; message: string }>('/api/billing/checkout', {
        method: 'POST',
        body: JSON.stringify({ planTier: tier, billingCycle: annual ? 'annual' : 'monthly' }),
      });
      notify(res.configured ? 'success' : 'info', res.message);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Checkout check failed.');
    } finally {
      setCheckingTier(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <p className="text-xs font-mono uppercase tracking-widest text-[#F4B400]">Subscription Architecture</p>
        <h1 className="text-3xl sm:text-4xl font-display font-bold">Plans & AI Credit Allocations</h1>
        <div className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B1B4B] p-1">
          <button
            type="button"
            onClick={() => setAnnual(false)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${!annual ? 'bg-[#8A2BE2] text-white' : 'text-slate-400'}`}
          >
            Monthly Billing
          </button>
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer ${annual ? 'bg-[#F4B400] text-[#060D24]' : 'text-slate-400'}`}
          >
            Annual Billing (Save 20%)
          </button>
        </div>
        {!providerStatus?.stripe.configured && (
          <div className="rounded-xl border border-[#00D4FF]/30 bg-[#0B1B4B]/70 px-4 py-3 text-xs text-slate-300">
            Payment provider status: <strong className="text-[#00D4FF]">Stripe credentials not yet configured</strong> on server. New accounts start on the Free tier with 25 AI credits; paid checkouts require <code>STRIPE_SECRET_KEY</code> and <code>STRIPE_WEBHOOK_SECRET</code>.
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const price = annual ? plan.annualMonthlyUsd : plan.monthlyUsd;
          const isCurrent = userProfile?.planTier === plan.tier;
          return (
            <div
              key={plan.tier}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 ${
                plan.tier === 'professional' ? 'border-[#F4B400] bg-[#0B1B4B]' : 'border-white/10 bg-[#0B1B4B]/50'
              }`}
            >
              <div className="space-y-3">
                <div className="text-xs text-slate-400">{plan.audience}</div>
                <h2 className="font-display font-bold text-xl">{plan.name}</h2>
                <div className="text-3xl font-display font-bold font-mono tabular-nums">
                  ${price}
                  <span className="text-xs font-sans text-slate-400 font-normal"> / mo</span>
                </div>
                <div className="text-xs font-mono text-[#00D4FF] tabular-nums">
                  {plan.monthlyCredits.toLocaleString()} credits / mo
                </div>
                <div className="text-xs text-slate-400 space-y-1 pt-2 border-t border-white/10">
                  <div>Projects: <span className="text-white">{plan.maxSavedProjects}</span></div>
                  <div>Export: <span className="text-white">{plan.exportRes}</span></div>
                  <div>Seats: <span className="text-white">{plan.teamSeats}</span></div>
                </div>
                <ul className="space-y-2 pt-2 border-t border-white/10">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="w-3.5 h-3.5 text-[#F4B400] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled={isCurrent || checkingTier === plan.tier}
                onClick={() => handleSelectPlan(plan.tier)}
                className={`w-full py-2.5 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-60 ${
                  isCurrent
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
                    : plan.tier === 'professional'
                    ? 'bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24]'
                    : 'border border-white/20 text-white hover:border-[#00D4FF]'
                }`}
              >
                {isCurrent ? 'Current Plan' : checkingTier === plan.tier ? 'Checking...' : `Select ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function HelpCenterPage({ onNavigate }: { onNavigate: (route: PublicRoute) => void }) {
  const { user, notify } = useApp();
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiReply, setAiReply] = useState<{ text: string; escalate: boolean } | null>(null);
  const [asking, setAsking] = useState(false);

  const [tickets, setTickets] = useState<SupportTicketDoc[]>([]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState<SupportTicketDoc['category']>('technical');
  const [priority, setPriority] = useState<SupportTicketDoc['priority']>('medium');
  const [ticketMsg, setTicketMsg] = useState('');
  const [creatingTicket, setCreatingTicket] = useState(false);

  const loadTickets = async () => {
    if (!user) return;
    try {
      const list = await listOwnedDocs<SupportTicketDoc>('supportTickets', user.uid, 20);
      setTickets(list);
    } catch {
      setTickets([]);
    }
  };

  useEffect(() => {
    void loadTickets();
  }, [user?.uid]);

  const askSupportAi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuestion.trim()) return;
    setAsking(true);
    try {
      const res = await fetch('/api/ai/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: aiQuestion.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Support AI unavailable.');
      setAiReply({ text: data.reply, escalate: Boolean(data.suggestEscalation) });
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to reach Help Assistant.');
    } finally {
      setAsking(false);
    }
  };

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onNavigate('auth');
      return;
    }
    setCreatingTicket(true);
    try {
      await saveOwnedDoc('supportTickets', newId('tkt'), {
        ownerId: user.uid,
        subject: subject.trim().slice(0, 160),
        category,
        priority,
        status: 'open',
        messages: [{ sender: 'user', text: ticketMsg.trim().slice(0, 1000), at: new Date().toISOString() }],
      });
      notify('success', 'Support ticket opened.');
      setSubject('');
      setTicketMsg('');
      await loadTickets();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not open support ticket.');
    } finally {
      setCreatingTicket(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="border-b border-white/10 pb-6">
        <p className="text-xs font-mono uppercase tracking-widest text-[#00D4FF]">Tutorials & Support</p>
        <h1 className="text-3xl font-display font-bold mt-1">Help Center & Documentation</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { title: 'Collection & Garment Prompting', body: 'Combine garment type, silhouette, season, fabric GSM, and target palette for structured AI outputs.' },
          { title: 'Calibrated Sewing Patterns', body: 'Always verify XXS–XXL or custom measurements, seam allowance (mm), and run a physical muslin fitting before production.' },
          { title: 'Try-On Privacy & Consent', body: 'Virtual try-on uploads require explicit consent, stay private per user ID, and can be deleted instantaneously.' },
        ].map((tut) => (
          <div key={tut.title} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-5 space-y-2">
            <h2 className="font-display font-bold text-base text-white">{tut.title}</h2>
            <p className="text-xs text-slate-300 leading-relaxed">{tut.body}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#8A2BE2]/40 bg-[#0B1B4B]/60 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-[#00D4FF]" />
            <h2 className="font-display font-bold text-xl">AI Support Assistant</h2>
          </div>
          <p className="text-xs text-slate-300">
            Grounded in Fashion Verse AI documentation. Escalates billing, account, safety, or bug reports to human support.
          </p>
          <form onSubmit={askSupportAi} className="flex gap-2">
            <input
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Ask about credits, pattern exports, teams, or privacy..."
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              disabled={asking}
              className="px-4 py-2.5 rounded-lg bg-[#00D4FF] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {asking ? 'Asking...' : 'Ask'}
            </button>
          </form>
          {aiReply && (
            <div className="rounded-xl border border-white/10 bg-[#060D24]/90 p-4 space-y-2">
              <p className="text-xs text-slate-200 whitespace-pre-line leading-relaxed">{aiReply.text}</p>
              {aiReply.escalate && (
                <div className="text-xs text-[#F4B400] font-semibold">
                  Escalation recommended: please open a human support ticket on the right.
                </div>
              )}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6 space-y-4">
          <h2 className="font-display font-bold text-xl">Open Human Support Ticket</h2>
          <form onSubmit={submitTicket} className="space-y-3">
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket subject"
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SupportTicketDoc['category'])}
                className="px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
              >
                <option value="technical">Technical</option>
                <option value="billing">Billing</option>
                <option value="account">Account</option>
                <option value="safety">Safety</option>
                <option value="general">General</option>
              </select>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as SupportTicketDoc['priority'])}
                className="px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
              >
                <option value="low">Low Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="high">High Priority</option>
              </select>
            </div>
            <textarea
              required
              rows={3}
              value={ticketMsg}
              onChange={(e) => setTicketMsg(e.target.value)}
              placeholder="Describe the issue..."
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
            />
            <button
              type="submit"
              disabled={creatingTicket}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {user ? (creatingTicket ? 'Submitting...' : 'Submit Ticket') : 'Sign In to Submit Ticket'}
            </button>
          </form>

          {tickets.length > 0 && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <div className="text-xs font-semibold text-slate-300">Your Support Tickets</div>
              {tickets.map((t) => (
                <div key={t.id} className="rounded-lg border border-white/10 bg-[#060D24] p-3 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-white">{t.subject}</div>
                    <div className="text-slate-400">{t.category} · {t.priority}</div>
                  </div>
                  <span className="font-mono uppercase text-[#00D4FF]">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <p className="text-xs font-mono uppercase tracking-widest text-[#F4B400]">About Fashion Verse AI</p>
      <h1 className="text-3xl font-display font-bold">Bridging Creative Direction and Apparel Engineering</h1>
      <p className="text-sm text-slate-300 leading-relaxed">
        Fashion Verse AI unifies concept ideation, garment illustration, technical flat drafting, calibrated sewing block math, seamless textile engineering, virtual presentation, lookbook publishing, and manufacturing planning inside one secure workspace.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
        <div className="rounded-xl border border-white/10 bg-[#0B1B4B]/50 p-5 space-y-2">
          <h2 className="font-display font-bold text-base text-white">Engineering Honesty</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            We clearly separate visual concepts from production-verified specifications, label cost and sustainability assumptions transparently, and never simulate completed renders.
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0B1B4B]/50 p-5 space-y-2">
          <h2 className="font-display font-bold text-base text-white">Creator Privacy First</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your unpublished collections, brand kits, and uploaded photos remain private by default, backed by strict database rules and instant deletion controls.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { notify } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Enterprise & Studio Licensing');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [refId, setRefId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, topic, message }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send inquiry.');
      setRefId(data.referenceId);
      setName('');
      setEmail('');
      setMessage('');
      notify('success', `Inquiry received (Ref: ${data.referenceId}).`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Submission error.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 space-y-6">
      <div>
        <p className="text-xs font-mono uppercase tracking-widest text-[#00D4FF]">Contact</p>
        <h1 className="text-3xl font-display font-bold mt-1">Get in Touch</h1>
        <p className="text-sm text-slate-400 mt-1">Enterprise licensing, atelier onboarding, or partnership inquiries.</p>
      </div>
      {refId && (
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          Inquiry logged cleanly. Reference ID: <span className="font-mono font-bold">{refId}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Full Name</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Work Email</label>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-slate-300 mb-1">Topic</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white">
            <option>Enterprise & Studio Licensing</option>
            <option>Partnerships & Textile Mills</option>
            <option>Press & Media</option>
            <option>Privacy & Data Request</option>
          </select>
        </div>
        <div>
          <label className="block text-xs text-slate-300 mb-1">Message</label>
          <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white" />
        </div>
        <button type="submit" disabled={sending} className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer disabled:opacity-50">
          {sending ? 'Sending...' : 'Send Message'}
        </button>
      </form>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-5 text-sm text-slate-300 leading-relaxed">
      <h1 className="text-3xl font-display font-bold text-white">Privacy Policy</h1>
      <p>Fashion Verse AI isolates private designs, user emails, credit ledgers, and uploaded photographs per authenticated user ID.</p>
      <p>Uploaded personal photos for Virtual Try-On require explicit user consent prior to upload, are stored privately outside public static directories, and can be permanently deleted from the studio or Account Settings at any time.</p>
      <p>We never store raw payment card numbers; payment processing requires an external PCI-compliant provider such as Stripe.</p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 space-y-5 text-sm text-slate-300 leading-relaxed">
      <h1 className="text-3xl font-display font-bold text-white">Terms of Service</h1>
      <p>All AI-generated garment designs, sewing pattern drafts, fabric estimates, and logo concepts are provided as design aids. Sewing patterns must undergo physical sample fitting before manufacturing, and brand logos require independent trademark clearance prior to commercial filing.</p>
      <p>Users are prohibited from uploading unauthorized imagery or generating non-adult (under 18) virtual model depictions.</p>
    </div>
  );
}

export function AuthPage({ onSuccess }: { onSuccess: () => void }) {
  const { signInWithGoogle, user } = useApp();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) onSuccess();
  }, [user, onSuccess]);

  const handleGoogle = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch {
      // handled by toast
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full rounded-2xl border border-white/15 bg-[#0B1B4B]/75 p-8 space-y-6 backdrop-blur-xl">
        <div className="space-y-2 text-center">
          <div className="w-11 h-11 rounded-xl bg-[#8A2BE2]/25 border border-[#8A2BE2]/50 flex items-center justify-center mx-auto text-[#F4B400]">
            <Shield className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-display font-bold text-white">Sign In to Fashion Verse AI</h1>
          <p className="text-xs text-slate-400">
            Access your saved collections, 25 Free signup AI credits, pattern CAD studio, and private file vault.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm hover:brightness-105 cursor-pointer disabled:opacity-50"
        >
          {loading ? 'Connecting Google Account...' : 'Continue with Google Sign-In'}
        </button>

        <p className="text-xs text-slate-400 text-center leading-relaxed">
          Google Sign-In is configured as the active authentication provider for this workspace. Additional OAuth providers (Apple, Microsoft, or Email/Password) can be enabled in Firebase Console.
        </p>
      </div>
    </div>
  );
}
