import React from 'react';
import { BrandMark } from './BrandMark';
import type { PublicRoute } from './PublicNavbar';

export function Footer({ onNavigate }: { onNavigate: (route: PublicRoute, studioTab?: string) => void }) {
  return (
    <footer className="border-t border-white/10 bg-[#050A1C] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandMark />
          <p className="text-xs text-slate-400 leading-relaxed">
            Design · Create · Wear the Future. Commercial-grade AI fashion design studio, technical CAD patterns, textiles, and lookbooks.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">AI Studios</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <button type="button" onClick={() => onNavigate('studio', 'collections')} className="hover:text-[#00D4FF] cursor-pointer">
                Collection Generator
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('studio', 'designer')} className="hover:text-[#00D4FF] cursor-pointer">
                Clothing & Sketch Studio
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('studio', 'patterns')} className="hover:text-[#00D4FF] cursor-pointer">
                Sewing Pattern CAD Studio
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('studio', 'textiles')} className="hover:text-[#00D4FF] cursor-pointer">
                Textile & Color Studio
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Platform</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <button type="button" onClick={() => onNavigate('explore')} className="hover:text-[#00D4FF] cursor-pointer">
                Explore All Tools
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('marketplace')} className="hover:text-[#00D4FF] cursor-pointer">
                Fashion Marketplace
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('community')} className="hover:text-[#00D4FF] cursor-pointer">
                Creator Community
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('pricing')} className="hover:text-[#00D4FF] cursor-pointer">
                Plans & AI Credits
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-3">Company & Legal</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li>
              <button type="button" onClick={() => onNavigate('help')} className="hover:text-[#00D4FF] cursor-pointer">
                Tutorials & Help Center
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#00D4FF] cursor-pointer">
                About Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#00D4FF] cursor-pointer">
                Contact Us
              </button>
            </li>
            <li className="flex gap-4 pt-1">
              <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-white cursor-pointer">
                Privacy
              </button>
              <button type="button" onClick={() => onNavigate('terms')} className="hover:text-white cursor-pointer">
                Terms
              </button>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-5 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <span>© {new Date().getFullYear()} Fashion Verse AI. All rights reserved.</span>
        <span>Technical patterns require physical fitting before production.</span>
      </div>
    </footer>
  );
}
