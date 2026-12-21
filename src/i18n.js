// 言語の切り替え（日本語・英語ほか 15 言語）
// 日本語の文言をそのままキーにして、各言語の訳を引く（日本語のときは元の文言を使う）。
// HTML は data-i18n（textContent）/ data-i18n-html（innerHTML）を付けた要素を書き換える。

// 言語ごとの訳は src/lang/<言語>.js にある（日本語は元の文言をそのまま使う）
import en from './lang/en.js';
import es from './lang/es.js';
import pt from './lang/pt.js';
import de from './lang/de.js';
import fr from './lang/fr.js';
import it from './lang/it.js';
import ko from './lang/ko.js';
import zhTW from './lang/zh-TW.js';
import id from './lang/id.js';
import ru from './lang/ru.js';
import vi from './lang/vi.js';
import tr from './lang/tr.js';
import th from './lang/th.js';
import ar from './lang/ar.js';

const DICT = { en, es, pt, de, fr, it, ko, 'zh-TW': zhTW, id, ru, vi, tr, th, ar };

/** 選べる言語（表示名はその言語自身の書き方） */
export const LANGS = [
  ['ja', '日本語'], ['en', 'English'], ['es', 'Español'], ['pt', 'Português'], ['de', 'Deutsch'],
  ['fr', 'Français'], ['it', 'Italiano'], ['ko', '한국어'], ['zh-TW', '繁體中文'], ['id', 'Bahasa Indonesia'],
  ['ru', 'Русский'], ['vi', 'Tiếng Việt'], ['tr', 'Türkçe'], ['th', 'ไทย'], ['ar', 'العربية'],
];
const RTL = new Set(['ar']);

let lang = 'ja';

export function detectLang(pref = 'auto') {
  if (pref === 'ja' || DICT[pref]) return pref;
  const list = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
  for (const raw of list) {
    const l = String(raw).toLowerCase();
    const base = l.split('-')[0];
    if (base === 'ja') return 'ja';
    if (base === 'zh') return 'zh-TW';            // 中国語は繁体字の訳を使う
    if (base === 'in') return 'id';               // インドネシア語の古いコード
    if (base === 'pt' || base === 'es') return base; // 地域（pt-BR・es-419 など）は問わない
    if (DICT[base]) return base;
  }
  return 'en';
}

export function setLang(l) { lang = l; }
export function getLang() { return lang; }
/** 数字の書き方（アラビア語でも 0〜9 を使う） */
export function fmt(n) { return Number(n).toLocaleString('en-US'); }

/** 日本語の文言を現在の言語へ。{0} {1} … を args で置き換える */
export function t(ja, ...args) {
  const d = DICT[lang];
  const s = d && d[ja] !== undefined ? d[ja] : ja;
  return s.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));
}

/** data-i18n / data-i18n-html / data-i18n-aria を付けた要素を書き換える */
export function applyDom(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    if (el.dataset.ja === undefined) el.dataset.ja = el.textContent.trim();
    el.textContent = t(el.dataset.ja);
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    if (el.dataset.ja === undefined) el.dataset.ja = el.innerHTML.trim();
    el.innerHTML = t(el.dataset.ja);
  });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    if (el.dataset.jaAria === undefined) el.dataset.jaAria = el.getAttribute('aria-label');
    el.setAttribute('aria-label', t(el.dataset.jaAria));
  });
  document.documentElement.lang = lang;
  document.documentElement.dir = RTL.has(lang) ? 'rtl' : 'ltr';
  document.title = t('鹿威しカコーン｜Japan Garden KAKOON!');
  const desc = document.querySelector('meta[name="description"]');
  if (desc) {
    if (!desc.dataset.ja) desc.dataset.ja = desc.content;
    desc.content = t(desc.dataset.ja);
  }
}
