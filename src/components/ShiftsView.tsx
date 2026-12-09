import React, { useMemo, useState } from 'react';
import { computeShiftZReport, formatUZS } from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearLastZReport, closeShift, openShift } from '../store/slices/workspaceSlice';
import { showToast } from '../store/slices/uiSlice';

export const ShiftsView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { shifts, sales, branches, activeBranchId, lastZReport } = useAppSelector((s) => s.workspace);

  const activeBranch = branches.find((b) => b.id === activeBranchId) ?? branches[0];
  const currentOpenShift = shifts.find((s) => s.branchId === activeBranch?.id && s.status === 'open');

  const [openingCash, setOpeningCash] = useState('500000');
  const [openNotes, setOpenNotes] = useState('');
  const [closingCash, setClosingCash] = useState('');
  const [closeNotes, setCloseNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const liveZReport = useMemo(() => {
    if (!currentOpenShift) return null;
    const counted = closingCash.trim() !== '' ? Number(closingCash) : undefined;
    return computeShiftZReport(
      currentOpenShift,
      sales,
      counted !== undefined && Number.isFinite(counted) ? counted : undefined
    );
  }, [currentOpenShift, sales, closingCash]);

  const handleOpenShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBranch) return;
    setSubmitting(true);
    const res = await dispatch(
      openShift({
        branchId: activeBranch.id,
        openingCash: Number(openingCash) || 0,
        notes: openNotes,
      })
    );
    setSubmitting(false);
    if (openShift.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Kassa smenasi muvaffaqiyatli ochildi.' }));
      setOpenNotes('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Smena ochishda xatolik.' }));
    }
  };

  const handleCloseShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOpenShift) return;
    setSubmitting(true);
    const res = await dispatch(
      closeShift({
        shiftId: currentOpenShift.id,
        closingCash: Number(closingCash),
        notes: closeNotes,
      })
    );
    setSubmitting(false);
    if (closeShift.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: 'Smena yopildi va Z-hisobot saqlandi.' }));
      setClosingCash('');
      setCloseNotes('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Smena yopishda xatolik.' }));
    }
  };

  return (
    <div className="space-y-6">
      {lastZReport && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-emerald-950">
              Oxirgi yakunlangan Z-hisobot
            </h3>
            <button
              type="button"
              onClick={() => dispatch(clearLastZReport())}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Yopish
            </button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-emerald-800">Sof savdo</p>
              <p className="font-mono font-bold text-emerald-950 tabular-nums">{formatUZS(lastZReport.netSales)}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-800">Kutilgan naqd</p>
              <p className="font-mono font-bold text-emerald-950 tabular-nums">{formatUZS(lastZReport.expectedCash)}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-800">Haqiqiy naqd</p>
              <p className="font-mono font-bold text-emerald-950 tabular-nums">
                {formatUZS(lastZReport.actualCash ?? 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-emerald-800">Farq</p>
              <p className="font-mono font-bold text-emerald-950 tabular-nums">
                {formatUZS(lastZReport.discrepancy ?? 0)}
              </p>
            </div>
          </div>
        </div>
      )}

      {!currentOpenShift ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 max-w-xl">
          <h2 className="font-display text-lg font-bold text-slate-900">Yangi kassa smenasini ochish</h2>
          <p className="mt-1 text-sm text-slate-600">
            Filial: <strong>{activeBranch?.name}</strong>. Kassadagi boshlang‘ich naqd pul miqdorini kiriting.
          </p>
          <form onSubmit={handleOpenShift} className="mt-5 space-y-4">
            <div>
              <label htmlFor="shift-opening-cash" className="block text-sm font-medium text-slate-700">
                Boshlang‘ich kassa (so‘m)
              </label>
              <input
                id="shift-opening-cash"
                type="number"
                min={0}
                required
                value={openingCash}
                onChange={(e) => setOpeningCash(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="shift-open-notes" className="block text-sm font-medium text-slate-700">
                Izoh (ixtiyoriy)
              </label>
              <input
                id="shift-open-notes"
                type="text"
                value={openNotes}
                onChange={(e) => setOpenNotes(e.target.value)}
                placeholder="Masalan: Ertalabki smena"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? 'Ochilmoqda...' : 'Smenani ochish'}
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Faol smena holati</h2>
                <p className="text-xs text-slate-500">
                  {currentOpenShift.branchName} · Kassir: {currentOpenShift.cashierName} ·{' '}
                  {new Date(currentOpenShift.openedAt).toLocaleString('uz-UZ')}
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-700">Smena ochiq</span>
            </div>

            {liveZReport && (
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Boshlang‘ich kassa</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatUZS(currentOpenShift.openingCash)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Naqd savdo</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatUZS(liveZReport.cashSales)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Karta (Uzcard/Humo)</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatUZS(liveZReport.cardSales)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Payme / Click</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {formatUZS(liveZReport.digitalSales)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">Cheklar soni</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">
                    {liveZReport.receiptCount} ta
                  </p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5">
                  <p className="text-xs text-emerald-800">Kutilayotgan naqd pul</p>
                  <p className="mt-1 font-mono text-base font-bold text-emerald-950 tabular-nums">
                    {formatUZS(liveZReport.expectedCash)}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">Smenani yopish (Z-hisobot)</h3>
            <p className="mt-1 text-xs text-slate-500">
              Kassa qutisidagi haqiqiy naqd pulni sanab kiriting.
            </p>
            <form onSubmit={handleCloseShift} className="mt-4 space-y-4">
              <div>
                <label htmlFor="shift-closing-cash" className="block text-sm font-medium text-slate-700">
                  Haqiqiy naqd pul (so‘m)
                </label>
                <input
                  id="shift-closing-cash"
                  type="number"
                  min={0}
                  required
                  value={closingCash}
                  onChange={(e) => setClosingCash(e.target.value)}
                  placeholder={liveZReport ? String(liveZReport.expectedCash) : '0'}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              {liveZReport && closingCash.trim() !== '' && (
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm">
                  <span className="text-slate-600">Kassa farqi:</span>
                  <span
                    className={`font-mono font-bold tabular-nums ${
                      (liveZReport.discrepancy ?? 0) === 0
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {formatUZS(liveZReport.discrepancy ?? 0)}
                  </span>
                </div>
              )}

              <div>
                <label htmlFor="shift-close-notes" className="block text-sm font-medium text-slate-700">
                  Yopilish izohi
                </label>
                <input
                  id="shift-close-notes"
                  type="text"
                  value={closeNotes}
                  onChange={(e) => setCloseNotes(e.target.value)}
                  placeholder="Masalan: Inkassatsiya topshirildi"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {submitting ? 'Yopilmoqda...' : 'Smenani yopish va Z-hisobotni saqlash'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Shifts History Table */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="font-display text-base font-bold text-slate-900">Smenalar tarixi</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="px-5 py-3">Filial / Kassir</th>
                <th className="px-5 py-3">Ochilgan vaqt</th>
                <th className="px-5 py-3">Holat</th>
                <th className="px-5 py-3 text-right">Boshlang‘ich</th>
                <th className="px-5 py-3 text-right">Kutilgan</th>
                <th className="px-5 py-3 text-right">Haqiqiy</th>
                <th className="px-5 py-3 text-right">Farq</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {shifts.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <p className="font-medium text-slate-900">{s.branchName}</p>
                    <p className="text-xs text-slate-500">{s.cashierName}</p>
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-slate-600 tabular-nums">
                    {new Date(s.openedAt).toLocaleString('uz-UZ')}
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold">
                    <span className={s.status === 'open' ? 'text-emerald-700' : 'text-slate-600'}>
                      {s.status === 'open' ? 'Ochiq' : 'Yopilgan'}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">{formatUZS(s.openingCash)}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {s.expectedCash !== undefined ? formatUZS(s.expectedCash) : '—'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {s.closingCash !== undefined ? formatUZS(s.closingCash) : '—'}
                  </td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {s.discrepancy !== undefined ? formatUZS(s.discrepancy) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
