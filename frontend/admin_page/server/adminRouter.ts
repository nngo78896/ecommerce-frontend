/**
 * @file frontend/admin_page/server/adminRouter.ts
 * @description Bộ định tuyến Express REST API cho toàn bộ phân hệ Quản trị Admin (/api/admin/*).
 * Mọi route bảo vệ đều xác thực Bearer token và kiểm tra quyền RBAC phía server.
 */

import { Request, Response, Router } from 'express';
import {
  AdminBrand,
  AdminCategory,
  AdminCustomer,
  AdminEmployee,
  AdminOrder,
  AdminProduct,
  AdminRoleId,
  InventoryMovementType,
  OrderStatus,
  SeoRedirectRule,
  WebsiteContentBlock,
} from '../types/admin';
import { isSafeMediaOrLinkUrl, maskPhone, toSlug } from '../utils/formatters';
import {
  ALL_PERMISSION_ACTIONS,
  ADMIN_MODULE_LABELS,
  hasPermission,
  resolveEffectivePermissions,
} from '../utils/permissions';
import {
  AdminAuthedRequest,
  getEnvBootstrapPasscode,
  hashPassword,
  requireAdminAuth,
  requirePermission,
  sanitizeEmployee,
  signAdminToken,
  timingSafeStringMatch,
  verifyPassword,
} from './adminAuth';
import { AdminDatabaseSchema } from './adminSeed';
import { appendActivityLog, getDb, mutateDb, restoreDbFromBackup } from './adminStore';

function containsUnsafeScript(value?: string): boolean {
  if (!value) return false;
  return /<\s*script|on\w+\s*=|javascript\s*:/i.test(value);
}

