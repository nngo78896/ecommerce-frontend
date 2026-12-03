/**
 * @file src/components/catalog/FilterToolbar.tsx
 * @description Thanh bộ lọc trực quan tương thích mọi thiết bị (Mobile, Tablet, Desktop)
 * với bảng màu Đỏ - Đen - Trắng và nút chuyển "Chữ lớn dễ đọc".
 * [FE-15] Purpose: Provides brand, power-source, price, sorting, and view filters.
 * Related: CategoryExplorerPage.tsx, types/store.ts, BrandThumb.tsx.
*/

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Heart,
  LayoutGrid,
  List,
  RotateCcw,
  SlidersHorizontal,
  Store,
  Type as TypeIcon,
} from 'lucide-react';
import { STORE_CATEGORIES } from '../../data/categories';
import { CATALOG_MAX_PRICE, getPriceBoundsForRange } from '../../hooks/useStoreState';
import { FilterState, PowerSource } from '../../types/store';
import { formatVND } from '../../utils/formatters';
import { BrandLogoMark, getBrandMeta } from '../common/BrandThumb';

/**
 * [FE-15-S01] Purpose: Defines the props contract for filter toolbar.
 * Related: CategoryExplorerPage.tsx, types/store.ts, BrandThumb.tsx.
 * File: src/components/catalog/FilterToolbar.tsx.
 */
interface FilterToolbarProps {
  filters: FilterState;
  availableBrands: string[];
  totalResults: number;
  easyReadMode: boolean;
  viewMode: 'grid' | 'list';
  favoriteCount: number;
  arrivalKey?: number;
  headingTitle?: string;
  sectionIdOverride?: string;
  maxPriceLimit?: number;
  hasExtraActiveFilters?: boolean;
  quickFilterSlot?: React.ReactNode;
  extraFilterSlot?: React.ReactNode;
  onToggleEasyRead: (next: boolean) => void;
  onChangeViewMode: (mode: 'grid' | 'list') => void;
  onOpenFavorites: () => void;
  onChangeFilter: (updater: (prev: FilterState) => FilterState) => void;
  onResetFilters: () => void;
}

/**
 * [FE-15-S02] Purpose: Provides the power source tabs configuration or data used by this module.
 * Related: CategoryExplorerPage.tsx, types/store.ts, BrandThumb.tsx.
 * File: src/components/catalog/FilterToolbar.tsx.
 */
const POWER_SOURCE_TABS: { value: PowerSource | 'all'; label: string }[] = [
  { value: 'all', label: 'Tất cả nguồn' },
  { value: 'pin', label: 'Dùng Pin sạc' },
  { value: 'dien', label: 'Dùng Điện 220V' },
  { value: 'thucong', label: 'Dụng cụ cơ' },
];

/**
 * [FE-15-S03] Purpose: Provides the filter toolbar configuration or data used by this module.
 * Related: CategoryExplorerPage.tsx, types/store.ts, BrandThumb.tsx.
 * File: src/components/catalog/FilterToolbar.tsx.
 */
