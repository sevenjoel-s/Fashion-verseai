import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Layers,
  Scissors,
  Palette,
  Sparkles,
  UserCheck,
  BookOpen,
  ShoppingBag,
  ChevronDown,
  Check,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FASHION_CATEGORIES, SUBSCRIPTION_PLANS } from '../data/fashionCatalog';
import { buildGarmentIllustrationSvg, buildSeamlessTextileTileSvg } from '../lib/fashionSvg';
import {
  listCommunityPosts,
  listMarketplaceItems,
  listPublicCollections,
} from '../services/firestoreService';
import type { CommunityPostDoc, FashionCollection, MarketplaceItemDoc } from '../types/fashion';
import type { PublicRoute } from '../components/PublicNavbar';

const FAQ_ITEMS = [
  {
    q: 'Are generated sewing patterns ready for factory cutting immediately?',
    a: 'No AI graphic alone is a verified manufacturing pattern. Our Sewing Pattern & Tech Studio computes calibrated piece dimensions, seam allowances, grainlines, and grading rules, and requires a physical muslin fitting and patternmaker sign-off prior to bulk production.',
  },
  {
    q: 'How are uploaded personal photos and private designs protected?',
    a: 'Private designs remain strictly owner-isolated in Firestore. Uploaded photos are stored privately per authenticated user ID with magic-byte verification, explicit consent confirmation, and one-click permanent deletion.',
  },
  {
    q: 'How do AI credits and the five subscription plans work?',
    a: 'Every new account receives 25 Free AI credits on signup. Credits are reconciled per completed AI generation job on the backend, with transparent debit logs in your workspace ledger.',
  },
  {
    q: 'Can teams collaborate with role-based permissions?',
    a: 'Yes. Create a team workspace and assign Owner, Administrator, Designer, Editor, Reviewer, or Viewer roles with recorded audit logs.',
  },
];

