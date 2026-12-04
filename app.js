import { todayPrayers, nextPrayer, formatHour12, hijriDate, longDate, countdownParts, qiblaBearing, METHODS, methodLabel } from './calc.js';
import { CITIES, cityLabel } from './cities.js';
import { ADHKAR } from '../data/adhkar.js';
import { t } from './i18n.js';
import { SEERAH } from '../data/seerah.js';

/* ───────── أدوات ───────── */
const $ = (s, r = document) => r.querySelector(s);
const toAr = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const pad = (n) => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const AVATARS = {
  brother_1: 'assets/avatar_brother_1.png',
  brother_2: 'assets/avatar_brother_2.png',
  sister_1: 'assets/avatar_sister_1.png',
  sister_2: 'assets/avatar_sister_2.png',
};
const SCENE = { dawn: 'assets/scene-dawn.webp', day: 'assets/scene-day.webp', dusk: 'assets/scene-dusk.webp' };
const SCENE_FOR = { fajr: 'dawn', sunrise: 'dawn', dhuhr: 'day', asr: 'day', maghrib: 'dusk', isha: 'dusk' };
const PRAYER_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const ADHAN_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DEFAULT_CITY = CITIES.findIndex((c) => c.en === 'Cairo');

/* ───────── التخزين ───────── */
const STORE = 'khalil_final';
const DEFAULTS = {
  name: '',
  avatar: 'brother_1',
  cityIdx: DEFAULT_CITY,
  geo: null,
  method: 'egypt',
  pre: 10,
  dark: false,
  adhanOn: Object.fromEntries(ADHAN_PRAYERS.map((k) => [k, true])),
  done: {},
  adhanSrc: 'chime',
};
let P = load();
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
    return raw ? { ...DEFAULTS, ...raw, adhanOn: { ...DEFAULTS.adhanOn, ...(raw.adhanOn || {}) } } : structuredClone(DEFAULTS);
  } catch {
    return structuredClone(DEFAULTS);
  }
}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(P));
  } catch {
    banner('المتصفح مش بيحفظ البيانات. هتتكرر البداية بعد ما تقفل الصفحة.');
  }
}

/* ───────── المدينة (من القايمة أو موقعك) ───────── */
function city() {
  if (P.geo) return { name: 'موقعي', en: 'My location', lat: P.geo.lat, lng: P.geo.lng };
  return CITIES[P.cityIdx] || CITIES[DEFAULT_CITY];
}

/* ───────── الواجهة الأساسية ───────── */
const view = $('#view');
let current = 'home';
let customAdhanUrl = null;
const audio = new Audio();
const fired = new Set();

function banner(msg, ms = 5000) {
  const b = $('#banner');
  b.textContent = msg;
  b.classList.add('show');
  clearTimeout(banner.t);
  banner.t = setTimeout(() => b.classList.remove('show'), ms);
}

function setTheme() {
  document.documentElement.dataset.theme = P.dark ? 'dark' : 'light';
}

