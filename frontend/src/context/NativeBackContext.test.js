import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useNativeBack } from './NativeBackContext';
import { NativeBackProvider, nativeBackTarget } from './NativeBackProvider';
import { App } from '@capacitor/app';

let mockLocation = { pathname: '/', search: '' };
const mockNavigate = jest.fn();
let mockBack;
jest.mock('react-router-dom', () => ({
  useLocation: () => mockLocation,
  useNavigate: () => mockNavigate,
}));
jest.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => 'android' } }));
jest.mock('@capacitor/app', () => ({ App: { addListener: jest.fn(), exitApp: jest.fn() } }));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  App.addListener.mockImplementation((name, callback) => { mockBack = callback; return Promise.resolve({ remove: jest.fn() }); });
  App.exitApp.mockResolvedValue();
});

function Handler({ callback, priority }) {
  useNativeBack(callback, true, priority);
  return null;
}

test('Android back follows the page hierarchy and exits at home', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    mockLocation = { pathname: '/compte/details', search: '' };
    await act(async () => root.render(<NativeBackProvider />));
    await act(async () => mockBack());
    expect(mockNavigate).toHaveBeenLastCalledWith('/plus', { replace: true });
    mockLocation = { pathname: '/plus', search: '' };
    await act(async () => root.render(<NativeBackProvider />));
    await act(async () => mockBack());
    expect(mockNavigate).toHaveBeenLastCalledWith('/', { replace: true });
    mockLocation = { pathname: '/', search: '' };
    await act(async () => root.render(<NativeBackProvider />));
    await act(async () => mockBack());
    expect(App.exitApp).toHaveBeenCalled();
    expect(nativeBackTarget('/menu-enfants', '')).toBe('/menu');
    expect(nativeBackTarget('/reservation', '')).toBe('/');
  } finally {
    await act(async () => root.unmount());
  }
});

test('nested screens handle back before their parent', async () => {
  const container = document.createElement('div');
  const root = createRoot(container);
  const searchBack = jest.fn();
  const sheetBack = jest.fn();
  try {
    await act(async () => root.render(<NativeBackProvider><Handler callback={searchBack} priority={1} /><Handler callback={sheetBack} priority={2} /></NativeBackProvider>));
    await act(async () => mockBack());
    expect(sheetBack).toHaveBeenCalledTimes(1);
    expect(searchBack).not.toHaveBeenCalled();
    await act(async () => root.render(<NativeBackProvider><Handler callback={searchBack} priority={1} /></NativeBackProvider>));
    await act(async () => mockBack());
    expect(searchBack).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => root.unmount());
  }
});
