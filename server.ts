import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  canAddResourceByTariff,
  calculateCartTotals,
  computeShiftZReport,
  normalizePaymentSplit,
  TARIFF_PLANS,
  validateCheckoutStock,
  type PaymentMethod,
  type Product,
  type SaleLineItem,
  type SaleReceipt,
  type StaffUserPublic,
  type TariffPlanId,
  type UserRole,
} from './src/shared/posLogic';
import {
  createAuthMiddleware,
  hashPassword,
  requirePermission,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth';
import { createId, loadDatabase, mutateDatabase, type StoredStaffUser } from './server/store';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function sanitizeUser(u: StoredStaffUser): StaffUserPublic {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    branchId: u.branchId,
    active: u.active,
    createdAt: u.createdAt,
  };
}

function isValidRole(role: unknown): role is UserRole {
  return role === 'owner' || role === 'manager' || role === 'cashier' || role === 'warehouse';
}

function isSafeString(val: unknown, min = 1, max = 140): val is string {
  return typeof val === 'string' && val.trim().length >= min && val.trim().length <= max;
}

function isPositiveFinite(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function isNonNegativeFinite(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0;
}

async function ensureEnvRoleAccountsIfEmpty() {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (!envPasscode || envPasscode.length === 0) return;
  const current = loadDatabase();
  if (current.users.length > 0) return;

  await mutateDatabase((db) => {
    if (db.users.length > 0) return;
    const now = new Date().toISOString();
    const defaultBranchId = db.branches[0]?.id ?? 'br-chilonzor';
    const presets: { id: string; username: string; fullName: string; role: UserRole }[] = [
      { id: 'usr-env-owner', username: 'owner', fullName: 'Tizim Egasi', role: 'owner' },
      { id: 'usr-env-manager', username: 'menejer', fullName: 'Sardor Alimov', role: 'manager' },
      { id: 'usr-env-cashier', username: 'kassir', fullName: 'Madina Rustamova', role: 'cashier' },
      { id: 'usr-env-warehouse', username: 'omborchi', fullName: 'Bekzod Tursunov', role: 'warehouse' },
    ];
    for (const preset of presets) {
      db.users.push({
        id: preset.id,
        username: preset.username,
        fullName: preset.fullName,
        role: preset.role,
        branchId: defaultBranchId,
        passwordHash: hashPassword(envPasscode),
        active: true,
        createdAt: now,
      });
    }
    db.ownerClaimed = true;
    db.auditLogs.unshift({
      id: createId('aud'),
      actorId: 'system',
      actorName: 'Sistema',
      actorRole: 'owner',
      action: 'ROLES_INITIALIZED',
      target: 'owner, menejer, kassir, omborchi',
      details: 'Barcha 4 rol uchun boshlang‘ich hisoblar xavfsiz xesh bilan yaratildi',
      createdAt: now,
    });
  });
}

async function startServer() {
  loadDatabase();
  await ensureEnvRoleAccountsIfEmpty();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  const loginAttempts = new Map<string, { count: number; resetAt: number }>();
  function checkRateLimit(key: string): boolean {
    const now = Date.now();
    const record = loginAttempts.get(key);
    if (!record || now > record.resetAt) {
      loginAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return true;
    }
    if (record.count >= 25) {
      return false;
    }
    record.count += 1;
    return true;
  }

  const requireAuth = createAuthMiddleware((uid) => {
    const db = loadDatabase();
    return db.users.find((u) => u.id === uid);
  });

  // Public auth status endpoint (never reveals sensitive secrets)
  app.get('/api/auth/status', (_req, res) => {
    const db = loadDatabase();
    const envPasscodeSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const hasOwnerUser = db.users.some((u) => u.role === 'owner' && u.active);
    res.json({
      needsBootstrap: !db.ownerClaimed && !envPasscodeSet && !hasOwnerUser,
      businessName: db.businessName,
      envPasscodeConfigured: envPasscodeSet,
    });
  });

  // One-time First-Run Owner Claim / Bootstrap
  app.post('/api/auth/bootstrap', async (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode && envPasscode.length > 0) {
      res.status(403).json({ error: 'Serverda ADMIN_PASSCODE sozlangan. Oddiy kirish oynasidan foydalaning.' });
      return;
    }

    const { fullName, username, password, businessName, createRoleAccounts } = req.body ?? {};
    if (!isSafeString(fullName, 2, 80) || !isSafeString(username, 3, 40) || !isSafeString(password, 6, 100)) {
      res.status(400).json({ error: 'Ism (kamida 2 belgi), login (kamida 3 belgi) va parol (kamida 6 belgi) to‘liq kiritilishi shart.' });
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      res.status(400).json({ error: 'Login faqat lotin harflari, raqamlar va . _ - belgilaridan iborat bo‘lishi kerak.' });
      return;
    }

    try {
      const outcome = await mutateDatabase((db) => {
        if (db.ownerClaimed || db.users.some((u) => u.role === 'owner')) {
          return { conflict: true as const };
        }
        const now = new Date().toISOString();
        const defaultBranchId = db.branches[0]?.id ?? 'br-chilonzor';
        if (isSafeString(businessName, 2, 80)) {
          db.businessName = businessName.trim();
        }
        const passwordHash = hashPassword(password);
        const ownerUser: StoredStaffUser = {
          id: createId('usr'),
          username: cleanUsername,
          fullName: fullName.trim(),
          role: 'owner',
          branchId: defaultBranchId,
          passwordHash,
          active: true,
          createdAt: now,
        };
        db.users.push(ownerUser);

        if (createRoleAccounts === true) {
          const presets: { username: string; fullName: string; role: UserRole }[] = [
            { username: 'menejer', fullName: 'Sardor Alimov (Menejer)', role: 'manager' },
            { username: 'kassir', fullName: 'Madina Rustamova (Kassir)', role: 'cashier' },
            { username: 'omborchi', fullName: 'Bekzod Tursunov (Omborchi)', role: 'warehouse' },
          ];
          for (const preset of presets) {
            if (preset.username !== cleanUsername && !db.users.some((u) => u.username === preset.username)) {
              db.users.push({
                id: createId('usr'),
                username: preset.username,
                fullName: preset.fullName,
                role: preset.role,
                branchId: defaultBranchId,
                passwordHash,
                active: true,
                createdAt: now,
              });
            }
          }
        }

        db.ownerClaimed = true;
        db.auditLogs.unshift({
          id: createId('aud'),
          actorId: ownerUser.id,
          actorName: ownerUser.fullName,
          actorRole: 'owner',
          action: 'OWNER_CLAIMED',
          target: ownerUser.username,
          details: createRoleAccounts
            ? 'Tizim egasi va rollar (menejer, kassir, omborchi) yaratildi'
            : 'Tizim egasi hisobi yaratildi va faollashtirildi',
          createdAt: now,
        });
        return { conflict: false as const, ownerUser };
      });

      if (outcome.conflict) {
        res.status(409).json({ error: 'Ega hisobi allaqachon faollashtirilgan. Kirish oynasidan kiring.' });
        return;
      }

      const token = signSessionToken(outcome.ownerUser.id, outcome.ownerUser.role);
      res.status(201).json({
        token,
        user: sanitizeUser(outcome.ownerUser),
      });
    } catch {
      res.status(500).json({ error: 'Server xatosi yuz berdi.' });
    }
  });

  // Login endpoint
  app.post('/api/auth/login', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Juda ko‘p urinish. 15 daqiqadan so‘ng qayta urinib ko‘ring.' });
      return;
    }

    const { username, password } = req.body ?? {};
    if (!isSafeString(username, 2, 60) || !isSafeString(password, 4, 120)) {
      res.status(400).json({ error: 'Login va parolni kiriting.' });
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (envPasscode && envPasscode.length > 0 && cleanUsername === 'owner' && password === envPasscode) {
      const envOwner = await mutateDatabase((db) => {
        let existing = db.users.find((u) => u.username === 'owner' && u.role === 'owner');
        if (!existing) {
          existing = {
            id: 'usr-env-owner',
            username: 'owner',
            fullName: 'Tizim Egasi',
            role: 'owner',
            branchId: db.branches[0]?.id ?? 'br-chilonzor',
            passwordHash: hashPassword(envPasscode),
            active: true,
            createdAt: new Date().toISOString(),
          };
          db.users.push(existing);
          db.ownerClaimed = true;
        }
        return existing;
      });
      const token = signSessionToken(envOwner.id, envOwner.role);
      res.json({ token, user: sanitizeUser(envOwner) });
      return;
    }

    const db = loadDatabase();
    const user = db.users.find((u) => u.username === cleanUsername);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Login yoki parol noto‘g‘ri.' });
      return;
    }
    if (!user.active) {
      res.status(403).json({ error: 'Ushbu xodim hisobi vaqtincha bloklangan.' });
      return;
    }

    const token = signSessionToken(user.id, user.role);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    res.json({
      user: sanitizeUser(req.authUser as StoredStaffUser),
      businessName: db.businessName,
    });
  });

  // Bootstrap workspace state (scoped to user role)
  app.get('/api/workspace', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const role = req.authUser!.role;
    const canSeeAnalytics = role === 'owner' || role === 'manager';
    const canSeeStaff = role === 'owner' || role === 'manager';
    const canSeeAudit = role === 'owner';

    res.json({
      businessName: db.businessName,
      subscription: db.subscription,
      branches: db.branches,
      products: db.products,
      shifts: db.shifts.slice(0, 60),
      sales: canSeeAnalytics ? db.sales.slice(0, 120) : db.sales.filter((s) => s.cashierId === req.authUser!.id).slice(0, 40),
      stockMovements: db.stockMovements.slice(0, 100),
      staff: canSeeStaff ? db.users.map(sanitizeUser) : [],
      auditLogs: canSeeAudit ? db.auditLogs.slice(0, 100) : [],
    });
  });

  // Products & Inventory CRUD
  app.post('/api/products', requireAuth, requirePermission('inventory:write'), async (req: AuthenticatedRequest, res) => {
    const { name, sku, barcode, category, unit, costPrice, salePrice, stock, minStock } = req.body ?? {};
    if (!isSafeString(name, 2, 100) || !isSafeString(sku, 2, 40) || !isSafeString(category, 2, 60)) {
      res.status(400).json({ error: 'Tovar nomi, SKU va kategoriyasi to‘liq kiritilishi shart.' });
      return;
    }
    if (!isNonNegativeFinite(costPrice) || !isPositiveFinite(salePrice) || !isNonNegativeFinite(stock) || !isNonNegativeFinite(minStock)) {
      res.status(400).json({ error: 'Narx va qoldiq qiymatlari to‘g‘ri son bo‘lishi shart.' });
      return;
    }
    const allowedUnits = ['dona', 'kg', 'litr', 'porsiya'];
    const safeUnit = allowedUnits.includes(unit) ? (unit as Product['unit']) : 'dona';

    const outcome = await mutateDatabase((db) => {
      const limitCheck = canAddResourceByTariff(db.subscription.planId, 'products', db.products.filter((p) => p.active).length);
      if (!limitCheck.allowed) {
        return { error: limitCheck.message, status: 403 as const };
      }
      const cleanSku = sku.trim().toUpperCase();
      if (db.products.some((p) => p.sku.toUpperCase() === cleanSku)) {
        return { error: `Ushbu SKU (${cleanSku}) avval kiritilgan.`, status: 409 as const };
      }
      const now = new Date().toISOString();
      const newProduct: Product = {
        id: createId('prod'),
        sku: cleanSku,
        barcode: isSafeString(barcode, 3, 40) ? barcode.trim() : `478${Date.now().toString().slice(-9)}`,
        name: name.trim(),
        category: category.trim(),
        unit: safeUnit,
        costPrice: Math.round(costPrice),
        salePrice: Math.round(salePrice),
        stock: Math.round(stock * 100) / 100,
        minStock: Math.round(minStock),
        active: true,
        updatedAt: now,
      };
      db.products.unshift(newProduct);
      db.stockMovements.unshift({
        id: createId('mov'),
        productId: newProduct.id,
        productName: newProduct.name,
        type: 'intake',
        quantityDelta: newProduct.stock,
        previousStock: 0,
        newStock: newProduct.stock,
        reason: 'Yangi tovar qo‘shildi',
        actorName: req.authUser!.fullName,
        createdAt: now,
      });
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'PRODUCT_CREATED',
        target: newProduct.sku,
        details: `"${newProduct.name}" (${newProduct.salePrice} so'm) yaratildi`,
        createdAt: now,
      });
      return { product: newProduct, status: 201 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ product: outcome.product });
  });

  app.post('/api/products/:id/stock', requireAuth, requirePermission('inventory:write'), async (req: AuthenticatedRequest, res) => {
    const productId = req.params.id;
    const { type, quantity, reason } = req.body ?? {};
    if (type !== 'intake' && type !== 'writeoff') {
      res.status(400).json({ error: 'Harakat turi "intake" (kirim) yoki "writeoff" (chiqim) bo‘lishi kerak.' });
      return;
    }
    if (!isPositiveFinite(quantity)) {
      res.status(400).json({ error: 'Miqdor 0 dan katta son bo‘lishi kerak.' });
      return;
    }
    if (!isSafeString(reason, 2, 160)) {
      res.status(400).json({ error: 'Sababni kiriting.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const prod = db.products.find((p) => p.id === productId);
      if (!prod) {
        return { error: 'Tovar topilmadi.', status: 404 as const };
      }
      const delta = type === 'intake' ? quantity : -quantity;
      const nextStock = Math.round((prod.stock + delta) * 100) / 100;
      if (nextStock < 0) {
        return { error: `Omborda yetarli qoldiq yo‘q (Mavjud: ${prod.stock}).`, status: 400 as const };
      }
      const prevStock = prod.stock;
      prod.stock = nextStock;
      prod.updatedAt = new Date().toISOString();

      const movement = {
        id: createId('mov'),
        productId: prod.id,
        productName: prod.name,
        type,
        quantityDelta: delta,
        previousStock: prevStock,
        newStock: nextStock,
        reason: reason.trim(),
        actorName: req.authUser!.fullName,
        createdAt: prod.updatedAt,
      } as const;
      db.stockMovements.unshift(movement);
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: type === 'intake' ? 'STOCK_INTAKE' : 'STOCK_WRITEOFF',
        target: prod.sku,
        details: `${prod.name}: ${delta > 0 ? `+${delta}` : delta} (${reason.trim()})`,
        createdAt: prod.updatedAt,
      });
      return { product: prod, movement, status: 200 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ product: outcome.product, movement: outcome.movement });
  });

  // Shifts Management
  app.post('/api/shifts/open', requireAuth, requirePermission('shifts:manage'), async (req: AuthenticatedRequest, res) => {
    const { branchId, openingCash, notes } = req.body ?? {};
    if (!isNonNegativeFinite(openingCash)) {
      res.status(400).json({ error: 'Boshlang‘ich kassa summasi 0 yoki musbat son bo‘lishi kerak.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const targetBranchId = isSafeString(branchId, 2, 60) ? branchId.trim() : req.authUser!.branchId;
      const branch = db.branches.find((b) => b.id === targetBranchId && b.active);
      if (!branch) {
        return { error: 'Faol filial topilmadi.', status: 404 as const };
      }
      const alreadyOpen = db.shifts.find((s) => s.branchId === branch.id && s.status === 'open');
      if (alreadyOpen) {
        return { error: `"${branch.name}" filialida allaqachon ochiq smena mavjud.`, status: 409 as const };
      }
      const now = new Date().toISOString();
      const shift = {
        id: createId('shift'),
        branchId: branch.id,
        branchName: branch.name,
        cashierId: req.authUser!.id,
        cashierName: req.authUser!.fullName,
        openedAt: now,
        openingCash: Math.round(openingCash),
        status: 'open' as const,
        notes: isSafeString(notes, 1, 200) ? notes.trim() : undefined,
      };
      db.shifts.unshift(shift);
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'SHIFT_OPENED',
        target: branch.name,
        details: `Smena ochildi. Boshlang‘ich kassa: ${shift.openingCash} so'm`,
        createdAt: now,
      });
      return { shift, status: 201 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ shift: outcome.shift });
  });

  app.post('/api/shifts/:id/close', requireAuth, requirePermission('shifts:manage'), async (req: AuthenticatedRequest, res) => {
    const shiftId = req.params.id;
    const { closingCash, notes } = req.body ?? {};
    if (!isNonNegativeFinite(closingCash)) {
      res.status(400).json({ error: 'Yakuniy naqd pul summasini to‘g‘ri kiriting.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const shift = db.shifts.find((s) => s.id === shiftId);
      if (!shift) {
        return { error: 'Smena topilmadi.', status: 404 as const };
      }
      if (shift.status === 'closed') {
        return { error: 'Bu smena allaqachon yopilgan.', status: 409 as const };
      }
      const zReport = computeShiftZReport(shift, db.sales, Math.round(closingCash));
      const now = new Date().toISOString();
      shift.status = 'closed';
      shift.closedAt = now;
      shift.closingCash = Math.round(closingCash);
      shift.expectedCash = zReport.expectedCash;
      shift.discrepancy = zReport.discrepancy ?? 0;
      if (isSafeString(notes, 1, 200)) {
        shift.notes = notes.trim();
      }
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'SHIFT_CLOSED',
        target: shift.branchName,
        details: `Z-hisobot: Kutilgan ${shift.expectedCash}, Haqiqiy ${shift.closingCash}, Farq ${shift.discrepancy}`,
        createdAt: now,
      });
      return { shift, zReport, status: 200 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ shift: outcome.shift, zReport: outcome.zReport });
  });

  // POS Checkout (Atomic stock deduction + receipt creation)
  app.post('/api/sales', requireAuth, requirePermission('pos:sell'), async (req: AuthenticatedRequest, res) => {
    const { branchId, items, discountPercent, vatEnabled, paymentMethod, paymentSplit, cashReceived, customerName, customerPhone } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      res.status(400).json({ error: 'Savatda kamida 1 ta tovar bo‘lishi kerak.' });
      return;
    }

    const discount = isNonNegativeFinite(discountPercent) ? discountPercent : 0;
    if (discount > 0 && !['owner', 'manager'].includes(req.authUser!.role)) {
      res.status(403).json({ error: 'Chegirma berish faqat Ega yoki Menejer ruxsati bilan amalga oshiriladi.' });
      return;
    }

    const allowedPayments: PaymentMethod[] = ['cash', 'uzcard', 'humo', 'payme', 'click', 'mixed'];
    if (!allowedPayments.includes(paymentMethod)) {
      res.status(400).json({ error: 'Noto‘g‘ri to‘lov turi tanlandi.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const targetBranchId = isSafeString(branchId, 2, 60) ? branchId.trim() : req.authUser!.branchId;
      const branch = db.branches.find((b) => b.id === targetBranchId && b.active);
      if (!branch) {
        return { error: 'Filial topilmadi.', status: 404 as const };
      }

      const openShift = db.shifts.find((s) => s.branchId === branch.id && s.status === 'open');
      if (!openShift) {
        return { error: 'Avval kassa smenasini oching ("Smenalar" bo‘limidan).', status: 400 as const };
      }

      const stockCheck = validateCheckoutStock(items, db.products);
      if (!stockCheck.valid) {
        return { error: stockCheck.errors[0], status: 400 as const };
      }

      const productMap = new Map(db.products.map((p) => [p.id, p]));
      const cartItemsForMath = items.map((i: { productId: string; quantity: number }) => {
        const prod = productMap.get(i.productId)!;
        return {
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          unitPrice: prod.salePrice,
          costPrice: prod.costPrice,
          quantity: i.quantity,
        };
      });

      const totals = calculateCartTotals(cartItemsForMath, discount, Boolean(vatEnabled));
      const paymentCheck = normalizePaymentSplit(paymentMethod, totals.total, paymentSplit, cashReceived);
      if (!paymentCheck.valid) {
        return { error: paymentCheck.error || 'To‘lov ma’lumotlari noto‘g‘ri.', status: 400 as const };
      }

      const now = new Date().toISOString();
      const lineItems: SaleLineItem[] = [];

      // Deduct inventory atomically
      for (const ci of cartItemsForMath) {
        const prod = productMap.get(ci.productId)!;
        const prevStock = prod.stock;
        prod.stock = Math.round((prod.stock - ci.quantity) * 100) / 100;
        prod.updatedAt = now;

        lineItems.push({
          productId: prod.id,
          name: prod.name,
          sku: prod.sku,
          unit: prod.unit,
          quantity: ci.quantity,
          unitPrice: prod.salePrice,
          costPrice: prod.costPrice,
          lineTotal: Math.round(prod.salePrice * ci.quantity),
        });

        db.stockMovements.unshift({
          id: createId('mov'),
          productId: prod.id,
          productName: prod.name,
          type: 'sale',
          quantityDelta: -ci.quantity,
          previousStock: prevStock,
          newStock: prod.stock,
          reason: 'Kassa sotuvi',
          actorName: req.authUser!.fullName,
          createdAt: now,
        });
      }

      const seq = String(db.sales.length + 1).padStart(4, '0');
      const receipt: SaleReceipt = {
        id: createId('sale'),
        receiptNumber: `RQP-2026-${seq}`,
        branchId: branch.id,
        branchName: branch.name,
        shiftId: openShift.id,
        cashierId: req.authUser!.id,
        cashierName: req.authUser!.fullName,
        customerName: isSafeString(customerName, 1, 80) ? customerName.trim() : undefined,
        customerPhone: isSafeString(customerPhone, 5, 25) ? customerPhone.trim() : undefined,
        items: lineItems,
        subtotal: totals.subtotal,
        discountPercent: discount,
        discountAmount: totals.discountAmount,
        vatEnabled: Boolean(vatEnabled),
        taxAmount: totals.taxAmount,
        total: totals.total,
        totalCost: totals.totalCost,
        profit: totals.estimatedProfit,
        paymentMethod,
        paymentSplit: paymentCheck.split,
        cashReceived: paymentCheck.cashReceived,
        changeGiven: paymentCheck.changeGiven,
        status: 'completed',
        fiscalCode: `UZ-OFD-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: now,
      };

      db.sales.unshift(receipt);
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'SALE_COMPLETED',
        target: receipt.receiptNumber,
        details: `${receipt.total} so'm (${receipt.paymentMethod})`,
        createdAt: now,
      });

      return { receipt, products: db.products, status: 201 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ receipt: outcome.receipt, products: outcome.products });
  });

  // Refund sale (Owner/Manager only)
  app.post('/api/sales/:id/refund', requireAuth, requirePermission('pos:refund'), async (req: AuthenticatedRequest, res) => {
    const saleId = req.params.id;
    const { reason } = req.body ?? {};
    if (!isSafeString(reason, 2, 160)) {
      res.status(400).json({ error: 'Qaytarish (vozvrat) sababini kiriting.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const sale = db.sales.find((s) => s.id === saleId);
      if (!sale) {
        return { error: 'Chek topilmadi.', status: 404 as const };
      }
      if (sale.status === 'refunded') {
        return { error: 'Ushbu chek allaqachon qaytarilgan.', status: 409 as const };
      }
      const now = new Date().toISOString();
      sale.status = 'refunded';
      sale.refundedAt = now;
      sale.refundedBy = req.authUser!.fullName;
      sale.refundReason = reason.trim();

      const productMap = new Map(db.products.map((p) => [p.id, p]));
      for (const item of sale.items) {
        const prod = productMap.get(item.productId);
        if (prod) {
          const prevStock = prod.stock;
          prod.stock = Math.round((prod.stock + item.quantity) * 100) / 100;
          prod.updatedAt = now;
          db.stockMovements.unshift({
            id: createId('mov'),
            productId: prod.id,
            productName: prod.name,
            type: 'refund',
            quantityDelta: item.quantity,
            previousStock: prevStock,
            newStock: prod.stock,
            reason: `Chek qaytarildi (${sale.receiptNumber}): ${reason.trim()}`,
            actorName: req.authUser!.fullName,
            createdAt: now,
          });
        }
      }

      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'SALE_REFUNDED',
        target: sale.receiptNumber,
        details: `${sale.total} so'm qaytarildi (${reason.trim()})`,
        createdAt: now,
      });
      return { receipt: sale, products: db.products, status: 200 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ receipt: outcome.receipt, products: outcome.products });
  });

  // Staff & Roles Management (Owner: manager/cashier/warehouse; Manager: cashier/warehouse only)
  app.post('/api/staff', requireAuth, requirePermission('staff:manage'), async (req: AuthenticatedRequest, res) => {
    const { fullName, username, password, role, branchId } = req.body ?? {};
    if (!isSafeString(fullName, 2, 80) || !isSafeString(username, 3, 40) || !isSafeString(password, 6, 100)) {
      res.status(400).json({ error: 'Xodim ismi, logini va paroli (kamida 6 belgi) kiritilishi shart.' });
      return;
    }
    if (!isValidRole(role) || role === 'owner') {
      res.status(400).json({ error: 'Xodim roli menejer, kassir yoki omborchi bo‘lishi kerak.' });
      return;
    }
    if (req.authUser!.role !== 'owner' && role === 'manager') {
      res.status(403).json({ error: 'Menejer faqat Kassir yoki Omborchi hisobini ochishi mumkin.' });
      return;
    }

    const cleanUsername = username.trim().toLowerCase();
    if (!/^[a-z0-9_.-]+$/.test(cleanUsername)) {
      res.status(400).json({ error: 'Login faqat lotin harflari, raqamlar va . _ - belgilaridan iborat bo‘lishi kerak.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const limitCheck = canAddResourceByTariff(db.subscription.planId, 'staff', db.users.filter((u) => u.active).length);
      if (!limitCheck.allowed) {
        return { error: limitCheck.message, status: 403 as const };
      }
      if (db.users.some((u) => u.username === cleanUsername)) {
        return { error: 'Bu login allaqachon band.', status: 409 as const };
      }
      const targetBranchId = isSafeString(branchId, 2, 60) ? branchId.trim() : db.branches[0]?.id ?? 'br-chilonzor';
      if (!db.branches.some((b) => b.id === targetBranchId)) {
        return { error: 'Tanlangan filial topilmadi.', status: 404 as const };
      }

      const now = new Date().toISOString();
      const staffUser: StoredStaffUser = {
        id: createId('usr'),
        username: cleanUsername,
        fullName: fullName.trim(),
        role,
        branchId: targetBranchId,
        passwordHash: hashPassword(password),
        active: true,
        createdAt: now,
      };
      db.users.push(staffUser);
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'STAFF_CREATED',
        target: staffUser.username,
        details: `${staffUser.fullName} — rol: ${staffUser.role}`,
        createdAt: now,
      });
      return { staff: sanitizeUser(staffUser), status: 201 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ staff: outcome.staff });
  });

  app.patch('/api/staff/:id', requireAuth, requirePermission('staff:manage'), async (req: AuthenticatedRequest, res) => {
    const staffId = req.params.id;
    const { role, active } = req.body ?? {};

    const outcome = await mutateDatabase((db) => {
      const target = db.users.find((u) => u.id === staffId);
      if (!target) {
        return { error: 'Xodim topilmadi.', status: 404 as const };
      }
      if (target.role === 'owner') {
        return { error: 'Tizim egasi rolini o‘zgartirish mumkin emas.', status: 403 as const };
      }
      if (req.authUser!.role !== 'owner' && target.role === 'manager') {
        return { error: 'Menejer hisobini faqat Tizim egasi tahrirlashi mumkin.', status: 403 as const };
      }
      if (role !== undefined) {
        if (!isValidRole(role) || role === 'owner') {
          return { error: 'Noto‘g‘ri rol.', status: 400 as const };
        }
        if (req.authUser!.role !== 'owner' && role === 'manager') {
          return { error: 'Menejer xodimga Menejer rolini bera olmaydi.', status: 403 as const };
        }
        target.role = role;
      }
      if (typeof active === 'boolean') {
        target.active = active;
      }
      const now = new Date().toISOString();
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'STAFF_UPDATED',
        target: target.username,
        details: `Rol: ${target.role}, Holat: ${target.active ? 'Faol' : 'Bloklangan'}`,
        createdAt: now,
      });
      return { staff: sanitizeUser(target), status: 200 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ staff: outcome.staff });
  });

  // Branches Management (Owner only)
  app.post('/api/branches', requireAuth, requirePermission('branches:manage'), async (req: AuthenticatedRequest, res) => {
    const { name, address, phone } = req.body ?? {};
    if (!isSafeString(name, 2, 80) || !isSafeString(address, 4, 140) || !isSafeString(phone, 6, 30)) {
      res.status(400).json({ error: 'Filial nomi, manzili va telefoni to‘liq kiritilishi shart.' });
      return;
    }

    const outcome = await mutateDatabase((db) => {
      const limitCheck = canAddResourceByTariff(db.subscription.planId, 'branches', db.branches.filter((b) => b.active).length);
      if (!limitCheck.allowed) {
        return { error: limitCheck.message, status: 403 as const };
      }
      const now = new Date().toISOString();
      const branch = {
        id: createId('br'),
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        active: true,
        createdAt: now,
      };
      db.branches.push(branch);
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'BRANCH_CREATED',
        target: branch.name,
        details: branch.address,
        createdAt: now,
      });
      return { branch, status: 201 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({ branch: outcome.branch });
  });

  // Tariffs / Subscription Plan Switch (Owner only)
  app.post('/api/tariffs/select', requireAuth, requirePermission('tariffs:manage'), async (req: AuthenticatedRequest, res) => {
    const { planId, billingCycle } = req.body ?? {};
    if (planId !== 'start' && planId !== 'biznes' && planId !== 'korporativ') {
      res.status(400).json({ error: 'Noto‘g‘ri tarif tanlandi.' });
      return;
    }
    const cycle = billingCycle === 'annual' ? 'annual' : 'monthly';

    const outcome = await mutateDatabase((db) => {
      const targetPlan = TARIFF_PLANS[planId as TariffPlanId];
      const activeBranches = db.branches.filter((b) => b.active).length;
      const activeStaff = db.users.filter((u) => u.active).length;
      if (activeBranches > targetPlan.maxBranches) {
        return {
          error: `Sizda ${activeBranches} ta faol filial bor, "${targetPlan.name}" tarifi esa maksimum ${targetPlan.maxBranches} ta filialni qo‘llaydi.`,
          status: 400 as const,
        };
      }
      if (activeStaff > targetPlan.maxStaff) {
        return {
          error: `Sizda ${activeStaff} ta faol xodim bor, "${targetPlan.name}" tarifi esa maksimum ${targetPlan.maxStaff} ta xodimni qo‘llaydi.`,
          status: 400 as const,
        };
      }

      const now = new Date().toISOString();
      db.subscription = {
        planId,
        billingCycle: cycle,
        updatedAt: now,
        updatedBy: req.authUser!.fullName,
      };
      db.auditLogs.unshift({
        id: createId('aud'),
        actorId: req.authUser!.id,
        actorName: req.authUser!.fullName,
        actorRole: req.authUser!.role,
        action: 'TARIFF_CHANGED',
        target: targetPlan.name,
        details: `${targetPlan.name} (${cycle === 'annual' ? 'Yillik' : 'Oylik'}) faollashtirildi`,
        createdAt: now,
      });
      return { subscription: db.subscription, status: 200 as const };
    });

    if ('error' in outcome) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.json({ subscription: outcome.subscription });
  });

  // Server-Side Gemini AI Business Analyst (Thinking Mode: ThinkingLevel.HIGH)
  app.post('/api/ai/analyze', requireAuth, requirePermission('ai:analyze'), async (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const plan = TARIFF_PLANS[db.subscription.planId];
    if (!plan.aiInsightsEnabled) {
      res.status(403).json({
        error: `AI Biznes-tahlilchi "${plan.name}" tarifida mavjud emas. "Biznes" yoki "Korporativ" tarifiga o‘ting.`,
      });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'GEMINI_API_KEY serverda sozlanmagan. Settings > Secrets bo‘limidan kalit qo‘shing.',
      });
      return;
    }

    const question = isSafeString(req.body?.question, 2, 400)
      ? req.body.question.trim()
      : 'Oxirgi savdolar, foyda marjasi va kam qolgan tovarlar bo‘yicha aniq tavsiyalar bering.';

    const completedSales = db.sales.filter((s) => s.status === 'completed');
    const totalRevenue = completedSales.reduce((acc, s) => acc + s.total, 0);
    const totalProfit = completedSales.reduce((acc, s) => acc + s.profit, 0);
    const lowStockProducts = db.products
      .filter((p) => p.active && p.stock <= p.minStock)
      .map((p) => ({ name: p.name, sku: p.sku, stock: p.stock, minStock: p.minStock, costPrice: p.costPrice, salePrice: p.salePrice }));

    const productSummary = db.products.slice(0, 20).map((p) => ({
      name: p.name,
      category: p.category,
      stock: p.stock,
      costPrice: p.costPrice,
      salePrice: p.salePrice,
      marginPercent: p.salePrice > 0 ? Math.round(((p.salePrice - p.costPrice) / p.salePrice) * 100) : 0,
    }));

    const contextPayload = {
      businessName: db.businessName,
      tariff: plan.name,
      completedSalesCount: completedSales.length,
      totalRevenueUZS: totalRevenue,
      totalProfitUZS: totalProfit,
      lowStockProducts,
      catalogSnapshot: productSummary,
    };

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Do‘kon ma’lumotlari:\n${JSON.stringify(contextPayload, null, 2)}\n\nFoydalanuvchi savoli:\n${question}`,
        config: {
          systemInstruction:
            "Siz RaqamPOS tizimining O'zbekiston chakana savdo va kafe bizneslari bo'yicha katta moliyaviy tahlilchisisiz. Javobni aniq, ixcham va amaliy o'zbek tilida bering: 1) Qisqa xulosa, 2) Ombor va xarid bo'yicha aniq qadamlar, 3) Narx va foyda marjasini oshirish tavsiyalari. Raqamlarni so'mda keltiring.",
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      const analysisText = response.text?.trim();
      if (!analysisText) {
        res.status(502).json({ error: 'AI modelidan bo‘sh javob qaytdi.' });
        return;
      }

      res.json({
        analysis: analysisText,
        model: 'gemini-4-hydrogen',
        thinkingLevel: 'HIGH',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI tahlilida xatolik yuz berdi.';
      res.status(502).json({ error: `Gemini AI xatoligi: ${message}` });
    }
  });

  // Vite dev middleware or static dist serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, () => {
    console.log(`RaqamPOS server listening on http://localhost:${PORT} (http://127.0.0.1:${PORT})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RaqamPOS server:', err);
  process.exit(1);
});
