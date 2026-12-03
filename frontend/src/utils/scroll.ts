/**
 * @file src/utils/scroll.ts
 * @description Tiện ích cuộn trang mượt mà (smooth scrolling) có tự động bù trừ chiều cao thanh Header cố định
 * để khu vực danh mục hoặc mục tiêu không bị thanh Header che khuất khi di chuyển tới.
 * [FE-37] Purpose: Scrolls smoothly to page sections while accounting for the fixed header.
 * Related: App.tsx, HeroShowcase.tsx, section navigation buttons.
*/

/**
 * Cuộn mượt đến phần tử theo `elementId` với khoảng đệm an toàn dưới thanh Header sticky.
 * Tôn trọng tùy chọn `prefers-reduced-motion` của trình duyệt.
 */
export function smoothScrollToElement(elementId: string, extraOffsetPx = 16): void {
  window.setTimeout(() => {
    window.requestAnimationFrame(() => {
      const target = document.getElementById(elementId);
      if (!target) return;

      const stickyHeader = document.querySelector('header');
      const headerHeight = stickyHeader
        ? stickyHeader.getBoundingClientRect().height
        : 112;

      const targetTop =
        target.getBoundingClientRect().top + window.scrollY - headerHeight - extraOffsetPx;

      const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
      ).matches;

      window.scrollTo({
        top: Math.max(0, targetTop),
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  }, 50);
}
