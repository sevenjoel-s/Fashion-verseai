import React, { useEffect, useState } from 'react';
import { UserCheck, Sparkles, Upload, Trash2, ShieldAlert, Camera } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { buildVirtualModelSvg, downloadSvgFile } from '../../lib/fashionSvg';
import {
  deleteOwnedDoc,
  listOwnedDocs,
  newId,
  recordAiJobAndDebit,
  saveOwnedDoc,
  updateUserPreferences,
} from '../../services/firestoreService';
import type { FashionDesign, TryOnSessionDoc, VirtualModelDoc } from '../../types/fashion';

const MINOR_CHECK_RE = /\b(child|kid|toddler|baby|minor|underage|teenager|young girl|young boy)\b/i;

export function VirtualTryOnStudio() {
  const { user, userPrivate, apiFetch, updateLocalCredits, refreshAccount, notify } = useApp();
  const [subTab, setSubTab] = useState<'models' | 'beauty' | 'tryon'>('models');

  const [models, setModels] = useState<VirtualModelDoc[]>([]);
  const [sessions, setSessions] = useState<TryOnSessionDoc[]>([]);
  const [designs, setDesigns] = useState<FashionDesign[]>([]);
  const [selectedModel, setSelectedModel] = useState<VirtualModelDoc | null>(null);
  const [selectedSession, setSelectedSession] = useState<TryOnSessionDoc | null>(null);

  // Virtual Model form (strictly 18+)
  const [modelName, setModelName] = useState('Aria Atelier (18+)');
  const [presentation, setPresentation] = useState('Feminine Editorial');
  const [bodyProportions, setBodyProportions] = useState('Tall Runway (178cm)');
  const [skinTone, setSkinTone] = useState('#B67B5B');
  const [hairstyle, setHairstyle] = useState('Sculpted low chignon');
  const [makeupStyle, setMakeupStyle] = useState('Luminous editorial bronze & subtle gold liner');
  const [pose, setPose] = useState('Runway Walk');
  const [lighting, setLighting] = useState('Soft Studio Rim Light');
  const [garmentColor, setGarmentColor] = useState('#8A2BE2');
  const [genModel, setGenModel] = useState(false);

  // Try-On form & Consent
  const [tryOnTitle, setTryOnTitle] = useState('Evening Blazer Visual Try-On');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedDesignId, setSelectedDesignId] = useState('');
  const [modelUploadId, setModelUploadId] = useState('');
  const [garmentUploadId, setGarmentUploadId] = useState('');
  const [background, setBackground] = useState('Minimalist Slate Studio');
  const [consentConfirmed, setConsentConfirmed] = useState(false);
  const [disclaimerAcknowledged, setDisclaimerAcknowledged] = useState(true);
  const [genTryOn, setGenTryOn] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<'model' | 'garment' | null>(null);

  useEffect(() => {
    if (userPrivate?.photoConsentAccepted) {
      setConsentConfirmed(true);
    }
  }, [userPrivate?.photoConsentAccepted]);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      listOwnedDocs<VirtualModelDoc>('virtualModels', user.uid, 30),
      listOwnedDocs<TryOnSessionDoc>('tryOnSessions', user.uid, 30),
      listOwnedDocs<FashionDesign>('designs', user.uid, 30),
    ])
      .then(([mList, sList, dList]) => {
        setModels(mList);
        if (mList.length > 0) {
          setSelectedModel(mList[0]);
          setSelectedModelId(mList[0].id);
        }
        setSessions(sList);
        if (sList.length > 0) setSelectedSession(sList[0]);
        setDesigns(dList);
        if (dList.length > 0) setSelectedDesignId(dList[0].id);
      })
      .catch(() => {});
  }, [user?.uid]);

  const handleCreateModel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    const promptStr = `${modelName} ${presentation} ${bodyProportions} ${hairstyle} ${makeupStyle} ${pose} ${lighting}`;
    if (MINOR_CHECK_RE.test(promptStr)) {
      notify('error', 'Virtual models are strictly restricted to adult (18+) fashion presentations.');
      return;
    }
    if (userPrivate.creditsBalance < 2) {
      notify('error', 'Insufficient AI credits (2 credits required).');
      return;
    }
    setGenModel(true);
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
          tool: 'virtual_model',
          prompt: `Adult (18+) fashion model casting & beauty profile: ${promptStr}`,
          options: { ageBracket: 'adult_18_plus', presentation, bodyProportions, skinTone, hairstyle, makeupStyle, pose, lighting },
        }),
      });

      const avatarSvg = buildVirtualModelSvg({
        name: modelName,
        skinTone,
        hairstyle,
        pose,
        garmentColor,
        lighting,
      });

      const id = newId('mdl');
      const docData: Omit<VirtualModelDoc, 'id'> = {
        ownerId: user.uid,
        name: modelName.trim().slice(0, 100),
        ageBracket: 'adult_18_plus',
        presentation,
        bodyProportions,
        skinTone,
        hairstyle,
        makeupStyle,
        pose,
        lighting,
        avatarSvg,
      };
      await saveOwnedDoc('virtualModels', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'virtual_model',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: promptStr,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...docData };
      setModels((prev) => [saved, ...prev]);
      setSelectedModel(saved);
      setSelectedModelId(saved.id);
      notify('success', `Created adult virtual model "${saved.name}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Virtual model creation failed.');
    } finally {
      setGenModel(false);
    }
  };

  const handleUploadPhoto = async (file: File, kind: 'model' | 'garment') => {
    if (!user) return;
    if (!consentConfirmed) {
      notify('error', 'Please confirm photo usage consent before uploading.');
      return;
    }
    setUploadingKind(kind);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('purpose', kind === 'model' ? 'model_photo' : 'garment_photo');
      form.append('consentConfirmed', 'true');
      const uploaded = await apiFetch<{ fileId: string }>('/api/uploads', { method: 'POST', body: form });
      if (kind === 'model') setModelUploadId(uploaded.fileId);
      else setGarmentUploadId(uploaded.fileId);

      if (!userPrivate?.photoConsentAccepted) {
        await updateUserPreferences(user.uid, { photoConsentAccepted: true });
        await refreshAccount();
      }
      notify('success', `${kind === 'model' ? 'Model' : 'Garment'} photo securely stored in your private vault.`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingKind(null);
    }
  };

  const handleDeleteUploadedPhoto = async (kind: 'model' | 'garment') => {
    if (!user) return;
    const fileId = kind === 'model' ? modelUploadId : garmentUploadId;
    if (!fileId) return;
    try {
      await apiFetch(`/api/uploads/${user.uid}/${fileId}`, { method: 'DELETE' });
      if (kind === 'model') setModelUploadId('');
      else setGarmentUploadId('');
      notify('success', 'Uploaded photo permanently deleted from server storage.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not delete uploaded file.');
    }
  };

  const handleRunTryOn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userPrivate) return;
    if (!consentConfirmed || !disclaimerAcknowledged) {
      notify('error', 'Please confirm photo consent and acknowledge the visual-only try-on disclaimer.');
      return;
    }
    if (userPrivate.creditsBalance < 3) {
      notify('error', 'Insufficient AI credits (3 credits required).');
      return;
    }

    const chosenModel = models.find((m) => m.id === selectedModelId) || selectedModel;
    const chosenDesign = designs.find((d) => d.id === selectedDesignId);
    const tryOnPrompt = `Visual try-on staging "${tryOnTitle}" on adult (18+) model "${chosenModel?.name || 'Studio Adult Model'}" wearing "${
      chosenDesign?.title || 'Custom Runway Piece'
    }" against "${background}" with "${lighting}".`;

    if (MINOR_CHECK_RE.test(tryOnPrompt)) {
      notify('error', 'Virtual try-on is restricted to adult (18+) presentations.');
      return;
    }

    setGenTryOn(true);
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
          tool: 'try_on',
          prompt: tryOnPrompt,
          options: { background, lighting, ageBracket: 'adult_18_plus' },
          uploadFileId: garmentUploadId || modelUploadId || undefined,
        }),
      });

      const previewSvg = buildVirtualModelSvg({
        name: chosenModel?.name || 'Adult Studio Model',
        skinTone: chosenModel?.skinTone || skinTone,
        pose: chosenModel?.pose || pose,
        garmentColor: chosenDesign?.colors?.[0] || garmentColor,
        accentColor: chosenDesign?.colors?.[2] || '#F4B400',
        lighting,
      });

      const id = newId('try');
      const docData: Record<string, unknown> = {
        ownerId: user.uid,
        title: tryOnTitle.trim().slice(0, 140),
        background,
        lighting,
        stylingAnalysis: res.data.analysis.slice(0, 3000),
        previewSvg,
        consentConfirmed: true,
        disclaimerAcknowledged: true,
      };
      if (chosenModel?.id) docData.modelId = chosenModel.id;
      if (chosenDesign?.id) docData.designId = chosenDesign.id;
      if (modelUploadId) docData.modelUploadId = modelUploadId;
      if (garmentUploadId) docData.garmentUploadId = garmentUploadId;

      await saveOwnedDoc('tryOnSessions', id, docData, true);
      const nextBal = await recordAiJobAndDebit({
        uid: user.uid,
        tool: 'try_on',
        model: res.model,
        provider: res.provider,
        status: 'completed',
        prompt: tryOnPrompt,
        creditCost: res.creditCost,
        latencyMs: res.latencyMs,
        currentBalance: userPrivate.creditsBalance,
      });
      updateLocalCredits(nextBal);

      const saved = { id, ...(docData as Omit<TryOnSessionDoc, 'id'>) };
      setSessions((prev) => [saved, ...prev]);
      setSelectedSession(saved);
      notify('success', `Saved Virtual Try-On preview "${saved.title}".`);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Virtual Try-On failed.');
    } finally {
      setGenTryOn(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold flex items-center gap-2">
            <UserCheck className="w-6 h-6 text-[#FF2D95]" /> Virtual Models (18+), Beauty & Try-On Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Adult-only inclusive model casting, hairstyle & makeup coordination, consent-gated private uploads, and visual try-on staging.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-white/15 bg-[#060D24] p-1">
          {[
            { id: 'models', label: 'Virtual Models (18+)' },
            { id: 'beauty', label: 'Hair & Makeup' },
            { id: 'tryon', label: 'Virtual Try-On' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                subTab === t.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {(subTab === 'models' || subTab === 'beauty') && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleCreateModel} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-3.5">
            <div className="rounded-xl border border-[#00D4FF]/30 bg-[#060D24] px-3 py-2 text-[11px] text-[#00D4FF] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>Policy Guard: Virtual models are restricted to adult (18+) fashion presentations.</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Model Name</label>
                <input
                  required
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Presentation</label>
                <select
                  value={presentation}
                  onChange={(e) => setPresentation(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option>Feminine Editorial</option>
                  <option>Masculine Tailored</option>
                  <option>Androgynous Runway</option>
                  <option>Plus-Size Curve Editorial</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Proportions</label>
                <input
                  value={bodyProportions}
                  onChange={(e) => setBodyProportions(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Pose</label>
                <select
                  value={pose}
                  onChange={(e) => setPose(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option>Runway Walk</option>
                  <option>Editorial Standing</option>
                  <option>Lookbook 3/4 Profile</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Hairstyle Direction</label>
              <input
                value={hairstyle}
                onChange={(e) => setHairstyle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Makeup & Jewelry Pairing</label>
              <input
                value={makeupStyle}
                onChange={(e) => setMakeupStyle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Skin Tone</label>
                <input type="color" value={skinTone} onChange={(e) => setSkinTone(e.target.value)} className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer" />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Outfit Shade</label>
                <input type="color" value={garmentColor} onChange={(e) => setGarmentColor(e.target.value)} className="w-full h-9 rounded-lg bg-[#060D24] border border-white/15 cursor-pointer" />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Studio Lighting</label>
                <select value={lighting} onChange={(e) => setLighting(e.target.value)} className="w-full h-9 px-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white">
                  <option>Soft Studio Rim Light</option>
                  <option>Golden Hour</option>
                  <option>High-Contrast Flash</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={genModel}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {genModel ? 'Casting Model...' : 'Generate Adult Virtual Model (2 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div
                className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] flex justify-center"
                dangerouslySetInnerHTML={{
                  __html:
                    selectedModel?.avatarSvg ||
                    buildVirtualModelSvg({ name: modelName, skinTone, hairstyle, pose, garmentColor, lighting }),
                }}
              />
              <div className="space-y-3 text-xs">
                <h2 className="font-display font-bold text-lg text-white">{selectedModel?.name || modelName}</h2>
                <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 space-y-1.5 text-slate-300">
                  <div><strong className="text-white">Age Bracket:</strong> Adult (18+)</div>
                  <div><strong className="text-white">Presentation:</strong> {selectedModel?.presentation || presentation}</div>
                  <div><strong className="text-white">Hairstyle:</strong> {selectedModel?.hairstyle || hairstyle}</div>
                  <div><strong className="text-white">Makeup:</strong> {selectedModel?.makeupStyle || makeupStyle}</div>
                  <div><strong className="text-white">Pose & Light:</strong> {selectedModel?.pose || pose} · {selectedModel?.lighting || lighting}</div>
                </div>
                {selectedModel?.avatarSvg && (
                  <button
                    type="button"
                    onClick={() => downloadSvgFile(selectedModel.avatarSvg!, selectedModel.name)}
                    className="px-3.5 py-2 rounded-lg border border-white/15 text-xs hover:border-[#00D4FF] cursor-pointer"
                  >
                    Download Model SVG
                  </button>
                )}
              </div>
            </div>

            {models.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {models.map((m) => (
                  <div key={m.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedModel(m)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedModel?.id === m.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {m.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${m.name}`}
                      onClick={async () => {
                        await deleteOwnedDoc('virtualModels', m.id);
                        setModels((prev) => prev.filter((x) => x.id !== m.id));
                        if (selectedModel?.id === m.id) setSelectedModel(null);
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

      {subTab === 'tryon' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <form onSubmit={handleRunTryOn} className="xl:col-span-5 rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1">Try-On Session Title</label>
              <input
                required
                value={tryOnTitle}
                onChange={(e) => setTryOnTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Saved Adult Model</label>
                <select
                  value={selectedModelId}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option value="">Studio Default Adult Model</option>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Saved Garment Design</label>
                <select
                  value={selectedDesignId}
                  onChange={(e) => setSelectedDesignId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
                >
                  <option value="">Custom Garment Concept</option>
                  {designs.map((d) => (
                    <option key={d.id} value={d.id}>{d.title}</option>
                  ))}
                </select>
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-[#00D4FF]/30 bg-[#060D24] p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#00D4FF]"
              />
              <span className="text-[11px] text-slate-300 leading-relaxed">
                <strong>Image Consent:</strong> I confirm I have rights & explicit consent to upload this adult (18+) reference photo and garment image into my private user vault.
              </span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-[#060D24]/70 p-3 space-y-2">
                <div className="text-[11px] text-slate-300 font-semibold">Model Photo (Private)</div>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs cursor-pointer hover:border-[#00D4FF]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKind === 'model' ? 'Uploading...' : 'Upload Photo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadPhoto(f, 'model');
                    }}
                  />
                </label>
                {modelUploadId && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteUploadedPhoto('model')}
                    className="flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Delete photo permanently
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#060D24]/70 p-3 space-y-2">
                <div className="text-[11px] text-slate-300 font-semibold">Garment Photo (Private)</div>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/15 text-xs cursor-pointer hover:border-[#00D4FF]">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKind === 'garment' ? 'Uploading...' : 'Upload Garment'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleUploadPhoto(f, 'garment');
                    }}
                  />
                </label>
                {garmentUploadId && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteUploadedPhoto('garment')}
                    className="flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Delete photo permanently
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Studio Environment</label>
              <input
                value={background}
                onChange={(e) => setBackground(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#060D24] border border-white/15 text-xs text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#060D24]/70 p-3 cursor-pointer">
              <input
                type="checkbox"
                checked={disclaimerAcknowledged}
                onChange={(e) => setDisclaimerAcknowledged(e.target.checked)}
                className="mt-0.5 accent-[#F4B400]"
              />
              <span className="text-[11px] text-slate-300">
                Visual styling preview only — does not verify physical garment fit, stretch tension, or exact tailoring sizing.
              </span>
            </label>

            <button
              type="submit"
              disabled={genTryOn}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              {genTryOn ? 'Rendering Visual Try-On...' : 'Generate Visual Try-On (3 cr)'}
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-2xl border border-white/10 bg-[#0B1B4B]/60 p-5 space-y-4">
              {selectedSession ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                  <div
                    className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] flex justify-center"
                    dangerouslySetInnerHTML={{ __html: selectedSession.previewSvg || '' }}
                  />
                  <div className="space-y-3 text-xs">
                    <h2 className="font-display font-bold text-lg text-white">{selectedSession.title}</h2>
                    <div className="text-[11px] font-mono text-[#00D4FF]">
                      {selectedSession.background} · {selectedSession.lighting}
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#060D24]/80 p-3.5 text-slate-300 whitespace-pre-line leading-relaxed max-h-64 overflow-y-auto">
                      {selectedSession.stylingAnalysis}
                    </div>
                    <div className="text-[11px] text-amber-300/90">
                      Notice: Visual preview only; confirm physical garment measurements in Pattern Tech Studio.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-sm text-slate-400">
                  Select or generate a consent-verified Virtual Try-On session to view styling drape notes and studio preview.
                </div>
              )}
            </div>

            {sessions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {sessions.map((s) => (
                  <div key={s.id} className="inline-flex items-center rounded-lg border border-white/10 bg-[#0B1B4B]/60 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setSelectedSession(s)}
                      className={`px-3 py-1.5 text-xs cursor-pointer ${selectedSession?.id === s.id ? 'bg-[#8A2BE2] text-white' : 'text-slate-300'}`}
                    >
                      {s.title}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${s.title}`}
                      onClick={async () => {
                        await deleteOwnedDoc('tryOnSessions', s.id);
                        setSessions((prev) => prev.filter((x) => x.id !== s.id));
                        if (selectedSession?.id === s.id) setSelectedSession(null);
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
