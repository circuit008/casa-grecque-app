import { Browser } from '@capacitor/browser';
import { createClient } from '@supabase/supabase-js';
import { exchangeNativeGoogleCode, isNativeGoogleCallback, startNativeGoogleSignIn } from './nativeGoogleAuth';

jest.mock('@capacitor/browser', () => ({ Browser: { open: jest.fn() } }));
jest.mock('@supabase/supabase-js', () => ({ createClient: jest.fn() }));

test('only accepts the exact native Google callback', () => {
  expect(isNativeGoogleCallback('com.casagrecque.demo://login-callback?code=abc')).toBe(true);
  expect(isNativeGoogleCallback('com.casagrecque.demo://login-callback/other?code=abc')).toBe(false);
  expect(isNativeGoogleCallback('https://login-callback?code=abc')).toBe(false);
  expect(isNativeGoogleCallback('com.casagrecque.demo://login-callback.evil?code=abc')).toBe(false);
  expect(isNativeGoogleCallback('not a url')).toBe(false);
});

test('uses PKCE and exchanges the callback code for the backend session', async () => {
  process.env.REACT_APP_SUPABASE_URL = 'https://example.supabase.co';
  process.env.REACT_APP_SUPABASE_ANON_KEY = 'public-key';
  const signInWithOAuth = jest.fn().mockResolvedValue({ data: { url: 'https://example.supabase.co/auth' }, error: null });
  const exchangeCodeForSession = jest.fn().mockResolvedValue({
    data: { session: { access_token: 'access', refresh_token: 'refresh', expires_in: 3600 } }, error: null,
  });
  createClient.mockReturnValue({ auth: { signInWithOAuth, exchangeCodeForSession } });
  await startNativeGoogleSignIn();
  expect(createClient.mock.calls[0][2].auth).toMatchObject({ flowType: 'pkce', persistSession: false });
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: 'com.casagrecque.demo://login-callback', skipBrowserRedirect: true },
  });
  expect(Browser.open).toHaveBeenCalledWith({ url: 'https://example.supabase.co/auth' });
  await expect(exchangeNativeGoogleCode('com.casagrecque.demo://login-callback?code=abc')).resolves.toEqual({
    access_token: 'access', refresh_token: 'refresh', expires_in: 3600,
  });
  await expect(exchangeNativeGoogleCode('com.casagrecque.demo://login-callback?error=denied')).rejects.toThrow();
  expect(exchangeCodeForSession).toHaveBeenCalledTimes(1);
});
