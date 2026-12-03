/**
 * @file src/components/layout/Footer.tsx
 * @description Chân trang (Footer) GPA (Gia Phúc Ân) Tools thiết kế theo cấu trúc 4 cột chuẩn mẫu:
 * - Cột 1: Tổng đài hỗ trợ miễn phí, Phương thức thanh toán, Form Đăng ký nhận tin khuyến mãi (Voucher 10%)
 * - Cột 2: Thông tin về chính sách (14 mục chính sách đầy đủ & mở xem nhanh chi tiết)
 * - Cột 3: Dịch vụ và thông tin khác, Tải App GPA Tools (QR + Google Play + App Store), Hộp Tư vấn chọn máy chuyên sâu
 * - Cột 4: Kết nối mạng xã hội (YouTube, Facebook, Instagram, TikTok, Zalo) & Hệ thống Website thành viên
 * - Dải Bản đồ Showroom tương tác (OpenStreetMap TP.HCM & Hà Nội)
 * - Phần chân xám dưới cùng: 4 cột liên kết sản phẩm phổ biến, thông tin pháp lý công ty, Bộ Công Thương & DMCA.
 * [FE-25] Purpose: Displays support details, policies, quick links, and showroom information.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
*/

import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';

/**
 * [FE-25-S01] Purpose: Defines the props contract for footer.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
interface FooterProps {
  onSelectCategory: (categoryId: string) => void;
  onSearchKeyword?: (keyword: string) => void;
  onOpenWarranty: () => void;
  onOpenAdvisor: () => void;
}

/**
 * [FE-25-S02] Purpose: Defines the data contract for showroom location.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
interface ShowroomLocation {
  id: 'hcm' | 'hn';
  label: string;
  city: string;
  address: string;
  hours: string;
  lat: number;
  lng: number;
  bbox: string;
}

/**
 * [FE-25-S03] Purpose: Provides the showrooms configuration or data used by this module.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
const SHOWROOMS: ShowroomLocation[] = [
  {
    id: 'hcm',
    label: 'TP.HCM (Quận 10)',
    city: 'TP. Hồ Chí Minh',
    address: '268 Lý Thường Kiệt, Phường 14, Quận 10, TP. Hồ Chí Minh',
    hours: '07:30 – 21:00 (Thứ 2 – Chủ Nhật)',
    lat: 10.7726,
    lng: 106.6579,
    bbox: '106.6490%2C10.7660%2C106.6670%2C10.7795',
  },
  {
    id: 'hn',
    label: 'Hà Nội (Đống Đa)',
    city: 'Hà Nội',
    address: '118 Trường Chinh, Phương Mai, Quận Đống Đa, Hà Nội',
    hours: '08:00 – 20:30 (Thứ 2 – Chủ Nhật)',
    lat: 21.0014,
    lng: 105.8396,
    bbox: '105.8305%2C20.9950%2C105.8490%2C21.0080',
  },
];

/**
 * [FE-25-S04] Purpose: Provides the payment methods configuration or data used by this module.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
const PAYMENT_METHODS = [
  { label: 'Apple Pay', bg: 'bg-[#0A0A0A] text-white' },
  { label: 'VNPAY', bg: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  { label: 'MoMo', bg: 'bg-[#FDF2F8] text-[#BE185D] border-[#FBCFE8]' },
  { label: 'OnePay', bg: 'bg-[#EFF6FF] text-[#0284C7] border-[#BAE6FD]' },
  { label: 'Kredivo', bg: 'bg-[#FFF7ED] text-[#EA580C] border-[#FED7AA]' },
  { label: 'ZaloPay', bg: 'bg-[#ECFEFF] text-[#0369A1] border-[#A5F3FC]' },
  { label: 'Fundiin', bg: 'bg-[#F4F4F5] text-[#0A0A0A] border-[#D4D4D8]' },
  { label: 'COD 0đ', bg: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]' },
];

/**
 * [FE-25-S05] Purpose: Provides the policy details configuration or data used by this module.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
const POLICY_DETAILS: Record<string, string> = {
  'Mua hàng và thanh toán Online':
    'Hỗ trợ thanh toán COD (kiểm tra và cắm thử máy trước khi trả tiền), chuyển khoản VietQR, VNPAY, MoMo và thẻ ATM/Visa/Mastercard.',
  'Mua hàng trả góp':
    'Trả góp 0% lãi suất cho đơn hàng thiết bị, máy hàn và bộ combo từ 3.000.000₫ với thủ tục duyệt hồ sơ online trong 5 phút.',
  'Mua hàng trả góp bằng thẻ tín dụng':
    'Áp dụng cho hơn 25 ngân hàng trong nước và quốc tế, kỳ hạn linh hoạt 3 – 6 – 9 – 12 tháng.',
  'Chính sách giao hàng':
    'Giao nhanh 2 giờ nội thành TP.HCM & Hà Nội; giao toàn quốc 1–3 ngày. Miễn phí vận chuyển cho đơn từ 1.500.000₫.',
  'Chính sách đổi trả':
    'Đổi mới 1-1 tận nơi trong 15 ngày đầu nếu phát sinh lỗi kỹ thuật từ nhà sản xuất; không cần giữ hộp giấy phức tạp.',
  'Tra điểm thành viên GPA':
    'Tích lũy 1% – 3% giá trị mọi đơn hàng bằng số điện thoại để trừ trực tiếp khi mua phụ kiện, mũi khoan hoặc pin dự phòng.',
  'Xem ưu đãi thành viên GPA':
    'Thành viên GPA Member được giảm thêm đến 5% khi mua máy thứ 2, ưu tiên bảo trì máy miễn phí định kỳ 6 tháng/lần.',
  'Trung tâm bảo hành chính hãng':
    'Tiếp nhận bảo hành chính hãng Makita, Bosch, Milwaukee, DeWalt, Jasic, Dekton, Hukan, Total, DCK tại 63 tỉnh thành.',
  'Quy định về việc kiểm tra & thử máy':
    'Khách hàng được mở hộp kiểm tra tem chống giả, ngoại quan máy, phụ kiện đi kèm và chạy thử không tải trước khi thanh toán.',
  'Chính sách bảo hành pin & máy cầm tay':
    'Bảo hành thân máy 12–36 tháng tùy hãng, bảo hành pin & sạc chính hãng 6–12 tháng theo mã đơn hoặc số điện thoại.',
  'VAT Refund / Hóa đơn doanh nghiệp':
    'Xuất hóa đơn VAT điện tử 100% đúng mã số thuế cho công ty, nhà thầu cơ điện M&E và xưởng sản xuất ngay trong ngày.',
};

/**
 * [FE-25-S06] Purpose: Provides the quick keyword columns configuration or data used by this module.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
const QUICK_KEYWORD_COLUMNS: { label: string; keyword?: string; categoryId?: string }[][] = [
  [
    { label: 'Máy khoan pin', categoryId: 'may-khoan-pin' },
    { label: 'Máy khoan Makita', keyword: 'Makita' },
    { label: 'Máy khoan Milwaukee', keyword: 'Milwaukee' },
    { label: 'Máy khoan DeWalt', keyword: 'DeWalt' },
    { label: 'Máy khoan Dekton', keyword: 'Dekton' },
    { label: 'Máy khoan Hukan', keyword: 'Hukan' },
    { label: 'Máy khoan điện Bosch', keyword: 'Bosch' },
    { label: 'Máy đục bê tông', categoryId: 'may-duc-be-tong' },
  ],
  [
    { label: 'Máy hàn', categoryId: 'may-han-phu-kien' },
    { label: 'Máy hàn Que Jasic', keyword: 'Jasic' },
    { label: 'Máy hàn MIG không khí', keyword: 'MIG' },
    { label: 'Máy hàn TIG Inox', keyword: 'TIG' },
    { label: 'Máy cắt Plasma', keyword: 'Plasma' },
    { label: 'Máy hàn Laser', keyword: 'Laser' },
    { label: 'Phụ kiện máy hàn', categoryId: 'phu-kien-may-han' },
    { label: 'Mặt nạ hàn tự tối', keyword: 'Mặt nạ hàn' },
  ],
  [
    { label: 'Máy siết bulong', categoryId: 'may-siet-bulong' },
    { label: 'Máy mài góc 100mm', categoryId: 'may-mai' },
    { label: 'Máy cắt sắt bàn', categoryId: 'may-cat-sat' },
    { label: 'Máy cân bằng Laser 12 tia', categoryId: 'may-laser' },
    { label: 'Thước đo laser 50m', categoryId: 'thiet-bi-kiem-tra-do-luong' },
    { label: 'Máy rửa xe cao áp', categoryId: 'may-rua-ap-luc' },
    { label: 'Máy nén khí không dầu', categoryId: 'dung-cu-khi-nen' },
    { label: 'Máy phát điện Inverter', categoryId: 'may-phat-dien' },
  ],
  [
    { label: 'Máy hút bụi công nghiệp', categoryId: 'may-hut-bui' },
    { label: 'Bộ tuýp đồ nghề Cr-V', categoryId: 'do-nghe' },
    { label: 'Kìm cách điện 1000V', keyword: 'Stanley' },
    { label: 'Thang nhôm rút chữ A', categoryId: 'thang-nhom' },
    { label: 'Dụng cụ làm vườn', categoryId: 'dung-cu-lam-vuon' },
    { label: 'Pin & Sạc nhanh M21', categoryId: 'pin-va-sac' },
    { label: 'Bảo hộ lao động', categoryId: 'bao-ho-lao-dong' },
    { label: 'Combo Giá tốt', categoryId: 'combo-gia-tot' },
  ],
];

/**
 * [FE-25-S07] Purpose: Renders the footer interface and connects its props to storefront behavior.
 * Related: App.tsx callbacks, STORE_CATEGORIES, and support dialogs.
 * File: src/components/layout/Footer.tsx.
 */
