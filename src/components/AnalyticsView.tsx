import React, { useMemo, useState } from 'react';
import { Brain, RotateCcw, X } from 'lucide-react';
import { formatUZS, hasPermission, TARIFF_PLANS, type SaleReceipt } from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { refundSale, runAiAnalysis } from '../store/slices/workspaceSlice';
import { showToast } from '../store/slices/uiSlice';

export const AnalyticsView: React.FC = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const { sales, subscription, aiAnalysis, aiMeta, aiLoading, aiError } = useAppSelector((s) => s.workspace);

  const canRefund = user ? hasPermission(user.role, 'pos:refund') : false;
  const plan = TARIFF_PLANS[subscription.planId];

  const [aiQuestion, setAiQuestion] = useState(
    'Oxirgi savdolar, eng daromadli tovarlar va kam qolgan mahsulotlarni to‘ldirish bo‘yicha aniq tavsiyalar bering.'
  );
  const [refundTarget, setRefundTarget] = useState<SaleReceipt | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundSubmitting, setRefundSubmitting] = useState(false);

  const metrics = useMemo(() => {
    const completed = sales.filter((s) => s.status === 'completed');
    const refunded = sales.filter((s) => s.status === 'refunded');
    const revenue = completed.reduce((sum, s) => sum + s.total, 0);
    const profit = completed.reduce((sum, s) => sum + s.profit, 0);
    const avgCheck = completed.length > 0 ? Math.round(revenue / completed.length) : 0;

    let cashTotal = 0;
    let cardTotal = 0;
    let digitalTotal = 0;
    for (const s of completed) {
      cashTotal += s.paymentSplit.cash;
      cardTotal += s.paymentSplit.card;
      digitalTotal += s.paymentSplit.digital;
    }

    return {
      completedCount: completed.length,
      refundedCount: refunded.length,
      revenue,
      profit,
      avgCheck,
      cashTotal,
      cardTotal,
      digitalTotal,
    };
  }, [sales]);

  const handleRunAi = async (e: React.FormEvent) => {
    e.preventDefault();
    await dispatch(runAiAnalysis(aiQuestion));
  };

  const handleRefundSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundTarget) return;
    setRefundSubmitting(true);
    const res = await dispatch(refundSale({ saleId: refundTarget.id, reason: refundReason }));
    setRefundSubmitting(false);
    if (refundSale.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `${refundTarget.receiptNumber} qaytarildi va ombor tiklandi.` }));
      setRefundTarget(null);
      setRefundReason('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Qaytarishda xatolik.' }));
    }
  };

  const totalPayments = metrics.cashTotal + metrics.cardTotal + metrics.digitalTotal;
  const pct = (val: number) => (totalPayments > 0 ? Math.round((val / totalPayments) * 100) : 0);

  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Sof tushum</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatUZS(metrics.revenue)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Yalpi foyda</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {formatUZS(metrics.profit)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">O‘rtacha chek</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {formatUZS(metrics.avgCheck)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Cheklar / Qaytarishlar</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.completedCount} / {metrics.refundedCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Payment Breakdown */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-base font-bold text-slate-900">To‘lov turlari kesimi</h2>
          <div className="mt-5 space-y-4">
            {[
              { label: 'Naqd pul', amount: metrics.cashTotal, color: 'bg-emerald-600' },
              { label: 'Uzcard / Humo', amount: metrics.cardTotal, color: 'bg-slate-900' },
              { label: 'Payme / Click', amount: metrics.digitalTotal, color: 'bg-sky-600' },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-700">{row.label}</span>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    {formatUZS(row.amount)} ({pct(row.amount)}%)
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full ${row.color}`} style={{ width: `${pct(row.amount)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Business Analyst (High Thinking Mode) */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-slate-900">
                AI Biznes-tahlilchi (Chuqur fikrlash rejimi)
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {plan.aiInsightsEnabled ? `${plan.name} tarifi` : 'Biznes / Korporativ tarifida'}
            </span>
          </div>

          <form onSubmit={handleRunAi} className="mt-4 space-y-3">
            <textarea
              rows={2}
              value={aiQuestion}
              onChange={(e) => setAiQuestion(e.target.value)}
              placeholder="Savdo, foyda yoki ombor haqida savol bering..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Kam qolgan tovarlar bo‘yicha xarid rejasi tuzing',
                  'Qaysi tovarlar eng katta foyda keltirmoqda?',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAiQuestion(preset)}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <button
                type="submit"
                disabled={aiLoading || !plan.aiInsightsEnabled}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
              >
                {aiLoading ? 'AI chuqur tahlil qilmoqda...' : 'Tahlil qilish'}
              </button>
            </div>
          </form>

          {aiError && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
              {aiError}
            </div>
          )}

          {aiAnalysis && (
            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
              {aiMeta && (
                <p className="mb-2 font-mono text-[11px] text-slate-500">
                  {aiMeta.model} · ThinkingLevel: {aiMeta.thinkingLevel}
                </p>
              )}
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{aiAnalysis}</div>
            </div>
          )}
        </div>
      </div>

      {/* Sales Receipts Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-bold text-slate-900">Savdo cheklari jurnali</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Chek / Vaqt</th>
                <th className="px-5 py-3">Filial / Kassir</th>
                <th className="px-5 py-3">To‘lov</th>
                <th className="px-5 py-3">Holat</th>
                <th className="px-5 py-3 text-right">Summa</th>
                <th className="px-5 py-3 text-right">Foyda</th>
                {canRefund && <th className="px-5 py-3 text-right">Amal</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {sales.map((sale) => (
                <tr key={sale.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-mono font-semibold text-slate-900">{sale.receiptNumber}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {new Date(sale.createdAt).toLocaleString('uz-UZ')}
                    </p>
                  </td>
                  <td className="px-5 py-3">
                    <p className="text-slate-900">{sale.branchName}</p>
                    <p className="text-xs text-slate-500">{sale.cashierName}</p>
                  </td>
                  <td className="px-5 py-3 text-xs font-medium uppercase text-slate-700">{sale.paymentMethod}</td>
                  <td className="px-5 py-3 text-xs font-semibold">
                    <span className={sale.status === 'completed' ? 'text-emerald-700' : 'text-red-600'}>
                      {sale.status === 'completed' ? 'Yakunlangan' : 'Qaytarilgan'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatUZS(sale.total)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-emerald-700">
                    {sale.status === 'completed' ? formatUZS(sale.profit) : '—'}
                  </td>
                  {canRefund && (
                    <td className="px-5 py-3 text-right">
                      {sale.status === 'completed' ? (
                        <button
                          type="button"
                          onClick={() => setRefundTarget(sale)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Qaytarish</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Qaytarilgan</span>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Refund Modal */}
      {refundTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Chekni qaytarish ({refundTarget.receiptNumber})
              </h3>
              <button
                type="button"
                aria-label="Yopish"
                onClick={() => setRefundTarget(null)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Summa: <strong className="font-mono">{formatUZS(refundTarget.total)}</strong>. Barcha tovarlar omborga qaytariladi.
            </p>
            <form onSubmit={handleRefundSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700">Qaytarish sababi</label>
                <input
                  type="text"
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="Masalan: Mijoz xato tanlagan"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRefundTarget(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={refundSubmitting}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                >
                  {refundSubmitting ? 'Qaytarilmoqda...' : 'Tasdiqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
