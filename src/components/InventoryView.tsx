import React, { useMemo, useState } from 'react';
import { ArrowDownUp, Plus, Search, X } from 'lucide-react';
import { formatUZS, hasPermission, TARIFF_PLANS, type Product } from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { adjustStock, createProduct } from '../store/slices/workspaceSlice';
import { showToast } from '../store/slices/uiSlice';

export const InventoryView: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { products, stockMovements, subscription } = useAppSelector((s) => s.workspace);

  const canWrite = user ? hasPermission(user.role, 'inventory:write') : false;
  const plan = TARIFF_PLANS[subscription.planId];

  const [query, setQuery] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);

  // Add Product Form State
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [category, setCategory] = useState('Qahva va Ichimliklar');
  const [unit, setUnit] = useState<Product['unit']>('dona');
  const [costPrice, setCostPrice] = useState('');
  const [salePrice, setSalePrice] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('5');
  const [saving, setSaving] = useState(false);

  // Stock Adjustment State
  const [adjType, setAdjType] = useState<'intake' | 'writeoff'>('intake');
  const [adjQty, setAdjQty] = useState('');
  const [adjReason, setAdjReason] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (lowStockOnly && p.stock > p.minStock) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, query, lowStockOnly]);

  const totalStockCost = useMemo(
    () => products.reduce((sum, p) => sum + p.costPrice * p.stock, 0),
    [products]
  );
  const lowStockCount = useMemo(
    () => products.filter((p) => p.active && p.stock <= p.minStock).length,
    [products]
  );

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await dispatch(
      createProduct({
        name,
        sku,
        barcode: barcode || undefined,
        category,
        unit,
        costPrice: Number(costPrice),
        salePrice: Number(salePrice),
        stock: Number(stock),
        minStock: Number(minStock),
      })
    );
    setSaving(false);
    if (createProduct.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `"${res.payload.product.name}" omborga qo‘shildi.` }));
      setShowAddModal(false);
      setName('');
      setSku('');
      setBarcode('');
      setCostPrice('');
      setSalePrice('');
      setStock('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Tovar qo‘shishda xatolik.' }));
    }
  };

  const handleAdjustStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    const res = await dispatch(
      adjustStock({
        productId: adjustTarget.id,
        type: adjType,
        quantity: Number(adjQty),
        reason: adjReason,
      })
    );
    setSaving(false);
    if (adjustStock.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Ombor qoldig‘i yangilandi.' }));
      setAdjustTarget(null);
      setAdjQty('');
      setAdjReason('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Qoldiqni yangilashda xatolik.' }));
    }
  };

  return (
    <div className="space-y-6">
      {/* Inventory KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Jami tovarlar (SKU)</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {products.length} / {plan.maxProducts}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Ombordagi tannarx qiymati</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatUZS(totalStockCost)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Kam qolgan tovarlar</p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${lowStockCount > 0 ? 'text-amber-600' : 'text-emerald-700'}`}>
            {lowStockCount} ta
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Oxirgi harakatlar</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stockMovements.length} ta
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tovar nomi, SKU yoki kategoriya bo‘yicha qidirish..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setLowStockOnly((v) => !v)}
            className={`rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              lowStockOnly
                ? 'border-amber-600 bg-amber-50 text-amber-900'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Faqat kam qolganlar ({lowStockCount})
          </button>
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Yangi tovar qo‘shish</span>
          </button>
        )}
      </div>

      {/* Product Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3.5">Tovar / SKU</th>
                <th className="px-5 py-3.5">Kategoriya</th>
                <th className="px-5 py-3.5 text-right">Tannarx</th>
                <th className="px-5 py-3.5 text-right">Sotuv narxi</th>
                <th className="px-5 py-3.5 text-right">Marja</th>
                <th className="px-5 py-3.5 text-right">Qoldiq</th>
                {canWrite && <th className="px-5 py-3.5 text-right">Amal</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((p) => {
                const margin = p.salePrice > 0 ? Math.round(((p.salePrice - p.costPrice) / p.salePrice) * 100) : 0;
                const isLow = p.stock <= p.minStock;
                return (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <p className="font-mono text-xs text-slate-500">
                        {p.sku} · {p.barcode}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{p.category}</td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-slate-600">
                      {formatUZS(p.costPrice)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatUZS(p.salePrice)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-emerald-700">
                      {margin}%
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums">
                      <span className={p.stock <= 0 ? 'text-red-600' : isLow ? 'text-amber-700' : 'text-slate-900'}>
                        {p.stock} {p.unit}
                      </span>
                    </td>
                    {canWrite && (
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustTarget(p);
                            setAdjType('intake');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap"
                        >
                          <ArrowDownUp className="h-3.5 w-3.5" />
                          <span>Kirim / Chiqim</span>
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Stock Movements */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-bold text-slate-900">Ombor harakati jurnali</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Tovar</th>
                <th className="px-5 py-3">Turi</th>
                <th className="px-5 py-3 text-right">O‘zgarish</th>
                <th className="px-5 py-3 text-right">Yangi qoldiq</th>
                <th className="px-5 py-3">Sabab / Xodim</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {stockMovements.slice(0, 15).map((m) => (
                <tr key={m.id}>
                  <td className="px-5 py-3 font-medium text-slate-900">{m.productName}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {m.type === 'intake'
                      ? 'Kirim'
                      : m.type === 'writeoff'
                        ? 'Chiqim'
                        : m.type === 'sale'
                          ? 'Sotuv'
                          : 'Qaytarish'}
                  </td>
                  <td
                    className={`px-5 py-3 text-right font-mono font-semibold tabular-nums ${
                      m.quantityDelta > 0 ? 'text-emerald-700' : 'text-slate-800'
                    }`}
                  >
                    {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-slate-700">{m.newStock}</td>
                  <td className="px-5 py-3 text-xs text-slate-600">
                    {m.reason} · {m.actorName}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">Yangi tovar qo‘shish</h3>
              <button
                type="button"
                aria-label="Yopish"
                onClick={() => setShowAddModal(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="mt-4 grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700">Tovar nomi</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masalan: Kapuchino 300ml"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">SKU kodi</label>
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="COF-120"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Shtrix-kod (ixtiyoriy)</label>
                <input
                  type="text"
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="478001100120"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Kategoriya</label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">O‘lchov birligi</label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as Product['unit'])}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="dona">dona</option>
                  <option value="porsiya">porsiya</option>
                  <option value="kg">kg</option>
                  <option value="litr">litr</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Tannarx (so‘m)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={costPrice}
                  onChange={(e) => setCostPrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sotuv narxi (so‘m)</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={salePrice}
                  onChange={(e) => setSalePrice(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Boshlang‘ich qoldiq</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Minimal ogohlantirish qoldig‘i</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={minStock}
                  onChange={(e) => setMinStock(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div className="col-span-2 mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">{adjustTarget.name}</h3>
              <button
                type="button"
                aria-label="Yopish"
                onClick={() => setAdjustTarget(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Hozirgi qoldiq: <strong className="font-mono">{adjustTarget.stock} {adjustTarget.unit}</strong>
            </p>
            <form onSubmit={handleAdjustStock} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAdjType('intake')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    adjType === 'intake' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Kirim (+)
                </button>
                <button
                  type="button"
                  onClick={() => setAdjType('writeoff')}
                  className={`rounded-lg py-2 text-xs font-semibold ${
                    adjType === 'writeoff' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Chiqim / Spisanie (-)
                </button>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Miqdor ({adjustTarget.unit})</label>
                <input
                  type="number"
                  min={0.01}
                  step="0.01"
                  required
                  value={adjQty}
                  onChange={(e) => setAdjQty(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Sabab / Hujjat raqami</label>
                <input
                  type="text"
                  required
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="Masalan: Yetkazib beruvchi nakladnoyi #45"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {saving ? 'Saqlanmoqda...' : 'Tasdiqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
