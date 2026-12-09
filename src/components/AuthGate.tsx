import React, { useState } from 'react';
import { ArrowLeft, Lock, ShieldCheck, Store } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { bootstrapOwner, clearAuthError, loginUser } from '../store/slices/authSlice';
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
      })
    );
    if (bootstrapOwner.fulfilled.match(res)) {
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
      dispatch(setSurface('workspace'));
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-6 py-12">
      <div className="mx-auto w-full max-w-md">
        <button
          type="button"
          onClick={() => {
            dispatch(clearAuthError());
            dispatch(setSurface('landing'));
          }}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Bosh sahifaga qaytish</span>
        </button>

        <div className="rounded-xl border border-slate-200 bg-white p-7">
          <div className="flex items-center gap-3 border-b border-slate-200 pb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
              {needsBootstrap ? <Store className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {needsBootstrap ? 'Tizim egasi hisobini faollashtirish' : 'RaqamPOS tizimiga kirish'}
              </h1>
              <p className="text-xs text-slate-500">
                {needsBootstrap
                  ? 'Birinchi marta ishga tushirish: boshqaruvchi hisobini yarating'
                  : 'Xodim logini va paroli orqali xavfsiz avtorizatsiya'}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="mt-6 space-y-4">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="Masalan: Jasur Karimov"
                />
              </div>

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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="owner"
                />
              </div>

              <div>
                <label htmlFor="claim-password" className="block text-sm font-medium text-slate-700">
                  Parol (kamida 6 belgi)
                </label>
                <input
                  id="claim-password"
                  type="password"
                  required
                  minLength={6}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder="Kuchli parol kiriting"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? 'Saqlanmoqda...' : 'Hisobni yaratish va tizimga kirish'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  placeholder={envPasscodeConfigured ? 'owner' : 'Masalan: owner yoki kassir1'}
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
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

          <div className="mt-6 flex items-center gap-2 border-t border-slate-200 pt-4 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Parollar serverda scrypt bilan xeshlanadi va sessiya tokeni himoyalangan.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