function go(name) {
  current = name;
  document.querySelectorAll('[data-go]').forEach((b) => b.classList.toggle('on', b.dataset.go === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  render();
}

function render() {
  $('#navAvatar').src = AVATARS[P.avatar];
  if (!P.name) return renderOnboarding();
  const fn = { home: renderHome, follow: renderFollow, quran: renderQuran, hadith: renderHadith, profile: renderProfile }[current];
  fn();
}

/* ───────── الشاشة الترحيبية ───────── */
let obAvatar = P.avatar;
function renderOnboarding() {
  const keys = Object.keys(AVATARS);
  view.innerHTML = `
    <section class="onboard rise">
      <h1 class="font-title">عرّفنا بنفسك</h1>
      <p class="sub">هكذا سيخاطبك خليلي في تذكيراته. يمكنك تغيير كل شيء لاحقًا.</p>
      <label>الاسم</label>
      <input id="obName" class="field-input" placeholder="اسمك" value="">
      <label>اختر صورتك</label>
      <div class="avatars">
        ${keys.map((k) => `
          <button class="avatar-pick ${k === obAvatar ? 'on' : ''}" data-av="${k}">
            <img src="${AVATARS[k]}" alt="">
          </button>`).join('')}
      </div>
      <button class="start-btn" id="obStart">ابدأ رحلتك</button>
    </section>`;
  view.querySelectorAll('[data-av]').forEach((b) =>
    b.addEventListener('click', () => {
      obAvatar = b.dataset.av;
      renderOnboarding();
    }),
  );
  $('#obStart').addEventListener('click', () => {
    const name = $('#obName').value.trim();
    if (!name) return banner('اكتب اسمك الأول');
    P.name = name;
    P.avatar = obAvatar;
    save();
    go('home');
  });
  $('#navWrap').hidden = true;
}

/* ───────── الرئيسية ───────── */
let homeTimer = null;
function renderHome() {
  $('#navWrap').hidden = false;
  const c = city();
  const now = new Date();
  const list = todayPrayers(c, P.method, now);
  const next = nextPrayer(c, P.method, now);
  const dk = dayKey(now);
  const done = P.done[dk] || {};
  const nextKey = next ? next.key : null;
  const scene = SCENE[SCENE_FOR[nextKey] || 'day'];

  view.innerHTML = `
    <div class="greet">
      <div>السلام عليكم، <b>${esc(P.name)}</b></div>
      <small>${longDate(now)} • ${hijriDate(now)}</small>
    </div>

    <section class="hero card-green" style="background-image: linear-gradient(160deg, rgba(11,51,39,.92), rgba(11,51,39,.65)), url('${scene}'); background-size: cover; background-position: center;">
      <div class="hero-top">
        <span class="chip">📍 ${esc(cityLabel(c))}</span>
        <span class="chip" id="qiblaChip">🧭 القبلة ${toAr(Math.round(qiblaBearing(c.lat, c.lng)))}°</span>
      </div>
      <div class="hero-label">الصلاة القادمة</div>
      <div class="hero-name font-title">${next ? esc(next.label) : '—'}</div>
      <div class="hero-at">${next ? formatHour12(next.at) : ''}</div>
      <div class="countdown" id="countdown">--:--:--</div>
      <div class="bar"><div id="progress"></div></div>
    </section>

    <div class="card adhan-card">
      <button class="play-btn" id="playBtn" aria-label="تشغيل الأذان">▶</button>
      <div class="adhan-txt">
        <b>تشغيل الأذان</b>
        <small>${P.adhanSrc === 'custom' && customAdhanUrl ? 'صوت الأذان اللي رفعته' : 'صوت التنبيه الافتراضي'}</small>
      </div>
    </div>

    <div class="tools">
      <button class="tool tap" data-tool="qibla"><i>🧭</i>القبلة</button>
      <button class="tool tap" data-tool="tasbih"><i>📿</i>المسبحة</button>
      <button class="tool tap" data-tool="athkar"><i>🤲</i>الأذكار</button>
    </div>

    <div class="section-title"><h2 class="font-title">الصلوات</h2><span>${toAr(countDone(done))} / ${toAr(5)}</span></div>

    <div class="prayers">
      ${list.map((p) => {
        const past = p.at < now && p.key !== nextKey;
        const isNext = p.key === nextKey;
        const sceneKey = SCENE_FOR[p.key];
        return `
          <div class="prayer tap ${isNext ? 'active' : ''}" style="background-image: linear-gradient(90deg, rgba(246,242,232,.94), rgba(246,242,232,.55)), url('${SCENE[sceneKey]}');">
            <div class="prayer-info">
              <div class="ico">${iconFor(p.key)}</div>
              <div>
                <div class="pname font-title">${p.label}</div>
                <div class="psub">${isNext ? 'الصلاة القادمة' : past ? 'انقضى وقتها' : ''}</div>
              </div>
            </div>
            <div class="prayer-right">
              <span class="pill">${formatHour12(p.at)}</span>
              ${p.key !== 'sunrise' ? `<button class="mini bell ${P.adhanOn[p.key] ? 'on' : ''}" data-bell="${p.key}" aria-label="تنبيه الأذان">🔔</button>` : ''}
              <button class="mini check ${done[p.key] ? 'done' : ''}" data-check="${p.key}" aria-label="تم">✓</button>
            </div>
          </div>`;
      }).join('')}
    </div>
    <div class="status" id="status"></div>`;

  view.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => toggleDone(b.dataset.check)));
  view.querySelectorAll('[data-bell]').forEach((b) => b.addEventListener('click', () => toggleBell(b.dataset.bell)));
  view.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => openTool(b.dataset.tool)));
  $('#playBtn').addEventListener('click', () => { unlockAudio(); playAdhan(); banner('تم تشغيل الأذان'); });
  $('#qiblaChip').addEventListener('click', () => openTool('qibla'));

  tickHome();
  clearInterval(homeTimer);
  homeTimer = setInterval(tickHome, 1000);
}

