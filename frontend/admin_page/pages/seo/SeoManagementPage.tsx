/**
 * @file frontend/admin_page/pages/seo/SeoManagementPage.tsx
 * @description Quản lý SEO toàn trang, kiểm tra trùng tiêu đề/thiếu mô tả/thiếu alt/slug,
 * xem trước SERP Google, Robots.txt, Sitemap, Redirect 301/302 và trạng thái Search Console trung thực.
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe, Plus, Trash2 } from 'lucide-react';
import { ErrorBanner, LoadingState, StatCard } from '../../components/common/AdminUi';
import { useAdminAuth } from '../../hooks/useAdminAuth';
import { adminFetch } from '../../services/apiClient';
import { SeoGlobalConfig, SeoRedirectRule } from '../../types/admin';

interface SeoResponse {
  config: SeoGlobalConfig;
  redirects: SeoRedirectRule[];
  audit: {
    duplicateTitles: { title: string; targets: string[] }[];
    missingDescriptions: { id: string; name: string; type: string }[];
    missingImageAlt: { id: string; name: string }[];
    invalidSlugs: { id: string; name: string; slug: string }[];
    totalIndexedPages: number;
  };
}

export const SeoManagementPage: React.FC<{
  onToast: (type: 'success' | 'error', message: string) => void;
}> = ({ onToast }) => {
  const { can } = useAdminAuth();
  const [data, setData] = useState<SeoResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [configDraft, setConfigDraft] = useState<SeoGlobalConfig | null>(null);
  const [redirectForm, setRedirectForm] = useState({
    fromPath: '',
    toPath: '',
    statusCode: 301 as 301 | 302,
  });

  const loadSeo = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminFetch<SeoResponse>('/seo');
      setData(res);
      setConfigDraft(res.config);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu SEO.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSeo();
  }, [loadSeo]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configDraft) return;
    try {
      const res = await adminFetch<{ config: SeoGlobalConfig }>('/seo/config', {
        method: 'PUT',
        body: configDraft,
      });
      setConfigDraft(res.config);
      setData((prev) => (prev ? { ...prev, config: res.config } : prev));
      onToast('success', 'Đã lưu cấu hình SEO tổng thể & Robots.txt.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể lưu cấu hình SEO.');
    }
  };

  const handleAddRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch<{ item: SeoRedirectRule }>('/seo/redirects', {
        method: 'POST',
        body: redirectForm,
      });
      setData((prev) =>
        prev ? { ...prev, redirects: [res.item, ...prev.redirects] } : prev
      );
      setRedirectForm({ fromPath: '', toPath: '', statusCode: 301 });
      onToast('success', `Đã thêm luật chuyển hướng ${res.item.statusCode}.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể thêm Redirect.');
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    try {
      await adminFetch(`/seo/redirects/${id}`, { method: 'DELETE' });
      setData((prev) =>
        prev ? { ...prev, redirects: prev.redirects.filter((r) => r.id !== id) } : prev
      );
      onToast('success', 'Đã xóa quy tắc chuyển hướng.');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Không thể xóa Redirect.');
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0A0A0A]">Quản lý SEO & Cấu trúc tìm kiếm</h1>
        <p className="mt-0.5 text-xs text-[#71717A]">
          Kiểm tra trùng tiêu đề, thiếu mô tả, thiếu alt ảnh, Redirect 301/302, Robots.txt và xem trước kết quả tìm kiếm.
        </p>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadSeo} />}
      {loading && !data ? (
        <LoadingState />
      ) : (
        data &&
        configDraft && (
          <>
            {/* Tổng quan kiểm tra SEO thực tế */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
              <StatCard
                label="Tổng trang/URL danh mục"
                value={String(data.audit.totalIndexedPages)}
                subText="Sản phẩm + Danh mục + Hãng"
              />
              <StatCard
                label="Tiêu đề SEO bị trùng"
                value={String(data.audit.duplicateTitles.length)}
                tone={data.audit.duplicateTitles.length > 0 ? 'amber' : 'green'}
              />
              <StatCard
                label="Thiếu Meta Description"
                value={String(data.audit.missingDescriptions.length)}
                tone={data.audit.missingDescriptions.length > 0 ? 'amber' : 'green'}
              />
              <StatCard
                label="Ảnh thiếu thẻ Alt"
                value={String(data.audit.missingImageAlt.length)}
                tone={data.audit.missingImageAlt.length > 0 ? 'amber' : 'green'}
              />
              <StatCard
                label="Google Search Console"
                value={configDraft.gscConnected ? 'Đã kết nối' : 'Chưa tích hợp'}
                subText="Chỉ hiển thị chỉ số index khi có dữ liệu xác thực"
                tone={configDraft.gscConnected ? 'green' : 'default'}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Cấu hình chung + SERP Preview */}
              <form
                onSubmit={handleSaveConfig}
                className="lg:col-span-7 rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-4 text-xs"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
                  <Globe className="h-4 w-4 text-[#DC2626]" />
                  <span>Cấu hình SEO toàn website & Robots.txt</span>
                </div>

                <label className="block">
                  <span className="mb-1 block font-medium">Mẫu SEO Title (%s = tên trang)</span>
                  <input
                    value={configDraft.titleTemplate}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, titleTemplate: e.target.value })
                    }
                    className="h-9 w-full rounded-lg border border-[#D4D4D8] px-3"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block font-medium">Meta Description mặc định</span>
                  <textarea
                    rows={2}
                    value={configDraft.defaultDescription}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, defaultDescription: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#D4D4D8] p-2.5"
                  />
                </label>

                {/* SERP Preview */}
                <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-1">
                  <div className="text-[11px] font-semibold uppercase text-[#71717A]">
                    Xem trước kết quả tìm kiếm Google (SERP Preview)
                  </div>
                  <div className="text-xs text-[#15803D]">
                    https://gpa-tools-ecommerce.vercel.app
                  </div>
                  <div className="text-base font-medium text-[#1D4ED8]">
                    {configDraft.titleTemplate.replace('%s', 'Trang chủ')}
                  </div>
                  <p className="text-xs text-[#52525B]">{configDraft.defaultDescription}</p>
                </div>

                <label className="block">
                  <span className="mb-1 block font-medium">Nội dung Robots.txt</span>
                  <textarea
                    rows={4}
                    value={configDraft.robotsTxt}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, robotsTxt: e.target.value })
                    }
                    className="w-full rounded-lg border border-[#D4D4D8] p-2.5 font-mono text-xs"
                  />
                </label>

                <label className="flex items-center gap-2 font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={configDraft.sitemapEnabled}
                    onChange={(e) =>
                      setConfigDraft({ ...configDraft, sitemapEnabled: e.target.checked })
                    }
                    className="h-4 w-4 accent-[#DC2626]"
                  />
                  <span>Tự động tạo Sitemap XML cho sản phẩm, danh mục và thương hiệu</span>
                </label>

                {can('seo', 'edit') && (
                  <button
                    type="submit"
                    className="rounded-lg bg-[#DC2626] px-4 py-2 font-medium text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    Lưu cấu hình SEO
                  </button>
                )}
              </form>

              {/* Redirect 301/302 & Audit chi tiết */}
              <div className="lg:col-span-5 space-y-5">
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-3 text-xs">
                  <h3 className="text-sm font-semibold text-[#0A0A0A]">
                    Chuyển hướng Redirect 301 / 302
                  </h3>
                  {can('seo', 'create') && (
                    <form onSubmit={handleAddRedirect} className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          placeholder="/duong-dan-cu"
                          value={redirectForm.fromPath}
                          onChange={(e) =>
                            setRedirectForm({ ...redirectForm, fromPath: e.target.value })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        />
                        <input
                          required
                          placeholder="/duong-dan-moi"
                          value={redirectForm.toPath}
                          onChange={(e) =>
                            setRedirectForm({ ...redirectForm, toPath: e.target.value })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        />
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={redirectForm.statusCode}
                          onChange={(e) =>
                            setRedirectForm({
                              ...redirectForm,
                              statusCode: Number(e.target.value) as 301 | 302,
                            })
                          }
                          className="h-9 rounded-lg border border-[#D4D4D8] px-2.5"
                        >
                          <option value={301}>301 (Vĩnh viễn)</option>
                          <option value={302}>302 (Tạm thời)</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0A0A0A] px-3 font-medium text-white cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Thêm Redirect
                        </button>
                      </div>
                    </form>
                  )}
                  <div className="divide-y divide-[#F4F4F5]">
                    {data.redirects.map((r) => (
                      <div key={r.id} className="flex items-center justify-between py-2">
                        <div>
                          <span className="mr-1.5 rounded bg-[#F4F4F5] px-1.5 py-0.5 font-semibold">
                            {r.statusCode}
                          </span>
                          <span>{r.fromPath}</span> → <strong>{r.toPath}</strong>
                        </div>
                        {can('seo', 'delete') && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRedirect(r.id)}
                            className="text-[#DC2626] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Kết quả kiểm tra lỗi SEO */}
                <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-2.5 text-xs">
                  <h3 className="text-sm font-semibold text-[#0A0A0A]">
                    Báo cáo kiểm tra kỹ thuật SEO
                  </h3>
                  {data.audit.duplicateTitles.length === 0 &&
                  data.audit.missingDescriptions.length === 0 &&
                  data.audit.missingImageAlt.length === 0 &&
                  data.audit.invalidSlugs.length === 0 ? (
                    <div className="flex items-center gap-2 text-[#15803D]">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Không phát hiện lỗi trùng tiêu đề, thiếu mô tả hoặc slug sai chuẩn.</span>
                    </div>
                  ) : (
                    <div className="space-y-2 text-[#B45309]">
                      {data.audit.duplicateTitles.map((d, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            Trùng tiêu đề “{d.title}” tại: {d.targets.join(', ')}
                          </span>
                        </div>
                      ))}
                      {data.audit.invalidSlugs.map((s) => (
                        <div key={s.id} className="flex items-start gap-1.5">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          <span>
                            Slug không chuẩn ở {s.name}: {s.slug}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
};
