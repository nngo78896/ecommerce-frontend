/**
 * @file src/App.tsx
 * @description Giao diện chính (Storefront) của GPA (Gia Phúc Ân) Tools:
 * - Tông màu Đỏ - Đen - Trắng, Responsive đa thiết bị
 * - Bố cục theo đúng thứ tự phác thảo 1 -> 2 -> 3 -> 4 -> 5:
 *   Header -> Hero 3 cột & 8 Thương hiệu -> Deal hời mỗi ngày -> Khám phá Danh mục nổi bật (14 mục)
 *   -> Combo Giá tốt -> Máy hàn -> Phụ kiện máy hàn -> Máy khoan pin -> Máy siết bulong
 *   -> Máy hút bụi -> Dụng cụ, Đồ nghề -> Bộ lọc & Lưới sản phẩm -> Giải pháp cho người thợ
 *   -> Kiến thức & Hướng dẫn -> Review thực tế (TikTok) & Tin tức nổi bật -> Hỗ trợ & Footer (kèm bản đồ).
 * [FE-01] Purpose: Coordinates the storefront, URL routing, shared state, and page composition.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
*/

import React, { useEffect, useRef, useState } from 'react';
import { Compass, GitCompareArrows, PhoneCall, ShieldCheck, X } from 'lucide-react';
import { AccountModal } from './components/account/AccountModal';
import { TechnicalAdvisorModal } from './components/advisor/TechnicalAdvisorModal';
import { CartDrawer } from './components/cart/CartDrawer';
import {
  CategoryExplorerPage,
  SPECIAL_SHOWCASE_CATEGORIES,
} from './components/catalog/CategoryExplorerPage';
import { BrandCatalogLanding } from './components/catalog/BrandCatalogLanding';
import { CommunityMediaSection } from './components/catalog/CommunityMediaSection';
import { DailyDealsCarousel } from './components/catalog/DailyDealsCarousel';
import { FeaturedCategoryGrid } from './components/catalog/FeaturedCategoryGrid';
import { HeroShowcase } from './components/catalog/HeroShowcase';
import { ProductDetailModal } from './components/catalog/ProductDetailModal';
import { ProductShowcaseSections } from './components/catalog/ProductShowcaseSections';
import { CompareDrawer } from './components/compare/CompareDrawer';
import { FavoritesDrawer } from './components/favorites/FavoritesDrawer';
import { Footer } from './components/layout/Footer';
import { BreadcrumbItem, Breadcrumbs } from './components/layout/Breadcrumbs';
import { FloatingSupportActions } from './components/layout/FloatingSupportActions';
import { Header } from './components/layout/Header';
import { MobileQuickActions } from './components/layout/MobileQuickActions';
import { WarrantyLookupModal } from './components/warranty/WarrantyLookupModal';
import { STORE_CATEGORIES } from './data/categories';
import { STORE_PRODUCTS } from './data/products';
import { FEATURED_CATEGORIES_16 } from './data/storeShowcase';
import { useStoreState } from './hooks/useStoreState';
import { FeaturedCategoryItem, FilterState, Product } from './types/store';
import { normalizeVietnameseText } from './utils/formatters';
import { smoothScrollToElement } from './utils/scroll';

/**
 * [FE-01-S01] Purpose: Converts values using the to path slug mapping.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
 * File: src/App.tsx.
 */
