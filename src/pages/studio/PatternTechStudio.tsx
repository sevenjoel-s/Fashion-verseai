import React, { useEffect, useMemo, useState } from 'react';
import { Scissors, Sparkles, Download, Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GARMENT_TYPES, SIZE_CHART_CM } from '../../data/fashionCatalog';
import { buildPatternLayoutSvg, downloadSvgFile } from '../../lib/fashionSvg';
import { formatMeasurement } from '../../lib/i18n';
import { exportPatternTechPackPdf } from '../../lib/pdfExport';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { FashionDesign, SewingPattern } from '../../types/fashion';

type SizeKey = keyof typeof SIZE_CHART_CM | 'CUSTOM';

export function PatternTechStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, notify } = useApp();
  const unit = userPrivate?.measurementUnit || 'cm';

  const [patterns, setPatterns] = useState<SewingPattern[]>([]);
  const [designs, setDesigns] = useState<FashionDesign[]>([]);
  const [selected, setSelected] = useState<SewingPattern | null>(null);
  const [generating, setGenerating] = useState(false);

  const [title, setTitle] = useState('Tailored Atelier Blazer Block');
  const [garmentType, setGarmentType] = useState('Jackets');
  const [designId, setDesignId] = useState('');
  const [baseSize, setBaseSize] = useState<SizeKey>('M');
  const [seamAllowanceMm, setSeamAllowanceMm] = useState(12);
  const [fabricWidthCm, setFabricWidthCm] = useState(150);
  const [measurementsCm, setMeasurementsCm] = useState<Record<string, number>>({ ...SIZE_CHART_CM.M });
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(true);
  const [notesPrompt, setNotesPrompt] = useState(
    'Two-piece notched collar tailored jacket with princess seams, two-piece sleeve, and welt pocket placement.'
  );

  useEffect(() => {
    if (!user) return;
    Promise.all([
      listOwnedDocs<SewingPattern>('patterns', user.uid, 30),
      listOwnedDocs<FashionDesign>('designs', user.uid, 30),
    ])
      .then(([pList, dList]) => {
        setPatterns(pList);
        if (pList.length > 0) setSelected(pList[0]);
        setDesigns(dList);
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleSizeChange = (nextSize: SizeKey) => {
    setBaseSize(nextSize);
    if (nextSize !== 'CUSTOM') {
      setMeasurementsCm({ ...SIZE_CHART_CM[nextSize] });
    }
  };

  const updateMeasurementDisplay = (key: string, rawVal: number) => {
    if (!Number.isFinite(rawVal)) return;
    const cmVal = unit === 'in' ? Number((rawVal * 2.54).toFixed(1)) : rawVal;
    setMeasurementsCm((prev) => ({ ...prev, [key]: cmVal }));
    if (baseSize !== 'CUSTOM') setBaseSize('CUSTOM');
  };

  const sanityWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (measurementsCm.chest <= 0 || measurementsCm.waist <= 0 || measurementsCm.hips <= 0) {
      warnings.push('Core body measurements (chest, waist, hips) must be greater than zero.');
    }
    if (measurementsCm.chest > 0 && measurementsCm.waist > measurementsCm.chest + 10) {
      warnings.push('Waist exceeds chest by more than 10 cm — confirm custom fit or relaxed maternity block.');
    }
    if (seamAllowanceMm < 0 || seamAllowanceMm > 50) {
      warnings.push('Seam allowance must remain between 0 mm and 50 mm.');
    }
    if (fabricWidthCm < 50 || fabricWidthCm > 300) {
      warnings.push('Fabric width must be between 50 cm and 300 cm.');
    }
    return warnings;
  }, [measurementsCm, seamAllowanceMm, fabricWidthCm]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (!disclaimerAccepted) {
      notify('error', 'Please acknowledge the physical sample fitting requirement before drafting a pattern.');
      return;
    }
    if (sanityWarnings.some((w) => w.includes('must'))) {
      notify('error', sanityWarnings[0]);
      return;
    }
    if (userPrivate.creditsBalance < 3) {
      notify('error', 'Insufficient AI credits (3 credits required).');
      return;
    }

    setGenerating(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          patternPieces: SewingPattern['patternPieces'];
          bomItems: SewingPattern['bomItems'];
          stitchingSteps: string[];
          gradingSummary: string;
          estimatedConsumptionM: number;
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'pattern',
          prompt: `${title} (${garmentType}): ${notesPrompt}`,
          options: {
            garmentType,
            baseSize,
            seamAllowanceMm,
            fabricWidthCm,
            measurementsCm,
          },
        }),
      });

      const id = newId('pat');
      const consumption = Math.max(0.4, Math.min(50, Number(res.data.estimatedConsumptionM) || 2.2));
      const payload: Record<string, unknown> = {
        ownerId: user.uid,
        title: title.trim().slice(0, 140) || `${garmentType} Pattern`,
        garmentType,
        baseSize,
        seamAllowanceMm,
        fabricWidthCm,
        estimatedConsumptionM: Number(consumption.toFixed(2)),
        measurements: measurementsCm,
        patternPieces: (res.data.patternPieces || []).slice(0, 24),
        bomItems: (res.data.bomItems || []).slice(0, 40),
        stitchingSteps: (res.data.stitchingSteps || []).slice(0, 30),
        gradingSummary: (res.data.gradingSummary || '').slice(0, 2000),
        disclaimerAccepted: true,
      };
      if (designId) payload.designId = designId;

      await saveOwnedDoc('patterns', id, payload, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'pattern',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: `${title}: ${notesPrompt}`,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...(payload as Omit<SewingPattern, 'id'>) };
      setPatterns((prev) => [saved, ...prev]);
      setSelected(saved);
      notify('success', `Drafted calibrated pattern "${saved.title}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Pattern generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const activePatternSvg = useMemo(() => {
    const pieces = selected?.patternPieces?.length
      ? selected.patternPieces
      : [
          { name: 'Front Bodice', widthCm: 28, heightCm: 64, grainline: 'vertical', cutCount: 'Cut 2', notes: '' },
          { name: 'Back Bodice', widthCm: 27, heightCm: 66, grainline: 'vertical', cutCount: 'Cut 1 Fold', notes: '' },
          { name: 'Upper Sleeve', widthCm: 22, heightCm: 61, grainline: 'vertical', cutCount: 'Cut 2', notes: '' },
        ];
    return buildPatternLayoutSvg({
      title: selected?.title || title,
      baseSize: selected?.baseSize || baseSize,
      seamAllowanceMm: selected?.seamAllowanceMm ?? seamAllowanceMm,
      pieces,
    });
  }, [selected, title, baseSize, seamAllowanceMm]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold flex items-center gap-2">
          <Scissors className="w-6 h-6 text-[#F4B400]" /> AI Sewing Pattern & Technical Spec Studio
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Calibrated XXS–XXL & custom body measurements, seam allowance math, piece CAD layout, BOM, and printable Tech Pack PDFs.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleGenerate} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Pattern Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Garment Type</label>
              <select
                value={garmentType}
                onChange={(e) => setGarmentType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              >
                {GARMENT_TYPES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          {designs.length > 0 && (
            <div>
              <label className="block text-xs text-slate-300 mb-1">Link Saved Design (Optional)</label>
              <select
                value={designId}
                onChange={(e) => setDesignId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              >
                <option value="">Standalone Pattern Block</option>
                {designs.map((d) => (
                  <option key={d.id} value={d.id}>{d.title} ({d.garmentType})</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-slate-300">Base Size Block</label>
              <span className="text-[11px] font-mono text-[#00D4FF]">Display unit: {unit.toUpperCase()}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'CUSTOM'] as SizeKey[]).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => handleSizeChange(sz)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono cursor-pointer ${
                    baseSize === sz ? 'bg-[#F4B400] text-[#060D24] font-bold' : 'bg-[#060D24] border border-white/15 text-slate-300'
                  }`}
                >
                  {sz}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
            {Object.entries(measurementsCm).map(([key, cmVal]) => {
              const displayNum = unit === 'in' ? Number((cmVal / 2.54).toFixed(1)) : cmVal;
              return (
                <div key={key}>
                  <label className="block text-[11px] capitalize text-slate-400 mb-1">
                    {key} ({unit})
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    value={displayNum}
                    onChange={(e) => updateMeasurementDisplay(key, Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#060D24] border border-white/15 text-xs font-mono text-white"
                  />
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Seam Allowance (mm)</label>
              <input
                type="number"
                min={0}
                max={50}
                value={seamAllowanceMm}
                onChange={(e) => setSeamAllowanceMm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Fabric Bolt Width (cm)</label>
              <input
                type="number"
                min={50}
                max={300}
                value={fabricWidthCm}
                onChange={(e) => setFabricWidthCm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1">Construction & Dart Instructions</label>
            <textarea
              rows={3}
              value={notesPrompt}
              onChange={(e) => setNotesPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
            />
          </div>

          {sanityWarnings.length > 0 && (
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
              {sanityWarnings.map((w) => (
                <div key={w} className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#060D24]/70 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={disclaimerAccepted}
              onChange={(e) => setDisclaimerAccepted(e.target.checked)}
              className="mt-0.5 accent-[#F4B400]"
            />
            <span className="text-[11px] text-slate-300 leading-relaxed">
              I understand AI sewing patterns and consumption figures are calibrated CAD drafts requiring physical muslin fitting and patternmaker verification before bulk cutting.
            </span>
          </label>

          <button
            type="submit"
            disabled={generating}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {generating ? 'Drafting Technical Pattern...' : 'Generate Pattern & Tech Pack (3 cr)'}
          </button>
        </form>

        <div className="xl:col-span-7 space-y-4">
          <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-white">
                  {selected ? selected.title : 'Pattern CAD Layout Preview'}
                </h2>
                <p className="text-xs text-slate-400 font-mono">
                  Size {selected?.baseSize || baseSize} · SA {selected?.seamAllowanceMm ?? seamAllowanceMm}mm · Est. Fabric{' '}
                  {selected?.estimatedConsumptionM ?? '—'} m
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => downloadSvgFile(activePatternSvg, `${selected?.title || title}-pattern`)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Pattern SVG
                </button>
                {selected && (
                  <button
                    type="button"
                    onClick={() => exportPatternTechPackPdf(selected)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4B400] text-[#060D24] text-xs font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Tech Pack PDF
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] p-2" dangerouslySetInnerHTML={{ __html: activePatternSvg }} />

            {selected && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#00D4FF]">Pattern Pieces & Grainlines</div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {(selected.patternPieces || []).map((p) => (
                      <div key={p.name} className="text-xs border-b border-white/5 pb-1.5">
                        <div className="flex justify-between font-medium text-white">
                          <span>{p.name}</span>
                          <span className="font-mono text-[#F4B400]">{p.widthCm}×{p.heightCm} cm</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {p.cutCount} · Grain: {p.grainline} {p.notes ? `· ${p.notes}` : ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-4 space-y-2">
                  <div className="text-xs font-semibold text-[#F4B400]">Bill of Materials & Construction</div>
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {(selected.bomItems || []).map((b, i) => (
                      <div key={`${b.item}-${i}`} className="text-xs flex justify-between gap-2 border-b border-white/5 pb-1">
                        <span className="text-white">{b.item} <span className="text-slate-400">({b.specification})</span></span>
                        <span className="font-mono text-slate-300 shrink-0">{b.quantity}</span>
                      </div>
                    ))}
                    {(selected.stitchingSteps || []).slice(0, 5).map((step, i) => (
                      <div key={i} className="text-[11px] text-slate-300 flex items-start gap-1.5 pt-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selected?.gradingSummary && (
              <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 text-xs text-slate-300">
                <span className="font-semibold text-white">Grading Notes ({unit}): </span>
                {selected.gradingSummary} · Base Chest {formatMeasurement(selected.measurements?.chest ?? 96, unit)}
              </div>
            )}
          </div>

          {patterns.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {patterns.map((p) => (
                <div key={p.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelected(p)}
                    className={`px-3 py-1.5 text-xs cursor-pointer ${selected?.id === p.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                  >
                    {p.title} ({p.baseSize})
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.title}`}
                    onClick={async () => {
                      await deleteOwnedDoc('patterns', p.id);
                      setPatterns((prev) => prev.filter((x) => x.id !== p.id));
                      if (selected?.id === p.id) setSelected(null);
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
