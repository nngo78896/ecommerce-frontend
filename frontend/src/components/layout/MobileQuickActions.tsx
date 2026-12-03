/**
 * @file src/components/layout/MobileQuickActions.tsx
 * @description Thanh công cụ nổi 'Quick Actions' cố định ở cạnh dưới màn hình điện thoại (< 768px):
 * - Gồm 4 nút truy cập nhanh: Trang chủ, Tra cứu, Gọi kỹ thuật và Giỏ hàng.
 * - Đảm bảo vùng chạm lớn >= 52px, rõ chữ, tiện dụng cho cả người trung niên & cao tuổi mà không cần cuộn trang.
 * [FE-27] Purpose: Provides fixed quick actions for mobile storefront users.
 * Related: App.tsx callbacks for home, lookup, technical support, and cart.
*/

import React from 'react';
import { Home, PhoneCall, ShieldCheck, ShoppingCart } from 'lucide-react';

/**
 * [FE-27-S01] Purpose: Defines the props contract for mobile quick actions.
 * Related: App.tsx callbacks for home, lookup, technical support, and cart.
 * File: src/components/layout/MobileQuickActions.tsx.
 */
interface MobileQuickActionsProps {
  totalCartItems: number;
  onGoHome: () => void;
  onOpenWarranty: () => void;
  onOpenAdvisor: () => void;
  onOpenCart: () => void;
}

/**
 * [FE-27-S02] Purpose: Renders the mobile quick actions interface and connects its props to storefront behavior.
 * Related: App.tsx callbacks for home, lookup, technical support, and cart.
 * File: src/components/layout/MobileQuickActions.tsx.
 */
export const MobileQuickActions: React.FC<MobileQuickActionsProps> = ({
  totalCartItems,
  onGoHome,
  onOpenWarranty,
  onOpenAdvisor,
  onOpenCart,
}) => {
  return (
    <nav
      aria-label="Thanh công cụ nhanh trên điện thoại"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E4E4E7] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(10,10,10,0.1)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-4 items-stretch">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#171717] active:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <Home className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="text-[11px] font-semibold leading-none">Trang chủ</span>
        </button>

        <button
          type="button"
          onClick={onOpenWarranty}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#171717] active:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <ShieldCheck className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
          <span className="text-[11px] font-semibold leading-none">Tra cứu</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdvisor}
          className="flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#DC2626] active:bg-[#FEF2F2] transition-colors cursor-pointer"
        >
          <PhoneCall className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          <span className="text-[11px] font-bold leading-none">Gọi kỹ thuật</span>
        </button>

        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Mở giỏ hàng, hiện có ${totalCartItems} sản phẩm`}
          className="relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[#0A0A0A] active:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          <div className="relative">
            <ShoppingCart className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
            {totalCartItems > 0 && (
              <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                {totalCartItems}
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold leading-none">Giỏ hàng</span>
        </button>
      </div>
    </nav>
  );
};
