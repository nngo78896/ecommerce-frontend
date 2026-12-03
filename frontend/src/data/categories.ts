/**
 * @file src/data/categories.ts
 * @description Cây 12 danh mục sản phẩm chuẩn theo bản vẽ cấu trúc giao diện của GPA (Gia Phúc Ân) Tools:
 * 1. Mua sắm theo thương hiệu
 * 2. Máy hàn & Phụ kiện
 * 3. Dụng cụ dùng pin
 * 4. Dụng cụ dùng điện
 * 5. Dụng cụ cầm tay
 * 6. Dụng cụ khí nén
 * 7. Máy rửa áp lực
 * 8. Máy phát điện
 * 9. Máy cân bằng laser
 * 10. Thiết bị kiểm tra - đo lường
 * 11. Thang
 * 12. Bảo hộ lao động
 * [FE-29] Purpose: Defines the storefront category tree and featured brand list.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
*/

import { CategoryNode } from '../types/store';

/**
 * [FE-29-S01] Purpose: Provides the featured 8 brands configuration or data used by this module.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
 * File: src/data/categories.ts.
 */
export const FEATURED_8_BRANDS = [
  'Makita',
  'Total',
  'DCK',
  'Dekton',
  'Hukan',
  'Bosch',
  'Milwaukee',
  'DeWalt',
];

/**
 * [FE-29-S02] Purpose: Provides the store categories configuration or data used by this module.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
 * File: src/data/categories.ts.
 */
