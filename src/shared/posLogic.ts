export type UserRole = 'owner' | 'manager' | 'cashier' | 'warehouse';

export type Permission =
  | 'pos:sell'
  | 'pos:discount'
  | 'pos:refund'
  | 'shifts:manage'
  | 'inventory:read'
  | 'inventory:write'
  | 'analytics:read'
  | 'staff:manage'
  | 'tariffs:manage'
  | 'branches:manage'
  | 'audit:read'
  | 'ai:analyze';

export type TariffPlanId = 'start' | 'biznes' | 'korporativ';

export type PaymentMethod = 'cash' | 'uzcard' | 'humo' | 'payme' | 'click' | 'mixed';

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: 'dona' | 'kg' | 'litr' | 'porsiya';
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  imageUrl?: string;
  active: boolean;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  unit: Product['unit'];
  unitPrice: number;
  costPrice: number;
  quantity: number;
  itemDiscountPercent?: number;
}

export interface CartTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
  totalCost: number;
  estimatedProfit: number;
  marginPercent: number;
}

export interface PaymentSplit {
  cash: number;
  card: number;
  digital: number;
}

export interface SaleLineItem {
  productId: string;
  name: string;
  sku: string;
  unit: Product['unit'];
  quantity: number;
  unitPrice: number;
  costPrice: number;
  lineTotal: number;
}

export interface SaleReceipt {
  id: string;
  receiptNumber: string;
  branchId: string;
  branchName: string;
  shiftId: string;
  cashierId: string;
  cashierName: string;
  customerName?: string;
  customerPhone?: string;
  items: SaleLineItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  vatEnabled: boolean;
  taxAmount: number;
  total: number;
  totalCost: number;
  profit: number;
  paymentMethod: PaymentMethod;
  paymentSplit: PaymentSplit;
  cashReceived: number;
  changeGiven: number;
  status: 'completed' | 'refunded';
  fiscalCode: string;
  createdAt: string;
  refundedAt?: string;
  refundedBy?: string;
  refundReason?: string;
}

export interface Shift {
  id: string;
  branchId: string;
  branchName: string;
  cashierId: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  closingCash?: number;
  expectedCash?: number;
  discrepancy?: number;
  status: 'open' | 'closed';
  notes?: string;
}

export interface ShiftZReport {
  shiftId: string;
  receiptCount: number;
  refundCount: number;
  grossSales: number;
  refundTotal: number;
  netSales: number;
  cashSales: number;
  cardSales: number;
  digitalSales: number;
  cashRefunds: number;
  expectedCash: number;
  actualCash: number | null;
  discrepancy: number | null;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  phone: string;
  active: boolean;
  createdAt: string;
}

export interface StaffUserPublic {
  id: string;
  username: string;
  fullName: string;
  role: UserRole;
  branchId: string;
  active: boolean;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'intake' | 'writeoff' | 'sale' | 'refund' | 'adjustment';
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  reason: string;
  actorName: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface TariffPlan {
  id: TariffPlanId;
  name: string;
  audience: string;
  monthlyPriceUZS: number;
  annualMonthlyPriceUZS: number;
  maxBranches: number;
  maxStaff: number;
  maxProducts: number;
  aiInsightsEnabled: boolean;
  multiWarehouse: boolean;
  fiscalExport: boolean;
  highlights: string[];
}

export interface SubscriptionState {
  planId: TariffPlanId;
  billingCycle: 'monthly' | 'annual';
  updatedAt: string;
  updatedBy: string;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  owner: 'Ega (Owner)',
  manager: 'Menejer',
  cashier: 'Kassir',
  warehouse: 'Omborchi',
};

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  owner: [
    'pos:sell',
    'pos:discount',
    'pos:refund',
    'shifts:manage',
    'inventory:read',
    'inventory:write',
    'analytics:read',
    'staff:manage',
    'tariffs:manage',
    'branches:manage',
    'audit:read',
    'ai:analyze',
  ],
  manager: [
    'pos:sell',
    'pos:discount',
    'pos:refund',
    'shifts:manage',
    'inventory:read',
    'inventory:write',
    'analytics:read',
    'staff:manage',
    'ai:analyze',
  ],
  cashier: [
    'pos:sell',
    'shifts:manage',
    'inventory:read',
  ],
  warehouse: [
    'inventory:read',
    'inventory:write',
  ],
};

