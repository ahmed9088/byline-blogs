"use client";

import React from 'react';

interface BylinesLogoProps {
  className?: string;
  size?: number;
  showText?: boolean;
}

export default function BylinesLogo({ className = '', size = 32, showText = true }: BylinesLogoProps) {
  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <span
        aria-hidden="true"
        style={{ width: size, height: size }}
        className="flex shrink-0 items-center justify-center border border-neutral-900 bg-neutral-900 font-serif text-xl font-semibold leading-none text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900"
      >
        B
      </span>
      {showText && (
        <span className="flex items-baseline gap-0.5 font-serif font-semibold tracking-tight">
          <span className="text-neutral-900 dark:text-neutral-50 text-lg">Bylines</span>
          <span className="text-editorial-accent dark:text-editorial-gold text-sm">.dev</span>
        </span>
      )}
    </div>
  );
}