export const STORE_CATEGORIES: CategoryNode[] = [
  {
    id: 'mua-sam-theo-thuong-hieu',
    name: 'Mua sắm theo thương hiệu',
    shortName: 'Theo thương hiệu',
    description: 'Đại lý ủy quyền chính hãng Makita, Total, DCK, Dekton, Hukan, Bosch, Milwaukee, DeWalt.',
    visualKind: 'brand',
    subGroups: [
      {
        title: 'Thương hiệu Nhật & Đức & Mỹ',
        items: [
          { label: 'Makita Nhật Bản', keyword: 'Makita', visualKind: 'drill' },
          { label: 'Bosch Đức chính hãng', keyword: 'Bosch', visualKind: 'laser' },
          { label: 'Milwaukee công nghệ Mỹ', keyword: 'Milwaukee', visualKind: 'drill' },
          { label: 'DeWalt Mỹ bền bỉ', keyword: 'DeWalt', visualKind: 'battery' },
        ],
      },
      {
        title: 'Thương hiệu phổ thông & công trình',
        items: [
          { label: 'Total đa dụng giá tốt', keyword: 'Total', visualKind: 'handtools' },
          { label: 'DCK chuyên công trình', keyword: 'DCK', visualKind: 'grinder' },
          { label: 'Dekton chuyên rửa xe & pin', keyword: 'Dekton', visualKind: 'washer' },
          { label: 'Hukan pin khỏe tiết kiệm', keyword: 'Hukan', visualKind: 'drill' },
        ],
      },
    ],
    featuredBrands: ['Makita', 'Total', 'DCK', 'Dekton'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-han-phu-kien',
    name: 'Máy hàn & Phụ kiện',
    shortName: 'Máy hàn',
    description: 'Máy hàn que Inverter, máy hàn MIG không khí, kìm hàn và mặt nạ hàn tự động tối.',
    visualKind: 'welder',
    subGroups: [
      {
        title: 'Máy hàn điện tử',
        items: [
          { label: 'Máy hàn que Mini 200A', subCategory: 'Máy hàn que', visualKind: 'welder' },
          { label: 'Máy hàn MIG không dùng khí', subCategory: 'Máy hàn MIG', visualKind: 'welder' },
        ],
      },
      {
        title: 'Phụ kiện & Bảo hộ hàn',
        items: [
          { label: 'Mặt nạ hàn tự động tối', keyword: 'hàn', visualKind: 'safety' },
          { label: 'Kìm hàn & Que hàn chống ẩm', keyword: 'hàn', visualKind: 'handtools' },
        ],
      },
    ],
    featuredBrands: ['Jasic', 'Dekton', 'Total', 'Hukan'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'dung-cu-dung-pin',
    name: 'Dụng cụ dùng pin',
    shortName: 'Dụng cụ pin',
    description: 'Máy khoan pin 12V-20V, máy siết bu lông, máy mài pin và hệ sinh thái pin sạc Li-Ion.',
    visualKind: 'battery',
    subGroups: [
      {
        title: 'Máy khoan & Siết bu lông pin',
        items: [
          { label: 'Khoan pin không chổi than 18V', subCategory: 'Khoan pin không chổi than', visualKind: 'drill' },
          { label: 'Khoan pin 12V nhỏ gọn', keyword: '12V', visualKind: 'drill' },
          { label: 'Máy siết bu lông dùng pin', keyword: 'Hukan', visualKind: 'drill' },
        ],
      },
      {
        title: 'Pin & Bộ sạc chính hãng',
        items: [
          { label: 'Pin Lithium 18V / 21V dung lượng cao', subCategory: 'Pin & Sạc', visualKind: 'battery' },
          { label: 'Bộ sạc nhanh chống chai pin', subCategory: 'Pin & Sạc', visualKind: 'battery' },
        ],
      },
    ],
    featuredBrands: ['Milwaukee', 'DeWalt', 'Hukan', 'Makita'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
      { label: 'Trên 6 triệu', min: 6000000, max: null },
    ],
  },
  {
    id: 'dung-cu-dung-dien',
    name: 'Dụng cụ dùng điện',
    shortName: 'Dụng cụ điện',
    description: 'Máy khoan động lực, khoan bê tông SDS, máy mài góc 100mm và máy cưa đĩa 220V.',
    visualKind: 'drill',
    subGroups: [
      {
        title: 'Khoan & Đục dùng điện 220V',
        items: [
          { label: 'Máy khoan động lực gia đình', subCategory: 'Khoan động lực', visualKind: 'drill' },
          { label: 'Máy khoan búa bê tông 3 chế độ', subCategory: 'Khoan bê tông', visualKind: 'drill' },
        ],
      },
      {
        title: 'Mài, Cắt & Cưa gỗ 220V',
        items: [
          { label: 'Máy mài góc 100mm chống khởi động lại', subCategory: 'Máy mài góc', visualKind: 'grinder' },
          { label: 'Máy cưa đĩa cắt gỗ 185mm', subCategory: 'Máy cưa đĩa', visualKind: 'saw' },
        ],
      },
    ],
    featuredBrands: ['Makita', 'Bosch', 'DCK', 'Total'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'dung-cu-cam-tay',
    name: 'Dụng cụ cầm tay',
    shortName: 'Đồ nghề cầm tay',
    description: 'Bộ tuýp cờ lê thép Cr-V, kìm cách điện 1000V, tua vít và hộp đồ nghề gia đình.',
    visualKind: 'handtools',
    subGroups: [
      {
        title: 'Bộ đồ nghề sửa chữa',
        items: [
          { label: 'Bộ tuýp sửa chữa 108 chi tiết', subCategory: 'Bộ tuýp cờ lê', visualKind: 'handtools' },
          { label: 'Bộ kìm & tua vít cách điện 1000V', subCategory: 'Kìm cách điện', visualKind: 'handtools' },
        ],
      },
      {
        title: 'Dụng cụ cơ khí lẻ',
        items: [
          { label: 'Cờ lê vòng miệng & Mỏ lết', keyword: 'Cr-V', visualKind: 'handtools' },
          { label: 'Thước kéo & Dao rọc giấy', keyword: 'Stanley', visualKind: 'handtools' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Stanley', 'Milwaukee', 'Makita'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
    ],
  },
  {
    id: 'dung-cu-khi-nen',
    name: 'Dụng cụ khí nén',
    shortName: 'Khí nén',
    description: 'Máy nén khí không dầu giảm âm 30L-50L, súng xì khô, dây hơi và súng bắn đinh.',
    visualKind: 'compressor',
    subGroups: [
      {
        title: 'Máy nén khí sạch êm ái',
        items: [
          { label: 'Máy nén khí không dầu giảm âm 30L', subCategory: 'Máy nén khí', visualKind: 'compressor' },
          { label: 'Dây hơi xoắn & Súng bơm lốp đồng hồ', keyword: 'nén khí', visualKind: 'compressor' },
        ],
      },
    ],
    featuredBrands: ['Dekton', 'Total', 'DCK', 'Bosch'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-rua-ap-luc',
    name: 'Máy rửa áp lực',
    shortName: 'Máy rửa xe',
    description: 'Máy xịt rửa cao áp chỉnh áp motor cảm ứng từ lõi đồng êm ái, bền bỉ.',
    visualKind: 'washer',
    subGroups: [
      {
        title: 'Máy rửa xe gia đình & tiệm',
        items: [
          { label: 'Máy rửa xe chỉnh áp 2800W', subCategory: 'Máy rửa xe cao áp', visualKind: 'washer' },
          { label: 'Dây xịt lõi thép & Bình bọt tuyết', keyword: 'rửa xe', visualKind: 'washer' },
        ],
      },
    ],
    featuredBrands: ['Dekton', 'Bosch', 'Total', 'Hukan'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-phat-dien',
    name: 'Máy phát điện',
    shortName: 'Máy phát điện',
    description: 'Máy phát điện gia đình chạy xăng Inverter chống ồn, tiết kiệm nhiên liệu.',
    visualKind: 'generator',
    subGroups: [
      {
        title: 'Dòng máy phát điện dân dụng',
        items: [
          { label: 'Máy phát điện Inverter 2.2KW siêu êm', subCategory: 'Máy phát điện', visualKind: 'generator' },
          { label: 'Máy phát điện công trình 3.5KW - 5KW', keyword: 'phát điện', visualKind: 'generator' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Dekton', 'Makita'],
    priceBrackets: [
      { label: 'Trên 6 triệu', min: 6000000, max: null },
    ],
  },
  {
    id: 'may-can-bang-laser',
    name: 'Máy cân bằng laser',
    shortName: 'Cân bằng Laser',
    description: 'Máy cân mực laser 12 tia xanh 3D siêu sáng dùng trong nhà và ngoài trời.',
    visualKind: 'laser',
    subGroups: [
      {
        title: 'Máy cân bằng tia xanh 3D',
        items: [
          { label: 'Máy Laser 12 tia xanh tự cân bằng', subCategory: 'Máy laser tia xanh', visualKind: 'laser' },
          { label: 'Chân nhôm 1.5m & Đế hít nam châm', keyword: 'laser', visualKind: 'laser' },
        ],
      },
    ],
    featuredBrands: ['Akuza', 'Bosch', 'Hukan', 'Makita'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'thiet-bi-kiem-tra-do-luong',
    name: 'Thiết bị kiểm tra - đo lường',
    shortName: 'Đo lường',
    description: 'Thước đo khoảng cách laser 50m, ampe kìm đo dòng, bút thử điện thông minh.',
    visualKind: 'laser',
    subGroups: [
      {
        title: 'Đo khoảng cách & Đo điện',
        items: [
          { label: 'Thước đo khoảng cách laser 50m', subCategory: 'Thước đo laser', visualKind: 'laser' },
          { label: 'Đồng hồ vạn năng & Ampe kìm số', keyword: 'Bosch', visualKind: 'laser' },
        ],
      },
    ],
    featuredBrands: ['Bosch', 'Total', 'Milwaukee'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'thang',
    name: 'Thang',
    shortName: 'Thang nhôm',
    description: 'Thang nhôm rút đôi chữ A khóa tự động, thang ghế bản to an toàn cho người lớn tuổi.',
    visualKind: 'ladder',
    subGroups: [
      {
        title: 'Thang nhôm gia đình & công trình',
        items: [
          { label: 'Thang nhôm rút đôi chữ A 4.4m', subCategory: 'Thang nhôm rút', visualKind: 'ladder' },
          { label: 'Thang ghế tay vịn an toàn', keyword: 'Thang', visualKind: 'ladder' },
        ],
      },
    ],
    featuredBrands: ['Nikawa', 'Stanley', 'Total'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'bao-ho-lao-dong',
    name: 'Bảo hộ lao động',
    shortName: 'Bảo hộ lao động',
    description: 'Kính chắn bụi chống tia UV, găng tay chống cắt, mũ bảo hộ và giày mũi thép.',
    visualKind: 'safety',
    subGroups: [
      {
        title: 'Trang bị an toàn cá nhân',
        items: [
          { label: 'Bộ kính, găng tay & chụp tai chống ồn', subCategory: 'Bảo hộ cá nhân', visualKind: 'safety' },
          { label: 'Mặt nạ hàn & Giày bảo hộ mũi thép', keyword: 'bảo hộ', visualKind: 'safety' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Milwaukee', 'Stanley'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
    ],
  },
];
