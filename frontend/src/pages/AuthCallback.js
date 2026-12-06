import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { googleSession } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';

// Handles the return from native Supabase Google OAuth: the URL hash carries the
// tokens (#access_token=...&refresh_token=...), which we exchange for an httpOnly cookie.
export default function AuthCallback() {
  const hasProcessed = useRef(false);
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const { t } = useLang();

  useEffect(() => {
    if (hasProcessed.current) return;
    hasProcessed.current = true;
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');
    if (!accessToken) { navigate('/compte', { replace: true }); return; }
    googleSession({ access_token: accessToken, refresh_token: refreshToken, expires_in: params.get('expires_in') })
      .then((res) => {
        signIn(res);
        toast.success(t('Bonjour {name}!', { name: res.user.name || '' }));
        window.history.replaceState(null, '', window.location.pathname);
        navigate('/plus', { replace: true, state: { user: res.user } });
      })
      .catch(() => {
        toast.error(t('Connexion Google impossible. Réessayez.'));
        navigate('/compte', { replace: true });
      });
  }, [navigate, signIn, t]);

  return (
    <div className="min-h-[60dvh] flex flex-col items-center justify-center gap-3" data-testid="auth-callback">
      <div className="w-10 h-10 rounded-full border-4 border-[#EBE0C8] border-t-[#E8862D] animate-spin" />
      <p className="text-sm text-[#6B6154]">{t('Connexion en cours…')}</p>
    </div>
  );
}
