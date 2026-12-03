/**
 * @file src/components/catalog/CategoryExplorerPage.tsx
 * @description Trang chuyên mục hiển thị khi người dùng nhấp "Xem tất cả" của từng mục
 * hoặc nhấp vào "Khám phá Danh mục nổi bật":
 * - Hiển thị tất cả sản phẩm liên quan, cùng loại, khác màu và các phiên bản cấu hình khác nhau.
 * - Tích hợp đầy đủ thanh FilterToolbar theo mẫu: icon Dạng lưới / Danh sách, Yêu thích,
 *   Cỡ chữ (Chuẩn / Chữ lớn dễ đọc), Lọc nguồn năng lượng, Thương hiệu (có thumbnail),
 *   Sắp xếp và thanh trượt Khoảng giá lọc nhanh.
 * [FE-09] Purpose: Filters, sorts, and displays products in category and search views.
 * Related: App.tsx, FilterToolbar.tsx, ProductCard.tsx, data/products.ts, types/store.ts.
*/

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flame,
  Layers,
  Palette,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import { STORE_PRODUCTS, TRENDING_VIEW_THRESHOLD } from '../../data/products';
import { PUBLIC_IMAGES } from '../../data/imageAssets';
import { FEATURED_CATEGORIES_16 } from '../../data/storeShowcase';
import { CATALOG_MAX_PRICE } from '../../hooks/useStoreState';
import {
  FeaturedCategoryItem,
  FilterState,
  Product,
  ProductVariant,
} from '../../types/store';
import { calcDiscountPercent, formatVND, normalizeVietnameseText } from '../../utils/formatters';
import { BrandLogoMark } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';
import { FilterToolbar } from './FilterToolbar';
import { ProductCard } from './ProductCard';

