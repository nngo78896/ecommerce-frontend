/**
 * @file src/components/cart/CartDrawer.tsx
 * @description Trang giỏ hàng và biểu mẫu đặt hàng của GPA Tools.
 * [FE-06] Purpose: Displays cart items, services, delivery details, and checkout actions.
 * Related: App.tsx, useStoreState.ts, utils/cartRecommendations.ts, ProductImage.tsx.
*/

import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  LayoutGrid,
  LocateFixed,
  List,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Ticket,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import { STORE_PRODUCTS } from '../../data/products';
import {
  CartItem,
  DeliveryMethod,
  OrderRecord,
  PaymentMethod,
  Product,
  ProductVariant,
} from '../../types/store';
import { getComplementaryCartRecommendations } from '../../utils/cartRecommendations';
import { formatVND } from '../../utils/formatters';
import { ProductImage } from '../common/ProductImage';

/**
 * [FE-06-S01] Purpose: Defines the props contract for cart drawer.
 * Related: App.tsx, useStoreState.ts, utils/cartRecommendations.ts, ProductImage.tsx.
 * File: src/components/cart/CartDrawer.tsx.
 */
interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  subtotal: number;
  onClose: () => void;
  onAddToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  onSelectProduct?: (product: Product) => void;
  onUpdateQuantity: (productId: string, variantId: string, nextQty: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    shippingAddress: string;
    note: string;
    paymentMethod: PaymentMethod;
    deliveryMethod: DeliveryMethod;
  }) => OrderRecord;
  onRequestLogin?: () => void;
}

/**
 * [FE-06-S02] Purpose: Provides the free shipping threshold configuration or data used by this module.
 * Related: App.tsx, useStoreState.ts, utils/cartRecommendations.ts, ProductImage.tsx.
 * File: src/components/cart/CartDrawer.tsx.
 */
const FREE_SHIPPING_THRESHOLD = 1500000;

/**
 * [FE-06-S03] Purpose: Returns product services data derived from its inputs.
 * Related: App.tsx, useStoreState.ts, utils/cartRecommendations.ts, ProductImage.tsx.
 * File: src/components/cart/CartDrawer.tsx.
 */
function getProductServices(product: Product): string[] {
  const categoryId = product.categoryId;

  if (categoryId === 'may-can-bang-laser' || categoryId === 'thiet-bi-kiem-tra-do-luong') {
    return [
      'Kiểm tra và hiệu chuẩn thiết bị trước khi giao',
      'Hướng dẫn thao tác đo và căn chỉnh',
      `Bảo hành ${product.warrantyMonths} tháng theo sản phẩm`,
    ];
  }

  if (
    categoryId === 'may-rua-ap-luc' ||
    categoryId === 'dung-cu-khi-nen' ||
    categoryId === 'may-phat-dien'
  ) {
    return [
      'Chạy thử và kiểm tra vận hành trước khi giao',
      'Hướng dẫn lắp đặt, bảo dưỡng an toàn',
      `Bảo hành ${product.warrantyMonths} tháng theo sản phẩm`,
    ];
  }

  if (
    categoryId === 'bao-ho-lao-dong' ||
    categoryId === 'dung-cu-cam-tay' ||
    categoryId === 'thang'
  ) {
    return [
      'Kiểm tra số lượng và phụ kiện theo bộ sản phẩm',
      'Tư vấn sử dụng an toàn theo nhu cầu',
      `Bảo hành ${product.warrantyMonths} tháng theo sản phẩm`,
    ];
  }

  return [
    'Kiểm tra máy và phụ kiện đi kèm theo hộp',
    'Hướng dẫn sử dụng, lưu ý an toàn cho thiết bị',
    `Bảo hành ${product.warrantyMonths} tháng theo sản phẩm`,
  ];
}