export function HomePage({ onNavigate }: { onNavigate: (route: PublicRoute, studioTab?: string) => void }) {
  const { t, providerStatus } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('Luxury Fashion');
  const [refineLevel, setRefineLevel] = useState<'draft' | 'refined'>('refined');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgError, setHeroImgError] = useState(false);

  const [publicCollections, setPublicCollections] = useState<FashionCollection[]>([]);
  const [marketItems, setMarketItems] = useState<MarketplaceItemDoc[]>([]);
  const [communityPosts, setCommunityPosts] = useState<CommunityPostDoc[]>([]);
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      listPublicCollections(6).catch(() => []),
      listMarketplaceItems(6).catch(() => []),
      listCommunityPosts(6).catch(() => []),
    ])
      .then(([cols, items, posts]) => {
        setPublicCollections(cols);
        setMarketItems(items);
        setCommunityPosts(posts);
      })
      .finally(() => setStatsLoaded(true));
  }, []);

  const beforeSvg = buildGarmentIllustrationSvg({
    garmentType: 'Jackets',
    primaryColor: '#1E293B',
    secondaryColor: '#0F172A',
    accentColor: '#94A3B8',
    silhouette: 'Relaxed Drape',
    sketchMode: true,
  });

  const afterSvg = buildGarmentIllustrationSvg({
    garmentType: 'Jackets',
    primaryColor: '#4F1D96',
    secondaryColor: '#0B1B4B',
    accentColor: '#F4B400',
    silhouette: 'Tailored Structured',
    neckline: 'Notched Lapel',
    sketchMode: false,
  });

  const demoTileSvg = buildSeamlessTextileTileSvg({
    patternType: 'Geometric',
    colors: ['#0B1B4B', '#8A2BE2', '#F4B400', '#00D4FF'],
    scale: 1.1,
    spacing: 12,
    repeatMode: 'half_drop',
  });

  return (
    <div className="bg-[#060D24] text-white">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div
          className="pointer-events-none absolute -top-40 left-1/3 w-[560px] h-[560px] rounded-full blur-[130px] opacity-30"
          style={{ background: 'radial-gradient(circle, #8A2BE2 0%, transparent 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-32 right-1/4 w-[480px] h-[480px] rounded-full blur-[120px] opacity-25"
          style={{ background: 'radial-gradient(circle, #F4B400 0%, transparent 70%)' }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-22 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#00D4FF]">
              Design · Create · Wear the Future
            </p>
            <h1
              className="font-display font-bold tracking-tight leading-[1.06] text-white"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
            >
              {t.heroHeadline}
            </h1>
            <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
              {t.heroSubtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('studio', 'collections')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm sm:text-base shadow-lg shadow-[#F4B400]/20 hover:brightness-105 whitespace-nowrap cursor-pointer"
              >
                {t.heroCtaPrimary}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/20 bg-[#0B1B4B]/70 text-white font-semibold text-sm sm:text-base hover:border-[#00D4FF]/60 whitespace-nowrap cursor-pointer"
              >
                {t.heroCtaSecondary}
              </button>
            </div>
            <div className="pt-4 grid grid-cols-3 gap-4 border-t border-white/10 max-w-lg">
              <div>
                <div className="text-xs text-slate-400">AI Model Engine</div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  {providerStatus?.gemini.configured ? 'Gemini Live' : 'Setup Ready'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Categories</div>
                <div className="text-sm font-semibold font-mono tabular-nums text-white mt-0.5">
                  {FASHION_CATEGORIES.length}+
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">CAD & Exports</div>
                <div className="text-sm font-semibold text-white mt-0.5">SVG · PNG · PDF</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl border border-white/15 bg-[#0B1B4B]/70 p-3 backdrop-blur-xl shadow-2xl">
              {!heroImgError ? (
                <img
                  src="/assets/aistudio/Fashion_Verse_AI_Branding_Showcase_d0891072.png"
                  alt="Fashion Verse AI studio brand showcase featuring luxury garment generation and virtual fashion studio"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-auto rounded-xl object-cover border border-white/10"
                />
              ) : (
                <div className="grid grid-cols-2 gap-3 p-3 bg-[#060D24] rounded-xl">
                  <div
                    className="rounded-lg overflow-hidden border border-white/10"
                    dangerouslySetInnerHTML={{ __html: afterSvg }}
                  />
                  <div
                    className="rounded-lg overflow-hidden border border-white/10"
                    dangerouslySetInnerHTML={{
                      __html: buildGarmentIllustrationSvg({
                        garmentType: 'Evening Gowns',
                        primaryColor: '#8A2BE2',
                        secondaryColor: '#0B1B4B',
                        accentColor: '#FF2D95',
                        silhouette: 'A-Line Flowing',
                      }),
                    }}
                  />
                </div>
              )}
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('studio', 'designer')}
                  className="rounded-lg border border-white/10 bg-[#060D24]/80 px-3 py-2 text-left hover:border-[#8A2BE2]/60 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#F4B400]">01 · Garment CAD</div>
                  <div className="text-xs text-slate-400 truncate">Front, back & flat</div>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('studio', 'patterns')}
                  className="rounded-lg border border-white/10 bg-[#060D24]/80 px-3 py-2 text-left hover:border-[#00D4FF]/60 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#00D4FF]">02 · Pattern Tech</div>
                  <div className="text-xs text-slate-400 truncate">XXS–XXL + BOM PDF</div>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('studio', 'models')}
                  className="rounded-lg border border-white/10 bg-[#060D24]/80 px-3 py-2 text-left hover:border-[#FF2D95]/60 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#FF2D95]">03 · Virtual Try-On</div>
                  <div className="text-xs text-slate-400 truncate">Adult 18+ consent</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. REAL PLATFORM STATS (LIVE FIRESTORE COUNTS ONLY) */}
      <section className="border-b border-white/10 bg-[#081233]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="border-l-2 border-[#F4B400] pl-4">
            <div className="text-2xl font-display font-bold font-mono tabular-nums text-white">
              {statsLoaded ? publicCollections.length : '—'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Public Collections Published</div>
          </div>
          <div className="border-l-2 border-[#8A2BE2] pl-4">
            <div className="text-2xl font-display font-bold font-mono tabular-nums text-white">
              {statsLoaded ? marketItems.length : '—'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Active Marketplace Templates</div>
          </div>
          <div className="border-l-2 border-[#00D4FF] pl-4">
            <div className="text-2xl font-display font-bold font-mono tabular-nums text-white">
              {statsLoaded ? communityPosts.length : '—'}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">Community Showcase Posts</div>
          </div>
          <div className="border-l-2 border-[#FF2D95] pl-4">
            <div className="text-2xl font-display font-bold font-mono tabular-nums text-white">18</div>
            <div className="text-xs text-slate-400 mt-0.5">Integrated AI & Business Studios</div>
          </div>
        </div>
      </section>

      {/* 3. ASYMMETRIC BENTO AI TOOLS SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#F4B400]">Production Studios</p>
            <h2 className="text-3xl font-display font-bold mt-1">
              From Creative Prompt to Tech Pack & Storefront
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-semibold text-[#00D4FF] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all 18 studios →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="md:col-span-2 rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#8A2BE2]/20 border border-[#8A2BE2]/40 flex items-center justify-center text-[#A855F7]">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-bold">01. Fashion Collection Generator</h3>
              <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                Turn a single brief into a cohesive seasonal line: creative concept, fashion story, HEX palette, fabric recommendations, garments, footwear, bags, and accessories—each saved as an editable project.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio', 'collections')}
              className="self-start inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer"
            >
              Launch Collection Generator <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#00D4FF]/15 border border-[#00D4FF]/40 flex items-center justify-center text-[#00D4FF]">
                <Scissors className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-bold">02. Sewing Pattern CAD</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Calibrated XXS–XXL & custom body measurements, seam allowance math, grading rules, BOM, and downloadable PDF tech packs with mandatory fitting verification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio', 'patterns')}
              className="text-xs font-semibold text-[#00D4FF] hover:underline text-left cursor-pointer"
            >
              Open Pattern Studio →
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#FF2D95]/15 border border-[#FF2D95]/40 flex items-center justify-center text-[#FF2D95]">
                <Palette className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-bold">03. Textile & Color Studio</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Seamless repeat textile tiles (grid, half-drop, brick, mirror), fabric engineering profiles, and multimodal color extraction from uploaded photos.
              </p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onNavigate('studio', 'textiles')}
                className="text-xs font-semibold text-[#FF2D95] hover:underline cursor-pointer"
              >
                Open Textile Studio →
              </button>
              <div className="w-12 h-12 rounded-lg overflow-hidden border border-white/15 shrink-0" dangerouslySetInnerHTML={{ __html: demoTileSvg }} />
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#F4B400]/15 border border-[#F4B400]/40 flex items-center justify-center text-[#F4B400]">
                <UserCheck className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-bold">04. Virtual Model & Try-On</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Inclusive 18+ adult model configurator, beauty styling, and consent-protected visual try-on previews with instant file deletion.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio', 'models')}
              className="text-xs font-semibold text-[#F4B400] hover:underline text-left cursor-pointer"
            >
              Open Virtual Try-On →
            </button>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-lg bg-[#8A2BE2]/20 border border-[#8A2BE2]/40 flex items-center justify-center text-[#A855F7]">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-display font-bold">05. Lookbooks & Branding</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Build multi-page editorial lookbooks exported to PDF alongside brand identity kits, hang tags, packaging specs, and production budgets.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio', 'lookbooks')}
              className="text-xs font-semibold text-[#A855F7] hover:underline text-left cursor-pointer"
            >
              Open Lookbook Studio →
            </button>
          </div>
        </div>
      </section>

      {/* 4. HOW FASHION VERSE AI WORKS (5 STEPS) */}
      <section className="border-y border-white/10 bg-[#081233]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#00D4FF]">Workflow</p>
            <h2 className="text-3xl font-display font-bold mt-1">How Fashion Verse AI Works</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { step: '01', title: 'Describe Idea', desc: 'Enter natural-language creative direction or upload reference visuals.' },
              { step: '02', title: 'Select Category', desc: 'Pick from 26+ categories, target market, season, and fabrics.' },
              { step: '03', title: 'Generate with AI', desc: 'Run Gemini-backed synthesis with live job status and credit tracking.' },
              { step: '04', title: 'Refine & Calibrate', desc: 'Edit garment elements, pattern sizes, seam allowances, and repeat scales.' },
              { step: '05', title: 'Export & Launch', desc: 'Download SVG, PNG, and PDF Tech Packs or publish to the Marketplace.' },
            ].map((item) => (
              <div key={item.step} className="rounded-xl border border-white/10 bg-[#060D24]/80 p-5 space-y-2">
                <div className="font-mono text-xs font-semibold text-[#F4B400]">{item.step}</div>
                <h3 className="font-display font-semibold text-base text-white">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. BEFORE & AFTER TARGETED REFINEMENT + 26+ CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#0B1B4B]/50 p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-display font-bold">Targeted Element Refinement</h2>
              <p className="text-xs text-slate-400 mt-1">
                Refine collar, silhouette, fabric, or trim without losing your base garment geometry.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-white/15 bg-[#060D24] p-1">
              <button
                type="button"
                onClick={() => setRefineLevel('draft')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  refineLevel === 'draft' ? 'bg-[#8A2BE2] text-white' : 'text-slate-400'
                }`}
              >
                Before (Sketch)
              </button>
              <button
                type="button"
                onClick={() => setRefineLevel('refined')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                  refineLevel === 'refined' ? 'bg-[#F4B400] text-[#060D24]' : 'text-slate-400'
                }`}
              >
                After (Refined)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div
              className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24]"
              dangerouslySetInnerHTML={{ __html: refineLevel === 'draft' ? beforeSvg : afterSvg }}
            />
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border border-white/10 bg-[#060D24]/80 p-3.5">
                <div className="text-xs font-mono text-[#00D4FF] mb-1">REFINEMENT INSTRUCTION</div>
                <p className="text-xs text-slate-300">
                  {refineLevel === 'draft'
                    ? 'Initial flat black-and-white relaxed jacket block awaiting silhouette & trim updates.'
                    : '"Structured notched lapel, royal purple wool twill, gold hardware piping, reinforced chest pockets."'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('studio', 'designer')}
                className="w-full py-2.5 rounded-lg border border-[#00D4FF]/40 text-[#00D4FF] text-xs font-semibold hover:bg-[#00D4FF]/10 cursor-pointer"
              >
                Try Garment Designer Studio
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-5">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#FF2D95]">26+ Fashion Disciplines</p>
            <h2 className="text-2xl font-display font-bold mt-1">Supported Fashion Categories</h2>
            <p className="text-sm text-slate-400 mt-1">
              Select a category to jump straight into collection or garment generation.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {FASHION_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#8A2BE2]/30 border-[#8A2BE2] text-white'
                    : 'bg-[#0B1B4B]/50 border-white/10 text-slate-300 hover:border-white/30'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-white/10 bg-[#0B1B4B]/40 p-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Selected Category</div>
              <div className="text-sm font-semibold text-white">{selectedCategory}</div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('studio', 'collections')}
              className="px-4 py-2 rounded-lg bg-[#F4B400] text-[#060D24] text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Create {selectedCategory} Line
            </button>
          </div>
        </div>
      </section>

      {/* 6. FEATURED PUBLIC COLLECTIONS & MARKETPLACE PREVIEW */}
      <section className="border-y border-white/10 bg-[#081233]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-display font-bold">Public Community Collections</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Only collections explicitly marked public by their creators appear here.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="text-xs font-semibold text-[#00D4FF] hover:underline cursor-pointer"
              >
                Open Community →
              </button>
            </div>

            {publicCollections.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#060D24]/60 p-8 text-center space-y-3">
                <Sparkles className="w-6 h-6 text-[#F4B400] mx-auto" />
                <p className="text-sm text-slate-300">
                  No public collections have been shared yet. Generate a collection and toggle its visibility to Public to showcase it here.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('studio', 'collections')}
                  className="px-4 py-2 rounded-lg bg-[#8A2BE2] text-white text-xs font-semibold cursor-pointer"
                >
                  Create First Public Collection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {publicCollections.slice(0, 3).map((col) => (
                  <div key={col.id} className="rounded-xl border border-white/10 bg-[#060D24]/80 p-5 space-y-3">
                    <div className="text-xs font-mono text-[#00D4FF]">
                      {col.category} · {col.season}
                    </div>
                    <h3 className="font-display font-bold text-lg">{col.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-3">
                      {col.creativeConcept || col.description || 'Curated AI fashion collection.'}
                    </p>
                    <div className="flex gap-1.5 pt-1">
                      {(col.colorPalette || []).slice(0, 5).map((sw, i) => (
                        <span
                          key={i}
                          className="w-5 h-5 rounded-md border border-white/20"
                          style={{ backgroundColor: sw.hex }}
                          title={sw.name}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-display font-bold">Fashion Templates Marketplace</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Licensed garment templates, sewing blocks, seamless textiles, and lookbook layouts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('marketplace')}
                className="text-xs font-semibold text-[#F4B400] hover:underline cursor-pointer"
              >
                Browse Marketplace →
              </button>
            </div>

            {marketItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#060D24]/60 p-8 text-center space-y-3">
                <ShoppingBag className="w-6 h-6 text-[#00D4FF] mx-auto" />
                <p className="text-sm text-slate-300">
                  Marketplace listings published by creators will appear here live. Publish your first template from the Marketplace page.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="px-4 py-2 rounded-lg border border-white/20 text-white text-xs font-semibold hover:border-[#00D4FF] cursor-pointer"
                >
                  Open Marketplace
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {marketItems.slice(0, 3).map((item) => (
                  <div key={item.id} className="rounded-xl border border-white/10 bg-[#060D24]/80 p-5 space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono text-[#FF2D95]">{item.itemType}</span>
                      <span className="font-mono tabular-nums text-[#F4B400]">
                        {item.priceCents === 0 ? 'FREE' : `$${(item.priceCents / 100).toFixed(0)}`}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base">{item.title}</h3>
                    <p className="text-xs text-slate-400">By {item.sellerName} · {item.licenseType} license</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 7. SUBSCRIPTION PLANS (5 TIERS) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <p className="text-xs font-mono uppercase tracking-widest text-[#F4B400]">Transparent AI Credits</p>
          <h2 className="text-3xl font-display font-bold">Five Tiers Built for Solo Creators to Fashion Houses</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <div
              key={plan.tier}
              className={`rounded-2xl border p-5 flex flex-col justify-between gap-5 ${
                plan.tier === 'professional'
                  ? 'border-[#F4B400] bg-[#0B1B4B]'
                  : 'border-white/10 bg-[#0B1B4B]/45'
              }`}
            >
              <div className="space-y-3">
                <div className="text-xs text-slate-400">{plan.audience}</div>
                <h3 className="font-display font-bold text-xl text-white">{plan.name}</h3>
                <div className="font-display font-bold text-3xl font-mono tabular-nums text-white">
                  ${plan.monthlyUsd}
                  <span className="text-xs font-sans text-slate-400 font-normal"> / mo</span>
                </div>
                <div className="text-xs font-mono text-[#00D4FF] tabular-nums">
                  {plan.monthlyCredits.toLocaleString()} AI credits / mo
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
                onClick={() => onNavigate('pricing')}
                className={`w-full py-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                  plan.tier === 'professional'
                    ? 'bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24]'
                    : 'border border-white/20 text-white hover:border-[#00D4FF]'
                }`}
              >
                Compare {plan.name}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 8. FAQ & FINAL CTA */}
      <section className="border-t border-white/10 bg-[#081233]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-6">
          <h2 className="text-2xl font-display font-bold text-center">Frequently Asked Questions</h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaq === idx;
              return (
                <div key={idx} className="rounded-xl border border-white/10 bg-[#060D24]/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-white">{item.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && <div className="px-5 pb-4 text-xs text-slate-300 leading-relaxed">{item.a}</div>}
                </div>
              );
            })}
          </div>
          <div className="pt-8 text-center space-y-4">
            <h3 className="text-2xl font-display font-bold">Ready to Build Your Next Collection?</h3>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('studio', 'collections')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Enter AI Fashion Studio
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
