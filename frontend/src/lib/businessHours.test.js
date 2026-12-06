import {
  getPickupTimeBounds,
  getReservationTimeRange,
  isOnlineOrderingOpen,
  isPickupTimeAllowed,
  isReservationTimeAllowed,
} from './businessHours';

describe('Montreal restaurant hours', () => {
  test('orders open at the weekday and weekend start times and stop at 20:30', () => {
    expect(isOnlineOrderingOpen(new Date('2026-06-02T15:00:00-04:00'))).toBe(true);
    expect(isOnlineOrderingOpen(new Date('2026-06-06T12:00:00-04:00'))).toBe(true);
    expect(isOnlineOrderingOpen(new Date('2026-06-02T20:30:00-04:00'))).toBe(true);
    expect(isOnlineOrderingOpen(new Date('2026-06-02T20:31:00-04:00'))).toBe(false);
    expect(isOnlineOrderingOpen(new Date('2026-06-01T16:00:00-04:00'))).toBe(false);
  });

  test('pickup time cannot precede now or exceed the order cutoff', () => {
    const now = new Date('2026-06-02T15:30:00-04:00');
    expect(getPickupTimeBounds(now)).toEqual({ min: '15:30', max: '20:30' });
    expect(isPickupTimeAllowed('15:29', now)).toBe(false);
    expect(isPickupTimeAllowed('15:30', now)).toBe(true);
    expect(isPickupTimeAllowed('20:30', now)).toBe(true);
    expect(isPickupTimeAllowed('20:31', now)).toBe(false);
  });

  test('reservation slots follow daily hours and Mondays are closed', () => {
    expect(getReservationTimeRange('2026-06-02')).toEqual({ min: '15:00', max: '20:30' });
    expect(getReservationTimeRange('2026-06-06')).toEqual({ min: '12:00', max: '20:30' });
    expect(getReservationTimeRange('2026-06-08')).toBeNull();
    expect(isReservationTimeAllowed('2026-06-02', '15:00')).toBe(true);
    expect(isReservationTimeAllowed('2026-06-02', '20:30')).toBe(true);
    expect(isReservationTimeAllowed('2026-06-02', '20:31')).toBe(false);
    expect(isReservationTimeAllowed('2026-06-08', '18:00')).toBe(false);
  });
});
