/**
 * @file src/components/layout/Header.tsx
 * @description Thanh đầu trang thiết kế theo cấu trúc Sydney Tools kết hợp thương hiệu GPA (Gia Phúc Ân) Tools:
 * 1. Thanh Promo Banner nhỏ gọn trên cùng: Thông báo khuyến mãi chớp nhoáng & miễn phí vận chuyển (có nút xem ưu đãi & nút đóng).
 * 2. Top Bar (nền đen #141414): 6 cam kết có icon trắng + chữ trắng căn giữa.
 * 3. Main Header (nền đỏ #CC0000, sticky):
 *    - Trái: Logo chữ (G) + chữ GPA TOOLS® in nghiêng đậm màu trắng.
 *    - Giữa: Thanh tìm kiếm nâng cao nền trắng rộng (nhập từ 1 ký tự xổ ngay danh sách gợi ý Thương hiệu, Danh mục, Sản phẩm kèm ảnh + hiệu ứng đổ bóng, bo góc mềm mại; không có kết quả hiển thị "Hiện tại chưa có sản phẩm").
 *    - Phải: Tài khoản + Giỏ hàng (icon xe đẩy trên, tổng tiền phía dưới).
 * 4. Sub-nav Bar (nền đen #0A0A0A): Điều hướng Danh mục, Thương hiệu, Ưu đãi, Tư vấn kỹ thuật, So sánh, Hotline.
 * [FE-26] Purpose: Displays navigation, live search suggestions, and global storefront actions.
 * Related: App.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx, ProductImage.tsx.
*/

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  ChevronDown,
  Flame,
  GitCompareArrows,
  Heart,
  Layers,
  MapPin,
  Menu,
  PackageSearch,
  PhoneCall,
  Search,
  ShieldCheck,
  ShoppingCart,
  Store,
  ThumbsUp,
  Truck,
  User,
  X,
} from 'lucide-react';
import { FEATURED_8_BRANDS, STORE_CATEGORIES } from '../../data/categories';
import { STORE_PRODUCTS } from '../../data/products';
import { FEATURED_CATEGORIES_16 } from '../../data/storeShowcase';
import { Product } from '../../types/store';
import { formatVND, normalizeVietnameseText } from '../../utils/formatters';
import { BrandThumb } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-26-S01] Purpose: Defines the props contract for header.
 * Related: App.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx, ProductImage.tsx.
 * File: src/components/layout/Header.tsx.
 */
interface HeaderProps {
  totalCartItems: number;
  cartSubtotal: number;
  compareCount: number;
  favoriteCount: number;
  searchQuery: string;
  currentUser: { name: string; phone: string } | null;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (categoryId: string) => void;
  onSelectBrand: (brand: string) => void;
  onOpenCart: () => void;
  onGoHome: () => void;
  onOpenAccount: () => void;
  onOpenCompare: () => void;
  onOpenFavorites: () => void;
  onOpenAdvisor: () => void;
  onOpenWarranty: () => void;
  onNavigateSection: (sectionId: string) => void;
  onQuickDeals: () => void;
}

/**
 * Biểu tượng Logo chữ G nằm trong vòng tròn của thương hiệu GPA (Gia Phúc Ân) Tools.
 */
export const GpaLogoMark: React.FC<{ className?: string; variant?: 'default' | 'onRed' }> = ({
  className = 'h-9 w-9',
  variant = 'default',
}) => (
  <svg
    viewBox="0 0 40 40"
    className={className}
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <circle
      cx="20"
      cy="20"
      r="18"
      fill="#0A0A0A"
      stroke={variant === 'onRed' ? '#FFFFFF' : '#DC2626'}
      strokeWidth="2.5"
    />
    <path
      d="M25.5 15.2C24.2 13.7 22.3 13 20.1 13C15.9 13 13 16.1 13 20.2C13 24.4 15.9 27.3 20.3 27.3C24.1 27.3 26.8 25 27 21.1H20.4V18.6H29.8V20.5C29.8 26.2 25.9 30 20.2 30C14.3 30 10 25.9 10 20.2C10 14.4 14.3 10.3 20.1 10.3C23.3 10.3 26 11.4 27.9 13.5L25.5 15.2Z"
      fill="#FFFFFF"
    />
  </svg>
);

/**
 * [FE-26-S02] Purpose: Renders the header interface and connects its props to storefront behavior.
 * Related: App.tsx, data/categories.ts, data/products.ts, BrandThumb.tsx, ProductImage.tsx.
 * File: src/components/layout/Header.tsx.
 */
