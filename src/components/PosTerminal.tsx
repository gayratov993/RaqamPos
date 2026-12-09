import React, { useMemo, useState } from 'react';
import {
  Barcode,
  PauseCircle,
  PlayCircle,
  Printer,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  calculateCartTotals,
  formatUZS,
  hasPermission,
  normalizePaymentSplit,
  type PaymentMethod,
} from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  addToCart,
  clearCart,
  holdCurrentOrder,
  removeFromCart,
  resumeHeldOrder,
  setCashReceived,
  setCustomerName,
  setCustomerPhone,
  setDiscountPercent,
  setLastReceipt,
  setPaymentMethod,
  setPaymentSplit,
  setSearchQuery,
  setSelectedCategory,
  setVatEnabled,
  updateCartQuantity,
} from '../store/slices/posSlice';
import { completeSale } from '../store/slices/workspaceSlice';
import { setActiveTab, showToast } from '../store/slices/uiSlice';

const PAYMENT_OPTIONS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Naqd' },
  { id: 'uzcard', label: 'Uzcard' },
  { id: 'humo', label: 'Humo' },
  { id: 'payme', label: 'Payme' },
  { id: 'click', label: 'Click' },
  { id: 'mixed', label: 'Aralash' },
];

export const PosTerminal: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { products, shifts, branches, activeBranchId, submitting, businessName } = useAppSelector(
    (s) => s.workspace
  );
  const {
    cart,
    heldOrders,
    searchQuery,
    selectedCategory,
    discountPercent,
    vatEnabled,
    paymentMethod,
    cashReceived,
    paymentSplit,
    customerName,
    customerPhone,
    lastReceipt,
  } = useAppSelector((s) => s.pos);

  const [showHeldModal, setShowHeldModal] = useState(false);

  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];
  const openShift = shifts.find((s) => s.branchId === activeBranch?.id && s.status === 'open');
  const canDiscount = user ? hasPermission(user.role, 'pos:discount') : false;

  const categories = useMemo(() => {
    const cats = Array.from(new Set(products.filter((p) => p.active).map((p) => p.category)));
    return ['Barchasi', ...cats];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.active) return false;
      if (selectedCategory !== 'Barchasi' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, searchQuery, selectedCategory]);

  const totals = useMemo(
    () => calculateCartTotals(cart, canDiscount ? discountPercent : 0, vatEnabled),
    [cart, canDiscount, discountPercent, vatEnabled]
  );

  const numericCashReceived = cashReceived.trim() === '' ? totals.total : Number(cashReceived);
  const cashChange =
    paymentMethod === 'cash' && Number.isFinite(numericCashReceived)
      ? Math.max(0, Math.round(numericCashReceived) - totals.total)
      : 0;

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const exactMatch = products.find(
      (p) => p.active && (p.barcode.toLowerCase() === q || p.sku.toLowerCase() === q)
    );
    if (exactMatch) {
      if (exactMatch.stock <= 0) {
        dispatch(showToast({ type: 'error', message: `"${exactMatch.name}" omborda qolmagan.` }));
        return;
      }
      dispatch(addToCart(exactMatch));
      dispatch(setSearchQuery(''));
    }
  };

  const handleCheckout = async () => {
    if (!activeBranch) return;
    if (!openShift) {
      dispatch(showToast({ type: 'error', message: 'Sotuv qilishdan oldin kassa smenasini oching.' }));
      return;
    }
    if (cart.length === 0) {
      dispatch(showToast({ type: 'error', message: 'Savat bo‘sh.' }));
      return;
    }

    const paymentCheck = normalizePaymentSplit(
      paymentMethod,
      totals.total,
      paymentSplit,
      paymentMethod === 'cash' ? numericCashReceived : undefined
    );
    if (!paymentCheck.valid) {
      dispatch(showToast({ type: 'error', message: paymentCheck.error || 'To‘lov summasi noto‘g‘ri.' }));
      return;
    }

    const res = await dispatch(
      completeSale({
        branchId: activeBranch.id,
        items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
        discountPercent: canDiscount ? discountPercent : 0,
        vatEnabled,
        paymentMethod,
        paymentSplit: paymentMethod === 'mixed' ? paymentSplit : undefined,
        cashReceived: paymentMethod === 'cash' ? numericCashReceived : undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
      })
    );

    if (completeSale.fulfilled.match(res)) {
      dispatch(setLastReceipt(res.payload.receipt));
      dispatch(clearCart());
      dispatch(showToast({ type: 'success', message: `Chek ${res.payload.receipt.receiptNumber} muvaffaqiyatli yakunlandi.` }));
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Sotuvni saqlashda xatolik.' }));
    }
  };

  return (
    <div className="space-y-5">
      {/* Shift Warning Banner if Closed */}
      {!openShift && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
          <span>
            <strong>{activeBranch?.name}</strong> filialida hozircha ochiq smena yo‘q. Chek urish uchun avval smena oching.
          </span>
          <button
            type="button"
            onClick={() => dispatch(setActiveTab('shifts'))}
            className="rounded-lg bg-amber-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0"
          >
            Smena ochishga o‘tish
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Product Grid & Search */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                aria-label="Tovar nomi, SKU yoki shtrix-kod qidiruvi"
                value={searchQuery}
                onChange={(e) => dispatch(setSearchQuery(e.target.value))}
                onKeyDown={handleBarcodeEnter}
                placeholder="Nomi, SKU yoki shtrix-kod bo‘yicha qidirish (Enter — qo‘shish)..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
              <Barcode className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>

            {heldOrders.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHeldModal(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <PlayCircle className="h-4 w-4 text-amber-600" />
                <span>Kechiktirilganlar ({heldOrders.length})</span>
              </button>
            )}
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => dispatch(setSelectedCategory(cat))}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Products Grid */}
          {filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-medium text-slate-700">Qidiruv bo‘yicha tovar topilmadi.</p>
              <button
                type="button"
                onClick={() => {
                  dispatch(setSearchQuery(''));
                  dispatch(setSelectedCategory('Barchasi'));
                }}
                className="mt-3 text-xs font-semibold text-emerald-700 hover:underline"
              >
                Filtrni tozalash
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.productId === product.id)?.quantity ?? 0;
                const outOfStock = product.stock <= 0;
                const lowStock = product.stock > 0 && product.stock <= product.minStock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => dispatch(addToCart(product))}
                    className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                      outOfStock
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-60'
                        : inCart > 0
                          ? 'border-emerald-600 bg-emerald-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div>
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-slate-100 border border-slate-200/80">
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-slate-100 via-stone-100 to-slate-200 p-3">
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                              <span>{product.sku}</span>
                              <span>{product.unit}</span>
                            </div>
                            <div className="flex items-end justify-between">
                              <span className="text-xs font-medium text-slate-700 line-clamp-1">
                                {product.category}
                              </span>
                              <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                                <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
                              </svg>
                            </div>
                          </div>
                        )}
                      </div>
                      <p className="mt-2.5 text-xs text-slate-500">
                        {product.sku} ·{' '}
                        <span className={outOfStock ? 'text-red-600 font-semibold' : lowStock ? 'text-amber-700 font-medium' : ''}>
                          {outOfStock ? 'Tugagan' : `${product.stock} ${product.unit}`}
                        </span>
                      </p>
                      <h3 className="mt-1 line-clamp-2 text-sm font-semibold text-slate-900">
                        {product.name}
                      </h3>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5">
                      <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {formatUZS(product.salePrice)}
                      </span>
                      {inCart > 0 && (
                        <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                          {inCart}×
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Dark High-Contrast Checkout Panel */}
        <div id="pos-checkout-panel" className="lg:col-span-5 rounded-xl bg-slate-900 p-5 text-white">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Joriy chek</h2>
              <p className="text-xs text-slate-400">
                {activeBranch?.name} · {openShift ? 'Smena ochiq' : 'Smena yopiq'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => dispatch(holdCurrentOrder(customerName))}
                title="Chekni kechiktirish"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 whitespace-nowrap"
              >
                <PauseCircle className="h-3.5 w-3.5" />
                <span>Ushlab turish</span>
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => dispatch(clearCart())}
                aria-label="Savatni tozalash"
                className="rounded-lg border border-slate-700 p-1.5 text-slate-300 hover:bg-slate-800 hover:text-red-400 disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Cart Items */}
          <div className="mt-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
            {cart.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-700 py-8 text-center text-xs text-slate-400">
                Chapdagi katalogdan tovar tanlang yoki shtrix-kodni skanerlang
              </div>
            ) : (
              cart.map((item) => {
                const catalogProd = products.find((p) => p.id === item.productId);
                const maxStock = catalogProd?.stock ?? item.quantity;
                return (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-800/80 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{item.name}</p>
                      <p className="font-mono text-xs text-slate-400 tabular-nums">
                        {formatUZS(item.unitPrice)} / {item.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={`${item.name} miqdorini kamaytirish`}
                        onClick={() =>
                          dispatch(
                            updateCartQuantity({
                              productId: item.productId,
                              quantity: item.quantity - 1,
                              maxStock,
                            })
                          )
                        }
                        className="h-7 w-7 rounded bg-slate-700 text-sm font-bold text-white hover:bg-slate-600"
                      >
                        -
                      </button>
                      <span className="w-7 text-center font-mono text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`${item.name} miqdorini oshirish`}
                        onClick={() =>
                          dispatch(
                            updateCartQuantity({
                              productId: item.productId,
                              quantity: item.quantity + 1,
                              maxStock,
                            })
                          )
                        }
                        className="h-7 w-7 rounded bg-slate-700 text-sm font-bold text-white hover:bg-slate-600"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        aria-label={`${item.name} o‘chirish`}
                        onClick={() => dispatch(removeFromCart(item.productId))}
                        className="ml-1 text-slate-400 hover:text-red-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Discount, VAT & Customer */}
          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-800 pt-4">
            <div>
              <label htmlFor="pos-customer-name" className="block text-xs text-slate-400">
                Mijoz ismi (ixtiyoriy)
              </label>
              <input
                id="pos-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => dispatch(setCustomerName(e.target.value))}
                placeholder="Mijoz..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pos-customer-phone" className="block text-xs text-slate-400">
                Telefon (ixtiyoriy)
              </label>
              <input
                id="pos-customer-phone"
                type="text"
                value={customerPhone}
                onChange={(e) => dispatch(setCustomerPhone(e.target.value))}
                placeholder="+998 90..."
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pos-discount" className="block text-xs text-slate-400">
                Chegirma % {canDiscount ? '(0–50%)' : '(Menejer ruxsati)'}
              </label>
              <input
                id="pos-discount"
                type="number"
                min={0}
                max={50}
                disabled={!canDiscount}
                value={canDiscount ? discountPercent : 0}
                onChange={(e) => dispatch(setDiscountPercent(Number(e.target.value)))}
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-mono text-xs text-white disabled:opacity-50 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div className="flex items-end">
              <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-200">
                <span>QQS (12%)</span>
                <input
                  type="checkbox"
                  checked={vatEnabled}
                  onChange={(e) => dispatch(setVatEnabled(e.target.checked))}
                  className="h-4 w-4 accent-emerald-500"
                />
              </label>
            </div>
          </div>

          {/* Payment Method */}
          <div className="mt-4 border-t border-slate-800 pt-4">
            <p className="text-xs font-medium text-slate-400">To‘lov usuli</p>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {PAYMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => dispatch(setPaymentMethod(opt.id))}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    paymentMethod === opt.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {paymentMethod === 'cash' && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pos-cash-received" className="text-xs text-slate-400">
                    Mijoz bergan naqd pul:
                  </label>
                  <button
                    type="button"
                    onClick={() => dispatch(setCashReceived(String(totals.total)))}
                    className="text-xs font-medium text-emerald-400 hover:underline"
                  >
                    Aniq summa
                  </button>
                </div>
                <input
                  id="pos-cash-received"
                  type="number"
                  min={0}
                  value={cashReceived}
                  onChange={(e) => dispatch(setCashReceived(e.target.value))}
                  placeholder={String(totals.total)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 font-mono text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Qaytim:</span>
                  <span className="font-mono font-semibold text-emerald-400 tabular-nums">
                    {formatUZS(cashChange)}
                  </span>
                </div>
              </div>
            )}

            {paymentMethod === 'mixed' && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-400">Naqd</label>
                  <input
                    type="number"
                    min={0}
                    value={paymentSplit.cash}
                    onChange={(e) =>
                      dispatch(setPaymentSplit({ ...paymentSplit, cash: Number(e.target.value) || 0 }))
                    }
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Karta</label>
                  <input
                    type="number"
                    min={0}
                    value={paymentSplit.card}
                    onChange={(e) =>
                      dispatch(setPaymentSplit({ ...paymentSplit, card: Number(e.target.value) || 0 }))
                    }
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Payme/Click</label>
                  <input
                    type="number"
                    min={0}
                    value={paymentSplit.digital}
                    onChange={(e) =>
                      dispatch(setPaymentSplit({ ...paymentSplit, digital: Number(e.target.value) || 0 }))
                    }
                    className="mt-1 w-full rounded border border-slate-700 bg-slate-800 px-2 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Totals & Pay Action */}
          <div className="mt-4 space-y-1.5 border-t border-slate-800 pt-4 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Oraliq summa</span>
              <span className="font-mono tabular-nums">{formatUZS(totals.subtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-amber-400">
                <span>Chegirma ({discountPercent}%)</span>
                <span className="font-mono tabular-nums">-{formatUZS(totals.discountAmount)}</span>
              </div>
            )}
            {totals.taxAmount > 0 && (
              <div className="flex justify-between text-slate-400">
                <span>QQS (12%)</span>
                <span className="font-mono tabular-nums">{formatUZS(totals.taxAmount)}</span>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-2">
              <span className="text-base font-semibold text-white">Jami to‘lov</span>
              <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {formatUZS(totals.total)}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting || cart.length === 0 || !openShift}
              onClick={handleCheckout}
              className="mt-4 w-full rounded-lg bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? 'Chek rasmiylashtirilmoqda...' : `To‘lovni yakunlash — ${formatUZS(totals.total)}`}
            </button>
          </div>
        </div>
      </div>

      {/* Held Orders Modal */}
      {showHeldModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">Kechiktirilgan cheklar</h3>
              <button
                type="button"
                aria-label="Yopish"
                onClick={() => setShowHeldModal(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {heldOrders.map((h) => (
                <div
                  key={h.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{h.label}</p>
                    <p className="text-xs text-slate-500">{h.items.length} ta pozitsiya</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch(resumeHeldOrder(h.id));
                      setShowHeldModal(false);
                    }}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    Davom ettirish
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fiscal Receipt Modal */}
      {lastReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 no-print">
              <h3 className="font-display text-base font-bold text-slate-900">Fiskal savdo cheki</h3>
              <button
                type="button"
                aria-label="Chek oynasini yopish"
                onClick={() => dispatch(setLastReceipt(null))}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 font-mono text-xs text-slate-800 space-y-2">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <p className="text-sm font-bold text-slate-900">{businessName}</p>
                <p className="text-slate-500">{lastReceipt.branchName}</p>
                <p className="mt-1">Chek: {lastReceipt.receiptNumber}</p>
                <p className="text-slate-500">{new Date(lastReceipt.createdAt).toLocaleString('uz-UZ')}</p>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-300 py-2">
                {lastReceipt.items.map((it) => (
                  <div key={it.productId} className="flex justify-between gap-2">
                    <span className="truncate">
                      {it.name} ({it.quantity}×{it.unitPrice})
                    </span>
                    <span className="shrink-0 tabular-nums">{formatUZS(it.lineTotal)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 pt-1">
                {lastReceipt.discountAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Chegirma:</span>
                    <span>-{formatUZS(lastReceipt.discountAmount)}</span>
                  </div>
                )}
                {lastReceipt.taxAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>QQS (12%):</span>
                    <span>{formatUZS(lastReceipt.taxAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-1">
                  <span>JAMI:</span>
                  <span>{formatUZS(lastReceipt.total)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>To‘lov ({lastReceipt.paymentMethod}):</span>
                  <span>{formatUZS(lastReceipt.total)}</span>
                </div>
                {lastReceipt.changeGiven > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Qaytim:</span>
                    <span>{formatUZS(lastReceipt.changeGiven)}</span>
                  </div>
                )}
              </div>

              <div className="border-t border-dashed border-slate-300 pt-3 text-center">
                <p className="text-[11px] text-slate-500">OFD Fiskal belgi: {lastReceipt.fiscalCode}</p>
                <div className="mt-2 inline-flex h-16 w-16 items-center justify-center rounded border border-slate-300 bg-slate-50 p-1">
                  <svg viewBox="0 0 32 32" className="h-full w-full fill-slate-900" aria-label="Fiskal QR kod">
                    <rect x="2" y="2" width="10" height="10" />
                    <rect x="4" y="4" width="6" height="6" fill="white" />
                    <rect x="5" y="5" width="4" height="4" />
                    <rect x="20" y="2" width="10" height="10" />
                    <rect x="22" y="4" width="6" height="6" fill="white" />
                    <rect x="23" y="5" width="4" height="4" />
                    <rect x="2" y="20" width="10" height="10" />
                    <rect x="4" y="22" width="6" height="6" fill="white" />
                    <rect x="5" y="23" width="4" height="4" />
                    <rect x="14" y="4" width="4" height="4" />
                    <rect x="14" y="14" width="6" height="6" />
                    <rect x="22" y="16" width="6" height="4" />
                    <rect x="16" y="24" width="8" height="4" />
                    <rect x="26" y="22" width="4" height="8" />
                  </svg>
                </div>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                <span>Chop etish</span>
              </button>
              <button
                type="button"
                onClick={() => dispatch(setLastReceipt(null))}
                className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Yangi savdo
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Mobile Sticky Cart Summary Bar (<= 15% viewport height) */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-30 border-t border-slate-800 bg-slate-900 px-4 py-2.5 text-white lg:hidden no-print">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-slate-400">
                {cart.reduce((s, i) => s + i.quantity, 0)} ta tovar
              </p>
              <p className="font-mono text-sm font-bold text-emerald-400 tabular-nums">
                {formatUZS(totals.total)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                document.getElementById('pos-checkout-panel')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Chekka o‘tish
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
