import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { NativeBackContext } from './NativeBackContext';

export function nativeBackTarget(pathname, search) {
  if (pathname === '/') return null;
  if (['/menu-enfants', '/cartes-cadeaux', '/traiteur'].includes(pathname)) return '/menu';
  if (['/compte', '/compte/details', '/commandes', '/favoris', '/allergenes', '/legal', '/admin'].includes(pathname)) return '/plus';
  if (pathname === '/infos' && new URLSearchParams(search).has('section')) return '/plus';
  if (pathname === '/payment/cancel') return '/panier';
  return '/';
}

export function NativeBackProvider({ children }) {
  const handlers = useRef(new Map());
  const location = useLocation();
  const navigate = useNavigate();
  const current = useRef({ location, navigate });
  current.current = { location, navigate };

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return undefined;
    let active = true;
    let listener;
    CapacitorApp.addListener('backButton', () => {
      const registered = [...handlers.current.values()].sort((a, b) => b.priority - a.priority);
      if (registered.length) {
        registered[0].callback.current();
        return;
      }
      const { location: currentLocation, navigate: go } = current.current;
      const target = nativeBackTarget(currentLocation.pathname, currentLocation.search);
      if (target === null) {
        CapacitorApp.exitApp().catch((error) => console.error('Unable to exit the app:', error));
      } else {
        go(target, { replace: true });
      }
    }).then((handle) => {
      if (!active) handle.remove();
      else listener = handle;
    }).catch((error) => console.error('Unable to register Android back navigation:', error));
    return () => {
      active = false;
      if (listener) listener.remove();
    };
  }, []);

  return <NativeBackContext.Provider value={handlers}>{children}</NativeBackContext.Provider>;
}
