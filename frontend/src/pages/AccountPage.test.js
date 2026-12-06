import { act } from 'react';
import { createRoot } from 'react-dom/client';
import AccountPage from './AccountPage';
import { login } from '../api';

jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
  useSearchParams: () => [new URLSearchParams()],
}));
jest.mock('sonner', () => ({ toast: { error: jest.fn(), success: jest.fn() } }));
jest.mock('../api', () => ({ login: jest.fn(), signup: jest.fn() }));
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false, signIn: jest.fn() }),
}));
jest.mock('../context/LangContext', () => ({ useLang: () => ({ t: (value) => value }) }));
jest.mock('../components/AppShell', () => ({ Header: () => null }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('switching between login and signup clears entered fields, but selecting the active tab does not', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const element = (id) => container.querySelector(`[data-testid="${id}"]`);
  const enter = (id, value) => {
    const input = element(id);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const click = (id) => element(id).click();

  try {
    await act(async () => root.render(<AccountPage />));
    await act(async () => {
      enter('auth-email', 'example@example.com');
      enter('auth-password', 'incorrect-password');
    });
    await act(async () => click('auth-tab-login'));
    expect(element('auth-email').value).toBe('example@example.com');
    expect(element('auth-password').value).toBe('incorrect-password');

    login.mockRejectedValueOnce(new Error('Invalid credentials'));
    await act(async () => element('auth-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(login).toHaveBeenCalledTimes(1);
    await act(async () => click('auth-tab-signup'));
    expect(element('auth-email').value).toBe('');
    expect(element('auth-password').value).toBe('');

    await act(async () => {
      enter('auth-name', 'Example Name');
      enter('auth-email', 'other@example.com');
      enter('auth-password', 'new-password');
    });
    await act(async () => click('auth-tab-login'));
    expect(element('auth-email').value).toBe('');
    expect(element('auth-password').value).toBe('');
    await act(async () => click('auth-tab-signup'));
    expect(element('auth-name').value).toBe('');
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
