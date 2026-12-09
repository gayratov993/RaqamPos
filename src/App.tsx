import React, { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { checkAuthStatus } from './store/slices/authSlice';
import { setSurface } from './store/slices/uiSlice';
import { LandingPage } from './components/LandingPage';
import { AuthGate } from './components/AuthGate';
import { WorkspaceShell } from './components/WorkspaceShell';

export default function App() {
  const dispatch = useAppDispatch();
  const { token, user, isDemoMode, statusChecked } = useAppSelector((s) => s.auth);
  const { surface } = useAppSelector((s) => s.ui);

  useEffect(() => {
    dispatch(checkAuthStatus());
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      dispatch(setSurface('auth'));
    }
  }, [dispatch]);

  const isAuthenticated = Boolean(user && (token || isDemoMode));

  if (surface === 'workspace' && isAuthenticated) {
    return <WorkspaceShell />;
  }

  if (surface === 'auth' || (surface === 'workspace' && !isAuthenticated)) {
    if (!statusChecked) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <p className="text-sm text-slate-600">Tizim holati tekshirilmoqda...</p>
        </div>
      );
    }
    return <AuthGate />;
  }

  return <LandingPage isAuthenticated={isAuthenticated} />;
}
