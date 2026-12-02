import React, { useEffect, useState } from 'react';
import { Search, Plus, Download, ShoppingBag, Eye, X, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FASHION_CATEGORIES } from '../data/fashionCatalog';
import { buildGarmentIllustrationSvg, downloadSvgFile } from '../lib/fashionSvg';
import { formatCurrency } from '../lib/i18n';
import {
  claimFreeMarketplaceItem,
  listMarketplaceItems,
  listMyPurchases,
  newId,
  saveOwnedDoc,
} from '../services/firestoreService';
import type { MarketplaceItemDoc, MarketplacePurchaseDoc } from '../types/fashion';
import type { PublicRoute } from '../components/PublicNavbar';

export function MarketplacePage({ onNavigate }: { onNavigate: (route: PublicRoute, tab?: string) => void }) {
  const { user, userProfile, userPrivate, apiFetch, notify } = useApp();
  const [items, setItems] = useState<MarketplaceItemDoc[]>([]);
  const [purchases, setPurchases] = useState<MarketplacePurchaseDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedItem, setSelectedItem] = useState<MarketplaceItemDoc | null>(null);
  const [showPublish, setShowPublish] = useState(false);

  const [pubTitle, setPubTitle] = useState('');
  const [pubDesc, setPubDesc] = useState('');
  const [pubType, setPubType] = useState('Clothing Design Template');
  const [pubCategory, setPubCategory] = useState<string>(FASHION_CATEGORIES[0]);
  const [pubPriceUsd, setPubPriceUsd] = useState('0');
  const [pubLicense, setPubLicense] = useState<'personal' | 'commercial' | 'extended'>('commercial');
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const list = await listMarketplaceItems(40);
      setItems(list);
      if (user) {
        const pur = await listMyPurchases(user.uid);
        setPurchases(pur);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to load marketplace.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.uid]);

  const filtered = items.filter((item) => {
    const matchSearch =
      !search.trim() ||
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === 'All' || item.category === categoryFilter;
    const matchType = typeFilter === 'All' || item.itemType === typeFilter;
    return matchSearch && matchCat && matchType;
  });

  const isOwned = (itemId: string) => purchases.some((p) => p.itemId === itemId);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !userProfile) {
      onNavigate('auth');
      return;
    }
    if (pubTitle.trim().length < 3) {
      notify('error', 'Template title must be at least 3 characters.');
      return;
    }
    setSaving(true);
    try {
      const id = newId('mkt');
      const priceCents = Math.max(0, Math.round(Number(pubPriceUsd || 0) * 100));
      const previewSvg = buildGarmentIllustrationSvg({
        garmentType: pubType.includes('Pattern') ? 'Jackets' : 'Dresses',
        primaryColor: '#8A2BE2',
        secondaryColor: '#0B1B4B',
        accentColor: '#F4B400',
      });
      await saveOwnedDoc('marketplaceItems', id, {
        sellerId: user.uid,
        sellerName: userProfile.displayName,
        title: pubTitle.trim().slice(0, 140),
        description: pubDesc.trim().slice(0, 1500),
        itemType: pubType,
        category: pubCategory,
        priceCents,
        currency: 'USD',
        licenseType: pubLicense,
        previewSvg,
        downloadCount: 0,
        status: 'active',
      });
      notify('success', 'Template published to the Fashion Marketplace.');
      setShowPublish(false);
      setPubTitle('');
      setPubDesc('');
      await loadData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not publish template.');
    } finally {
      setSaving(false);
    }
  };

  const handleAcquire = async (item: MarketplaceItemDoc) => {
    if (!user) {
      onNavigate('auth');
      return;
    }
    try {
      if (item.priceCents === 0) {
        await claimFreeMarketplaceItem(user.uid, item);
        notify('success', `Added "${item.title}" to your downloads.`);
        await loadData();
      } else {
        const res = await apiFetch<{ configured: boolean; message: string }>('/api/billing/checkout', {
          method: 'POST',
          body: JSON.stringify({ itemId: item.id, priceCents: item.priceCents }),
        });
        notify('info', res.message);
      }
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Action failed.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#F4B400]">Licensed Creator Economy</p>
          <h1 className="text-3xl font-display font-bold mt-1">Fashion Templates Marketplace</h1>
          <p className="text-sm text-slate-400 mt-1">
            Discover, license, and publish clothing templates, sewing blocks, textile repeats, and lookbooks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => (user ? setShowPublish(true) : onNavigate('auth'))}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Publish Template
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search templates, textiles, patterns..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B1B4B]/70 border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#00D4FF]"
          />
        </label>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#0B1B4B]/70 border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D4FF]"
        >
          <option value="All">All Categories</option>
          {FASHION_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          aria-label="Filter by asset type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-[#0B1B4B]/70 border border-white/15 text-sm text-white focus:outline-none focus:border-[#00D4FF]"
        >
          <option value="All">All Asset Types</option>
          <option value="Clothing Design Template">Clothing Design Template</option>
          <option value="Sewing Pattern File">Sewing Pattern File</option>
          <option value="Textile Pattern">Textile Pattern</option>
          <option value="Lookbook Template">Lookbook Template</option>
          <option value="Branding Kit">Branding Kit</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl border border-white/10 bg-[#0B1B4B]/30" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#0B1B4B]/30 p-12 text-center space-y-4">
          <ShoppingBag className="w-8 h-8 text-[#00D4FF] mx-auto" />
          <h2 className="text-lg font-display font-bold">No Marketplace Templates Match Yet</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Publish your own fashion template, seamless textile, or lookbook kit to populate the marketplace.
          </p>
          <button
            type="button"
            onClick={() => (user ? setShowPublish(true) : onNavigate('auth'))}
            className="px-5 py-2.5 rounded-xl bg-[#8A2BE2] text-white text-sm font-semibold cursor-pointer"
          >
            Publish First Listing
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const owned = isOwned(item.id) || item.sellerId === user?.uid;
            return (
              <div key={item.id} className="rounded-2xl border border-white/10 bg-[#0B1B4B]/55 p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {item.previewSvg && (
                    <div
                      className="rounded-xl overflow-hidden border border-white/10 bg-[#060D24] max-h-52 flex items-center justify-center"
                      dangerouslySetInnerHTML={{ __html: item.previewSvg }}
                    />
                  )}
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-[#00D4FF]">{item.itemType}</span>
                    <span className="font-mono tabular-nums font-bold text-[#F4B400]">
                      {item.priceCents === 0 ? 'FREE' : formatCurrency(item.priceCents, userPrivate?.currency || 'USD')}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">{item.title}</h3>
                  <p className="text-xs text-slate-400 line-clamp-2">{item.description || 'Licensed fashion design asset.'}</p>
                  <div className="text-xs text-slate-400 flex justify-between pt-1 border-t border-white/10">
                    <span>By {item.sellerName}</span>
                    <span className="font-mono tabular-nums">{item.downloadCount} downloads</span>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-white/15 text-xs font-semibold hover:border-[#00D4FF] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> Preview
                  </button>
                  {owned && item.previewSvg ? (
                    <button
                      type="button"
                      onClick={() => downloadSvgFile(item.previewSvg!, item.title)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Download SVG
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleAcquire(item)}
                      className="flex-1 py-2 rounded-lg bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] text-xs font-bold cursor-pointer"
                    >
                      {item.priceCents === 0 ? 'Claim Free' : 'Purchase'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Preview Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-2xl border border-white/15 bg-[#0B1B4B] p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">{selectedItem.title}</h2>
              <button type="button" onClick={() => setSelectedItem(null)} aria-label="Close" className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            {selectedItem.previewSvg && (
              <div className="rounded-xl overflow-hidden border border-white/10" dangerouslySetInnerHTML={{ __html: selectedItem.previewSvg }} />
            )}
            <p className="text-sm text-slate-300">{selectedItem.description}</p>
            <div className="grid grid-cols-2 gap-3 text-xs bg-[#060D24]/80 rounded-xl p-3 border border-white/10">
              <div>Category: <span className="text-white font-semibold">{selectedItem.category}</span></div>
              <div>License: <span className="text-white font-semibold uppercase">{selectedItem.licenseType}</span></div>
              <div>Creator: <span className="text-white font-semibold">{selectedItem.sellerName}</span></div>
              <div>Downloads: <span className="text-white font-mono tabular-nums">{selectedItem.downloadCount}</span></div>
            </div>
            {isOwned(selectedItem.id) && (
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="w-4 h-4" /> Licensed in your account
              </div>
            )}
          </div>
        </div>
      )}

      {/* Publish Listing Modal */}
      {showPublish && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handlePublish} className="max-w-lg w-full rounded-2xl border border-white/15 bg-[#0B1B4B] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl">Publish to Marketplace</h2>
              <button type="button" onClick={() => setShowPublish(false)} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Template Title</label>
                <input
                  required
                  value={pubTitle}
                  onChange={(e) => setPubTitle(e.target.value)}
                  placeholder="e.g. Tailored Trench Coat Block & Tech Pack"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Asset Type</label>
                  <select
                    value={pubType}
                    onChange={(e) => setPubType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                  >
                    <option value="Clothing Design Template">Clothing Design Template</option>
                    <option value="Sewing Pattern File">Sewing Pattern File</option>
                    <option value="Textile Pattern">Textile Pattern</option>
                    <option value="Lookbook Template">Lookbook Template</option>
                    <option value="Branding Kit">Branding Kit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Category</label>
                  <select
                    value={pubCategory}
                    onChange={(e) => setPubCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                  >
                    {FASHION_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Price (USD, 0 for free)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={pubPriceUsd}
                    onChange={(e) => setPubPriceUsd(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">License</label>
                  <select
                    value={pubLicense}
                    onChange={(e) => setPubLicense(e.target.value as 'personal' | 'commercial' | 'extended')}
                    className="w-full px-3 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                  >
                    <option value="personal">Personal</option>
                    <option value="commercial">Commercial</option>
                    <option value="extended">Extended</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={pubDesc}
                  onChange={(e) => setPubDesc(e.target.value)}
                  placeholder="Describe included files, measurements, and usage rights..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#060D24] border border-white/15 text-sm text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#F4B400] to-[#FFD54F] text-[#060D24] font-bold text-sm cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Publishing...' : 'Publish Listing'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
