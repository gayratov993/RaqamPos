import React, { useState } from 'react';
import { Check, Plus, ShieldCheck } from 'lucide-react';
import {
  formatUZS,
  hasPermission,
  ROLE_LABELS,
  TARIFF_PLANS,
  type TariffPlanId,
  type UserRole,
} from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  createBranch,
  createStaff,
  selectTariff,
  updateStaff,
} from '../store/slices/workspaceSlice';
import { showToast } from '../store/slices/uiSlice';

export const StaffView: React.FC = () => {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((s) => s.auth.user);
  const isOwner = currentUser?.role === 'owner';
  const canManageBranches = currentUser ? hasPermission(currentUser.role, 'branches:manage') : false;
  const canReadAudit = currentUser ? hasPermission(currentUser.role, 'audit:read') : false;
  const { staff, branches, auditLogs, subscription } = useAppSelector((s) => s.workspace);
  const plan = TARIFF_PLANS[subscription.planId];

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('cashier');
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [savingStaff, setSavingStaff] = useState(false);

  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchPhone, setBranchPhone] = useState('');
  const [savingBranch, setSavingBranch] = useState(false);

  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStaff(true);
    const res = await dispatch(
      createStaff({
        fullName,
        username,
        password,
        role,
        branchId: branchId || branches[0]?.id || '',
      })
    );
    setSavingStaff(false);
    if (createStaff.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `Xodim "${res.payload.staff.fullName}" qo‘shildi.` }));
      setFullName('');
      setUsername('');
      setPassword('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Xodim qo‘shishda xatolik.' }));
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBranch(true);
    const res = await dispatch(
      createBranch({
        name: branchName,
        address: branchAddress,
        phone: branchPhone,
      })
    );
    setSavingBranch(false);
    if (createBranch.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `Filial "${res.payload.branch.name}" qo‘shildi.` }));
      setBranchName('');
      setBranchAddress('');
      setBranchPhone('');
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Filial qo‘shishda xatolik.' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create Staff */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h2 className="font-display text-base font-bold text-slate-900">Yangi xodim qo‘shish</h2>
            <span className="font-mono text-xs text-slate-500">
              {staff.filter((s) => s.active).length} / {plan.maxStaff}
            </span>
          </div>
          <form onSubmit={handleAddStaff} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700">To‘liq ism</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masalan: Madina Rustamova"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Login</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="kassir1"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Parol (min 6)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Rol</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {isOwner && <option value="manager">Menejer</option>}
                  <option value="cashier">Kassir</option>
                  <option value="warehouse">Omborchi</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Filial</label>
                <select
                  value={branchId || branches[0]?.id || ''}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingStaff}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              <span>{savingStaff ? 'Saqlanmoqda...' : 'Xodimni yaratish'}</span>
            </button>
          </form>
        </div>

        {/* Staff Table */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-display text-base font-bold text-slate-900">Xodimlar va rollar</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3">Xodim</th>
                  <th className="px-5 py-3">Rol</th>
                  <th className="px-5 py-3">Holat</th>
                  <th className="px-5 py-3 text-right">Boshqarish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {staff.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-slate-900">{u.fullName}</p>
                      <p className="font-mono text-xs text-slate-500">@{u.username}</p>
                    </td>
                    <td className="px-5 py-3">
                      {u.role === 'owner' || (!isOwner && u.role === 'manager') ? (
                        <span className="text-xs font-semibold text-slate-900">{ROLE_LABELS[u.role]}</span>
                      ) : (
                        <select
                          aria-label={`${u.fullName} roli`}
                          value={u.role}
                          onChange={(e) =>
                            dispatch(updateStaff({ id: u.id, role: e.target.value as UserRole }))
                          }
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          {isOwner && <option value="manager">Menejer</option>}
                          <option value="cashier">Kassir</option>
                          <option value="warehouse">Omborchi</option>
                        </select>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold">
                      <span className={u.active ? 'text-emerald-700' : 'text-red-600'}>
                        {u.active ? 'Faol' : 'Bloklangan'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {u.role !== 'owner' && (isOwner || u.role !== 'manager') && (
                        <button
                          type="button"
                          onClick={() => dispatch(updateStaff({ id: u.id, active: !u.active }))}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          {u.active ? 'Bloklash' : 'Faollashtirish'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Branches Section (Owner only) */}
      {canManageBranches && (
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">Yangi filial qo‘shish</h3>
            <span className="font-mono text-xs text-slate-500">
              {branches.length} / {plan.maxBranches}
            </span>
          </div>
          <form onSubmit={handleAddBranch} className="mt-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">Filial nomi</label>
              <input
                type="text"
                required
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="Masalan: Yunusobod Filiali"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Manzil</label>
              <input
                type="text"
                required
                value={branchAddress}
                onChange={(e) => setBranchAddress(e.target.value)}
                placeholder="Toshkent sh., Amir Temur 108"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Telefon</label>
              <input
                type="text"
                required
                value={branchPhone}
                onChange={(e) => setBranchPhone(e.target.value)}
                placeholder="+998 71 200 12 34"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingBranch}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              {savingBranch ? 'Saqlanmoqda...' : 'Filial qo‘shish'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
          <h3 className="font-display text-base font-bold text-slate-900">Filiallar ro‘yxati</h3>
          <div className="mt-4 space-y-3">
            {branches.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-4">
                <div>
                  <p className="font-semibold text-slate-900">{b.name}</p>
                  <p className="text-xs text-slate-500">{b.address}</p>
                </div>
                <p className="font-mono text-xs text-slate-700">{b.phone}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* Audit Log (Owner only) */}
      {canReadAudit && (
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <h3 className="font-display text-base font-bold text-slate-900">Xavfsizlik audit jurnali</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                <th className="px-5 py-3">Vaqt</th>
                <th className="px-5 py-3">Ijrochi</th>
                <th className="px-5 py-3">Amal</th>
                <th className="px-5 py-3">Tafsilotlar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {auditLogs.slice(0, 20).map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-2.5 font-mono text-slate-500 tabular-nums">
                    {new Date(log.createdAt).toLocaleString('uz-UZ')}
                  </td>
                  <td className="px-5 py-2.5 font-medium text-slate-900">
                    {log.actorName} ({ROLE_LABELS[log.actorRole]})
                  </td>
                  <td className="px-5 py-2.5 font-mono text-slate-700">{log.action}</td>
                  <td className="px-5 py-2.5 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
};

export const TariffsView: React.FC = () => {
  const dispatch = useAppDispatch();
  const { subscription, branches, staff, products } = useAppSelector((s) => s.workspace);
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(subscription.billingCycle);
  const [updating, setUpdating] = useState<TariffPlanId | null>(null);

  const currentPlan = TARIFF_PLANS[subscription.planId];

  const handleSelectPlan = async (planId: TariffPlanId) => {
    setUpdating(planId);
    const res = await dispatch(selectTariff({ planId, billingCycle: cycle }));
    setUpdating(null);
    if (selectTariff.fulfilled.match(res)) {
      dispatch(showToast({ type: 'success', message: `${TARIFF_PLANS[planId].name} tarifi faollashtirildi.` }));
    } else {
      dispatch(showToast({ type: 'error', message: res.error.message || 'Tarifni almashtirishda xatolik.' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs text-slate-500">Joriy faol tarif</p>
          <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
            {currentPlan.name} ·{' '}
            <span className="font-mono text-emerald-700">
              {formatUZS(
                subscription.billingCycle === 'annual'
                  ? currentPlan.annualMonthlyPriceUZS
                  : currentPlan.monthlyPriceUZS
              )}
              /oy
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Filiallar: {branches.length}/{currentPlan.maxBranches} · Xodimlar: {staff.filter((s) => s.active).length}/{currentPlan.maxStaff} · SKU: {products.length}/{currentPlan.maxProducts}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold ${
              cycle === 'monthly' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Oylik
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`rounded-md px-3.5 py-2 text-xs font-semibold ${
              cycle === 'annual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Yillik (-20%)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {(['start', 'biznes', 'korporativ'] as TariffPlanId[]).map((pid) => {
          const p = TARIFF_PLANS[pid];
          const isCurrent = subscription.planId === pid && subscription.billingCycle === cycle;
          const price = cycle === 'annual' ? p.annualMonthlyPriceUZS : p.monthlyPriceUZS;

          return (
            <div
              key={p.id}
              className={`flex flex-col justify-between rounded-xl p-6 ${
                subscription.planId === pid ? 'border-2 border-emerald-600 bg-white' : 'border border-slate-200 bg-white'
              }`}
            >
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900">{p.name}</h3>
                <p className="mt-1 min-h-[2.25rem] text-xs text-slate-600">{p.audience}</p>
                <p className="mt-4 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                  {formatUZS(price)}
                  <span className="text-xs font-normal text-slate-500"> / oy</span>
                </p>

                <ul className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-sm text-slate-700">
                  {p.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || updating !== null}
                onClick={() => handleSelectPlan(pid)}
                className={`mt-6 w-full rounded-lg px-4 py-2.5 text-xs font-semibold transition-colors ${
                  isCurrent
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 cursor-default'
                    : 'bg-slate-900 text-white hover:bg-emerald-700'
                }`}
              >
                {isCurrent
                  ? 'Faol tarif'
                  : updating === pid
                    ? 'Faollashtirilmoqda...'
                    : `${p.name} tarifini faollashtirish`}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
