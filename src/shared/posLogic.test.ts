import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  validateCheckoutStock,
  normalizePaymentSplit,
  computeShiftZReport,
  canAddResourceByTariff,
  hasPermission,
  formatUZS,
  type Product,
  type Shift,
  type SaleReceipt,
} from './posLogic';

const sampleCatalog: Product[] = [
  {
    id: 'p1',
    sku: 'COF-001',
    barcode: '478000100001',
    name: 'Muzli Latte 350ml',
    category: 'Qahva va Ichimliklar',
    unit: 'porsiya',
    costPrice: 12000,
    salePrice: 32000,
    stock: 15,
    minStock: 5,
    active: true,
    updatedAt: '2026-12-09T00:00:00Z',
  },
  {
    id: 'p2',
    sku: 'BAK-002',
    barcode: '478000100002',
    name: 'Sariyog‘li Kruassan',
    category: 'Pishiriqlar',
    unit: 'dona',
    costPrice: 9000,
    salePrice: 24000,
    stock: 2,
    minStock: 5,
    active: true,
    updatedAt: '2026-12-09T00:00:00Z',
  },
];

test('calculateCartTotals computes subtotal, discount, VAT, and profit accurately', () => {
  const totals = calculateCartTotals(
    [
      {
        productId: 'p1',
        name: 'Muzli Latte 350ml',
        sku: 'COF-001',
        unit: 'porsiya',
        unitPrice: 32000,
        costPrice: 12000,
        quantity: 2,
      },
      {
        productId: 'p2',
        name: 'Sariyog‘li Kruassan',
        sku: 'BAK-002',
        unit: 'dona',
        unitPrice: 24000,
        costPrice: 9000,
        quantity: 1,
      },
    ],
    10,
    true
  );

  // Subtotal = 64000 + 24000 = 88000
  // 10% discount = 8800 -> taxable = 79200
  // 12% VAT = Math.round(79200 * 0.12) = 9504
  // Total = 88704; Cost = 33000; Profit = 79200 - 33000 = 46200
  assert.equal(totals.subtotal, 88000);
  assert.equal(totals.discountAmount, 8800);
  assert.equal(totals.taxableAmount, 79200);
  assert.equal(totals.taxAmount, 9504);
  assert.equal(totals.total, 88704);
  assert.equal(totals.estimatedProfit, 46200);
});

test('validateCheckoutStock blocks empty cart and overselling', () => {
  const emptyRes = validateCheckoutStock([], sampleCatalog);
  assert.equal(emptyRes.valid, false);

  const oversellRes = validateCheckoutStock([{ productId: 'p2', quantity: 5 }], sampleCatalog);
  assert.equal(oversellRes.valid, false);
  assert.match(oversellRes.errors[0], /yetarli emas/);

  const okRes = validateCheckoutStock([{ productId: 'p1', quantity: 3 }, { productId: 'p2', quantity: 2 }], sampleCatalog);
  assert.equal(okRes.valid, true);
});

test('normalizePaymentSplit handles cash change and mixed split validation', () => {
  const cashOk = normalizePaymentSplit('cash', 45000, undefined, 50000);
  assert.equal(cashOk.valid, true);
  assert.equal(cashOk.changeGiven, 5000);

  const cashShort = normalizePaymentSplit('cash', 45000, undefined, 40000);
  assert.equal(cashShort.valid, false);

  const mixedBad = normalizePaymentSplit('mixed', 100000, { cash: 40000, card: 40000, digital: 10000 });
  assert.equal(mixedBad.valid, false);

  const mixedOk = normalizePaymentSplit('mixed', 100000, { cash: 40000, card: 40000, digital: 20000 });
  assert.equal(mixedOk.valid, true);
});

test('computeShiftZReport aggregates sales, refunds, and expected cash', () => {
  const shift: Shift = {
    id: 'sh-1',
    branchId: 'br-1',
    branchName: 'Chilonzor',
    cashierId: 'u-3',
    cashierName: 'Aziza',
    openedAt: '2026-12-09T08:00:00Z',
    openingCash: 500000,
    status: 'open',
  };

  const receipts: SaleReceipt[] = [
    {
      id: 's1',
      receiptNumber: 'CHK-001',
      branchId: 'br-1',
      branchName: 'Chilonzor',
      shiftId: 'sh-1',
      cashierId: 'u-3',
      cashierName: 'Aziza',
      items: [],
      subtotal: 100000,
      discountPercent: 0,
      discountAmount: 0,
      vatEnabled: false,
      taxAmount: 0,
      total: 100000,
      totalCost: 50000,
      profit: 50000,
      paymentMethod: 'cash',
      paymentSplit: { cash: 100000, card: 0, digital: 0 },
      cashReceived: 100000,
      changeGiven: 0,
      status: 'completed',
      fiscalCode: 'FISC-1',
      createdAt: '2026-12-09T09:00:00Z',
    },
    {
      id: 's2',
      receiptNumber: 'CHK-002',
      branchId: 'br-1',
      branchName: 'Chilonzor',
      shiftId: 'sh-1',
      cashierId: 'u-3',
      cashierName: 'Aziza',
      items: [],
      subtotal: 60000,
      discountPercent: 0,
      discountAmount: 0,
      vatEnabled: false,
      taxAmount: 0,
      total: 60000,
      totalCost: 30000,
      profit: 30000,
      paymentMethod: 'uzcard',
      paymentSplit: { cash: 0, card: 60000, digital: 0 },
      cashReceived: 0,
      changeGiven: 0,
      status: 'completed',
      fiscalCode: 'FISC-2',
      createdAt: '2026-12-09T09:30:00Z',
    },
  ];

  const report = computeShiftZReport(shift, receipts, 600000);
  assert.equal(report.grossSales, 160000);
  assert.equal(report.expectedCash, 600000);
  assert.equal(report.discrepancy, 0);
  assert.equal(report.cardSales, 60000);
});

test('RBAC and tariff limits enforce strict role and plan boundaries', () => {
  assert.equal(hasPermission('cashier', 'pos:sell'), true);
  assert.equal(hasPermission('cashier', 'tariffs:manage'), false);
  assert.equal(hasPermission('cashier', 'staff:manage'), false);
  assert.equal(hasPermission('manager', 'staff:manage'), true);
  assert.equal(hasPermission('manager', 'tariffs:manage'), false);
  assert.equal(hasPermission('warehouse', 'inventory:write'), true);
  assert.equal(hasPermission('warehouse', 'pos:sell'), false);
  assert.equal(hasPermission('owner', 'tariffs:manage'), true);

  const startBranchCheck = canAddResourceByTariff('start', 'branches', 1);
  assert.equal(startBranchCheck.allowed, false);

  const biznesBranchCheck = canAddResourceByTariff('biznes', 'branches', 1);
  assert.equal(biznesBranchCheck.allowed, true);
  assert.equal(formatUZS(490000), "490 000 so'm");
});
