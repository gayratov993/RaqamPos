import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import {
  calculateCartTotals,
  canAddResourceByTariff,
  computeShiftZReport,
  normalizePaymentSplit,
  TARIFF_PLANS,
  validateCheckoutStock,
  type AuditLogEntry,
  type Branch,
  type PaymentMethod,
  type PaymentSplit,
  type Product,
  type SaleLineItem,
  type SaleReceipt,
  type Shift,
  type ShiftZReport,
  type StaffUserPublic,
  type StockMovement,
  type SubscriptionState,
  type TariffPlanId,
  type UserRole,
} from '../../shared/posLogic';
import { createInitialSeedSnapshot } from '../../shared/seedData';
import { apiRequest } from '../api';
import type { RootState } from '../index';

export interface WorkspaceState {
  loaded: boolean;
  loading: boolean;
  submitting: boolean;
  businessName: string;
  subscription: SubscriptionState;
  branches: Branch[];
  activeBranchId: string;
  products: Product[];
  shifts: Shift[];
  sales: SaleReceipt[];
  stockMovements: StockMovement[];
  staff: StaffUserPublic[];
  auditLogs: AuditLogEntry[];
  lastZReport: ShiftZReport | null;
  aiAnalysis: string | null;
  aiMeta: { model: string; thinkingLevel: string } | null;
  aiLoading: boolean;
  aiError: string | null;
}

const initialState: WorkspaceState = {
  loaded: false,
  loading: false,
  submitting: false,
  businessName: 'RaqamPOS',
  subscription: {
    planId: 'biznes',
    billingCycle: 'monthly',
    updatedAt: '',
    updatedBy: '',
  },
  branches: [],
  activeBranchId: '',
  products: [],
  shifts: [],
  sales: [],
  stockMovements: [],
  staff: [],
  auditLogs: [],
  lastZReport: null,
  aiAnalysis: null,
  aiMeta: null,
  aiLoading: false,
  aiError: null,
};

function getToken(getState: () => unknown): string | null {
  return (getState() as RootState).auth.token;
}

function getRoot(getState: () => unknown): RootState {
  return getState() as RootState;
}

export const fetchWorkspace = createAsyncThunk('workspace/fetch', async (_, { getState }) => {
  const root = getRoot(getState);
  if (root.auth.isDemoMode) {
    return createInitialSeedSnapshot();
  }
  return apiRequest<{
    businessName: string;
    subscription: SubscriptionState;
    branches: Branch[];
    products: Product[];
    shifts: Shift[];
    sales: SaleReceipt[];
    stockMovements: StockMovement[];
    staff: StaffUserPublic[];
    auditLogs: AuditLogEntry[];
  }>('/api/workspace', { token: getToken(getState) });
});