export const Footer: React.FC<FooterProps> = ({
  onSelectCategory,
  onSearchKeyword,
  onOpenWarranty,
  onOpenAdvisor,
}) => {
  const [selectedBranch, setSelectedBranch] = useState<'hcm' | 'hn'>('hcm');
  const [promoEmail, setPromoEmail] = useState('');
  const [promoPhone, setPromoPhone] = useState('');
  const [promoFeedback, setPromoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [activePolicyModal, setActivePolicyModal] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const activeShowroom = SHOWROOMS.find((s) => s.id === selectedBranch) ?? SHOWROOMS[0];
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${activeShowroom.bbox}&layer=mapnik&marker=${activeShowroom.lat}%2C${activeShowroom.lng}`;
  const externalMapUrl = `https://www.openstreetmap.org/?mlat=${activeShowroom.lat}&mlon=${activeShowroom.lng}#map=17/${activeShowroom.lat}/${activeShowroom.lng}`;

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const emailTrim = promoEmail.trim();
    const phoneTrim = promoPhone.trim();

    if (!emailTrim.includes('@') || emailTrim.length < 5) {
      setPromoFeedback({
        type: 'error',
        message: 'Vui lòng nhập địa chỉ email hợp lệ để nhận voucher 10%.',
      });
      return;
    }
    if (!/^[0-9+\s]{9,14}$/.test(phoneTrim)) {
      setPromoFeedback({
        type: 'error',
        message: 'Vui lòng nhập số điện thoại hợp lệ (9–11 chữ số).',
      });
      return;
    }

    setPromoFeedback({
      type: 'error',
      message: 'Đăng ký chưa được gửi vì hệ thống chưa kết nối. Vui lòng gọi Hotline 1800-6868 để đăng ký.',
    });
  };

  const openPolicyInfo = (title: string) => {
    const body =
      POLICY_DETAILS[title] ??
      'GPA Tools cam kết bảo hành điện tử chính hãng toàn quốc, xuất hóa đơn VAT minh bạch và hỗ trợ kiểm tra máy trước khi thanh toán. Gọi 1800-6868 (miễn phí) để được hỗ trợ ngay.';
    setActivePolicyModal({ title, body });
  };

  return (
    <footer className="border-t border-[#E4E4E7] bg-white text-[#27272A]">
      {/* Phần trên: Bố cục 4 cột chuẩn theo mẫu ảnh đính kèm */}
      <div className="mx-auto max-w-[1360px] px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* CỘT 1: Tổng đài hỗ trợ miễn phí + Phương thức thanh toán + Đăng ký nhận tin */}
          <div className="space-y-5">
            <div>
              <h2 className="text-[15px] font-bold text-[#0A0A0A]">Tổng đài hỗ trợ miễn phí</h2>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#3F3F46]">
                <li>
                  Mua hàng - bảo hành:{' '}
                  <strong className="font-mono font-bold text-[#0A0A0A]">1800.6868</strong> - phím
                  1 (7h30 - 22h00)
                </li>
                <li>
                  Hỗ trợ kỹ thuật:{' '}
                  <strong className="font-mono font-bold text-[#0A0A0A]">1800.6868</strong> - phím
                  2 (7h30 - 22h00)
                </li>
                <li>
                  Khiếu nại:{' '}
                  <strong className="font-mono font-bold text-[#0A0A0A]">1800.6886</strong> (8h00 -
                  21h30)
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[15px] font-bold text-[#0A0A0A]">Phương thức thanh toán</h3>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {PAYMENT_METHODS.map((pm) => (
                  <span
                    key={pm.label}
                    className={`inline-flex h-7 items-center rounded border px-2 text-[11px] font-bold ${pm.bg}`}
                  >
                    {pm.label}
                  </span>
                ))}
              </div>
            </div>

            {/* Khung Đăng ký nhận tin khuyến mãi giống mẫu ảnh */}
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-wide text-[#0A0A0A]">
                ĐĂNG KÝ NHẬN TIN KHUYẾN MÃI
              </h3>
              <div className="mt-2 rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] p-2.5 text-xs">
                <p className="font-bold text-[#DC2626]">Nhận ngay voucher 10%</p>
                <p className="mt-0.5 text-[11px] text-[#52525B]">
                  Voucher sẽ được gửi sau 24h, chỉ áp dụng cho khách hàng mới
                </p>
              </div>

              <form onSubmit={handleNewsletterSubmit} className="mt-2.5 space-y-2.5">
                <div>
                  <label htmlFor="footer-promo-email" className="block text-xs font-medium text-[#3F3F46]">
                    Email
                  </label>
                  <input
                    id="footer-promo-email"
                    type="email"
                    value={promoEmail}
                    onChange={(e) => setPromoEmail(e.target.value)}
                    placeholder="Nhập email của bạn"
                    className="mt-1 h-9 w-full rounded-lg border border-[#D4D4D8] bg-white px-3 text-xs text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="footer-promo-phone" className="block text-xs font-medium text-[#3F3F46]">
                    Số điện thoại
                  </label>
                  <input
                    id="footer-promo-phone"
                    type="tel"
                    value={promoPhone}
                    onChange={(e) => setPromoPhone(e.target.value)}
                    placeholder="Nhập số điện thoại của bạn"
                    className="mt-1 h-9 w-full rounded-lg border border-[#D4D4D8] bg-white px-3 text-xs text-[#0A0A0A] placeholder:text-[#A1A1AA] focus:border-[#DC2626] focus:outline-none"
                  />
                </div>

                <p className="text-[11px] leading-snug text-[#52525B]">
                  Bằng việc đăng ký nhận tin, bạn đã đọc và đồng ý với{' '}
                  <button
                    type="button"
                    onClick={() => openPolicyInfo('Chính sách bảo mật thông tin cá nhân')}
                    className="font-semibold text-[#DC2626] hover:underline cursor-pointer"
                  >
                    Chính sách bảo mật của GPA Tools.
                  </button>
                </p>

                {promoFeedback && (
                  <div
                    role="status"
                    className={`rounded-lg border px-2.5 py-2 text-[11px] font-medium ${
                      promoFeedback.type === 'success'
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                    }`}
                  >
                    {promoFeedback.message}
                  </div>
                )}

                <button
                  type="submit"
                  className="h-10 w-full rounded-lg bg-[#D70018] text-xs font-bold uppercase tracking-wide text-white hover:bg-[#B91C1C] transition-colors cursor-pointer"
                >
                  ĐĂNG KÝ NGAY
                </button>
              </form>
            </div>
          </div>

          {/* CỘT 2: Thông tin về chính sách */}
          <div>
            <h2 className="text-[15px] font-bold text-[#0A0A0A]">Thông tin về chính sách</h2>
            <ul className="mt-2.5 space-y-2 text-[13px] text-[#3F3F46]">
              {[
                { label: 'Mua hàng và thanh toán Online' },
                { label: 'Mua hàng trả góp' },
                { label: 'Mua hàng trả góp bằng thẻ tín dụng' },
                { label: 'Chính sách giao hàng' },
                { label: 'Chính sách đổi trả' },
                { label: 'Tra điểm thành viên GPA' },
                { label: 'Xem ưu đãi thành viên GPA' },
                { label: 'Tra thông tin bảo hành', action: onOpenWarranty },
                { label: 'Tra cứu hoá đơn điện tử', action: onOpenWarranty },
                { label: 'Thông tin hoá đơn mua hàng', action: onOpenWarranty },
                { label: 'Trung tâm bảo hành chính hãng' },
                { label: 'Quy định về việc kiểm tra & thử máy' },
                { label: 'Chính sách bảo hành pin & máy cầm tay' },
                { label: 'VAT Refund / Hóa đơn doanh nghiệp' },
              ].map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    onClick={() => (item.action ? item.action() : openPolicyInfo(item.label))}
                    className="text-left hover:text-[#DC2626] hover:underline transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* CỘT 3: Dịch vụ và thông tin khác + Tải App GPA Tools + Box Tư vấn máy chuyên sâu */}
          <div className="space-y-5">
            <div>
              <h2 className="text-[15px] font-bold text-[#0A0A0A]">Dịch vụ và thông tin khác</h2>
              <ul className="mt-2.5 space-y-2 text-[13px] text-[#3F3F46]">
                {[
                  'Khách hàng doanh nghiệp (B2B)',
                  'Ưu đãi thanh toán',
                  'Quy chế hoạt động',
                  'Chính sách bảo mật thông tin cá nhân',
                  'Chính sách bảo mật dữ liệu đánh giá trên Zalo mini app',
                  'Chính sách Bảo hành',
                  'Liên hệ hợp tác kinh doanh',
                  'Tuyển dụng',
                  'Dịch vụ bảo hành mở rộng',
                  'Chương trình đối tác thợ & nhà thầu',
                ].map((label) => (
                  <li key={label}>
                    <button
                      type="button"
                      onClick={() => openPolicyInfo(label)}
                      className="text-left hover:text-[#DC2626] hover:underline transition-colors cursor-pointer"
                    >
                      {label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Mua sắm dễ dàng – Ưu đãi ngập tràn cùng App GPA Tools */}
            <div>
              <h3 className="text-[14px] font-bold text-[#0A0A0A] leading-snug">
                Mua sắm dễ dàng – Ưu đãi ngập tràn cùng app GPA Tools
              </h3>
              <div className="mt-2.5 flex items-center gap-3">
                {/* Mã QR SVG sắc nét */}
                <div className="flex h-[78px] w-[78px] shrink-0 items-center justify-center rounded-lg border border-[#E4E4E7] bg-white p-1.5">
                  <svg
                    viewBox="0 0 64 64"
                    className="h-full w-full"
                    aria-label="Mã QR tải ứng dụng GPA Tools"
                  >
                    <rect width="64" height="64" fill="#FFFFFF" />
                    <path
                      d="M4 4h18v18H4V4zm4 4v10h10V8H8zm3 3h4v4h-4v-4zm31-7h18v18H42V4zm4 4v10h10V8H46zm3 3h4v4h-4v-4zM4 42h18v18H4V42zm4 4v10h10V46H8zm3 3h4v4h-4v-4z"
                      fill="#0A0A0A"
                    />
                    <rect x="26" y="6" width="4" height="4" fill="#0A0A0A" />
                    <rect x="34" y="6" width="4" height="8" fill="#0A0A0A" />
                    <rect x="26" y="14" width="6" height="4" fill="#0A0A0A" />
                    <rect x="6" y="26" width="6" height="4" fill="#0A0A0A" />
                    <rect x="16" y="26" width="4" height="10" fill="#0A0A0A" />
                    <rect x="44" y="26" width="8" height="4" fill="#0A0A0A" />
                    <rect x="56" y="26" width="4" height="10" fill="#0A0A0A" />
                    <rect x="26" y="42" width="6" height="6" fill="#0A0A0A" />
                    <rect x="36" y="44" width="6" height="4" fill="#0A0A0A" />
                    <rect x="46" y="42" width="14" height="4" fill="#0A0A0A" />
                    <rect x="26" y="54" width="10" height="6" fill="#0A0A0A" />
                    <rect x="42" y="52" width="6" height="8" fill="#0A0A0A" />
                    <rect x="52" y="50" width="8" height="10" fill="#0A0A0A" />
                    <rect x="24" y="24" width="16" height="16" rx="3" fill="#DC2626" />
                    <text
                      x="32"
                      y="35"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="900"
                    >
                      G
                    </text>
                  </svg>
                </div>

                {/* Nút Google Play & App Store */}
                <div className="flex flex-1 flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openPolicyInfo('Ứng dụng GPA Tools cho Android (Google Play)')
                    }
                    className="flex h-9 w-full items-center gap-2 rounded-lg bg-[#0A0A0A] px-2.5 text-left text-white hover:bg-[#27272A] transition-colors cursor-pointer"
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
                    <div className="leading-none">
                      <div className="text-[9px] uppercase text-[#D4D4D8]">Tải nội dung trên</div>
                      <div className="text-xs font-bold">Google Play</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openPolicyInfo('Ứng dụng GPA Tools cho iOS (App Store)')
                    }
                    className="flex h-9 w-full items-center gap-2 rounded-lg bg-[#0A0A0A] px-2.5 text-left text-white hover:bg-[#27272A] transition-colors cursor-pointer"
                  >
                    <Smartphone className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
                    <div className="leading-none">
                      <div className="text-[9px] text-[#D4D4D8]">Tải về trên</div>
                      <div className="text-xs font-bold">App Store</div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Hộp hành động nổi bật giống "Định giá máy chuyên sâu" trong ảnh mẫu */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#93C5FD] bg-[#EFF6FF]/65 p-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#2563EB] shadow-xs">
                  <Compass className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#0A0A0A]">
                    Tư vấn chọn máy chuyên sâu
                  </div>
                  <div className="text-[11px] text-[#52525B]">Miễn phí · Chỉ 2 phút</div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenAdvisor}
                className="shrink-0 rounded-lg bg-[#2563EB] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
              >
                Tư vấn ngay
              </button>
            </div>
          </div>

          {/* CỘT 4: Kết nối mạng xã hội + Website thành viên */}
          <div className="space-y-5">
            <div>
              <h2 className="text-[15px] font-bold text-[#0A0A0A]">Kết nối với GPA Tools</h2>
              <div className="mt-2.5 flex items-center gap-2">
                {[
                  { name: 'YouTube', label: 'YT', bg: 'bg-[#FF0000] text-white' },
                  { name: 'Facebook', label: 'f', bg: 'bg-[#1877F2] text-white' },
                  {
                    name: 'Instagram',
                    label: 'IG',
                    bg: 'bg-gradient-to-tr from-[#F59E0B] via-[#EC4899] to-[#8B5CF6] text-white',
                  },
                  { name: 'TikTok', label: 'TT', bg: 'bg-[#0A0A0A] text-white' },
                  { name: 'Zalo', label: 'Zalo', bg: 'bg-[#0068FF] text-white' },
                ].map((social) => (
                  <button
                    key={social.name}
                    type="button"
                    aria-label={`Kết nối GPA Tools trên ${social.name}`}
                    onClick={() =>
                      openPolicyInfo(`Kênh chính thức GPA Tools trên ${social.name}`)
                    }
                    className={`inline-flex h-8 min-w-[36px] items-center justify-center rounded-md px-2 text-xs font-extrabold shadow-xs hover:opacity-90 transition-opacity cursor-pointer ${social.bg}`}
                  >
                    {social.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-[15px] font-bold text-[#0A0A0A]">Website thành viên</h3>
              <ul className="mt-2.5 space-y-3 text-xs text-[#3F3F46]">
                <li>
                  <p className="mb-1">Hệ thống bảo hành và sửa chữa máy móc</p>
                  <button
                    type="button"
                    onClick={onOpenWarranty}
                    className="inline-flex h-7 items-center rounded bg-[#DC2626] px-2.5 text-xs font-extrabold tracking-tight text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    gpacare.vn
                  </button>
                </li>
                <li>
                  <p className="mb-1">Trung tâm bảo hành uỷ quyền chính hãng</p>
                  <button
                    type="button"
                    onClick={onOpenWarranty}
                    className="inline-flex h-7 items-center gap-1 rounded bg-[#1E1B4B] px-2.5 text-xs font-extrabold text-white hover:bg-[#312E81] cursor-pointer"
                  >
                    <span>careGPA</span>
                    <span className="rounded bg-[#DC2626] px-1 text-[10px]">PRO</span>
                  </button>
                </li>
                <li>
                  <p className="mb-1">Kênh thông tin giải trí & review nghề thợ</p>
                  <button
                    type="button"
                    onClick={() =>
                      openPolicyInfo('GPA Channel — Kênh video review máy thực tế cho thợ')
                    }
                    className="inline-flex h-7 items-center rounded bg-[#E11D48] px-2.5 text-xs font-extrabold text-white hover:bg-[#BE123C] cursor-pointer"
                  >
                    GPA Channel
                  </button>
                </li>
                <li>
                  <p className="mb-1">Trang tin tức công cụ & kỹ thuật mới nhất</p>
                  <button
                    type="button"
                    onClick={() =>
                      openPolicyInfo('GPAForum.vn — Kiến thức chọn máy & mẹo thi công an toàn')
                    }
                    className="inline-flex h-7 items-center rounded bg-[#D70018] px-2.5 text-xs font-extrabold text-white hover:bg-[#B91C1C] cursor-pointer"
                  >
                    GPAforum.vn
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Dải Bản đồ chỉ đường Showroom tương tác (TP.HCM & Hà Nội) */}
        <div
          id="showrooms"
          className="mt-8 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5"
        >
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2 lg:max-w-md">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#DC2626]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#0A0A0A]">
                  Cửa hàng gần bạn
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#52525B]">
                Quý khách có thể đến trực tiếp cửa hàng để cầm thử máy, kiểm tra lực siết, test mối
                hàn và nhận hỗ trợ kỹ thuật tận tình.
              </p>

              <div
                role="tablist"
                aria-label="Chọn chi nhánh trên bản đồ"
                className="inline-flex rounded-lg border border-[#E4E4E7] bg-white p-1"
              >
                {SHOWROOMS.map((room) => {
                  const active = room.id === selectedBranch;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedBranch(room.id)}
                      className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#DC2626] text-white'
                          : 'text-[#52525B] hover:text-[#0A0A0A]'
                      }`}
                    >
                      {room.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3 text-xs space-y-1.5">
                <div className="font-bold text-[#0A0A0A]">{activeShowroom.address}</div>
                <div className="flex items-center gap-1.5 text-[#52525B]">
                  <Clock className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                  <span>{activeShowroom.hours}</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="inline-flex items-center gap-1 font-mono font-bold text-[#0A0A0A]">
                    <PhoneCall className="h-3.5 w-3.5 text-[#DC2626]" aria-hidden="true" />
                    <span>1800-6868</span>
                  </span>
                  <a
                    href={externalMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#0A0A0A] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#DC2626] transition-colors"
                  >
                    <span>Mở bản đồ lớn</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-hidden rounded-xl border border-[#E4E4E7] bg-white">
              <iframe
                key={activeShowroom.id}
                title={`Bản đồ Showroom GPA Tools ${activeShowroom.city}`}
                src={osmEmbedUrl}
                loading="lazy"
                className="h-48 sm:h-56 w-full border-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Phần dưới (nền xám nhạt #F4F4F5): 4 cột từ khóa sản phẩm phổ biến + Thông tin pháp lý + Chứng nhận */}
      <div className="border-t border-[#E4E4E7] bg-[#F4F4F5] py-7 text-[#52525B]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Lưới 4 cột liên kết nhanh thiết bị */}
          <div className="grid grid-cols-1 gap-4 text-[11px] leading-relaxed sm:grid-cols-2 lg:grid-cols-4">
            {QUICK_KEYWORD_COLUMNS.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                {col.map((item, idx) => (
                  <React.Fragment key={item.label}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.categoryId) {
                          onSelectCategory(item.categoryId);
                        } else if (item.keyword && onSearchKeyword) {
                          onSearchKeyword(item.keyword);
                        }
                      }}
                      className="text-left text-[#3F3F46] hover:text-[#DC2626] hover:underline cursor-pointer"
                    >
                      {item.label}
                    </button>
                    {idx < col.length - 1 && (
                      <span aria-hidden="true" className="text-[#A1A1AA]">
                        |
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>

          {/* Thông tin pháp lý doanh nghiệp & chứng nhận giống ảnh mẫu */}
          <div className="border-t border-[#E4E4E7] pt-5 text-center space-y-3">
            <p className="mx-auto max-w-4xl text-[11px] leading-relaxed text-[#52525B]">
              Công ty TNHH Thiết Bị Công Nghiệp Gia Phúc Ân (GPA Tools) — GPĐKKD: 0316172372 cấp tại
              Sở KH &amp; ĐT TP. HCM. Địa chỉ văn phòng: 268 Lý Thường Kiệt, Phường 14, Quận 10,
              Thành phố Hồ Chí Minh, Việt Nam. Điện thoại: 1800.6868.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2563EB]/30 bg-white px-3 py-1 text-[11px] font-bold text-[#1D4ED8] shadow-2xs">
                <CheckCircle2 className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                <span>ĐÃ THÔNG BÁO BỘ CÔNG THƯƠNG</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded border border-[#15803D]/30 bg-white px-2.5 py-1 text-[11px] font-bold text-[#15803D] shadow-2xs">
                <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>DMCA.com PROTECTED</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Hộp thoại xem nhanh chính sách / thông tin */}
      {activePolicyModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="footer-policy-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setActivePolicyModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <h3 id="footer-policy-title" className="text-base font-bold text-[#0A0A0A]">
                {activePolicyModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePolicyModal(null)}
                aria-label="Đóng thông báo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F4F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#3F3F46]">{activePolicyModal.body}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActivePolicyModal(null)}
                className="min-h-[38px] rounded-lg bg-[#0A0A0A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#DC2626] cursor-pointer"
              >
                Đã hiểu
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
