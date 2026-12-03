/**
 * @file src/components/catalog/ProductDetailModal.tsx
 * @description Trang chi tiết sản phẩm (Product Detail Page - PDP):
 * - Cột trái: Ảnh chụp / Bản vẽ kỹ thuật + 3 thông số cốt lõi
 * - Cột phải: Tên máy, giá bán, bộ chọn cấu hình (Thân máy / Bộ kèm Pin Sạc),
 *   chọn số lượng và nút Thêm vào giỏ / Mua ngay
 * - Phần dưới: Bảng thông số kỹ thuật chuẩn xác
 * [FE-18] Purpose: Displays product details, variants, specifications, images, and purchase actions.
 * Related: App.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
*/

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  GitCompareArrows,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShieldCheck,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { STORE_PRODUCTS } from '../../data/products';
import { Product, ProductVariant } from '../../types/store';
import { calcDiscountPercent, formatVND, getPowerSourceLabel } from '../../utils/formatters';
import { BrandLogoMark } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-18-S01] Purpose: Defines the props contract for product detail modal.
 * Related: App.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
 * File: src/components/catalog/ProductDetailModal.tsx.
 */
interface ProductDetailModalProps {
  product: Product | null;
  isCompared: boolean;
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onBuyNow: (product: Product, variant: ProductVariant, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
}

/**
 * [FE-18-S02] Purpose: Renders the product detail modal interface and connects its props to storefront behavior.
 * Related: App.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
 * File: src/components/catalog/ProductDetailModal.tsx.
 */
export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isCompared,
  onClose,
  onSelectProduct,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [activeInfoTab, setActiveInfoTab] = useState<'specs' | 'product'>('specs');
  const [showFullProductInfo, setShowFullProductInfo] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);
  const [questionText, setQuestionText] = useState('');
  const [submittedQuestions, setSubmittedQuestions] = useState<string[]>([]);
  const [questionError, setQuestionError] = useState('');
  const galleryRailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0]);
      setQuantity(1);
      setActiveInfoTab('specs');
      setShowFullProductInfo(false);
      setActiveGalleryIndex(0);
      setQuestionText('');
      setSubmittedQuestions([]);
      setQuestionError('');
    }
  }, [product]);

  // Đóng bằng phím Esc
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  const similarProducts = useMemo(() => {
    if (!product) return [];
    const candidates = STORE_PRODUCTS.filter((item) => item.id !== product.id);
    const score = (item: Product) =>
      Number(item.categoryId === product.categoryId) * 3 +
      Number(Boolean(product.featuredGroup && item.featuredGroup === product.featuredGroup)) * 2 +
      Number(item.brand === product.brand);
    return candidates.sort((left, right) => score(right) - score(left)).slice(0, 4);
  }, [product]);

  if (!product || !selectedVariant) return null;

  const discount = calcDiscountPercent(selectedVariant.price, selectedVariant.originalPrice);
  const galleryCropPositions = [
    { objectPosition: '50% 50%', imageScale: 1 },
    { objectPosition: '25% 35%', imageScale: 1.45 },
    { objectPosition: '75% 35%', imageScale: 1.45 },
    { objectPosition: '35% 70%', imageScale: 1.35 },
    { objectPosition: '65% 70%', imageScale: 1.35 },
  ];
  const imageSources = [product.imageUrl, ...(product.galleryImages ?? [])].filter(
    (src): src is string => Boolean(src),
  );
  const galleryImages = Array.from({ length: 5 }, (_, index) => {
    const crop = galleryCropPositions[index];
    return {
      src: imageSources[index] ?? imageSources[0],
      objectPosition: imageSources[index] ? '50% 50%' : crop.objectPosition,
      imageScale: imageSources[index] ? 1 : crop.imageScale,
    };
  });
  const handleQuestionSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const question = questionText.trim();
    if (!question) {
      setQuestionError('Vui lòng nhập nội dung câu hỏi.');
      return;
    }
    setSubmittedQuestions((current) => [question, ...current]);
    setQuestionText('');
    setQuestionError('');
  };

  const scrollGallery = (direction: -1 | 1) => {
    galleryRailRef.current?.scrollBy({ top: direction * 120, behavior: 'smooth' });
  };

  return (
    <main
      aria-labelledby="pdp-title"
      className="flex-1 bg-white"
    >
      <div className="mx-auto min-h-full w-full max-w-[1360px] bg-white">
        <div className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[#E4E4E7] bg-white px-4 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#52525B]">
            <button
              type="button"
              onClick={onClose}
              aria-label="Quay lại"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#27272A] hover:bg-[#F4F4F5]"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0A0A0A]">
              <BrandLogoMark brand={product.brand} size="xs" />
              <span>{product.brand}</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>{product.subCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Mã: {selectedVariant.sku}</span>
          </div>
        </div>

        <div className="p-4 pb-48 sm:p-7 sm:pb-32">
          {/* Khu vực mua hàng chính (2 cột cân đối) */}
          <div className="grid grid-cols-1 gap-6 lg:gap-8 lg:grid-cols-12">
            {/* Cột trái: Ảnh sản phẩm & 3 điểm nhấn kỹ thuật */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center gap-2 sm:gap-3">
                <div className="flex w-[58px] shrink-0 flex-col items-center gap-1 sm:w-[84px]">
                  <button
                    type="button"
                    onClick={() => scrollGallery(-1)}
                    aria-label="Xem các ảnh trước"
                    className="inline-flex h-7 w-full items-center justify-center rounded-md text-[#475569] hover:bg-[#F4F4F5]"
                  >
                    <ChevronUp className="h-4 w-4" />
                  </button>
                  <div
                    ref={galleryRailRef}
                    className="flex max-h-[320px] w-full flex-col gap-2 overflow-y-auto no-scrollbar sm:max-h-[390px]"
                  >
                    {galleryImages.map((image, index) => (
                      <button
                        key={`${image.src ?? product.id}-${index}`}
                        type="button"
                        onClick={() => setActiveGalleryIndex(index)}
                        aria-label={`Xem ảnh sản phẩm ${index + 1}`}
                        aria-pressed={activeGalleryIndex === index}
                        className={`aspect-square w-full shrink-0 overflow-hidden rounded-md border bg-white ${
                          activeGalleryIndex === index
                            ? 'border-[#DC2626] ring-1 ring-[#DC2626]'
                            : 'border-[#E4E4E7] hover:border-[#94A3B8]'
                        }`}
                      >
                        <ProductImage
                          src={image.src}
                          alt={`${product.name} - ảnh ${index + 1}`}
                          visualKind={product.visualKind}
                          brand={product.brand}
                          objectPosition={image.objectPosition}
                          imageScale={image.imageScale}
                          compact
                          className="h-full w-full"
                        />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollGallery(1)}
                    aria-label="Xem các ảnh tiếp theo"
                    className="inline-flex h-7 w-full items-center justify-center rounded-md text-[#475569] hover:bg-[#F4F4F5]"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
                <div className="aspect-[4/3] min-w-0 flex-1 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white sm:aspect-auto sm:h-[390px] lg:h-[440px]">
                  <ProductImage
                    src={galleryImages[activeGalleryIndex]?.src}
                    alt={product.name}
                    visualKind={product.visualKind}
                    brand={product.brand}
                    objectPosition={galleryImages[activeGalleryIndex]?.objectPosition}
                    imageScale={galleryImages[activeGalleryIndex]?.imageScale}
                    className="h-full w-full"
                  />
                </div>
              </div>

              {/* 3 ô thông số nổi bật giúp đọc lướt cực nhanh */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3">
                  <div className="text-[11px] font-medium text-[#52525B]">Nguồn năng lượng</div>
                  <div className="mt-1 text-xs font-semibold text-[#0A0A0A]">
                    {product.highlights.powerOrVoltage}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3">
                  <div className="text-[11px] font-medium text-[#52525B]">Hiệu năng</div>
                  <div className="mt-1 text-xs font-semibold text-[#0A0A0A]">
                    {product.highlights.performance}
                  </div>
                </div>
                <div className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-3">
                  <div className="text-[11px] font-medium text-[#52525B]">Trọng lượng</div>
                  <div className="mt-1 text-xs font-semibold text-[#0A0A0A]">
                    {product.highlights.weight}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2 text-sm text-[#27272A]">
                <div className="font-semibold text-[#0A0A0A]">Phù hợp cho công việc:</div>
                <p>{product.recommendedFor}</p>
              </div>
            </div>

            {/* Cột phải: Khối chọn biến thể, giá bán và nút đặt mua */}
            <div className="space-y-5 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#52525B]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0A0A0A]">
                    <Star className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
                    {product.rating.toFixed(1)} ({product.reviewCount} đánh giá)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{getPowerSourceLabel(product.powerSource)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{product.origin}</span>
                </div>

                <h2 id="pdp-title" className="mt-2 text-xl font-bold leading-snug text-[#0A0A0A] sm:text-2xl">
                  {product.name}
                </h2>
                <p className="mt-2 text-[15px] leading-relaxed text-[#52525B]">
                  {product.description}
                </p>
              </div>

              {/* Khối giá tiền rõ nét */}
              <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-mono text-2xl font-bold text-[#DC2626] tabular-nums sm:text-3xl">
                    {formatVND(selectedVariant.price)}
                  </span>
                  {selectedVariant.originalPrice && selectedVariant.originalPrice > selectedVariant.price && (
                    <>
                      <span className="font-mono text-sm text-[#52525B] line-through tabular-nums">
                        {formatVND(selectedVariant.originalPrice)}
                      </span>
                      {discount && (
                        <span className="text-xs font-semibold text-[#15803D]">
                          Tiết kiệm {discount}%
                        </span>
                      )}
                    </>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[#27272A]">
                  <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Còn hàng sẵn kho
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#0A0A0A]" aria-hidden="true" />
                    Kiểm tra máy trước khi trả tiền
                  </span>
                </div>
              </div>

              {/* Bộ chọn cấu hình sản phẩm (Variant) */}
              <div className="space-y-2.5">
                <div className="text-sm font-semibold text-[#0A0A0A]">
                  Chọn cấu hình đóng gói:
                </div>
                <div className="space-y-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#DC2626] bg-[#FEF2F2]'
                            : 'border-[#D4D4D8] bg-white hover:bg-[#FAFAFA]'
                        }`}
                      >
                        <span className="text-sm font-medium text-[#0A0A0A]">
                          {variant.label}
                        </span>
                        <span className="shrink-0 font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                          {formatVND(variant.price)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chọn số lượng & Các nút mua hàng */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold text-[#0A0A0A]">Số lượng:</span>
                  <div className="inline-flex items-center rounded-lg border border-[#D4D4D8] bg-white">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Giảm số lượng"
                      className="inline-flex h-11 w-11 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center font-mono text-base font-semibold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Tăng số lượng"
                      className="inline-flex h-11 w-11 items-center justify-center text-[#0A0A0A] hover:bg-[#F4F4F5] cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleCompare(product.id)}
                    className={`ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      isCompared
                        ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                        : 'border-[#D4D4D8] text-[#27272A] hover:bg-[#FAFAFA]'
                    }`}
                  >
                    <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                    <span>{isCompared ? 'Đang so sánh' : 'So sánh máy'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      onBuyNow(product, selectedVariant, quantity);
                      onClose();
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#DC2626] px-5 py-3 text-base font-semibold text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                  >
                    Mua ngay (Giao tận nhà)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(product, selectedVariant, quantity);
                      onClose();
                    }}
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#0A0A0A] bg-white px-5 py-3 text-base font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                    <span>Thêm vào giỏ</span>
                  </button>
                </div>
              </div>

            </div>
          </div>

          <section className="mt-10 border-t border-[#E2E8F0] pt-6" aria-labelledby="product-info-title">
            <h3 id="product-info-title" className="mb-4 text-xl font-bold text-[#0F172A]">
              Thông tin chi tiết
            </h3>
            <div role="tablist" aria-label="Thông tin sản phẩm" className="flex border-b border-[#E2E8F0]">
              <button
                type="button"
                role="tab"
                aria-selected={activeInfoTab === 'specs'}
                onClick={() => setActiveInfoTab('specs')}
                className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  activeInfoTab === 'specs'
                    ? 'border-[#DC2626] text-[#DC2626]'
                    : 'border-transparent text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                Thông số kỹ thuật
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeInfoTab === 'product'}
                onClick={() => setActiveInfoTab('product')}
                className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                  activeInfoTab === 'product'
                    ? 'border-[#DC2626] text-[#DC2626]'
                    : 'border-transparent text-[#52525B] hover:text-[#0A0A0A]'
                }`}
              >
                Thông tin sản phẩm
              </button>
            </div>

            {activeInfoTab === 'specs' ? (
              <div role="tabpanel" className="mt-4 overflow-hidden rounded-xl border border-[#E2E8F0]">
                <table className="w-full border-collapse text-left text-sm">
                  <tbody>
                    {product.specs.map((spec) => (
                      <tr key={spec.label} className="bg-white">
                        <th
                          scope="row"
                          className="w-[36%] border-b border-r border-[#E2E8F0] bg-[#F5F6F8] px-3 py-2.5 font-medium text-[#475569] sm:px-4"
                        >
                          {spec.label}
                        </th>
                        <td className="border-b border-[#E2E8F0] px-3 py-2.5 font-medium text-[#0F172A] tabular-nums sm:px-4">
                          {spec.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div role="tabpanel" className="mt-4 space-y-5">
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
                  <table className="w-full border-collapse text-left text-sm">
                    <tbody>
                      {[
                        ['Tên sản phẩm', product.name],
                        ['Thương hiệu', product.brand],
                        ['Danh mục', product.subCategory],
                        ['Mã sản phẩm', selectedVariant.sku],
                        ['Nguồn năng lượng', getPowerSourceLabel(product.powerSource)],
                        ['Xuất xứ', product.origin],
                        ['Bảo hành', `${product.warrantyMonths} tháng`],
                        ['Tình trạng', product.inStock ? 'Còn hàng' : 'Liên hệ'],
                      ].map(([label, value]) => (
                        <tr key={label}>
                          <th
                            scope="row"
                            className="w-[36%] border-b border-r border-[#E2E8F0] bg-[#F5F6F8] px-3 py-2.5 text-left font-medium text-[#475569] sm:px-4"
                          >
                            {label}
                          </th>
                          <td className="border-b border-[#E2E8F0] px-3 py-2.5 font-medium text-[#0F172A] sm:px-4">
                            {value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 text-sm leading-7 text-[#3F3F46]">
                  <p>{product.shortSummary}</p>
                  {showFullProductInfo && (
                    <>
                      <p>{product.description}</p>
                      <p>
                        <strong className="text-[#18181B]">Phù hợp cho:</strong>{' '}
                        {product.recommendedFor}
                      </p>
                      <ul className="list-disc space-y-1 pl-5">
                        {product.specs.slice(0, 5).map((spec) => (
                          <li key={spec.label}>
                            <strong className="text-[#18181B]">{spec.label}:</strong> {spec.value}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFullProductInfo((expanded) => !expanded)}
                    aria-expanded={showFullProductInfo}
                    className="font-semibold text-[#DC2626] hover:underline"
                  >
                    {showFullProductInfo ? 'Thu gọn' : 'Xem thêm thông tin'}
                  </button>
                </div>
              </div>
            )}
          </section>

          <section className="mt-10" aria-labelledby="similar-products-title">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#DC2626]">
                  Gợi ý cho bạn
                </p>
                <h3 id="similar-products-title" className="mt-1 text-xl font-bold text-[#0A0A0A]">
                  Sản phẩm tương tự
                </h3>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {similarProducts.map((item) => {
                const variant = item.variants[0];
                return (
                  <article key={item.id} className="overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(item)}
                      className="block w-full text-left"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-[#F4F4F5]">
                        <ProductImage
                          src={item.imageUrl}
                          alt={item.name}
                          visualKind={item.visualKind}
                          brand={item.brand}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="p-3">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-[#71717A]">
                          {item.brand}
                        </span>
                        <h4 className="mt-1 line-clamp-2 min-h-10 text-sm font-semibold text-[#18181B]">
                          {item.name}
                        </h4>
                        <span className="mt-2 block font-mono text-sm font-bold text-[#DC2626]">
                          {formatVND(variant.price)}
                        </span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onAddToCart(item, variant, 1)}
                      className="mx-3 mb-3 inline-flex min-h-9 w-[calc(100%-1.5rem)] items-center justify-center gap-1.5 rounded-lg border border-[#D4D4D8] text-xs font-semibold text-[#27272A] hover:border-[#DC2626] hover:text-[#DC2626]"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      Thêm vào giỏ
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="mt-10 rounded-xl border border-[#E4E4E7] p-4 sm:p-6" aria-labelledby="product-questions-title">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626]">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div>
                <h3 id="product-questions-title" className="text-xl font-bold text-[#0A0A0A]">
                  Hỏi và đáp về sản phẩm
                </h3>
                <p className="mt-1 text-sm text-[#52525B]">
                  Gửi câu hỏi về {product.name} để được tư vấn.
                </p>
              </div>
            </div>
            <form onSubmit={handleQuestionSubmit} className="mt-5">
              <label htmlFor="product-question" className="mb-2 block text-sm font-semibold text-[#27272A]">
                Nội dung câu hỏi
              </label>
              <textarea
                id="product-question"
                value={questionText}
                onChange={(event) => {
                  setQuestionText(event.target.value);
                  if (questionError) setQuestionError('');
                }}
                maxLength={2000}
                rows={4}
                placeholder="Nhập câu hỏi của bạn (tối đa 2.000 ký tự)"
                className="w-full resize-y rounded-lg border border-[#D4D4D8] p-3 text-sm outline-none focus:border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/15"
              />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#71717A]">{questionText.length}/2000 ký tự</span>
                <button
                  type="submit"
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white hover:bg-[#B91C1C]"
                >
                  <Send className="h-4 w-4" />
                  Gửi câu hỏi
                </button>
              </div>
              {questionError && <p role="alert" className="mt-2 text-sm text-[#B91C1C]">{questionError}</p>}
              <p className="mt-3 text-xs text-[#71717A]">
                Câu hỏi được hiển thị trong phiên hiện tại; chức năng gửi tới cửa hàng cần kết nối API.
              </p>
            </form>
            {submittedQuestions.length > 0 && (
              <div className="mt-6 border-t border-[#E4E4E7] pt-5">
                <h4 className="mb-3 text-sm font-bold text-[#18181B]">Câu hỏi vừa gửi</h4>
                <ul className="space-y-3">
                  {submittedQuestions.map((question, index) => (
                    <li key={`${index}-${question}`} className="rounded-lg bg-[#F8FAFC] p-3 text-sm text-[#3F3F46]">
                      {question}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E4E7] bg-white/95 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-3 py-3 sm:px-7">
          <div className="hidden min-w-0 items-center gap-3 sm:flex">
            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-[#F4F4F5]">
              <ProductImage
                src={product.imageUrl}
                alt=""
                visualKind={product.visualKind}
                brand={product.brand}
                compact
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0">
              <p className="max-w-[360px] truncate text-sm font-semibold text-[#18181B]">
                {product.name}
              </p>
              <p className="font-mono text-sm font-bold text-[#DC2626]">
                {formatVND(selectedVariant.price)}
              </p>
            </div>
          </div>
          <div className="ml-auto grid w-full grid-cols-2 gap-2 sm:ml-0 sm:w-auto sm:flex">
            <div className="col-span-2 min-w-0 text-right sm:hidden">
              <p className="truncate text-xs font-semibold text-[#18181B]">{product.name}</p>
              <p className="font-mono text-sm font-bold text-[#DC2626]">{formatVND(selectedVariant.price)}</p>
            </div>
            <button
              type="button"
              onClick={() => onAddToCart(product, selectedVariant, quantity)}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#0A0A0A] px-3 text-xs font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] sm:px-5 sm:text-sm"
            >
              <ShoppingCart className="h-4 w-4" />
              Thêm vào giỏ
            </button>
            <button
              type="button"
              onClick={() => {
                onBuyNow(product, selectedVariant, quantity);
                onClose();
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-[#B91C1C] sm:px-6 sm:text-sm"
            >
              Mua ngay
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
