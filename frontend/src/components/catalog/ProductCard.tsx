/**
 * @file src/components/catalog/ProductCard.tsx
 * @description Thẻ sản phẩm GPA Tools hỗ trợ cả 2 chế độ xem Lưới (grid) & Danh sách (list):
 * - Hiệu ứng hover zoom nhẹ + đổ bóng mượt mà, ảnh dùng loading="lazy"
 * - Hiển thị số lượt xem (view count) bên cạnh giá bán tạo hiệu ứng sản phẩm nổi bật
 * - Tích hợp đầy đủ: nút Thích (thêm vào mục yêu thích), bộ chọn số lượng + (số lượng) -,
 *   nút Thêm vào giỏ, nút Mua ngay và nút So sánh.
 * [FE-17] Purpose: Displays a product card and its view, favorite, compare, and purchase actions.
 * Related: CategoryExplorerPage.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
*/

import React, { useState } from 'react';
import {
  Check,
  Eye,
  Flame,
  GitCompareArrows,
  Heart,
  Minus,
  Plus,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { TRENDING_VIEW_THRESHOLD } from '../../data/products';
import { Product } from '../../types/store';
import { calcDiscountPercent, formatVND } from '../../utils/formatters';
import { BrandLogoMark } from '../common/BrandThumb';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-17-S01] Purpose: Defines the props contract for product card.
 * Related: CategoryExplorerPage.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
 * File: src/components/catalog/ProductCard.tsx.
 */
interface ProductCardProps {
  product: Product;
  viewMode?: 'grid' | 'list';
  isCompared: boolean;
  isFavorite: boolean;
  viewCount?: number;
  onViewDetail: (product: Product) => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onBuyNow: (product: Product, quantity: number) => void;
  onToggleCompare: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
}

/**
 * [FE-17-S02] Purpose: Renders the product card interface and connects its props to storefront behavior.
 * Related: CategoryExplorerPage.tsx, data/products.ts, ProductImage.tsx, types/store.ts.
 * File: src/components/catalog/ProductCard.tsx.
 */