export const TARIFF_PLANS: Record<TariffPlanId, TariffPlan> = {
  start: {
    id: 'start',
    name: 'Start',
    audience: 'Yakka do‘kon va kichik kofe shoxobchalari uchun',
    monthlyPriceUZS: 190000,
    annualMonthlyPriceUZS: 152000,
    maxBranches: 1,
    maxStaff: 4,
    maxProducts: 250,
    aiInsightsEnabled: false,
    multiWarehouse: false,
    fiscalExport: true,
    highlights: [
      '1 ta filial va 1 ta kassa terminali',
      '4 tagacha xodim va rol nazorati',
      '250 tagacha SKU ombor hisobi',
      'Uzcard, Humo, Payme, Click va Naqd cheklar',
    ],
  },
  biznes: {
    id: 'biznes',
    name: 'Biznes',
    audience: 'O‘sib borayotgan chakana savdo va tarmoq do‘konlar uchun',
    monthlyPriceUZS: 490000,
    annualMonthlyPriceUZS: 392000,
    maxBranches: 5,
    maxStaff: 20,
    maxProducts: 3000,
    aiInsightsEnabled: true,
    multiWarehouse: true,
    fiscalExport: true,
    highlights: [
      '5 tagacha filial va ko‘p kassali sinxronizatsiya',
      '20 tagacha xodim va smena Z-hisobotlari',
      '3 000 tagacha SKU va ombor harakati jurnali',
      'AI Biznes-tahlilchi (High Thinking Mode)',
    ],
  },
  korporativ: {
    id: 'korporativ',
    name: 'Korporativ',
    audience: 'Yirik supermarketlar va franshiza tarmoqlari uchun',
    monthlyPriceUZS: 1190000,
    annualMonthlyPriceUZS: 952000,
    maxBranches: 50,
    maxStaff: 200,
    maxProducts: 50000,
    aiInsightsEnabled: true,
    multiWarehouse: true,
    fiscalExport: true,
    highlights: [
      '50 tagacha filial va markazlashtirilgan boshqaruv',
      '200 tagacha xodim va to‘liq audit jurnali',
      '50 000 tagacha SKU va partiyalar nazorati',
      'Cheksiz AI tahlil va ustuvor texnik yordam',
    ],
  },
};

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function formatUZS(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${absStr} so'm`;
}

export function calculateCartTotals(
  items: CartItem[],
  discountPercent = 0,
  vatEnabled = false
): CartTotals {
  const clampedDiscount = Math.min(50, Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0));

  let subtotal = 0;
  let totalCost = 0;

  for (const item of items) {
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) continue;
    const itemDiscount = Math.min(50, Math.max(0, item.itemDiscountPercent ?? 0));
    const effectiveUnitPrice = item.unitPrice * (1 - itemDiscount / 100);
    subtotal += effectiveUnitPrice * item.quantity;
    totalCost += item.costPrice * item.quantity;
  }

  subtotal = Math.round(subtotal);
  totalCost = Math.round(totalCost);

  const discountAmount = Math.round((subtotal * clampedDiscount) / 100);
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = vatEnabled ? Math.round(taxableAmount * 0.12) : 0;
  const total = taxableAmount + taxAmount;
  const estimatedProfit = taxableAmount - totalCost;
  const marginPercent = taxableAmount > 0 ? Math.round((estimatedProfit / taxableAmount) * 1000) / 10 : 0;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
    totalCost,
    estimatedProfit,
    marginPercent,
  };
}

