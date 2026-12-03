/**
 * @file frontend/admin_page/pages/promotions/PromotionsPage.tsx
 * @description Quản lý Khuyến mãi, Mã giảm giá, Chiến dịch bán hàng và Kiểm duyệt đánh giá sản phẩm.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Check, EyeOff, Plus, Star, TicketPercent, Trash2, X } from 'lucide-react';
import { DemoDataNotice, ErrorBanner, LoadingState } from '../../components/common/AdminUi';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import {
  ProductReviewItem,
  PromotionCampaign,
  PromotionCoupon,
} from '../../types/admin';
import { formatCurrencyVND, formatDateVN } from '../../utils/formatters';

export const PromotionsPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [coupons, setCoupons] = useState<PromotionCoupon[]>([]);
  const [campaigns, setCampaigns] = useState<PromotionCampaign[]>([]);
  const [reviews, setReviews] = useState<ProductReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'coupons' | 'campaigns' | 'reviews'>('coupons');

  const [couponModal, setCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    name: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: 10,
    minOrderValue: 1500000,
    usageLimit: 100,
    scope: 'all' as 'all' | 'product' | 'category' | 'brand',
  });

  const [campaignModal, setCampaignModal] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    name: '',
    bannerTitle: '',
    scopeLabel: 'Toàn cửa hàng',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<{
        coupons: PromotionCoupon[];
        campaigns: PromotionCampaign[];
        reviews: ProductReviewItem[];
      }>('/promotions');
      setCoupons(res.coupons);
      setCampaigns(res.campaigns);
      setReviews(res.reviews);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu khuyến mãi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ item: PromotionCoupon }>('/promotions/coupons', {
        method: 'POST',
        body: couponForm,
      });
      setCoupons((prev) => [res.item, ...prev]);
      setCouponModal(false);
      setCouponForm({
        code: '',
        name: '',
        discountType: 'percent',
        discountValue: 10,
        minOrderValue: 1500000,
        usageLimit: 100,
        scope: 'all',
      });
      onToast('success', `Đã tạo mã giảm giá ${res.item.code}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể tạo mã giảm giá.');
    }
  };

  const handleToggleCoupon = async (coupon: PromotionCoupon) => {
    try {
      const res = await adminFetch<{ item: PromotionCoupon }>(`/promotions/coupons/${coupon.id}`, {
        method: 'PATCH',
        body: { isActive: !coupon.isActive },
      });
      setCoupons((prev) => prev.map((c) => (c.id === res.item.id ? res.item : c)));
      onToast('success', `Đã ${res.item.isActive ? 'kích hoạt' : 'tạm dừng'} mã ${res.item.code}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể cập nhật mã.');
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await adminFetch(`/promotions/coupons/${id}`, { method: 'DELETE' });
      setCoupons((prev) => prev.filter((c) => c.id !== id));
      onToast('success', 'Đã xóa mã giảm giá.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa mã.');
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ item: PromotionCampaign }>('/promotions/campaigns', {
        method: 'POST',
        body: campaignForm,
      });
      setCampaigns((prev) => [res.item, ...prev]);
      setCampaignModal(false);
      setCampaignForm({ name: '', bannerTitle: '', scopeLabel: 'Toàn cửa hàng' });
      onToast('success', `Đã tạo chiến dịch "${res.item.name}".`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể tạo chiến dịch.');
    }
  };

  const handleReviewStatus = async (
    review: ProductReviewItem,
    status: 'approved' | 'hidden'
  ) => {
    try {
      const res = await adminFetch<{ item: ProductReviewItem }>(
        `/promotions/reviews/${review.id}`,
        {
          method: 'PATCH',
          body: { status },
        }
      );
      setReviews((prev) => prev.map((r) => (r.id === res.item.id ? res.item : r)));
      onToast('success', status === 'approved' ? 'Đã duyệt hiển thị đánh giá.' : 'Đã ẩn đánh giá.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể cập nhật đánh giá.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A0A0A]">Khuyến mãi, Chiến dịch & Đánh giá</h1>
          <p className="mt-0.5 text-xs text-[#71717A]">
            Quản lý mã giảm giá (%/tiền cố định), phạm vi áp dụng, chiến dịch bán hàng và kiểm duyệt đánh giá.
          </p>
        </div>
        {can('promotions', 'create') && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCouponModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo mã giảm giá</span>
            </button>
            <button
              type="button"
              onClick={() => setCampaignModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium hover:bg-[#F4F4F5] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo chiến dịch</span>
            </button>
          </div>
        )}
      </div>

      <DemoDataNotice message="Các mã giảm giá và đánh giá mẫu được gắn nhãn khởi tạo để minh họa quy trình vận hành." />

      <div className="flex flex-wrap gap-2 border-b border-[#E4E4E7] pb-2 text-xs font-medium">
        {[
          { id: 'coupons', label: `Mã giảm giá (${coupons.length})` },
          { id: 'campaigns', label: `Chiến dịch bán hàng (${campaigns.length})` },
          { id: 'reviews', label: `Đánh giá sản phẩm (${reviews.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-3.5 py-2 cursor-pointer ${
              tab === t.id
                ? 'bg-[#0A0A0A] text-white'
                : 'border border-[#E4E4E7] bg-white text-[#52525B]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <ErrorBanner message={error} onRetry={loadData} />}
      {loading ? (
        <LoadingState />
      ) : tab === 'coupons' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {coupons.map((cp) => (
            <div key={cp.id} className="rounded-xl border border-[#E4E4E7] bg-white p-5 text-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#FEF2F2] px-2.5 py-1 font-bold text-[#DC2626]">
                    <TicketPercent className="h-3.5 w-3.5" />
                    {cp.code}
                  </span>
                  <span
                    className={`rounded border px-2 py-0.5 font-medium ${
                      cp.isActive
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                    }`}
                  >
                    {cp.isActive ? 'Đang chạy' : 'Tạm dừng'}
                  </span>
                </div>
                {can('promotions', 'delete') && (
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(cp.id)}
                    className="text-[#DC2626] hover:opacity-75 cursor-pointer"
                    aria-label="Xóa mã giảm giá"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="text-sm font-semibold text-[#0A0A0A]">{cp.name}</div>
              <div className="grid grid-cols-2 gap-2 text-[#52525B] tabular-nums">
                <div>
                  Mức giảm:{' '}
                  <strong className="text-[#0A0A0A]">
                    {cp.discountType === 'percent'
                      ? `${cp.discountValue}%`
                      : formatCurrencyVND(cp.discountValue)}
                  </strong>
                </div>
                <div>
                  Đơn tối thiểu:{' '}
                  <strong className="text-[#0A0A0A]">{formatCurrencyVND(cp.minOrderValue)}</strong>
                </div>
                <div>
                  Lượt dùng:{' '}
                  <strong className="text-[#0A0A0A]">
                    {cp.usedCount} / {cp.usageLimit}
                  </strong>
                </div>
                <div>
                  Thời gian: {formatDateVN(cp.startAt)} → {formatDateVN(cp.endAt)}
                </div>
              </div>
              {can('promotions', 'edit') && (
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(cp)}
                  className="rounded-lg border border-[#D4D4D8] px-3 py-1.5 font-medium hover:bg-[#F4F4F5] cursor-pointer"
                >
                  {cp.isActive ? 'Tạm dừng mã' : 'Kích hoạt lại'}
                </button>
              )}
            </div>
          ))}
        </div>
      ) : tab === 'campaigns' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((cmp) => (
            <div key={cmp.id} className="rounded-xl border border-[#E4E4E7] bg-white p-5 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#0A0A0A]">{cmp.name}</span>
                <span className="rounded bg-[#F0FDF4] px-2 py-0.5 font-medium text-[#15803D]">
                  {cmp.isActive ? 'Đang chạy' : 'Kết thúc'}
                </span>
              </div>
              <p className="font-medium text-[#DC2626]">{cmp.bannerTitle}</p>
              <p className="text-[#52525B]">Phạm vi: {cmp.scopeLabel}</p>
              <p className="text-[#71717A]">
                {formatDateVN(cmp.startAt)} → {formatDateVN(cmp.endAt)}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-white p-4 sm:flex-row sm:items-center text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#0A0A0A]">{rev.customerName}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#B45309] font-semibold">
                    <Star className="h-3.5 w-3.5 fill-[#F59E0B] text-[#F59E0B]" />
                    {rev.rating}/5
                  </span>
                  <span className="text-[#71717A]">· {formatDateVN(rev.createdAt)}</span>
                </div>
                <div className="font-medium text-[#52525B]">{rev.productName}</div>
                <p className="text-[#0A0A0A]">{rev.comment}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`rounded border px-2 py-0.5 font-medium ${
                    rev.status === 'approved'
                      ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                      : rev.status === 'pending'
                        ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                        : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]'
                  }`}
                >
                  {rev.status === 'approved'
                    ? 'Đã duyệt'
                    : rev.status === 'pending'
                      ? 'Chờ duyệt'
                      : 'Đã ẩn'}
                </span>
                {can('promotions', 'approve') && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleReviewStatus(rev, 'approved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#15803D] px-2.5 py-1.5 font-medium text-white cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Duyệt
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewStatus(rev, 'hidden')}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D4D4D8] px-2.5 py-1.5 font-medium cursor-pointer"
                    >
                      <EyeOff className="h-3.5 w-3.5" />
                      Ẩn
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {couponModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setCouponModal(false)}
        >
          <form
            onSubmit={handleCreateCoupon}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#F4F4F5] pb-3">
              <h2 className="text-base font-bold">Tạo mã giảm giá mới</h2>
              <button type="button" onClick={() => setCouponModal(false)} className="cursor-pointer">
                <X className="h-5 w-5 text-[#71717A]" />
              </button>
            </div>
            <input
              required
              placeholder="Mã giảm giá (VD: GPA200K) *"
              value={couponForm.code}
              onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3 uppercase"
            />
            <input
              required
              placeholder="Tên chương trình *"
              value={couponForm.name}
              onChange={(e) => setCouponForm({ ...couponForm, name: e.target.value })}
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={couponForm.discountType}
                onChange={(e) =>
                  setCouponForm({
                    ...couponForm,
                    discountType: e.target.value as 'percent' | 'fixed',
                  })
                }
                className="h-9 rounded-lg border border-[#D4D4D8] px-2"
              >
                <option value="percent">Giảm theo %</option>
                <option value="fixed">Giảm tiền cố định (VNĐ)</option>
              </select>
              <input
                type="number"
                required
                min={1}
                value={couponForm.discountValue}
                onChange={(e) =>
                  setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })
                }
                className="h-9 rounded-lg border border-[#D4D4D8] px-3"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1 block text-[#52525B]">Đơn tối thiểu (VNĐ)</span>
                <input
                  type="number"
                  min={0}
                  value={couponForm.minOrderValue}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, minOrderValue: Number(e.target.value) })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[#52525B]">Giới hạn lượt dùng</span>
                <input
                  type="number"
                  min={1}
                  value={couponForm.usageLimit}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, usageLimit: Number(e.target.value) })
                  }
                  className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                />
              </label>
            </div>
            <select
              value={couponForm.scope}
              onChange={(e) =>
                setCouponForm({
                  ...couponForm,
                  scope: e.target.value as typeof couponForm.scope,
                })
              }
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-2.5"
            >
              <option value="all">Áp dụng toàn cửa hàng</option>
              <option value="category">Theo danh mục</option>
              <option value="brand">Theo thương hiệu</option>
              <option value="product">Theo sản phẩm chỉ định</option>
            </select>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCouponModal(false)}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white cursor-pointer"
              >
                Lưu mã giảm giá
              </button>
            </div>
          </form>
        </div>
      )}

      {campaignModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setCampaignModal(false)}
        >
          <form
            onSubmit={handleCreateCampaign}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-2xl space-y-3 text-xs"
          >
            <h2 className="text-base font-bold">Tạo chiến dịch bán hàng</h2>
            <input
              required
              placeholder="Tên chiến dịch *"
              value={campaignForm.name}
              onChange={(e) => setCampaignForm({ ...campaignForm, name: e.target.value })}
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
            />
            <input
              required
              placeholder="Tiêu đề banner hiển thị *"
              value={campaignForm.bannerTitle}
              onChange={(e) => setCampaignForm({ ...campaignForm, bannerTitle: e.target.value })}
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
            />
            <input
              placeholder="Phạm vi áp dụng"
              value={campaignForm.scopeLabel}
              onChange={(e) => setCampaignForm({ ...campaignForm, scopeLabel: e.target.value })}
              className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCampaignModal(false)}
                className="rounded-lg border border-[#D4D4D8] px-4 py-2 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white cursor-pointer"
              >
                Lưu chiến dịch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