function countDone(done) {
  return ADHAN_PRAYERS.filter((k) => done[k]).length;
}

function iconFor(key) {
  return { fajr: '🌅', sunrise: '☀️', dhuhr: '🌞', asr: '🌤️', maghrib: '🌇', isha: '🌙' }[key];
}

function tickHome() {
  if (current !== 'home' || !$('#countdown')) return;
  const c = city();
  const now = new Date();
  const next = nextPrayer(c, P.method, now);
  if (next) {
    const { hours, minutes, seconds } = countdownParts(next.at - now);
    $('#countdown').textContent = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  const list = todayPrayers(c, P.method, now).filter((p) => p.key !== 'sunrise');
  const prev = [...list].reverse().find((p) => p.at <= now);
  const nxt = next;
  if (prev && nxt) {
    const frac = Math.min(1, Math.max(0, (now - prev.at) / (nxt.at - prev.at)));
    $('#progress').style.width = `${frac * 100}%`;
  }
  checkAlerts(now, list);
}

function toggleDone(key) {
  const dk = dayKey();
  P.done[dk] = P.done[dk] || {};
  P.done[dk][key] = !P.done[dk][key];
  save();
  render();
}

function toggleBell(key) {
  P.adhanOn[key] = !P.adhanOn[key];
  save();
  if (P.adhanOn[key]) ensureNotifications();
  render();
}

/* ───────── تنبيهات الأذان ───────── */
function checkAlerts(now, list) {
  const dk = dayKey(now);
  for (const p of list) {
    if (!P.adhanOn[p.key]) continue;
    const id = `${dk}|${p.key}`;
    const since = (now - p.at) / 1000;
    if (since >= 0 && since < 180 && !fired.has(id)) {
      fired.add(id);
      playAdhan();
      notify('خليلي', `حان الآن أذان ${p.label}`);
    }
    const left = (p.at - now) / 60000;
    const preId = `${id}|pre`;
    if (P.pre > 0 && left > 0 && left <= P.pre && !fired.has(preId)) {
      fired.add(preId);
      notify('خليلي', `باقي ${P.pre} دقيقة على أذان ${p.label}`);
    }
  }
}

function unlockAudio() {
  audio.src = 'assets/chime.mp3';
  audio.play().then(() => audio.pause()).catch(() => {});
}

function playAdhan() {
  audio.src = P.adhanSrc === 'custom' && customAdhanUrl ? customAdhanUrl : 'assets/chime.mp3';
  audio.play().catch(() => banner('المتصفح منع الصوت. اضغط تشغيل الأذان مرة عشان تفعله.'));
  if (navigator.vibrate) navigator.vibrate([400, 200, 400]);
}

async function ensureNotifications() {
  if ('serviceWorker' in navigator) {
    try { await navigator.serviceWorker.register('sw.js'); } catch {}
  }
  if ('Notification' in window && Notification.permission === 'default') {
    await Notification.requestPermission();
  }
}

async function notify(title, body) {
  banner(`${title}: ${body}`);
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) await reg.showNotification(title, { body, tag: body, vibrate: [300, 150, 300] });
    else new Notification(title, { body });
  } catch {}
}

/* ───────── الأدوات (نوافذ) ───────── */
function sheet(html, after) {
  const s = $('#sheet');
  s.innerHTML = `<div class="grab"></div>${html}`;
  s.classList.add('show');
  $('#sheetBg').classList.add('show');
  if (after) after();
}
function closeSheet() {
  $('#sheet').classList.remove('show');
  $('#sheetBg').classList.remove('show');
}

let tasCount = 0;
let tasIdx = 0;
const TASBIH = ['سبحان الله', 'الحمد لله', 'الله أكبر', 'لا إله إلا الله'];
let athIdx = 0;