function toPathSlug(value: string): string {
  return normalizeVietnameseText(value)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * [FE-01-S02] Purpose: Implements the app behavior.
 * Related: Header, Breadcrumbs, catalog components, useStoreState, category and product data.
 * File: src/App.tsx.
 */
export default function App() {
  const {
    cartItems,
    totalCartItems,
    cartSubtotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    placeOrder,
    orders,
    compareIds,
    compareProducts,
    toggleCompare,
    clearCompare,
    favoriteIds,
    favoriteProducts,
    toggleFavorite,
    filters,
    setFilters,
    applyQuickFilter,
    easyReadMode,
    setEasyReadMode,
  } = useStoreState();

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [activeFeaturedCategory, setActiveFeaturedCategory] =
    useState<FeaturedCategoryItem | null>(null);
  const [activeBrandPage, setActiveBrandPage] = useState<string | null>(null);
  const [explorerInitialFilters, setExplorerInitialFilters] = useState<
    Partial<FilterState> | undefined
  >(undefined);
  const [cartOpen, setCartOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [warrantyOpen, setWarrantyOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [currentUser, setCurrentUser] = useState<{
    name: string;
    phone: string;
    email?: string;
  } | null>(null);
  const [extraViewsById, setExtraViewsById] = useState<Record<string, number>>({});
  const [suppressCategoryHover, setSuppressCategoryHover] = useState(false);
  const productReturnPathRef = useRef<string | null>(null);
  const lastRoutePathRef = useRef(window.location.pathname);

  const updatePath = (path: string, replace = false) => {
    if (window.location.pathname === path) {
      lastRoutePathRef.current = path;
      return;
    }
    if (replace) {
      window.history.replaceState(null, '', path);
    } else {
      window.history.pushState(null, '', path);
    }
    lastRoutePathRef.current = path;
  };

  const categoryPath = (
    category: FeaturedCategoryItem,
    initialFilters?: Partial<FilterState>
  ) => {
    const categoryId = category.categoryId ?? category.id;
    const segments = [toPathSlug(categoryId)];
    if (category.routeSegment) {
      segments.push(category.routeSegment);
    } else if (initialFilters?.subCategory) {
      segments.push(toPathSlug(initialFilters.subCategory));
    }
    return `/${segments.join('/')}`;
  };

  const handleOpenProduct = (product: Product) => {
    productReturnPathRef.current = window.location.pathname;
    updatePath(
      `/${toPathSlug(product.categoryId)}/${toPathSlug(product.subCategory)}/${toPathSlug(product.slug)}`
    );
    setExtraViewsById((prev) => ({
      ...prev,
      [product.id]: (prev[product.id] ?? 0) + 1,
    }));
    setSelectedProduct(product);
  };

  const handleCloseProduct = () => {
    const returnPath = productReturnPathRef.current;
    productReturnPathRef.current = null;
    if (returnPath && returnPath !== window.location.pathname) {
      window.history.back();
      return;
    }
    setSelectedProduct(null);
    const product = selectedProduct;
    if (product) {
      const category = STORE_CATEGORIES.find((item) => item.id === product.categoryId);
      if (category) {
        const categoryItem: FeaturedCategoryItem = {
          id: category.id,
          name: category.name,
          tagline: category.description,
          visualKind: category.visualKind,
          accentColor: '#DC2626',
          categoryId: category.id,
        };
        const parentFilters = { categoryId: category.id, subCategory: product.subCategory };
        updatePath(categoryPath(categoryItem, parentFilters), true);
        setActiveFeaturedCategory(categoryItem);
        setExplorerInitialFilters(parentFilters);
      } else {
        updatePath('/', true);
      }
    }
  };

  const handleGoHome = () => {
    productReturnPathRef.current = null;
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveFeaturedCategory(null);
    setExplorerInitialFilters(undefined);
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenFeaturedCategory = (
    category: FeaturedCategoryItem,
    initialFilterOverrides?: Partial<FilterState>
  ) => {
    productReturnPathRef.current = null;
    setActiveBrandPage(null);
    updatePath(categoryPath(category, initialFilterOverrides));
    setSelectedProduct(null);
    setExplorerInitialFilters(initialFilterOverrides);
    setActiveFeaturedCategory(category);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenBrandPage = (brand: string) => {
    productReturnPathRef.current = null;
    setSelectedProduct(null);

    if (brand === 'all') {
      updatePath('/mua-sam-theo-thuong-hieu');
      setActiveBrandPage('all');
      setActiveFeaturedCategory(null);
      setExplorerInitialFilters(undefined);
      setFilters((prev) => ({ ...prev, brand: 'all' }));
    } else {
      const canonicalBrand = STORE_PRODUCTS.find(
        (product) => toPathSlug(product.brand) === toPathSlug(brand)
      )?.brand;
      if (!canonicalBrand) {
        updatePath('/', true);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      updatePath(
        `/mua-sam-theo-thuong-hieu/${toPathSlug(canonicalBrand)}`
      );
      setActiveBrandPage(canonicalBrand);
      setActiveFeaturedCategory({
        ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
        name: `Sản phẩm chính hãng ${canonicalBrand}`,
        tagline: `Khám phá toàn bộ sản phẩm ${canonicalBrand} đang phân phối tại GPA Tools`,
      });
      setExplorerInitialFilters({ brand: canonicalBrand });
      setFilters((prev) => ({ ...prev, brand: canonicalBrand }));
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const showCurrentRoute = () => {
      const currentPath = window.location.pathname;
      const previousPath = lastRoutePathRef.current;
      lastRoutePathRef.current = currentPath;
      const segments = currentPath.split('/').filter(Boolean);
      const firstSegment = segments[0] ?? '';

      if (!firstSegment) {
        if (previousPath !== '/') {
          setSuppressCategoryHover(true);
          applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
        }
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      if (firstSegment === 'mua-sam-theo-thuong-hieu') {
        if (segments.length === 1) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage('all');
          setActiveFeaturedCategory(null);
          setExplorerInitialFilters(undefined);
          setFilters((prev) => ({ ...prev, brand: 'all' }));
          return;
        }

        const brand = STORE_PRODUCTS.find(
          (item) => toPathSlug(item.brand) === toPathSlug(segments[1])
        )?.brand;
        if (segments.length === 2 && brand) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(brand);
          setActiveFeaturedCategory({
            ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
            name: `Sản phẩm chính hãng ${brand}`,
            tagline: `Khám phá toàn bộ sản phẩm ${brand} đang phân phối tại GPA Tools`,
          });
          setExplorerInitialFilters({ brand });
          setFilters((prev) => ({ ...prev, brand }));
          return;
        }

        updatePath('/', true);
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      const lastSegment = segments[segments.length - 1];
      const product = STORE_PRODUCTS.find((item) => toPathSlug(item.slug) === lastSegment);
      if (product) {
        productReturnPathRef.current = null;
        setSelectedProduct(product);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(null);
        setExplorerInitialFilters(undefined);
        return;
      }

      const category = STORE_CATEGORIES.find((item) => item.id === firstSegment);
      if (category) {
        const routedFeaturedCategory =
          segments.length === 2
            ? FEATURED_CATEGORIES_16.find(
                (item) =>
                  (item.categoryId ?? item.id) === category.id &&
                  toPathSlug(item.routeSegment ?? item.id) === toPathSlug(segments[1])
              )
            : undefined;
        if (routedFeaturedCategory) {
          productReturnPathRef.current = null;
          setSelectedProduct(null);
          setActiveBrandPage(null);
          setActiveFeaturedCategory(routedFeaturedCategory);
          setExplorerInitialFilters(undefined);
          return;
        }

        const subCategory = segments[1]
          ? STORE_PRODUCTS.find(
              (item) =>
                item.categoryId === category.id &&
                toPathSlug(item.subCategory) === segments[1]
            )?.subCategory
          : undefined;
        const categoryItem: FeaturedCategoryItem = {
          id: category.id,
          name: category.name,
          tagline: category.description,
          visualKind: category.visualKind,
          accentColor: '#DC2626',
          categoryId: category.id,
        };
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(categoryItem);
        setExplorerInitialFilters(
          subCategory ? { categoryId: category.id, subCategory } : undefined
        );
        return;
      }

      const featuredCategory =
        FEATURED_CATEGORIES_16.find((item) => item.id === firstSegment) ??
        SPECIAL_SHOWCASE_CATEGORIES[firstSegment];
      if (featuredCategory) {
        productReturnPathRef.current = null;
        setSelectedProduct(null);
        setActiveBrandPage(null);
        setActiveFeaturedCategory(featuredCategory);
        setExplorerInitialFilters(undefined);
        return;
      }

      updatePath('/', true);
      setSelectedProduct(null);
      setActiveBrandPage(null);
      setActiveFeaturedCategory(null);
      setExplorerInitialFilters(undefined);
    };

    showCurrentRoute();
    window.addEventListener('popstate', showCurrentRoute);
    return () => window.removeEventListener('popstate', showCurrentRoute);
  }, []);

  const handleExploreGroupById = (
    featuredGroupId: string,
    initialFilterOverrides?: Partial<FilterState>
  ) => {
    const special = SPECIAL_SHOWCASE_CATEGORIES[featuredGroupId];
    if (special) {
      handleOpenFeaturedCategory(special, initialFilterOverrides);
      return;
    }
    const featured = FEATURED_CATEGORIES_16.find((c) => c.id === featuredGroupId);
    if (featured) {
      handleOpenFeaturedCategory(featured, initialFilterOverrides);
      return;
    }
    const storeCat = STORE_CATEGORIES.find((c) => c.id === featuredGroupId);
    if (storeCat) {
      handleOpenFeaturedCategory(
        {
          id: storeCat.id,
          name: storeCat.name,
          tagline: storeCat.description,
          visualKind: storeCat.visualKind,
          accentColor: '#DC2626',
          categoryId: storeCat.id,
        },
        initialFilterOverrides
      );
      return;
    }
    handleOpenFeaturedCategory(FEATURED_CATEGORIES_16[0], initialFilterOverrides);
  };

  const scrollToCatalog = (targetCategoryId?: string) => {
    if (targetCategoryId && targetCategoryId !== 'all') {
      handleExploreGroupById(targetCategoryId);
      return;
    }
    productReturnPathRef.current = null;
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveFeaturedCategory(null);
    window.setTimeout(() => {
      smoothScrollToElement('danh-muc');
    }, 40);
  };

  const handleNavigateSection = (sectionId: string) => {
    productReturnPathRef.current = null;
    setSuppressCategoryHover(true);
    applyQuickFilter({ categoryId: 'all', subCategory: '', brand: 'all' });
    updatePath('/');
    setSelectedProduct(null);
    setActiveBrandPage(null);
    setActiveFeaturedCategory(null);
    window.setTimeout(() => {
      if (sectionId === 'danh-muc') {
        smoothScrollToElement('danh-muc');
        return;
      }
      if (sectionId === 'thuong-hieu') {
        smoothScrollToElement('thuong-hieu');
        return;
      }
      if (sectionId === 'showrooms') {
        smoothScrollToElement('showrooms');
        return;
      }
      if (sectionId === 'san-pham') {
        smoothScrollToElement('danh-muc');
      }
    }, 40);
  };

  const breadcrumbItems: BreadcrumbItem[] = [{ label: 'Trang chủ', href: '/' }];
  if (selectedProduct) {
    const category = STORE_CATEGORIES.find((item) => item.id === selectedProduct.categoryId);
    if (category) {
      const categoryPath = `/${toPathSlug(category.id)}`;
      breadcrumbItems.push({ label: category.name, href: categoryPath });
      breadcrumbItems.push({
        label: selectedProduct.subCategory,
        href: `${categoryPath}/${toPathSlug(selectedProduct.subCategory)}`,
      });
    }
    breadcrumbItems.push({ label: selectedProduct.name });
  } else if (activeBrandPage) {
    breadcrumbItems.push({
      label: 'Mua sắm theo thương hiệu',
      href: '/mua-sam-theo-thuong-hieu',
    });
    if (activeBrandPage === 'all') {
      breadcrumbItems.push({ label: 'Tất cả thương hiệu ủy quyền' });
    } else {
      breadcrumbItems.push({ label: activeBrandPage });
    }
  } else if (activeFeaturedCategory) {
    const category = STORE_CATEGORIES.find(
      (item) =>
        item.id === activeFeaturedCategory.categoryId ||
        item.id === activeFeaturedCategory.id
    );
    if (category) {
      const categoryPath = `/${toPathSlug(category.id)}`;
      breadcrumbItems.push({ label: category.name, href: categoryPath });
      if (explorerInitialFilters?.subCategory) {
        breadcrumbItems.push({ label: explorerInitialFilters.subCategory });
      }
    } else {
      breadcrumbItems.push({ label: activeFeaturedCategory.name });
    }
  }

  const handleBreadcrumbNavigate = (path: string) => {
    if (window.location.pathname === path) return;
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div id="top" className="min-h-screen bg-[#FAFAFA] text-[#0A0A0A] flex flex-col pb-16 md:pb-0">
      {/* 1. Promo Banner + Dải tiện ích & Header tìm kiếm nâng cao + Tài khoản + Giỏ hàng */}
      <Header
        totalCartItems={totalCartItems}
        cartSubtotal={cartSubtotal}
        compareCount={compareIds.length}
        favoriteCount={favoriteIds.length}
        searchQuery={filters.searchQuery}
        currentUser={currentUser}
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, searchQuery: q }))}
        onSearchSubmit={(q) => {
          const trimmed = q.trim();
          setFilters((prev) => ({ ...prev, searchQuery: trimmed }));
          handleOpenFeaturedCategory(
            {
              ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
              name: trimmed
                ? `Kết quả tìm kiếm cho “${trimmed}”`
                : 'Tất cả sản phẩm theo bộ lọc',
            },
            { searchQuery: trimmed }
          );
        }}
        onSelectProduct={handleOpenProduct}
        onSelectCategory={(categoryId) => {
          applyQuickFilter({ categoryId });
          handleExploreGroupById(categoryId);
        }}
        onSelectBrand={(brand) => {
          handleOpenBrandPage(brand);
        }}
        onOpenCart={() => setCartOpen(true)}
        onGoHome={handleGoHome}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenCompare={() => setCompareOpen(true)}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onOpenWarranty={() => setWarrantyOpen(true)}
        onNavigateSection={handleNavigateSection}
        onQuickDeals={() => handleExploreGroupById('deal-hoi-hom-nay')}
      />

      {breadcrumbItems.length > 1 && (
        <Breadcrumbs items={breadcrumbItems} onNavigate={handleBreadcrumbNavigate} />
      )}

      {cartOpen ? (
        <CartDrawer
          open={cartOpen}
          items={cartItems}
          subtotal={cartSubtotal}
          onClose={() => setCartOpen(false)}
          onAddToCart={addToCart}
          onSelectProduct={handleOpenProduct}
          onUpdateQuantity={updateCartQuantity}
          onRemoveItem={removeFromCart}
          onPlaceOrder={placeOrder}
          onRequestLogin={() => setAccountOpen(true)}
        />
      ) : selectedProduct ? (
        <ProductDetailModal
          product={selectedProduct}
          isCompared={compareIds.includes(selectedProduct.id)}
          onClose={handleCloseProduct}
          onSelectProduct={handleOpenProduct}
          onAddToCart={(product, variant, qty) => addToCart(product, variant, qty)}
          onBuyNow={(product, variant, qty) => {
            addToCart(product, variant, qty);
            setCartOpen(true);
          }}
          onToggleCompare={toggleCompare}
        />
      ) : (
      <main className="flex-1">
        {activeBrandPage === 'all' ? (
          <BrandCatalogLanding
            onSelectBrand={handleOpenBrandPage}
            onSelectProduct={handleOpenProduct}
          />
        ) : activeFeaturedCategory ? (
          <>
            {activeBrandPage && (
              <BrandCatalogLanding
                brand={activeBrandPage}
                onSelectBrand={handleOpenBrandPage}
                onSelectProduct={handleOpenProduct}
              />
            )}
            {/* Danh sách sản phẩm theo thương hiệu hoặc chuyên mục */}
            <CategoryExplorerPage
              featuredCategory={activeFeaturedCategory}
              initialFilters={explorerInitialFilters}
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              viewMode={viewMode}
              easyReadMode={easyReadMode}
              onChangeViewMode={setViewMode}
              onToggleEasyRead={setEasyReadMode}
              onOpenFavorites={() => setFavoritesOpen(true)}
              onBackHome={handleGoHome}
              onSelectCategoryTab={(cat) => handleOpenFeaturedCategory(cat)}
              onViewDetail={handleOpenProduct}
              onAddToCart={(product, variant, qty) => addToCart(product, variant, qty)}
              onBuyNow={(product, variant, qty) => {
                addToCart(product, variant, qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
            />
          </>
        ) : (
          <>
            {/* 2. Hero 3 cột + Dải 8 thương hiệu tự động chạy ngang */}
            <HeroShowcase
              activeCategoryId={filters.categoryId}
              activeBrand={filters.brand}
              suppressCategoryHover={suppressCategoryHover}
              onCategoryHoverSuppressionEnd={() => setSuppressCategoryHover(false)}
              onSelectBrand={handleOpenBrandPage}
              onSelectFilter={(partial) => {
                applyQuickFilter(partial);
                if (partial.brand !== undefined) {
                  handleOpenBrandPage(partial.brand);
                } else if (partial.categoryId && partial.categoryId !== 'all') {
                  handleExploreGroupById(partial.categoryId, partial);
                }
              }}
              onSelectProduct={handleOpenProduct}
              onOpenAdvisor={() => setAdvisorOpen(true)}
              onQuickAddToCart={(product) => addToCart(product, product.variants[0], 1)}
              onScrollToCatalog={(targetCat) => {
                if (!targetCat || targetCat === 'all') {
                  handleExploreGroupById('deal-hoi-hom-nay');
                } else {
                  scrollToCatalog(targetCat);
                }
              }}
            />

            {/* 3. Ảnh 2 (Trên): Deal hời mỗi ngày - Ưu đãi hot hôm nay */}
            <DailyDealsCarousel
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              onSelectProduct={handleOpenProduct}
              onAddToCart={(product, qty) => addToCart(product, product.variants[0], qty)}
              onBuyNow={(product, qty) => {
                addToCart(product, product.variants[0], qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
              onViewAllDeals={() => handleExploreGroupById('deal-hoi-hom-nay')}
            />

            {/* 4. Ảnh 2 (Giữa): Khám phá Danh mục nổi bật (16 danh mục kèm thumbnails) */}
            <FeaturedCategoryGrid onSelectFeaturedCategory={handleOpenFeaturedCategory} />

            {/* 5. Ảnh 2 (Dưới) -> Ảnh 3 -> Ảnh 4: Combo Giá tốt -> Máy hàn -> Phụ kiện hàn -> Khoan pin -> Bulong -> Hút bụi -> Đồ nghề */}
            <ProductShowcaseSections
              compareIds={compareIds}
              favoriteIds={favoriteIds}
              extraViewsById={extraViewsById}
              onSelectProduct={handleOpenProduct}
              onAddToCart={(product, qty) => addToCart(product, product.variants[0], qty)}
              onBuyNow={(product, qty) => {
                addToCart(product, product.variants[0], qty);
                setCartOpen(true);
              }}
              onToggleCompare={toggleCompare}
              onToggleFavorite={toggleFavorite}
              onExploreGroup={handleExploreGroupById}
            />

            {/* 6. Ảnh 5 + image_d59d845d.png: Giải pháp cho người thợ -> Kiến thức & Hướng dẫn -> Review thực tế (TikTok) + Tin tức nổi bật */}
            <CommunityMediaSection
              onExploreGroup={handleExploreGroupById}
              onSelectProduct={handleOpenProduct}
              onBuyNow={(product) => {
                addToCart(product, product.variants[0], 1);
                setCartOpen(true);
              }}
            />

            {/* 8. Khu vực Tiêu chuẩn chọn máy & Hỗ trợ sau bán hàng */}
            <section
              id="lien-he"
              aria-label="Hỗ trợ chọn thiết bị và chính sách kỹ thuật"
              className="mx-auto max-w-[1360px] px-4 py-10 sm:py-12 sm:px-6 lg:px-8"
            >
              <div className="grid grid-cols-1 gap-8 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
                <div className="space-y-4 lg:col-span-7">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                    Hỗ trợ kỹ thuật tận tâm · GPA (Gia Phúc Ân) Tools
                  </p>
                  <h2
                    className="text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl"
                    style={{ textWrap: 'balance' }}
                  >
                    Chưa chắc nên chọn máy pin hay máy điện, công suất bao nhiêu là vừa tay?
                  </h2>
                  <p className="text-[15px] leading-relaxed text-[#52525B]">
                    Mua sai công suất vừa tốn chi phí, vừa dễ gây mỏi tay hoặc mất an toàn khi thi
                    công. GPA (Gia Phúc Ân) Tools cung cấp bảng so sánh thông số trực quan, công cụ
                    tư vấn kỹ thuật theo vật liệu thực tế và tổng đài hướng dẫn chi tiết cho người
                    lớn tuổi.
                  </p>
                  <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => setAdvisorOpen(true)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                    >
                      <Compass className="h-4 w-4" aria-hidden="true" />
                      <span>Mở công cụ tư vấn chọn máy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setWarrantyOpen(true)}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-5 py-2.5 text-sm font-semibold text-[#0A0A0A] hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                      <span>Tra cứu đơn & Bảo hành</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5">
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                    <div className="font-mono text-2xl font-bold text-[#0A0A0A] tabular-nums">
                      100%
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0A0A0A]">
                      Hàng chính hãng có tem chống giả
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Đền bù 200% giá trị nếu phát hiện hàng nhái, hàng kém chất lượng.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                    <div className="font-mono text-2xl font-bold text-[#DC2626] tabular-nums">
                      15 ngày
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#0A0A0A]">
                      Đổi mới tận nơi nếu lỗi kỹ thuật
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Thủ tục đơn giản theo số điện thoại, không cần giữ hộp giấy phức tạp.
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:col-span-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
                      <PhoneCall className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                      <span>Kỹ thuật viên trực tổng đài: 1800-6868 (Miễn phí)</span>
                    </div>
                    <p className="mt-1 text-xs text-[#52525B]">
                      Hướng dẫn lắp mũi khoan, thay đá cắt và bảo quản pin đúng cách qua điện thoại.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>
      )}

      {/* Chân trang theo mẫu 4 cột + Bản đồ Showroom tương tác + Danh mục nhanh */}
      {!cartOpen && <Footer
        onSelectCategory={(categoryId) => {
          applyQuickFilter({ categoryId });
          handleExploreGroupById(categoryId);
        }}
        onSearchKeyword={(keyword) => {
          setFilters((prev) => ({ ...prev, searchQuery: keyword }));
          handleOpenFeaturedCategory(
            {
              ...SPECIAL_SHOWCASE_CATEGORIES['tat-ca-ket-qua'],
              name: `Thiết bị liên quan đến “${keyword}”`,
            },
            { searchQuery: keyword }
          );
        }}
        onOpenWarranty={() => setWarrantyOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
      />}

      {/* Thanh nổi nhỏ gọn khi người dùng đang chọn sản phẩm để so sánh */}
      {!cartOpen && !selectedProduct && compareProducts.length > 0 && (
        <div className="fixed right-3 bottom-[70px] left-3 sm:left-auto sm:right-4 md:bottom-4 z-30 flex items-center justify-between sm:justify-start gap-3 rounded-xl border border-[#27272A] bg-[#0A0A0A] px-4 py-2.5 text-white shadow-lg">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <GitCompareArrows className="h-4 w-4 text-[#EF4444]" aria-hidden="true" />
            <span className="tabular-nums">Đang chọn {compareProducts.length}/3 máy</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="min-h-[36px] rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              So sánh ngay
            </button>
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Hủy so sánh"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#D4D4D8] hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Các hộp thoại chức năng */}
      <CompareDrawer
        open={compareOpen}
        products={compareProducts}
        onClose={() => setCompareOpen(false)}
        onRemoveProduct={toggleCompare}
        onClearAll={clearCompare}
        onAddToCart={(product) => {
          addToCart(product, product.variants[0], 1);
          setCartOpen(true);
        }}
      />

      <FavoritesDrawer
        open={favoritesOpen}
        products={favoriteProducts}
        onClose={() => setFavoritesOpen(false)}
        onSelectProduct={handleOpenProduct}
        onAddToCart={(product) => addToCart(product, product.variants[0], 1)}
        onRemoveFavorite={toggleFavorite}
      />

      <TechnicalAdvisorModal
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        onSelectProduct={(product) => setSelectedProduct(product)}
      />

      <WarrantyLookupModal
        open={warrantyOpen}
        orders={orders}
        onClose={() => setWarrantyOpen(false)}
      />

      <AccountModal
        open={accountOpen}
        currentUser={currentUser}
        onClose={() => setAccountOpen(false)}
        onLogin={(user) => setCurrentUser(user)}
        onLogout={() => setCurrentUser(null)}
      />

      {/* Thanh công cụ nổi Quick Actions cố định phía dưới màn hình trên điện thoại */}
      {!cartOpen && !selectedProduct && (
        <MobileQuickActions
          totalCartItems={totalCartItems}
          onGoHome={handleGoHome}
          onOpenWarranty={() => setWarrantyOpen(true)}
          onOpenAdvisor={() => setAdvisorOpen(true)}
          onOpenCart={() => setCartOpen(true)}
        />
      )}
      <FloatingSupportActions
        visible={
          !cartOpen &&
          !selectedProduct &&
          !compareOpen &&
          !favoritesOpen &&
          !advisorOpen &&
          !warrantyOpen &&
          !accountOpen
        }
      />
    </div>
  );
}
