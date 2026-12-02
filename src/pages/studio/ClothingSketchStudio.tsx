import React, { useEffect, useState } from 'react';
import { Shirt, Sparkles, Wand2, Download, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FASHION_CATEGORIES, GARMENT_TYPES, NECKLINES, SILHOUETTES, SLEEVE_STYLES } from '../../data/fashionCatalog';
import { buildGarmentIllustrationSvg, downloadSvgAsPng, downloadSvgFile } from '../../lib/fashionSvg';
import { exportDesignSpecPdf } from '../../lib/pdfExport';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { FashionDesign } from '../../types/fashion';

export function ClothingSketchStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, notify } = useApp();
  const [designs, setDesigns] = useState<FashionDesign[]>([]);
  const [selected, setSelected] = useState<FashionDesign | null>(null);
  const [viewMode, setViewMode] = useState<'front' | 'back' | 'side' | 'sketch'>('front');
  const [generating, setGenerating] = useState(false);

  const [garmentType, setGarmentType] = useState<string>('Jackets');
  const [category, setCategory] = useState<string>('Luxury Fashion');
  const [silhouette, setSilhouette] = useState<string>(SILHOUETTES[0]);
  const [fit, setFit] = useState('Tailored Ergonomic');
  const [neckline, setNeckline] = useState<string>(NECKLINES[2]);
  const [sleeveStyle, setSleeveStyle] = useState<string>(SLEEVE_STYLES[0]);
  const [length, setLength] = useState('Hip Length');
  const [fabric, setFabric] = useState('Super 120s Wool Twill');
  const [texture, setTexture] = useState('Brushed Matte');
  const [embroidery, setEmbroidery] = useState('Gold geometric crest on cuff');
  const [primaryHex, setPrimaryHex] = useState('#4F1D96');
  const [secondaryHex, setSecondaryHex] = useState('#0B1B4B');
  const [accentHex, setAccentHex] = useState('#F4B400');
  const [prompt, setPrompt] = useState('Structured runway blazer jacket with asymmetric gold piping and concealed welt pockets.');
  const [refineInstruction, setRefineInstruction] = useState('');

  useEffect(() => {
    if (!user) return;
    listOwnedDocs<FashionDesign>('designs', user.uid, 40)
      .then((list) => {
        setDesigns(list);
        if (list.length > 0) setSelected(list[0]);
      })
      .catch(() => {});
  }, [user?.uid]);

  const runDesignGeneration = async (isRefinement: boolean) => {
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    const activePrompt = isRefinement && selected
      ? `Refine existing "${selected.title}" (${selected.garmentType}, ${selected.fabric}): ${refineInstruction}`
      : prompt;

    setGenerating(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          title: string;
          suggestedFabric: string;
          constructionNotes: string;
          designDescription: string;
          primaryHex: string;
          secondaryHex: string;
          accentHex: string;
          stitchingDetails: string[];
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'garment',
          prompt: activePrompt,
          options: {
            garmentType,
            category,
            silhouette,
            fit,
            neckline,
            sleeveStyle,
            length,
            fabric,
            texture,
            embroidery,
            colors: [primaryHex, secondaryHex, accentHex],
          },
        }),
      });

      const pHex = /^#[0-9A-Fa-f]{6}$/.test(res.data.primaryHex) ? res.data.primaryHex : primaryHex;
      const sHex = /^#[0-9A-Fa-f]{6}$/.test(res.data.secondaryHex) ? res.data.secondaryHex : secondaryHex;
      const aHex = /^#[0-9A-Fa-f]{6}$/.test(res.data.accentHex) ? res.data.accentHex : accentHex;

      const frontSvg = buildGarmentIllustrationSvg({
        garmentType,
        primaryColor: pHex,
        secondaryColor: sHex,
        accentColor: aHex,
        silhouette,
        neckline,
        sleeveStyle,
        view: 'front',
      });
      const sketchSvg = buildGarmentIllustrationSvg({
        garmentType,
        silhouette,
        neckline,
        sleeveStyle,
        view: 'front',
        sketchMode: true,
      });

      const id = newId('dsn');
      const docData: Omit<FashionDesign, 'id'> = {
        ownerId: user.uid,
        title: res.data.title.slice(0, 140),
        garmentType,
        category,
        silhouette,
        fit,
        neckline,
        sleeveStyle,
        length,
        fabric: res.data.suggestedFabric || fabric,
        texture,
        embroidery,
        details: res.data.stitchingDetails.join(' · ').slice(0, 1000),
        prompt: activePrompt.slice(0, 2000),
        colors: [pHex, sHex, aHex],
        svgMarkup: frontSvg,
        sketchSvg,
        constructionNotes: `${res.data.designDescription}\n\nConstruction: ${res.data.constructionNotes}`.slice(0, 3000),
        visibility: 'private',
        version: isRefinement && selected ? selected.version + 1 : 1,
      };

      await saveOwnedDoc('designs', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: isRefinement ? 'garment_refine' : 'garment',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: activePrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);
      const saved = { id, ...docData };
      setDesigns((prev) => [saved, ...prev]);
      setSelected(saved);
      setRefineInstruction('');
      notify('success', `Saved "${saved.title}" (v${saved.version}).`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Design generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const activeSvg = selected
    ? viewMode === 'sketch'
      ? selected.sketchSvg || buildGarmentIllustrationSvg({ garmentType: selected.garmentType, sketchMode: true })
      : buildGarmentIllustrationSvg({
          garmentType: selected.garmentType,
          primaryColor: selected.colors?.[0] || primaryHex,
          secondaryColor: selected.colors?.[1] || secondaryHex,
          accentColor: selected.colors?.[2] || accentHex,
          silhouette: selected.silhouette,
          neckline: selected.neckline,
          sleeveStyle: selected.sleeveStyle,
          view: viewMode,
        })
    : buildGarmentIllustrationSvg({
        garmentType,
        primaryColor: primaryHex,
        secondaryColor: secondaryHex,
        accentColor: accentHex,
        silhouette,
        neckline,
        sleeveStyle,
        view: viewMode === 'sketch' ? 'front' : viewMode,
        sketchMode: viewMode === 'sketch',
      });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold flex items-center gap-2">
          <Shirt className="w-6 h-6 text-[#00D4FF]" /> AI Clothing & Technical Sketch Studio
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure 20+ garment types, multi-view CAD renders, technical flats, targeted edits, and SVG/PNG/PDF exports.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Garment Type</label>
              <select value={garmentType} onChange={(e) => setGarmentType(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {GARMENT_TYPES.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {FASHION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Silhouette</label>
              <select value={silhouette} onChange={(e) => setSilhouette(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {SILHOUETTES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Neckline</label>
              <select value={neckline} onChange={(e) => setNeckline(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {NECKLINES.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Sleeves</label>
              <select value={sleeveStyle} onChange={(e) => setSleeveStyle(e.target.value)} className="w-full px-2.5 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {SLEEVE_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Primary</label>
              <input type="color" value={primaryHex} onChange={(e) => setPrimaryHex(e.target.value)} className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Secondary</label>
              <input type="color" value={secondaryHex} onChange={(e) => setSecondaryHex(e.target.value)} className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Trim / Hardware</label>
              <input type="color" value={accentHex} onChange={(e) => setAccentHex(e.target.value)} className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Fabric</label>
              <input value={fabric} onChange={(e) => setFabric(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Embroidery / Finish</label>
              <input value={embroidery} onChange={(e) => setEmbroidery(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Design Brief</label>
            <textarea rows={3} value={prompt} onChange={(e) => setPrompt(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
          </div>

          <button
            type="button"
            disabled={generating}
            onClick={() => runDesignGeneration(false)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Synthesizing Garment...' : 'Generate Garment & Flat Sketch (2 cr)'}
          </button>

          {selected && (
            <div className="pt-3 border-t border-white/10 space-y-2">
              <label className="block text-xs font-semibold text-[#00D4FF]">Targeted Element Refinement</label>
              <div className="flex gap-2">
                <input
                  value={refineInstruction}
                  onChange={(e) => setRefineInstruction(e.target.value)}
                  placeholder="e.g. Change collar to Mandarin and add matte gold buttons"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                />
                <button
                  type="button"
                  disabled={generating || !refineInstruction.trim()}
                  onClick={() => runDesignGeneration(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#8A2BE2] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Refine
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-lg border border-white/15 bg-[#060D24] p-1">
                {(['front', 'back', 'side', 'sketch'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setViewMode(m)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase cursor-pointer ${
                      viewMode === m ? 'bg-[#00D4FF] text-[#060D24]' : 'text-slate-400'
                    }`}
                  >
                    {m === 'sketch' ? 'Flat Sketch' : m}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadSvgFile(activeSvg, selected?.title || garmentType)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> SVG
                </button>
                <button
                  type="button"
                  onClick={() => downloadSvgAsPng(activeSvg, selected?.title || garmentType)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> PNG
                </button>
                {selected && (
                  <button
                    type="button"
                    onClick={() => exportDesignSpecPdf(selected)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4B400] text-[#060D24] text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Spec PDF
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <div className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] flex justify-center" dangerouslySetInnerHTML={{ __html: activeSvg }} />
              <div className="space-y-3 text-xs">
                <div className="font-display font-bold text-lg text-white">
                  {selected ? `${selected.title} (v${selected.version})` : 'Live Preview Canvas'}
                </div>
                <div className="rounded-lg bg-[#060D24]/80 border border-white/10 p-3 space-y-1.5">
                  <div><span className="text-slate-400">Fabric:</span> <span className="text-white">{selected?.fabric || fabric}</span></div>
                  <div><span className="text-slate-400">Details:</span> <span className="text-white">{selected?.details || embroidery}</span></div>
                </div>
                <div className="rounded-lg bg-[#060D24]/80 border border-white/10 p-3 text-slate-300 whitespace-pre-line leading-relaxed max-h-56 overflow-y-auto">
                  {selected?.constructionNotes || 'Generate a garment to inspect full AI construction specifications and stitch details.'}
                </div>
              </div>
            </div>
          </div>

          {designs.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {designs.map((d) => (
                <div key={d.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelected(d)}
                    className={`px-3 py-1.5 text-xs cursor-pointer ${selected?.id === d.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                  >
                    {d.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${d.title}`}
                    onClick={async () => {
                      await deleteOwnedDoc('designs', d.id);
                      setDesigns((prev) => prev.filter((x) => x.id !== d.id));
                      if (selected?.id === d.id) setSelected(null);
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
    </div>
  );
}