function openTool(name) {
  if (name === 'qibla') {
    const c = city();
    const deg = qiblaBearing(c.lat, c.lng);
    sheet(`<h3 class="font-title">القبلة</h3>
      <div class="compass"><span class="n">ش</span><div class="needle" id="needle"></div></div>
      <div class="big">${toAr(Math.round(deg))}°</div>
      <p class="centered muted">اتجاه الكعبة من ${esc(cityLabel(c))} (من الشمال)</p>
      <button class="btn alt" data-close>إغلاق</button>`, () => {
      requestAnimationFrame(() => { $('#needle').style.transform = `rotate(${deg}deg)`; });
    });
  }
  if (name === 'tasbih') {
    sheet(`<h3 class="font-title">المسبحة</h3>
      <div class="big" id="tCount">${toAr(tasCount)}</div>
      <p class="centered muted" id="tLabel">${TASBIH[tasIdx]}</p>
      <button class="btn" id="tTap">+1</button>
      <button class="btn alt" id="tReset">صفر</button>`, () => {
      $('#tTap').addEventListener('click', () => {
        tasCount++;
        if (tasCount % 33 === 0) tasIdx = (tasIdx + 1) % TASBIH.length;
        $('#tCount').textContent = toAr(tasCount);
        $('#tLabel').textContent = TASBIH[tasIdx];
        if (navigator.vibrate) navigator.vibrate(15);
      });
      $('#tReset').addEventListener('click', () => { tasCount = 0; tasIdx = 0; $('#tCount').textContent = '٠'; $('#tLabel').textContent = TASBIH[0]; });
    });
  }
  if (name === 'athkar') {
    sheet(`<h3 class="font-title">الأذكار</h3>
      <div class="athkar-groups">
        ${ADHKAR.map((g, i) => `<button class="list-row tap" data-grp="${i}"><b>${esc(t(g.labelKey))}</b><span>${g.items.length} ذكر</span></button>`).join('')}
      </div>
      <div id="athBody"></div>
      <button class="btn alt" data-close>إغلاق</button>`, () => {
      document.querySelectorAll('[data-grp]').forEach((b) => b.addEventListener('click', () => {
        const g = ADHKAR[Number(b.dataset.grp)];
        $('#athBody').innerHTML = g.items.map((it) => `
          <div class="athkar-item">
            <p class="quran-text">${esc(it.text)}</p>
            <small>${it.source ? esc(it.source) : ''} ${it.repeat > 1 ? `• ×${toAr(it.repeat)}` : ''}</small>
          </div>`).join('');
      }));
    });
  }
  if (name === 'seerah') {
    sheet(`<h3 class="font-title">السيرة النبوية</h3>
      ${SEERAH.map((s) => `
        <div class="card" style="margin-bottom:10px">
          <div class="muted">${esc(s.year.ar)}</div>
          <b class="font-title">${esc(s.title.ar)}</b>
          <p>${esc(s.text.ar)}</p>
        </div>`).join('')}
      <button class="btn alt" data-close>إغلاق</button>`);
  }
}

document.addEventListener('click', (e) => {
  if (e.target.matches('[data-close]') || e.target.id === 'sheetBg') closeSheet();
});

