/**
 * @file src/components/catalog/HeroShowcase.tsx
 * @description Bố cục phần đầu trang 3 cột + Dải thương hiệu:
 * - Cột trái: 12 danh mục sản phẩm (CategoryMegaMenu) với hiệu ứng xổ menu con có icon & thumbnail
 * - Cột giữa: Hero Banner chính
 * - Cột phải: Danh sách "SẢN PHẨM NỔI BẬT" kèm ảnh thumbnail, giá bán, giá gốc/giảm % và nút (+) thêm nhanh vào giỏ (theo mẫu ảnh đính kèm)
 * - Ngay bên dưới: Dải 8 thương hiệu tự động cuộn từ phải sang trái
 * [FE-16] Purpose: Combines the mega-menu, hero banner, featured products, and brand strip.
 * Related: App.tsx, CategoryMegaMenu.tsx, BrandMarqueeStrip.tsx, data/products.ts.
*/

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { HERO_BANNER_IMAGE, STORE_PRODUCTS } from '../../data/products';
import { PUBLIC_IMAGES } from '../../data/imageAssets';
import { FilterState, Product } from '../../types/store';
import { calcDiscountPercent, formatVND } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';
import { BrandMarqueeStrip } from './BrandMarqueeStrip';
import { CategoryMegaMenu } from './CategoryMegaMenu';

/**
 * [FE-16-S01] Purpose: Defines the props contract for hero showcase.
 * Related: App.tsx, CategoryMegaMenu.tsx, BrandMarqueeStrip.tsx, data/products.ts.
 * File: src/components/catalog/HeroShowcase.tsx.
 */
interface HeroShowcaseProps {
  activeCategoryId: string;
  activeBrand: string;
  suppressCategoryHover: boolean;
  onCategoryHoverSuppressionEnd: () => void;
  onSelectFilter: (partial: Partial<FilterState>) => void;
  onSelectBrand: (brand: string) => void;
  onSelectProduct: (product: Product) => void;
  onQuickAddToCart: (product: Product) => void;
  onOpenAdvisor: () => void;
  onScrollToCatalog: (targetCategoryId?: string) => void;
}

/**
 * [FE-16-S03] Purpose: Defines hero slide imagery, copy, and related catalog destinations.
 * Related: HeroShowcase and category routes in App.tsx.
 * File: src/components/catalog/HeroShowcase.tsx.
 */
interface HeroBanner {
  image: string;
  alt: string;
  eyebrow: string;
  title: string;
  description: string;
  action: string;
  targetCategoryId?: string;
}

const HERO_BANNERS: HeroBanner[] = [
  {
    image: HERO_BANNER_IMAGE,
    alt: 'Bộ dụng cụ dùng pin trong xưởng làm việc',
    eyebrow: 'Công cụ chính hãng',
    title: 'Công cụ & thiết bị kỹ thuật cho mọi công việc',
    description:
      'Đầy đủ dụng cụ dùng pin, dùng điện, đồ nghề cầm tay và thiết bị kỹ thuật cho thợ và gia đình.',
    action: 'Khám phá sản phẩm',
  },
  {
    image: PUBLIC_IMAGES.cordlessDrill,
    alt: 'Máy khoan pin dùng cho công việc thi công',
    eyebrow: 'Dụng cụ dùng pin',
    title: 'Mạnh mẽ, linh hoạt, sẵn sàng thi công',
    description:
      'Khám phá các dòng máy khoan pin và phụ kiện chính hãng phù hợp cho xưởng, công trình và gia đình.',
    action: 'Xem máy dùng pin',
    targetCategoryId: 'dung-cu-dung-pin',
  },
  {
    image: PUBLIC_IMAGES.laserLevel,
    alt: 'Máy cân bằng laser hỗ trợ đo đạc công trình',
    eyebrow: 'Thiết bị đo lường',
    title: 'Đo chính xác, thi công chuẩn từng milimet',
    description:
      'Tìm thiết bị đo lường và máy cân bằng laser hỗ trợ căn chỉnh nhanh, rõ và chính xác.',
    action: 'Khám phá thiết bị đo',
    targetCategoryId: 'thiet-bi-kiem-tra-do-luong',
  },
  {
    image: PUBLIC_IMAGES.pressureWasher,
    alt: 'Máy rửa xe áp lực cao cho gia đình và xưởng dịch vụ',
    eyebrow: 'Máy rửa áp lực',
    title: 'Làm sạch nhanh với thiết bị phù hợp',
    description:
      'Chọn máy rửa xe và thiết bị vệ sinh áp lực cho nhu cầu gia đình, gara và xưởng dịch vụ.',
    action: 'Xem máy rửa áp lực',
    targetCategoryId: 'may-rua-ap-luc',
  },
];

