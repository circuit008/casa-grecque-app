import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HeroCarousel } from './Media';

jest.mock('react-router-dom', () => ({ Link: ({ children, ...props }) => <a href={props.to}>{children}</a> }));
jest.mock('../context/LangContext', () => ({ useLang: () => ({ t: (value) => value }) }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('hero rotates automatically and retains dot navigation without arrow buttons', async () => {
  jest.useFakeTimers();
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const slides = [
    { id: 'one', to: '/one', alt: 'One', mobile: '/one.png' },
    { id: 'two', to: '/two', alt: 'Two', mobile: '/two.png' },
  ];
  try {
    await act(async () => root.render(<HeroCarousel slides={slides} />));
    const carousel = container.querySelector('[data-testid="home-hero-carousel"]');
    const scroller = carousel.firstElementChild;
    Object.defineProperty(scroller, 'clientWidth', { value: 320 });
    scroller.scrollTo = jest.fn();

    expect(container.querySelector('[data-testid="hero-prev"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-next"]')).toBeNull();
    await act(async () => jest.advanceTimersByTime(5000));
    expect(scroller.scrollTo).toHaveBeenCalledWith({ left: 320, behavior: 'smooth' });
    scroller.scrollTo.mockClear();
    await act(async () => container.querySelector('[data-testid="hero-dot-1"]').click());
    expect(scroller.scrollTo).toHaveBeenCalledWith({ left: 320, behavior: 'smooth' });
  } finally {
    await act(async () => root.unmount());
    container.remove();
    jest.useRealTimers();
  }
});
