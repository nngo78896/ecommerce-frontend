/**
 * @file src/components/catalog/FaqSection.tsx
 * @description Khu vực Câu hỏi thường gặp (FAQ) đặt ngay dưới mục Review thực tế sản phẩm & Tin tức nổi bật.
 * Hỗ trợ lọc theo nhóm chủ đề, đóng/mở accordion mượt mà và liên kết nhanh tới công cụ tư vấn / tra cứu bảo hành.
 * [FE-13] Purpose: Displays grouped frequently asked questions and expandable answers.
 * Related: Storefront content areas in App.tsx.
*/

import React, { useState } from 'react';
import { ChevronDown, Compass, HelpCircle, PhoneCall, ShieldCheck } from 'lucide-react';

/**
 * [FE-13-S01] Purpose: Defines the TypeScript contract for faq category id.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
type FaqCategoryId = 'all' | 'warranty' | 'shipping' | 'technical' | 'payment';

/**
 * [FE-13-S02] Purpose: Defines the data contract for faq item.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
interface FaqItem {
  id: string;
  category: Exclude<FaqCategoryId, 'all'>;
  categoryLabel: string;
  question: string;
  answer: string;
}

/**
 * [FE-13-S03] Purpose: Provides the faq tabs configuration or data used by this module.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
const FAQ_TABS: { id: FaqCategoryId; label: string }[] = [
  { id: 'all', label: 'Tất cả câu hỏi' },
  { id: 'warranty', label: 'Bảo hành & Chính hãng' },
  { id: 'technical', label: 'Kỹ thuật & Pin sạc' },
  { id: 'shipping', label: 'Giao hàng & Kiểm tra' },
  { id: 'payment', label: 'Thanh toán & Hóa đơn' },
];

/**
 * [FE-13-S04] Purpose: Provides the faq items configuration or data used by this module.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-authentic',
    category: 'warranty',
    categoryLabel: 'Chính hãng',
    question: 'Làm sao kiểm tra máy móc tại GPA Tools có phải hàng chính hãng 100% không?',
    answer:
      'Mỗi sản phẩm từ các thương hiệu Makita, Milwaukee, DeWalt, Bosch, Dekton, Hukan, Jasic, Total đều có nguyên tem chống giả của hãng, mã QR/Serial kích hoạt bảo hành điện tử trực tiếp trên hệ thống nhà sản xuất. GPA Tools cam kết đền bù 200% giá trị đơn hàng nếu phát hiện hàng giả hoặc hàng dựng kém chất lượng.',
  },
  {
    id: 'faq-warranty-15d',
    category: 'warranty',
    categoryLabel: 'Bảo hành & Đổi trả',
    question: 'Chính sách đổi mới trong 15 ngày và bảo hành điện tử theo số điện thoại hoạt động ra sao?',
    answer:
      'Nếu máy phát sinh lỗi kỹ thuật từ nhà sản xuất trong 15 ngày đầu, GPA Tools hỗ trợ đổi mới 1-1 tận nơi mà không yêu cầu giữ lại vỏ hộp giấy. Sau thời gian đổi mới, toàn bộ thông tin bảo hành (từ 6 đến 36 tháng tùy hãng) được lưu tự động theo số điện thoại đặt hàng để bạn tra cứu bất cứ lúc nào.',
  },
  {
    id: 'faq-battery-compat',
    category: 'technical',
    categoryLabel: 'Pin & Sạc',
    question: 'Pin 21V chân phổ thông M21 (Dekton, Hukan) có dùng chung được với thân máy Makita 18V không?',
    answer:
      'Các dòng máy dùng chân pin phổ thông M21 (như Dekton, Hukan và một số mẫu thân máy chuẩn chân Makita 18V LXT) có thể lắp chung pin với nhau. Tuy nhiên, với các máy tải nặng như máy mài góc, máy cắt hoặc máy siết bulong lực lớn trên 500Nm, bạn nên ưu tiên pin dòng xả cao (10 cell hoặc 15 cell dòng xả 15C–20C) để máy chạy đủ công suất và không bị ngắt mạch bảo vệ.',
  },
  {
    id: 'faq-drill-vs-hammer',
    category: 'technical',
    categoryLabel: 'Chọn máy đúng việc',
    question: 'Nên chọn máy khoan động lực 2-3 chức năng đầu kẹp 13mm hay máy khoan bê tông chuyên dụng SDS-Plus?',
    answer:
      'Nếu bạn chủ yếu bắt vít, khoan gỗ, khoan sắt và thỉnh thoảng khoan tường gạch treo kệ bằng mũi 6–8mm, máy khoan pin 18V/21V đầu kẹp 13mm là lựa chọn gọn nhẹ và đa năng nhất. Nếu bạn thường xuyên khoan bê tông mác cao, đục rãnh điện nước hoặc đi tắc kê nở sắt từ phi 10mm trở lên, hãy chọn máy khoan búa 3 chức năng đầu gài SDS-Plus.',
  },
  {
    id: 'faq-welding-type',
    category: 'technical',
    categoryLabel: 'Máy hàn',
    question: 'Thợ mới hoặc dùng gia đình nên mua máy hàn que (MMA) hay máy hàn MIG không dùng khí?',
    answer:
      'Máy hàn MIG mini không dùng khí rất dễ thao tác cho người mới vì chỉ cần bóp cò là ra hồ quang ổn định, mối hàn ít xỉ và không bị thủng khi hàn sắt hộp mỏng 0.8–1.4mm. Trong khi đó, máy hàn que (MMA) gọn nhẹ, chi phí que hàn rẻ và phù hợp hơn khi phải leo trèo ngoài công trình gió lớn hoặc hàn kết cấu thép dày.',
  },
  {
    id: 'faq-shipping-inspect',
    category: 'shipping',
    categoryLabel: 'Giao nhận',
    question: 'Tôi có được mở hộp kiểm tra và chạy thử máy trước khi thanh toán COD không?',
    answer:
      'Có. GPA Tools áp dụng đồng kiểm 100% đơn hàng trên toàn quốc: bạn được mở kiện hàng kiểm tra đúng model, đầy đủ phụ kiện, tem chính hãng và lắp pin hoặc cắm điện chạy thử không tải trước khi thanh toán cho nhân viên giao hàng. Đơn nội thành TP.HCM và Hà Nội giao hỏa tốc trong 2 giờ.',
  },
  {
    id: 'faq-vat-b2b',
    category: 'payment',
    categoryLabel: 'Hóa đơn & Doanh nghiệp',
    question: 'GPA Tools có xuất hóa đơn VAT điện tử và báo giá chiết khấu cho đội thợ / doanh nghiệp không?',
    answer:
      'GPA Tools xuất hóa đơn VAT điện tử ngay trong ngày cho mọi đơn hàng cá nhân lẫn doanh nghiệp. Với nhà thầu xây dựng, xưởng cơ khí hoặc đội thi công đặt từ 5 thiết bị trở lên, bộ phận B2B sẽ gửi báo giá riêng kèm chính sách chiết khấu và hỗ trợ kỹ thuật định kỳ.',
  },
  {
    id: 'faq-installment',
    category: 'payment',
    categoryLabel: 'Trả góp 0%',
    question: 'Mua máy móc công trình giá trị cao có hỗ trợ trả góp 0% lãi suất không?',
    answer:
      'Các đơn hàng từ 2.000.000₫ trở lên đều hỗ trợ trả góp 0% lãi suất qua thẻ tín dụng (kỳ hạn 3–12 tháng) hoặc thanh toán chia kỳ qua Kredivo / Fundiin duyệt hồ sơ trực tuyến trong 3 phút, không cần chứng minh thu nhập.',
  },
];

/**
 * [FE-13-S05] Purpose: Defines the props contract for faq section.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
interface FaqSectionProps {
  onOpenAdvisor: () => void;
  onOpenWarranty: () => void;
}

/**
 * [FE-13-S06] Purpose: Renders the faq section interface and connects its props to storefront behavior.
 * Related: Storefront content areas in App.tsx.
 * File: src/components/catalog/FaqSection.tsx.
 */
