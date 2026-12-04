// نسخة مبسطة من الترجمة: التطبيق بالعربي بس.
// لو عايز لغات تانية، ضيف القيم هنا بنفس المفاتيح.

const AR = {
  'p.fajr': 'الفجر',
  'p.sunrise': 'الشروق',
  'p.dhuhr': 'الظهر',
  'p.asr': 'العصر',
  'p.maghrib': 'المغرب',
  'p.isha': 'العشاء',
  'm.mwl': 'رابطة العالم الإسلامي',
  'm.umm': 'أم القرى (مكة)',
  'm.egypt': 'الهيئة المصرية العامة للمساحة',
  'm.karachi': 'جامعة كراتشي',
  'm.dubai': 'دبي',
  'm.isna': 'ISNA (أمريكا الشمالية)',
  'm.turkey': 'رئاسة الشؤون الدينية التركية',
  am: 'ص',
  pm: 'م',
  'ak.morning': 'أذكار الصباح',
  'ak.evening': 'أذكار المساء',
  'ak.sleep': 'أذكار النوم',
  'ak.prayer': 'أذكار بعد الصلاة',
};

export function t(key) {
  return AR[key] ?? key;
}

export function dateLocale() {
  return 'ar';
}

export function getLang() {
  return 'ar';
}
