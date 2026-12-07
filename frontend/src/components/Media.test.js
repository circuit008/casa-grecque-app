import { act } from 'react';
import { createRoot } from 'react-dom/client';
import useEmblaCarousel from 'embla-carousel-react';
import { HeroCarousel } from './Media';

const mockCarousel = {
  selectedScrollSnap: jest.fn(() => 0),
  on: jest.fn(),
  off: jest.fn(),
  scrollNext: jest.fn(),
  scrollTo: jest.fn(),
};
jest.mock('embla-carousel-react', () => jest.fn(() => [jest.fn(), mockCarousel]));
jest.mock('react-router-dom', () => ({ Link: ({ children, ...props }) => <a href={props.to}>{children}</a> }));
jest.mock('../context/LangContext', () => ({ useLang: () => ({ t: (value) => value }) }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('hero enables looping while keeping automatic rotation and dot navigation', async () => {
  jest.useFakeTimers();
  useEmblaCarousel.mockImplementation(() => [jest.fn(), mockCarousel]);
  mockCarousel.selectedScrollSnap.mockReturnValue(0);
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  const slides = [
    { id: 'one', to: '/one', alt: 'One', mobile: '/one.png' },
    { id: 'two', to: '/two', alt: 'Two', mobile: '/two.png' },
  ];
  try {
    await act(async () => root.render(<HeroCarousel slides={slides} />));
    expect(useEmblaCarousel).toHaveBeenCalledWith({ loop: true, watchDrag: true });
    expect(container.querySelector('[data-testid="hero-prev"]')).toBeNull();
    expect(container.querySelector('[data-testid="hero-next"]')).toBeNull();
    await act(async () => jest.advanceTimersByTime(5000));
    expect(mockCarousel.scrollNext).toHaveBeenCalled();
    await act(async () => container.querySelector('[data-testid="hero-dot-1"]').click());
    expect(mockCarousel.scrollTo).toHaveBeenCalledWith(1);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    jest.useRealTimers();
  }
});
