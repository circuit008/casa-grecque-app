import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';
import { apiErrorMessage } from '../lib/utils';
import { LogIn, UserPlus } from 'lucide-react';
import { signup, login } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { Header } from '../components/AppShell';
import { startNativeGoogleSignIn } from '../lib/nativeGoogleAuth';

export default function AccountPage() {
  const { user, loading, signIn } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(() => searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [form, setForm] = useState({ name: '', phone: '', address: '', email: '', password: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && user) navigate('/plus', { replace: true });
  }, [loading, user, navigate]);

  const googleSignIn = async () => {
    if (Capacitor.isNativePlatform()) {
      try {
        await startNativeGoogleSignIn();
      } catch {
        toast.error(t('Connexion Google impossible. Réessayez.'));
      }
      return;
    }
    const base = (process.env.REACT_APP_BACKEND_URL || '').replace(/\/+$/, '');
    window.location.href = `${base}/api/auth/google`;
  };

  if (loading || user) {
    return (
      <div data-testid="account-page">
        <Header title="Connexion" subtitle="Club Casa" />
        <div className="px-4 mt-6">
          <div className="h-24 rounded-2xl bg-[#F5EFE4] animate-pulse" />
        </div>
      </div>
    );
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    setForm({ name: '', phone: '', address: '', email: '', password: '' });
    setMode(nextMode);
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = mode === 'login'
        ? await login({ email: form.email.trim(), password: form.password })
        : await signup({
          name: form.name.trim(),
          phone: form.phone.trim(),
          address: form.address.trim() || null,
          email: form.email.trim(),
          password: form.password,
        });
      if (!res.user) {
        // e-mail verification required before the first sign-in
        toast.success(t(res.message || 'Vérifiez votre courriel pour confirmer votre compte.'));
        setMode('login');
        setForm((f) => ({ ...f, password: '' }));
        return;
      }
      signIn(res);
      toast.success(mode === 'login' ? t('Bonjour {name}!', { name: res.user.name }) : t('Compte créé!'));
      navigate('/plus');
    } catch (err) {
      toast.error(t(apiErrorMessage(err, 'Une erreur est survenue.')));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="account-page">
      <Header title={mode === 'login' ? 'Connexion' : 'Créer un compte'} subtitle="Club Casa" />
      <div className="px-4 mt-6">
        <div className="flex gap-2 mb-5">
          <button
            data-testid="auth-tab-login"
            onClick={() => switchMode('login')}
            className={`flex-1 min-h-11 rounded-full text-sm font-bold ${mode === 'login' ? 'bg-[#1F1A15] text-white' : 'bg-white border border-[#EBE0C8] text-[#6B6154]'}`}
          >
            {t('Connexion')}
          </button>
          <button
            data-testid="auth-tab-signup"
            onClick={() => switchMode('signup')}
            className={`flex-1 min-h-11 rounded-full text-sm font-bold ${mode === 'signup' ? 'bg-[#1F1A15] text-white' : 'bg-white border border-[#EBE0C8] text-[#6B6154]'}`}
          >
            {t('Inscription')}
          </button>
        </div>

        <button
          type="button"
          data-testid="google-signin-button"
          onClick={googleSignIn}
          className="w-full min-h-12 rounded-full bg-white border border-[#EBE0C8] text-[#1F1A15] font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform mb-4"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          {t('Continuer avec Google')}
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-[#EBE0C8]" />
          <span className="text-xs text-[#6B6154] font-semibold">{t('ou')}</span>
          <div className="flex-1 h-px bg-[#EBE0C8]" />
        </div>

        <form onSubmit={submit} className="rounded-2xl bg-white border border-[#EBE0C8] p-4 space-y-3" data-testid="auth-form">
          {mode === 'signup' && (
            <>
              <input data-testid="auth-name" value={form.name} onChange={set('name')} required minLength={2} maxLength={80} autoComplete="name" placeholder={t('Nom complet')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
              <input data-testid="auth-phone" value={form.phone} onChange={set('phone')} required type="tel" inputMode="tel" minLength={7} maxLength={20} autoComplete="tel" placeholder={t('profilePhone')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
              <input data-testid="auth-address" value={form.address} onChange={set('address')} maxLength={180} autoComplete="street-address" placeholder={t('profileAddressOptional')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
            </>
          )}
          <input data-testid="auth-email" value={form.email} onChange={set('email')} required maxLength={120} autoComplete="email" type="email" inputMode="email" placeholder={t('Courriel')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <input data-testid="auth-password" value={form.password} onChange={set('password')} required type="password" minLength={mode === 'signup' ? 8 : 1} maxLength={72} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={t(mode === 'signup' ? 'Mot de passe (8+ caractères)' : 'Mot de passe')} className="w-full min-h-12 rounded-xl border border-[#EBE0C8] px-3 text-base" />
          <button
            data-testid="auth-submit"
            type="submit"
            disabled={busy}
            className="w-full min-h-12 rounded-full bg-[#E8862D] text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
          >
            {mode === 'login' ? <><LogIn size={16} /> {t('Se connecter')}</> : <><UserPlus size={16} /> {t('Créer mon compte')}</>}
          </button>
        </form>
        <p className="text-xs text-[#6B6154] text-center mt-4">{t('Vos commandes seront liées à votre compte.')}</p>
      </div>
    </div>
  );
}
