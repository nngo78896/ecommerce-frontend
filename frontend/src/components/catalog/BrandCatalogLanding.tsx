/**
 * [FE-07] Purpose: Displays the brand directory or a brand page with overview and featured products.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 */
import React, { useMemo } from 'react';
import { ArrowRight, BadgeCheck, PackageSearch } from 'lucide-react';
import { FEATURED_8_BRANDS } from '../../data/categories';
import { STORE_PRODUCTS } from '../../data/products';
import { Product } from '../../types/store';
import { formatVND } from '../../utils/formatters';
import { BrandLogoMark, getBrandMeta } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-07-S01] Purpose: Defines the props contract for brand catalog landing.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
interface BrandCatalogLandingProps {
  brand?: string;
  onSelectBrand: (brand: string) => void;
  onSelectProduct: (product: Product) => void;
}

/**
 * [FE-07-S02] Purpose: Provides the brand descriptions configuration or data used by this module.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
const BRAND_DESCRIPTIONS: Record<string, string> = {
  Makita: 'Thương hiệu dụng cụ điện Nhật Bản với danh mục máy pin, máy điện và phụ kiện phục vụ công việc chuyên nghiệp.',
  Total: 'Thương hiệu dụng cụ đa dụng, cung cấp nhiều lựa chọn thiết thực cho gia đình và công trình với mức giá hợp lý.',
  DCK: 'Thương hiệu dụng cụ công trình nổi bật với các dòng máy khoan, máy mài và thiết bị phục vụ thi công.',
  Dekton: 'Thương hiệu dụng cụ đa dạng, nổi bật với hệ máy pin, máy rửa xe và thiết bị cho xưởng dịch vụ.',
  Hukan: 'Thương hiệu dụng cụ tập trung vào các dòng máy pin mạnh mẽ, linh hoạt cho công việc sửa chữa và thi công.',
  Bosch: 'Thương hiệu công nghệ Đức với các dòng dụng cụ điện, thiết bị đo lường và giải pháp thi công chính xác.',
  Milwaukee: 'Thương hiệu dụng cụ chuyên nghiệp đến từ Mỹ, nổi bật với hệ sinh thái máy pin và thiết bị công trường.',
  'DeWalt': 'Thương hiệu dụng cụ chuyên nghiệp của Mỹ với các dòng máy pin, máy điện và phụ kiện cho công trường.',
};

/**
 * [FE-07-S03] Purpose: Returns brand description data derived from its inputs.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
function getBrandDescription(brand: string): string {
  return (
    BRAND_DESCRIPTIONS[brand] ??
    `Khám phá các sản phẩm ${brand} đang được phân phối tại GPA Tools cùng thông tin và lựa chọn phù hợp cho công việc của bạn.`
  );
}

/**
 * [FE-07-S04] Purpose: Provides the brand catalog landing configuration or data used by this module.
 * Related: App.tsx routing, data/categories.ts, data/products.ts, BrandThumb.tsx, CategoryExplorerPage.tsx.
 * File: src/components/catalog/BrandCatalogLanding.tsx.
 */
export const BrandCatalogLanding: React.FC<BrandCatalogLandingProps> = ({
  brand,
  onSelectBrand,
  onSelectProduct,
}) => {
  const productsByBrand = useMemo(() => {
    const grouped = new Map<string, Product[]>();
    STORE_PRODUCTS.forEach((product) => {
      grouped.set(product.brand, [...(grouped.get(product.brand) ?? []), product]);
    });
    return grouped;
  }, []);

  const featuredProducts = useMemo(
    () =>
      (productsByBrand.get(brand ?? '') ?? [])
        .slice()
        .sort((left, right) => right.rating - left.rating || right.reviewCount - left.reviewCount)
        .slice(0, 3),
    [brand, productsByBrand]
  );

  if (!brand) {
    return (
      <section className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <BadgeCheck className="mt-1 h-6 w-6 shrink-0 text-[#15803D]" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#15803D]">
                GPA (Gia Phúc Ân) Tools
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl">
                Tất cả thương hiệu ủy quyền
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#52525B]">
                Lựa chọn sản phẩm chính hãng từ các thương hiệu dụng cụ được GPA Tools phân phối.
                Nhấn vào thương hiệu để xem thông tin và toàn bộ sản phẩm hiện có.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURED_8_BRANDS.map((brandName) => {
              const brandProducts = productsByBrand.get(brandName) ?? [];
              const meta = getBrandMeta(brandName);
              return (
                <button
                  key={brandName}
                  type="button"
                  onClick={() => onSelectBrand(brandName)}
                  className="group rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 text-left transition-colors hover:border-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  <span className="flex items-center gap-3">
                    <BrandLogoMark brand={brandName} />
                    <span className="min-w-0">
                      <span className="block font-semibold text-[#0A0A0A] group-hover:text-[#DC2626]">
                        {brandName}
                      </span>
                      <span className="block truncate text-xs text-[#52525B]">
                        {meta.tagline}
                      </span>
                    </span>
                    <ArrowRight
                      className="ml-auto h-4 w-4 shrink-0 text-[#A1A1AA] group-hover:text-[#DC2626]"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="mt-3 flex items-center gap-1.5 text-xs text-[#52525B]">
                    <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                    {brandProducts.length} sản phẩm
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  const brandProducts = productsByBrand.get(brand) ?? [];
  const brandMeta = getBrandMeta(brand);

  return (
    <section className="mx-auto max-w-[1360px] px-4 pt-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 sm:p-7">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
          <div>
            <button
              type="button"
              onClick={() => onSelectBrand('all')}
              className="mb-4 text-xs font-semibold text-[#DC2626] hover:underline"
            >
              ← Tất cả thương hiệu
            </button>
            <div className="flex items-center gap-3">
              <BrandLogoMark brand={brand} size="md" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#52525B]">
                  Thương hiệu chính hãng
                </p>
                <h1 className="text-2xl font-bold tracking-tight text-[#0A0A0A] sm:text-3xl">
                  {brand}
                </h1>
              </div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-[#52525B]">
              {getBrandDescription(brand)}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F4F4F5] px-3 py-1 text-xs font-medium text-[#27272A]">
                {brandMeta.tagline}
              </span>
              <span className="rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-medium text-[#15803D]">
                {brandProducts.length} sản phẩm đang bán
              </span>
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#52525B]">
              Sản phẩm nổi bật của {brand}
            </h2>
            {featuredProducts.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-3">
                {featuredProducts.map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="group overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] text-left transition-colors hover:border-[#DC2626] hover:bg-white"
                  >
                    <div className="aspect-[16/10] overflow-hidden bg-white">
                      <ProductImage
                        src={product.imageUrl}
                        alt={product.name}
                        visualKind={product.visualKind}
                        brand={product.brand}
                        loading="lazy"
                        className="h-full w-full"
                      />
                    </div>
                    <span className="block p-3">
                      <span className="line-clamp-2 min-h-10 text-xs font-semibold text-[#0A0A0A] group-hover:text-[#DC2626]">
                        {product.name}
                      </span>
                      <span className="mt-1 block font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                        {formatVND(product.price)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="rounded-lg bg-[#FAFAFA] p-4 text-sm text-[#52525B]">
                Hiện chưa có sản phẩm nổi bật cho thương hiệu này.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