/**
 * [FE-09-S01] Purpose: Provides the special showcase categories configuration or data used by this module.
 * Related: App.tsx, FilterToolbar.tsx, ProductCard.tsx, data/products.ts, types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
export const SPECIAL_SHOWCASE_CATEGORIES: Record<string, FeaturedCategoryItem> = {
  'deal-hoi-hom-nay': {
    id: 'deal-hoi-hom-nay',
    name: 'Deal hời mỗi ngày — Ưu đãi hot hôm nay',
    tagline: 'Tổng hợp toàn bộ thiết bị & máy móc đang giảm giá sốc tại GPA Tools',
    visualKind: 'drill',
    accentColor: '#DC2626',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    badgeText: 'Deal sốc',
  },
  'combo-gia-tot': {
    id: 'combo-gia-tot',
    name: 'Combo Giá tốt',
    tagline: 'Bộ 2 máy, vali kèm pin sạc & phụ kiện tiết kiệm hơn mua lẻ đến 20%',
    visualKind: 'battery',
    accentColor: '#0A0A0A',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    badgeText: 'Combo tiết kiệm',
  },
  'tat-ca-ket-qua': {
    id: 'tat-ca-ket-qua',
    name: 'Kết quả tìm kiếm & Lọc thiết bị',
    tagline: 'Lọc nhanh theo thương hiệu, nguồn năng lượng, mức giá và sắp xếp theo nhu cầu',
    visualKind: 'drill',
    accentColor: '#DC2626',
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
  },
};

/**
 * [FE-09-S05] Purpose: Defines category-specific quick filters for featured product pages.
 * Related: CategoryExplorerPage.tsx, FilterToolbar.tsx, product attributes in data/products.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
interface CategoryQuickFilter {
  id: string;
  label: string;
  matches: (product: Product) => boolean;
}

/**
 * [FE-09-S06] Purpose: Searches visible product attributes for category quick-filter matches.
 * Related: CATEGORY_QUICK_FILTERS, Product in types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
function getQuickFilterSearchText(product: Product): string {
  return normalizeVietnameseText(
    [
      product.name,
      product.subCategory,
      product.versionLabel,
      product.shortSummary,
      product.description,
      product.statusLabel,
      product.showcaseTag,
      product.highlights.powerOrVoltage,
      product.highlights.performance,
      ...product.specs.flatMap((spec) => [spec.label, spec.value]),
      ...product.variants.flatMap((variant) => [variant.label, variant.sku]),
    ]
      .filter(Boolean)
      .join(' ')
  );
}

/**
 * [FE-09-S07] Purpose: Matches normalized product text and voltage values for quick filters.
 * Related: CATEGORY_QUICK_FILTERS, Product in types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
function matchesQuickFilterText(product: Product, ...terms: string[]): boolean {
  const searchText = getQuickFilterSearchText(product);
  return terms.some((term) => searchText.includes(normalizeVietnameseText(term)));
}

/**
 * [FE-09-S08] Purpose: Matches a product's normalized technical text to an exact voltage value.
 * Related: VOLTAGE_QUICK_FILTERS, Product in types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
function matchesVoltage(product: Product, voltage: string): boolean {
  const escapedVoltage = voltage.replace('.', '\\.');
  return new RegExp(`(^|[^0-9])${escapedVoltage}v(?![0-9])`).test(
    getQuickFilterSearchText(product)
  );
}

/**
 * [FE-09-S09] Purpose: Configures the custom quick-filter buttons for welding, drills, wrenches, and grinders.
 * Related: FilterToolbar.tsx, FEATURED_CATEGORIES_16 in data/storeShowcase.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
const VOLTAGE_QUICK_FILTERS: CategoryQuickFilter[] = [
  { id: 'voltage-40v', label: 'Dùng điện 40V', matches: (product) => matchesVoltage(product, '40') },
  { id: 'voltage-10-8v', label: 'Dùng điện 10.8V', matches: (product) => matchesVoltage(product, '10.8') },
  { id: 'voltage-12v', label: 'Dùng điện 12V', matches: (product) => matchesVoltage(product, '12') },
  { id: 'voltage-14-4v', label: 'Dùng điện 14.4V', matches: (product) => matchesVoltage(product, '14.4') },
  { id: 'voltage-18v', label: 'Dùng điện 18V', matches: (product) => matchesVoltage(product, '18') },
  { id: 'voltage-20v', label: 'Dùng điện 20V', matches: (product) => matchesVoltage(product, '20') },
];

const CATEGORY_QUICK_FILTERS: Record<string, CategoryQuickFilter[]> = {
  'may-han': [
    {
      id: 'welding-2-functions',
      label: 'Máy hàn 2 chức năng',
      matches: (product) => matchesQuickFilterText(product, '2 chức năng', '2 trong 1', '2-in-1'),
    },
    {
      id: 'welding-3-functions',
      label: 'Máy hàn 3 chức năng',
      matches: (product) => matchesQuickFilterText(product, '3 chức năng', '3 trong 1', '3-in-1'),
    },
    {
      id: 'welding-mig',
      label: 'Máy hàn MIG',
      matches: (product) => matchesQuickFilterText(product, 'mig'),
    },
    {
      id: 'welding-tig',
      label: 'Máy hàn TIG',
      matches: (product) => matchesQuickFilterText(product, 'tig'),
    },
    {
      id: 'welding-accessories',
      label: 'Phụ kiện hàn',
      matches: (product) => product.featuredGroup === 'phu-kien-may-han',
    },
    {
      id: 'welding-best-sellers',
      label: 'Máy hàn bán chạy',
      matches: (product) => matchesQuickFilterText(product, 'bán chạy'),
    },
  ],
  'may-khoan-pin': [
    ...VOLTAGE_QUICK_FILTERS,
    {
      id: 'battery-hammer-drill',
      label: 'Máy khoan búa dùng pin',
      matches: (product) => matchesQuickFilterText(product, 'máy khoan búa', 'khoan búa dùng pin'),
    },
    {
      id: 'battery-demolition-hammer',
      label: 'Máy đục bê tông pin',
      matches: (product) =>
        product.powerSource === 'pin' && matchesQuickFilterText(product, 'máy đục bê tông'),
    },
  ],
  'may-siet-bulong': VOLTAGE_QUICK_FILTERS,
  'may-mai': [
    {
      id: 'grinder-concrete-floor',
      label: 'Mài nền bê tông',
      matches: (product) => matchesQuickFilterText(product, 'mài nền bê tông', 'mài sàn bê tông'),
    },
    {
      id: 'grinder-angle',
      label: 'Mài góc',
      matches: (product) => matchesQuickFilterText(product, 'mài góc'),
    },
    {
      id: 'grinder-stone',
      label: 'Mài đá',
      matches: (product) => matchesQuickFilterText(product, 'mài đá', 'đá mài'),
    },
    {
      id: 'grinder-double-wheel',
      label: 'Mài 2 đá',
      matches: (product) => matchesQuickFilterText(product, 'mài 2 đá', 'máy mài hai đá'),
    },
    {
      id: 'grinder-die',
      label: 'Mài khuôn',
      matches: (product) => matchesQuickFilterText(product, 'mài khuôn'),
    },
    {
      id: 'grinder-straight',
      label: 'Mài thẳng',
      matches: (product) => matchesQuickFilterText(product, 'mài thẳng'),
    },
    {
      id: 'grinder-bench',
      label: 'Mài bàn',
      matches: (product) => matchesQuickFilterText(product, 'mài bàn', 'máy mài bàn'),
    },
  ],
};

/**
 * [FE-09-S02] Purpose: Defines the props contract for category explorer page.
 * Related: App.tsx, FilterToolbar.tsx, ProductCard.tsx, data/products.ts, types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
interface CategoryExplorerPageProps {
  featuredCategory: FeaturedCategoryItem;
  initialFilters?: Partial<FilterState>;
  compareIds: string[];
  favoriteIds: string[];
  extraViewsById: Record<string, number>;
  viewMode: 'grid' | 'list';
  easyReadMode: boolean;
  onChangeViewMode: (mode: 'grid' | 'list') => void;
  onToggleEasyRead: (next: boolean) => void;
  onOpenFavorites: () => void;
  onBackHome: () => void;
  onSelectCategoryTab: (category: FeaturedCategoryItem) => void;
  onViewDetail: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onBuyNow: (product: Product, variant: ProductVariant, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
}

/**
 * [FE-09-S03] Purpose: Creates initial category filters from the supplied inputs.
 * Related: App.tsx, FilterToolbar.tsx, ProductCard.tsx, data/products.ts, types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
function createInitialCategoryFilters(overrides?: Partial<FilterState>): FilterState {
  return {
    searchQuery: '',
    categoryId: 'all',
    subCategory: '',
    brand: 'all',
    powerSource: 'all',
    priceRange: 'all',
    minPrice: 0,
    maxPrice: CATALOG_MAX_PRICE,
    sortBy: 'featured',
    ...overrides,
  };
}

/**
 * [FE-09-S04] Purpose: Renders the category explorer page interface and connects its props to storefront behavior.
 * Related: App.tsx, FilterToolbar.tsx, ProductCard.tsx, data/products.ts, types/store.ts.
 * File: src/components/catalog/CategoryExplorerPage.tsx.
 */
