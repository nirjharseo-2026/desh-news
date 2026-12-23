import { FEEDS } from './feeds.js';

const HOUR = 3600e3;
const MAX_BYTES = 6e6;
const COUNTS = { main: 7, economy: 6, world: 4, techBd: 4, techWorld: 4 };
const MAX_AGE = { main: 24, economy: 48, world: 72, techBd: 168, techWorld: 96 }; // hours

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' };
const code = n => (n > 0 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : '');
const decode = s => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? code(parseInt(h, 16)) : d ? code(+d) : ENT[n.toLowerCase()] ?? m));
const strip = s => s.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
const clean = s => decode(strip(decode(s))).replace(/\s+/g, ' ').trim();

function field(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  if (!m) return '';
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata ? cdata[1] : m[1];
}

/** Dates without a time zone come from Bangladeshi sites, so they are Dhaka time. */
export function parseDate(s) {
  s = s.trim();
  if (!s) return NaN;
  return Date.parse(/(?:Z|GMT|UTC|[A-Z]{2,4}|[+-]\d\d:?\d\d)$/i.test(s) && !/(?:AM|PM)$/i.test(s) ? s : `${s} +0600`);
}

function excerpt(s, title) {
  s = s.replace(/\s*(?:Details|বিস্তারিত|Read more|Continue reading.*|The post .* appeared first on .*)\s*$/i, '').replace(/\.*…\s*$/, '…').trim();
  if (s.startsWith(title)) s = s.slice(title.length).trim();
  if (s.length <= 240) return s;
  const cut = s.slice(0, 240), stop = Math.max(cut.lastIndexOf('।'), cut.lastIndexOf('. '));
  return stop > 90 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

export function parseFeed(xml, feed) {
  const out = [];
  for (const [, tag, block] of xml.matchAll(/<(item|entry|url)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const title = clean(field(block, tag === 'url' ? 'news:title' : 'title'));
    const raw = decode(field(block, tag === 'url' ? 'loc' : 'link') || block.match(/<link[^>]*href="([^"]+)"/i)?.[1] || '').trim();
    const time = parseDate(field(block, 'pubDate') || field(block, 'news:publication_date') || field(block, 'published') || field(block, 'updated'));
    let url;
    try { url = new URL(raw.replace(/^http:/, 'https:')); } catch { continue; }
    if (url.protocol !== 'https:' || title.length < 8 || !Number.isFinite(time)) continue;
    url.search = url.search.replace(/[?&](?:utm_[^&]*|at_[^&]*|mod=[^&]*)/g, '');
    out.push({ title, body: excerpt(clean(field(block, 'description') || field(block, 'summary')), title), url: url.href, path: url.pathname.toLowerCase(), time, feed });
  }
  return out;
}

const SKIP = /\/(sports?|cricket|football|entertainment|opinion|op-ed|editorial|photos?|gallery|videos?|lifestyle|fun|features?|jobs?|career|religion|islam|literature|splash|govt-ad|corporates?|press-release|thoughts|offbeat|infograph|showtime|glitz|science|environment|horoscope|supplements?|podcast|chakri|job|youth|fact-check)(\/|$)/;
const TECH_PATH = /\/(tech|technology|tech-and-gadget|science-technology|information-technology|it|ict|gadget)(\/|$)/;
const WORLD_BIZ = /\/(worldbiz|world-business|global-economy|business\/(world|global))(\/|$)/;
const BIZ = /\/(business|economy|economics|trade|stock|stocks|banking|rmg|bazaar|corporate-news)(\/|$)/;
const FOREIGN = /\/(world|international|foreign|foreign-news|middle-east|asia|usa|europe)(\/|$)/;
const HOME = /\/(bangladesh|national|politics|country|capital|dhaka|city|law|law-and-courts|crime|health|education|whole-country|saradesh|news)(\/|$)/;

const BD = /বাংলাদেশ|ঢাকা|বিটিআরসি|গ্রামীণফোন|বাংলালিংক|টেলিটক|বিকাশ|দেশে|আইসিটিমন্ত্রী|bangladesh|dhaka|\bbtrc\b|grameenphone|banglalink|\brobi\b|teletalk|bkash|nagad/i;
const BD_TECH = /বিটিআরসি|ইন্টারনেট|ব্রডব্যান্ড|মোবাইল অপারেটর|গ্রামীণফোন|বাংলালিংক|টেলিটক|ফ্রিল্যান্স|আইসিটি|স্টার্টআপ|ডেটা সেন্টার|\bbtrc\b|internet|broadband|\bict\b(?! act)|freelancer|start-?up|data cent(?:er|re)|\b[45]g\b|grameenphone|teletalk/i;
const ECON = /অর্থনীতি|শেয়ারবাজার|পুঁজিবাজার|জ্বালানি তেল|তেলের দাম|অপরিশোধিত|স্বর্ণের দাম|সোনার দাম|ডলারের (?:দাম|দর|বিপরীতে)|ইউয়ান|শুল্ক|মূল্যস্ফীতি|সুদহার|সুদের হার|ফেডারেল রিজার্ভ|আইএমএফ|বিশ্বব্যাংক|বাণিজ্যযুদ্ধ|বাণিজ্য চুক্তি|জিডিপি|ওপেক|\b(?:econom\w*|inflation|tariffs?|oil prices?|crude|opec\+?|gold prices?|interest rates?|federal reserve|central bank|stocks?|shares|markets?|gdp|imf|world bank|trade (?:deal|war|talks)|recession|exports?|currency|bonds?)\b/i;
const NOTICE = /partners? with|signs? (?:an? )?(?:mou|agreement|deal) with|\bmou\b|wins? .*award|sponsor|discount|cashback|campaign|সমঝোতা স্মারক|চুক্তি স্বাক্ষর|ক্যাশব্যাক|মূল্যছাড়|পুরস্কার পেল|অফার/i;
const WEIGHTY = [
  [3, /প্রধানমন্ত্রী|রাষ্ট্রপতি|নির্বাচন|সুপ্রিম কোর্ট|আপিল বিভাগ|হাইকোর্ট|মন্ত্রিসভা|সংসদ|prime minister|\bpresident\b|election|supreme court|high court|cabinet|parliament/i],
  [3, /ভূমিকম্প|ঘূর্ণিঝড়|বন্যা|ডেঙ্গু|হাম |সাইবার হামলা|অগ্নিকাণ্ড|বিস্ফোরণ|earthquake|cyclone|flood|dengue|measles|cyber ?attack|explosion|outbreak/i],
  [2, /অবরোধ|হরতাল|কারফিউ|ধর্মঘট|বিদ্যুৎ|গ্যাস|জ্বালানি|দাম|ভাড়া|মূল্যস্ফীতি|রেমিট্যান্স|রিজার্ভ|বাংলাদেশ ব্যাংক|blockade|strike|curfew|hartal|electricity|\bgas\b|fuel|prices?|fares?|inflation|remittance|reserves?|bangladesh bank|wage/i],
  [2, /নিহত|মৃত্যু|\bkilled\b|\bdead\b|\bdeaths?\b|toll/i],
  [2, /পরীক্ষা|ছুটি|পাসপোর্ট|ভিসা|মজুরি|বেতন|exam|holiday|passport|visa|salary/i],
];

/** Which section a story belongs to, or null to leave it out. */
export function sectionOf(it) {
  const { path, feed } = it, text = `${it.title} ${it.body}`;
  if (feed.section === 'world' || feed.section === 'techWorld') return feed.section;
  if (SKIP.test(path) && !(feed.section === 'tech' && TECH_PATH.test(path))) return null;
  if (TECH_PATH.test(path) || feed.section === 'tech') return BD.test(text) ? 'techBd' : 'techWorld';
  if (WORLD_BIZ.test(path)) return ECON.test(text) ? 'world' : null;
  if (feed.section === 'foreign' || FOREIGN.test(path)) return ECON.test(it.title) && !BD.test(it.title) ? 'world' : null;
  if (BIZ.test(path) || feed.section === 'economy') return 'economy';
  if (BD_TECH.test(it.title)) return 'techBd';
  if (HOME.test(path) || feed.section === 'main') return 'main';
  return null;
}

const STOP = new Set('ও এবং করে করা হবে হয়েছে নিয়ে থেকে জন্য সঙ্গে সাথে কী কেন যে এই না নয় the and for with from that this will after over into its are was has have says said'.split(' '));
const words = s => new Set(s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ').split(/\s+/)
  .map(w => (w.length > 4 ? w.replace(/(?:গুলো|গুলি|ের|তে|কে|টি|টা|র|য়|'s|es|s)$/u, '') : w)).filter(w => w.length > 2 && !STOP.has(w)));
const alike = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n >= 3 && n / Math.min(a.size, b.size) >= 0.5; };

export function group(items) {
  const groups = [];
  for (const it of [...items].sort((a, b) => b.time - a.time)) {
    const w = words(it.title), g = groups.find(x => alike(x.w, w));
    if (g) g.items.push(it); else groups.push({ w, items: [it] });
  }
  return groups;
}

function score(g, now) {
  const t = g.items[0], text = `${t.title} ${t.body}`;
  const weight = Math.min(6, WEIGHTY.reduce((n, [p, re]) => n + (re.test(text) ? p : 0), 0));
  const outlets = new Set(g.items.map(i => i.feed.en)).size;
  const local = /\/(district|bangladesh\/[a-z-]+\/[^/]+)$|\/district\//.test(t.path) && outlets < 2 ? 2 : 0;
  return 4 * (outlets - 1) + weight - local - (NOTICE.test(text) ? 6 : 0) - (now - t.time) / HOUR / 5;
}

export function story(g) {
  const lead = g.items.find(i => i.body && i.body !== i.title) ?? g.items[0], seen = new Set(), sources = [];
  for (const i of [lead, ...g.items]) if (!seen.has(i.feed.en)) { seen.add(i.feed.en); sources.push({ name: i.feed.name, name_en: i.feed.en, url: i.url }); }
  return { title: lead.title, body: lead.body, time: g.items[0].time, lang: lead.feed.lang, sources: sources.slice(0, 4) };
}

export function edition(items, now = Date.now()) {
  const out = {};
  for (const lang of ['bn', 'en']) {
    const by = { main: [], economy: [], world: [], techBd: [], techWorld: [] }, urls = new Set();
    // Copies with a summary come first, so they win over the same story from a sitemap.
    for (const it of [...items].sort((a, b) => !a.body - !b.body)) {
      if (it.feed.lang !== lang || it.time > now + HOUR || urls.has(it.url)) continue;
      const s = sectionOf(it);
      if (!s || now - it.time > MAX_AGE[s] * HOUR) continue;
      urls.add(it.url); by[s].push(it);
    }
    out[lang] = {};
    for (const s in by) out[lang][s] = group(by[s]).map(g => ({ g, n: score(g, now) })).sort((a, b) => b.n - a.n).slice(0, COUNTS[s]).map(x => story(x.g));
  }
  // A thin Bangla section is topped up with English stories, which the page labels.
  for (const s in COUNTS) if (out.bn[s].length < 2) out.bn[s] = [...out.bn[s], ...out.en[s]].slice(0, COUNTS[s]);
  return out;
}

async function readFeed(feed) {
  const res = await fetch(feed.url, { signal: AbortSignal.timeout(8000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; DeshNewsReader/1.0)', accept: 'application/rss+xml, application/xml, text/xml, */*' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) throw new Error('too large');
  const items = parseFeed(new TextDecoder().decode(buf), feed);
  if (!items.length) throw new Error('no stories in feed');
  return items;
}

const lastGood = new Map(); // survives between runs only while the server instance stays warm

export async function collect(feeds = FEEDS) {
  const items = [], status = [];
  await Promise.all(feeds.map(async feed => {
    try {
      const got = await readFeed(feed);
      lastGood.set(feed.id, got);
      items.push(...got);
      status.push({ id: feed.id, ok: true, stories: got.length, newest: new Date(Math.max(...got.map(i => i.time))).toISOString() });
    } catch (e) {
      items.push(...(lastGood.get(feed.id) ?? []));
      status.push({ id: feed.id, ok: false, error: String(e.message ?? e) });
    }
  }));
  return { items, status };
}