/**
 * [FE-16-S02] Purpose: Provides the hero showcase configuration or data used by this module.
 * Related: App.tsx, CategoryMegaMenu.tsx, BrandMarqueeStrip.tsx, data/products.ts.
 * File: src/components/catalog/HeroShowcase.tsx.
 */
export const HeroShowcase: React.FC<HeroShowcaseProps> = ({
  activeCategoryId,
  activeBrand,
  suppressCategoryHover,
  onCategoryHoverSuppressionEnd,
  onSelectFilter,
  onSelectBrand,
  onSelectProduct,
  onQuickAddToCart,
  onOpenAdvisor,
  onScrollToCatalog,
}) => {
  const [addedProductId, setAddedProductId] = useState<string | null>(null);
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setActiveBannerIndex((current) => (current + 1) % HERO_BANNERS.length);
    }, 2000);
    return () => window.clearInterval(timerId);
  }, []);

  // Chọn 4 sản phẩm nổi bật (ưu tiên sản phẩm đang giảm giá & có ảnh rõ nét)
  const trendingProducts = useMemo(() => {
    const discounted = STORE_PRODUCTS.filter(
      (p) => p.originalPrice && p.originalPrice > p.price
    );
    const pool = discounted.length >= 4 ? discounted : STORE_PRODUCTS;
    return pool.slice(0, 4);
  }, []);

  const handleQuickAdd = (product: Product) => {
    onQuickAddToCart(product);
    setAddedProductId(product.id);
    window.setTimeout(() => {
      setAddedProductId((current) => (current === product.id ? null : current));
    }, 1100);
  };

  return (
    <section
      aria-label="Danh mục, Hero Banner, Sản phẩm nổi bật và Thương hiệu"
      className="mx-auto max-w-[1360px] px-4 pt-5 pb-6 sm:px-6 lg:px-8"
    >
      {/* Lưới 3 cột trên Desktop: Danh mục | Hero Banner chính | Danh sách Sản phẩm nổi bật */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[250px_minmax(0,1fr)_310px] xl:grid-cols-[260px_minmax(0,1fr)_336px] lg:items-stretch">
        {/* Cột 1: Danh mục 12 nhóm */}
        <CategoryMegaMenu
          activeCategoryId={activeCategoryId}
          onSelectFilter={(partial) => {
            onSelectFilter(partial);
            onScrollToCatalog(partial.categoryId);
          }}
          onSelectProduct={onSelectProduct}
          onSelectBrand={onSelectBrand}
          suppressHoverUntilExit={suppressCategoryHover}
          onHoverSuppressionEnd={onCategoryHoverSuppressionEnd}
        />

        {/* Cột 2: Hero Banner chính ở giữa */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Banner giới thiệu sản phẩm"
          className="group relative flex min-h-[360px] flex-col justify-between overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#0A0A0A] sm:min-h-[400px] lg:min-h-[460px]"
        >
          {HERO_BANNERS.map((banner, index) => (
            <div
              key={banner.eyebrow}
              aria-hidden={activeBannerIndex !== index}
              className={`absolute inset-0 transition-opacity duration-700 ${
                activeBannerIndex === index ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={banner.image}
                alt={activeBannerIndex === index ? banner.alt : ''}
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A]/95 via-[#0A0A0A]/55 to-[#0A0A0A]/15"
              />
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setActiveBannerIndex(
                (current) => (current - 1 + HERO_BANNERS.length) % HERO_BANNERS.length
              )
            }
            aria-label="Xem banner trước"
            className="absolute left-2 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-white/30 bg-black/45 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/70 sm:left-3"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() =>
              setActiveBannerIndex((current) => (current + 1) % HERO_BANNERS.length)
            }
            aria-label="Xem banner tiếp theo"
            className="absolute right-2 top-1/2 z-20 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg border border-white/30 bg-black/45 text-white shadow-md backdrop-blur-sm transition-colors hover:bg-black/70 sm:right-3"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative z-10 flex min-h-[360px] flex-1 flex-col justify-between px-12 py-5 pb-14 sm:min-h-[400px] sm:px-14 sm:py-7 sm:pb-16 lg:min-h-[460px]">
            <div>
              <span className="inline-block rounded-md bg-[#DC2626] px-2.5 py-1 text-xs font-semibold text-white">
                {HERO_BANNERS[activeBannerIndex].eyebrow}
              </span>
            </div>

            <div
              className="max-w-xl space-y-3"
              aria-live="off"
            >
              <h1
                className="text-2xl font-bold tracking-tight text-white sm:text-3xl xl:text-[34px] xl:leading-[1.18]"
                style={{ textWrap: 'balance' }}
              >
                {HERO_BANNERS[activeBannerIndex].title}
              </h1>
              <p className="text-sm leading-relaxed text-[#E4E4E7] sm:text-[15px]">
                {HERO_BANNERS[activeBannerIndex].description}
              </p>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() =>
                    onScrollToCatalog(HERO_BANNERS[activeBannerIndex].targetCategoryId)
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
                >
                  <span>{HERO_BANNERS[activeBannerIndex].action}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onOpenAdvisor}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                >
                  <Compass className="h-4 w-4" aria-hidden="true" />
                  <span>Tư vấn chọn máy</span>
                </button>
              </div>
            </div>
          </div>

          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2">
            {HERO_BANNERS.map((banner, index) => (
              <button
                key={banner.eyebrow}
                type="button"
                onClick={() => setActiveBannerIndex(index)}
                aria-label={`Chuyển đến banner ${index + 1}`}
                aria-pressed={activeBannerIndex === index}
                className={`h-2.5 w-2.5 rounded-full border border-white transition-all ${
                  activeBannerIndex === index
                    ? 'scale-110 bg-white'
                    : 'bg-white/35 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Cột 3: Danh sách Sản phẩm nổi bật (Trending Products) theo mẫu ảnh đính kèm */}
        <aside
          aria-label="Danh sách sản phẩm nổi bật"
          className="flex flex-col rounded-xl border border-[#E4E4E7] bg-white p-3.5 sm:p-4"
        >
          {/* Tiêu đề SẢN PHẨM NỔI BẬT */}
          <div className="flex items-center justify-between gap-2 border-b border-[#E4E4E7] pb-2.5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 shrink-0 text-[#15803D]" strokeWidth={2.4} aria-hidden="true" />
              <span className="rounded bg-[#DC2626] px-2 py-0.5 text-xs font-extrabold tracking-wide text-white uppercase">
                Sản phẩm nổi bật
              </span>
            </div>
          </div>

          {/* Danh sách sản phẩm kèm thumbnail, giá, giá sale và nút (+) thêm nhanh */}
          <div className="mt-2 grid flex-1 grid-cols-1 divide-y divide-[#F4F4F5] sm:grid-cols-2 sm:gap-x-4 sm:divide-y-0 lg:grid-cols-1 lg:divide-y">
            {trendingProducts.map((product) => {
              const discount = calcDiscountPercent(product.price, product.originalPrice);
              const isJustAdded = addedProductId === product.id;

              return (
                <div
                  key={product.id}
                  className="group flex items-center gap-3 py-2.5"
                >
                  {/* Thumbnail sản phẩm */}
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    aria-label={`Xem chi tiết ${product.name}`}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] cursor-pointer"
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      visualKind={product.visualKind}
                      brand={product.brand}
                      loading="lazy"
                      className="h-full w-full"
                    />
                  </button>

                  {/* Tên máy + Giá bán + Nhãn giảm % */}
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="line-clamp-2 text-left text-[12.5px] font-semibold leading-snug text-[#0A0A0A] group-hover:text-[#DC2626] transition-colors cursor-pointer"
                    >
                      {product.name}
                    </button>

                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                        {formatVND(product.price)}
                      </span>
                      {discount && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D]">
                          <Tag className="h-3 w-3 fill-[#15803D] text-[#15803D]" aria-hidden="true" />
                          <span>-{discount}%</span>
                        </span>
                      )}
                      {product.originalPrice && product.originalPrice > product.price && (
                        <span className="font-mono text-[11px] text-[#71717A] line-through tabular-nums">
                          {formatVND(product.originalPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Nút dấu (+) thêm nhanh vào giỏ hàng giống mẫu ảnh */}
                  <button
                    type="button"
                    onClick={() => handleQuickAdd(product)}
                    aria-label={`Thêm nhanh ${product.name} vào giỏ hàng`}
                    title="Thêm nhanh vào giỏ hàng"
                    className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white transition-colors cursor-pointer ${
                      isJustAdded
                        ? 'bg-[#15803D]'
                        : 'bg-[#0A0A0A] hover:bg-[#DC2626]'
                    }`}
                  >
                    {isJustAdded ? (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Dải 8 Thương hiệu chạy tự động từ phải sang trái */}
      <BrandMarqueeStrip
        activeBrand={activeBrand}
        onSelectBrand={onSelectBrand}
      />
    </section>
  );
};
