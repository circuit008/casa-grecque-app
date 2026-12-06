const TIME_ZONE = 'America/Toronto';
const LAST_ORDER_MINUTES = 20 * 60 + 30;
const LAST_RESERVATION_MINUTES = 20 * 60 + 30;
const WEEKDAY_NUMBERS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function montrealParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return {
    weekday: WEEKDAY_NUMBERS[values.weekday],
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function hoursForWeekday(weekday) {
  if (weekday === 1 || weekday == null) return null;
  return {
    opens: weekday === 0 || weekday === 6 ? 12 * 60 : 15 * 60,
    closes: 21 * 60,
  };
}

function timeToMinutes(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return null;
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatMinutes(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function isOnlineOrderingOpen(now = new Date()) {
  const { weekday, minutes } = montrealParts(now);
  const hours = hoursForWeekday(weekday);
  return Boolean(hours && minutes >= hours.opens && minutes <= LAST_ORDER_MINUTES);
}

export function getPickupTimeBounds(now = new Date()) {
  const { weekday, minutes } = montrealParts(now);
  const hours = hoursForWeekday(weekday);
  if (!hours) return null;
  return {
    min: formatMinutes(Math.max(hours.opens, minutes)),
    max: formatMinutes(LAST_ORDER_MINUTES),
  };
}

export function isPickupTimeAllowed(pickupTime, now = new Date()) {
  if (!pickupTime) return true;
  if (!isOnlineOrderingOpen(now)) return false;
  const selectedMinutes = timeToMinutes(pickupTime);
  const bounds = getPickupTimeBounds(now);
  return selectedMinutes != null && bounds != null
    && selectedMinutes >= timeToMinutes(bounds.min)
    && selectedMinutes <= LAST_ORDER_MINUTES;
}

export function getReservationTimeRange(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return null;
  const [year, month, day] = date.split('-').map(Number);
  const parsedDate = new Date(Date.UTC(year, month - 1, day, 12));
  if (
    parsedDate.getUTCFullYear() !== year
    || parsedDate.getUTCMonth() !== month - 1
    || parsedDate.getUTCDate() !== day
  ) return null;
  const hours = hoursForWeekday(parsedDate.getUTCDay());
  if (!hours) return null;
  return {
    min: formatMinutes(hours.opens),
    max: formatMinutes(LAST_RESERVATION_MINUTES),
  };
}

export function isReservationTimeAllowed(date, reservationTime) {
  const range = getReservationTimeRange(date);
  const selectedMinutes = timeToMinutes(reservationTime);
  return Boolean(
    range
    && selectedMinutes != null
    && selectedMinutes >= timeToMinutes(range.min)
    && selectedMinutes <= timeToMinutes(range.max)
  );
}

export function getMinimumReservationDate(now = new Date()) {
  const earliest = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(earliest);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}
