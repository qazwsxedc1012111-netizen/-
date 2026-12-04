// حساب مواقيت الصلاة فلكيًا (بدون أي اتصال بالإنترنت)

import { t, dateLocale } from './i18n.js'

const DEG = Math.PI / 180
const dsin = (d) => Math.sin(d * DEG)
const dcos = (d) => Math.cos(d * DEG)
const dtan = (d) => Math.tan(d * DEG)
const darcsin = (x) => Math.asin(x) / DEG
const darccos = (x) => Math.acos(x) / DEG
const darctan2 = (y, x) => Math.atan2(y, x) / DEG
const darccot = (x) => Math.atan(1 / x) / DEG

const fixAngle = (a) => ((a % 360) + 360) % 360
const fixHour = (a) => ((a % 24) + 24) % 24

export const METHODS = {
  mwl: { labelKey: 'm.mwl', fajr: 18, isha: 17 },
  umm: { labelKey: 'm.umm', fajr: 18.5, ishaMinutes: 90 },
  egypt: { labelKey: 'm.egypt', fajr: 19.5, isha: 17.5 },
  karachi: { labelKey: 'm.karachi', fajr: 18, isha: 18 },
  dubai: { labelKey: 'm.dubai', fajr: 18.2, isha: 18.2 },
  isna: { labelKey: 'm.isna', fajr: 15, isha: 15 },
  turkey: { labelKey: 'm.turkey', fajr: 18, isha: 17 },
}

export function methodLabel(key) {
  const m = METHODS[key]
  return m ? t(m.labelKey) : key
}

export const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']

export function prayerLabel(key) {
  return t(`p.${key}`)
}

/* kept for existing imports — resolved at call time */
export const PRAYER_LABELS = new Proxy(
  {},
  { get: (_, key) => (typeof key === 'string' ? prayerLabel(key) : undefined) },
)

function julian(y, m, d) {
  if (m <= 2) {
    y -= 1
    m += 12
  }
  const A = Math.floor(y / 100)
  const B = 2 - A + Math.floor(A / 4)
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5
}

function sunPosition(jd) {
  const D = jd - 2451545.0
  const g = fixAngle(357.529 + 0.98560028 * D)
  const q = fixAngle(280.459 + 0.98564736 * D)
  const L = fixAngle(q + 1.915 * dsin(g) + 0.02 * dsin(2 * g))
  const e = 23.439 - 0.00000036 * D
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15
  const eqt = q / 15 - fixHour(RA)
  const decl = darcsin(dsin(e) * dsin(L))
  return { decl, eqt }
}

export function computePrayerTimes({ y, m, d, lat, lng, methodKey = 'mwl', tzOffset }) {
  const method = METHODS[methodKey] || METHODS.mwl
  const jd = julian(y, m, d) - lng / (15 * 24)
  const { decl, eqt } = sunPosition(jd)
  const noon = fixHour(12 - eqt)

  const angleTime = (angle) => {
    const num = -dsin(angle) - dsin(decl) * dsin(lat)
    const den = dcos(decl) * dcos(lat)
    const ratio = num / den
    if (!isFinite(ratio) || ratio > 1 || ratio < -1) return NaN
    return darccos(ratio) / 15
  }

  const toLocal = (t) => fixHour(t + tzOffset - lng / 15)

  const sunriseT = angleTime(0.833)
  const asrAngle = -darccot(1 + dtan(Math.abs(lat - decl)))

  const out = {
    fajr: toLocal(noon - angleTime(method.fajr)),
    sunrise: toLocal(noon - sunriseT),
    dhuhr: toLocal(noon + 1 / 60),
    asr: toLocal(noon + angleTime(asrAngle)),
    maghrib: toLocal(noon + sunriseT),
    isha:
      method.ishaMinutes != null
        ? toLocal(noon + sunriseT + method.ishaMinutes / 60)
        : toLocal(noon + angleTime(method.isha)),
  }

  for (const k of PRAYER_KEYS) {
    if (!isFinite(out[k]) || isNaN(out[k])) out[k] = null
  }
  return out
}

