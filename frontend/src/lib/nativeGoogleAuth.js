import { Browser } from '@capacitor/browser';
import { createClient } from '@supabase/supabase-js';

const REDIRECT_URL = 'com.casagrecque.demo://login-callback';
let client;

function getClient() {
  if (!client) {
    const url = (process.env.REACT_APP_SUPABASE_URL || '').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
    const key = process.env.REACT_APP_SUPABASE_ANON_KEY;
    if (!url || !key) throw new Error('Supabase authentication is not configured.');
    client = createClient(url, key, {
      auth: { flowType: 'pkce', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}

export async function startNativeGoogleSignIn() {
  const { data, error } = await getClient().auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: REDIRECT_URL, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Google sign-in URL was not returned.');
  await Browser.open({ url: data.url });
}

export function isNativeGoogleCallback(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === 'com.casagrecque.demo:' && url.hostname === 'login-callback' &&
    !url.username && !url.password && !url.port && (url.pathname === '' || url.pathname === '/') && !url.hash;
}

export async function exchangeNativeGoogleCode(value) {
  const url = new URL(value);
  const code = url.searchParams.get('code');
  if (url.searchParams.has('error') || !code) throw new Error('Google sign-in did not return a code.');
  const { data, error } = await getClient().auth.exchangeCodeForSession(code);
  if (error) throw error;
  if (!data.session?.access_token || !data.session?.refresh_token) throw new Error('Google session is incomplete.');
  return {
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
  };
}
