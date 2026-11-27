// Small formatting helpers shared by the patient and clinic sides.

export const clone = (value) => JSON.parse(JSON.stringify(value));

/** Converts "MM/DD/YYYY" to "YYYY-MM-DD". ISO strings pass through unchanged. */
export function toIso(raw) {
  if (/^\d{4}-\d\d-\d\d$/.test(raw || '')) return raw;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw || '');
  return m ? `${m[3]}-${m[1]}-${m[2]}` : raw || '';
}

const COURSE_CODES = {
  'BS Information Technology': 'BSIT',
  'BS Business Administration': 'BSBA',
  'BS Hospitality Management': 'BSHM',
  'BS Education': 'BSED',
  'BS Criminology': 'BSCRIM',
};
export const normalizeCourse = (course) => COURSE_CODES[course] || course;

const pad2 = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export const todayIso = () => isoOf(new Date());

/** ISO date `daysAhead` days from today (used by demo seed data). */
export function demoDateAfter(daysAhead) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + daysAhead);
  return isoOf(d);
}

/** "13:30" -> "1:30 PM" (clinic side). */
export function formatTime(value) {
  if (!value) return 'Not set';
  const [h, m] = value.split(':').map(Number);
  return `${h % 12 || 12}:${pad2(m)} ${h >= 12 ? 'PM' : 'AM'}`;
}

export function formatSubmittedAt(value) {
  if (!value) return 'Not recorded';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 'Not recorded' : d.toLocaleString();
}

/** Long date for patients, e.g. "November 30, 2026". */
export function friendlyDate(date) {
  if (!date) return 'Not yet assigned';
  const d = new Date(`${date}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

/** Time for patients; same as formatTime but with a patient-friendly empty value. */
export function friendlyTime(value) {
  if (!value) return 'Not yet assigned';
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) ? formatTime(value) : value;
}

/** Triggers a browser download of `content`. */
export function downloadFile(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
