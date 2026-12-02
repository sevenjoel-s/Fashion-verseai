import React from 'react';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="fvDressGrad" x1="16" y1="8" x2="48" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#8A2BE2" />
            <stop offset="65%" stopColor="#4C1D95" />
            <stop offset="100%" stopColor="#0B1B4B" />
          </linearGradient>
          <linearGradient id="fvGoldRibbon" x1="8" y1="22" x2="54" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F4B400" />
            <stop offset="50%" stopColor="#FFD54F" />
            <stop offset="100%" stopColor="#E69500" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="#0B1B4B" stroke="rgba(244,180,0,0.35)" strokeWidth="1.5" />
        <path d="M29 10H35L34 15H30L29 10Z" fill="#00D4FF" />
        <path
          d="M25 18C27 16 37 16 39 18L42 29L50 51C42 54 22 54 14 51L22 29L25 18Z"
          fill="url(#fvDressGrad)"
          stroke="#FFFFFF"
          strokeWidth="1.2"
          strokeOpacity="0.5"
        />
        <path
          d="M12 24C10 34 24 38 42 42C51 44 50 51 42 54C49 48 45 43 32 39C18 35 12 30 12 24Z"
          fill="url(#fvGoldRibbon)"
        />
        <rect x="44" y="11" width="4" height="4" rx="0.8" fill="#8A2BE2" />
        <rect x="50" y="15" width="4" height="4" rx="0.8" fill="#F4B400" />
        <rect x="46" y="20" width="3.5" height="3.5" rx="0.8" fill="#00D4FF" />
      </svg>
      {!compact && (
        <span className="font-display font-bold tracking-tight text-lg leading-none whitespace-nowrap">
          <span className="text-white">Fashion </span>
          <span className="text-[#A855F7]">Verse </span>
          <span className="text-[#F4B400]">AI</span>
        </span>
      )}
    </span>
  );
}
