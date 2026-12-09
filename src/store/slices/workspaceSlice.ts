import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  AuditLogEntry,
  Branch,
  PaymentMethod,
  PaymentSplit,
  Product,
  SaleReceipt,
  Shift,
  ShiftZReport,
  StaffUserPublic,
  StockMovement,
  SubscriptionState,
  TariffPlanId,
  UserRole,
} from '../../shared/posLogic';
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

export const fetchWorkspace = createAsyncThunk('workspace/fetch', async (_, { getState }) => {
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
