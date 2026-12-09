import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck, Store, Users } from 'lucide-react';
import { ROLE_LABELS, type UserRole } from '../shared/posLogic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { bootstrapOwner, clearAuthError, enterDemoRole, loginUser } from '../store/slices/authSlice';
import { resetWorkspace } from '../store/slices/workspaceSlice';
import { setSurface } from '../store/slices/uiSlice';

export const AuthGate: React.FC = () => {
  const dispatch = useAppDispatch();
  const { needsBootstrap, businessName, loading, error, envPasscodeConfigured } = useAppSelector((s) => s.auth);

  const [claimBusinessName, setClaimBusinessName] = useState(businessName || 'Silk Road Retail & Coffee');
  const [claimFullName, setClaimFullName] = useState('');
  const [claimUsername, setClaimUsername] = useState('owner');
  const [claimPassword, setClaimPassword] = useState('');

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await dispatch(
      bootstrapOwner({
        businessName: claimBusinessName,
        fullName: claimFullName,
        username: claimUsername,
        password: claimPassword,
        createRoleAccounts: true,
      })
    );
    if (bootstrapOwner.fulfilled.match(res)) {
      dispatch(resetWorkspace());
      dispatch(setSurface('workspace'));
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await dispatch(
      loginUser({
        username: loginUsername,
        password: loginPassword,
      })
    );
    if (loginUser.fulfilled.match(res)) {
      dispatch(resetWorkspace());
      dispatch(setSurface('workspace'));
    }
  };

  const handleDemoRole = (role: UserRole) => {
    dispatch(clearAuthError());
    dispatch(resetWorkspace());
    dispatch(enterDemoRole(role));
    dispatch(setSurface('workspace'));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-6 py-10">
      <div className="mx-auto w-full max-w-lg space-y-5">
        <button
          type="button"
          onClick={() => {
            dispatch(clearAuthError());
            dispatch(setSurface('landing'));
          }}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Bosh sahifaga qaytish</span>
        </button>

        {/* Main Auth Card: Login Only (or One-Time First-Run Setup when unconfigured) */}
        <div className="rounded-xl border border-slate-200 bg-white p-7">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white shrink-0">
              {needsBootstrap ? <Store className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900">
                {needsBootstrap ? 'Tizimni dastlabki faollashtirish' : 'RaqamPOS tizimiga kirish'}
              </h1>
              <p className="text-xs text-slate-500">
                {needsBootstrap
                  ? 'Birinchi marta ishga tushirish: Ega va xodim rollarini faollashtirish'
                  : 'Faqat Menejer yoki Ega tomonidan ochilgan hisoblar bilan kiriladi'}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="mt-5 space-y-4">
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                Bir martalik sozlama: Ega hisobingiz bilan birga{' '}
                <span className="font-mono font-semibold text-slate-900">menejer</span>,{' '}
                <span className="font-mono font-semibold text-slate-900">kassir</span> va{' '}
                <span className="font-mono font-semibold text-slate-900">omborchi</span> akkauntlari ham yaratiladi.
              </p>

              <div>
                <label htmlFor="claim-business" className="block text-sm font-medium text-slate-700">
                  Do‘kon yoki kompaniya nomi
                </label>
                <input
                  id="claim-business"
                  type="text"
                  required
                  value={claimBusinessName}
                  onChange={(e) => setClaimBusinessName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="Masalan: Chilonzor Market"
                />
              </div>

              <div>
                <label htmlFor="claim-fullname" className="block text-sm font-medium text-slate-700">
                  Rahbar (Ega) to‘liq ismi
                </label>
                <input
                  id="claim-fullname"
                  type="text"
                  required
                  value={claimFullName}
                  onChange={(e) => setClaimFullName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="Masalan: Jasur Karimov"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="claim-username" className="block text-sm font-medium text-slate-700">
                    Ega logini
                  </label>
                  <input
                    id="claim-username"
                    type="text"
                    required
                    value={claimUsername}
                    onChange={(e) => setClaimUsername(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    placeholder="owner"
                  />
                </div>
                <div>
                  <label htmlFor="claim-password" className="block text-sm font-medium text-slate-700">
                    Parol (min 6 belgi)
                  </label>
                  <input
                    id="claim-password"
                    type="password"
                    required
                    minLength={6}
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                    placeholder="Kuchli parol"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? 'Faollashtirilmoqda...' : 'Tizimni faollashtirish va kirish'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 space-y-1">
                <p>
                  Yangi xodimlarga login va parol faqat do‘kon Menejeri yoki Egasi tomonidan{' '}
                  <span className="font-semibold text-slate-900">Xodimlar va rollar</span> bo‘limidan ochib beriladi.
                </p>
                {envPasscodeConfigured && (
                  <p className="text-slate-700">
                    Tayyor rollar:{' '}
                    <span className="font-mono font-semibold text-slate-900">owner</span>,{' '}
                    <span className="font-mono font-semibold text-slate-900">menejer</span>,{' '}
                    <span className="font-mono font-semibold text-slate-900">kassir</span>,{' '}
                    <span className="font-mono font-semibold text-slate-900">omborchi</span>{' '}
                    (parol: serverdagi <span className="font-mono font-semibold text-slate-900">ADMIN_PASSCODE</span>).
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="login-username" className="block text-sm font-medium text-slate-700">
                  Login
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="owner, menejer, kassir yoki omborchi"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                  Parol
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="••••••••"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? 'Tekshirilmoqda...' : 'Tizimga kirish'}
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Ochiq ro‘yxatdan o‘tish o‘chirilgan. Parollar serverda scrypt bilan himoyalangan.</span>
          </div>
        </div>

        {/* Instant 1-Click Role Demo Sandbox Card */}
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Users className="h-4 w-4 text-emerald-600" />
            <h2>Tayyor sinov rollari (parolsiz tekshirish)</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Barcha 4 rolning huquqlari va ishchi oynasini darhol ko‘rish uchun tanlang:
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {(['owner', 'manager', 'cashier', 'warehouse'] as UserRole[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => handleDemoRole(role)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left transition-colors hover:border-emerald-600 hover:bg-emerald-50/40"
              >
                <p className="text-xs font-bold text-slate-900">{ROLE_LABELS[role]}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {role === 'owner'
                    ? 'To‘liq boshqaruv · Tariflar'
                    : role === 'manager'
                      ? 'Savdo · Ombor · Xodim qo‘shish'
                      : role === 'cashier'
                        ? 'Kassa terminali · Smena'
                        : 'Kirim-chiqim · Qoldiqlar'}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
