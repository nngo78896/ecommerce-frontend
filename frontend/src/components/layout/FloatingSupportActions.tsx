/**
 * @file src/components/layout/FloatingSupportActions.tsx
 * @description Floating back-to-top and contact controls shown after scrolling.
 * [FE-40] Purpose: Provides quick page navigation and store contact details.
 * Related: App.tsx, the existing 1800-6868 hotline, and the MobileQuickActions bar.
 */

import React, { useEffect, useState } from 'react';
import { ChevronsUp, Headset, MessageCircle, PhoneCall, X } from 'lucide-react';

/**
 * [FE-40-S01] Purpose: Defines visibility for floating controls over storefront overlays.
 * Related: App.tsx modal, drawer, and product states.
 * File: src/components/layout/FloatingSupportActions.tsx.
 */
interface FloatingSupportActionsProps {
  visible: boolean;
}

/**
 * [FE-40-S02] Purpose: Renders scroll-aware back-to-top and expandable contact actions.
 * Related: App.tsx and the phone contact listed in Footer.tsx.
 * File: src/components/layout/FloatingSupportActions.tsx.
 */
export const FloatingSupportActions: React.FC<FloatingSupportActionsProps> = ({ visible }) => {
  const [hasScrolled, setHasScrolled] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  useEffect(() => {
    const updateScrollState = () => setHasScrolled(window.scrollY > 320);
    updateScrollState();
    window.addEventListener('scroll', updateScrollState, { passive: true });
    return () => window.removeEventListener('scroll', updateScrollState);
  }, []);

  useEffect(() => {
    if (!visible) setContactOpen(false);
  }, [visible]);

  if (!visible || !hasScrolled) return null;

  const scrollToTop = () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <div className="fixed right-4 bottom-[calc(58px+1rem)] z-[45] flex flex-col items-end gap-2 md:bottom-5">
      {contactOpen && (
        <section
          id="floating-contact-details"
          aria-label="Thông tin liên hệ GPA Tools"
          className="mb-1 w-[min(290px,calc(100vw-2rem))] rounded-2xl border border-[#E4E4E7] bg-white p-3.5 text-[#0A0A0A] shadow-[0_12px_36px_rgba(10,10,10,0.2)]"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold">Liên hệ GPA Tools</h2>
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              aria-label="Đóng thông tin liên hệ"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#0A0A0A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <a
            href="tel:18006868"
            className="flex items-center gap-3 rounded-xl border border-[#E4E4E7] p-3 transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2]"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#DC2626]">
              <PhoneCall className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[#71717A]">Gọi hotline</span>
              <span className="block font-mono text-sm font-bold text-[#0A0A0A]">1800-6868</span>
            </span>
          </a>

          <div className="mt-2 flex items-center gap-3 rounded-xl border border-[#E4E4E7] p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#0068FF]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-[#71717A]">Zalo</span>
              <span className="block text-sm font-semibold text-[#0A0A0A]">GPA Tools</span>
              <span className="block text-[11px] text-[#71717A]">Liên kết Zalo đang cập nhật</span>
            </span>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={scrollToTop}
        aria-label="Cuộn lên đầu trang"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-black px-5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#27272A]"
      >
        <span>Lên đầu</span>
        <ChevronsUp className="h-5 w-5" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setContactOpen((isOpen) => !isOpen)}
        aria-expanded={contactOpen}
        aria-controls="floating-contact-details"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#DC0000] px-5 text-sm font-bold text-white shadow-lg transition-colors hover:bg-[#B91C1C]"
      >
        <span>Liên hệ</span>
        <Headset className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
};