function getTimeRangeBounds(range: string, customFrom?: string, customTo?: string): {
  startMs: number;
  endMs: number;
} {
  const now = new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  switch (range) {
    case 'today':
      return { startMs: startOfToday.getTime(), endMs: endOfToday.getTime() };
    case 'yesterday': {
      const s = new Date(startOfToday.getTime() - 86400_000);
      const e = new Date(startOfToday.getTime() - 1);
      return { startMs: s.getTime(), endMs: e.getTime() };
    }
    case '7d':
      return { startMs: startOfToday.getTime() - 6 * 86400_000, endMs: endOfToday.getTime() };
    case '30d':
      return { startMs: startOfToday.getTime() - 29 * 86400_000, endMs: endOfToday.getTime() };
    case 'this_month': {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case 'last_month': {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { startMs: s.getTime(), endMs: e.getTime() };
    }
    case 'quarter': {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const s = new Date(now.getFullYear(), qMonth, 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case 'year': {
      const s = new Date(now.getFullYear(), 0, 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case 'custom': {
      const s = customFrom ? new Date(customFrom).getTime() : 0;
      const e = customTo ? new Date(`${customTo}T23:59:59.999Z`).getTime() : endOfToday.getTime();
      return {
        startMs: Number.isNaN(s) ? 0 : s,
        endMs: Number.isNaN(e) ? endOfToday.getTime() : e,
      };
    }
    default:
      return { startMs: startOfToday.getTime() - 29 * 86400_000, endMs: endOfToday.getTime() };
  }
}

function computeFinanceAndDashboard(
  db: AdminDatabaseSchema,
  range: string,
  from?: string,
  to?: string
) {
  const { startMs, endMs } = getTimeRangeBounds(range, from, to);
  const ordersInRange = db.orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= startMs && t <= endMs;
  });

  const nonCancelled = ordersInRange.filter((o) => o.orderStatus !== 'cancelled');
  const orderedRevenue = nonCancelled.reduce((s, o) => s + o.total, 0);
  const paidRevenue = nonCancelled
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.total, 0);
  const unpaidRevenue = nonCancelled
    .filter((o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending_reconcile')
    .reduce((s, o) => s + o.total, 0);
  const refundTotal = ordersInRange
    .filter((o) => o.orderStatus === 'refunded' || o.paymentStatus === 'refunded')
    .reduce((s, o) => s + (o.refundAmount ?? o.total), 0);
  const discountTotal = nonCancelled.reduce((s, o) => s + o.discountAmount, 0);
  const shippingCollected = nonCancelled.reduce((s, o) => s + o.shippingFee, 0);
  const netRevenue = Math.max(0, orderedRevenue - refundTotal);

  // Giá vốn & lợi nhuận: chỉ tính trên các dòng hàng có giá vốn; báo rõ nếu thiếu giá vốn
  let cogsTotal = 0;
  let missingCostItemCount = 0;
  let totalOrderItemCount = 0;
  for (const ord of nonCancelled) {
    if (ord.orderStatus === 'refunded') continue;
    for (const item of ord.items) {
      totalOrderItemCount += 1;
      if (item.unitCost === null || item.unitCost === undefined) {
        missingCostItemCount += 1;
      } else {
        cogsTotal += item.unitCost * item.quantity;
      }
    }
  }

  const shippingBorneByStore = nonCancelled.reduce(
    (s, o) => s + (o.shippingCostByStore ?? 0),
    0
  );
  const expensesInRange = db.expenses.filter((e) => {
    const t = new Date(e.date).getTime();
    return t >= startMs && t <= endMs;
  });
  const adsExpense = expensesInRange
    .filter((e) => e.category === 'ads')
    .reduce((s, e) => s + e.amount, 0);
  const operatingExpense = expensesInRange
    .filter((e) => e.category === 'operating')
    .reduce((s, e) => s + e.amount, 0);
  const otherExpense = expensesInRange
    .filter((e) => e.category === 'other' || e.category === 'shipping_support')
    .reduce((s, e) => s + e.amount, 0);

  const hasCompleteCostData = missingCostItemCount === 0 && totalOrderItemCount > 0;
  const grossProfit = hasCompleteCostData
    ? netRevenue - shippingCollected - cogsTotal
    : null;
  const estimatedNetProfit =
    grossProfit !== null
      ? grossProfit - shippingBorneByStore - adsExpense - operatingExpense - otherExpense
      : null;
  const profitMarginPercent =
    estimatedNetProfit !== null && netRevenue > 0
      ? Number(((estimatedNetProfit / netRevenue) * 100).toFixed(1))
      : null;

  const hasDemoOrders = ordersInRange.some((o) => o.isDemoData);

  return {
    range,
    hasDemoData: hasDemoOrders || expensesInRange.some((e) => e.isDemoData),
    hasCompleteCostData,
    missingCostItemCount,
    ordersCount: ordersInRange.length,
    pendingOrdersCount: ordersInRange.filter((o) =>
      ['new', 'pending_confirm', 'confirmed', 'preparing', 'shipping'].includes(o.orderStatus)
    ).length,
    completedOrdersCount: ordersInRange.filter((o) => o.orderStatus === 'completed').length,
    cancelledOrdersCount: ordersInRange.filter((o) => o.orderStatus === 'cancelled').length,
    orderedRevenue,
    paidRevenue,
    unpaidRevenue,
    refundTotal,
    netRevenue,
    discountTotal,
    shippingCollected,
    cogsTotal: missingCostItemCount === 0 ? cogsTotal : null,
    partialCogsRecorded: cogsTotal,
    shippingBorneByStore,
    adsExpense,
    operatingExpense,
    otherExpense,
    grossProfit,
    estimatedNetProfit,
    profitMarginPercent,
    ordersInRange,
    expensesInRange,
  };
}

export function createAdminRouter(): Router {
  const router = Router();

  // ===========================================================================
  // 1. AUTHENTICATION & FIRST-RUN BOOTSTRAP
  // ===========================================================================

  router.get('/auth/status', async (_req: Request, res: Response) => {
    const db = await getDb();
    const envPasscodeConfigured = Boolean(getEnvBootstrapPasscode());
    const needsSetup = !envPasscodeConfigured && !db.superAdminClaimed;
    res.json({ needsSetup, envPasscodeConfigured });
  });

  router.post('/auth/setup', async (req: Request, res: Response) => {
    const envPasscode = getEnvBootstrapPasscode();
    if (envPasscode) {
      res.status(409).json({
        error: 'Mật khẩu quản trị đã được cấu hình qua biến môi trường máy chủ.',
      });
      return;
    }

    const { name, email, phone, password } = (req.body || {}) as {
      name?: string;
      email?: string;
      phone?: string;
      password?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên quản trị viên (tối thiểu 2 ký tự).' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Vui lòng nhập email hợp lệ.' });
      return;
    }
    if (!password || password.length < 8) {
      res.status(400).json({ error: 'Mật khẩu khởi tạo phải có tối thiểu 8 ký tự.' });
      return;
    }

    try {
      const created = await mutateDb((db) => {
        if (db.superAdminClaimed) {
          throw new Error('ALREADY_CLAIMED');
        }
        const now = new Date().toISOString();
        const empId = `emp-super-${Date.now()}`;
        const newAdmin: AdminEmployee & { passwordHash: string } = {
          id: empId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: (phone ?? '').trim() || '1800-6868',
          roleId: 'super_admin',
          isActive: true,
          lastLoginAt: now,
          createdAt: now,
          passwordHash: hashPassword(password),
        };
        db.employees.unshift(newAdmin);
        db.superAdminClaimed = true;
        appendActivityLog(db, {
          actorId: newAdmin.id,
          actorName: newAdmin.name,
          actorRole: 'super_admin',
          action: 'CLAIM_SUPER_ADMIN',
          module: 'auth',
          detail: 'Khởi tạo tài khoản Super Admin đầu tiên cho hệ thống.',
          severity: 'warning',
        });
        return newAdmin;
      });

      const token = signAdminToken({ sub: created.id, roleId: 'super_admin' });
      res.status(201).json({
        token,
        user: {
          ...sanitizeEmployee(created),
          effectivePermissions: resolveEffectivePermissions('super_admin'),
        },
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'ALREADY_CLAIMED') {
        res.status(409).json({
          error: 'Tài khoản Super Admin đã được thiết lập trước đó. Vui lòng đăng nhập.',
        });
        return;
      }
      res.status(500).json({ error: 'Không thể khởi tạo tài khoản quản trị.' });
    }
  });

  router.post('/auth/login', async (req: Request, res: Response) => {
    const { identifier, password } = (req.body || {}) as {
      identifier?: string;
      password?: string;
    };

    if (!password || typeof password !== 'string') {
      res.status(400).json({ error: 'Vui lòng nhập mật khẩu.' });
      return;
    }

    const envPasscode = getEnvBootstrapPasscode();
    const cleanId = (identifier ?? '').trim().toLowerCase();

    // Hỗ trợ đăng nhập bằng ADMIN_BOOTSTRAP_PASSCODE nếu đã cấu hình trong env
    if (
      envPasscode &&
      (!cleanId || cleanId === 'admin' || cleanId === 'admin@gpatools.vn') &&
      timingSafeStringMatch(password, envPasscode)
    ) {
      const token = signAdminToken({
        sub: 'env-super-admin',
        roleId: 'super_admin',
        isEnvSuperAdmin: true,
      });
      await mutateDb((db) => {
        appendActivityLog(db, {
          actorId: 'env-super-admin',
          actorName: 'Quản trị viên cấp cao (Env)',
          actorRole: 'super_admin',
          action: 'LOGIN',
          module: 'auth',
          detail: 'Đăng nhập bằng mã quản trị môi trường.',
          severity: 'info',
        });
      });
      res.json({
        token,
        user: {
          id: 'env-super-admin',
          name: 'Quản trị viên cấp cao (Env)',
          email: 'admin@gpatools.local',
          phone: '1800-6868',
          roleId: 'super_admin',
          effectivePermissions: resolveEffectivePermissions('super_admin'),
        },
      });
      return;
    }

    if (!cleanId) {
      res.status(400).json({ error: 'Vui lòng nhập email hoặc số điện thoại nhân viên.' });
      return;
    }

    const db = await getDb();
    const matched = db.employees.find(
      (emp) => emp.email.toLowerCase() === cleanId || emp.phone.replace(/\s+/g, '') === cleanId
    );

    if (!matched || !matched.passwordHash || !verifyPassword(password, matched.passwordHash)) {
      res.status(401).json({ error: 'Thông tin đăng nhập hoặc mật khẩu không chính xác.' });
      return;
    }

    if (!matched.isActive) {
      res.status(403).json({ error: 'Tài khoản nhân viên hiện đang tạm khóa.' });
      return;
    }

    await mutateDb((draft) => {
      const target = draft.employees.find((e) => e.id === matched.id);
      if (target) {
        target.lastLoginAt = new Date().toISOString();
      }
      appendActivityLog(draft, {
        actorId: matched.id,
        actorName: matched.name,
        actorRole: matched.roleId,
        action: 'LOGIN',
        module: 'auth',
        detail: `Đăng nhập thành công (${matched.roleId}).`,
        severity: 'info',
      });
    });

    const token = signAdminToken({ sub: matched.id, roleId: matched.roleId });
    res.json({
      token,
      user: {
        ...sanitizeEmployee(matched),
        effectivePermissions: resolveEffectivePermissions(matched.roleId, matched.customPermissions),
      },
    });
  });

  router.get('/auth/me', requireAdminAuth, (req: AdminAuthedRequest, res: Response) => {
    res.json({ user: req.adminUser });
  });

  router.post('/auth/logout', requireAdminAuth, async (req: AdminAuthedRequest, res: Response) => {
    const actor = req.adminUser!;
    await mutateDb((db) => {
      appendActivityLog(db, {
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.roleId,
        action: 'LOGOUT',
        module: 'auth',
        detail: 'Đăng xuất khỏi hệ thống Admin.',
      });
    });
    res.json({ ok: true });
  });

  // ===========================================================================
  // 2. DASHBOARD OVERVIEW
  // ===========================================================================

  router.get(
    '/dashboard',
    requireAdminAuth,
    requirePermission('dashboard', 'view'),
    async (req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      const range = typeof req.query.range === 'string' ? req.query.range : '30d';
      const from = typeof req.query.from === 'string' ? req.query.from : undefined;
      const to = typeof req.query.to === 'string' ? req.query.to : undefined;

      const summary = computeFinanceAndDashboard(db, range, from, to);
      const todaySummary = computeFinanceAndDashboard(db, 'today');

      const activeProducts = db.products.filter((p) => p.isPublished);
      const lowStockProducts = db.products.filter(
        (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold
      );
      const outOfStockProducts = db.products.filter((p) => p.stockQuantity <= 0);

      const newCustomersInRange = db.customers.filter((c) => {
        const { startMs, endMs } = getTimeRangeBounds(range, from, to);
        const t = new Date(c.createdAt).getTime();
        return t >= startMs && t <= endMs;
      }).length;

      const topProducts = [...db.products]
        .sort((a, b) => b.salesCount - a.salesCount)
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          price: p.price,
          salesCount: p.salesCount,
          stockQuantity: p.stockQuantity,
          estimatedRevenue: p.price * p.salesCount,
        }));

      const categoryMap = new Map<string, { id: string; name: string; revenue: number; count: number }>();
      for (const cat of db.categories.filter((c) => c.level === 1)) {
        categoryMap.set(cat.id, { id: cat.id, name: cat.name, revenue: 0, count: 0 });
      }
      for (const p of db.products) {
        const entry = categoryMap.get(p.categoryId);
        if (entry) {
          entry.revenue += p.price * p.salesCount;
          entry.count += p.salesCount;
        }
      }
      const topCategories = Array.from(categoryMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 6);

      const brandMap = new Map<string, number>();
      for (const p of db.products) {
        brandMap.set(p.brand, (brandMap.get(p.brand) ?? 0) + p.price * p.salesCount);
      }
      const revenueByBrand = Array.from(brandMap.entries())
        .map(([brand, revenue]) => ({ brand, revenue }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8);

      // Chuỗi biểu đồ doanh thu & đơn hàng theo ngày (7 điểm gần nhất)
      const chartSeries = Array.from({ length: 7 }).map((_, idx) => {
        const dayOffset = 6 - idx;
        const d = new Date(Date.now() - dayOffset * 86400_000);
        const dateKey = d.toISOString().slice(0, 10);
        const dayOrders = db.orders.filter(
          (o) => o.createdAt.slice(0, 10) === dateKey && o.orderStatus !== 'cancelled'
        );
        return {
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          dateKey,
          orderedRevenue: dayOrders.reduce((s, o) => s + o.total, 0),
          paidRevenue: dayOrders
            .filter((o) => o.paymentStatus === 'paid')
            .reduce((s, o) => s + o.total, 0),
          orderCount: dayOrders.length,
        };
      });

      const avgOrderValue =
        summary.ordersCount > 0 ? Math.round(summary.orderedRevenue / summary.ordersCount) : 0;

      res.json({
        summary,
        todayRevenue: todaySummary.orderedRevenue,
        activeProductsCount: activeProducts.length,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalCustomers: db.customers.length,
        newCustomersInRange,
        avgOrderValue,
        conversionRatePercent: db.analyticsConfig.ga4Connected ? 2.4 : null,
        topProducts,
        topCategories,
        revenueByBrand,
        chartSeries,
        lowStockAlerts: [...outOfStockProducts, ...lowStockProducts].slice(0, 8).map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          stockQuantity: p.stockQuantity,
          minStockThreshold: p.minStockThreshold,
        })),
      });
    }
  );

  // ===========================================================================
  // 3. PRODUCTS & IMPORT / EXPORT
  // ===========================================================================

  router.get(
    '/products',
    requireAdminAuth,
    requirePermission('products', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: db.products });
    }
  );

  router.post(
    '/products',
    requireAdminAuth,
    requirePermission('products', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminProduct>;
      if (!body.name?.trim() || !body.sku?.trim() || typeof body.price !== 'number' || body.price < 0) {
        res.status(400).json({ error: 'Tên sản phẩm, SKU và giá bán hợp lệ là bắt buộc.' });
        return;
      }
      if (!isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.videoUrl)) {
        res.status(400).json({ error: 'Đường dẫn ảnh hoặc video không hợp lệ.' });
        return;
      }

      try {
        const created = await mutateDb((db) => {
          const dup = db.products.find(
            (p) => p.sku.toLowerCase() === body.sku!.trim().toLowerCase()
          );
          if (dup) throw new Error('DUPLICATE_SKU');

          const now = new Date().toISOString();
          const slug = body.slug?.trim() || toSlug(body.name!);
          const newProduct: AdminProduct = {
            id: `prod-${Date.now()}`,
            slug,
            sku: body.sku!.trim().toUpperCase(),
            barcode: body.barcode?.trim() || `89360${Date.now().toString().slice(-7)}`,
            name: body.name!.trim(),
            brand: body.brand?.trim() || 'GPA Tools',
            categoryId: body.categoryId || 'dung-cu-dung-pin',
            subCategory: body.subCategory?.trim() || 'Thiết bị tiêu chuẩn',
            powerSource: body.powerSource || 'pin',
            costPrice: typeof body.costPrice === 'number' ? body.costPrice : null,
            price: body.price!,
            originalPrice: body.originalPrice,
            promoPrice: body.promoPrice,
            discountPercent: body.discountPercent,
            stockQuantity: typeof body.stockQuantity === 'number' ? Math.max(0, body.stockQuantity) : 0,
            minStockThreshold: typeof body.minStockThreshold === 'number' ? Math.max(0, body.minStockThreshold) : 5,
            isPublished: body.isPublished ?? true,
            imageUrl: body.imageUrl,
            galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
            videoUrl: body.videoUrl,
            shortSummary: body.shortSummary?.trim() || body.name!.trim(),
            description: body.description?.trim() || '',
            specs: Array.isArray(body.specs) ? body.specs : [],
            origin: body.origin?.trim() || 'Chính hãng',
            warrantyMonths: typeof body.warrantyMonths === 'number' ? body.warrantyMonths : 12,
            weightKg: typeof body.weightKg === 'number' ? body.weightKg : 1.5,
            dimensionsCm: body.dimensionsCm?.trim() || '30 x 20 x 10 cm',
            relatedProductIds: Array.isArray(body.relatedProductIds) ? body.relatedProductIds : [],
            suggestedProductIds: Array.isArray(body.suggestedProductIds) ? body.suggestedProductIds : [],
            salesCount: 0,
            rating: 5,
            reviewCount: 0,
            variants:
              Array.isArray(body.variants) && body.variants.length > 0
                ? body.variants
                : [
                    {
                      id: `var-${Date.now()}`,
                      label: 'Phiên bản tiêu chuẩn',
                      sku: body.sku!.trim().toUpperCase(),
                      costPrice: typeof body.costPrice === 'number' ? body.costPrice : null,
                      price: body.price!,
                      originalPrice: body.originalPrice,
                      stockQuantity: typeof body.stockQuantity === 'number' ? Math.max(0, body.stockQuantity) : 0,
                      inStock: (body.stockQuantity ?? 0) > 0,
                    },
                  ],
            seo: body.seo ?? {
              seoTitle: `${body.name!.trim()} | GPA Tools`,
              metaDescription: body.shortSummary?.trim() || body.name!.trim(),
              slug,
              canonicalUrl: `/${body.categoryId || 'dung-cu-dung-pin'}/${slug}`,
              metaRobots: 'index,follow',
              focusKeywords: [body.name!.trim()],
              ogTitle: body.name!.trim(),
              ogDescription: body.shortSummary?.trim() || body.name!.trim(),
              ogImage: body.imageUrl ?? '',
              imageAlt: body.name!.trim(),
              schemaType: 'Product',
            },
            createdAt: now,
            updatedAt: now,
            isDemoData: false,
          };

          db.products.unshift(newProduct);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'CREATE_PRODUCT',
            module: 'products',
            targetId: newProduct.id,
            targetLabel: newProduct.sku,
            detail: `Tạo sản phẩm mới "${newProduct.name}" (${newProduct.sku}).`,
          });
          return newProduct;
        });
        res.status(201).json({ item: created });
      } catch (err) {
        if (err instanceof Error && err.message === 'DUPLICATE_SKU') {
          res.status(409).json({ error: 'Mã SKU đã tồn tại trong hệ thống.' });
          return;
        }
        res.status(500).json({ error: 'Không thể tạo sản phẩm mới.' });
      }
    }
  );

  router.put(
    '/products/:id',
    requireAdminAuth,
    requirePermission('products', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { id } = req.params;
      const body = (req.body || {}) as Partial<AdminProduct>;
      if (!isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.videoUrl)) {
        res.status(400).json({ error: 'Đường dẫn ảnh hoặc video không hợp lệ.' });
        return;
      }

      try {
        const updated = await mutateDb((db) => {
          const idx = db.products.findIndex((p) => p.id === id);
          if (idx === -1) throw new Error('NOT_FOUND');

          const prev = db.products[idx];
          const nextSku = (body.sku ?? prev.sku).trim().toUpperCase();
          const skuConflict = db.products.find(
            (p) => p.id !== id && p.sku.toLowerCase() === nextSku.toLowerCase()
          );
          if (skuConflict) throw new Error('DUPLICATE_SKU');

          const priceChanged = typeof body.price === 'number' && body.price !== prev.price;
          const nextProduct: AdminProduct = {
            ...prev,
            ...body,
            id: prev.id,
            sku: nextSku,
            updatedAt: new Date().toISOString(),
          };
          db.products[idx] = nextProduct;

          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: priceChanged ? 'UPDATE_PRODUCT_PRICE' : 'UPDATE_PRODUCT',
            module: 'products',
            targetId: nextProduct.id,
            targetLabel: nextProduct.sku,
            detail: priceChanged
              ? `Cập nhật giá "${nextProduct.name}" từ ${prev.price}đ thành ${nextProduct.price}đ.`
              : `Cập nhật thông tin sản phẩm "${nextProduct.name}".`,
            severity: priceChanged ? 'warning' : 'info',
          });

          return nextProduct;
        });
        res.json({ item: updated });
      } catch (err) {
        if (err instanceof Error && err.message === 'NOT_FOUND') {
          res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
          return;
        }
        if (err instanceof Error && err.message === 'DUPLICATE_SKU') {
          res.status(409).json({ error: 'Mã SKU trùng với sản phẩm khác.' });
          return;
        }
        res.status(500).json({ error: 'Không thể cập nhật sản phẩm.' });
      }
    }
  );

  router.post(
    '/products/:id/duplicate',
    requireAdminAuth,
    requirePermission('products', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        const cloned = await mutateDb((db) => {
          const source = db.products.find((p) => p.id === req.params.id);
          if (!source) throw new Error('NOT_FOUND');
          const suffix = Date.now().toString().slice(-4);
          const now = new Date().toISOString();
          const copy: AdminProduct = {
            ...source,
            id: `prod-${Date.now()}`,
            sku: `${source.sku}-COPY-${suffix}`,
            slug: `${source.slug}-copy-${suffix}`,
            name: `${source.name} (Bản sao)`,
            isPublished: false,
            salesCount: 0,
            variants: source.variants.map((v, i) => ({
              ...v,
              id: `var-${Date.now()}-${i}`,
              sku: `${v.sku}-COPY-${suffix}`,
            })),
            createdAt: now,
            updatedAt: now,
          };
          db.products.unshift(copy);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'DUPLICATE_PRODUCT',
            module: 'products',
            targetId: copy.id,
            targetLabel: copy.sku,
            detail: `Nhân bản sản phẩm từ ${source.sku} sang ${copy.sku}.`,
          });
          return copy;
        });
        res.status(201).json({ item: cloned });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy sản phẩm nguồn để nhân bản.' });
      }
    }
  );

  router.post(
    '/products/bulk-status',
    requireAdminAuth,
    requirePermission('products', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { ids, isPublished } = (req.body || {}) as {
        ids?: string[];
        isPublished?: boolean;
      };
      if (!Array.isArray(ids) || ids.length === 0 || typeof isPublished !== 'boolean') {
        res.status(400).json({ error: 'Danh sách sản phẩm và trạng thái hiển thị không hợp lệ.' });
        return;
      }
      const count = await mutateDb((db) => {
        let updatedCount = 0;
        const now = new Date().toISOString();
        for (const p of db.products) {
          if (ids.includes(p.id)) {
            p.isPublished = isPublished;
            p.updatedAt = now;
            updatedCount += 1;
          }
        }
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'BULK_TOGGLE_PRODUCTS',
          module: 'products',
          detail: `${isPublished ? 'Hiển thị' : 'Ẩn'} hàng loạt ${updatedCount} sản phẩm.`,
        });
        return updatedCount;
      });
      res.json({ updatedCount: count });
    }
  );

  router.delete(
    '/products/:id',
    requireAdminAuth,
    requirePermission('products', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        await mutateDb((db) => {
          const idx = db.products.findIndex((p) => p.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const [removed] = db.products.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'DELETE_PRODUCT',
            module: 'products',
            targetId: removed.id,
            targetLabel: removed.sku,
            detail: `Xóa sản phẩm "${removed.name}" (${removed.sku}).`,
            severity: 'warning',
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy sản phẩm để xóa.' });
      }
    }
  );

  router.post(
    '/products/import',
    requireAdminAuth,
    requirePermission('products', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { rows, updateExistingBySku, confirmedOverwrite } = (req.body || {}) as {
        rows?: {
          sku?: string;
          name?: string;
          brand?: string;
          categoryId?: string;
          subCategory?: string;
          price?: number;
          costPrice?: number | null;
          stockQuantity?: number;
        }[];
        updateExistingBySku?: boolean;
        confirmedOverwrite?: boolean;
      };

      if (!Array.isArray(rows) || rows.length === 0) {
        res.status(400).json({ error: 'Không có dòng dữ liệu hợp lệ để nhập.' });
        return;
      }

      if (updateExistingBySku && !confirmedOverwrite) {
        res.status(400).json({
          error: 'Vui lòng xác nhận cho phép ghi đè dữ liệu theo SKU trước khi thực hiện.',
        });
        return;
      }

      const report = await mutateDb((db) => {
        let createdCount = 0;
        let updatedCount = 0;
        const errors: { rowIndex: number; sku: string; reason: string }[] = [];
        const seenInFile = new Set<string>();
        const now = new Date().toISOString();

        rows.forEach((row, index) => {
          const sku = (row.sku ?? '').trim().toUpperCase();
          const name = (row.name ?? '').trim();
          const price = Number(row.price);

          if (!sku || !name || Number.isNaN(price) || price < 0) {
            errors.push({
              rowIndex: index + 1,
              sku: sku || '(Trống)',
              reason: 'Thiếu SKU, tên sản phẩm hoặc giá bán không hợp lệ',
            });
            return;
          }

          if (seenInFile.has(sku)) {
            errors.push({
              rowIndex: index + 1,
              sku,
              reason: 'Trùng mã SKU ngay trong tệp tải lên',
            });
            return;
          }
          seenInFile.add(sku);

          const existing = db.products.find((p) => p.sku.toUpperCase() === sku);
          if (existing) {
            if (!updateExistingBySku) {
              errors.push({
                rowIndex: index + 1,
                sku,
                reason: 'SKU đã tồn tại (chưa bật chế độ cập nhật ghi đè)',
              });
              return;
            }
            if (!hasPermission(req.adminUser!.effectivePermissions, 'products', 'edit')) {
              errors.push({
                rowIndex: index + 1,
                sku,
                reason: 'Tài khoản không có quyền chỉnh sửa sản phẩm đã tồn tại',
              });
              return;
            }
            existing.name = name;
            if (row.brand?.trim()) existing.brand = row.brand.trim();
            if (row.categoryId?.trim()) existing.categoryId = row.categoryId.trim();
            if (row.subCategory?.trim()) existing.subCategory = row.subCategory.trim();
            existing.price = price;
            if (row.costPrice !== undefined && row.costPrice !== null && !Number.isNaN(Number(row.costPrice))) {
              existing.costPrice = Number(row.costPrice);
            }
            if (row.stockQuantity !== undefined && !Number.isNaN(Number(row.stockQuantity))) {
              existing.stockQuantity = Math.max(0, Number(row.stockQuantity));
            }
            existing.updatedAt = now;
            updatedCount += 1;
          } else {
            const slug = toSlug(name);
            const stockQty =
              row.stockQuantity !== undefined && !Number.isNaN(Number(row.stockQuantity))
                ? Math.max(0, Number(row.stockQuantity))
                : 10;
            const cost =
              row.costPrice !== undefined && row.costPrice !== null && !Number.isNaN(Number(row.costPrice))
                ? Number(row.costPrice)
                : null;
            db.products.unshift({
              id: `prod-imp-${Date.now()}-${index}`,
              slug,
              sku,
              barcode: `89360${Date.now().toString().slice(-6)}${index}`,
              name,
              brand: row.brand?.trim() || 'GPA Tools',
              categoryId: row.categoryId?.trim() || 'dung-cu-cam-tay',
              subCategory: row.subCategory?.trim() || 'Thiết bị nhập hàng loạt',
              powerSource: 'thucong',
              costPrice: cost,
              price,
              stockQuantity: stockQty,
              minStockThreshold: 5,
              isPublished: true,
              galleryImages: [],
              shortSummary: name,
              description: name,
              specs: [],
              origin: 'Chính hãng',
              warrantyMonths: 12,
              weightKg: 1.5,
              dimensionsCm: '30 x 20 x 10 cm',
              relatedProductIds: [],
              suggestedProductIds: [],
              salesCount: 0,
              rating: 5,
              reviewCount: 0,
              variants: [
                {
                  id: `var-imp-${Date.now()}-${index}`,
                  label: 'Phiên bản tiêu chuẩn',
                  sku,
                  costPrice: cost,
                  price,
                  stockQuantity: stockQty,
                  inStock: stockQty > 0,
                },
              ],
              seo: {
                seoTitle: `${name} | GPA Tools`,
                metaDescription: name,
                slug,
                canonicalUrl: `/${row.categoryId?.trim() || 'dung-cu-cam-tay'}/${slug}`,
                metaRobots: 'index,follow',
                focusKeywords: [name],
                ogTitle: name,
                ogDescription: name,
                ogImage: '',
                imageAlt: name,
                schemaType: 'Product',
              },
              createdAt: now,
              updatedAt: now,
            });
            createdCount += 1;
          }
        });

        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'IMPORT_PRODUCTS',
          module: 'products',
          detail: `Import hàng loạt: tạo mới ${createdCount}, cập nhật ${updatedCount}, lỗi ${errors.length}.`,
          severity: updatedCount > 0 ? 'warning' : 'info',
        });

        return { createdCount, updatedCount, failedCount: errors.length, errors };
      });

      res.json(report);
    }
  );

  // ===========================================================================
  // 4. CATEGORIES & BRANDS
  // ===========================================================================

  router.get(
    '/categories',
    requireAdminAuth,
    requirePermission('categories', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: db.categories });
    }
  );

  router.post(
    '/categories',
    requireAdminAuth,
    requirePermission('categories', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminCategory>;
      if (!body.name?.trim()) {
        res.status(400).json({ error: 'Tên danh mục là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const slug = body.slug?.trim() || toSlug(body.name!);
        const parent = body.parentId ? db.categories.find((c) => c.id === body.parentId) : null;
        const item: AdminCategory = {
          id: `cat-${Date.now()}`,
          name: body.name!.trim(),
          slug,
          parentId: parent ? parent.id : null,
          level: parent ? parent.level + 1 : 1,
          sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : db.categories.length + 1,
          imageUrl: isSafeMediaOrLinkUrl(body.imageUrl) ? body.imageUrl : undefined,
          description: body.description?.trim() || '',
          attributeFilters: Array.isArray(body.attributeFilters) ? body.attributeFilters : [],
          isVisible: body.isVisible ?? true,
          seo: body.seo ?? {
            seoTitle: `${body.name!.trim()} | GPA Tools`,
            metaDescription: body.description?.trim() || body.name!.trim(),
            slug,
            canonicalUrl: `/${slug}`,
            metaRobots: 'index,follow',
            focusKeywords: [body.name!.trim()],
            ogTitle: body.name!.trim(),
            ogDescription: body.description?.trim() || '',
            ogImage: '',
            imageAlt: body.name!.trim(),
            schemaType: 'CollectionPage',
          },
          updatedAt: new Date().toISOString(),
        };
        db.categories.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_CATEGORY',
          module: 'categories',
          targetId: item.id,
          targetLabel: item.name,
          detail: `Thêm danh mục "${item.name}" (cấp ${item.level}).`,
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );

  router.put(
    '/categories/:id',
    requireAdminAuth,
    requirePermission('categories', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminCategory>;
      try {
        const updated = await mutateDb((db) => {
          const idx = db.categories.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const next: AdminCategory = {
            ...db.categories[idx],
            ...body,
            id: db.categories[idx].id,
            updatedAt: new Date().toISOString(),
          };
          db.categories[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_CATEGORY',
            module: 'categories',
            targetId: next.id,
            targetLabel: next.name,
            detail: `Cập nhật danh mục "${next.name}".`,
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy danh mục.' });
      }
    }
  );

  router.delete(
    '/categories/:id',
    requireAdminAuth,
    requirePermission('categories', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        await mutateDb((db) => {
          const idx = db.categories.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const [removed] = db.categories.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'DELETE_CATEGORY',
            module: 'categories',
            targetId: removed.id,
            targetLabel: removed.name,
            detail: `Xóa danh mục "${removed.name}".`,
            severity: 'warning',
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy danh mục.' });
      }
    }
  );

  router.get(
    '/brands',
    requireAdminAuth,
    requirePermission('brands', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: db.brands });
    }
  );

  router.post(
    '/brands',
    requireAdminAuth,
    requirePermission('brands', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminBrand>;
      if (!body.name?.trim()) {
        res.status(400).json({ error: 'Tên thương hiệu là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const slug = body.slug?.trim() || toSlug(body.name!);
        const item: AdminBrand = {
          id: `brand-${Date.now()}`,
          name: body.name!.trim(),
          slug,
          manufacturer: body.manufacturer?.trim() || body.name!.trim(),
          origin: body.origin?.trim() || 'Chính hãng',
          collections: Array.isArray(body.collections) ? body.collections : [],
          productGroups: Array.isArray(body.productGroups) ? body.productGroups : [],
          description: body.description?.trim() || '',
          logoUrl: isSafeMediaOrLinkUrl(body.logoUrl) ? body.logoUrl : undefined,
          isFeatured: body.isFeatured ?? false,
          sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : db.brands.length + 1,
          seo: body.seo ?? {
            seoTitle: `${body.name!.trim()} | GPA Tools`,
            metaDescription: body.description?.trim() || '',
            slug,
            canonicalUrl: `/mua-sam-theo-thuong-hieu/${slug}`,
            metaRobots: 'index,follow',
            focusKeywords: [body.name!.trim()],
            ogTitle: body.name!.trim(),
            ogDescription: body.description?.trim() || '',
            ogImage: '',
            imageAlt: body.name!.trim(),
            schemaType: 'CollectionPage',
          },
          updatedAt: new Date().toISOString(),
        };
        db.brands.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_BRAND',
          module: 'brands',
          targetId: item.id,
          targetLabel: item.name,
          detail: `Thêm thương hiệu "${item.name}".`,
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );

  router.put(
    '/brands/:id',
    requireAdminAuth,
    requirePermission('brands', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminBrand>;
      try {
        const updated = await mutateDb((db) => {
          const idx = db.brands.findIndex((b) => b.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const next: AdminBrand = {
            ...db.brands[idx],
            ...body,
            id: db.brands[idx].id,
            updatedAt: new Date().toISOString(),
          };
          db.brands[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_BRAND',
            module: 'brands',
            targetId: next.id,
            targetLabel: next.name,
            detail: `Cập nhật thương hiệu "${next.name}".`,
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy thương hiệu.' });
      }
    }
  );

  router.delete(
    '/brands/:id',
    requireAdminAuth,
    requirePermission('brands', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        await mutateDb((db) => {
          const idx = db.brands.findIndex((b) => b.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const [removed] = db.brands.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'DELETE_BRAND',
            module: 'brands',
            targetId: removed.id,
            targetLabel: removed.name,
            detail: `Xóa thương hiệu "${removed.name}".`,
            severity: 'warning',
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy thương hiệu.' });
      }
    }
  );

  // ===========================================================================
  // 5. ORDERS
  // ===========================================================================

  router.get(
    '/orders',
    requireAdminAuth,
    requirePermission('orders', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: db.orders });
    }
  );

  router.post(
    '/orders',
    requireAdminAuth,
    requirePermission('orders', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminOrder>;
      if (!body.customerName?.trim() || !body.customerPhone?.trim() || !Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: 'Thông tin khách hàng và ít nhất 1 sản phẩm là bắt buộc.' });
        return;
      }

      const created = await mutateDb((db) => {
        const now = new Date().toISOString();
        const subtotal = body.items!.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
        const discount = Number(body.discountAmount ?? 0);
        const shippingFee = Number(body.shippingFee ?? 0);
        const total = Math.max(0, subtotal - discount + shippingFee);
        const orderCode = `GPA-${Math.floor(100000 + Math.random() * 900000)}`;

        const newOrder: AdminOrder = {
          id: `ord-${Date.now()}`,
          orderCode,
          createdAt: now,
          updatedAt: now,
          customerId: body.customerId || `cust-${Date.now()}`,
          customerName: body.customerName!.trim(),
          customerPhone: body.customerPhone!.trim(),
          customerEmail: body.customerEmail?.trim(),
          shippingAddress: body.shippingAddress?.trim() || 'Nhận tại cửa hàng GPA',
          items: body.items!,
          couponCode: body.couponCode,
          discountAmount: discount,
          shippingFee,
          shippingCostByStore: Number(body.shippingCostByStore ?? 0),
          subtotal,
          total,
          paymentMethod: body.paymentMethod ?? 'cod',
          paymentStatus: body.paymentStatus ?? 'unpaid',
          orderStatus: body.orderStatus ?? 'new',
          deliveryStatus: 'Chờ xử lý',
          internalNote: body.internalNote?.trim() ?? '',
          assignedEmployeeId: req.adminUser!.id,
          history: [
            {
              id: `oh-${Date.now()}`,
              at: now,
              actorName: req.adminUser!.name,
              toStatus: body.orderStatus ?? 'new',
              note: 'Tạo đơn hàng từ hệ thống Admin',
            },
          ],
          isDemoData: true,
        };
        db.orders.unshift(newOrder);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_ORDER',
          module: 'orders',
          targetId: newOrder.id,
          targetLabel: newOrder.orderCode,
          detail: `Tạo đơn hàng mới #${newOrder.orderCode}.`,
        });
        return newOrder;
      });
      res.status(201).json({ item: created });
    }
  );

  router.patch(
    '/orders/:id/status',
    requireAdminAuth,
    requirePermission('orders', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { orderStatus, paymentStatus, deliveryStatus, note } = (req.body || {}) as {
        orderStatus?: OrderStatus;
        paymentStatus?: AdminOrder['paymentStatus'];
        deliveryStatus?: string;
        note?: string;
      };

      if (
        (orderStatus === 'refunded' || paymentStatus === 'refunded') &&
        !hasPermission(req.adminUser!.effectivePermissions, 'orders', 'approve')
      ) {
        res.status(403).json({
          error: 'Chỉ vai trò có quyền Phê duyệt (approve) mới được xác nhận hoàn tiền đơn hàng.',
        });
        return;
      }

      try {
        const updated = await mutateDb((db) => {
          const order = db.orders.find((o) => o.id === req.params.id);
          if (!order) throw new Error('NOT_FOUND');
          const prevStatus = order.orderStatus;
          const now = new Date().toISOString();

          if (orderStatus) order.orderStatus = orderStatus;
          if (paymentStatus) order.paymentStatus = paymentStatus;
          if (typeof deliveryStatus === 'string') order.deliveryStatus = deliveryStatus;
          if (orderStatus === 'refunded') {
            order.refundAmount = order.total;
            order.paymentStatus = 'refunded';
          }
          order.updatedAt = now;
          order.history.unshift({
            id: `oh-${Date.now()}`,
            at: now,
            actorName: req.adminUser!.name,
            fromStatus: prevStatus,
            toStatus: order.orderStatus,
            note: note?.trim() || 'Cập nhật trạng thái xử lý đơn hàng',
          });

          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_ORDER_STATUS',
            module: 'orders',
            targetId: order.id,
            targetLabel: order.orderCode,
            detail: `Đơn #${order.orderCode}: ${prevStatus} → ${order.orderStatus} (TT: ${order.paymentStatus}).`,
            severity: order.orderStatus === 'refunded' || order.orderStatus === 'cancelled' ? 'warning' : 'info',
          });
          return order;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      }
    }
  );

  router.patch(
    '/orders/:id/note',
    requireAdminAuth,
    requirePermission('orders', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { internalNote } = (req.body || {}) as { internalNote?: string };
      try {
        const updated = await mutateDb((db) => {
          const order = db.orders.find((o) => o.id === req.params.id);
          if (!order) throw new Error('NOT_FOUND');
          order.internalNote = (internalNote ?? '').trim();
          order.updatedAt = new Date().toISOString();
          return order;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
      }
    }
  );

  // ===========================================================================
  // 6. CUSTOMERS (PII PROTECTION)
  // ===========================================================================

  router.get(
    '/customers',
    requireAdminAuth,
    requirePermission('customers', 'view'),
    async (req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      const canSeeFullPii =
        hasPermission(req.adminUser!.effectivePermissions, 'customers', 'edit') ||
        req.adminUser!.roleId === 'accountant';

      const items = db.customers.map((c) =>
        canSeeFullPii
          ? c
          : {
              ...c,
              phone: maskPhone(c.phone),
              email: c.email ? `***@${c.email.split('@')[1] ?? '***'}` : undefined,
            }
      );
      res.json({ items, piiMasked: !canSeeFullPii });
    }
  );

  router.post(
    '/customers',
    requireAdminAuth,
    requirePermission('customers', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminCustomer>;
      if (!body.name?.trim() || !body.phone?.trim()) {
        res.status(400).json({ error: 'Họ tên và số điện thoại khách hàng là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const item: AdminCustomer = {
          id: `cust-${Date.now()}`,
          name: body.name!.trim(),
          phone: body.phone!.trim(),
          email: body.email?.trim(),
          address: body.address?.trim() || '',
          group: body.group ?? 'retail',
          companyName: body.companyName?.trim(),
          taxCode: body.taxCode?.trim(),
          totalOrders: 0,
          totalSpent: 0,
          avgOrderValue: 0,
          loyaltyPoints: 0,
          careLogs: [],
          internalNote: body.internalNote?.trim() ?? '',
          createdAt: new Date().toISOString(),
          isDemoData: true,
        };
        db.customers.unshift(item);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_CUSTOMER',
          module: 'customers',
          targetId: item.id,
          targetLabel: item.name,
          detail: `Thêm khách hàng "${item.name}".`,
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );

  router.put(
    '/customers/:id',
    requireAdminAuth,
    requirePermission('customers', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<AdminCustomer>;
      try {
        const updated = await mutateDb((db) => {
          const idx = db.customers.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const next = { ...db.customers[idx], ...body, id: db.customers[idx].id };
          db.customers[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_CUSTOMER',
            module: 'customers',
            targetId: next.id,
            targetLabel: next.name,
            detail: `Cập nhật hồ sơ khách hàng "${next.name}".`,
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
      }
    }
  );

  router.post(
    '/customers/:id/care-log',
    requireAdminAuth,
    requirePermission('customers', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { channel, summary } = (req.body || {}) as {
        channel?: 'phone' | 'zalo' | 'email' | 'store';
        summary?: string;
      };
      if (!summary?.trim()) {
        res.status(400).json({ error: 'Vui lòng nhập nội dung chăm sóc khách hàng.' });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const customer = db.customers.find((c) => c.id === req.params.id);
          if (!customer) throw new Error('NOT_FOUND');
          customer.careLogs.unshift({
            id: `care-${Date.now()}`,
            at: new Date().toISOString(),
            staffName: req.adminUser!.name,
            channel: channel ?? 'phone',
            summary: summary.trim(),
          });
          return customer;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
      }
    }
  );

  // ===========================================================================
  // 7. INVENTORY
  // ===========================================================================

  router.get(
    '/inventory',
    requireAdminAuth,
    requirePermission('inventory', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({
        products: db.products,
        suppliers: db.suppliers,
        slips: db.inventorySlips,
      });
    }
  );

  router.post(
    '/inventory/slips',
    requireAdminAuth,
    requirePermission('inventory', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { type, productId, quantity, unitCost, supplierId, reason } = (req.body || {}) as {
        type?: InventoryMovementType;
        productId?: string;
        quantity?: number;
        unitCost?: number | null;
        supplierId?: string;
        reason?: string;
      };

      if (!type || !productId || typeof quantity !== 'number' || Number.isNaN(quantity)) {
        res.status(400).json({ error: 'Loại phiếu, sản phẩm và số lượng hợp lệ là bắt buộc.' });
        return;
      }
      if (!reason || reason.trim().length < 3) {
        res.status(400).json({ error: 'Bắt buộc ghi rõ lý do điều chỉnh / nhập xuất kho.' });
        return;
      }

      try {
        const result = await mutateDb((db) => {
          const product = db.products.find((p) => p.id === productId);
          if (!product) throw new Error('PRODUCT_NOT_FOUND');

          const previousStock = product.stockQuantity;
          let newStock = previousStock;
          let quantityChange = quantity;

          if (type === 'stock_in') {
            quantityChange = Math.abs(quantity);
            newStock = previousStock + quantityChange;
          } else if (type === 'stock_out') {
            quantityChange = -Math.abs(quantity);
            newStock = Math.max(0, previousStock + quantityChange);
          } else if (type === 'stocktake') {
            newStock = Math.max(0, quantity);
            quantityChange = newStock - previousStock;
          } else {
            newStock = Math.max(0, previousStock + quantity);
            quantityChange = newStock - previousStock;
          }

          product.stockQuantity = newStock;
          if (typeof unitCost === 'number' && unitCost >= 0 && type === 'stock_in') {
            product.costPrice = unitCost;
          }
          product.updatedAt = new Date().toISOString();

          const supplier = supplierId ? db.suppliers.find((s) => s.id === supplierId) : undefined;
          const prefix =
            type === 'stock_in' ? 'PN' : type === 'stock_out' ? 'PX' : type === 'stocktake' ? 'KK' : 'DC';

          const slip = {
            id: `slip-${Date.now()}`,
            slipCode: `${prefix}-${Date.now().toString().slice(-6)}`,
            type,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            quantityChange,
            previousStock,
            newStock,
            unitCost: typeof unitCost === 'number' ? unitCost : product.costPrice,
            supplierId: supplier?.id,
            supplierName: supplier?.name,
            reason: reason.trim(),
            performedBy: req.adminUser!.name,
            performedAt: new Date().toISOString(),
            isDemoData: false,
          };

          db.inventorySlips.unshift(slip);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: `INVENTORY_${type.toUpperCase()}`,
            module: 'inventory',
            targetId: product.id,
            targetLabel: product.sku,
            detail: `${slip.slipCode}: ${product.sku} tồn ${previousStock} → ${newStock} (${reason.trim()}).`,
            severity: type === 'adjustment' || type === 'stocktake' ? 'warning' : 'info',
          });

          return { slip, product };
        });

        res.status(201).json(result);
      } catch {
        res.status(404).json({ error: 'Không tìm thấy sản phẩm trong kho.' });
      }
    }
  );

  router.post(
    '/inventory/suppliers',
    requireAdminAuth,
    requirePermission('inventory', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { name, contactName, phone, email, address, note } = (req.body || {}) as {
        name?: string;
        contactName?: string;
        phone?: string;
        email?: string;
        address?: string;
        note?: string;
      };
      if (!name?.trim() || !phone?.trim()) {
        res.status(400).json({ error: 'Tên nhà cung cấp và số điện thoại là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const sup = {
          id: `sup-${Date.now()}`,
          name: name.trim(),
          contactName: contactName?.trim() || name.trim(),
          phone: phone.trim(),
          email: email?.trim(),
          address: address?.trim() || '',
          note: note?.trim(),
        };
        db.suppliers.unshift(sup);
        return sup;
      });
      res.status(201).json({ item: created });
    }
  );

  // ===========================================================================
  // 8. PROMOTIONS & REVIEWS
  // ===========================================================================

  router.get(
    '/promotions',
    requireAdminAuth,
    requirePermission('promotions', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({
        coupons: db.coupons,
        campaigns: db.campaigns,
        reviews: db.reviews,
      });
    }
  );

  router.post(
    '/promotions/coupons',
    requireAdminAuth,
    requirePermission('promotions', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as {
        code?: string;
        name?: string;
        discountType?: 'percent' | 'fixed';
        discountValue?: number;
        minOrderValue?: number;
        usageLimit?: number;
        scope?: 'all' | 'product' | 'category' | 'brand';
        targetIds?: string[];
        startAt?: string;
        endAt?: string;
      };
      if (!body.code?.trim() || !body.name?.trim() || typeof body.discountValue !== 'number' || body.discountValue <= 0) {
        res.status(400).json({ error: 'Mã giảm giá, tên chương trình và mức giảm hợp lệ là bắt buộc.' });
        return;
      }
      try {
        const created = await mutateDb((db) => {
          const code = body.code!.trim().toUpperCase();
          if (db.coupons.some((c) => c.code === code)) throw new Error('DUP_CODE');
          const item = {
            id: `cp-${Date.now()}`,
            code,
            name: body.name!.trim(),
            discountType: body.discountType ?? 'fixed',
            discountValue: body.discountValue!,
            minOrderValue: Math.max(0, Number(body.minOrderValue ?? 0)),
            usageLimit: Math.max(1, Number(body.usageLimit ?? 100)),
            usedCount: 0,
            scope: body.scope ?? 'all',
            targetIds: Array.isArray(body.targetIds) ? body.targetIds : [],
            startAt: body.startAt || new Date().toISOString(),
            endAt: body.endAt || new Date(Date.now() + 30 * 86400_000).toISOString(),
            isActive: true,
            isDemoData: false,
          };
          db.coupons.unshift(item);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'CREATE_COUPON',
            module: 'promotions',
            targetId: item.id,
            targetLabel: item.code,
            detail: `Tạo mã giảm giá ${item.code}.`,
          });
          return item;
        });
        res.status(201).json({ item: created });
      } catch {
        res.status(409).json({ error: 'Mã giảm giá đã tồn tại.' });
      }
    }
  );

  router.patch(
    '/promotions/coupons/:id',
    requireAdminAuth,
    requirePermission('promotions', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      try {
        const updated = await mutateDb((db) => {
          const c = db.coupons.find((cp) => cp.id === req.params.id);
          if (!c) throw new Error('NOT_FOUND');
          if (typeof req.body?.isActive === 'boolean') c.isActive = req.body.isActive;
          return c;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
      }
    }
  );

  router.delete(
    '/promotions/coupons/:id',
    requireAdminAuth,
    requirePermission('promotions', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      await mutateDb((db) => {
        db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );

  router.post(
    '/promotions/campaigns',
    requireAdminAuth,
    requirePermission('promotions', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { name, bannerTitle, scopeLabel, startAt, endAt } = (req.body || {}) as {
        name?: string;
        bannerTitle?: string;
        scopeLabel?: string;
        startAt?: string;
        endAt?: string;
      };
      if (!name?.trim() || !bannerTitle?.trim()) {
        res.status(400).json({ error: 'Tên chiến dịch và tiêu đề banner là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const item = {
          id: `cmp-${Date.now()}`,
          name: name.trim(),
          bannerTitle: bannerTitle.trim(),
          scopeLabel: scopeLabel?.trim() || 'Toàn cửa hàng',
          startAt: startAt || new Date().toISOString(),
          endAt: endAt || new Date(Date.now() + 14 * 86400_000).toISOString(),
          isActive: true,
          isDemoData: false,
        };
        db.campaigns.unshift(item);
        return item;
      });
      res.status(201).json({ item: created });
    }
  );

  router.patch(
    '/promotions/reviews/:id',
    requireAdminAuth,
    requirePermission('promotions', 'approve'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { status } = (req.body || {}) as { status?: 'pending' | 'approved' | 'hidden' };
      if (!status || !['pending', 'approved', 'hidden'].includes(status)) {
        res.status(400).json({ error: 'Trạng thái đánh giá không hợp lệ.' });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const rev = db.reviews.find((r) => r.id === req.params.id);
          if (!rev) throw new Error('NOT_FOUND');
          rev.status = status;
          return rev;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy đánh giá.' });
      }
    }
  );

  // ===========================================================================
  // 9. WEBSITE CONTENT MANAGEMENT (STRICT ANTI-SCRIPT SANITIZATION)
  // ===========================================================================

  router.get(
    '/content',
    requireAdminAuth,
    requirePermission('content', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: [...db.contentBlocks].sort((a, b) => a.sortOrder - b.sortOrder) });
    }
  );

  router.post(
    '/content',
    requireAdminAuth,
    requirePermission('content', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<WebsiteContentBlock>;
      if (!body.title?.trim() || !body.type) {
        res.status(400).json({ error: 'Loại khối nội dung và tiêu đề là bắt buộc.' });
        return;
      }
      if (
        containsUnsafeScript(body.title) ||
        containsUnsafeScript(body.summary) ||
        containsUnsafeScript(body.bodyText) ||
        !isSafeMediaOrLinkUrl(body.linkUrl) ||
        !isSafeMediaOrLinkUrl(body.imageUrl)
      ) {
        res.status(400).json({
          error: 'Nội dung chứa mã kịch bản (<script> / javascript:) hoặc liên kết không được phép.',
        });
        return;
      }

      const created = await mutateDb((db) => {
        const item: WebsiteContentBlock = {
          id: `cnt-${Date.now()}`,
          type: body.type!,
          title: body.title!.trim(),
          position: body.position?.trim() || 'Trang chủ',
          sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : db.contentBlocks.length + 1,
          isVisible: body.isVisible ?? true,
          startAt: body.startAt,
          endAt: body.endAt,
          summary: body.summary?.trim() || '',
          bodyText: body.bodyText?.trim() || '',
          linkUrl: body.linkUrl?.trim(),
          imageUrl: body.imageUrl?.trim(),
          ctaLabel: body.ctaLabel?.trim(),
          updatedAt: new Date().toISOString(),
          updatedBy: req.adminUser!.name,
        };
        db.contentBlocks.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_CONTENT_BLOCK',
          module: 'content',
          targetId: item.id,
          targetLabel: item.title,
          detail: `Thêm khối nội dung "${item.title}" (${item.type}).`,
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );

  router.put(
    '/content/:id',
    requireAdminAuth,
    requirePermission('content', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Partial<WebsiteContentBlock>;
      if (
        containsUnsafeScript(body.title) ||
        containsUnsafeScript(body.summary) ||
        containsUnsafeScript(body.bodyText) ||
        !isSafeMediaOrLinkUrl(body.linkUrl) ||
        !isSafeMediaOrLinkUrl(body.imageUrl)
      ) {
        res.status(400).json({
          error: 'Nội dung chứa mã kịch bản (<script> / javascript:) hoặc liên kết không được phép.',
        });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.contentBlocks.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const next: WebsiteContentBlock = {
            ...db.contentBlocks[idx],
            ...body,
            id: db.contentBlocks[idx].id,
            updatedAt: new Date().toISOString(),
            updatedBy: req.adminUser!.name,
          };
          db.contentBlocks[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_CONTENT_BLOCK',
            module: 'content',
            targetId: next.id,
            targetLabel: next.title,
            detail: `Cập nhật nội dung "${next.title}".`,
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy khối nội dung.' });
      }
    }
  );

  router.delete(
    '/content/:id',
    requireAdminAuth,
    requirePermission('content', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      await mutateDb((db) => {
        db.contentBlocks = db.contentBlocks.filter((c) => c.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );

  // ===========================================================================
  // 10. SEO MANAGEMENT & AUDIT
  // ===========================================================================

  router.get(
    '/seo',
    requireAdminAuth,
    requirePermission('seo', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      // Kiểm tra tự động các lỗi SEO thực tế trên dữ liệu sản phẩm và danh mục
      const titleMap = new Map<string, string[]>();
      const duplicateTitles: { title: string; targets: string[] }[] = [];
      const missingDescriptions: { id: string; name: string; type: string }[] = [];
      const missingImageAlt: { id: string; name: string }[] = [];
      const invalidSlugs: { id: string; name: string; slug: string }[] = [];

      for (const p of db.products) {
        const t = p.seo.seoTitle.trim();
        if (t) {
          const list = titleMap.get(t) ?? [];
          list.push(p.sku);
          titleMap.set(t, list);
        }
        if (!p.seo.metaDescription.trim()) {
          missingDescriptions.push({ id: p.id, name: p.name, type: 'Sản phẩm' });
        }
        if (p.imageUrl && !p.seo.imageAlt.trim()) {
          missingImageAlt.push({ id: p.id, name: p.name });
        }
        if (!/^[a-z0-9-]+$/.test(p.slug)) {
          invalidSlugs.push({ id: p.id, name: p.name, slug: p.slug });
        }
      }

      for (const [title, targets] of titleMap.entries()) {
        if (targets.length > 1) {
          duplicateTitles.push({ title, targets });
        }
      }

      res.json({
        config: db.seoConfig,
        redirects: db.seoRedirects,
        audit: {
          duplicateTitles,
          missingDescriptions,
          missingImageAlt,
          invalidSlugs,
          totalIndexedPages: db.products.length + db.categories.length + db.brands.length,
        },
      });
    }
  );

  router.put(
    '/seo/config',
    requireAdminAuth,
    requirePermission('seo', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const updated = await mutateDb((db) => {
        db.seoConfig = {
          ...db.seoConfig,
          ...req.body,
          lastSitemapGeneratedAt: new Date().toISOString(),
        };
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'UPDATE_SEO_CONFIG',
          module: 'seo',
          detail: 'Cập nhật cấu hình SEO tổng thể, robots.txt & sitemap.',
        });
        return db.seoConfig;
      });
      res.json({ config: updated });
    }
  );

  router.post(
    '/seo/redirects',
    requireAdminAuth,
    requirePermission('seo', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { fromPath, toPath, statusCode } = (req.body || {}) as Partial<SeoRedirectRule>;
      if (!fromPath?.startsWith('/') || !toPath?.startsWith('/')) {
        res.status(400).json({ error: 'Đường dẫn nguồn và đích phải bắt đầu bằng ký tự "/".' });
        return;
      }
      const created = await mutateDb((db) => {
        const rule: SeoRedirectRule = {
          id: `red-${Date.now()}`,
          fromPath: fromPath.trim(),
          toPath: toPath.trim(),
          statusCode: statusCode === 302 ? 302 : 301,
          isActive: true,
          createdAt: new Date().toISOString(),
        };
        db.seoRedirects.unshift(rule);
        return rule;
      });
      res.status(201).json({ item: created });
    }
  );

  router.delete(
    '/seo/redirects/:id',
    requireAdminAuth,
    requirePermission('seo', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      await mutateDb((db) => {
        db.seoRedirects = db.seoRedirects.filter((r) => r.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );

  // ===========================================================================
  // 11. FINANCE, ACCOUNTING & REPORTS
  // ===========================================================================

  router.get(
    '/finance',
    requireAdminAuth,
    requirePermission('finance', 'view'),
    async (req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      const range = typeof req.query.range === 'string' ? req.query.range : '30d';
      const from = typeof req.query.from === 'string' ? req.query.from : undefined;
      const to = typeof req.query.to === 'string' ? req.query.to : undefined;

      const summary = computeFinanceAndDashboard(db, range, from, to);

      const paymentBreakdown = (['cash', 'bank_transfer', 'cod', 'gateway'] as const).map((method) => {
        const matching = summary.ordersInRange.filter((o) => o.paymentMethod === method);
        return {
          method,
          count: matching.length,
          paidAmount: matching
            .filter((o) => o.paymentStatus === 'paid')
            .reduce((s, o) => s + o.total, 0),
          pendingAmount: matching
            .filter((o) => o.paymentStatus === 'unpaid' || o.paymentStatus === 'pending_reconcile')
            .reduce((s, o) => s + o.total, 0),
          refundedAmount: matching
            .filter((o) => o.paymentStatus === 'refunded')
            .reduce((s, o) => s + (o.refundAmount ?? o.total), 0),
        };
      });

      res.json({
        summary,
        paymentBreakdown,
        expenses: db.expenses,
      });
    }
  );

  router.post(
    '/finance/expenses',
    requireAdminAuth,
    requirePermission('finance', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { date, category, title, amount, note } = (req.body || {}) as {
        date?: string;
        category?: 'ads' | 'operating' | 'shipping_support' | 'other';
        title?: string;
        amount?: number;
        note?: string;
      };
      if (!title?.trim() || typeof amount !== 'number' || amount < 0) {
        res.status(400).json({ error: 'Tên khoản chi và số tiền hợp lệ là bắt buộc.' });
        return;
      }
      const created = await mutateDb((db) => {
        const entry = {
          id: `exp-${Date.now()}`,
          date: date || new Date().toISOString(),
          category: category ?? 'operating',
          title: title.trim(),
          amount,
          note: note?.trim(),
          createdBy: req.adminUser!.name,
          isDemoData: false,
        };
        db.expenses.unshift(entry);
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'CREATE_EXPENSE',
          module: 'finance',
          targetId: entry.id,
          targetLabel: entry.title,
          detail: `Ghi nhận chi phí "${entry.title}" (${entry.amount}đ).`,
        });
        return entry;
      });
      res.status(201).json({ item: created });
    }
  );

  router.delete(
    '/finance/expenses/:id',
    requireAdminAuth,
    requirePermission('finance', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      await mutateDb((db) => {
        db.expenses = db.expenses.filter((e) => e.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );

  router.get(
    '/reports',
    requireAdminAuth,
    requirePermission('reports', 'view'),
    async (req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      const range = typeof req.query.range === 'string' ? req.query.range : '30d';
      const financeSummary = computeFinanceAndDashboard(db, range);

      const employeeStats = db.employees.map((e) => {
        const handledOrders = db.orders.filter((o) => o.assignedEmployeeId === e.id);
        return {
          id: e.id,
          name: e.name,
          roleId: e.roleId,
          ordersHandled: handledOrders.length,
          revenueHandled: handledOrders
            .filter((o) => o.orderStatus !== 'cancelled')
            .reduce((s, o) => s + o.total, 0),
        };
      });

      const inventoryValuation = db.products.reduce(
        (acc, p) => {
          acc.totalUnits += p.stockQuantity;
          acc.retailValue += p.stockQuantity * p.price;
          if (p.costPrice !== null) {
            acc.costValue += p.stockQuantity * p.costPrice;
          } else {
            acc.missingCostSkus += 1;
          }
          return acc;
        },
        { totalUnits: 0, retailValue: 0, costValue: 0, missingCostSkus: 0 }
      );

      res.json({
        financeSummary,
        employeeStats,
        inventoryValuation,
        topCustomers: [...db.customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 10),
        topSellingProducts: [...db.products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 10),
      });
    }
  );

  // ===========================================================================
  // 12. ANALYTICS & TRAFFIC (HONEST INTEGRATION STATUS)
  // ===========================================================================

  router.get(
    '/analytics',
    requireAdminAuth,
    requirePermission('analytics', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      const isConnected = db.analyticsConfig.ga4Connected;

      res.json({
        config: db.analyticsConfig,
        snapshot: {
          isConnected,
          dataSourceLabel: isConnected
            ? `Đã cấu hình GA4 (${db.analyticsConfig.ga4MeasurementId}) — cần kết nối Google Analytics Data API phía server để lấy số liệu thực tế.`
            : 'Chưa kết nối Google Analytics 4 / Search Console — không tạo số lượt truy cập giả.',
          visits: 0,
          uniqueUsers: 0,
          sessions: 0,
          pageViews: 0,
          bounceRatePercent: null,
          avgEngagementSeconds: 0,
          searchEvents: 0,
          addToCartEvents: 0,
          beginCheckoutEvents: 0,
          purchaseEvents: db.orders.filter((o) => o.orderStatus !== 'cancelled').length,
          topPages: [],
          trafficSources: [],
          devices: [],
          browsers: [],
          regions: [],
        },
      });
    }
  );

  router.put(
    '/analytics/config',
    requireAdminAuth,
    requirePermission('analytics', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { ga4MeasurementId, gtmContainerId, gscConnected } = (req.body || {}) as {
        ga4MeasurementId?: string;
        gtmContainerId?: string;
        gscConnected?: boolean;
      };
      const updated = await mutateDb((db) => {
        const ga4Id = (ga4MeasurementId ?? '').trim();
        const gtmId = (gtmContainerId ?? '').trim();
        db.analyticsConfig = {
          ga4MeasurementId: ga4Id,
          ga4Connected: Boolean(ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)),
          gtmContainerId: gtmId,
          gtmConnected: Boolean(gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId)),
          gscConnected: Boolean(gscConnected),
        };
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'UPDATE_ANALYTICS_CONFIG',
          module: 'analytics',
          detail: 'Cập nhật cấu hình GA4 / GTM / Search Console.',
        });
        return db.analyticsConfig;
      });
      res.json({ config: updated });
    }
  );

  // ===========================================================================
  // 13. EMPLOYEES & RBAC
  // ===========================================================================

  router.get(
    '/employees',
    requireAdminAuth,
    requirePermission('employees', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({
        items: db.employees.map(sanitizeEmployee),
        modules: ADMIN_MODULE_LABELS,
        actions: ALL_PERMISSION_ACTIONS,
      });
    }
  );

  router.post(
    '/employees',
    requireAdminAuth,
    requirePermission('employees', 'create'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { name, email, phone, roleId, password, customPermissions } = (req.body || {}) as {
        name?: string;
        email?: string;
        phone?: string;
        roleId?: AdminRoleId;
        password?: string;
        customPermissions?: AdminEmployee['customPermissions'];
      };

      if (!name?.trim() || !email?.trim() || !roleId || !password || password.length < 8) {
        res.status(400).json({
          error: 'Họ tên, email, vai trò và mật khẩu tối thiểu 8 ký tự là bắt buộc.',
        });
        return;
      }

      if (roleId === 'super_admin' && req.adminUser!.roleId !== 'super_admin') {
        res.status(403).json({ error: 'Chỉ Super Admin mới được phép tạo tài khoản Super Admin.' });
        return;
      }

      try {
        const created = await mutateDb((db) => {
          const lowerEmail = email.trim().toLowerCase();
          if (db.employees.some((e) => e.email.toLowerCase() === lowerEmail)) {
            throw new Error('DUP_EMAIL');
          }
          const emp: AdminEmployee & { passwordHash: string } = {
            id: `emp-${Date.now()}`,
            name: name.trim(),
            email: lowerEmail,
            phone: phone?.trim() || '',
            roleId,
            customPermissions,
            isActive: true,
            createdAt: new Date().toISOString(),
            passwordHash: hashPassword(password),
          };
          db.employees.push(emp);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'CREATE_EMPLOYEE',
            module: 'employees',
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `Tạo tài khoản nhân viên "${emp.name}" với vai trò ${emp.roleId}.`,
            severity: 'warning',
          });
          return sanitizeEmployee(emp);
        });
        res.status(201).json({ item: created });
      } catch {
        res.status(409).json({ error: 'Email nhân viên đã tồn tại.' });
      }
    }
  );

  router.put(
    '/employees/:id',
    requireAdminAuth,
    requirePermission('employees', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { name, phone, roleId, isActive, customPermissions } = (req.body || {}) as Partial<AdminEmployee>;
      if (roleId === 'super_admin' && req.adminUser!.roleId !== 'super_admin') {
        res.status(403).json({ error: 'Chỉ Super Admin mới được phép gán vai trò Super Admin.' });
        return;
      }

      try {
        const updated = await mutateDb((db) => {
          const emp = db.employees.find((e) => e.id === req.params.id);
          if (!emp) throw new Error('NOT_FOUND');
          if (name?.trim()) emp.name = name.trim();
          if (typeof phone === 'string') emp.phone = phone.trim();
          if (roleId) emp.roleId = roleId;
          if (typeof isActive === 'boolean') emp.isActive = isActive;
          if (customPermissions !== undefined) emp.customPermissions = customPermissions;

          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'UPDATE_EMPLOYEE_RBAC',
            module: 'employees',
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `Cập nhật quyền/trạng thái nhân viên "${emp.name}" (Role: ${emp.roleId}, Active: ${emp.isActive}).`,
            severity: 'warning',
          });
          return sanitizeEmployee(emp);
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy nhân viên.' });
      }
    }
  );

  router.patch(
    '/employees/:id/password',
    requireAdminAuth,
    requirePermission('employees', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const { newPassword } = (req.body || {}) as { newPassword?: string };
      if (!newPassword || newPassword.length < 8) {
        res.status(400).json({ error: 'Mật khẩu mới phải có tối thiểu 8 ký tự.' });
        return;
      }
      try {
        await mutateDb((db) => {
          const emp = db.employees.find((e) => e.id === req.params.id);
          if (!emp) throw new Error('NOT_FOUND');
          emp.passwordHash = hashPassword(newPassword);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'RESET_EMPLOYEE_PASSWORD',
            module: 'employees',
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `Đặt lại mật khẩu cho nhân viên "${emp.name}".`,
            severity: 'critical',
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy nhân viên.' });
      }
    }
  );

  router.delete(
    '/employees/:id',
    requireAdminAuth,
    requirePermission('employees', 'delete'),
    async (req: AdminAuthedRequest, res: Response) => {
      if (req.params.id === req.adminUser!.id) {
        res.status(400).json({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
        return;
      }
      try {
        await mutateDb((db) => {
          const idx = db.employees.findIndex((e) => e.id === req.params.id);
          if (idx === -1) throw new Error('NOT_FOUND');
          const [removed] = db.employees.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser!.id,
            actorName: req.adminUser!.name,
            actorRole: req.adminUser!.roleId,
            action: 'DELETE_EMPLOYEE',
            module: 'employees',
            targetId: removed.id,
            targetLabel: removed.email,
            detail: `Xóa tài khoản nhân viên "${removed.name}".`,
            severity: 'critical',
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: 'Không tìm thấy nhân viên.' });
      }
    }
  );

  // ===========================================================================
  // 14. ACTIVITY LOGS, SETTINGS & BACKUP/RESTORE
  // ===========================================================================

  router.get(
    '/activity-logs',
    requireAdminAuth,
    requirePermission('activity_logs', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ items: db.activityLogs });
    }
  );

  router.get(
    '/settings',
    requireAdminAuth,
    requirePermission('settings', 'view'),
    async (_req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      res.json({ settings: db.settings });
    }
  );

  router.put(
    '/settings',
    requireAdminAuth,
    requirePermission('settings', 'edit'),
    async (req: AdminAuthedRequest, res: Response) => {
      const body = (req.body || {}) as Record<string, unknown>;
      if (
        typeof body.logoUrl === 'string' &&
        !isSafeMediaOrLinkUrl(body.logoUrl)
      ) {
        res.status(400).json({ error: 'Đường dẫn logo không hợp lệ.' });
        return;
      }
      const updated = await mutateDb((db) => {
        db.settings = {
          ...db.settings,
          ...body,
          updatedAt: new Date().toISOString(),
        };
        appendActivityLog(db, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'UPDATE_SETTINGS',
          module: 'settings',
          detail: 'Cập nhật cài đặt cấu hình hệ thống cửa hàng.',
          severity: 'warning',
        });
        return db.settings;
      });
      res.json({ settings: updated });
    }
  );

  router.get(
    '/system/backup',
    requireAdminAuth,
    requirePermission('activity_logs', 'export'),
    async (req: AdminAuthedRequest, res: Response) => {
      const db = await getDb();
      // Loại bỏ passwordHash khỏi file backup tải về để bảo mật
      const safeSnapshot = {
        ...db,
        employees: db.employees.map(sanitizeEmployee),
      };
      await mutateDb((draft) => {
        appendActivityLog(draft, {
          actorId: req.adminUser!.id,
          actorName: req.adminUser!.name,
          actorRole: req.adminUser!.roleId,
          action: 'EXPORT_BACKUP',
          module: 'activity_logs',
          detail: 'Xuất bản sao lưu dữ liệu hệ thống (đã loại bỏ thông tin mật khẩu).',
          severity: 'warning',
        });
      });
      res.json({ exportedAt: new Date().toISOString(), snapshot: safeSnapshot });
    }
  );

  router.post(
    '/system/restore',
    requireAdminAuth,
    requirePermission('settings', 'approve'),
    async (req: AdminAuthedRequest, res: Response) => {
      if (req.adminUser!.roleId !== 'super_admin' && req.adminUser!.roleId !== 'store_owner') {
        res.status(403).json({
          error: 'Chỉ Super Admin hoặc Chủ cửa hàng mới được phép khôi phục dữ liệu.',
        });
        return;
      }
      const snapshot = (req.body || {}).snapshot as Partial<AdminDatabaseSchema> | undefined;
      if (!snapshot || !Array.isArray(snapshot.products) || !Array.isArray(snapshot.orders)) {
        res.status(400).json({ error: 'Tệp sao lưu không đúng định dạng cấu trúc GPA Admin.' });
        return;
      }

      const currentDb = await getDb();
      // Giữ nguyên danh sách tài khoản kèm passwordHash hiện tại để không bị mất quyền đăng nhập
      const merged: AdminDatabaseSchema = {
        ...currentDb,
        products: snapshot.products,
        categories: Array.isArray(snapshot.categories) ? snapshot.categories : currentDb.categories,
        brands: Array.isArray(snapshot.brands) ? snapshot.brands : currentDb.brands,
        orders: snapshot.orders,
        customers: Array.isArray(snapshot.customers) ? snapshot.customers : currentDb.customers,
        suppliers: Array.isArray(snapshot.suppliers) ? snapshot.suppliers : currentDb.suppliers,
        inventorySlips: Array.isArray(snapshot.inventorySlips)
          ? snapshot.inventorySlips
          : currentDb.inventorySlips,
        coupons: Array.isArray(snapshot.coupons) ? snapshot.coupons : currentDb.coupons,
        campaigns: Array.isArray(snapshot.campaigns) ? snapshot.campaigns : currentDb.campaigns,
        reviews: Array.isArray(snapshot.reviews) ? snapshot.reviews : currentDb.reviews,
        contentBlocks: Array.isArray(snapshot.contentBlocks)
          ? snapshot.contentBlocks
          : currentDb.contentBlocks,
        seoConfig: snapshot.seoConfig ?? currentDb.seoConfig,
        seoRedirects: Array.isArray(snapshot.seoRedirects)
          ? snapshot.seoRedirects
          : currentDb.seoRedirects,
        expenses: Array.isArray(snapshot.expenses) ? snapshot.expenses : currentDb.expenses,
        settings: snapshot.settings ?? currentDb.settings,
      };
      appendActivityLog(merged, {
        actorId: req.adminUser!.id,
        actorName: req.adminUser!.name,
        actorRole: req.adminUser!.roleId,
        action: 'RESTORE_BACKUP',
        module: 'activity_logs',
        detail: 'Khôi phục dữ liệu danh mục/đơn hàng/kho từ bản sao lưu JSON.',
        severity: 'critical',
      });
      await restoreDbFromBackup(merged);
      res.json({ ok: true });
    }
  );

  return router;
}
