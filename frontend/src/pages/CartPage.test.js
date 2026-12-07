import { act } from 'react';
import { createRoot } from 'react-dom/client';
import CartPage from './CartPage';
import { demoCheckout, placeOrder } from '../api';
import { toast } from 'sonner';
import { Capacitor } from '@capacitor/core';

const mockNavigate = jest.fn();
const mockClearCart = jest.fn();
jest.mock('react-router-dom', () => ({ Link: ({ children }) => <span>{children}</span>, useNavigate: () => mockNavigate }));
jest.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: jest.fn(() => false) } }));
jest.mock('sonner', () => ({ toast: { error: jest.fn() } }));
jest.mock('../api', () => ({ placeOrder: jest.fn(), demoCheckout: jest.fn(), updateAccountProfile: jest.fn() }));
jest.mock('../context/CartContext', () => ({
  useCart: () => ({
    items: [{ id: 'dish', name: 'Dish', price: 24.75, qty: 2 }],
    updateQty: jest.fn(), removeItem: jest.fn(), clearCart: mockClearCart,
  }),
}));
jest.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
jest.mock('../context/LangContext', () => ({ useLang: () => ({ t: (value) => value, lang: 'fr' }) }));
jest.mock('../components/AppShell', () => ({ Header: () => null }));
jest.mock('../components/LocationSelect', () => ({
  __esModule: true,
  default: ({ onChange }) => <button type="button" data-testid="choose-location" onClick={() => onChange('restaurant')}>Choose</button>,
}));
jest.mock('../components/BusinessHoursCard', () => () => null);
jest.mock('../lib/orderHistory', () => ({ saveOrderToHistory: jest.fn() }));
jest.mock('../lib/businessHours', () => ({
  getPickupTimeBounds: () => null, isOnlineOrderingOpen: () => true, isPickupTimeAllowed: () => true,
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  jest.clearAllMocks();
  Capacitor.isNativePlatform.mockReturnValue(false);
});

test('checkout displays rounded taxes, rejects invalid cards, and retries the same order', async () => {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const element = (id) => container.querySelector(`[data-testid="${id}"]`);
  const enter = (id, value) => {
    const input = element(id);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  const submit = () => element('checkout-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  try {
    await act(async () => root.render(<CartPage />));
    await act(async () => element('choose-location').click());
    expect(element('cart-total').textContent).toContain('56,92 $');
    await act(async () => {
      enter('checkout-name', 'Test User');
      enter('checkout-phone', '5145551234');
      element('payment-card').click();
    });

    await act(async () => enter('demo-card-number', '123'));
    await act(async () => submit());
    expect(placeOrder).not.toHaveBeenCalled();
    expect(toast.error).toHaveBeenCalledWith('Numéro de carte invalide.');

    await act(async () => enter('demo-card-number', '4242424242424242'));
    placeOrder.mockResolvedValueOnce({ order: { order_number: 'CG-ABC123' } });
    demoCheckout.mockRejectedValue(new Error('Network error'));
    await act(async () => submit());
    await act(async () => submit());
    expect(placeOrder).toHaveBeenCalledTimes(1);
    expect(demoCheckout).toHaveBeenCalledTimes(2);
    expect(demoCheckout.mock.calls[1][0]).toBe('CG-ABC123');
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});

test('native card checkout uses the configured web origin and opens the local result page', async () => {
  Capacitor.isNativePlatform.mockReturnValue(true);
  process.env.REACT_APP_WEB_ORIGIN = 'https://example.com';
  placeOrder.mockResolvedValueOnce({ order: { order_number: 'CG-ABC123' } });
  demoCheckout.mockResolvedValueOnce({ session_id: 'demo_test', checkout_url: 'https://example.com/payment/success' });
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const element = (id) => container.querySelector(`[data-testid="${id}"]`);
  const enter = (id, value) => {
    const input = element(id);
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  };
  try {
    await act(async () => root.render(<CartPage />));
    await act(async () => element('choose-location').click());
    await act(async () => {
      enter('checkout-name', 'Test User');
      enter('checkout-phone', '5145551234');
      element('payment-card').click();
    });
    await act(async () => element('checkout-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    expect(demoCheckout).toHaveBeenCalledWith('CG-ABC123', '4242424242424242', 'https://example.com');
    expect(mockNavigate).toHaveBeenCalledWith('/payment/success?session_id=demo_test');
    expect(mockClearCart).toHaveBeenCalled();
  } finally {
    delete process.env.REACT_APP_WEB_ORIGIN;
    await act(async () => root.unmount());
    container.remove();
  }
});