/**
 * [FE-06-S04] Purpose: Renders the cart drawer interface and connects its props to storefront behavior.
 * Related: App.tsx, useStoreState.ts, utils/cartRecommendations.ts, ProductImage.tsx.
 * File: src/components/cart/CartDrawer.tsx.
 */
export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  items,
  subtotal,
  onClose,
  onAddToCart,
  onSelectProduct,
  onUpdateQuantity,
  onRemoveItem,
  onPlaceOrder,
  onRequestLogin,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'receipt'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState('');
  const [hasOtherRecipient, setHasOtherRecipient] = useState(false);
  const [shippingAddress, setShippingAddress] = useState('');
  const [showAddressInput, setShowAddressInput] = useState(false);
  const [locationHint, setLocationHint] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [note, setNote] = useState('');
  const [gender, setGender] = useState<'anh' | 'chi'>('anh');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('delivery');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [formError, setFormError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [showDiscountInfo, setShowDiscountInfo] = useState(false);
  const [cartViewMode, setCartViewMode] = useState<'grid' | 'list'>('list');
  const [collapsedServiceIds, setCollapsedServiceIds] = useState<string[]>([]);

  const recommendations = useMemo(
    () => getComplementaryCartRecommendations(items, STORE_PRODUCTS, 4),
    [items]
  );
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
  const shippingFee =
    deliveryMethod === 'pickup' || subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0
      ? 0
      : 35000;
  const total = subtotal + shippingFee;
  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  useEffect(() => {
    if (open && items.length > 0 && step === 'receipt' && !confirmedOrder) {
      setStep('cart');
    }
  }, [open, items.length, step, confirmedOrder]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationHint('Trình duyệt không hỗ trợ lấy vị trí. Vui lòng nhập địa chỉ hoặc điểm nhận.');
      return;
    }

    setIsLocating(true);
    setLocationHint('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setIsLocating(false);
        setShowAddressInput(true);
        setLocationHint(
          `Đã lấy vị trí (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}). Vui lòng nhập thêm địa chỉ hoặc điểm nhận cụ thể.`
        );
      },
      () => {
        setIsLocating(false);
        setLocationHint('Không lấy được vị trí. Vui lòng cấp quyền hoặc nhập địa chỉ/điểm nhận.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCheckoutSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (customerName.trim().length < 2) {
      setFormError('Vui lòng nhập họ tên người đặt hàng.');
      return;
    }
    if (!/^[0-9+\s]{9,14}$/.test(customerPhone.trim())) {
      setFormError('Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số).');
      return;
    }
    if (
      hasOtherRecipient &&
      (recipientName.trim().length < 2 || !/^[0-9+\s]{9,14}$/.test(recipientPhone.trim()))
    ) {
      setFormError('Vui lòng kiểm tra họ tên và số điện thoại của người nhận thay.');
      return;
    }
    if (shippingAddress.trim().length < (deliveryMethod === 'pickup' ? 3 : 8)) {
      setShowAddressInput(true);
      setFormError(
        deliveryMethod === 'pickup'
          ? 'Vui lòng nhập chi nhánh hoặc khu vực muốn nhận hàng.'
          : 'Vui lòng nhập địa chỉ giao hàng chi tiết.'
      );
      return;
    }

    const orderNote = [
      note.trim(),
      hasOtherRecipient
        ? `Người nhận thay: ${recipientName.trim()} - ${recipientPhone.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join(' | ');

    setFormError('');
    const order = onPlaceOrder({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      shippingAddress:
        deliveryMethod === 'pickup'
          ? `Nhận tại cửa hàng: ${shippingAddress.trim()}`
          : shippingAddress.trim(),
      note: orderNote,
      paymentMethod,
      deliveryMethod,
    });
    setConfirmedOrder(order);
    setStep('receipt');
  };

  const handleClose = () => {
    if (step === 'receipt') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    onClose();
  };

  const handleClearCart = () => {
    items.forEach((item) => onRemoveItem(item.product.id, item.variant.id));
  };

  const toggleServices = (itemKey: string) => {
    setCollapsedServiceIds((current) =>
      current.includes(itemKey)
        ? current.filter((key) => key !== itemKey)
        : [...current, itemKey]
    );
  };

  return (
    <main
      aria-labelledby="cart-drawer-title"
      className="flex-1 bg-[#F1F3F6]"
    >
      <div
        className="mx-auto flex min-h-[calc(100vh-150px)] w-full max-w-[1360px] flex-col bg-[#F1F3F6]"
      >
        <header className="flex shrink-0 items-center justify-between bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            {step !== 'receipt' && (
              <button
                type="button"
                onClick={step === 'checkout' ? () => setStep('cart') : handleClose}
                aria-label={step === 'checkout' ? 'Quay lại giỏ hàng' : 'Đóng giỏ hàng'}
                className="inline-flex h-9 w-8 items-center justify-center text-[#172033] hover:text-[#287FE5]"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
            {step !== 'checkout' && <ShoppingBag className="h-5 w-5 text-[#287FE5]" />}
            <h2 id="cart-drawer-title" className="text-lg font-bold text-[#172033] sm:text-xl">
              {step === 'cart' && `Giỏ hàng (${totalQuantity} sản phẩm)`}
              {step === 'checkout' && 'Thông tin đặt hàng'}
              {step === 'receipt' && 'Đặt hàng thành công'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#334155] hover:bg-[#F1F5F9]"
          >
            <X className="h-6 w-6" />
          </button>
        </header>

        {step === 'cart' && (
          <div className="mx-auto min-h-0 w-full max-w-[1360px] flex-1 overflow-y-auto p-2 sm:p-4">
            {items.length === 0 ? (
              <div className="mx-auto my-8 max-w-lg rounded-xl bg-white p-8 text-center">
                <ShoppingBag className="mx-auto h-10 w-10 text-[#94A3B8]" />
                <p className="mt-3 text-base font-semibold text-[#172033]">Giỏ hàng đang trống</p>
                <p className="mt-1 text-sm text-[#64748B]">Hãy chọn sản phẩm bạn cần mua.</p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-5 min-h-11 rounded-lg bg-[#287FE5] px-5 font-semibold text-white hover:bg-[#1769C2]"
                >
                  Tiếp tục mua sắm
                </button>
              </div>
            ) : (
              <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1.8fr)_minmax(290px,1fr)]">
                <section className="min-w-0 rounded-xl bg-white p-3 sm:p-4">
                  <div className="flex items-center justify-between border-b border-[#E8EBF0] pb-3">
                    <h3 className="font-bold text-[#172033]">Danh sách sản phẩm</h3>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-[#64748B]">
                        {totalQuantity} sản phẩm
                      </span>
                      {items.length >= 2 && (
                        <div
                          role="group"
                          aria-label="Kiểu hiển thị sản phẩm"
                          className="inline-flex rounded-lg border border-[#DDE3EA] p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => setCartViewMode('grid')}
                            aria-pressed={cartViewMode === 'grid'}
                            aria-label="Hiển thị dạng lưới"
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                              cartViewMode === 'grid'
                                ? 'bg-[#EFF7FF] text-[#287FE5]'
                                : 'text-[#64748B] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <LayoutGrid className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCartViewMode('list')}
                            aria-pressed={cartViewMode === 'list'}
                            aria-label="Hiển thị dạng danh sách"
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${
                              cartViewMode === 'list'
                                ? 'bg-[#EFF7FF] text-[#287FE5]'
                                : 'text-[#64748B] hover:bg-[#F8FAFC]'
                            }`}
                          >
                            <List className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <ul
                    className={
                      cartViewMode === 'grid' && items.length >= 2
                        ? 'grid gap-3 pt-3 sm:grid-cols-2'
                        : 'divide-y divide-[#E8EBF0]'
                    }
                  >
                    {items.map((item) => {
                      const itemKey = `${item.product.id}-${item.variant.id}`;
                      const servicesExpanded = !collapsedServiceIds.includes(itemKey);
                      return (
                      <li
                        key={itemKey}
                        className={
                          cartViewMode === 'grid' && items.length >= 2
                            ? 'rounded-xl border border-[#E8EBF0] p-3'
                            : 'py-4'
                        }
                      >
                        <div
                          className={`flex gap-3 ${
                            cartViewMode === 'grid' && items.length >= 2 ? 'flex-col' : ''
                          }`}
                        >
                          <div
                            className={`shrink-0 overflow-hidden rounded-md bg-[#F8FAFC] ${
                              cartViewMode === 'grid' && items.length >= 2
                                ? 'h-36 w-full'
                                : 'h-[68px] w-[76px]'
                            }`}
                          >
                            <ProductImage
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              visualKind={item.product.visualKind}
                              brand={item.product.brand}
                              className="h-full w-full"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="line-clamp-2 text-sm font-semibold text-[#172033]">
                                  {item.product.name}
                                </h4>
                                <p className="mt-1 text-xs text-[#718096]">{item.variant.label}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveItem(item.product.id, item.variant.id)}
                                aria-label={`Xóa ${item.product.name}`}
                                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#718096] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                              <div className="inline-flex items-center rounded-md border border-[#DDE3EA]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQuantity(
                                      item.product.id,
                                      item.variant.id,
                                      item.quantity - 1
                                    )
                                  }
                                  aria-label="Giảm số lượng"
                                  className="inline-flex h-8 w-8 items-center justify-center text-[#334155] hover:bg-[#F1F5F9]"
                                >
                                  <Minus className="h-3.5 w-3.5" />
                                </button>
                                <span className="w-7 text-center text-sm">{item.quantity}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateQuantity(
                                      item.product.id,
                                      item.variant.id,
                                      item.quantity + 1
                                    )
                                  }
                                  aria-label="Tăng số lượng"
                                  className="inline-flex h-8 w-8 items-center justify-center text-[#334155] hover:bg-[#F1F5F9]"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <span className="font-mono text-sm font-bold text-[#E32626] tabular-nums">
                                {formatVND(item.variant.price * item.quantity)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 overflow-hidden rounded-lg border border-[#E1E6ED]">
                          <button
                            type="button"
                            onClick={() => toggleServices(itemKey)}
                            aria-expanded={servicesExpanded}
                            className="flex w-full items-center justify-between gap-2 bg-[#F8FAFC] px-3 py-2 text-left"
                          >
                            <span className="text-xs font-semibold text-[#334155]">
                              Dịch vụ đi kèm · {item.product.subCategory}
                            </span>
                            <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[#287FE5]">
                              {servicesExpanded ? 'Thu gọn' : 'Mở rộng'}
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform ${
                                  servicesExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </span>
                          </button>
                          {servicesExpanded && (
                            <ul className="space-y-1.5 px-3 py-2.5">
                              {getProductServices(item.product).map((service) => (
                                <li
                                  key={service}
                                  className="flex gap-2 text-xs leading-relaxed text-[#526178]"
                                >
                                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#287FE5]" />
                                  <span>{service}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </li>
                    );
                    })}
                  </ul>

                  <div className="mt-3 rounded-lg bg-[#EFF7FF] p-3">
                    <div className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-[#287FE5]">
                      <Gift className="h-4 w-4" />
                      Quyền lợi theo sản phẩm
                    </div>
                    <p className="text-xs leading-relaxed text-[#526178]">
                      Dịch vụ kiểm tra, hướng dẫn sử dụng và bảo hành được áp dụng theo từng sản
                      phẩm trong giỏ.
                    </p>
                  </div>

                  {recommendations.length > 0 && (
                    <section className="mt-4 rounded-xl border border-[#E5E9EF] p-3">
                      <div className="mb-3 flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-[#287FE5]" />
                        <h3 className="text-sm font-bold text-[#172033]">Gợi ý mua kèm</h3>
                      </div>
                      <div className="space-y-2">
                        {recommendations.map(({ product, reason }) => {
                          const variant = product.variants[0];
                          return (
                            <div
                              key={product.id}
                              className="flex items-center gap-2 rounded-lg border border-[#E5E9EF] p-2"
                            >
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded bg-[#F8FAFC]">
                                <ProductImage
                                  src={product.imageUrl}
                                  alt={product.name}
                                  visualKind={product.visualKind}
                                  brand={product.brand}
                                  className="h-full w-full"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-[11px] text-[#718096]">{reason}</p>
                                <p className="line-clamp-1 text-xs font-semibold text-[#172033]">
                                  {product.name}
                                </p>
                                <p className="font-mono text-xs font-bold text-[#E32626]">
                                  {formatVND(variant?.price ?? product.price)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onAddToCart(product, variant, 1)}
                                className="rounded-md bg-[#287FE5] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1769C2]"
                              >
                                Thêm
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  <button
                    type="button"
                    onClick={handleClearCart}
                    className="mt-4 w-full py-2 text-center text-sm text-[#E32626] underline underline-offset-2 hover:text-[#B91C1C]"
                  >
                    Xóa tất cả sản phẩm
                  </button>
                </section>

                <aside className="space-y-3">
                  <section className="rounded-xl bg-white p-3">
                    <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-[#E1E6ED]">
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('delivery')}
                        aria-pressed={deliveryMethod === 'delivery'}
                        className={`border-r border-[#E1E6ED] px-2 py-3 text-xs font-medium ${
                          deliveryMethod === 'delivery'
                            ? 'bg-[#EFF7FF] text-[#287FE5]'
                            : 'text-[#526178] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span className="mr-1.5 inline-block h-3.5 w-3.5 rounded-full border align-middle">
                          {deliveryMethod === 'delivery' && (
                            <span className="m-[3px] block h-1.5 w-1.5 rounded-full bg-[#287FE5]" />
                          )}
                        </span>
                        Giao tận nơi
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeliveryMethod('pickup')}
                        aria-pressed={deliveryMethod === 'pickup'}
                        className={`px-2 py-3 text-xs font-medium ${
                          deliveryMethod === 'pickup'
                            ? 'bg-[#EFF7FF] text-[#287FE5]'
                            : 'text-[#526178] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span className="mr-1.5 inline-block h-3.5 w-3.5 rounded-full border align-middle">
                          {deliveryMethod === 'pickup' && (
                            <span className="m-[3px] block h-1.5 w-1.5 rounded-full bg-[#287FE5]" />
                          )}
                        </span>
                        Nhận tại cửa hàng
                      </button>
                    </div>
                    <div className="mt-3 flex items-start gap-2 text-xs">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#F97316]" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[#526178]">
                          {deliveryMethod === 'delivery' ? 'Địa chỉ nhận hàng' : 'Điểm nhận hàng'}
                        </p>
                        <p className="mt-0.5 text-[#F97316]">
                          {deliveryMethod === 'delivery'
                            ? 'Bổ sung thông tin nhận hàng ở bước tiếp theo'
                            : 'Chọn khu vực nhận tại bước tiếp theo'}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#F97316]" />
                    </div>
                  </section>

                  <section className="rounded-xl bg-white p-3">
                    <button
                      type="button"
                      onClick={() => setShowDiscountInfo((value) => !value)}
                      aria-expanded={showDiscountInfo}
                      className="flex w-full items-center justify-between py-1 text-left text-sm text-[#526178]"
                    >
                      <span className="flex items-center gap-2">
                        <Ticket className="h-4 w-4 text-[#526178]" />
                        Mã giảm giá
                      </span>
                      <ChevronRight
                        className={`h-4 w-4 transition-transform ${
                          showDiscountInfo ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                    {showDiscountInfo && (
                      <p className="mt-2 border-t border-[#E8EBF0] pt-2 text-xs text-[#718096]">
                        Nhân viên sẽ kiểm tra và xác nhận mã giảm giá khi liên hệ xác nhận đơn.
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between border-t border-[#E8EBF0] pt-3 text-sm text-[#526178]">
                      <span className="flex items-center gap-2">
                        <Gift className="h-4 w-4 text-[#EAB308]" />
                        Dùng điểm Quà Tặng VIP
                      </span>
                      <button
                        type="button"
                        onClick={onRequestLogin}
                        aria-label="Đăng nhập để dùng điểm Quà Tặng VIP"
                        className="relative h-5 w-10 rounded-full bg-[#E8EDF3] transition-colors hover:bg-[#D6E8FC]"
                      >
                        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full border border-[#CBD5E1] bg-white shadow-sm" />
                      </button>
                    </div>
                  </section>

                  <section className="rounded-xl bg-white p-4">
                    <h3 className="mb-3 font-bold text-[#344054]">Chi tiết thanh toán</h3>
                    <div className="space-y-3 text-xs text-[#64748B]">
                      <div className="flex justify-between gap-3">
                        <span>Tổng tiền hàng</span>
                        <span className="font-mono text-[#344054]">{formatVND(subtotal)}</span>
                      </div>
                      <div className="flex justify-between gap-3">
                        <span>{deliveryMethod === 'pickup' ? 'Nhận tại cửa hàng' : 'Phí giao hàng'}</span>
                        <span className="font-mono text-[#344054]">
                          {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
                        </span>
                      </div>
                      {deliveryMethod === 'delivery' && remainingForFreeShip > 0 && (
                        <p className="rounded-md bg-[#F8FAFC] p-2 text-[11px] leading-relaxed">
                          Mua thêm {formatVND(remainingForFreeShip)} để được miễn phí giao hàng.
                        </p>
                      )}
                      <div className="flex justify-between border-t border-[#E8EBF0] pt-3 text-sm font-bold text-[#344054]">
                        <span>Tổng thanh toán</span>
                        <span className="font-mono">{formatVND(total)}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setFormError('');
                        setStep('checkout');
                      }}
                      className="mt-4 min-h-11 w-full rounded-lg bg-[#287FE5] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1769C2]"
                    >
                      Đặt mua
                    </button>
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#718096]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                      Kiểm tra hàng trước khi thanh toán
                    </div>
                  </section>
                </aside>
              </div>
            )}
          </div>
        )}

        {step === 'checkout' && (
          <>
            <form
              id="checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="min-h-0 flex-1 overflow-y-auto bg-[#F1F3F6]"
            >
              {formError && (
                <div
                  role="alert"
                  className="mx-4 mt-4 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]"
                >
                  {formError}
                </div>
              )}
              <section className="bg-white px-4 py-5 sm:px-6">
                <h3 className="mb-4 text-lg font-bold text-[#172033]">Địa chỉ nhận hàng</h3>
                <button
                  type="button"
                  onClick={handleUseCurrentLocation}
                  disabled={isLocating}
                  className="flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-[#3989FF] bg-[#F1F8FF] px-4 text-base font-medium text-[#287FE5] hover:bg-[#E9F3FF] disabled:opacity-60"
                >
                  <LocateFixed className="h-5 w-5" />
                  {isLocating ? 'Đang lấy vị trí...' : 'Dùng vị trí hiện tại'}
                </button>
                {locationHint && (
                  <p role="status" className="mt-2 text-xs leading-relaxed text-[#64748B]">
                    {locationHint}
                  </p>
                )}
                <div className="my-4 flex items-center gap-3 text-sm text-[#94A3B8]">
                  <span className="h-px flex-1 bg-[#E1E6ED]" />
                  Hoặc
                  <span className="h-px flex-1 bg-[#E1E6ED]" />
                </div>
                {!showAddressInput && (
                  <button
                    type="button"
                    onClick={() => setShowAddressInput(true)}
                    className="flex min-h-[66px] w-full items-center justify-between rounded-xl border border-[#E1E6ED] px-4 text-left hover:border-[#3989FF]"
                  >
                    <span>
                      <span className="block font-medium text-[#287FE5]">
                        {deliveryMethod === 'pickup' ? 'Chọn điểm nhận hàng' : 'Chọn địa chỉ'}
                      </span>
                      <span className="mt-0.5 block text-sm text-[#94A3B8]">
                        {deliveryMethod === 'pickup'
                          ? 'Nhập chi nhánh hoặc khu vực nhận hàng'
                          : 'Nhập địa chỉ theo Tỉnh/TP, Phường/Xã'}
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 text-[#287FE5]" />
                  </button>
                )}
                {showAddressInput && (
                  <div>
                    <label htmlFor="checkout-address" className="sr-only">
                      {deliveryMethod === 'pickup' ? 'Chi nhánh nhận hàng' : 'Địa chỉ giao hàng'}
                    </label>
                    <textarea
                      id="checkout-address"
                      rows={2}
                      value={shippingAddress}
                      onChange={(event) => setShippingAddress(event.target.value)}
                      placeholder={
                        deliveryMethod === 'pickup'
                          ? 'Nhập khu vực/chi nhánh muốn nhận hàng'
                          : 'Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành'
                      }
                      className="w-full rounded-xl border border-[#D2D9E3] px-4 py-3 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                    />
                  </div>
                )}
              </section>

              <section className="mt-2 bg-white px-4 py-5 sm:px-6">
                <h3 className="mb-4 text-lg font-bold text-[#172033]">Thông tin người đặt</h3>
                <div className="mb-4 flex items-center gap-6">
                  {(['anh', 'chi'] as const).map((value) => (
                    <label key={value} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="customer-gender"
                        checked={gender === value}
                        onChange={() => setGender(value)}
                        className="h-5 w-5 accent-[#287FE5]"
                      />
                      {value === 'anh' ? 'Anh' : 'Chị'}
                    </label>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    placeholder={`Họ tên ${gender === 'anh' ? 'anh' : 'chị'} *`}
                    aria-label="Họ tên người đặt"
                    className="h-12 min-w-0 rounded-xl border border-[#D2D9E3] px-4 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(event) => setCustomerPhone(event.target.value)}
                    placeholder="Số điện thoại *"
                    aria-label="Số điện thoại người đặt"
                    className="h-12 min-w-0 rounded-xl border border-[#D2D9E3] px-4 text-sm text-[#172033] placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={hasOtherRecipient}
                  onClick={() => setHasOtherRecipient((value) => !value)}
                  className="mt-4 flex min-h-9 w-full items-center justify-between text-sm text-[#172033]"
                >
                  Người khác nhận hàng
                  <span
                    className={`relative h-6 w-11 rounded-full transition-colors ${
                      hasOtherRecipient ? 'bg-[#287FE5]' : 'bg-[#EEF2F6]'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full border border-[#CBD5E1] bg-white shadow-sm transition-transform ${
                        hasOtherRecipient ? 'translate-x-[22px]' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                </button>
                {hasOtherRecipient && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={recipientName}
                      onChange={(event) => setRecipientName(event.target.value)}
                      placeholder="Họ tên người nhận *"
                      aria-label="Họ tên người nhận thay"
                      className="h-12 min-w-0 rounded-xl border border-[#D2D9E3] px-4 text-sm placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      value={recipientPhone}
                      onChange={(event) => setRecipientPhone(event.target.value)}
                      placeholder="Số điện thoại người nhận *"
                      aria-label="Số điện thoại người nhận thay"
                      className="h-12 min-w-0 rounded-xl border border-[#D2D9E3] px-4 text-sm placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                    />
                  </div>
                )}
              </section>

              <section className="mt-2 space-y-3 bg-white px-4 py-5 sm:px-6">
                <h3 className="text-lg font-bold text-[#172033]">Hình thức thanh toán</h3>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E1E6ED] p-3 hover:border-[#3989FF]">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5 h-4 w-4 accent-[#287FE5]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#172033]">
                      Thanh toán khi nhận hàng
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718096]">
                      Nhân viên xác nhận đơn trước khi giao.
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E1E6ED] p-3 hover:border-[#3989FF]">
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'bank-transfer'}
                    onChange={() => setPaymentMethod('bank-transfer')}
                    className="mt-0.5 h-4 w-4 accent-[#287FE5]"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[#172033]">
                      Chuyển khoản ngân hàng
                    </span>
                    <span className="mt-0.5 block text-xs text-[#718096]">
                      Nhân viên gửi thông tin thanh toán sau khi xác nhận tồn kho.
                    </span>
                  </span>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-[#526178]">
                    Ghi chú cho đơn hàng
                  </span>
                  <input
                    type="text"
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao"
                    className="h-11 w-full rounded-lg border border-[#D2D9E3] px-3 text-sm placeholder:text-[#94A3B8] focus:border-[#3989FF] focus:outline-none"
                  />
                </label>
              </section>

              <section className="m-4 rounded-xl border border-[#9BC9FF] bg-[#F1F8FF] px-4 py-3 sm:mx-6">
                <div className="flex items-center gap-2 font-semibold text-[#287FE5]">
                  <UserRound className="h-4 w-4" />
                  Đăng nhập
                </div>
                <button
                  type="button"
                  onClick={onRequestLogin}
                  className="mt-1 text-left text-sm text-[#287FE5] hover:underline"
                >
                  để lấy nhanh thông tin đã mua trước đó
                </button>
              </section>
            </form>

            <footer className="shrink-0 border-t border-[#E1E6ED] bg-white p-3 sm:px-6">
              <div className="mb-2 flex items-center justify-between text-sm text-[#526178]">
                <span>Tổng thanh toán</span>
                <strong className="font-mono text-[#172033]">{formatVND(total)}</strong>
              </div>
              <button
                type="submit"
                form="checkout-form"
                className="min-h-11 w-full rounded-lg bg-[#287FE5] px-5 py-2.5 text-base font-semibold text-white hover:bg-[#1769C2]"
              >
                Xác nhận
              </button>
            </footer>
          </>
        )}

        {step === 'receipt' && confirmedOrder && (
          <div className="min-h-0 flex-1 overflow-y-auto bg-white p-5 sm:p-8">
            <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-5">
              <div className="flex items-center gap-3 text-[#15803D]">
                <CheckCircle2 className="h-7 w-7 shrink-0" />
                <div>
                  <h3 className="font-bold">
                    Đơn hàng #{confirmedOrder.orderCode} đã được xác nhận
                  </h3>
                  <p className="mt-1 text-sm">{confirmedOrder.status}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 space-y-3 rounded-xl border border-[#E1E6ED] p-4 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Người đặt:</span>
                <span className="text-right font-semibold">{confirmedOrder.customerName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#64748B]">Số điện thoại:</span>
                <span className="font-mono font-semibold">{confirmedOrder.customerPhone}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="shrink-0 text-[#64748B]">Địa chỉ:</span>
                <span className="text-right">{confirmedOrder.shippingAddress}</span>
              </div>
              <div className="flex justify-between border-t border-[#E1E6ED] pt-3 font-bold">
                <span>Tổng thanh toán:</span>
                <span className="font-mono text-[#E32626]">{formatVND(confirmedOrder.total)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="mt-5 min-h-11 w-full rounded-lg bg-[#287FE5] px-5 py-2.5 font-semibold text-white hover:bg-[#1769C2]"
            >
              Hoàn tất
            </button>
          </div>
        )}
      </div>
    </main>
  );
};
