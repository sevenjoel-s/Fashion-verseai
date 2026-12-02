import React, { useEffect, useState } from 'react';
import { BookOpen, Award, Camera, Sparkles, Download, Trash2, Save } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildBrandEmblemSvg, buildGarmentIllustrationSvg, downloadSvgAsPng, downloadSvgFile } from '../../lib/fashionSvg';
import { exportLookbookToPdf } from '../../lib/pdfExport';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { BrandKitDoc, FashionCollection, FashionDesign, LookbookDoc, LookbookPage } from '../../types/fashion';

export function LookbookBrandStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, notify } = useApp();
  const [subTab, setSubTab] = useState<'lookbook' | 'branding' | 'mockup'>('lookbook');

  const [lookbooks, setLookbooks] = useState<LookbookDoc[]>([]);
  const [brandKits, setBrandKits] = useState<BrandKitDoc[]>([]);
  const [collections, setCollections] = useState<FashionCollection[]>([]);
  const [designs, setDesigns] = useState<FashionDesign[]>([]);

  const [selectedLb, setSelectedLb] = useState<LookbookDoc | null>(null);
  const [selectedKit, setSelectedKit] = useState<BrandKitDoc | null>(null);

  // Lookbook controls
  const [lbBrandName, setLbBrandName] = useState('Maison Aurelia');
  const [lbCoverTemplate, setLbCoverTemplate] = useState('Midnight Editorial Foil');
  const [lbTypography, setLbTypography] = useState('Outfit + Manrope');
  const [lbCollectionId, setLbCollectionId] = useState('');
  const [lbPrompt, setLbPrompt] = useState('Autumn/Winter luxury capsule lookbook featuring sculptural tailoring and metallic silk accents.');
  const [genLb, setGenLb] = useState(false);
  const [savingLb, setSavingLb] = useState(false);

  // Brand kit controls
  const [bkName, setBkName] = useState('Aurelia Atelier');
  const [bkBrief, setBkBrief] = useState('Contemporary luxury fashion house balancing architectural minimalism with sustainable silk craftsmanship.');
  const [trademarkAck, setTrademarkAck] = useState(true);
  const [genBk, setGenBk] = useState(false);

  // Mockup & Photography controls
  const [mockupFormat, setMockupFormat] = useState('Editorial Flat-Lay');
  const [mockupDesignId, setMockupDesignId] = useState('');
  const [mockupBrief, setMockupBrief] = useState('Soft directional key light on dark slate plinth with brushed gold hardware focus.');
  const [mockupAnalysis, setMockupAnalysis] = useState('');
  const [genMockup, setGenMockup] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      listOwnedDocs<LookbookDoc>('lookbooks', user.uid, 25),
      listOwnedDocs<BrandKitDoc>('brandKits', user.uid, 25),
      listOwnedDocs<FashionCollection>('collections', user.uid, 25),
      listOwnedDocs<FashionDesign>('designs', user.uid, 25),
    ])
      .then(([lbs, bks, cols, dsns]) => {
        setLookbooks(lbs);
        if (lbs.length > 0) setSelectedLb(lbs[0]);
        setBrandKits(bks);
        if (bks.length > 0) setSelectedKit(bks[0]);
        setCollections(cols);
        setDesigns(dsns);
        if (dsns.length > 0) setMockupDesignId(dsns[0].id);
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleGenerateLookbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 3) {
      notify('error', 'Insufficient AI credits (3 credits required).');
      return;
    }
    setGenLb(true);
    try {
      const col = collections.find((c) => c.id === lbCollectionId);
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: { title: string; subtitle: string; pages: LookbookPage[] };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'lookbook',
          prompt: `${lbBrandName}: ${lbPrompt}${col ? ` | Linked collection: ${col.name} (${col.season})` : ''}`,
          options: { coverTemplate: lbCoverTemplate, typography: lbTypography },
        }),
      });

      const validLayouts = ['cover', 'manifesto', 'look', 'materials', 'linesheet'] as const;
      const pages: LookbookPage[] = (res.data.pages || []).slice(0, 12).map((p, idx) => ({
        pageNumber: p.pageNumber || idx + 1,
        layout: validLayouts.includes(p.layout) ? p.layout : 'look',
        heading: p.heading,
        caption: p.caption,
        accentHex: /^#[0-9A-Fa-f]{6}$/.test(p.accentHex) ? p.accentHex : '#F4B400',
      }));

      const id = newId('lbk');
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        title: res.data.title.slice(0, 140),
        subtitle: (res.data.subtitle || '').slice(0, 240),
        brandName: lbBrandName.trim().slice(0, 100),
        coverTemplate: lbCoverTemplate,
        typography: lbTypography,
        pages,
      };
      if (lbCollectionId) payload.collectionId = lbCollectionId;

      await saveOwnedDoc('lookbooks', id, payload, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'lookbook',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: lbPrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...(payload as Omit<LookbookDoc, 'id'>) };
      setLookbooks((prev) => [saved, ...prev]);
      setSelectedLb(saved);
      notify('success', `Created lookbook "${saved.title}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Lookbook generation failed.');
    } finally {
      setGenLb(false);
    }
  };

  const handleSaveLookbookEdits = async () => {
    if (!selectedLb) return;
    setSavingLb(true);
    try {
      await saveOwnedDoc(
        'lookbooks',
        selectedLb.id,
        {
          title: selectedLb.title,
          subtitle: selectedLb.subtitle || '',
          brandName: selectedLb.brandName,
          coverTemplate: selectedLb.coverTemplate,
          typography: selectedLb.typography || 'Outfit + Manrope',
          pages: selectedLb.pages,
        },
        false
      );
      setLookbooks((prev) => prev.map((x) => (x.id === selectedLb.id ? selectedLb : x)));
      notify('success', 'Lookbook page edits saved.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not save lookbook edits.');
    } finally {
      setSavingLb(false);
    }
  };

  const handleGenerateBrandKit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (!trademarkAck) {
      notify('error', 'Please acknowledge the trademark clearance notice before generating a Brand Kit.');
      return;
    }
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    setGenBk(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          brandName: string;
          tagline: string;
          story: string;
          typography: string;
          colors: string[];
          packagingNotes: string;
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'branding',
          prompt: `Brand "${bkName}": ${bkBrief}`,
        }),
      });

      const colors = (res.data.colors || []).filter((c) => /^#[0-9A-Fa-f]{6}$/.test(c)).slice(0, 6);
      const finalColors = colors.length >= 2 ? colors : ['#0B1B4B', '#8A2BE2', '#F4B400', '#FFFFFF'];
      const emblemSvg = buildBrandEmblemSvg(res.data.brandName || bkName, finalColors[1] || finalColors[0], finalColors[2] || '#F4B400');

      const id = newId('brk');
      const docData: Omit<BrandKitDoc, 'id'> = {
        ownerId: user.uid,
        brandName: (res.data.brandName || bkName).slice(0, 120),
        tagline: (res.data.tagline || '').slice(0, 200),
        story: (res.data.story || '').slice(0, 3000),
        typography: (res.data.typography || 'Outfit + Manrope').slice(0, 120),
        colors: finalColors,
        logoSvg: emblemSvg,
        packagingNotes: (res.data.packagingNotes || '').slice(0, 2000),
        trademarkDisclaimerAck: true,
      };
      await saveOwnedDoc('brandKits', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'branding',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: bkBrief,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...docData };
      setBrandKits((prev) => [saved, ...prev]);
      setSelectedKit(saved);
      notify('success', `Saved Brand Kit "${saved.brandName}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Brand Kit generation failed.');
    } finally {
      setGenBk(false);
    }
  };

  const handleGenerateMockup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    const design = designs.find((d) => d.id === mockupDesignId);
    setGenMockup(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: { analysis: string };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'photography_mockup',
          prompt: `Format: ${mockupFormat}. Garment: ${design ? `${design.title} (${design.garmentType}, ${design.fabric})` : 'Atelier Garment'}. Direction: ${mockupBrief}`,
        }),
      });
      setMockupAnalysis(res.data.analysis);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'photography_mockup',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: mockupBrief,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);
      notify('success', 'Photography & mockup staging art direction ready.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Mockup staging failed.');
    } finally {
      setGenMockup(false);
    }
  };

  const chosenDesign = designs.find((d) => d.id === mockupDesignId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#F4B400]" /> Lookbooks, Fashion Branding & Photography Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Editable multi-page PDF lookbooks, trademark-aware brand identity kits & emblems, and product mockup staging.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/15 bg-[#060D24] p-1">
          {[
            { id: 'lookbook', label: 'Lookbook & PDF', icon: BookOpen },
            { id: 'branding', label: 'Branding & Logo', icon: Award },
            { id: 'mockup', label: 'Product Mockups', icon: Camera },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id as typeof subTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  subTab === t.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'lookbook' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateLookbook} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Fashion House / Brand</label>
                <input required value={lbBrandName} onChange={(e) => setLbBrandName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Cover Template</label>
                <select value={lbCoverTemplate} onChange={(e) => setLbCoverTemplate(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                  <option>Midnight Editorial Foil</option>
                  <option>Minimalist Gallery White</option>
                  <option>Avant-Garde Monolith</option>
                </select>
              </div>
            </div>

            {collections.length > 0 && (
              <div>
                <label className="block text-xs text-slate-300 mb-1">Attach Collection (Optional)</label>
                <select value={lbCollectionId} onChange={(e) => setLbCollectionId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                  <option value="">Standalone Lookbook</option>
                  {collections.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.season})</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">Typography Pairing</label>
              <input value={lbTypography} onChange={(e) => setLbTypography(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Editorial Brief</label>
              <textarea rows={3} value={lbPrompt} onChange={(e) => setLbPrompt(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>

            <button
              type="submit"
              disabled={genLb}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {genLb ? 'Composing 5-Page Lookbook...' : 'Generate Lookbook & Linesheet (3 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              {selectedLb ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-lg text-white">{selectedLb.title}</h2>
                      <p className="text-xs text-slate-400">
                        {selectedLb.brandName} · {selectedLb.coverTemplate} · {selectedLb.pages.length} pages
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={savingLb}
                        onClick={handleSaveLookbookEdits}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" /> {savingLb ? 'Saving...' : 'Save Edits'}
                      </button>
                      <button
                        type="button"
                        onClick={() => exportLookbookToPdf(selectedLb)}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-[#F4B400] text-[#060D24] text-xs font-bold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Export PDF
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                    {selectedLb.pages.map((pg, idx) => (
                      <div key={pg.pageNumber} className="rounded-xl border border-white/10 bg-[#060D24] p-4 space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono text-[#00D4FF]">
                          <span>PAGE {pg.pageNumber} · {pg.layout.toUpperCase()}</span>
                          <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: pg.accentHex }} />
                        </div>
                        <input
                          value={pg.heading}
                          onChange={(e) => {
                            const pages = [...selectedLb.pages];
                            pages[idx] = { ...pg, heading: e.target.value };
                            setSelectedLb({ ...selectedLb, pages });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/60 border border-white/10 text-xs font-bold text-white"
                        />
                        <textarea
                          rows={2}
                          value={pg.caption}
                          onChange={(e) => {
                            const pages = [...selectedLb.pages];
                            pages[idx] = { ...pg, caption: e.target.value };
                            setSelectedLb({ ...selectedLb, pages });
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B1B4B]/40 border border-white/10 text-xs text-slate-300"
                        />
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Generate a 5-page fashion lookbook to edit page copy inline and export print-ready A4 PDFs.
                </div>
              )}
            </div>

            {lookbooks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {lookbooks.map((lb) => (
                  <div key={lb.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedLb(lb)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedLb?.id === lb.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {lb.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${lb.title}`}
                      onClick={async () => {
                        await deleteOwnedDoc('lookbooks', lb.id);
                        setLookbooks((prev) => prev.filter((x) => x.id !== lb.id));
                        if (selectedLb?.id === lb.id) setSelectedLb(null);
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

      {subTab === 'branding' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateBrandKit} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Brand Name Direction</label>
              <input required value={bkName} onChange={(e) => setBkName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Brand Positioning & Heritage</label>
              <textarea rows={4} value={bkBrief} onChange={(e) => setBkBrief(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-[#060D24] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={trademarkAck}
                onChange={(e) => setTrademarkAck(e.target.checked)}
                className="mt-0.5 accent-[#F4B400]"
              />
              <span className="text-[11px] text-slate-300 leading-relaxed">
                <strong>Trademark Notice:</strong> AI brand names and vector emblems are creative starting concepts and require independent legal trademark clearance prior to commercial registration.
              </span>
            </label>

            <button
              type="submit"
              disabled={genBk}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Award className="w-4 h-4" />
              {genBk ? 'Crafting Brand Identity...' : 'Generate Brand Kit & Emblem (2 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              {selectedKit ? (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
                  <div className="flex flex-col items-center gap-3">
                    <div className="rounded-2xl overflow-hidden border border-white/10" dangerouslySetInnerHTML={{ __html: selectedKit.logoSvg || '' }} />
                    <div className="flex gap-2">
                      {selectedKit.logoSvg && (
                        <>
                          <button
                            type="button"
                            onClick={() => downloadSvgFile(selectedKit.logoSvg!, `${selectedKit.brandName}-emblem`)}
                            className="px-2.5 py-1.5 rounded-lg border border-white/15 text-[11px] hover:border-[#00D4FF] cursor-pointer"
                          >
                            SVG
                          </button>
                          <button
                            type="button"
                            onClick={() => downloadSvgAsPng(selectedKit.logoSvg!, `${selectedKit.brandName}-emblem`, 3)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#00D4FF] text-[#060D24] text-[11px] font-bold cursor-pointer"
                          >
                            PNG
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 space-y-3 text-xs">
                    <div>
                      <h2 className="font-display font-bold text-xl text-white">{selectedKit.brandName}</h2>
                      <p className="text-[#F4B400] font-medium">{selectedKit.tagline}</p>
                    </div>
                    <p className="text-slate-300 leading-relaxed">{selectedKit.story}</p>
                    <div className="flex flex-wrap gap-2">
                      {(selectedKit.colors || []).map((c) => (
                        <div key={c} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#060D24] border border-white/10 font-mono text-[11px]">
                          <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c }} />
                          <span>{c}</span>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3 text-slate-300">
                      <strong className="text-white block mb-1">Typography & Packaging Specs:</strong>
                      {selectedKit.typography} — {selectedKit.packagingNotes}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Generate a Brand Kit for an original house emblem SVG, color system, typography pairing, and hang-tag specs.
                </div>
              )}
            </div>

            {brandKits.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {brandKits.map((bk) => (
                  <div key={bk.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedKit(bk)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedKit?.id === bk.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {bk.brandName}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${bk.brandName}`}
                      onClick={async () => {
                        await deleteOwnedDoc('brandKits', bk.id);
                        setBrandKits((prev) => prev.filter((x) => x.id !== bk.id));
                        if (selectedKit?.id === bk.id) setSelectedKit(null);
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

      {subTab === 'mockup' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateMockup} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Presentation Format</label>
              <select value={mockupFormat} onChange={(e) => setMockupFormat(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                <option>Editorial Flat-Lay</option>
                <option>Minimalist Hanger Presentation</option>
                <option>E-Commerce Ghost Mannequin</option>
                <option>Showroom Rack & Detail Crop</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Select Saved Garment</label>
              <select value={mockupDesignId} onChange={(e) => setMockupDesignId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                <option value="">Studio Sample Jacket</option>
                {designs.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Lighting & Set Direction</label>
              <textarea rows={3} value={mockupBrief} onChange={(e) => setMockupBrief(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <button
              type="submit"
              disabled={genMockup}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {genMockup ? 'Staging Studio Shot...' : 'Generate Product Photography Brief (2 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            <div
              className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] flex justify-center"
              dangerouslySetInnerHTML={{
                __html:
                  chosenDesign?.svgMarkup ||
                  buildGarmentIllustrationSvg({ garmentType: chosenDesign?.garmentType || 'Jackets', view: 'front' }),
              }}
            />
            <div className="space-y-3 text-xs">
              <div className="font-mono text-[11px] text-[#00D4FF] uppercase">{mockupFormat}</div>
              <h2 className="font-display font-bold text-lg text-white">{chosenDesign?.title || 'Studio Garment Staging'}</h2>
              <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 text-slate-300 whitespace-pre-line leading-relaxed max-h-64 overflow-y-auto">
                {mockupAnalysis || 'Generate a photography brief to receive lens, lighting setup, backdrop texture, and styling framing notes.'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
