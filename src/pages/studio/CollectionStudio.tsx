import React, { useEffect, useState } from 'react';
import { Layers, Sparkles, Copy, Trash2, Download, Globe, Lock, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FASHION_CATEGORIES } from '../../data/fashionCatalog';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
} from '../../services/firestoreService';
import type { FashionCollection } from '../../types/fashion';

export function CollectionStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, notify } = useApp();
  const [collections, setCollections] = useState<FashionCollection[]>([]);
  const [selected, setSelected] = useState<FashionCollection | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [prompt, setPrompt] = useState(
    'Create a luxury streetwear capsule for Summer 2027 featuring oversized hoodies, cargo trousers, structured outerwear, sneakers, and bags in navy, royal purple, and gold.'
  );
  const [name, setName] = useState('');
  const [category, setCategory] = useState<string>('Streetwear');
  const [customCategory, setCustomCategory] = useState('');
  const [season, setSeason] = useState('Summer 2027');
  const [genderDirection, setGenderDirection] = useState('Unisex');
  const [targetAudience, setTargetAudience] = useState('Urban Luxury Consumers 22–38');
  const [targetMarket, setTargetMarket] = useState('North America & Western Europe');
  const [budgetRange, setBudgetRange] = useState('$180–$650 Retail');
  const [visualStyle, setVisualStyle] = useState('Futuristic Atelier Editorial');
  const [fabricPref, setFabricPref] = useState('Organic Cotton Twill, Ripstop Nylon, Mulberry Silk');
  const [uploadFileId, setUploadFileId] = useState<string | undefined>(undefined);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const list = await listOwnedDocs<FashionCollection>('collections', user.uid, 40);
      setCollections(list);
      if (list.length > 0 && !selected) setSelected(list[0]);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load collections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [user?.uid]);

  const handleUploadRef = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append('file', file);
    form.append('purpose', 'reference');
    try {
      const res = await apiFetch<{ fileId: string }>('/api/uploads', { method: 'POST', body: form });
      setUploadFileId(res.fileId);
      notify('success', 'Reference image uploaded privately.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (userPrivate.creditsBalance < 4) {
      notify('error', 'Insufficient AI credits (4 credits required for a full collection).');
      return;
    }

    const activeCategory = category === '__custom__' ? customCategory.trim() || 'Custom Fashion' : category;
    setGenerating(true);
    try {
      const res = await apiFetch<{
        model: string;
        provider: string;
        creditCost: number;
        latencyMs: number;
        data: {
          name: string;
          creativeConcept: string;
          fashionStory: string;
          moodBoardNotes: string;
          styleDirection: string;
          colorPalette: { hex: string; name: string; role: string }[];
          fabricRecommendations: string[];
          itemsSummary: { name: string; type: 'garment' | 'accessory' | 'footwear' | 'jewelry' | 'bag'; fabric: string; description: string; keyColor: string }[];
        };
      }>('/api/ai/generate', {
        method: 'POST',
        body: JSON.stringify({
          tool: 'collection',
          prompt,
          uploadFileId,
          options: {
            requestedName: name,
            category: activeCategory,
            season,
            genderDirection,
            targetAudience,
            targetMarket,
            budgetRange,
            visualStyle,
            fabricPref,
          },
        }),
      });

      const id = newId('col');
      const newCol: Omit<FashionCollection, 'id'> = {
        ownerId: user.uid,
        name: (name.trim() || res.data.name).slice(0, 140),
        description: res.data.moodBoardNotes.slice(0, 2000),
        theme: res.data.styleDirection.slice(0, 120),
        targetAudience,
        category: activeCategory.slice(0, 80),
        genderDirection,
        season,
        targetMarket,
        budgetRange,
        visualStyle,
        creativeConcept: res.data.creativeConcept.slice(0, 3000),
        fashionStory: res.data.fashionStory.slice(0, 3000),
        colorPalette: res.data.colorPalette.slice(0, 12),
        fabricPreferences: res.data.fabricRecommendations.slice(0, 12),
        itemsSummary: res.data.itemsSummary.slice(0, 20),
        visibility: 'private',
        status: 'active',
      };

      await saveOwnedDoc('collections', id, newCol, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'collection',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);
      notify('success', `Collection "${newCol.name}" generated and saved.`);
      const saved = { id, ...newCol };
      setCollections((prev) => [saved, ...prev]);
      setSelected(saved);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed.';
      await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'collection',
        model: 'gemini-4-hydrogen',
        provider: 'Google Gemini API',
        status: 'failed',
        prompt,
        creditCost: 0,
        errorMessage: msg,
        currentBalance: userPrivate.creditsBalance,
      }).catch(() => {});
      notify('error', msg);
    } finally {
      setGenerating(false);
    }
  };

  const toggleVisibility = async (col: FashionCollection) => {
    const nextVis = col.visibility === 'public' ? 'private' : 'public';
    try {
      await saveOwnedDoc('collections', col.id, { visibility: nextVis }, false);
      const updated = { ...col, visibility: nextVis as 'public' | 'private' };
      setCollections((prev) => prev.map((c) => (c.id === col.id ? updated : c)));
      if (selected?.id === col.id) setSelected(updated);
      notify('success', `Collection is now ${nextVis}.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const duplicateCol = async (col: FashionCollection) => {
    if (!user) return;
    const id = newId('col');
    const copy: Omit<FashionCollection, 'id'> = {
      ownerId: user.uid,
      name: `${col.name.slice(0, 125)} (Copy)`,
      description: col.description || '',
      theme: col.theme || '',
      targetAudience: col.targetAudience || '',
      category: col.category,
      genderDirection: col.genderDirection || '',
      season: col.season,
      targetMarket: col.targetMarket || '',
      budgetRange: col.budgetRange || '',
      visualStyle: col.visualStyle || '',
      creativeConcept: col.creativeConcept || '',
      fashionStory: col.fashionStory || '',
      colorPalette: col.colorPalette || [],
      fabricPreferences: col.fabricPreferences || [],
      itemsSummary: col.itemsSummary || [],
      visibility: 'private',
      status: 'draft',
    };
    await saveOwnedDoc('collections', id, copy, true);
    const saved = { id, ...copy };
    setCollections((prev) => [saved, ...prev]);
    setSelected(saved);
    notify('success', 'Collection duplicated.');
  };

  const removeCol = async (id: string) => {
    await deleteOwnedDoc('collections', id);
    setCollections((prev) => prev.filter((c) => c.id !== id));
    if (selected?.id === id) setSelected(null);
    notify('info', 'Collection deleted.');
  };

  const exportJson = (col: FashionCollection) => {
    const blob = new Blob([JSON.stringify(col, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${col.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <Layers className="w-6 h-6 text-[#F4B400]" /> AI Fashion Collection Generator
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Generate complete seasonal lines (4 AI credits per collection) saved privately to Firestore.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <form onSubmit={handleGenerate} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Creative Prompt</label>
            <textarea
              required
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#060D24] border border-white/15 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Collection Name (Optional)</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Auto-generated if empty" className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Fashion Category</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                {FASHION_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                <option value="__custom__">+ Custom Category</option>
              </select>
            </div>
          </div>
          {category === '__custom__' && (
            <input value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} placeholder="Enter custom fashion category..." className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Season</label>
              <input value={season} onChange={(e) => setSeason(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Gender / Direction</label>
              <select value={genderDirection} onChange={(e) => setGenderDirection(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                <option>Unisex</option><option>Womenswear</option><option>Menswear</option><option>Adaptive / Inclusive</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Target Market</label>
              <input value={targetMarket} onChange={(e) => setTargetMarket(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
            <div>
              <label className="block text-xs text-slate-300 mb-1">Budget Range</label>
              <input value={budgetRange} onChange={(e) => setBudgetRange(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Target Audience & Visual Style</label>
            <input value={`${targetAudience} · ${visualStyle}`} onChange={(e) => { setTargetAudience(e.target.value); setVisualStyle(''); }} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Fabric Preferences</label>
            <input value={fabricPref} onChange={(e) => setFabricPref(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white" />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-white/15 text-xs text-slate-300 hover:border-[#00D4FF] cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#00D4FF]" />
              <span>{uploadFileId ? 'Reference Attached' : 'Upload Reference'}</span>
              <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleUploadRef} />
            </label>
            <button
              type="submit"
              disabled={generating}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating Line...' : 'Generate Collection (4 cr)'}
            </button>
          </div>
        </form>

        <div className="xl:col-span-7 space-y-5">
          {loading ? (
            <div className="h-72 rounded-2xl border border-white/10 bg-[#0B1B4B]/30" />
          ) : selected ? (
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="text-xs font-mono text-[#00D4FF]">
                    {selected.category} · {selected.season} · {selected.genderDirection}
                  </div>
                  <h2 className="text-2xl font-display font-bold mt-1">{selected.name}</h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => toggleVisibility(selected)} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer">
                    {selected.visibility === 'public' ? <Globe className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-slate-400" />}
                    {selected.visibility === 'public' ? 'Public' : 'Private'}
                  </button>
                  <button type="button" onClick={() => duplicateCol(selected)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer">
                    <Copy className="w-3.5 h-3.5" /> Duplicate
                  </button>
                  <button type="button" onClick={() => exportJson(selected)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-white/15 text-xs hover:border-[#F4B400] cursor-pointer">
                    <Download className="w-3.5 h-3.5" /> Export
                  </button>
                  <button type="button" onClick={() => removeCol(selected.id)} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-500/30 text-rose-300 text-xs hover:bg-rose-500/15 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-[#060D24]/80 border border-white/10 p-4 space-y-1.5">
                  <div className="font-mono text-[#F4B400]">CREATIVE CONCEPT</div>
                  <p className="text-slate-300 leading-relaxed">{selected.creativeConcept}</p>
                </div>
                <div className="rounded-xl bg-[#060D24]/80 border border-white/10 p-4 space-y-1.5">
                  <div className="font-mono text-[#FF2D95]">FASHION STORY</div>
                  <p className="text-slate-300 leading-relaxed">{selected.fashionStory}</p>
                </div>
              </div>

              {selected.colorPalette && selected.colorPalette.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300">Collection Color Palette</div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {selected.colorPalette.map((sw, i) => (
                      <div key={i} className="rounded-lg border border-white/10 bg-[#060D24] p-2.5 flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-md border border-white/20 shrink-0" style={{ backgroundColor: sw.hex }} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white truncate">{sw.name}</div>
                          <div className="text-[11px] font-mono text-slate-400">{sw.hex}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.itemsSummary && selected.itemsSummary.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300">Generated Line Sheet ({selected.itemsSummary.length} Pieces)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selected.itemsSummary.map((it, idx) => (
                      <div key={idx} className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 space-y-1">
                        <div className="flex justify-between text-[11px] font-mono">
                          <span className="text-[#00D4FF] uppercase">{it.type}</span>
                          <span className="text-slate-400">{it.keyColor}</span>
                        </div>
                        <div className="text-sm font-bold text-white">{it.name}</div>
                        <div className="text-xs text-[#F4B400]">{it.fabric}</div>
                        <p className="text-xs text-slate-400">{it.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B1B4B]/30 p-10 text-center text-sm text-slate-400">
              No saved collections yet. Fill out the brief on the left to generate your first AI collection.
            </div>
          )}

          {collections.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Saved Collections ({collections.length})</div>
              <div className="flex flex-wrap gap-2">
                {collections.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelected(c)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border cursor-pointer ${
                      selected?.id === c.id ? 'bg-[#8A2BE2]/30 border-[#8A2BE2] text-white' : 'bg-[#0B1B4B]/50 border-white/10 text-slate-300'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
