// Appointments use the timezone of NeoEvo's South Carolina office, rather
// than the timezone of a visitor's laptop. Calendar dates are local civil dates.
export const BOOKING_TIME_ZONE = 'America/New_York';
export const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const pad = value => String(value).padStart(2, '0');
const clock = new Intl.DateTimeFormat('en-CA', {
  timeZone: BOOKING_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function businessNow(now = new Date()) {
  const parts = Object.fromEntries(clock.formatToParts(now).map(({type,value}) => [type,value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}
const dayDate = date => new Date(date + 'T00:00:00Z');
export function monthLabel(month) {
  return dayDate(month + '-01').toLocaleDateString('en-US', {month:'long',year:'numeric',timeZone:'UTC'});
}
export function dateLabel(date) {
  return dayDate(date).toLocaleDateString('en-US', {weekday:'long',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
}
export function changeMonth(month, delta) {
  const date = dayDate(month + '-01');
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date.toISOString().slice(0, 7);
}
export function monthCells(month) {
  const date = dayDate(month + '-01');
  const offset = date.getUTCDay();
  const days = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth()+1, 0)).getUTCDate();
  return [...Array(offset).fill(null), ...Array.from({length:days}, (_, i) => month + '-' + pad(i + 1))];
}
export function openingForDate(date, availability) {
  if (!date) return null;
  return availability.find(day => day.day_of_week === weekdays[dayDate(date).getUTCDay()] && day.is_open) || null;
}
export function formatTime(time) {
  const [hour, minute] = time.split(':').map(Number);
  return `${hour % 12 || 12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}
export function getOpenSlots(date, availability, reserved = [], now = businessNow()) {
  if (!date || date < now.date) return [];
  const opening = openingForDate(date, availability);
  const minutes = value => {
    if (!/^\d{2}:\d{2}/.test(value || '')) return NaN;
    const [h,m] = value.split(':').map(Number);
    return h >= 0 && h <= 24 && m >= 0 && m < 60 ? h * 60 + m : NaN;
  };
  const start = minutes(opening?.start_time), end = minutes(opening?.end_time);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > 1440) return [];
  const times = [];
  // Preserve the 30-minute slot cadence of the existing booking page.
  for (let t = start; t < end; t += 30) {
    const time = pad(Math.floor(t / 60)) + ':' + pad(t % 60);
    if (!reserved.includes(time) && (date !== now.date || time > now.time)) times.push(time);
  }
  return times;
}