export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filters,
  availableBrands,
  totalResults,
  easyReadMode,
  viewMode,
  favoriteCount,
  arrivalKey = 0,
  headingTitle,
  sectionIdOverride,
  maxPriceLimit = CATALOG_MAX_PRICE,
  hasExtraActiveFilters = false,
  quickFilterSlot,
  extraFilterSlot,
  onToggleEasyRead,
  onChangeViewMode,
  onOpenFavorites,
  onChangeFilter,
  onResetFilters,
}) => {
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const brandDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!brandMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (brandDropdownRef.current && !brandDropdownRef.current.contains(e.target as Node)) {
        setBrandMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBrandMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [brandMenuOpen]);

  const effectiveMaxLimit = Math.max(maxPriceLimit, 1000000);

  const activeCategoryName =
    headingTitle ??
    (filters.categoryId === 'all'
      ? 'Tất cả thiết bị & công cụ'
      : STORE_CATEGORIES.find((c) => c.id === filters.categoryId)?.name ?? 'Danh mục');

  const hasActiveFilters =
    hasExtraActiveFilters ||
    (!headingTitle && filters.categoryId !== 'all') ||
    filters.subCategory !== '' ||
    filters.brand !== 'all' ||
    filters.powerSource !== 'all' ||
    filters.priceRange !== 'all' ||
    filters.minPrice > 0 ||
    filters.maxPrice < effectiveMaxLimit ||
    filters.searchQuery.trim() !== '';

  const sectionId =
    sectionIdOverride ??
    (filters.categoryId !== 'all' ? `khu-vuc-${filters.categoryId}` : 'khu-vuc-tat-ca');

  return (
    <div
      id={sectionId}
      key={arrivalKey}
      className={`scroll-mt-[132px] space-y-4 rounded-xl border border-[#E4E4E7] bg-white p-4 sm:p-5 transition-colors ${
        arrivalKey > 0 ? 'animate-category-arrive' : ''
      }`}
    >
      {/* Hàng 1: Tiêu đề danh mục hiện tại + Nút cỡ chữ dễ đọc */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#52525B]">
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bộ lọc kỹ thuật</span>
            {filters.subCategory && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#DC2626]">{filters.subCategory}</span>
              </>
            )}
          </div>
          <h2 className="mt-0.5 text-xl font-bold text-[#0A0A0A] sm:text-2xl">
            {activeCategoryName}{' '}
            <span className="font-mono text-base font-medium text-[#52525B] tabular-nums">
              ({totalResults})
            </span>
          </h2>
        </div>

        {/* Bộ chuyển chế độ xem Lưới / Danh sách + Mục yêu thích + Cỡ chữ dễ đọc */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Chế độ xem: Dạng lưới / Dạng danh sách */}
          <div
            role="group"
            aria-label="Chế độ xem sản phẩm"
            className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F5] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              aria-pressed={viewMode === 'grid'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Dạng lưới</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              aria-pressed={viewMode === 'list'}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#0A0A0A] text-white shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Danh sách</span>
            </button>
          </div>

          {/* Nút mở nhanh Mục yêu thích */}
          <button
            type="button"
            onClick={onOpenFavorites}
            className="inline-flex min-h-[44px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0A] hover:border-[#DC2626] hover:text-[#DC2626] transition-colors cursor-pointer"
          >
            <Heart
              className={`h-3.5 w-3.5 ${
                favoriteCount > 0 ? 'fill-[#DC2626] text-[#DC2626]' : 'text-[#DC2626]'
              }`}
              aria-hidden="true"
            />
            <span>Yêu thích ({favoriteCount})</span>
          </button>

          <div
            role="group"
            aria-label="Điều chỉnh cỡ chữ hiển thị"
            className="inline-flex items-center gap-1 rounded-lg bg-[#F4F4F5] p-1"
          >
            <span className="inline-flex items-center gap-1.5 px-2.5 text-xs font-medium text-[#52525B]">
              <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Cỡ chữ:</span>
            </span>
            <button
              type="button"
              onClick={() => onToggleEasyRead(false)}
              className={`min-h-[36px] rounded-md px-2.5 sm:px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                !easyReadMode
                  ? 'bg-white text-[#0A0A0A] shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Chuẩn
            </button>
            <button
              type="button"
              onClick={() => onToggleEasyRead(true)}
              className={`min-h-[36px] rounded-md px-2.5 sm:px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                easyReadMode
                  ? 'bg-[#DC2626] text-white shadow-sm'
                  : 'text-[#52525B] hover:text-[#0A0A0A]'
              }`}
            >
              Chữ lớn dễ đọc
            </button>
          </div>
        </div>
      </div>

      {/* Hàng 2: Thanh lọc theo Nguồn năng lượng + Thương hiệu + Mức giá + Sắp xếp */}
      <div className="flex flex-col gap-3 border-t border-[#E4E4E7] pt-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Nhóm tab lọc nguồn năng lượng cuộn ngang gọn trên mobile */}
        {quickFilterSlot ?? (
          <div
            role="group"
            aria-label="Lọc theo nguồn năng lượng"
            className="flex items-center gap-1.5 overflow-x-auto rounded-lg bg-[#F4F4F5] p-1"
          >
            {POWER_SOURCE_TABS.map((tab) => {
              const isActive = filters.powerSource === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() =>
                    onChangeFilter((prev) => ({ ...prev, powerSource: tab.value }))
                  }
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0A0A0A] text-white shadow-sm'
                      : 'text-[#3F3F46] hover:text-[#0A0A0A]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Các ô chọn Thương hiệu (có thumbnail), Mức giá, Sắp xếp */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:flex lg:flex-wrap lg:items-center">
          {/* Dropdown chọn thương hiệu tùy chỉnh hiển thị hình thumbnail của từng hãng */}
          <div ref={brandDropdownRef} className="relative w-full lg:w-auto">
            <button
              id="filter-brand"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={brandMenuOpen}
              onClick={() => setBrandMenuOpen((prev) => !prev)}
              className="flex min-h-[42px] w-full lg:min-w-[205px] items-center justify-between gap-2 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] hover:border-[#0A0A0A] focus:border-[#DC2626] focus:outline-none cursor-pointer"
            >
              <span className="flex min-w-0 items-center gap-2">
                {filters.brand === 'all' ? (
                  <>
                    <Store className="h-4 w-4 shrink-0 text-[#52525B]" aria-hidden="true" />
                    <span className="truncate">Tất cả thương hiệu</span>
                  </>
                ) : (
                  <>
                    <BrandLogoMark brand={filters.brand} size="xs" />
                    <span className="truncate font-semibold">Hãng {filters.brand}</span>
                  </>
                )}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#52525B] transition-transform ${
                  brandMenuOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {brandMenuOpen && (
              <div
                role="listbox"
                aria-label="Danh sách thương hiệu có hình thumbnail"
                className="absolute left-0 top-[calc(100%+6px)] z-40 max-h-80 w-full min-w-[240px] overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-1.5 shadow-[0_18px_40px_rgba(10,10,10,0.18)]"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={filters.brand === 'all'}
                  onClick={() => {
                    onChangeFilter((prev) => ({ ...prev, brand: 'all' }));
                    setBrandMenuOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                    filters.brand === 'all'
                      ? 'bg-[#FEF2F2] font-semibold text-[#DC2626]'
                      : 'text-[#0A0A0A] hover:bg-[#F4F4F5]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0A0A0A] text-white">
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span>Tất cả thương hiệu</span>
                  </span>
                  {filters.brand === 'all' && <Check className="h-4 w-4 shrink-0" />}
                </button>

                <div className="my-1 border-t border-[#F4F4F5]" />

                {availableBrands.map((brand) => {
                  const isSelected = filters.brand === brand;
                  const meta = getBrandMeta(brand);
                  return (
                    <button
                      key={brand}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChangeFilter((prev) => ({ ...prev, brand }));
                        setBrandMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FEF2F2] text-[#DC2626]'
                          : 'text-[#0A0A0A] hover:bg-[#F4F4F5]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <BrandLogoMark brand={brand} size="sm" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            Hãng {brand}
                          </span>
                          <span className="block truncate text-[11px] text-[#52525B]">
                            {meta.tagline}
                          </span>
                        </span>
                      </span>
                      {isSelected && <Check className="h-4 w-4 shrink-0 text-[#DC2626]" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <label className="sr-only" htmlFor="filter-price">
            Chọn khoảng giá
          </label>
          <select
            id="filter-price"
            value={filters.priceRange}
            onChange={(e) => {
              const nextRange = e.target.value as FilterState['priceRange'];
              const bounds = getPriceBoundsForRange(nextRange);
              onChangeFilter((prev) => ({
                ...prev,
                priceRange: nextRange,
                ...bounds,
              }));
            }}
            className="min-h-[42px] w-full lg:w-auto rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] focus:border-[#DC2626] focus:outline-none"
          >
            <option value="all">Tất cả mức giá</option>
            <option value="under-1m">Dưới 1 triệu</option>
            <option value="1m-3m">Từ 1 – 3 triệu</option>
            <option value="3m-6m">Từ 3 – 6 triệu</option>
            <option value="over-6m">Trên 6 triệu</option>
            {filters.priceRange === 'custom' && (
              <option value="custom">Tùy chỉnh khoảng giá</option>
            )}
          </select>

          <label className="sr-only" htmlFor="filter-sort">
            Sắp xếp sản phẩm
          </label>
          <select
            id="filter-sort"
            value={filters.sortBy}
            onChange={(e) =>
              onChangeFilter((prev) => ({
                ...prev,
                sortBy: e.target.value as FilterState['sortBy'],
              }))
            }
            className="min-h-[42px] w-full lg:w-auto rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm font-medium text-[#0A0A0A] focus:border-[#DC2626] focus:outline-none"
          >
            <option value="featured">Sắp xếp: Nổi bật</option>
            <option value="price-asc">Giá: Thấp đến cao</option>
            <option value="price-desc">Giá: Cao đến thấp</option>
            <option value="rating">Đánh giá cao nhất</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex min-h-[42px] items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D4D4D8] px-3 py-2 text-sm font-medium text-[#27272A] hover:bg-[#F4F4F5] transition-colors cursor-pointer sm:col-span-3 lg:col-span-1"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Xóa lọc</span>
            </button>
          )}
        </div>
      </div>

      {/* Hàng 3: Thanh trượt khoảng giá hai đầu (Range Slider) trực quan */}
      <div className="border-t border-[#F4F4F5] pt-3.5">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="font-semibold text-[#0A0A0A]">Khoảng giá lọc nhanh:</span>
            <span className="inline-flex items-center gap-1.5 rounded-md bg-[#FEF2F2] px-2.5 py-1 font-mono text-xs sm:text-sm font-bold text-[#DC2626] tabular-nums">
              <span>{formatVND(filters.minPrice)}</span>
              <span aria-hidden="true" className="text-[#52525B]">—</span>
              <span>{formatVND(filters.maxPrice)}</span>
            </span>
          </div>

          <div className="relative flex h-8 w-full items-center sm:max-w-md lg:max-w-lg">
            {/* Thanh nền xám */}
            <div className="h-2 w-full rounded-full bg-[#E4E4E7]" />
            {/* Thanh vùng giá đang chọn màu đỏ */}
            <div
              className="absolute h-2 rounded-full bg-[#DC2626]"
              style={{
                left: `${(Math.min(filters.minPrice, effectiveMaxLimit) / effectiveMaxLimit) * 100}%`,
                width: `${(Math.max(0, Math.min(filters.maxPrice, effectiveMaxLimit) - Math.min(filters.minPrice, effectiveMaxLimit)) / effectiveMaxLimit) * 100}%`,
              }}
            />

            {/* Thanh trượt giá tối thiểu */}
            <label htmlFor="price-slider-min" className="sr-only">
              Giá tối thiểu
            </label>
            <input
              id="price-slider-min"
              type="range"
              min={0}
              max={effectiveMaxLimit}
              step={100000}
              value={Math.min(filters.minPrice, effectiveMaxLimit)}
              onChange={(e) => {
                const nextMin = Math.min(Number(e.target.value), filters.maxPrice - 200000);
                onChangeFilter((prev) => ({
                  ...prev,
                  priceRange:
                    nextMin <= 0 && prev.maxPrice >= effectiveMaxLimit ? 'all' : 'custom',
                  minPrice: Math.max(0, nextMin),
                }));
              }}
              className="gpa-range-slider absolute inset-0 w-full z-20"
            />

            {/* Thanh trượt giá tối đa */}
            <label htmlFor="price-slider-max" className="sr-only">
              Giá tối đa
            </label>
            <input
              id="price-slider-max"
              type="range"
              min={0}
              max={effectiveMaxLimit}
              step={100000}
              value={Math.min(filters.maxPrice, effectiveMaxLimit)}
              onChange={(e) => {
                const nextMax = Math.max(Number(e.target.value), filters.minPrice + 200000);
                onChangeFilter((prev) => ({
                  ...prev,
                  priceRange:
                    prev.minPrice <= 0 && nextMax >= effectiveMaxLimit ? 'all' : 'custom',
                  maxPrice: Math.min(effectiveMaxLimit, nextMax),
                }));
              }}
              className="gpa-range-slider absolute inset-0 w-full z-30"
            />
          </div>
        </div>
      </div>

      {/* Hàng mở rộng tùy chọn (ví dụ bộ lọc màu sắc trên trang chuyên mục) */}
      {extraFilterSlot && (
        <div className="border-t border-[#F4F4F5] pt-3.5">{extraFilterSlot}</div>
      )}
    </div>
  );
};
