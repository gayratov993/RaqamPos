import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CartItem, PaymentMethod, PaymentSplit, Product, SaleReceipt } from '../../shared/posLogic';

export interface HeldOrder {
  id: string;
  label: string;
  items: CartItem[];
  discountPercent: number;
  vatEnabled: boolean;
  createdAt: string;
}

export interface PosState {
  cart: CartItem[];
  heldOrders: HeldOrder[];
  searchQuery: string;
  selectedCategory: string;
  discountPercent: number;
  vatEnabled: boolean;
  paymentMethod: PaymentMethod;
  cashReceived: string;
  paymentSplit: PaymentSplit;
  customerName: string;
  customerPhone: string;
  lastReceipt: SaleReceipt | null;
}

const initialState: PosState = {
  cart: [],
  heldOrders: [],
  searchQuery: '',
  selectedCategory: 'Barchasi',
  discountPercent: 0,
  vatEnabled: false,
  paymentMethod: 'cash',
  cashReceived: '',
  paymentSplit: { cash: 0, card: 0, digital: 0 },
  customerName: '',
  customerPhone: '',
  lastReceipt: null,
};

const posSlice = createSlice({
  name: 'pos',
  initialState,
  reducers: {
    addToCart(state, action: PayloadAction<Product>) {
      const p = action.payload;
      if (p.stock <= 0) return;
      const existing = state.cart.find((item) => item.productId === p.id);
      if (existing) {
        if (existing.quantity + 1 <= p.stock) {
          existing.quantity += 1;
        }
      } else {
        state.cart.push({
          productId: p.id,
          name: p.name,
          sku: p.sku,
          unit: p.unit,
          unitPrice: p.salePrice,
          costPrice: p.costPrice,
          quantity: 1,
        });
      }
    },
    updateCartQuantity(state, action: PayloadAction<{ productId: string; quantity: number; maxStock: number }>) {
      const { productId, quantity, maxStock } = action.payload;
      if (quantity <= 0) {
        state.cart = state.cart.filter((i) => i.productId !== productId);
        return;
      }
      const item = state.cart.find((i) => i.productId === productId);
      if (item) {
        item.quantity = Math.min(quantity, maxStock);
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      state.cart = state.cart.filter((i) => i.productId !== action.payload);
    },
    clearCart(state) {
      state.cart = [];
      state.discountPercent = 0;
      state.cashReceived = '';
      state.customerName = '';
      state.customerPhone = '';
      state.paymentSplit = { cash: 0, card: 0, digital: 0 };
    },
    holdCurrentOrder(state, action: PayloadAction<string | undefined>) {
      if (state.cart.length === 0) return;
      const idx = state.heldOrders.length + 1;
      state.heldOrders.unshift({
        id: `hold-${Date.now()}`,
        label: action.payload?.trim() || `Kechiktirilgan chek #${idx}`,
        items: state.cart,
        discountPercent: state.discountPercent,
        vatEnabled: state.vatEnabled,
        createdAt: new Date().toISOString(),
      });
      state.cart = [];
      state.discountPercent = 0;
    },
    resumeHeldOrder(state, action: PayloadAction<string>) {
      const target = state.heldOrders.find((h) => h.id === action.payload);
      if (!target) return;
      state.cart = target.items;
      state.discountPercent = target.discountPercent;
      state.vatEnabled = target.vatEnabled;
      state.heldOrders = state.heldOrders.filter((h) => h.id !== action.payload);
    },
    setSearchQuery(state, action: PayloadAction<string>) {
      state.searchQuery = action.payload;
    },
    setSelectedCategory(state, action: PayloadAction<string>) {
      state.selectedCategory = action.payload;
    },
    setDiscountPercent(state, action: PayloadAction<number>) {
      state.discountPercent = Math.min(50, Math.max(0, action.payload || 0));
    },
    setVatEnabled(state, action: PayloadAction<boolean>) {
      state.vatEnabled = action.payload;
    },
    setPaymentMethod(state, action: PayloadAction<PaymentMethod>) {
      state.paymentMethod = action.payload;
    },
    setCashReceived(state, action: PayloadAction<string>) {
      state.cashReceived = action.payload;
    },
    setPaymentSplit(state, action: PayloadAction<PaymentSplit>) {
      state.paymentSplit = action.payload;
    },
    setCustomerName(state, action: PayloadAction<string>) {
      state.customerName = action.payload;
    },
    setCustomerPhone(state, action: PayloadAction<string>) {
      state.customerPhone = action.payload;
    },
    setLastReceipt(state, action: PayloadAction<SaleReceipt | null>) {
      state.lastReceipt = action.payload;
    },
  },
});

export const {
  addToCart,
  updateCartQuantity,
  removeFromCart,
  clearCart,
  holdCurrentOrder,
  resumeHeldOrder,
  setSearchQuery,
  setSelectedCategory,
  setDiscountPercent,
  setVatEnabled,
  setPaymentMethod,
  setCashReceived,
  setPaymentSplit,
  setCustomerName,
  setCustomerPhone,
  setLastReceipt,
} = posSlice.actions;

export default posSlice.reducer;
