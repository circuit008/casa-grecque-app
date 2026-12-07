import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider, useAuth } from './AuthContext';
import { fetchMe } from '../api';

jest.mock('../api', () => ({ fetchMe: jest.fn() }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('a late initial session check cannot overwrite a completed sign-in', async () => {
  let resolveCheck;
  fetchMe.mockReturnValue(new Promise((resolve) => { resolveCheck = resolve; }));
  let auth;
  function Consumer() {
    auth = useAuth();
    return <span>{auth.user?.name || 'signed out'}</span>;
  }
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    await act(async () => root.render(<AuthProvider><Consumer /></AuthProvider>));
    await act(async () => auth.signIn({ user: { email: 'test@example.test', name: 'Test' } }));
    await act(async () => resolveCheck({ user: null }));
    expect(container.textContent).toBe('Test');
  } finally {
    await act(async () => root.unmount());
  }
});