/* ───────── تتبعي ───────── */
function renderFollow() {
  $('#navWrap').hidden = false;
  const now = new Date();
  const today = P.done[dayKey(now)] || {};
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dk = dayKey(d);
    const n = countDone(P.done[dk] || {});
    days.push({ label: d.toLocaleDateString('ar-EG', { weekday: 'short' }), n });
  }
  view.innerHTML = `
    <div class="greet"><div class="font-title" style="font-size:1.6rem">تتبع صلاتي</div><small>سجّل صلواتك الخمس يوميًا وتابع سلسلتك</small></div>
    <div class="card">
      <div class="big">${toAr(countDone(today))} / ${toAr(5)}</div>
      <small class="muted">صلوات مسجلة اليوم</small>
      <div class="list-col">
        ${ADHAN_PRAYERS.map((k) => `
          <div class="list-row">
            <button class="mini check ${today[k] ? 'done' : ''}" data-check="${k}">✓</button>
            <span>${iconFor(k)} ${({ fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' })[k]}</span>
          </div>`).join('')}
      </div>
    </div>
    <div class="card">
      <b class="font-title">آخر ٧ أيام</b>
      <div class="weekbars">
        ${days.map((d) => `<div><div class="col ${d.n ? 'hit' : ''}" style="height:${(d.n / 5) * 100}%"></div><span>${d.label}</span></div>`).join('')}
      </div>
    </div>`;
  view.querySelectorAll('[data-check]').forEach((b) => b.addEventListener('click', () => toggleDone(b.dataset.check)));
}

/* ───────── القرآن (من api.alquran.cloud) ───────── */
let surahList = null;
async function renderQuran() {
  $('#navWrap').hidden = false;
  view.innerHTML = `<div class="greet"><div class="font-title" style="font-size:1.6rem">القرآن الكريم</div><small>اختر سورة</small></div><div class="card" id="qList"><p class="muted">جاري التحميل...</p></div>`;
  try {
    if (!surahList) {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      surahList = (await res.json()).data;
    }
    $('#qList').innerHTML = surahList.map((s) => `
      <button class="list-row tap" data-surah="${s.number}">
        <span class="num">${toAr(s.number)}</span>
        <div><b class="font-title">${esc(s.name)}</b><small>${s.revelationType === 'Meccan' ? 'مكية' : 'مدنية'} • ${toAr(s.numberOfAyahs)} آية</small></div>
      </button>`).join('');
    $('#qList').querySelectorAll('[data-surah]').forEach((b) => b.addEventListener('click', () => openSurah(b.dataset.surah)));
  } catch {
    $('#qList').innerHTML = '<p class="muted">تعذر تحميل السور. اتأكد من الإنترنت.</p>';
  }
}

async function openSurah(n) {
  sheet(`<h3 class="font-title">جاري التحميل...</h3>`);
  try {
    const res = await fetch(`https://api.alquran.cloud/v1/surah/${n}/quran-uthmani`);
    const data = (await res.json()).data;
    const body = data.ayahs.map((a) => `${a.text} ﴿${toAr(a.numberInSurah)}﴾`).join(' ');
    sheet(`<h3 class="font-title">${esc(data.name)}</h3><p class="quran-text">${esc(body)}</p><button class="btn alt" data-close>إغلاق</button>`);
  } catch {
    sheet(`<p class="muted">تعذر تحميل السورة.</p><button class="btn alt" data-close>إغلاق</button>`);
  }
}

/* ───────── الأحاديث ───────── */
let hadiths = null;
async function renderHadith() {
  $('#navWrap').hidden = false;
  if (!hadiths) {
    try {
      const raw = await (await fetch('data/hadiths.json')).json();
      hadiths = raw.map((r) => r.data);
    } catch {
      hadiths = [];
    }
  }
  view.innerHTML = `
    <div class="greet"><div class="font-title" style="font-size:1.6rem">الأحاديث النبوية</div><small>${toAr(hadiths.length)} حديثًا مختارًا من الصحيح والحسن</small></div>
    ${hadiths.map((h, i) => `
      <div class="card">
        <div class="meta"><span class="chip-sm">${esc(h.category)}</span><span>${esc(h.grade)}</span></div>
        <p class="quote font-title">«${esc(h.text)}»</p>
        <div class="meta"><span>${esc(h.source)}</span><button class="share" data-h="${i}">مشاركة</button></div>
      </div>`).join('')}`;
  view.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', async () => {
    const h = hadiths[Number(b.dataset.h)];
    const text = `«${h.text}» - ${h.source}`;
    if (navigator.share) { try { await navigator.share({ text }); } catch {} }
    else { try { await navigator.clipboard.writeText(text); banner('تم نسخ الحديث'); } catch { banner('تعذر النسخ'); } }
  }));
}