export interface StockValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateCheckoutStock(
  items: { productId: string; quantity: number }[],
  catalog: Product[]
): StockValidationResult {
  const errors: string[] = [];
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, errors: ['Savat bo‘sh. Kamida bitta tovar qo‘shing.'] };
  }

  const productMap = new Map(catalog.map((p) => [p.id, p]));
  const aggregatedQty = new Map<string, number>();

  for (const item of items) {
    if (!item || typeof item.productId !== 'string' || !Number.isFinite(item.quantity) || item.quantity <= 0) {
      errors.push('Tovar miqdori musbat son bo‘lishi kerak.');
      continue;
    }
    const prev = aggregatedQty.get(item.productId) ?? 0;
    aggregatedQty.set(item.productId, prev + item.quantity);
  }

  for (const [productId, qty] of aggregatedQty.entries()) {
    const product = productMap.get(productId);
    if (!product || !product.active) {
      errors.push(`Tovar topilmadi yoki faol emas (${productId}).`);
      continue;
    }
    if (product.stock < qty) {
      errors.push(`"${product.name}" omborda yetarli emas (Mavjud: ${product.stock}, So‘ralgan: ${qty}).`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function normalizePaymentSplit(
  method: PaymentMethod,
  total: number,
  providedSplit?: Partial<PaymentSplit>,
  cashReceived?: number
): { valid: boolean; split: PaymentSplit; cashReceived: number; changeGiven: number; error?: string } {
  const safeTotal = Math.max(0, Math.round(total));
  if (safeTotal <= 0) {
    return {
      valid: false,
      split: { cash: 0, card: 0, digital: 0 },
      cashReceived: 0,
      changeGiven: 0,
      error: 'To‘lov summasi 0 dan katta bo‘lishi kerak.',
    };
  }

  if (method === 'cash') {
    const received = Math.round(cashReceived ?? safeTotal);
    if (!Number.isFinite(received) || received < safeTotal) {
      return {
        valid: false,
        split: { cash: safeTotal, card: 0, digital: 0 },
        cashReceived: received,
        changeGiven: 0,
        error: 'Qabul qilingan naqd pul chek summasidan kam.',
      };
    }
    return {
      valid: true,
      split: { cash: safeTotal, card: 0, digital: 0 },
      cashReceived: received,
      changeGiven: received - safeTotal,
    };
  }

  if (method === 'uzcard' || method === 'humo') {
    return {
      valid: true,
      split: { cash: 0, card: safeTotal, digital: 0 },
      cashReceived: 0,
      changeGiven: 0,
    };
  }

  if (method === 'payme' || method === 'click') {
    return {
      valid: true,
      split: { cash: 0, card: 0, digital: safeTotal },
      cashReceived: 0,
      changeGiven: 0,
    };
  }

  const cash = Math.max(0, Math.round(providedSplit?.cash ?? 0));
  const card = Math.max(0, Math.round(providedSplit?.card ?? 0));
  const digital = Math.max(0, Math.round(providedSplit?.digital ?? 0));
  if (cash + card + digital !== safeTotal) {
    return {
      valid: false,
      split: { cash, card, digital },
      cashReceived: cash,
      changeGiven: 0,
      error: `Aralash to‘lov yig‘indisi (${formatUZS(cash + card + digital)}) jami summaga (${formatUZS(safeTotal)}) teng bo‘lishi kerak.`,
    };
  }

  return {
    valid: true,
    split: { cash, card, digital },
    cashReceived: cash,
    changeGiven: 0,
  };
}

export function computeShiftZReport(
  shift: Shift,
  receipts: SaleReceipt[],
  actualCashOverride?: number
): ShiftZReport {
  const shiftReceipts = receipts.filter((r) => r.shiftId === shift.id);
  let grossSales = 0;
  let refundTotal = 0;
  let cashSales = 0;
  let cardSales = 0;
  let digitalSales = 0;
  let cashRefunds = 0;
  let receiptCount = 0;
  let refundCount = 0;

  for (const r of shiftReceipts) {
    receiptCount += 1;
    grossSales += r.total;
    cashSales += r.paymentSplit.cash;
    cardSales += r.paymentSplit.card;
    digitalSales += r.paymentSplit.digital;

    if (r.status === 'refunded') {
      refundCount += 1;
      refundTotal += r.total;
      cashRefunds += r.paymentSplit.cash;
    }
  }

  const expectedCash = shift.openingCash + cashSales - cashRefunds;
  const actualCash = actualCashOverride ?? shift.closingCash ?? null;
  const discrepancy = actualCash !== null ? actualCash - expectedCash : null;

  return {
    shiftId: shift.id,
    receiptCount,
    refundCount,
    grossSales,
    refundTotal,
    netSales: grossSales - refundTotal,
    cashSales,
    cardSales,
    digitalSales,
    cashRefunds,
    expectedCash,
    actualCash,
    discrepancy,
  };
}

export function canAddResourceByTariff(
  planId: TariffPlanId,
  resourceType: 'branches' | 'staff' | 'products',
  currentCount: number
): { allowed: boolean; limit: number; message?: string } {
  const plan = TARIFF_PLANS[planId];
  const limit =
    resourceType === 'branches'
      ? plan.maxBranches
      : resourceType === 'staff'
        ? plan.maxStaff
        : plan.maxProducts;

  if (currentCount >= limit) {
    const label =
      resourceType === 'branches'
        ? 'filiallar'
        : resourceType === 'staff'
          ? 'xodimlar'
          : 'tovarlar (SKU)';
    return {
      allowed: false,
      limit,
      message: `"${plan.name}" tarifi bo‘yicha ${label} limiti (${limit}) to‘lgan. Davom etish uchun tarifni yuqoriroq rejaga oshiring.`,
    };
  }

  return { allowed: true, limit };
}
