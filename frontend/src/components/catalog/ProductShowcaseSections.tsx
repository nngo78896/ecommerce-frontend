/**
 * @file src/components/catalog/ProductShowcaseSections.tsx
 * @description Chuỗi các khối trưng bày sản phẩm theo đúng thứ tự bản phác thảo 2.jpg -> 3.jpg -> 4.jpg:
 * 1. Combo Giá tốt
 * 2. Máy hàn
 * 3. Phụ kiện máy hàn
 * 4. Máy khoan pin
 * 5. Máy siết bulong
 * 6. Máy hút bụi
 * 7. Dụng cụ, Đồ nghề
 * Tất cả đều sử dụng thẻ ProductCard đồng bộ theo mẫu chuẩn (Đang hot, Thích, -(số lượng)+, Thêm vào giỏ, Mua ngay, So sánh).
 * [FE-19] Purpose: Builds product sections by content group and emits view or purchase actions.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
*/

import React, { useMemo, useState } from 'react';
import { STORE_PRODUCTS } from '../../data/products';
import { Product } from '../../types/store';
import { ProductCard } from './ProductCard';

/**
 * [FE-19-S01] Purpose: Defines the data contract for showcase config.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
interface ShowcaseConfig {
  id: string;
  title: string;
  featuredGroupId: string;
  tabs: string[];
  matchProduct: (p: Product, activeTab: string) => boolean;
}

/**
 * [FE-19-S02] Purpose: Provides the showcase bands configuration or data used by this module.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
const SHOWCASE_BANDS: ShowcaseConfig[] = [
  {
    id: 'combo-gia-tot',
    title: 'Combo Giá tốt',
    featuredGroupId: 'combo-gia-tot',
    tabs: ['Tất cả', 'Makita', 'Dekton', 'Hukan', 'Milwaukee', 'Yupai', 'DeWalt'],
    matchProduct: (p, tab) => {
      const inComboPool =
        p.isCombo ||
        (p.categoryId === 'dung-cu-dung-pin' &&
          p.variants.some(
            (v) =>
              v.label.toLowerCase().includes('bộ') || v.label.toLowerCase().includes('combo')
          ));
      if (!inComboPool) return false;
      if (tab === 'Tất cả') return true;
      return p.brand.toLowerCase() === tab.toLowerCase();
    },
  },
  {
    id: 'khu-may-han',
    title: 'Máy hàn',
    featuredGroupId: 'may-han',
    tabs: [
      'Tất cả',
      'Máy hàn Que',
      'Máy hàn Mig',
      'Máy hàn Tig',
      'Máy cắt plasma',
      'Biến thế hàn',
      'Máy hàn laser',
    ],
    matchProduct: (p, tab) => {
      if (p.featuredGroup !== 'may-han') return false;
      if (tab === 'Tất cả') return true;
      return (
        (p.showcaseTag ?? '').toLowerCase() === tab.toLowerCase() ||
        p.subCategory.toLowerCase().includes(tab.replace('Máy ', '').toLowerCase())
      );
    },
  },
  {
    id: 'khu-phu-kien-han',
    title: 'Phụ kiện máy hàn',
    featuredGroupId: 'phu-kien-may-han',
    tabs: ['Tất cả', 'Phụ kiện Que', 'Phụ kiện Tig', 'Phụ kiện Mig', 'Cắt Plasma', 'PK Laser'],
    matchProduct: (p, tab) => {
      if (p.featuredGroup !== 'phu-kien-may-han') return false;
      if (tab === 'Tất cả') return true;
      return (p.showcaseTag ?? '').toLowerCase() === tab.toLowerCase();
    },
  },
  {
    id: 'khu-may-khoan-pin',
    title: 'Máy khoan pin',
    featuredGroupId: 'may-khoan-pin',
    tabs: ['Tất cả', 'Makita', 'DeWalt', 'Dekton', 'Hukan', 'Total', 'Milwaukee'],
    matchProduct: (p, tab) => {
      if (p.featuredGroup !== 'may-khoan-pin') return false;
      if (tab === 'Tất cả') return true;
      return p.brand.toLowerCase() === tab.toLowerCase();
    },
  },
  {
    id: 'khu-may-siet-bulong',
    title: 'Máy siết bulong',
    featuredGroupId: 'may-siet-bulong',
    tabs: ['Tất cả', 'Makita', 'Dekton', 'Hukan', 'Yupai', 'Milwaukee', 'DeWalt'],
    matchProduct: (p, tab) => {
      if (p.featuredGroup !== 'may-siet-bulong') return false;
      if (tab === 'Tất cả') return true;
      return p.brand.toLowerCase() === tab.toLowerCase();
    },
  },
  {
    id: 'khu-may-hut-bui',
    title: 'Máy hút bụi',
    featuredGroupId: 'may-hut-bui',
    tabs: ['Tất cả', 'Stanley', 'Dekton', 'DeWalt', 'Hukan', 'DCA'],
    matchProduct: (p, tab) => {
      if (p.featuredGroup !== 'may-hut-bui') return false;
      if (tab === 'Tất cả') return true;
      return p.brand.toLowerCase() === tab.toLowerCase();
    },
  },
  {
    id: 'khu-dung-cu-do-nghe',
    title: 'Dụng cụ, Đồ nghề',
    featuredGroupId: 'do-nghe',
    tabs: ['Tất cả', 'Bộ tuýp cờ lê', 'Kìm & Tua vít', 'Hộp đồ nghề', 'Đo lường & Thang'],
    matchProduct: (p, tab) => {
      const inPool =
        p.featuredGroup === 'do-nghe' ||
        p.featuredGroup === 'thang-nhom' ||
        p.categoryId === 'dung-cu-cam-tay' ||
        p.categoryId === 'thiet-bi-kiem-tra-do-luong';
      if (!inPool) return false;
      if (tab === 'Tất cả') return true;
      return (p.showcaseTag ?? '').toLowerCase() === tab.toLowerCase();
    },
  },
];

/**
 * [FE-19-S03] Purpose: Defines the props contract for showcase band.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
interface ShowcaseBandProps {
  config: ShowcaseConfig;
  compareIds: string[];
  favoriteIds: string[];
  extraViewsById: Record<string, number>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onExploreGroup: (featuredGroupId: string) => void;
}

/**
 * [FE-19-S04] Purpose: Provides the showcase band configuration or data used by this module.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
const ShowcaseBand: React.FC<ShowcaseBandProps> = ({
  config,
  compareIds,
  favoriteIds,
  extraViewsById,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
  onExploreGroup,
}) => {
  const [activeTab, setActiveTab] = useState<string>('Tất cả');

  const items = useMemo(() => {
    const matched = STORE_PRODUCTS.filter((p) => config.matchProduct(p, activeTab));
    return matched.slice(0, 8);
  }, [config, activeTab]);

  return (
    <section
      id={config.id}
      aria-label={config.title}
      className="scroll-mt-[124px] mx-auto max-w-[1360px] px-4 py-4 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-5">
        {/* Thanh tiêu đề + Sub-tabs thương hiệu / chủng loại bên phải */}
        <div className="mb-5 flex flex-col gap-3 border-b border-[#F4F4F5] pb-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-6 w-1.5 rounded-full bg-[#DC2626]" aria-hidden="true" />
              <h2 className="text-lg font-bold text-[#0A0A0A] sm:text-xl">{config.title}</h2>
            </div>

            <button
              type="button"
              onClick={() => onExploreGroup(config.featuredGroupId)}
              className="text-xs font-semibold text-[#DC2626] hover:underline lg:hidden cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {config.tabs.map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#DC2626] bg-[#DC2626] text-white'
                      : 'border-[#E4E4E7] bg-[#FAFAFA] text-[#27272A] hover:border-[#0A0A0A] hover:bg-white'
                  }`}
                >
                  {tab}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => onExploreGroup(config.featuredGroupId)}
              className="hidden lg:inline-flex items-center pl-2 text-xs font-semibold text-[#DC2626] hover:underline cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>
        </div>

        {/* Lưới 4 cột chuẩn ProductCard đồng bộ như mẫu ảnh đính kèm */}
        {items.length === 0 ? (
          <div className="rounded-xl bg-[#FAFAFA] py-8 text-center text-sm text-[#52525B]">
            Hiện chưa có sản phẩm khớp với mục <strong className="text-[#0A0A0A]">{activeTab}</strong>.{' '}
            <button
              type="button"
              onClick={() => setActiveTab('Tất cả')}
              className="font-semibold text-[#DC2626] underline cursor-pointer"
            >
              Xem tất cả trong {config.title}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {items.map((product) => {
              const baseViews = product.viewCount ?? product.reviewCount * 16 + 340;
              const liveViews = baseViews + (extraViewsById[product.id] ?? 0);
              return (
                <ProductCard
                  key={product.id}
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
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

/**
 * [FE-19-S05] Purpose: Defines the props contract for product showcase sections.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
interface ProductShowcaseSectionsProps {
  compareIds: string[];
  favoriteIds: string[];
  extraViewsById: Record<string, number>;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
  onExploreGroup: (featuredGroupId: string) => void;
}

/**
 * [FE-19-S06] Purpose: Provides the product showcase sections configuration or data used by this module.
 * Related: App.tsx, data/storeShowcase.ts, ProductCard.tsx.
 * File: src/components/catalog/ProductShowcaseSections.tsx.
 */
export const ProductShowcaseSections: React.FC<ProductShowcaseSectionsProps> = ({
  compareIds,
  favoriteIds,
  extraViewsById,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
  onExploreGroup,
}) => {
  return (
    <div aria-label="Chuỗi danh mục máy móc nổi bật">
      {SHOWCASE_BANDS.map((band) => (
        <ShowcaseBand
          key={band.id}
          config={band}
          compareIds={compareIds}
          favoriteIds={favoriteIds}
          extraViewsById={extraViewsById}
          onSelectProduct={onSelectProduct}
          onAddToCart={onAddToCart}
          onBuyNow={onBuyNow}
          onToggleCompare={onToggleCompare}
          onToggleFavorite={onToggleFavorite}
          onExploreGroup={onExploreGroup}
        />
      ))}
    </div>
  );
};
