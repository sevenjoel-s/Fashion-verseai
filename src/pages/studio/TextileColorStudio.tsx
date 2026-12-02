import React, { useEffect, useMemo, useState } from 'react';
import { Grid, Leaf, Palette, Sparkles, Download, Trash2, Upload, Search } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FABRIC_PROFILES } from '../../data/fashionCatalog';
import { buildSeamlessTextileTileSvg, downloadSvgAsPng, downloadSvgFile } from '../../lib/fashionSvg';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { ColorPaletteDoc, ColorSwatch, TextileDesign } from '../../types/fashion';

function hexToRgbAndHsl(hex: string): { rgb: string; hsl: string } {
  const clean = /^#[0-9A-Fa-f]{6}$/.test(hex.trim()) ? hex.trim().slice(1) : '8A2BE2';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h /= 6;
  }

  return {
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${Math.round(h * 360)}°, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  };
}

export function TextileColorStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, notify } = useApp();
  const [subTab, setSubTab] = useState<'textiles' | 'fabrics' | 'colors'>('textiles');

  // Textile state
  const [textiles, setTextiles] = useState<TextileDesign[]>([]);
  const [selectedTextile, setSelectedTextile] = useState<TextileDesign | null>(null);
  const [textileTitle, setTextileTitle] = useState('Midnight Geometric Jacquard');
  const [patternType, setPatternType] = useState('Geometric');
  const [repeatMode, setRepeatMode] = useState<TextileDesign['repeatMode']>('half_drop');
  const [scale, setScale] = useState(1.1);
  const [spacing, setSpacing] = useState(18);
  const [tileColors, setTileColors] = useState(['#0B1B4B', '#8A2BE2', '#F4B400', '#00D4FF']);
  const [textileBrief, setTextileBrief] = useState('Luxe woven geometric jacquard for tailored resort outerwear.');
  const [genTextile, setGenTextile] = useState(false);

  // Fabric engine state
  const [fabricQuery, setFabricQuery] = useState('');
  const [fabricCategory, setFabricCategory] = useState('All');

  // Color studio state
  const [palettes, setPalettes] = useState<ColorPaletteDoc[]>([]);
  const [selectedPalette, setSelectedPalette] = useState<ColorPaletteDoc | null>(null);
  const [colorPrompt, setColorPrompt] = useState('Autumn/Winter deep sapphire, royal amethyst, brushed gold, and mist ivory.');
  const [season, setSeason] = useState('Autumn / Winter 2026');
  const [harmonyType, setHarmonyType] = useState('Split Complementary');
  const [uploadedFileId, setUploadedFileId] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [genColor, setGenColor] = useState(false);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      listOwnedDocs<TextileDesign>('textiles', user.uid, 30),
      listOwnedDocs<ColorPaletteDoc>('colorPalettes', user.uid, 30),
    ])
      .then(([tList, pList]) => {
        setTextiles(tList);
        if (tList.length > 0) setSelectedTextile(tList[0]);
        setPalettes(pList);
        if (pList.length > 0) setSelectedPalette(pList[0]);
      })
      .catch(() => {});
  }, [user?.uid]);

  const liveTileSvg = useMemo(
    () =>
      buildSeamlessTextileTileSvg({
        patternType: selectedTextile?.patternType || patternType,
        colors: selectedTextile?.colors?.length ? selectedTextile.colors : tileColors,
        scale: selectedTextile?.scale ?? scale,
        spacing: selectedTextile?.spacing ?? spacing,
        repeatMode: selectedTextile?.repeatMode || repeatMode,
      }),
    [selectedTextile, patternType, tileColors, scale, spacing, repeatMode]
  );

  const tiledBgUrl = useMemo(() => `url("data:image/svg+xml;utf8,${encodeURIComponent(liveTileSvg)}")`, [liveTileSvg]);

  const handleGenerateTextile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    setGenTextile(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          title: string;
          fabricSummary: string;
          recommendedColors: string[];
          careAdvice: string;
          sustainabilityConsiderations: string;
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'textile',
          prompt: `${textileTitle} (${patternType}, ${repeatMode}): ${textileBrief}`,
          options: { patternType, repeatMode, scale, spacing, colors: tileColors },
        }),
      });

      const validColors = (res.data.recommendedColors || [])
        .filter((c) => /^#[0-9A-Fa-f]{6}$/.test(c))
        .slice(0, 4);
      const finalColors = validColors.length >= 3 ? validColors : tileColors;
      const svg = buildSeamlessTextileTileSvg({
        patternType,
        colors: finalColors,
        scale,
        spacing,
        repeatMode,
      });

      const id = newId('txt');
      const docData: Omit<TextileDesign, 'id'> = {
        ownerId: user.uid,
        title: (res.data.title || textileTitle).slice(0, 140),
        patternType,
        repeatMode,
        scale,
        spacing,
        colors: finalColors,
        tileSvg: svg,
        fabricSummary: `${res.data.fabricSummary}\nCare: ${res.data.careAdvice}\nSustainability: ${res.data.sustainabilityConsiderations}`.slice(0, 2000),
      };

      await saveOwnedDoc('textiles', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'textile',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: textileBrief,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...docData };
      setTextiles((prev) => [saved, ...prev]);
      setSelectedTextile(saved);
      setTileColors(finalColors);
      notify('success', `Saved seamless textile "${saved.title}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Textile generation failed.');
    } finally {
      setGenTextile(false);
    }
  };

  const handleColorImageUpload = async (file: File) => {
    if (!user) return;
    setUploadingImage(true);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', 'reference');
      const uploaded = await apiFetch<{ fileId: string }>('/api/uploads', { method: 'POST', body: form });
      setUploadedFileId(uploaded.fileId);
      notify('success', 'Reference photo uploaded for AI color extraction.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleGeneratePalette = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 1) {
      notify('error', 'Insufficient AI credits (1 credit required).');
      return;
    }
    setGenColor(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          name: string;
          harmonyType: string;
          swatches: { hex: string; name: string; role: string; pantoneRef?: string }[];
          applicationNotes: string;
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'color',
          prompt: uploadedFileId
            ? `Extract dominant harmonious fashion palette from uploaded photo and combine with: ${colorPrompt}`
            : colorPrompt,
          options: { season, harmonyType },
          uploadFileId: uploadedFileId || undefined,
        }),
      });

      const enrichedSwatches: ColorSwatch[] = (res.data.swatches || []).slice(0, 8).map((s) => {
        const hex = /^#[0-9A-Fa-f]{6}$/.test(s.hex) ? s.hex.toUpperCase() : '#8A2BE2';
        const conv = hexToRgbAndHsl(hex);
        return {
          hex,
          name: s.name,
          role: s.role,
          rgb: conv.rgb,
          hsl: conv.hsl,
          pantoneRef: s.pantoneRef ? `${s.pantoneRef} (approx. ref)` : 'Approx. textile ref',
        };
      });

      const id = newId('pal');
      const docData: Omit<ColorPaletteDoc, 'id'> = {
        ownerId: user.uid,
        name: res.data.name.slice(0, 120),
        season,
        harmonyType: (res.data.harmonyType || harmonyType).slice(0, 60),
        swatches: enrichedSwatches,
      };
      await saveOwnedDoc('colorPalettes', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'color',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: colorPrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...docData };
      setPalettes((prev) => [saved, ...prev]);
      setSelectedPalette(saved);
      notify('success', `Saved color palette "${saved.name}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Color extraction failed.');
    } finally {
      setGenColor(false);
    }
  };

  const filteredFabrics = useMemo(() => {
    return FABRIC_PROFILES.filter((f) => {
      const catMatch = fabricCategory === 'All' || f.category === fabricCategory;
      const q = fabricQuery.trim().toLowerCase();
      const qMatch =
        !q ||
        f.name.toLowerCase().includes(q) ||
        f.description.toLowerCase().includes(q) ||
        f.recommendedApplications.some((a) => a.toLowerCase().includes(q));
      return catMatch && qMatch;
    });
  }, [fabricQuery, fabricCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Grid className="w-6 h-6 text-[#00D4FF]" /> Textile, Fabric Engineering & Color Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Seamless repeat tiles, engineered fabric properties with transparent estimates, and multimodal photo color extraction.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/15 bg-[#060D24] p-1">
          {[
            { id: 'textiles', label: 'Seamless Textiles', icon: Grid },
            { id: 'fabrics', label: 'Fabric Engine', icon: Leaf },
            { id: 'colors', label: 'Color Studio', icon: Palette },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id as typeof subTab)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                  subTab === tab.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" /> {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'textiles' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleGenerateTextile} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Textile Print Title</label>
              <input
                required
                value={textileTitle}
                onChange={(e) => setTextileTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Pattern Type</label>
                <select
                  value={patternType}
                  onChange={(e) => setPatternType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  {['Geometric', 'Floral & Botanical', 'Woven Plaid / Check', 'Abstract Atelier', 'Monogram'].map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Repeat Mode</label>
                <select
                  value={repeatMode}
                  onChange={(e) => setRepeatMode(e.target.value as TextileDesign['repeatMode'])}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option value="grid">Full Drop Grid</option>
                  <option value="half_drop">Half-Drop</option>
                  <option value="brick">Brick Repeat</option>
                  <option value="mirror">Mirror Symmetrical</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Motif Scale ({scale.toFixed(1)}×)</label>
                <input
                  type="range"
                  min={0.5}
                  max={2.2}
                  step={0.1}
                  value={scale}
                  onChange={(e) => {
                    setSelectedTextile(null);
                    setScale(Number(e.target.value));
                  }}
                  className="w-full accent-[#00D4FF]"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Spacing ({spacing}px)</label>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={2}
                  value={spacing}
                  onChange={(e) => {
                    setSelectedTextile(null);
                    setSpacing(Number(e.target.value));
                  }}
                  className="w-full accent-[#F4B400]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5">4-Color Yarn / Print Palette</label>
              <div className="grid grid-cols-4 gap-2">
                {tileColors.map((hex, i) => (
                  <input
                    key={i}
                    type="color"
                    value={hex}
                    onChange={(e) => {
                      setSelectedTextile(null);
                      const copy = [...tileColors];
                      copy[i] = e.target.value;
                      setTileColors(copy);
                    }}
                    className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer"
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Weave & Finish Brief</label>
              <textarea
                rows={3}
                value={textileBrief}
                onChange={(e) => setTextileBrief(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <button
              type="submit"
              disabled={genTextile}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {genTextile ? 'Generating Seamless Print...' : 'Generate Seamless Textile (2 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-white">
                    {selectedTextile ? selectedTextile.title : 'Live Seamless Tiled Repeat'}
                  </h2>
                  <p className="text-xs text-slate-400">
                    Repeat: {(selectedTextile?.repeatMode || repeatMode).replace('_', '-')} · Swatch Tile 120×120 SVG
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => downloadSvgFile(liveTileSvg, selectedTextile?.title || textileTitle)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Tile SVG
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadSvgAsPng(liveTileSvg, selectedTextile?.title || textileTitle, 4)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#00D4FF] text-[#060D24] text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> PNG Tile
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div
                  className="md:col-span-2 h-64 rounded-xl border border-white/15"
                  style={{ backgroundImage: tiledBgUrl, backgroundRepeat: 'repeat', backgroundSize: '96px 96px' }}
                />
                <div className="rounded-xl border border-white/10 bg-[#060D24] p-3 flex flex-col items-center gap-2">
                  <span className="text-[11px] font-mono text-slate-400">SINGLE REPEAT UNIT</span>
                  <div className="rounded-lg overflow-hidden border border-white/10" dangerouslySetInnerHTML={{ __html: liveTileSvg }} />
                </div>
              </div>

              {selectedTextile?.fabricSummary && (
                <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 text-xs text-slate-300 whitespace-pre-line">
                  {selectedTextile.fabricSummary}
                </div>
              )}
            </div>

            {textiles.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {textiles.map((tx) => (
                  <div key={tx.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedTextile(tx)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedTextile?.id === tx.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {tx.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${tx.title}`}
                      onClick={async () => {
                        await deleteOwnedDoc('textiles', tx.id);
                        setTextiles((prev) => prev.filter((x) => x.id !== tx.id));
                        if (selectedTextile?.id === tx.id) setSelectedTextile(null);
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

      {subTab === 'fabrics' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-4 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                value={fabricQuery}
                onChange={(e) => setFabricQuery(e.target.value)}
                placeholder="Search by fiber, coat, sportswear, GSM..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', ...Array.from(new Set(FABRIC_PROFILES.map((f) => f.category)))].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFabricCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs cursor-pointer ${
                    fabricCategory === cat ? 'bg-[#00D4FF] text-[#060D24] font-bold' : 'bg-[#060D24] text-slate-300 border border-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredFabrics.map((f) => (
              <div key={f.name} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-[#00D4FF]">{f.category} · {f.weightGsm}</span>
                    <h3 className="font-display font-bold text-base text-white">{f.name}</h3>
                  </div>
                  <span className="text-xs font-mono text-[#F4B400] text-right">{f.estimatedCostPerMeterUsd}</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{f.description}</p>

                <div className="grid grid-cols-3 gap-2 pt-1">
                  {[
                    { label: 'Comfort', val: f.comfort },
                    { label: 'Durability', val: f.durability },
                    { label: 'Breathability', val: f.breathability },
                  ].map((m) => (
                    <div key={m.label} className="rounded-lg bg-[#060D24] p-2">
                      <div className="flex justify-between text-[11px] text-slate-400">
                        <span>{m.label}</span>
                        <span className="font-mono text-white">{m.val}/10</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 mt-1 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-[#8A2BE2] to-[#00D4FF]" style={{ width: `${m.val * 10}%` }} />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-slate-300 space-y-1 pt-1 border-t border-white/10">
                  <div><strong className="text-white">Stretch:</strong> {f.stretch}</div>
                  <div><strong className="text-white">Care:</strong> {f.careRequirements}</div>
                  <div><strong className="text-white">Sustainability:</strong> {f.sustainabilityNotes}</div>
                  <div className="text-[11px] text-amber-300/90 italic">{f.estimationNote}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'colors' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleGeneratePalette} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Season</label>
                <input
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Color Harmony</label>
                <select
                  value={harmonyType}
                  onChange={(e) => setHarmonyType(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option>Split Complementary</option>
                  <option>Analogous Editorial</option>
                  <option>Monochromatic Tonal</option>
                  <option>Triadic High Contrast</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Mood & Color Direction</label>
              <textarea
                rows={3}
                value={colorPrompt}
                onChange={(e) => setColorPrompt(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="rounded-xl border border-white/10 bg-[#060D24]/70 p-3 space-y-2">
              <div className="text-xs font-semibold text-white">Multimodal Photo Color Extraction (Optional)</div>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-200 hover:border-[#00D4FF] cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#00D4FF]" />
                {uploadingImage ? 'Uploading...' : uploadedFileId ? `Image ready (${uploadedFileId})` : 'Upload Inspiration Photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleColorImageUpload(f);
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={genColor}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Palette className="w-4 h-4" />
              {genColor ? 'Extracting Palette...' : 'Generate / Extract Palette (1 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              {selectedPalette ? (
                <>
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display font-bold text-lg text-white">{selectedPalette.name}</h2>
                      <p className="text-xs text-slate-400">
                        {selectedPalette.season} · {selectedPalette.harmonyType}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {selectedPalette.swatches.map((sw, idx) => {
                      const fallback = hexToRgbAndHsl(sw.hex);
                      return (
                        <div key={`${sw.hex}-${idx}`} className="rounded-xl border border-white/10 bg-[#060D24] overflow-hidden">
                          <div className="h-20 w-full" style={{ backgroundColor: sw.hex }} />
                          <div className="p-3 space-y-1 text-xs">
                            <div className="font-semibold text-white">{sw.name}</div>
                            <div className="text-[11px] text-[#00D4FF]">{sw.role || 'Palette swatch'}</div>
                            <div className="font-mono text-[11px] text-slate-300">{sw.hex}</div>
                            <div className="font-mono text-[10px] text-slate-400">{sw.rgb || fallback.rgb}</div>
                            <div className="font-mono text-[10px] text-slate-400">{sw.hsl || fallback.hsl}</div>
                            <div className="text-[10px] text-amber-300/90">{sw.pantoneRef || 'Approx. Pantone reference'}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Generate a seasonal harmony palette or upload an inspiration photo to extract HEX, RGB, HSL, and approximate Pantone codes.
                </div>
              )}
            </div>

            {palettes.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {palettes.map((pal) => (
                  <div key={pal.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedPalette(pal)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedPalette?.id === pal.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {pal.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${pal.name}`}
                      onClick={async () => {
                        await deleteOwnedDoc('colorPalettes', pal.id);
                        setPalettes((prev) => prev.filter((x) => x.id !== pal.id));
                        if (selectedPalette?.id === pal.id) setSelectedPalette(null);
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
    </div>
  );
}
