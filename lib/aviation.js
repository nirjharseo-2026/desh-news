import { FEEDS } from './feeds.js';
import { group, story } from './news.js';

const HOUR = 3600e3;
const COUNT = 11;
const MAX_AGE = { bd: 240, world: 96 }; // hours

const monitor = { name: 'বাংলাদেশ মনিটর', en: 'Bangladesh Monitor' };
const bdnews = { name: 'বিডিনিউজ২৪', en: 'bdnews24' };
// `all: true` marks feeds that carry only aviation; stories from the others must mention it in the headline.
export const AVIATION_FEEDS = [
  { id: 'monitor-bn', ...monitor, lang: 'bn', url: 'https://bangladeshmonitor.com.bd/bn/latest-news/feed.rss' },
  { id: 'monitor-en', ...monitor, lang: 'en', url: 'https://bangladeshmonitor.com.bd/en/latest-news/feed.rss' },
  { id: 'monitor-aviation', ...monitor, lang: 'en', all: true, url: 'https://bangladeshmonitor.com.bd/category/aviation/feed.rss' },
  { id: 'bdnews24-bn', ...bdnews, lang: 'bn', url: 'https://bangla.bdnews24.com/news_sitemap.xml' },
  { id: 'bdnews24-en', ...bdnews, lang: 'en', url: 'https://bdnews24.com/news_sitemap.xml' },
  ...FEEDS.filter(f => ['prothomalo', 'prothomalo-map', 'ajkerpatrika', 'ajkerpatrika-map', 'bdjournal', 'pa-en-map', 'tbs'].includes(f.id)),
  { id: 'aerotime', name: 'AeroTime', en: 'AeroTime', lang: 'en', all: true, url: 'https://www.aerotime.aero/feed' },
  { id: 'flightglobal', name: 'FlightGlobal', en: 'FlightGlobal', lang: 'en', all: true, url: 'https://www.flightglobal.com/rss' },
  { id: 'simpleflying', name: 'Simple Flying', en: 'Simple Flying', lang: 'en', all: true, url: 'https://simpleflying.com/feed/' },
];

