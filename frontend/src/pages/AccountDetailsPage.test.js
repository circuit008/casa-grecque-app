import { act } from 'react';
import { createRoot } from 'react-dom/client';
import AccountDetailsPage from './AccountDetailsPage';

let mockBack;
const mockUser = { name: 'Test', email: 'test@example.com' };
jest.mock('react-router-dom', () => ({ Link: ({ children }) => children, useNavigate: () => jest.fn() }));
jest.mock('sonner', () => ({ toast: { info: jest.fn(), error: jest.fn(), success: jest.fn() } }));
jest.mock('../api', () => ({ deleteAccount: jest.fn(), updateAccountProfile: jest.fn() }));
jest.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, loading: false }),
}));
jest.mock('../context/LangContext', () => ({ useLang: () => ({ t: (value) => value }) }));
jest.mock('../context/NativeBackContext', () => ({ useNativeBack: (callback, enabled) => { mockBack = enabled ? callback : null; } }));
jest.mock('../components/AppShell', () => ({ Header: () => null }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('back asks before discarding changed account details', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const originalConfirm = window.confirm;
  window.confirm = jest.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  const find = (id) => container.querySelector(`[data-testid="${id}"]`);
  try {
    await act(async () => root.render(<AccountDetailsPage />));
    await act(async () => find('account-details-edit').click());
    await act(async () => {
      const input = find('account-details-name');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'New name');
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => mockBack());
    expect(window.confirm).toHaveBeenCalledWith('discardAccountChanges');
    expect(find('account-details-name').value).toBe('New name');
    await act(async () => mockBack());
    expect(find('account-details-name')).toBeNull();
    expect(find('account-details-edit')).not.toBeNull();
  } finally {
    window.confirm = originalConfirm;
    await act(async () => root.unmount());
    container.remove();
  }
});
