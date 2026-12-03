/**
 * @file src/components/catalog/FeaturedCategoryGrid.tsx
 * @description Khu vực "Khám phá Danh mục nổi bật" (14 danh mục kèm ảnh thumbnails to rõ)
 * nằm ngay dưới Deal hời mỗi ngày và Mua sắm theo thương hiệu (theo bản phác thảo 2.jpg).
 * Khi nhấp vào bất kỳ mục nào sẽ chuyển sang trang hiển thị các sản phẩm cùng loại,
 * cùng loại nhưng khác màu và các phiên bản khác nhau của dòng sản phẩm đó.
 * [FE-14] Purpose: Displays featured category tiles and emits category selection events.
 * Related: App.tsx, data/storeShowcase.ts, types/store.ts.
*/

import React from 'react';
import { ArrowRight, LayoutGrid } from 'lucide-react';
import { FEATURED_CATEGORIES_16 } from '../../data/storeShowcase';
import { FeaturedCategoryItem } from '../../types/store';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-14-S03] Purpose: Hides category tiles intentionally excluded from the featured grid.
 * Related: FEATURED_CATEGORIES_16 in data/storeShowcase.ts, quick category navigation.
 * File: src/components/catalog/FeaturedCategoryGrid.tsx.
 */
const VISIBLE_FEATURED_CATEGORIES = FEATURED_CATEGORIES_16.filter(
  (category) => category.id !== 'may-hut-bui' && category.id !== 'bao-ho-lao-dong'
);

/**
 * [FE-14-S01] Purpose: Defines the props contract for featured category grid.
 * Related: App.tsx, data/storeShowcase.ts, types/store.ts.
 * File: src/components/catalog/FeaturedCategoryGrid.tsx.
 */
interface FeaturedCategoryGridProps {
  onSelectFeaturedCategory: (category: FeaturedCategoryItem) => void;
}

/**
 * [FE-14-S02] Purpose: Renders the featured category grid interface and connects its props to storefront behavior.
 * Related: App.tsx, data/storeShowcase.ts, types/store.ts.
 * File: src/components/catalog/FeaturedCategoryGrid.tsx.
 */
export const FeaturedCategoryGrid: React.FC<FeaturedCategoryGridProps> = ({
  onSelectFeaturedCategory,
}) => {
  return (
    <section
      id="kham-pha-danh-muc"
      aria-label="Khám phá danh mục nổi bật"
      className="scroll-mt-[124px] mx-auto max-w-[1360px] px-4 py-5 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-6">
        {/* Đầu mục */}
        <div className="mb-5 flex flex-col gap-2 border-b border-[#F4F4F5] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0A0A0A] text-white">
              <LayoutGrid className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A] sm:text-xl">
                Khám phá Danh mục nổi bật
              </h2>
              <p className="text-xs text-[#52525B]">
                Chọn nhóm máy để xem đầy đủ sản phẩm cùng loại, các màu vỏ & phiên bản cấu hình khác nhau
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#DC2626]">
            14 nhóm công cụ chủ lực · Nhấp để mở trang riêng
          </span>
        </div>

        {/* Lưới 14 thẻ danh mục to rõ kèm ảnh đại diện */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {VISIBLE_FEATURED_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectFeaturedCategory(cat)}
              className="group relative flex flex-col items-center rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-2.5 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#DC2626] hover:bg-white hover:shadow-md cursor-pointer"
            >
              {cat.badgeText && (
                <span className="absolute top-1.5 right-1.5 z-10 rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {cat.badgeText}
                </span>
              )}

              <div className="aspect-square w-full overflow-hidden rounded-lg border border-[#E4E4E7] bg-white">
                <ProductImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  visualKind={cat.visualKind}
                  accentColor={cat.accentColor}
                  loading="lazy"
                  className="h-full w-full"
                />
              </div>

              <div className="mt-2.5 w-full">
                <div className="line-clamp-1 text-xs sm:text-[13px] font-bold text-[#0A0A0A] group-hover:text-[#DC2626] transition-colors">
                  {cat.name}
                </div>
                <div className="mt-0.5 line-clamp-1 text-[10.5px] text-[#52525B]">
                  {cat.tagline}
                </div>
              </div>

              <span className="mt-1.5 inline-flex items-center gap-0.5 text-[10.5px] font-semibold text-[#DC2626] opacity-0 transition-opacity group-hover:opacity-100">
                <span>Xem các bản</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