export const FaqSection: React.FC<FaqSectionProps> = ({
  onOpenAdvisor,
  onOpenWarranty,
}) => {
  const [activeCategory, setActiveCategory] = useState<FaqCategoryId>('all');
  const [openFaqId, setOpenFaqId] = useState<string>(FAQ_ITEMS[0].id);

  const visibleItems =
    activeCategory === 'all'
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((item) => item.category === activeCategory);

  const handleToggleItem = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? '' : id));
  };

  return (
    <section
      id="cau-hoi-thuong-gap"
      aria-label="Câu hỏi thường gặp"
      className="mx-auto max-w-[1360px] px-4 pt-2 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-4 sm:p-6">
        {/* Header mục Câu hỏi thường gặp */}
        <div className="flex flex-col gap-4 border-b border-[#F4F4F5] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DC2626] text-white">
              <HelpCircle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[#0A0A0A] sm:text-xl">
                Câu hỏi thường gặp
              </h2>
              <p className="text-xs sm:text-[13px] text-[#52525B]">
                Giải đáp nhanh về hàng chính hãng, chân pin dùng chung, bảo hành 15 ngày và giao nhận đồng kiểm
              </p>
            </div>
          </div>

          {/* Bộ lọc nhanh theo nhóm câu hỏi */}
          <div
            role="tablist"
            aria-label="Nhóm câu hỏi thường gặp"
            className="flex flex-wrap items-center gap-1.5"
          >
            {FAQ_TABS.map((tab) => {
              const isActive = activeCategory === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setActiveCategory(tab.id);
                    const nextList =
                      tab.id === 'all'
                        ? FAQ_ITEMS
                        : FAQ_ITEMS.filter((i) => i.category === tab.id);
                    if (nextList.length > 0 && !nextList.some((i) => i.id === openFaqId)) {
                      setOpenFaqId(nextList[0].id);
                    }
                  }}
                  className={`min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#0A0A0A] text-white'
                      : 'border border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#D4D4D8] hover:bg-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Danh sách Accordion câu hỏi */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2 lg:items-start">
          {visibleItems.map((item) => {
            const isOpen = openFaqId === item.id;
            const panelId = `${item.id}-panel`;
            const buttonId = `${item.id}-btn`;

            return (
              <div
                key={item.id}
                className={`rounded-xl border transition-colors ${
                  isOpen
                    ? 'border-[#DC2626]/40 bg-[#FEF2F2]/35'
                    : 'border-[#E4E4E7] bg-[#FAFAFA] hover:border-[#D4D4D8] hover:bg-white'
                }`}
              >
                <h3 className="m-0">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => handleToggleItem(item.id)}
                    className="flex w-full items-start justify-between gap-3 p-4 text-left cursor-pointer"
                  >
                    <div className="space-y-1">
                      <span className="inline-block rounded bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#DC2626] border border-[#FECACA]">
                        {item.categoryLabel}
                      </span>
                      <div className="text-sm font-bold leading-snug text-[#0A0A0A]">
                        {item.question}
                      </div>
                    </div>
                    <span
                      className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-transform ${
                        isOpen
                          ? 'rotate-180 border-[#DC2626] bg-[#DC2626] text-white'
                          : 'border-[#E4E4E7] bg-white text-[#52525B]'
                      }`}
                    >
                      <ChevronDown className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </h3>

                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="border-t border-[#E4E4E7]/80 px-4 pt-3 pb-4 text-[13px] leading-relaxed text-[#3F3F46]"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Thanh hành động nhanh dưới FAQ */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs sm:text-[13px] text-[#3F3F46]">
            <PhoneCall className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <span>
              Vẫn còn thắc mắc về thông số kỹ thuật hoặc phụ kiện đi kèm? Tổng đài{' '}
              <a href="tel:18006868" className="font-bold text-[#0A0A0A] hover:text-[#DC2626]">
                1800.6868
              </a>{' '}
              hỗ trợ miễn phí từ 7h30 – 22h00.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAdvisor}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0A0A0A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#27272A] transition-colors cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[#EF4444]" aria-hidden="true" />
              <span>Tư vấn chọn máy</span>
            </button>
            <button
              type="button"
              onClick={onOpenWarranty}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0A0A0A] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
              <span>Tra cứu bảo hành</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
