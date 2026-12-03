/**
 * @file src/components/catalog/DailyDealsCarousel.tsx
 * @description Khu vực "Deal hời mỗi ngày - Ưu đãi hot hôm nay" theo phần trên ảnh phác thảo 2.jpg:
 * Khung "Deal hời giá sốc" sử dụng chuẩn ProductCard đồng bộ (Đang hot, Thích, -(số lượng)+, Mua ngay, So sánh).
 * [FE-12] Purpose: Displays a deals carousel with quick actions for each product.
 * Related: App.tsx, data/products.ts, ProductCard.tsx.
*/

import React, { useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Flame, Tag } from 'lucide-react';
import { STORE_PRODUCTS } from '../../data/products';
import { Product } from '../../types/store';
import { ProductCard } from './ProductCard';

/**
 * [FE-12-S01] Purpose: Defines the props contract for daily deals carousel.
 * Related: App.tsx, data/products.ts, ProductCard.tsx.
 * File: src/components/catalog/DailyDealsCarousel.tsx.
 */
interface DailyDealsCarouselProps {
  compareIds: string[];
  favoriteIds: string[];
  extraViewsById: Record<string, number>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onViewAllDeals: () => void;
}

/**
 * [FE-12-S02] Purpose: Renders the daily deals carousel interface and connects its props to storefront behavior.
 * Related: App.tsx, data/products.ts, ProductCard.tsx.
 * File: src/components/catalog/DailyDealsCarousel.tsx.
 */
export const DailyDealsCarousel: React.FC<DailyDealsCarouselProps> = ({
  compareIds,
  favoriteIds,
  extraViewsById,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
  onViewAllDeals,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const dealProducts = useMemo(() => {
    const flagged = STORE_PRODUCTS.filter(
      (p) => p.isDailyDeal || (p.originalPrice && p.originalPrice > p.price)
    );
    return flagged.slice(0, 8);
  }, []);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const step = Math.max(trackRef.current.clientWidth * 0.78, 300);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  return (
    <section
      aria-label="Deal hời mỗi ngày - Ưu đãi hot hôm nay"
      className="mx-auto max-w-[1360px] px-4 pt-2 pb-5 sm:px-6 lg:px-8"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#DC2626] text-white">
            <Flame className="h-4 w-4 fill-white" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-bold text-[#0A0A0A] sm:text-xl">
            Deal hời mỗi ngày — <span className="text-[#DC2626]">Ưu đãi hot hôm nay</span>
          </h2>
        </div>
        <button
          type="button"
          onClick={onViewAllDeals}
          className="text-xs sm:text-sm font-semibold text-[#DC2626] hover:underline cursor-pointer"
        >
          Xem tất cả ưu đãi →
        </button>
      </div>

      {/* Khung Deal hời giá sốc sử dụng ProductCard chuẩn */}
      <div className="relative rounded-2xl border-2 border-[#DC2626] bg-gradient-to-b from-[#FEF2F2] via-white to-white p-3.5 sm:p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-lg bg-[#0A0A0A] px-3 py-1.5 text-xs sm:text-sm font-extrabold uppercase tracking-wide text-white">
            <Tag className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
            <span>Deal hời giá sốc</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleScroll('left')}
              aria-label="Xem deal trước"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4D4D8] bg-white text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => handleScroll('right')}
              aria-label="Xem deal tiếp theo"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4D4D8] bg-white text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Hàng ProductCard cuộn ngang (hiển thị 4 thẻ chuẩn trên màn hình rộng) */}
        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory scroll-smooth no-scrollbar"
        >
          {dealProducts.map((product) => {
            const baseViews = product.viewCount ?? product.reviewCount * 16 + 340;
            const liveViews = baseViews + (extraViewsById[product.id] ?? 0);
            return (
              <div
                key={product.id}
                className="w-[calc((100%-16px)/2)] shrink-0 snap-start sm:w-[48%] lg:w-[calc((100%-32px)/3)] xl:w-[calc((100%-48px)/4)]"
              >
                <ProductCard
                  product={product}
                  isCompared={compareIds.includes(product.id)}
                  isFavorite={favoriteIds.includes(product.id)}
                  viewCount={liveViews}
                  onViewDetail={onSelectProduct}
                  onAddToCart={onAddToCart}
                  onBuyNow={onBuyNow}
                  onToggleCompare={onToggleCompare}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