export const Header: React.FC<HeaderProps> = ({
  totalCartItems,
  cartSubtotal,
  compareCount,
  favoriteCount,
  searchQuery,
  currentUser,
  onSearchChange,
  onSearchSubmit,
  onSelectProduct,
  onSelectCategory,
  onSelectBrand,
  onOpenCart,
  onGoHome,
  onOpenAccount,
  onOpenCompare,
  onOpenFavorites,
  onOpenAdvisor,
  onOpenWarranty,
  onNavigateSection,
  onQuickDeals,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showPromoStrip, setShowPromoStrip] = useState(true);
  const [searchFocused, setSearchFocused] = useState(false);

  const searchWrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleMenuKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleMenuKeyDown);
    return () => window.removeEventListener('keydown', handleMenuKeyDown);
  }, [mobileMenuOpen]);

  const trimmedQuery = searchQuery.trim();
  const normalizedQuery = normalizeVietnameseText(trimmedQuery);
  const hasQuery = trimmedQuery.length > 0;
  const isSingleCharacterQuery = Array.from(normalizedQuery).length === 1;
  const showSuggestions = searchFocused && hasQuery;

  // Từ khóa tìm kiếm phổ biến giúp gợi ý nhanh khi nhập
  const POPULAR_SEARCH_KEYWORDS = useMemo(
    () => [
      'Máy khoan pin',
      'Máy hàn Mig',
      'Máy hàn Que',
      'Máy mài góc',
      'Máy siết bulong',
      'Máy rửa xe cao áp',
      'Máy cân bằng Laser',
      'Máy hút bụi',
      'Máy đục bê tông',
      'Máy cắt sắt',
      'Bộ mũi khoan',
      'Đá cắt đá mài',
      'Pin & Sạc M21',
      'Bộ tuýp đồ nghề',
      'Bảo hộ lao động',
    ],
    []
  );

  // Tổng hợp danh sách thương hiệu chuẩn để gợi ý
  const allBrands = useMemo(() => {
    return Array.from(new Set([...FEATURED_8_BRANDS, ...STORE_PRODUCTS.map((p) => p.brand)]));
  }, []);

  // Khi nhập một ký tự, chỉ gợi ý tên sản phẩm và thương hiệu bắt đầu bằng ký tự đó
  const searchResults = useMemo(() => {
    if (!hasQuery) {
      return {
        keywords: [] as string[],
        products: [] as Product[],
        popularCategories: [] as { id: string; name: string; subtitle: string; isFeatured: boolean }[],
        brands: [] as string[],
      };
    }

    const keywords = isSingleCharacterQuery
      ? []
      : POPULAR_SEARCH_KEYWORDS.filter((kw) =>
          normalizeVietnameseText(kw).includes(normalizedQuery)
        ).slice(0, 5);

    // Ưu tiên sản phẩm bắt đầu bằng truy vấn, rồi mở rộng kết quả khi có nhiều ký tự
    const products = STORE_PRODUCTS.map((product) => {
      const nameNorm = normalizeVietnameseText(product.name);
      const subNorm = normalizeVietnameseText(product.subCategory);
      const brandNorm = normalizeVietnameseText(product.brand);
      const skuText = normalizeVietnameseText(product.variants.map((v) => v.sku).join(' '));

      let priority = 0;
      if (nameNorm.startsWith(normalizedQuery)) priority = 4;
      else if (!isSingleCharacterQuery && nameNorm.includes(normalizedQuery)) priority = 3;
      else if (
        !isSingleCharacterQuery &&
        (subNorm.includes(normalizedQuery) || brandNorm.includes(normalizedQuery))
      ) {
        priority = 2;
      } else if (!isSingleCharacterQuery && skuText.includes(normalizedQuery)) {
        priority = 1;
      }

      return { product, priority };
    })
      .filter((entry) => entry.priority > 0)
      .sort((a, b) => b.priority - a.priority || b.product.reviewCount - a.product.reviewCount)
      .map((entry) => entry.product)
      .slice(0, 6);

    // Ưu tiên danh mục phổ biến (từ 16 danh mục nổi bật + cây danh mục chính)
    const featuredMatches = isSingleCharacterQuery
      ? []
      : FEATURED_CATEGORIES_16.filter((cat) =>
          normalizeVietnameseText(`${cat.name} ${cat.tagline}`).includes(normalizedQuery)
        ).map((cat) => ({
        id: cat.id,
        name: cat.name,
        subtitle: cat.tagline,
        isFeatured: true,
        }));

    const storeCategoryMatches = isSingleCharacterQuery
      ? []
      : STORE_CATEGORIES.filter((cat) => {
          if (cat.id === 'mua-sam-theo-thuong-hieu') return false;
          const hay = normalizeVietnameseText(`${cat.name} ${cat.shortName} ${cat.description}`);
          return hay.includes(normalizedQuery);
        }).map((cat) => ({
          id: cat.id,
          name: cat.name,
          subtitle: cat.description,
          isFeatured: false,
        }));

    const seenNames = new Set<string>();
    const popularCategories = [...featuredMatches, ...storeCategoryMatches]
      .filter((item) => {
        const key = normalizeVietnameseText(item.name);
        if (seenNames.has(key)) return false;
        seenNames.add(key);
        return true;
      })
      .slice(0, 5);

    const brands = allBrands
      .filter((brand) =>
        isSingleCharacterQuery
          ? normalizeVietnameseText(brand).startsWith(normalizedQuery)
          : normalizeVietnameseText(brand).includes(normalizedQuery)
      )
      .slice(0, 4);

    return { keywords, products, popularCategories, brands };
  }, [POPULAR_SEARCH_KEYWORDS, allBrands, hasQuery, isSingleCharacterQuery, normalizedQuery]);

  const totalMatches =
    searchResults.keywords.length +
    searchResults.products.length +
    searchResults.popularCategories.length +
    searchResults.brands.length;

  // Đóng danh sách gợi ý khi click ra ngoài hoặc bấm phím Escape
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchWrapperRef.current &&
        !searchWrapperRef.current.contains(event.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSearchFocused(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleLinkClick = (action: () => void) => {
    setMobileMenuOpen(false);
    action();
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    onSearchSubmit(searchQuery);
  };

  return (
    <>
      {/* 0. Thanh Promo Banner thông báo nhỏ gọn phía trên Header */}
      {showPromoStrip && (
        <div
          role="region"
          aria-label="Khuyến mãi chớp nhoáng và miễn phí vận chuyển"
          className="border-b border-[#FECACA] bg-[#FEF2F2] text-[#7F1D1D]"
        >
          <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <div className="flex flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center font-medium">
              <span className="inline-flex items-center gap-1.5 font-bold text-[#DC2626]">
                <Flame className="h-3.5 w-3.5 shrink-0 fill-[#DC2626] text-[#DC2626]" aria-hidden="true" />
                <span>FLASH SALE HÔM NAY:</span>
              </span>
              <span>
                Giảm đến <strong className="font-bold text-[#0A0A0A]">20%</strong> bộ máy dùng Pin &
                <strong className="ml-1 font-bold text-[#0A0A0A]">Miễn phí vận chuyển</strong> toàn quốc đơn từ 1.500.000₫
              </span>
              <button
                type="button"
                onClick={onQuickDeals}
                className="inline-flex items-center gap-1 rounded bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
              >
                <span>Xem ưu đãi</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowPromoStrip(false)}
              aria-label="Đóng thanh thông báo khuyến mãi"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#991B1B] hover:bg-[#FEE2E2] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* 1. Thanh thông báo cam kết trên cùng (nền đen #141414, icon nét trắng + chữ trắng căn giữa) */}
      <div className="bg-[#141414] text-white border-b border-[#27272A]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-start lg:justify-center gap-6 xl:gap-9 overflow-x-auto px-4 py-2 text-xs font-semibold sm:px-6 lg:px-8 no-scrollbar">
          <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
            <ShieldCheck className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>100% Chính hãng GPA Tools</span>
          </div>

          <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Truck className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>Giao hàng toàn quốc</span>
          </div>

          <div className="hidden sm:inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
            <Store className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>Bảo hành 63 tỉnh thành</span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSection('showrooms')}
            aria-label="Tìm cửa hàng gần bạn"
            className="hidden md:inline-flex shrink-0 items-center gap-2 whitespace-nowrap hover:text-[#FCA5A5] transition-colors cursor-pointer"
          >
            <MapPin className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>Cửa hàng gần bạn</span>
          </button>

          <div className="hidden lg:inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
            <ThumbsUp className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>Giá tốt mỗi ngày</span>
          </div>

          <button
            type="button"
            onClick={onOpenWarranty}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap hover:text-[#FCA5A5] transition-colors cursor-pointer"
          >
            <BellRing className="h-4 w-4 text-white" strokeWidth={1.8} aria-hidden="true" />
            <span>Tra cứu bảo hành</span>
          </button>
        </div>
      </div>

      {/* 2. Thanh Header chính màu đỏ (#CC0000) + Thanh menu đen phía dưới (cố định khi cuộn) */}
      <header className="sticky top-0 z-40 shadow-md">
        <div className="bg-[#CC0000] text-white">
          <div className="mx-auto flex min-h-[72px] max-w-[1360px] flex-wrap items-center justify-between gap-x-1 gap-y-2 px-3 py-2.5 sm:gap-3 sm:px-6 lg:flex-nowrap lg:gap-6 lg:px-8">
            {/* Trái: Logo chữ (G) + GPA TOOLS® */}
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
              className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap"
            >
              <GpaLogoMark variant="onRed" className="h-7 w-7 shrink-0 sm:h-10 sm:w-10" />
              <span className="flex items-start leading-none">
                <span className="text-base font-black italic tracking-tight text-white uppercase group-hover:text-white/90 sm:text-[26px]">
                  GPA TOOLS
                </span>
                <sup className="ml-0.5 mt-0.5 text-[10px] font-bold text-white/90">®</sup>
              </span>
            </a>

            {/* Giữa: Ô tìm kiếm nâng cao + Danh sách gợi ý tức thì (bo góc mềm mại & đổ bóng) */}
            <div
              ref={searchWrapperRef}
              className="relative order-3 w-full lg:order-2 lg:flex-1"
            >
              <form
                onSubmit={handleFormSubmit}
                role="search"
                aria-label="Tìm kiếm công cụ và thiết bị"
                className="flex w-full items-stretch"
              >
                <div className="flex h-11 w-full overflow-hidden rounded-lg bg-white shadow-sm focus-within:ring-2 focus-within:ring-[#0A0A0A]">
                  <input
                    type="search"
                    value={searchQuery}
                    onFocus={() => setSearchFocused(true)}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      setSearchFocused(true);
                    }}
                    placeholder="Tìm kiếm sản phẩm, thương hiệu..."
                    aria-expanded={showSuggestions}
                    aria-autocomplete="list"
                    className="h-full w-full bg-white px-3.5 text-sm text-[#0A0A0A] placeholder:text-[#71717A] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange('')}
                      aria-label="Xóa từ khóa tìm kiếm"
                      className="flex h-full items-center justify-center px-2.5 text-[#71717A] hover:text-[#0A0A0A] cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    type="submit"
                    aria-label="Tìm kiếm"
                    className="flex h-full w-12 shrink-0 items-center justify-center border-l border-[#E4E4E7] bg-white text-[#CC0000] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                  >
                    <Search className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
                  </button>
                </div>
              </form>

              {/* Hộp gợi ý tìm kiếm tức thì (hiệu ứng đổ bóng + bo góc mềm mại) */}
              {showSuggestions && (
                <div
                  role="listbox"
                  aria-label="Gợi ý tìm kiếm sản phẩm và thương hiệu"
                  className="absolute right-0 left-0 top-[calc(100%+8px)] z-50 max-h-[75vh] overflow-y-auto rounded-xl border border-[#E4E4E7] bg-white p-4 text-[#0A0A0A] shadow-[0_20px_48px_rgba(10,10,10,0.22)]"
                >
                  {totalMatches === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
                        <PackageSearch className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <p className="mt-3 text-base font-bold text-[#0A0A0A]">
                        Hiện tại chưa có sản phẩm
                      </p>
                      <p className="mt-1 text-xs text-[#52525B]">
                        Không tìm thấy thiết bị, thương hiệu hoặc danh mục khớp với “{searchQuery}”.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSearchChange('')}
                          className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                        >
                          Xóa từ khóa
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            onOpenAdvisor();
                          }}
                          className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          Nhờ kỹ thuật viên tìm hộ
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* 0. Gợi ý từ khóa tìm kiếm phổ biến */}
                      {searchResults.keywords.length > 0 && (
                        <div>
                          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                            Từ khóa gợi ý
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {searchResults.keywords.map((keyword) => (
                              <button
                                key={keyword}
                                type="button"
                                onClick={() => {
                                  onSearchChange(keyword);
                                  setSearchFocused(false);
                                  onSearchSubmit(keyword);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1 text-xs font-semibold text-[#0A0A0A] hover:border-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors cursor-pointer"
                              >
                                <Search className="h-3 w-3 text-[#71717A]" aria-hidden="true" />
                                <span>{keyword}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 1. Ưu tiên hiển thị Tên sản phẩm phù hợp */}
                      {searchResults.products.length > 0 && (
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                            <span>Sản phẩm gợi ý ({searchResults.products.length})</span>
                            <button
                              type="button"
                              onClick={() => {
                                setSearchFocused(false);
                                onSearchSubmit(searchQuery);
                              }}
                              className="text-[#DC2626] hover:underline cursor-pointer"
                            >
                              Xem tất cả kết quả →
                            </button>
                          </div>
                          <div className="divide-y divide-[#F4F4F5] overflow-hidden rounded-xl border border-[#E4E4E7]">
                            {searchResults.products.map((product) => (
                              <button
                                key={product.id}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  onSelectProduct(product);
                                }}
                                className="flex w-full items-center gap-3 bg-white p-2.5 text-left transition-colors hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <div className="h-12 w-14 shrink-0 overflow-hidden rounded-lg border border-[#E4E4E7] bg-[#F4F4F5]">
                                  <ProductImage
                                    src={product.imageUrl}
                                    alt={product.name}
                                    visualKind={product.visualKind}
                                    brand={product.brand}
                                    className="h-full w-full"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-sm font-bold text-[#0A0A0A]">
                                    {product.name}
                                  </div>
                                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[#52525B]">
                                    <span className="font-semibold text-[#171717]">{product.brand}</span>
                                    <span aria-hidden="true">·</span>
                                    <span className="truncate">{product.subCategory}</span>
                                  </div>
                                </div>
                                <div className="shrink-0 text-right font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                                  {formatVND(product.variants[0].price)}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. Ưu tiên hiển thị Danh mục phổ biến */}
                      {searchResults.popularCategories.length > 0 && (
                        <div>
                          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                            Danh mục phổ biến ({searchResults.popularCategories.length})
                          </div>
                          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                            {searchResults.popularCategories.map((cat) => (
                              <button
                                key={`${cat.isFeatured ? 'feat' : 'cat'}-${cat.id}`}
                                type="button"
                                onClick={() => {
                                  setSearchFocused(false);
                                  onSelectCategory(cat.id);
                                }}
                                className="flex items-center gap-2.5 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2 text-left transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                              >
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0A0A0A] text-white">
                                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-xs font-bold text-[#0A0A0A]">
                                    {cat.name}
                                  </span>
                                  <span className="block truncate text-[11px] text-[#52525B]">
                                    {cat.subtitle}
                                  </span>
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 3. Thương hiệu khớp từ khóa */}
                      {searchResults.brands.length > 0 && (
                        <div>
                          <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#52525B]">
                            <span>Thương hiệu phù hợp ({searchResults.brands.length})</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {searchResults.brands.map((brand) => (
                              <BrandThumb
                                key={brand}
                                brand={brand}
                                compact
                                onClick={() => {
                                  setSearchFocused(false);
                                  onSelectBrand(brand);
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Phải: Tài khoản + Giỏ hàng (xe đẩy trên, tổng tiền dưới) + Menu di động */}
            <div className="order-2 flex shrink-0 items-center gap-0 sm:gap-3 lg:order-3">
              {/* Nút Tài khoản */}
              <button
                type="button"
                onClick={onOpenAccount}
                aria-label={currentUser ? `Tài khoản của ${currentUser.name}` : 'Đăng nhập hoặc đăng ký tài khoản'}
                title={currentUser ? `Tài khoản của ${currentUser.name}` : 'Tài khoản'}
                className="inline-flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded px-1.5 py-1 text-white transition-colors hover:bg-black/15 cursor-pointer sm:px-2.5"
              >
                <User className="h-5 w-5" strokeWidth={2} aria-hidden="true" />
                <span className="mt-0.5 hidden max-w-[96px] truncate text-[11px] font-semibold leading-none sm:inline">
                  {currentUser ? currentUser.name : 'Tài khoản'}
                </span>
              </button>

              {/* Nút Giỏ hàng kiểu stacked icon + tổng tiền giống ảnh mẫu */}
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Mở giỏ hàng, hiện có ${totalCartItems} sản phẩm, tạm tính ${formatVND(cartSubtotal)}`}
                className="relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded px-1.5 py-1 text-white transition-colors hover:bg-black/15 cursor-pointer sm:min-w-[68px] sm:px-2.5"
              >
                <div className="relative">
                  <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} aria-hidden="true" />
                  {totalCartItems > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#0A0A0A] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                      {totalCartItems}
                    </span>
                  )}
                </div>
                <span className="mt-0.5 hidden font-mono text-xs font-bold leading-none tabular-nums sm:block">
                  {formatVND(cartSubtotal)}
                </span>
              </button>

              {/* Nút Menu trên Mobile / Tablet */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-navigation"
                aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded border border-white/30 bg-black/15 text-white hover:bg-black/30 lg:hidden cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* 3. Dải thanh điều hướng đen ngay bên dưới dải đỏ (Desktop) */}
        <div className="hidden lg:block bg-[#0A0A0A] text-[#E4E4E7] border-b border-[#27272A]">
          <div className="mx-auto flex h-10 max-w-[1360px] items-center justify-between gap-4 px-8 text-[13px] font-semibold">
            <nav aria-label="Điều hướng danh mục nhanh" className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => onNavigateSection('danh-muc')}
                className="inline-flex items-center gap-1 py-1.5 text-white hover:text-[#EF4444] transition-colors cursor-pointer"
              >
                <span>Danh mục sản phẩm</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('thuong-hieu')}
                className="py-1.5 hover:text-white transition-colors cursor-pointer"
              >
                Thương hiệu chính hãng
              </button>
              <button
                type="button"
                onClick={onQuickDeals}
                className="py-1.5 text-[#FCA5A5] hover:text-white transition-colors cursor-pointer"
              >
                Ưu đãi nổi bật
              </button>
              <button
                type="button"
                onClick={onOpenAdvisor}
                className="py-1.5 hover:text-white transition-colors cursor-pointer"
              >
                Tư vấn chọn máy
              </button>
              <button
                type="button"
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 py-1.5 hover:text-white transition-colors cursor-pointer"
              >
                <GitCompareArrows className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                <span>So sánh ({compareCount}/3)</span>
              </button>
              <button
                type="button"
                onClick={onOpenFavorites}
                className="inline-flex items-center gap-1.5 py-1.5 hover:text-white transition-colors cursor-pointer"
              >
                <Heart
                  className={`h-3.5 w-3.5 ${
                    favoriteCount > 0 ? 'fill-[#EF4444] text-[#EF4444]' : 'text-[#EF4444]'
                  }`}
                  aria-hidden="true"
                />
                <span>Yêu thích ({favoriteCount})</span>
              </button>
            </nav>

            <div className="flex items-center gap-5 text-xs">
              <span>Liên hệ kỹ thuật</span>
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-white">
                <PhoneCall className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
                <span>1800-6868</span>
              </span>
            </div>
          </div>
        </div>

        {/* Menu mở rộng cho Mobile & Tablet */}
        {mobileMenuOpen && (
          <div id="mobile-navigation" className="border-t border-[#27272A] bg-[#0A0A0A] px-4 py-3 text-white lg:hidden">
            <nav aria-label="Điều hướng di động" className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => handleLinkClick(() => onNavigateSection('danh-muc'))}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-semibold text-white hover:bg-white/10"
              >
                Danh mục sản phẩm (12 nhóm)
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(() => onNavigateSection('thuong-hieu'))}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-semibold text-white hover:bg-white/10"
              >
                Thương hiệu chính hãng
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onQuickDeals)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-semibold text-[#FCA5A5] hover:bg-white/10"
              >
                Ưu đãi nổi bật hôm nay
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onOpenCompare)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                So sánh thông số ({compareCount}/3)
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onOpenFavorites)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Mục yêu thích ({favoriteCount})
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(() => onNavigateSection('showrooms'))}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Cửa hàng gần bạn
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onOpenAdvisor)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Tư vấn kỹ thuật chọn máy
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onOpenWarranty)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10"
              >
                Tra cứu đơn hàng & Bảo hành
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick(onOpenAccount)}
                className="min-h-[44px] rounded-lg px-3 text-left text-sm font-medium text-white hover:bg-white/10 sm:hidden"
              >
                {currentUser ? `Tài khoản: ${currentUser.name}` : 'Tài khoản (Đăng nhập / Đăng ký)'}
              </button>
            </nav>
          </div>
        )}
      </header>
    </>
  );
};