export const CategoryExplorerPage: React.FC<CategoryExplorerPageProps> = ({
  featuredCategory,
  initialFilters,
  compareIds,
  favoriteIds,
  extraViewsById,
  viewMode,
  easyReadMode,
  onChangeViewMode,
  onToggleEasyRead,
  onOpenFavorites,
  onBackHome,
  onSelectCategoryTab,
  onViewDetail,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
}) => {
  const [localFilters, setLocalFilters] = useState<FilterState>(() =>
    createInitialCategoryFilters(initialFilters)
  );
  const [selectedColor, setSelectedColor] = useState<string>('all');
  const [selectedQuickFilter, setSelectedQuickFilter] = useState('');
  const [selectedVariantByProduct, setSelectedVariantByProduct] = useState<Record<string, string>>(
    {}
  );
  const quickFilterOptions = CATEGORY_QUICK_FILTERS[featuredCategory.id] ?? [];
  const selectedQuickFilterOption = quickFilterOptions.find(
    (option) => option.id === selectedQuickFilter
  );

  // Reset bộ lọc mỗi khi chuyển sang danh mục mới hoặc cập nhật tiêu chí tìm kiếm mới
  useEffect(() => {
    setLocalFilters(createInitialCategoryFilters(initialFilters));
    setSelectedColor('all');
    setSelectedQuickFilter('');
  }, [featuredCategory.id, initialFilters]);

  // Lấy toàn bộ sản phẩm liên quan theo từng mục ("Xem tất cả" hoặc danh mục nổi bật)
  const categoryProducts = useMemo(() => {
    if (featuredCategory.id === 'may-han' && selectedQuickFilter === 'welding-accessories') {
      return STORE_PRODUCTS.filter((product) => product.featuredGroup === 'phu-kien-may-han');
    }
    if (featuredCategory.id === 'tat-ca-ket-qua') {
      return STORE_PRODUCTS;
    }
    if (featuredCategory.id === 'deal-hoi-hom-nay') {
      return STORE_PRODUCTS.filter(
        (p) => p.isDailyDeal || (p.originalPrice !== undefined && p.originalPrice > p.price)
      );
    }
    if (featuredCategory.id === 'combo-gia-tot') {
      return STORE_PRODUCTS.filter(
        (p) =>
          p.isCombo ||
          (p.categoryId === 'dung-cu-dung-pin' &&
            p.variants.some(
              (v) =>
                v.label.toLowerCase().includes('bộ') ||
                v.label.toLowerCase().includes('combo')
            ))
      );
    }
    if (featuredCategory.id === 'do-nghe') {
      return STORE_PRODUCTS.filter(
        (p) =>
          p.featuredGroup === 'do-nghe' ||
          p.featuredGroup === 'thang-nhom' ||
          p.categoryId === 'dung-cu-cam-tay' ||
          p.categoryId === 'thiet-bi-kiem-tra-do-luong'
      );
    }
    const direct = STORE_PRODUCTS.filter((p) => p.featuredGroup === featuredCategory.id);
    if (direct.length > 0) return direct;
    if (featuredCategory.categoryId) {
      return STORE_PRODUCTS.filter((p) => p.categoryId === featuredCategory.categoryId);
    }
    return STORE_PRODUCTS;
  }, [featuredCategory, selectedQuickFilter]);

  // Tổng hợp thương hiệu có trong danh mục
  const brandsInCategory = useMemo(
    () => Array.from(new Set(categoryProducts.map((p) => p.brand))).sort(),
    [categoryProducts]
  );

  // Tổng hợp tất cả màu sắc khác nhau trong danh mục (cấp sản phẩm + biến thể)
  const colorsInCategory = useMemo(() => {
    const colorMap = new Map<string, string>();
    categoryProducts.forEach((p) => {
      if (p.colorName) {
        colorMap.set(p.colorName, p.colorHex ?? '#0A0A0A');
      }
      p.variants.forEach((v) => {
        if (v.colorName) {
          colorMap.set(v.colorName, v.colorHex ?? '#0A0A0A');
        }
      });
    });
    return Array.from(colorMap.entries()).map(([name, hex]) => ({ name, hex }));
  }, [categoryProducts]);

  // Lọc sản phẩm theo đầy đủ điều kiện của FilterToolbar + từ khóa tìm kiếm + màu sắc
  const visibleProducts = useMemo(() => {
    const queryNorm = normalizeVietnameseText(localFilters.searchQuery);
    const matched = categoryProducts.filter((p) => {
      if (localFilters.subCategory && p.subCategory !== localFilters.subCategory) return false;
      if (localFilters.brand !== 'all' && p.brand !== localFilters.brand) return false;
      if (localFilters.powerSource !== 'all' && p.powerSource !== localFilters.powerSource) {
        return false;
      }
      if (selectedQuickFilterOption && !selectedQuickFilterOption.matches(p)) return false;

      if (localFilters.priceRange === 'custom') {
        if (p.price < localFilters.minPrice || p.price > localFilters.maxPrice) return false;
      } else if (localFilters.priceRange !== 'all') {
        if (localFilters.priceRange === 'under-1m' && p.price >= 1000000) return false;
        if (
          localFilters.priceRange === '1m-3m' &&
          (p.price < 1000000 || p.price > 3000000)
        ) {
          return false;
        }
        if (
          localFilters.priceRange === '3m-6m' &&
          (p.price <= 3000000 || p.price > 6000000)
        ) {
          return false;
        }
        if (localFilters.priceRange === 'over-6m' && p.price <= 6000000) return false;
      }

      if (selectedColor !== 'all') {
        const hasColorOnProduct = p.colorName === selectedColor;
        const hasColorOnVariant = p.variants.some((v) => v.colorName === selectedColor);
        if (!hasColorOnProduct && !hasColorOnVariant) return false;
      }

      if (queryNorm) {
        const skuText = p.variants.map((v) => v.sku).join(' ');
        const hay = normalizeVietnameseText(
          `${p.name} ${p.brand} ${p.sku} ${skuText} ${p.subCategory} ${p.shortSummary} ${p.recommendedFor}`
        );
        if (!hay.includes(queryNorm)) return false;
      }

      return true;
    });

    const sorted = [...matched];
    if (localFilters.sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (localFilters.sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (localFilters.sortBy === 'rating') {
      sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    return sorted;
  }, [categoryProducts, localFilters, selectedColor, selectedQuickFilterOption]);

  // Tạo danh sách phẳng các phiên bản/màu sắc của sản phẩm cùng loại để khách dễ so sánh trực tiếp
  const allColorAndVersionCards = useMemo(() => {
    const entries: {
      key: string;
      product: Product;
      variant: ProductVariant;
      colorName: string;
      colorHex: string;
    }[] = [];

    visibleProducts.forEach((product) => {
      product.variants.forEach((variant) => {
        const colorName = variant.colorName ?? product.colorName ?? 'Tiêu chuẩn';
        const colorHex = variant.colorHex ?? product.colorHex ?? '#0A0A0A';
        if (selectedColor !== 'all' && colorName !== selectedColor) return;
        entries.push({
          key: `${product.id}-${variant.id}`,
          product,
          variant,
          colorName,
          colorHex,
        });
      });
    });

    return entries;
  }, [visibleProducts, selectedColor]);

  const handleResetCategoryFilters = () => {
    setLocalFilters(createInitialCategoryFilters());
    setSelectedColor('all');
    setSelectedQuickFilter('');
  };

  const quickNavItems = useMemo(
    () => [
      SPECIAL_SHOWCASE_CATEGORIES['deal-hoi-hom-nay'],
      SPECIAL_SHOWCASE_CATEGORIES['combo-gia-tot'],
      ...FEATURED_CATEGORIES_16,
    ],
    []
  );

  return (
    <section
      aria-label={`Trang sản phẩm ${featuredCategory.name}`}
      className="mx-auto max-w-[1360px] px-4 py-6 sm:px-6 lg:px-8"
    >
      {/* Thanh điều hướng quay lại trang chủ */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-sm font-semibold text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Quay lại Trang chủ</span>
        </button>

        <span className="text-xs font-medium text-[#52525B]">
          Đang xem: <strong className="text-[#0A0A0A]">{featuredCategory.name}</strong>
        </span>
      </div>

      {/* Dải chuyển nhanh các mục nổi bật & Deal / Combo */}
      <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        {quickNavItems.map((cat) => {
          const isCurrent = cat.id === featuredCategory.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategoryTab(cat)}
              className={`shrink-0 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isCurrent
                  ? 'border-[#DC2626] bg-[#DC2626] text-white'
                  : 'border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#0A0A0A]'
              }`}
            >
              {cat.id === 'deal-hoi-hom-nay' ? 'Deal hời mỗi ngày' : cat.name}
            </button>
          );
        })}
      </div>

      {/* Header giới thiệu mục đang xem */}
      <div className="mb-5 rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA]">
            <ProductImage
              src={featuredCategory.imageUrl}
              alt={featuredCategory.name}
              visualKind={featuredCategory.visualKind}
              accentColor={featuredCategory.accentColor}
              className="h-full w-full"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#DC2626]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trang chuyên mục · Sản phẩm liên quan, khác màu & đa phiên bản</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#0A0A0A] sm:text-3xl">
              {featuredCategory.name}
            </h1>
            <p className="mt-1 text-sm text-[#52525B]">
              {featuredCategory.tagline} · Hiện có{' '}
              <strong className="font-mono text-[#0A0A0A]">{visibleProducts.length}</strong> dòng
              máy và{' '}
              <strong className="font-mono text-[#DC2626]">
                {allColorAndVersionCards.length}
              </strong>{' '}
              phiên bản / màu sắc khác nhau.
            </p>
          </div>
        </div>
      </div>

      {/* Thanh Bộ lọc kỹ thuật chuẩn theo mẫu: Dạng lưới/Danh sách, Yêu thích, Cỡ chữ, Nguồn, Hãng, Khoảng giá lọc nhanh */}
      <FilterToolbar
        filters={localFilters}
        availableBrands={brandsInCategory}
        totalResults={visibleProducts.length}
        easyReadMode={easyReadMode}
        viewMode={viewMode}
        favoriteCount={favoriteIds.length}
        headingTitle={featuredCategory.name}
        sectionIdOverride={`explorer-${featuredCategory.id}`}
        maxPriceLimit={CATALOG_MAX_PRICE}
        hasExtraActiveFilters={selectedColor !== 'all' || selectedQuickFilter !== ''}
        quickFilterSlot={
          quickFilterOptions.length > 0 ? (
            <div
              role="group"
              aria-label={`Lọc nhanh ${featuredCategory.name}`}
              className="flex items-center gap-1.5 overflow-x-auto rounded-lg bg-[#F4F4F5] p-1"
            >
              {quickFilterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selectedQuickFilter === option.id}
                  onClick={() =>
                    setSelectedQuickFilter((current) =>
                      current === option.id ? '' : option.id
                    )
                  }
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer sm:text-sm ${
                    selectedQuickFilter === option.id
                      ? 'bg-[#0A0A0A] text-white shadow-sm'
                      : 'text-[#3F3F46] hover:text-[#0A0A0A]'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          ) : undefined
        }
        onToggleEasyRead={onToggleEasyRead}
        onChangeViewMode={onChangeViewMode}
        onOpenFavorites={onOpenFavorites}
        onChangeFilter={setLocalFilters}
        onResetFilters={handleResetCategoryFilters}
        extraFilterSlot={
          colorsInCategory.length > 0 || localFilters.searchQuery.trim() !== '' ? (
            <div className="space-y-2.5">
              {localFilters.searchQuery.trim() !== '' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#52525B]">
                    <Search className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span>Đang lọc theo từ khóa:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalFilters((prev) => ({ ...prev, searchQuery: '' }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 py-1 font-semibold text-[#DC2626] hover:bg-[#FEE2E2] cursor-pointer"
                  >
                    <span>“{localFilters.searchQuery.trim()}”</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              )}

              {colorsInCategory.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#52525B] mr-1">
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Màu sắc phiên bản:</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedColor('all')}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      selectedColor === 'all'
                        ? 'bg-[#0A0A0A] text-white'
                        : 'bg-[#F4F4F5] text-[#27272A] hover:bg-[#E4E4E7]'
                    }`}
                  >
                    Mọi màu
                  </button>
                  {colorsInCategory.map((color) => (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => setSelectedColor(color.name)}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        selectedColor === color.name
                          ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                          : 'border-[#E4E4E7] bg-white text-[#27272A] hover:border-[#0A0A0A]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-black/15"
                        style={{ backgroundColor: color.hex }}
                        aria-hidden="true"
                      />
                      <span>{color.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : undefined
        }
      />

      {visibleProducts.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-[#D4D4D8] bg-white p-10 text-center">
          <h2 className="text-lg font-bold text-[#0A0A0A]">
            Chưa có sản phẩm khớp với điều kiện lọc hiện tại
          </h2>
          <p className="mt-1.5 text-sm text-[#52525B]">
            Bạn hãy thử mở rộng khoảng giá lọc nhanh hoặc nhấn nút xóa lọc để xem lại toàn bộ sản phẩm trong mục này.
          </p>
          <button
            type="button"
            onClick={handleResetCategoryFilters}
            className="mt-4 min-h-[44px] rounded-lg bg-[#0A0A0A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#DC2626] cursor-pointer"
          >
            Hiển thị tất cả trong mục này
          </button>
        </div>
      ) : (
        <>
          {/* Khu vực 1: Danh sách đầy đủ ProductCard hỗ trợ chế độ Dạng lưới & Danh sách */}
          <div className="mt-6">
            <h2 className="mb-4 text-lg font-bold text-[#0A0A0A]">
              Sản phẩm liên quan ({visibleProducts.length})
            </h2>
            <div
              className={
                viewMode === 'list'
                  ? 'grid grid-cols-1 gap-4'
                  : 'grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4'
              }
            >
              {visibleProducts.map((product) => {
                const baseViews = product.viewCount ?? product.reviewCount * 16 + 340;
                const liveViews = baseViews + (extraViewsById[product.id] ?? 0);
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    viewMode={viewMode}
                    isCompared={compareIds.includes(product.id)}
                    isFavorite={favoriteIds.includes(product.id)}
                    viewCount={liveViews}
                    onViewDetail={onViewDetail}
                    onAddToCart={(item, qty) => onAddToCart(item, item.variants[0], qty)}
                    onBuyNow={(item, qty) => onBuyNow(item, item.variants[0], qty)}
                    onToggleCompare={onToggleCompare}
                    onToggleFavorite={onToggleFavorite}
                  />
                );
              })}
            </div>
          </div>

          {/* Khu vực 2: So sánh nhanh từng Phiên bản & Màu sắc cùng loại */}
          <div className="mt-8 rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#0A0A0A] sm:text-lg">
                  So sánh nhanh các Phiên bản & Màu sắc cùng loại ({allColorAndVersionCards.length})
                </h2>
                <p className="text-xs text-[#52525B]">
                  Chọn đúng màu vỏ, dung lượng pin hoặc cấu hình phù hợp trước khi bấm Mua ngay
                </p>
              </div>
            </div>

            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:gap-3.5 md:grid-cols-3 xl:grid-cols-4">
              {allColorAndVersionCards.map(({ key, product, variant, colorName, colorHex }) => {
                const discount = calcDiscountPercent(variant.price, variant.originalPrice);
                const liveViews =
                  (product.viewCount ?? product.reviewCount * 16 + 340) +
                  (extraViewsById[product.id] ?? 0);
                const isHot = liveViews >= TRENDING_VIEW_THRESHOLD;
                const isSelected =
                  (selectedVariantByProduct[product.id] ?? product.variants[0].id) === variant.id;

                return (
                  <div
                    key={key}
                    className={`group flex flex-col justify-between rounded-xl border p-3.5 transition-all hover:shadow-md ${
                      isSelected
                        ? 'border-[#DC2626] bg-[#FEF2F2]/40'
                        : 'border-[#E4E4E7] bg-white hover:border-[#0A0A0A]'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-[#F4F4F5]">
                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          className="block h-full w-full cursor-pointer"
                        >
                          <ProductImage
                            src={product.imageUrl}
                            alt={`${product.name} - ${variant.label}`}
                            visualKind={product.visualKind}
                            brand={product.brand}
                            accentColor={colorHex}
                            loading="lazy"
                            className="h-full w-full"
                          />
                        </button>
                        {isHot && (
                          <span className="pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            <Flame className="h-3 w-3 fill-white" aria-hidden="true" />
                            <span>Đang hot</span>
                          </span>
                        )}
                        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md border border-[#E4E4E7] bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#0A0A0A]">
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/20"
                            style={{ backgroundColor: colorHex }}
                            aria-hidden="true"
                          />
                          <span>{colorName}</span>
                        </span>
                      </div>

                      <div className="mt-2.5 flex min-w-0 items-center justify-between gap-2 text-[11px] text-[#52525B]">
                        <span className="inline-flex min-w-0 items-center gap-1 font-semibold text-[#0A0A0A]">
                          <BrandLogoMark brand={product.brand} size="xs" />
                          <span className="truncate">{product.brand}</span>
                        </span>
                        <span className="min-w-0 truncate text-right font-mono">{variant.sku}</span>
                      </div>

                      <h3 className="mt-1 line-clamp-2 text-sm font-bold text-[#0A0A0A]">
                        <button
                          type="button"
                          onClick={() => onViewDetail(product)}
                          className="text-left hover:text-[#DC2626] cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>

                      <p className="mt-1 rounded bg-[#F4F4F5] px-2 py-1 text-xs font-medium text-[#27272A]">
                        Phiên bản: <strong className="text-[#0A0A0A]">{variant.label}</strong>
                      </p>
                    </div>

                    <div className="mt-3 border-t border-[#F4F4F5] pt-2.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-mono text-base font-bold text-[#DC2626] tabular-nums">
                          {formatVND(variant.price)}
                        </span>
                        {discount && (
                          <span className="text-xs font-semibold text-[#15803D]">-{discount}%</span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedVariantByProduct((prev) => ({
                              ...prev,
                              [product.id]: variant.id,
                            }));
                            onAddToCart(product, variant, 1);
                          }}
                          className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-lg bg-[#0A0A0A] px-2.5 text-xs font-semibold text-white hover:bg-[#27272A] cursor-pointer"
                        >
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>Thêm vào giỏ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onBuyNow(product, variant, 1)}
                          className="inline-flex h-9 flex-1 items-center justify-center rounded-lg bg-[#DC2626] px-2.5 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          Mua ngay
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