const AVIATION = /বিমানবন্দর|বিমান বাংলাদেশ|বিমানের|বিমান চলাচল|বিমানযাত্রী|বিমান ভাড়া|বিমান দুর্ঘটনা|বিমান বিধ্বস্ত|উড়োজাহাজ|এয়ারলাইন|এয়ারওয়েজ|এয়ারবাস|এয়ার (?:ইন্ডিয়া|অ্যারাবিয়া|অ্যাস্ট্রা|এশিয়া|আটলান্টা|চায়না|কানাডা)|এয়ারএশিয়া|বোয়িং|ফ্লাইট|নভোএয়ার|ইউএস-বাংলা|বেবিচক|আইকাও|ফ্লাইদুবাই|স্পাইসজেট|ইন্ডিগো|এমিরেটস|থার্ড টার্মিনাল|হেলিকপ্টার|কেবিন ক্রু|পাইলট(?! প্রকল্প)|\b(?:aviation|airlines?|airports?|airways|flights?|biman|us-bangla|novoair|air astra|aircraft|airplane|boeing|airbus|caab|icao|iata|helicopter|cabin crew|jetliner|runway|hsia)\b/i;
const NOT_AVIATION = /বিমান ?হামলা|বিমান বাহিনী|যুদ্ধবিমান|বিমানঘাঁটি|বিমান প্রতিরক্ষা|ফ্লাইট অব|air ?strikes?|air ?base|missile|starship|rocket|spacex/i;
const HERE = /বাংলাদেশ|ঢাকা|চট্টগ্রাম|সিলেট|কক্সবাজার|সৈয়দপুর|রাজশাহী|যশোর|বরিশাল|শাহজালাল|শাহ আমানত|ওসমানী|বেবিচক|ইউএস-বাংলা|নভোএয়ার|এয়ার অ্যাস্ট্রা|থার্ড টার্মিনাল|রূপপুর|rooppur|bangladesh|dhaka|chattogram|chittagong|sylhet|cox.?s bazar|saidpur|shahjalal|\b(?:biman|us-bangla|novoair|air astra|caab|hsia)\b/i;
const HOME_PATH = /\/(bangladesh|samagrabangladesh|national|politics|country|capital|ctg)(\/|$)/;
const SKIP = /\/(sports?|cricket|football|entertainment|glitz|opinion|photos?|videos?|tube|lifestyle|fun|chakri|jobs?|corporate|media[-_]\w+)(\/|$)/;
// Guides, lists and anniversaries, which are not news.
const EVERGREEN = /\[(?:list|map)|^(?:how|why|what|can you|can|should|the best|best|inside|\d+ (?:things|reasons|of))\b|\bthings (?:pilots|you)\b|a look at|an interview|explained|salar(?:y|ies)|\?$|in \d{4}$|^\w+ \d{1,2}, (?:19|20)\d\d:/i;
// Politics or promotions that only happen to involve an airport or a flight.
const PASSING = /জামায়াত|আওয়ামী|আ\.? ?লীগ|বিএনপি|এনসিপি|মানবাধিকারকর্মী|চার্জশিট|অ্যাপে|জিতলেন|jamaat|awami|\bal leaders?\b|\bbnp\b|\bncp\b|charge ?sheet|barred from boarding|wins?\b.*(?:award|prize)|campaign/i;
const WEIGHTY = [
  [4, /দুর্ঘটনা|বিধ্বস্ত|জরুরি অবতরণ|নিহত|crash|emergency landing|killed|collision|mayday/i],
  [3, /বাতিল|স্থগিত|বন্ধ|ধর্মঘট|বিলম্ব|cancel|suspend|ground(?:ed|ing)|strike|divert|disrupt|ban(?:s|ned)?\b/i],
  [2, /টার্মিনাল|নতুন রুট|সরাসরি ফ্লাইট|ফ্লাইট চালু|ভাড়া|নিরাপত্তা|terminal|new routes?|launch|resume|direct flights?|fares?|surcharge|safety|order(?:s|ed)?\b|deliver/i],
];

/** 'bd', 'world', or null when the story is not aviation news. */
export function regionOf(it) {
  if (NOT_AVIATION.test(it.title) || SKIP.test(it.path) || (!it.feed.all && !AVIATION.test(it.title))) return null;
  return HERE.test(`${it.title} ${it.body}`) || HOME_PATH.test(it.path) ? 'bd' : 'world';
}

function score(g, now) {
  const t = g.items[0], text = `${t.title} ${t.body}`;
  const weight = Math.min(6, WEIGHTY.reduce((n, [p, re]) => n + (re.test(text) ? p : 0), 0));
  const outlets = new Set(g.items.map(i => i.feed.en)).size;
  return 4 * (outlets - 1) + weight - (EVERGREEN.test(t.title) ? 8 : 0) - (PASSING.test(t.title) ? 7 : 0) - (/\/(defence|military)\//.test(t.path) ? 3 : 0) - (now - t.time) / HOUR / 8;
}

export function aviation(items, now = Date.now()) {
  const out = {};
  for (const lang of ['bn', 'en']) {
    const by = { bd: [], world: [] }, urls = new Set();
    for (const it of [...items].sort((a, b) => !a.body - !b.body)) {
      if (it.feed.lang !== lang || it.time > now + HOUR || urls.has(it.url)) continue;
      const r = regionOf(it);
      if (!r || now - it.time > MAX_AGE[r] * HOUR) continue;
      urls.add(it.url); by[r].push(it);
    }
    out[lang] = {};
    for (const r in by) out[lang][r] = group(by[r]).map(g => ({ g, n: score(g, now) })).sort((a, b) => b.n - a.n).slice(0, COUNT).map(x => story(x.g));
  }
  // Bangla coverage of world aviation is thin, so English stories follow it; the page labels them.
  for (const r of ['bd', 'world']) if (out.bn[r].length < 6) out.bn[r] = [...out.bn[r], ...out.en[r]].slice(0, COUNT);
  return out;
}
