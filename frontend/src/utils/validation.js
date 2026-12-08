// Validation rules ported from the original clinician portal.

export function validDateTime(date, time) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')) return false;
  const d = new Date(`${date}T00:00:00`);
  return !Number.isNaN(d.getTime()) && d.toLocaleDateString('en-CA') === date;
}

// Users may type "36.5", "36.5 °C" or "36.5°C"; these strip the unit off.
const stripUnit = (value, unitPattern) =>
  String(value ?? '').replace(new RegExp(`\\s*${unitPattern}\\s*$`, 'i'), '').trim();
const temperatureOf = (v) => stripUnit(v, '°?\\s*C');
const heightOf = (v) => stripUnit(v, 'cm');
const weightOf = (v) => stripUnit(v, 'kg');

/** Returns an error message, or '' when the vital signs are plausible. */
export function validateRecordVitals(record) {
  const bp = /^(\d{2,3})\s*\/\s*(\d{2,3})$/.exec(String(record.bp || '').trim());
  if (!bp || +bp[1] < 60 || +bp[1] > 250 || +bp[2] < 30 || +bp[2] > 160 || +bp[1] <= +bp[2])
    return 'Blood pressure must be a plausible systolic/diastolic reading, e.g. 120/80.';
  const temp = Number(temperatureOf(record.temperature));
  const height = Number(heightOf(record.height));
  const weight = Number(weightOf(record.weight));
  if (!Number.isFinite(temp) || temp < 30 || temp > 45) return 'Temperature must be between 30 and 45 °C.';
  if (!Number.isFinite(height) || height < 50 || height > 250) return 'Height must be between 50 and 250 cm.';
  if (!Number.isFinite(weight) || weight < 2 || weight > 400) return 'Weight must be between 2 and 400 kg.';
  return '';
}

/** Normalises vitals to one display format ("36.5 °C", "170 cm", "65 kg"). Empty values stay empty. */
export function formatRecordVitals(record) {
  const t = temperatureOf(record.temperature);
  const h = heightOf(record.height);
  const w = weightOf(record.weight);
  return {
    ...record,
    bp: String(record.bp || '').replace(/\s+/g, ''),
    temperature: t ? `${t} °C` : '',
    height: h ? `${h} cm` : '',
    weight: w ? `${w} kg` : '',
  };
}

const VITAL_KEYS = ['bp', 'temperature', 'height', 'weight'];
const REQUIRED_KEYS = ['studentId', 'name', 'date', 'purpose'];
const PROGRAM_KEYS = ['course', 'year'];

/**
 * Validates the medical record form. `requireVitals` is true when completing a consultation.
 * `requireProgram` is false for faculty and guest patients, who have no program or year level.
 */
export function validateRecordInput(record, { requireVitals = false, requireProgram = true } = {}) {
  const required = requireProgram ? [...REQUIRED_KEYS, ...PROGRAM_KEYS] : REQUIRED_KEYS;
  if (required.some((k) => !String(record[k] || '').trim())) return 'Complete all required fields.';
  if (!validDateTime(record.date, '12:00')) return 'Enter a valid consultation date.';
  if (requireVitals || VITAL_KEYS.some((k) => String(record[k] || '').trim())) {
    if (VITAL_KEYS.some((k) => !String(record[k] || '').trim()))
      return 'All four measurements are required when documenting vital signs.';
    return validateRecordVitals(record);
  }
  return '';
}