export function dayTimes(date, city, methodKey) {
  if (!city) return null
  const tzOffset = -date.getTimezoneOffset() / 60
  const t = computePrayerTimes({
    y: date.getFullYear(),
    m: date.getMonth() + 1,
    d: date.getDate(),
    lat: city.lat,
    lng: city.lng,
    methodKey,
    tzOffset,
  })
  return t
}

export function hourToDate(date, hours) {
  if (hours == null) return null
  const h = Math.floor(hours)
  const min = Math.round((hours - h) * 60)
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0)
  d.setHours(h, min, 0, 0)
  return d
}

function intlLocale() {
  const base = dateLocale()
  return base === 'ar' ? 'ar-EG-u-nu-latn' : base
}

function clockText(date) {
  const h = date.getHours()
  const m = date.getMinutes()
  try {
    return new Intl.DateTimeFormat(intlLocale(), {
      hour: 'numeric',
      minute: '2-digit',
      hour12: dateLocale() === 'ar' || dateLocale() === 'en',
    }).format(date)
  } catch (e) {
    const suffix = h < 12 ? t('am') : t('pm')
    let h12 = h % 12
    if (h12 === 0) h12 = 12
    return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
  }
}

export function formatTime(hours) {
  if (hours == null) return '—'
  const h24 = Math.floor(hours)
  const min = Math.round((hours - h24) * 60)
  const d = new Date(2000, 0, 1, h24, min, 0, 0)
  const h = d.getHours()
  const m = d.getMinutes()
  try {
    return new Intl.DateTimeFormat(intlLocale(), {
      hour: 'numeric',
      minute: '2-digit',
      hour12: dateLocale() !== 'ru' && dateLocale() !== 'tr',
    }).format(d)
  } catch (e) {
    return `${h}:${String(m).padStart(2, '0')}`
  }
}

export function formatHour12(date) {
  if (!date) return '—'
  return clockText(date)
}

export function nextPrayer(city, methodKey, now = new Date()) {
  if (!city) return null
  for (let offset = 0; offset < 3; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const times = dayTimes(day, city, methodKey)
    if (!times) return null
    for (const key of PRAYER_KEYS) {
      if (key === 'sunrise') continue
      const at = hourToDate(day, times[key])
      if (at && at.getTime() > now.getTime()) {
        return { key, label: prayerLabel(key), at, times, day }
      }
    }
  }
  return null
}

export function todayPrayers(city, methodKey, now = new Date()) {
  const times = dayTimes(now, city, methodKey)
  if (!times) return []
  return PRAYER_KEYS.map((key) => ({
    key,
    label: prayerLabel(key),
    at: hourToDate(now, times[key]),
    hours: times[key],
  }))
}

export function countdownParts(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

export function hijriDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat(`${dateLocale()}-u-ca-islamic-umalqura`, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date)
  } catch (e) {
    try {
      return new Intl.DateTimeFormat('ar-EG-u-nu-latn-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(date)
    } catch (e2) {
      return ''
    }
  }
}

export function gregorianDate(date = new Date()) {
  try {
    return new Intl.DateTimeFormat(intlLocale(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date)
  } catch (e) {
    return ''
  }
}

export function weekdayShort(date) {
  try {
    return new Intl.DateTimeFormat(intlLocale(), { weekday: 'short' }).format(date)
  } catch (e) {
    return ''
  }
}

export function weekdayLong(date) {
  try {
    return new Intl.DateTimeFormat(intlLocale(), { weekday: 'long' }).format(date)
  } catch (e) {
    return ''
  }
}

export function longDate(date) {
  try {
    return new Intl.DateTimeFormat(intlLocale(), {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date)
  } catch (e) {
    return ''
  }
}

export function qiblaBearing(lat, lng) {
  const kLat = 21.4225
  const kLng = 39.8262
  const dLng = (kLng - lng) * DEG
  const y = Math.sin(dLng)
  const x = Math.cos(lat * DEG) * Math.tan(kLat * DEG) - Math.sin(lat * DEG) * Math.cos(dLng)
  return (Math.atan2(y, x) / DEG + 360) % 360
}
