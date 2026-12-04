import { getLang } from './i18n.js'

export const CITIES = [
  { name: 'مكة المكرمة', en: 'Makkah', lat: 21.4225, lng: 39.8262 },
  { name: 'المدينة المنورة', en: 'Madinah', lat: 24.4672, lng: 39.6111 },
  { name: 'الرياض', en: 'Riyadh', lat: 24.7136, lng: 46.6753 },
  { name: 'جدة', en: 'Jeddah', lat: 21.4858, lng: 39.1925 },
  { name: 'الدمام', en: 'Dammam', lat: 26.4207, lng: 50.0888 },
  { name: 'أبها', en: 'Abha', lat: 18.2465, lng: 42.5117 },
  { name: 'القاهرة', en: 'Cairo', lat: 30.0444, lng: 31.2357 },
  { name: 'الإسكندرية', en: 'Alexandria', lat: 31.2001, lng: 29.9187 },
  { name: 'دبي', en: 'Dubai', lat: 25.2048, lng: 55.2708 },
  { name: 'أبوظبي', en: 'Abu Dhabi', lat: 24.4539, lng: 54.3773 },
  { name: 'الدوحة', en: 'Doha', lat: 25.2854, lng: 51.531 },
  { name: 'الكويت', en: 'Kuwait City', lat: 29.3759, lng: 47.9774 },
  { name: 'المنامة', en: 'Manama', lat: 26.2285, lng: 50.586 },
  { name: 'مسقط', en: 'Muscat', lat: 23.588, lng: 58.3829 },
  { name: 'عمّان', en: 'Amman', lat: 31.9539, lng: 35.9106 },
  { name: 'القدس', en: 'Jerusalem', lat: 31.7683, lng: 35.2137 },
  { name: 'غزة', en: 'Gaza', lat: 31.5017, lng: 34.4668 },
  { name: 'بيروت', en: 'Beirut', lat: 33.8938, lng: 35.5018 },
  { name: 'دمشق', en: 'Damascus', lat: 33.5138, lng: 36.2765 },
  { name: 'بغداد', en: 'Baghdad', lat: 33.3152, lng: 44.3661 },
  { name: 'صنعاء', en: "Sana'a", lat: 15.3694, lng: 44.191 },
  { name: 'الخرطوم', en: 'Khartoum', lat: 15.5007, lng: 32.5599 },
  { name: 'الجزائر', en: 'Algiers', lat: 36.7538, lng: 3.0588 },
  { name: 'تونس', en: 'Tunis', lat: 36.8065, lng: 10.1815 },
  { name: 'الرباط', en: 'Rabat', lat: 34.0209, lng: -6.8416 },
  { name: 'الدار البيضاء', en: 'Casablanca', lat: 33.5731, lng: -7.5898 },
  { name: 'طرابلس', en: 'Tripoli', lat: 32.8872, lng: 13.1913 },
  { name: 'نواكشوط', en: 'Nouakchott', lat: 18.0735, lng: -15.9582 },
  { name: 'مقديشو', en: 'Mogadishu', lat: 2.0469, lng: 45.3182 },
  { name: 'إستانبول', en: 'Istanbul', lat: 41.0082, lng: 28.9784 },
  { name: 'كوالالمبور', en: 'Kuala Lumpur', lat: 3.139, lng: 101.6869 },
  { name: 'جاكرتا', en: 'Jakarta', lat: -6.2088, lng: 106.8456 },
  { name: 'لندن', en: 'London', lat: 51.5074, lng: -0.1278 },
  { name: 'باريس', en: 'Paris', lat: 48.8566, lng: 2.3522 },
  { name: 'برلين', en: 'Berlin', lat: 52.52, lng: 13.405 },
  { name: 'نيويورك', en: 'New York', lat: 40.7128, lng: -74.006 },
  { name: 'تورنتو', en: 'Toronto', lat: 43.6532, lng: -79.3832 },
  { name: 'سيدني', en: 'Sydney', lat: -33.8688, lng: 151.2093 },
]

const ARABIC_SCRIPT_LANGS = ['ar', 'ur']

export function cityLabel(city) {
  if (!city) return ''
  const lang = getLang()
  if (ARABIC_SCRIPT_LANGS.includes(lang)) return city.name
  return city.en || city.name
}