/* ───────── الملف الشخصي والإعدادات ───────── */
function renderProfile() {
  $('#navWrap').hidden = false;
  const cityOptions = CITIES.map((c, i) => `<option value="${i}" ${!P.geo && i === P.cityIdx ? 'selected' : ''}>${esc(cityLabel(c))}</option>`).join('');
  view.innerHTML = `
    <div class="greet"><div class="font-title" style="font-size:1.6rem">أهلاً ${esc(P.name)}</div></div>
    <div class="card">
      <div class="field"><label>الاسم</label><input id="pName" class="field-input" value="${esc(P.name)}"></div>
      <div class="avatars">
        ${Object.keys(AVATARS).map((k) => `<button class="avatar-pick ${k === P.avatar ? 'on' : ''}" data-av="${k}"><img src="${AVATARS[k]}" alt=""></button>`).join('')}
      </div>
      <div class="field"><label>المدينة</label><select id="pCity" class="field-input">${cityOptions}</select></div>
      <button class="btn alt" id="geoBtn">📍 استخدم موقعي الحالي</button>
      <div class="field"><label>طريقة الحساب</label>
        <select id="pMethod" class="field-input">
          ${Object.keys(METHODS).map((k) => `<option value="${k}" ${k === P.method ? 'selected' : ''}>${esc(methodLabel(k))}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>تذكير قبل الأذان</label>
        <select id="pPre" class="field-input">
          ${[0, 5, 10, 15].map((m) => `<option value="${m}" ${m === P.pre ? 'selected' : ''}>${m ? toAr(m) + ' دقايق' : 'بدون'}</option>`).join('')}
        </select>
      </div>
      <div class="field"><label>صوت الأذان</label>
        <select id="pSrc" class="field-input">
          <option value="chime" ${P.adhanSrc !== 'custom' ? 'selected' : ''}>صوت التنبيه الافتراضي</option>
          <option value="custom" ${P.adhanSrc === 'custom' ? 'selected' : ''}>صوت أذان من جهازي</option>
        </select>
        <input type="file" id="pFile" accept="audio/*" class="field-input" style="margin-top:8px">
        <small class="muted">الملف المرفوع بيفضل لحد ما تقفل الصفحة، ولو عايزه دايمًا ارفعه كل مرة.</small>
      </div>
    </div>
    <div class="card">
      <label class="switch"><input type="checkbox" id="pDark" ${P.dark ? 'checked' : ''}> الوضع الداكن</label>
      <button class="btn" id="enableBtn">تفعيل الأذان والإشعارات</button>
      <button class="btn alt" id="testBtn">تجربة الأذان الآن</button>
      <button class="btn alt" id="resetBtn">مسح البيانات والبداية من جديد</button>
      <div class="diag" id="diag"></div>
    </div>`;

  $('#pName').addEventListener('change', (e) => { P.name = e.target.value.trim() || P.name; save(); render(); });
  view.querySelectorAll('[data-av]').forEach((b) => b.addEventListener('click', () => { P.avatar = b.dataset.av; save(); renderProfile(); }));
  $('#pCity').addEventListener('change', (e) => { P.cityIdx = Number(e.target.value); P.geo = null; save(); render(); });
  $('#geoBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return banner('المتصفح مش بيدعم تحديد الموقع');
    navigator.geolocation.getCurrentPosition(
      (pos) => { P.geo = { lat: pos.coords.latitude, lng: pos.coords.longitude }; save(); banner('تم تحديد موقعك'); render(); },
      () => banner('ما قدرناش نوصل لموقعك. اختار مدينة من القايمة.'),
    );
  });
  $('#pMethod').addEventListener('change', (e) => { P.method = e.target.value; save(); render(); });
  $('#pPre').addEventListener('change', (e) => { P.pre = Number(e.target.value); save(); });
  $('#pSrc').addEventListener('change', (e) => { P.adhanSrc = e.target.value; save(); });
  $('#pFile').addEventListener('change', (e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (customAdhanUrl) URL.revokeObjectURL(customAdhanUrl);
    customAdhanUrl = URL.createObjectURL(f);
    P.adhanSrc = 'custom';
    save();
    banner('تم رفع صوت الأذان');
  });
  $('#pDark').addEventListener('change', (e) => { P.dark = e.target.checked; save(); setTheme(); });
  $('#enableBtn').addEventListener('click', async () => {
    unlockAudio();
    await ensureNotifications();
    banner('تم التفعيل. خلي الصفحة مفتوحة أو قريبة منك.');
    diag();
  });
  $('#testBtn').addEventListener('click', () => { unlockAudio(); playAdhan(); notify('خليلي', 'ده اختبار: الصوت والتنبيه شغالين'); diag(); });
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('هيتم مسح الاسم والإعدادات والتتبع. متأكد؟')) return;
    localStorage.removeItem(STORE);
    location.reload();
  });
  diag();
}

function diag() {
  const el = $('#diag');
  if (!el) return;
  const perm = 'Notification' in window ? Notification.permission : 'غير مدعوم';
  el.textContent = `الإشعارات: ${perm} | الصوت: ${P.adhanSrc === 'custom' ? 'مخصص' : 'افتراضي'} | Service Worker: ${'serviceWorker' in navigator ? 'مدعوم' : 'غير مدعوم'}`;
}

/* ───────── التشغيل ───────── */
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
document.querySelector('#sheetBg').addEventListener('click', closeSheet);
setTheme();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