export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  viewMode = 'grid',
  isCompared,
  isFavorite,
  viewCount,
  onViewDetail,
  onAddToCart,
  onBuyNow,
  onToggleCompare,
  onToggleFavorite,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const discount = calcDiscountPercent(product.price, product.originalPrice);
  const displayViews = viewCount ?? product.viewCount ?? product.reviewCount * 16 + 340;
  const isTrendingHot = displayViews >= TRENDING_VIEW_THRESHOLD;
  const isList = viewMode === 'list';

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddToCart(product, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleBuyNowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onBuyNow(product, quantity);
  };

  return (
    <article
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest('button, a, input, select, textarea')
        ) {
          return;
        }
        onViewDetail(product);
      }}
      className={`group flex h-full cursor-pointer overflow-hidden rounded-xl border border-[#E4E4E7] bg-white transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.01] hover:border-[#DC2626]/40 hover:shadow-[0_18px_38px_-10px_rgba(10,10,10,0.2),0_8px_18px_-8px_rgba(220,38,38,0.16)] ${
        isList ? 'flex-col sm:flex-row' : 'flex-col'
      }`}
    >
      {/* Vùng hình ảnh 4:3 sạch sẽ + nút Thích ở góc trên phải */}
      <div
        className={`relative shrink-0 overflow-hidden bg-[#F4F4F5] ${
          isList ? 'aspect-[4/3] w-full sm:aspect-auto sm:w-56 md:w-64' : 'aspect-[4/3] w-full'
        }`}
      >
        <button
          type="button"
          onClick={() => onViewDetail(product)}
          aria-label={`Xem chi tiết ${product.name}`}
          className="block h-full w-full text-left cursor-pointer"
        >
          <ProductImage
            src={product.imageUrl}
            alt={product.name}
            visualKind={product.visualKind}
            brand={product.brand}
            accentColor={product.colorHex}
            loading="lazy"
            className="h-full w-full"
          />
        </button>

        {/* Nhãn 'Đang hot' (Trending) góc trên cùng bên trái khi lượt xem vượt ngưỡng */}
        {isTrendingHot && (
          <span
            title={`Sản phẩm đang hot với ${new Intl.NumberFormat('vi-VN').format(displayViews)} lượt xem`}
            className="pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-md bg-[#DC2626] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow-sm"
          >
            <Flame className="h-3.5 w-3.5 fill-white text-white" aria-hidden="true" />
            <span>Đang hot</span>
          </span>
        )}

        {/* Nút Thích để thêm vào mục Yêu thích */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? 'Bỏ khỏi mục yêu thích' : 'Thêm vào mục yêu thích'}
          title={isFavorite ? 'Đã thích · Nhấn để bỏ' : 'Thích · Thêm vào mục yêu thích'}
          className={`absolute top-2.5 right-2.5 z-10 inline-flex h-11 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold shadow-sm backdrop-blur-xs transition-all cursor-pointer ${
            isFavorite
              ? 'border-[#DC2626] bg-[#DC2626] text-white'
              : 'border-[#E4E4E7] bg-white/95 text-[#27272A] hover:border-[#DC2626] hover:text-[#DC2626]'
          }`}
        >
          <Heart
            className={`h-3.5 w-3.5 ${isFavorite ? 'fill-white text-white' : ''}`}
            aria-hidden="true"
          />
          <span>{isFavorite ? 'Đã thích' : 'Thích'}</span>
        </button>
      </div>

      {/* Vùng thông tin giữa */}
      <div
        className={`flex min-w-0 flex-1 flex-col justify-between p-2.5 sm:p-5 ${
          isList ? 'sm:flex-row sm:gap-5' : ''
        }`}
      >
        <div className={`min-w-0 space-y-2 ${isList ? 'flex-1' : ''}`}>
          {/* Dòng metadata gọn nhẹ kèm thumbnail thương hiệu */}
          <div className="flex items-center justify-between gap-2 text-xs text-[#52525B]">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold uppercase tracking-wider text-[#27272A]">
              <BrandLogoMark brand={product.brand} size="xs" />
              <span className="truncate">
                {product.brand} · {product.subCategory}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums text-[#0A0A0A]">
              <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" aria-hidden="true" />
              {product.rating.toFixed(1)}
            </span>
          </div>

          {/* Tên sản phẩm */}
          <h3
            className={`text-[15.5px] font-semibold leading-snug text-[#0A0A0A] ${
              isList ? 'sm:text-base' : 'line-clamp-2 min-h-[44px]'
            }`}
          >
            <button
              type="button"
              onClick={() => onViewDetail(product)}
              className="text-left hover:text-[#DC2626] transition-colors cursor-pointer"
            >
              {product.name}
            </button>
          </h3>

          {/* Tóm tắt công dụng & thông số chính */}
          <p className={`text-[13.5px] leading-relaxed text-[#52525B] max-[380px]:hidden ${isList ? '' : 'line-clamp-2 min-h-[42px]'}`}>
            {product.shortSummary}
          </p>

          <p className="truncate font-mono text-xs text-[#27272A] tabular-nums max-[380px]:hidden">
            {product.highlights.powerOrVoltage} · {product.highlights.performance}
          </p>

          {(product.colorName || product.versionLabel) && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#52525B] min-h-[26px]">
              {product.colorName && (
                <span className="inline-flex max-w-full items-center gap-1.5 truncate rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-medium text-[#27272A]">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/15"
                    style={{ backgroundColor: product.colorHex ?? '#0A0A0A' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{product.colorName}</span>
                </span>
              )}
              {product.versionLabel && (
                <span className="max-w-full truncate rounded border border-[#E4E4E7] bg-[#FAFAFA] px-2 py-0.5 font-medium text-[#0A0A0A]">
                  {product.versionLabel}
                </span>
              )}
            </div>
          )}

          {isList && (
            <p className="text-xs text-[#52525B]">
              <strong className="font-semibold text-[#0A0A0A]">Phù hợp:</strong>{' '}
              {product.recommendedFor}
            </p>
          )}
        </div>

        {/* Phần Giá, Lượt xem, Bộ chọn + (số lượng) -, Nút Mua ngay, Thêm vào giỏ & So sánh */}
        <div
          className={`flex flex-col justify-between gap-3 ${
            isList
              ? 'mt-4 border-t border-[#F4F4F5] pt-4 sm:mt-0 sm:w-64 lg:w-72 sm:shrink-0 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5'
              : 'mt-4 border-t border-[#F4F4F5] pt-3.5'
          }`}
        >
          {/* Giá bán + Số lượt xem + Bảo hành */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="whitespace-nowrap font-mono text-sm font-bold text-[#DC2626] tabular-nums sm:text-base lg:text-lg max-[380px]:text-[14px]">
                  {formatVND(product.price)}
                </span>
                <span
                  title={`${new Intl.NumberFormat('vi-VN').format(displayViews)} lượt xem`}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap font-mono text-[11px] font-medium text-[#52525B] tabular-nums max-[420px]:hidden"
                >
                  <Eye className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                  <span>{new Intl.NumberFormat('vi-VN').format(displayViews)} xem</span>
                </span>
              </div>
              {product.originalPrice && product.originalPrice > product.price ? (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#52525B] tabular-nums">
                  <span className="whitespace-nowrap line-through">{formatVND(product.originalPrice)}</span>
                  {discount && <span className="whitespace-nowrap font-semibold text-[#15803D]">Giảm {discount}%</span>}
                </div>
              ) : (
                <div className="mt-0.5 truncate text-xs text-[#15803D]">{product.statusLabel}</div>
              )}
            </div>

            <span className="shrink-0 pt-1 whitespace-nowrap text-xs text-[#52525B] max-[380px]:hidden">
              BH {product.warrantyMonths}T
            </span>
          </div>

          {/* Hàng thao tác 1: Bộ chọn số lượng -(số lượng)+ và nút Thêm vào giỏ */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 max-sm:flex-col max-sm:items-stretch">
              <div
                aria-label="Chọn số lượng sản phẩm"
                className="inline-flex h-11 shrink-0 self-start items-center rounded-lg border border-[#D4D4D8] bg-[#FAFAFA]"
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuantity((q) => Math.max(1, q - 1));
                  }}
                  aria-label="Giảm số lượng"
                  className="inline-flex h-full w-9 items-center justify-center rounded-l-lg text-[#0A0A0A] transition-colors hover:bg-[#E4E4E7] cursor-pointer"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="w-5 text-center font-mono text-xs font-bold text-[#0A0A0A] tabular-nums sm:w-7">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setQuantity((q) => q + 1);
                  }}
                  aria-label="Tăng số lượng"
                  className="inline-flex h-full w-9 items-center justify-center rounded-r-lg text-[#0A0A0A] transition-colors hover:bg-[#E4E4E7] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleQuickAdd}
                aria-label={justAdded ? `${product.name} đã được thêm vào giỏ hàng` : `Thêm ${product.name} vào giỏ hàng`}
                className={`inline-flex h-11 w-full min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer sm:h-10 sm:w-auto sm:flex-1 sm:text-sm ${
                  justAdded
                    ? 'bg-[#15803D] text-white'
                    : 'bg-[#0A0A0A] text-white hover:bg-[#27272A]'
                }`}
              >
                {justAdded ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span className="max-[380px]:hidden">Đã thêm</span>
                    <span className="hidden max-[380px]:inline">Đã thêm</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                    <span className="max-[380px]:hidden">Thêm vào giỏ</span>
                    <span className="hidden max-[380px]:inline">Thêm</span>
                  </>
                )}
              </button>
            </div>

            {/* Hàng thao tác 2: Nút Mua ngay nổi bật + Nút So sánh */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleBuyNowClick}
                className="inline-flex h-11 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-lg bg-[#DC2626] px-2 text-xs font-bold text-white transition-colors hover:bg-[#B91C1C] cursor-pointer sm:h-10 sm:px-3.5 sm:text-sm"
              >
                <span className="max-[380px]:hidden">Mua ngay</span>
                <span className="hidden max-[380px]:inline">Mua</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                aria-pressed={isCompared}
                aria-label={isCompared ? 'Bỏ khỏi bảng so sánh' : 'Thêm vào bảng so sánh'}
                title={isCompared ? 'Bỏ khỏi bảng so sánh' : 'Thêm vào bảng so sánh'}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors cursor-pointer sm:h-10 ${
                  isCompared
                    ? 'border-[#DC2626] bg-[#FEF2F2] text-[#DC2626]'
                    : 'border-[#D4D4D8] bg-white text-[#27272A] hover:bg-[#F4F4F5]'
                }`}
              >
                <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-[380px]:hidden">{isCompared ? 'Đã chọn' : 'So sánh'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