export const completeSale = createAsyncThunk(
  'workspace/completeSale',
  async (
    payload: {
      branchId: string;
      items: { productId: string; quantity: number }[];
      discountPercent: number;
      vatEnabled: boolean;
      paymentMethod: PaymentMethod;
      paymentSplit?: PaymentSplit;
      cashReceived?: number;
      customerName?: string;
      customerPhone?: string;
    },
    { getState }
  ) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const ws = root.workspace;
      const user = root.auth.user!;
      const branch = ws.branches.find((b) => b.id === payload.branchId) ?? ws.branches[0];
      const openShift = ws.shifts.find((s) => s.branchId === branch.id && s.status === 'open');
      if (!openShift) throw new Error('Avval kassa smenasini oching.');
      const stockCheck = validateCheckoutStock(payload.items, ws.products);
      if (!stockCheck.valid) throw new Error(stockCheck.errors[0]);

      const productMap = new Map(ws.products.map((p) => [p.id, p]));
      const cartItems = payload.items.map((i) => {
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
      const totals = calculateCartTotals(cartItems, payload.discountPercent, payload.vatEnabled);
      const payCheck = normalizePaymentSplit(payload.paymentMethod, totals.total, payload.paymentSplit, payload.cashReceived);
      if (!payCheck.valid) throw new Error(payCheck.error || 'To‘lov summasi noto‘g‘ri.');

      const now = new Date().toISOString();
      const updatedProducts = ws.products.map((p) => {
        const used = payload.items.find((i) => i.productId === p.id);
        return used ? { ...p, stock: Math.round((p.stock - used.quantity) * 100) / 100, updatedAt: now } : p;
      });
      const lineItems: SaleLineItem[] = cartItems.map((ci) => ({
        productId: ci.productId,
        name: ci.name,
        sku: ci.sku,
        unit: ci.unit,
        quantity: ci.quantity,
        unitPrice: ci.unitPrice,
        costPrice: ci.costPrice,
        lineTotal: Math.round(ci.unitPrice * ci.quantity),
      }));
      const receipt: SaleReceipt = {
        id: `sale-demo-${Date.now()}`,
        receiptNumber: `RQP-DEMO-${String(ws.sales.length + 1).padStart(4, '0')}`,
        branchId: branch.id,
        branchName: branch.name,
        shiftId: openShift.id,
        cashierId: user.id,
        cashierName: user.fullName,
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        items: lineItems,
        subtotal: totals.subtotal,
        discountPercent: payload.discountPercent,
        discountAmount: totals.discountAmount,
        vatEnabled: payload.vatEnabled,
        taxAmount: totals.taxAmount,
        total: totals.total,
        totalCost: totals.totalCost,
        profit: totals.estimatedProfit,
        paymentMethod: payload.paymentMethod,
        paymentSplit: payCheck.split,
        cashReceived: payCheck.cashReceived,
        changeGiven: payCheck.changeGiven,
        status: 'completed',
        fiscalCode: `UZ-DEMO-${Math.floor(100000 + Math.random() * 900000)}`,
        createdAt: now,
      };
      return { receipt, products: updatedProducts };
    }

    return apiRequest<{ receipt: SaleReceipt; products: Product[] }>('/api/sales', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const refundSale = createAsyncThunk(
  'workspace/refundSale',
  async (payload: { saleId: string; reason: string }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const sale = root.workspace.sales.find((s) => s.id === payload.saleId);
      if (!sale) throw new Error('Chek topilmadi.');
      const now = new Date().toISOString();
      const updatedProducts = root.workspace.products.map((p) => {
        const line = sale.items.find((i) => i.productId === p.id);
        return line ? { ...p, stock: Math.round((p.stock + line.quantity) * 100) / 100, updatedAt: now } : p;
      });
      const updatedSale: SaleReceipt = {
        ...sale,
        status: 'refunded',
        refundedAt: now,
        refundedBy: root.auth.user!.fullName,
        refundReason: payload.reason,
      };
      return { receipt: updatedSale, products: updatedProducts };
    }

    return apiRequest<{ receipt: SaleReceipt; products: Product[] }>(`/api/sales/${payload.saleId}/refund`, {
      method: 'POST',
      token: getToken(getState),
      body: { reason: payload.reason },
    });
  }
);

export const createProduct = createAsyncThunk(
  'workspace/createProduct',
  async (
    payload: {
      name: string;
      sku: string;
      barcode?: string;
      category: string;
      unit: Product['unit'];
      costPrice: number;
      salePrice: number;
      stock: number;
      minStock: number;
    },
    { getState }
  ) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const check = canAddResourceByTariff(root.workspace.subscription.planId, 'products', root.workspace.products.length);
      if (!check.allowed) throw new Error(check.message);
      const product: Product = {
        id: `prod-demo-${Date.now()}`,
        sku: payload.sku.trim().toUpperCase(),
        barcode: payload.barcode?.trim() || `478${Date.now().toString().slice(-9)}`,
        name: payload.name.trim(),
        category: payload.category.trim(),
        unit: payload.unit,
        costPrice: Math.round(payload.costPrice),
        salePrice: Math.round(payload.salePrice),
        stock: payload.stock,
        minStock: payload.minStock,
        active: true,
        updatedAt: new Date().toISOString(),
      };
      return { product };
    }

    return apiRequest<{ product: Product }>('/api/products', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const adjustStock = createAsyncThunk(
  'workspace/adjustStock',
  async (
    payload: { productId: string; type: 'intake' | 'writeoff'; quantity: number; reason: string },
    { getState }
  ) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const prod = root.workspace.products.find((p) => p.id === payload.productId);
      if (!prod) throw new Error('Tovar topilmadi.');
      const delta = payload.type === 'intake' ? payload.quantity : -payload.quantity;
      const nextStock = Math.round((prod.stock + delta) * 100) / 100;
      if (nextStock < 0) throw new Error('Omborda yetarli qoldiq yo‘q.');
      const now = new Date().toISOString();
      return {
        product: { ...prod, stock: nextStock, updatedAt: now },
        movement: {
          id: `mov-demo-${Date.now()}`,
          productId: prod.id,
          productName: prod.name,
          type: payload.type,
          quantityDelta: delta,
          previousStock: prod.stock,
          newStock: nextStock,
          reason: payload.reason,
          actorName: root.auth.user!.fullName,
          createdAt: now,
        } satisfies StockMovement,
      };
    }

    return apiRequest<{ product: Product; movement: StockMovement }>(
      `/api/products/${payload.productId}/stock`,
      {
        method: 'POST',
        token: getToken(getState),
        body: { type: payload.type, quantity: payload.quantity, reason: payload.reason },
      }
    );
  }
);

export const openShift = createAsyncThunk(
  'workspace/openShift',
  async (payload: { branchId: string; openingCash: number; notes?: string }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const branch = root.workspace.branches.find((b) => b.id === payload.branchId) ?? root.workspace.branches[0];
      const shift: Shift = {
        id: `shift-demo-${Date.now()}`,
        branchId: branch.id,
        branchName: branch.name,
        cashierId: root.auth.user!.id,
        cashierName: root.auth.user!.fullName,
        openedAt: new Date().toISOString(),
        openingCash: Math.round(payload.openingCash),
        status: 'open',
        notes: payload.notes,
      };
      return { shift };
    }

    return apiRequest<{ shift: Shift }>('/api/shifts/open', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const closeShift = createAsyncThunk(
  'workspace/closeShift',
  async (payload: { shiftId: string; closingCash: number; notes?: string }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const shift = root.workspace.shifts.find((s) => s.id === payload.shiftId);
      if (!shift) throw new Error('Smena topilmadi.');
      const zReport = computeShiftZReport(shift, root.workspace.sales, Math.round(payload.closingCash));
      const closed: Shift = {
        ...shift,
        status: 'closed',
        closedAt: new Date().toISOString(),
        closingCash: Math.round(payload.closingCash),
        expectedCash: zReport.expectedCash,
        discrepancy: zReport.discrepancy ?? 0,
        notes: payload.notes || shift.notes,
      };
      return { shift: closed, zReport };
    }

    return apiRequest<{ shift: Shift; zReport: ShiftZReport }>(`/api/shifts/${payload.shiftId}/close`, {
      method: 'POST',
      token: getToken(getState),
      body: { closingCash: payload.closingCash, notes: payload.notes },
    });
  }
);

export const createStaff = createAsyncThunk(
  'workspace/createStaff',
  async (
    payload: { fullName: string; username: string; password: string; role: UserRole; branchId: string },
    { getState }
  ) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const check = canAddResourceByTariff(root.workspace.subscription.planId, 'staff', root.workspace.staff.filter((s) => s.active).length);
      if (!check.allowed) throw new Error(check.message);
      const staff: StaffUserPublic = {
        id: `demo-usr-${Date.now()}`,
        username: payload.username.trim().toLowerCase(),
        fullName: payload.fullName.trim(),
        role: payload.role,
        branchId: payload.branchId,
        active: true,
        createdAt: new Date().toISOString(),
      };
      return { staff };
    }

    return apiRequest<{ staff: StaffUserPublic }>('/api/staff', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const updateStaff = createAsyncThunk(
  'workspace/updateStaff',
  async (payload: { id: string; role?: UserRole; active?: boolean }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const target = root.workspace.staff.find((s) => s.id === payload.id);
      if (!target) throw new Error('Xodim topilmadi.');
      return {
        staff: {
          ...target,
          role: payload.role ?? target.role,
          active: payload.active ?? target.active,
        },
      };
    }

    return apiRequest<{ staff: StaffUserPublic }>(`/api/staff/${payload.id}`, {
      method: 'PATCH',
      token: getToken(getState),
      body: { role: payload.role, active: payload.active },
    });
  }
);

export const createBranch = createAsyncThunk(
  'workspace/createBranch',
  async (payload: { name: string; address: string; phone: string }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const check = canAddResourceByTariff(root.workspace.subscription.planId, 'branches', root.workspace.branches.filter((b) => b.active).length);
      if (!check.allowed) throw new Error(check.message);
      const branch: Branch = {
        id: `br-demo-${Date.now()}`,
        name: payload.name.trim(),
        address: payload.address.trim(),
        phone: payload.phone.trim(),
        active: true,
        createdAt: new Date().toISOString(),
      };
      return { branch };
    }

    return apiRequest<{ branch: Branch }>('/api/branches', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const selectTariff = createAsyncThunk(
  'workspace/selectTariff',
  async (payload: { planId: TariffPlanId; billingCycle: 'monthly' | 'annual' }, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      const plan = TARIFF_PLANS[payload.planId];
      if (root.workspace.branches.length > plan.maxBranches) {
        throw new Error(`Filiallar soni "${plan.name}" limiti (${plan.maxBranches}) dan oshib ketgan.`);
      }
      return {
        subscription: {
          planId: payload.planId,
          billingCycle: payload.billingCycle,
          updatedAt: new Date().toISOString(),
          updatedBy: root.auth.user!.fullName,
        } satisfies SubscriptionState,
      };
    }

    return apiRequest<{ subscription: SubscriptionState }>('/api/tariffs/select', {
      method: 'POST',
      token: getToken(getState),
      body: payload,
    });
  }
);

export const runAiAnalysis = createAsyncThunk(
  'workspace/runAiAnalysis',
  async (question: string, { getState }) => {
    const root = getRoot(getState);
    if (root.auth.isDemoMode) {
      throw new Error('AI Biznes-tahlilchi serverda haqiqiy Ega yoki Menejer sessiyasi bilan ishlaydi.');
    }
    return apiRequest<{ analysis: string; model: string; thinkingLevel: string }>('/api/ai/analyze', {
      method: 'POST',
      token: getToken(getState),
      body: { question },
    });
  }
);

const workspaceSlice = createSlice({
  name: 'workspace',
  initialState,
  reducers: {
    setActiveBranchId(state, action: PayloadAction<string>) {
      state.activeBranchId = action.payload;
    },
    clearLastZReport(state) {
      state.lastZReport = null;
    },
    resetWorkspace() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWorkspace.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchWorkspace.fulfilled, (state, action) => {
        state.loading = false;
        state.loaded = true;
        state.businessName = action.payload.businessName;
        state.subscription = action.payload.subscription;
        state.branches = action.payload.branches;
        if (!state.activeBranchId && action.payload.branches.length > 0) {
          state.activeBranchId = action.payload.branches[0].id;
        }
        state.products = action.payload.products;
        state.shifts = action.payload.shifts;
        state.sales = action.payload.sales;
        state.stockMovements = action.payload.stockMovements;
        state.staff = action.payload.staff;
        state.auditLogs = action.payload.auditLogs;
      })
      .addCase(fetchWorkspace.rejected, (state) => {
        state.loading = false;
      })
      .addCase(completeSale.pending, (state) => {
        state.submitting = true;
      })
      .addCase(completeSale.fulfilled, (state, action) => {
        state.submitting = false;
        state.sales.unshift(action.payload.receipt);
        state.products = action.payload.products;
      })
      .addCase(completeSale.rejected, (state) => {
        state.submitting = false;
      })
      .addCase(refundSale.fulfilled, (state, action) => {
        const idx = state.sales.findIndex((s) => s.id === action.payload.receipt.id);
        if (idx >= 0) state.sales[idx] = action.payload.receipt;
        state.products = action.payload.products;
      })
      .addCase(createProduct.fulfilled, (state, action) => {
        state.products.unshift(action.payload.product);
      })
      .addCase(adjustStock.fulfilled, (state, action) => {
        const idx = state.products.findIndex((p) => p.id === action.payload.product.id);
        if (idx >= 0) state.products[idx] = action.payload.product;
        state.stockMovements.unshift(action.payload.movement);
      })
      .addCase(openShift.fulfilled, (state, action) => {
        state.shifts.unshift(action.payload.shift);
      })
      .addCase(closeShift.fulfilled, (state, action) => {
        const idx = state.shifts.findIndex((s) => s.id === action.payload.shift.id);
        if (idx >= 0) state.shifts[idx] = action.payload.shift;
        state.lastZReport = action.payload.zReport;
      })
      .addCase(createStaff.fulfilled, (state, action) => {
        state.staff.push(action.payload.staff);
      })
      .addCase(updateStaff.fulfilled, (state, action) => {
        const idx = state.staff.findIndex((u) => u.id === action.payload.staff.id);
        if (idx >= 0) state.staff[idx] = action.payload.staff;
      })
      .addCase(createBranch.fulfilled, (state, action) => {
        state.branches.push(action.payload.branch);
      })
      .addCase(selectTariff.fulfilled, (state, action) => {
        state.subscription = action.payload.subscription;
      })
      .addCase(runAiAnalysis.pending, (state) => {
        state.aiLoading = true;
        state.aiError = null;
      })
      .addCase(runAiAnalysis.fulfilled, (state, action) => {
        state.aiLoading = false;
        state.aiAnalysis = action.payload.analysis;
        state.aiMeta = { model: action.payload.model, thinkingLevel: action.payload.thinkingLevel };
      })
      .addCase(runAiAnalysis.rejected, (state, action) => {
        state.aiLoading = false;
        state.aiError = action.error.message || 'AI tahlilida xatolik yuz berdi.';
      });
  },
});

export const { setActiveBranchId, clearLastZReport, resetWorkspace } = workspaceSlice.actions;
export default workspaceSlice.reducer;
