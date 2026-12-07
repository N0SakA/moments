import React from 'react';

export interface MomentsLogoProps {
  className?: string;
  variant?: 'full' | 'standard' | 'icon' | 'wordmark';
}

export function MomentsLogo({ className = "h-8", variant = 'standard' }: MomentsLogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {variant !== 'wordmark' && (
        <svg viewBox="0 0 100 100" className="h-full aspect-square" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Pages */}
          <path d="M25 85 C10 85 5 70 5 30 C12 70 18 78 25 78 V85 Z" className="text-[#C19B76] fill-current" />
          <path d="M25 95 C5 95 0 80 0 20 C8 80 15 88 25 88 V95 Z" className="text-[#C19B76] fill-current" />
          
          {/* M Body */}
          <g className="text-[#684B38] dark:text-[#F5F5F0] fill-current">
            <rect x="25" y="30" width="12" height="65" />
            <polygon points="25,30 50,75 62,75 37,30" />
            <polygon points="75,30 50,75 38,75 63,30" />
          </g>
          
          {/* Pen */}
          <g className="text-[#684B38] dark:text-[#C19B76] fill-current">
            <path d="M72 15 L84 10 L88 80 L80 95 L72 80 Z" />
            <path d="M84 10 Q95 10 92 30 L88 30 Q90 15 84 10 Z" />
          </g>
        </svg>
      )}
      
      {variant !== 'icon' && (
        <div className="flex flex-col justify-center">
          <span className="font-serif text-[#4A3525] dark:text-[#F5F5F0] text-2xl leading-none tracking-tight pt-1">Moments</span>
          {variant === 'full' && (
            <span className="text-[#4A3525] dark:text-[#F5F5F0] text-[0.45rem] tracking-[0.2em] leading-none mt-1.5 uppercase opacity-80">
              Journal a brighter you
            </span>
          )}
        </div>
      )}
    </div>
  );
}
