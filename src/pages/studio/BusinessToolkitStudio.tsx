import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  ClipboardList,
  Store,
  Film,
  Upload,
  AlertTriangle,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../lib/i18n';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { BomItem, ProductionPlanDoc } from '../../types/fashion';

export function BusinessToolkitStudio() {
  const { user, userPrivate, providerStatus, apiFetch, updateLocalCredits, notify } = useApp();
  const currency = userPrivate?.currency || 'USD';

  const [subTab, setSubTab] = useState<'stylist' | 'trends' | 'production' | 'ecommerce' | 'video'>('stylist');

  // Personal Stylist
  const [occasion, setOccasion] = useState('Gallery Opening Evening');
  const [season, setSeason] = useState('Autumn');
  const [wardrobeCtx, setWardrobeCtx] = useState('Navy wool blazer, black silk camisole, wide-leg cream trousers.');
  const [stylistMsg, setStylistMsg] = useState('Build two cohesive outfit pairings with footwear and gold hardware accessories.');
  const [stylistUploadId, setStylistUploadId] = useState('');
  const [stylistReply, setStylistReply] = useState('');
  const [askingStylist, setAskingStylist] = useState(false);

  // Trend Analyzer
  const [trendPrompt, setTrendPrompt] = useState('Contemporary European womenswear outerwear & quiet luxury knitwear.');
  const [trendResult, setTrendResult] = useState<{
    summary: string;
    uncertaintyNotice: string;
    signals: { theme: string; confidence: string; rationale: string; suggestedProducts: string[] }[];
    recommendedColors: string[];
  } | null>(null);
  const [genTrend, setGenTrend] = useState(false);

  // Production & Sustainability Planner
  const [plans, setPlans] = useState<ProductionPlanDoc[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<ProductionPlanDoc | null>(null);
  const [planTitle, setPlanTitle] = useState('Aurelia Structured Wool Blazer Run');
  const [quantity, setQuantity] = useState(150);
  const [supplierVerified, setSupplierVerified] = useState(false);
  const [planPrompt, setPlanPrompt] = useState('Small-batch 150-unit wool blazer production using corozo buttons and Bemberg lining.');
  const [genPlan, setGenPlan] = useState(false);

  // E-commerce Listing Draft
  const [sku, setSku] = useState('FV-BLZ-2026-NVY');
  const [productTitle, setProductTitle] = useState('Aurelia Architectural Wool Blazer');
  const [retailUsd, setRetailUsd] = useState(340);
  const [sizesCsv, setSizesCsv] = useState('XS, S, M, L, XL');
  const [listingDesc, setListingDesc] = useState('Structured wool twill blazer with asymmetric gold piping and breathable cupro lining.');

  // Runway Video Planner
  const [videoBrief, setVideoBrief] = useState('15-second slow-motion architectural runway walk with royal purple rim lighting.');
  const [storyboard, setStoryboard] = useState<string[]>([
    '00:00–00:04: Wide dolly tracking shot entering deep navy runway corridor.',
    '00:04–00:10: Medium garment drape focus capturing shoulder structure and gold piping.',
    '00:10–00:15: Slow freeze turn & end-card displaying collection monogram.',
  ]);

  useEffect(() => {
    if (!user) return;
    listOwnedDocs<ProductionPlanDoc>('productionPlans', user.uid, 25)
      .then((list) => {
        setPlans(list);
        if (list.length > 0) setSelectedPlan(list[0]);
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleStylistUpload = async (file: File) => {
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', 'reference');
      const res = await apiFetch<{ fileId: string }>('/api/uploads', { method: 'POST', body: form });
      setStylistUploadId(res.fileId);
      notify('success', 'Wardrobe photo attached for styling advice.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleAskStylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 1) {
      notify('error', 'Insufficient AI credits (1 credit required).');
      return;
    }
    setAskingStylist(true);
    try {
      const res = await apiFetch<{ reply: string; creditCost: number; model: string }>('/api/ai/stylist', {
        method: 'POST',
        body: JSON.stringify({
          occasion,
          season,
          wardrobeContext: wardrobeCtx,
          message: stylistMsg,
          uploadFileId: stylistUploadId || undefined,
        }),
      });
      setStylistReply(res.reply);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'stylist',
        model: res.model,
        provider: 'Google Gemini API',
        status: 'completed',
        prompt: stylistMsg,
        creditCost: res.creditCost,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Stylist unavailable.');
    } finally {
      setAskingStylist(false);
    }
  };

  const handleAnalyzeTrends = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    setGenTrend(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: NonNullable<typeof trendResult>;
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({ tool: 'trend', prompt: trendPrompt }),
      });
      setTrendResult(res.data);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'trend',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: trendPrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Trend analysis failed.');
    } finally {
      setGenTrend(false);
    }
  };

  const handleCreateProductionPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    setGenPlan(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          unitCostEstimate: number;
          timelineWeeks: number;
          bomRows: BomItem[];
          qcChecklist: string[];
          sustainabilityNotes: string;
          carbonAssumptions: string;
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'production',
          prompt: `${planTitle} (${quantity} units): ${planPrompt}`,
          options: { quantity, currency, supplierVerified },
        }),
      });

      const id = newId('prd');
      const docData: Omit<ProductionPlanDoc, 'id'> = {
        ownerId: user.uid,
        title: planTitle.trim().slice(0, 140),
        quantity: Math.max(1, quantity),
        unitCostEstimate: Math.max(0, Number(res.data.unitCostEstimate) || 48),
        currency,
        timelineWeeks: Math.max(1, Math.min(104, Number(res.data.timelineWeeks) || 8)),
        bomRows: (res.data.bomRows || []).slice(0, 40),
        qcChecklist: (res.data.qcChecklist || []).slice(0, 30),
        sustainabilityNotes: (res.data.sustainabilityNotes || '').slice(0, 2500),
        carbonAssumptions: (res.data.carbonAssumptions || '').slice(0, 1500),
        supplierVerified,
      };
      await saveOwnedDoc('productionPlans', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'production',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: planPrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...docData };
      setPlans((prev) => [saved, ...prev]);
      setSelectedPlan(saved);
      notify('success', `Saved production plan "${saved.title}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Production planning failed.');
    } finally {
      setGenPlan(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-[#00D4FF]" /> Business, Styling, Production & Commerce Toolkit
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Personal stylist, directional trend signals, production & sustainability planner, commerce drafts, and runway choreography.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-white/15 bg-[#060D24] p-1">
          {[
            { id: 'stylist', label: 'AI Stylist', icon: Sparkles },
            { id: 'trends', label: 'Trends', icon: TrendingUp },
            { id: 'production', label: 'Production & Eco', icon: ClipboardList },
            { id: 'ecommerce', label: 'E-Commerce', icon: Store },
            { id: 'video', label: 'Runway Video', icon: Film },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  subTab === t.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'stylist' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleAskStylist} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Occasion</label>
                <input value={occasion} onChange={(e) => setOccasion(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Season</label>
                <input value={season} onChange={(e) => setSeason(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Saved Wardrobe / Pieces</label>
              <textarea rows={2} value={wardrobeCtx} onChange={(e) => setWardrobeCtx(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Styling Request</label>
              <textarea rows={3} value={stylistMsg} onChange={(e) => setStylistMsg(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs cursor-pointer hover:border-[#00D4FF]">
              <Upload className="w-3.5 h-3.5 text-[#00D4FF]" />
              {stylistUploadId ? `Attached (${stylistUploadId})` : 'Attach Wardrobe Piece Photo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleStylistUpload(f);
                }}
              />
            </label>
            <button
              type="submit"
              disabled={askingStylist}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {askingStylist ? 'Styling Outfits...' : 'Get Personal Stylist Recommendations (1 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6">
            <h2 className="font-display font-bold text-lg text-white mb-3">Stylist Look Breakdown</h2>
            <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-4 text-xs text-slate-200 whitespace-pre-line leading-relaxed min-h-[260px]">
              {stylistReply || 'Ask the Personal Stylist for complete outfit coordination across garments, footwear, bags, color harmony, and fabric balance.'}
            </div>
          </div>
        </div>
      )}

      {subTab === 'trends' && (
        <div className="space-y-4">
          <form onSubmit={handleAnalyzeTrends} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 flex flex-col sm:flex-row gap-3">
            <input
              value={trendPrompt}
              onChange={(e) => setTrendPrompt(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              placeholder="Describe fashion segment, region, or season to analyze..."
            />
            <button
              type="submit"
              disabled={genTrend}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {genTrend ? 'Analyzing...' : 'Analyze Market Direction (2 cr)'}
            </button>
          </form>

          {trendResult && (
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6 space-y-4">
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-xs text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{trendResult.uncertaintyNotice}</span>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{trendResult.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {trendResult.signals.map((sig) => (
                  <div key={sig.theme} className="rounded-xl border border-white/10 bg-[#060D24] p-4 space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <h3 className="font-display font-bold text-base text-white">{sig.theme}</h3>
                      <span className="font-mono text-[#00D4FF]">{sig.confidence}</span>
                    </div>
                    <p className="text-slate-300">{sig.rationale}</p>
                    <div className="text-[11px] text-[#F4B400]">Products: {sig.suggestedProducts.join(' · ')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'production' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleCreateProductionPlan} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Production Run Title</label>
              <input required value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Batch Quantity (units)</label>
                <input type="number" min={1} max={1000000} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs font-mono text-white" />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs text-slate-300 pb-2 cursor-pointer">
                  <input type="checkbox" checked={supplierVerified} onChange={(e) => setSupplierVerified(e.target.checked)} className="accent-[#00D4FF]" />
                  Supplier Quote Verified
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Material & Craftsmanship Brief</label>
              <textarea rows={3} value={planPrompt} onChange={(e) => setPlanPrompt(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <button
              type="submit"
              disabled={genPlan}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              {genPlan ? 'Drafting BOM & Eco Plan...' : 'Generate Production & Sustainability Plan (2 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              {selectedPlan ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-lg text-white">{selectedPlan.title}</h2>
                      <p className="text-xs text-slate-400">
                        {selectedPlan.quantity} units · Est. {formatCurrency(Math.round(selectedPlan.unitCostEstimate * 100), selectedPlan.currency)}/unit · {selectedPlan.timelineWeeks} weeks ·{' '}
                        {selectedPlan.supplierVerified ? 'Supplier Verified' : 'Pre-Quote Estimate'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-1.5">
                      <div className="font-semibold text-[#F4B400]">Estimated BOM Breakdown</div>
                      {(selectedPlan.bomRows || []).map((r, i) => (
                        <div key={i} className="flex justify-between border-b border-white/5 pb-1 text-slate-300">
                          <span>{r.item} ({r.quantity})</span>
                          <span className="font-mono text-white">${r.estimatedUnitCostUsd ?? '—'}</span>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#060D24] p-3.5 space-y-1.5">
                      <div className="font-semibold text-[#00D4FF]">QC Inspection Checklist</div>
                      {(selectedPlan.qcChecklist || []).map((qc, i) => (
                        <div key={i} className="flex items-start gap-1.5 text-slate-300">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{qc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 text-xs text-slate-300 space-y-1">
                    <div><strong className="text-white">Sustainability Analysis:</strong> {selectedPlan.sustainabilityNotes}</div>
                    <div className="text-amber-300/90"><strong>Carbon & Cost Assumptions:</strong> {selectedPlan.carbonAssumptions}</div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Create a production plan to estimate BOM costs, timelines, QC steps, and transparent eco-material assumptions.
                </div>
              )}
            </div>

            {plans.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {plans.map((p) => (
                  <div key={p.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedPlan(p)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedPlan?.id === p.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {p.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${p.title}`}
                      onClick={async () => {
                        await deleteOwnedDoc('productionPlans', p.id);
                        setPlans((prev) => prev.filter((x) => x.id !== p.id));
                        if (selectedPlan?.id === p.id) setSelectedPlan(null);
                      }}
                      className="px-2 py-1.5 text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'ecommerce' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6 space-y-5">
          <div className="rounded-xl border border-[#00D4FF]/30 bg-[#060D24] p-4 text-xs text-slate-300 space-y-1">
            <div className="font-semibold text-[#00D4FF]">Commerce Provider Status</div>
            <div>
              Shopify API: <strong className="text-white">{providerStatus?.shopify.configured ? 'Configured' : 'Not configured (set SHOPIFY_CLIENT_ID & SHOPIFY_CLIENT_SECRET)'}</strong> · WooCommerce API:{' '}
              <strong className="text-white">{providerStatus?.woocommerce.configured ? 'Configured' : 'Not configured (set WOOCOMMERCE_CONSUMER_KEY)'}</strong>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-3">
              <div>
                <label className="block text-slate-300 mb-1">Product Title</label>
                <input value={productTitle} onChange={(e) => setProductTitle(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">SKU</label>
                  <input value={sku} onChange={(e) => setSku(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 font-mono text-white" />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">Retail Price (USD)</label>
                  <input type="number" value={retailUsd} onChange={(e) => setRetailUsd(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 font-mono text-white" />
                </div>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Size Variants</label>
                <input value={sizesCsv} onChange={(e) => setSizesCsv(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-white" />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Catalog Description</label>
                <textarea rows={3} value={listingDesc} onChange={(e) => setListingDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-white" />
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#060D24] p-4 space-y-3">
              <div className="font-mono text-[11px] text-[#F4B400]">EXPORT-READY PRODUCT JSON DRAFT</div>
              <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto">
                {JSON.stringify(
                  {
                    sku,
                    title: productTitle,
                    price: `${retailUsd}.00`,
                    currency: 'USD',
                    variants: sizesCsv.split(',').map((s) => ({ size: s.trim(), sku: `${sku}-${s.trim()}` })),
                    description: listingDesc,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          </div>
        </div>
      )}

      {subTab === 'video' && (
        <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6 space-y-5">
          <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>Video Provider Status:</strong>{' '}
              {providerStatus?.videoRendering.note || 'Connect an external video rendering provider to export MP4 runway reels.'} Below is your shot-by-shot runway choreography planner.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            <div className="space-y-3">
              <label className="block text-slate-300">Runway Concept & Motion Brief</label>
              <textarea rows={4} value={videoBrief} onChange={(e) => setVideoBrief(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-white" />
              <button
                type="button"
                onClick={() =>
                  setStoryboard([
                    `00:00–00:05: Opening architectural frame — ${videoBrief.slice(0, 70)}.`,
                    '00:05–00:11: Close-up textile motion & gold hardware specular highlight.',
                    '00:11–00:15: Full silhouette turnaround & house monogram outro.',
                  ])
                }
                className="px-4 py-2 rounded-lg bg-[#8A2BE2] text-white font-semibold cursor-pointer"
              >
                Update Shot Choreography Plan
              </button>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#060D24] p-4 space-y-2.5">
              <div className="font-mono text-[11px] text-[#00D4FF]">RUNWAY SCENE CHOREOGRAPHY</div>
              {storyboard.map((shot, i) => (
                <div key={i} className="rounded-lg bg-[#0B1B4B]/50 border border-white/10 p-3 text-slate-200">
                  {shot}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
