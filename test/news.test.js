import test from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, parseDate, sectionOf, edition } from '../lib/news.js';
import { FEEDS } from '../lib/feeds.js';

const f = id => FEEDS.find(x => x.id === id), now = Date.parse('2026-12-23T10:30:00Z');
const item = (title, link, date, desc = '') => `<item><title><![CDATA[${title}]]></title><link>${link}</link><description><![CDATA[${desc}]]></description><pubDate>${date}</pubDate></item>`;
const at = 'Wed, 23 Dec 2026 15:00:00 +0600';

test('RSS: tags, images and entities are cleaned out of the excerpt', () => {
  const [s] = parseFeed(item('Gas &amp; power prices rise', 'http://www.dhakatribune.com/bangladesh/1/a', at, '<img src="x.jpg"/>Prices &lt;b&gt;rose&lt;/b&gt; today. Details'), f('pa-en'));
  assert.equal(s.title, 'Gas & power prices rise');
  assert.equal(s.body, 'Prices rose today.');
  assert.match(s.url, /^https:/);
});
test('a news sitemap is read like a feed', () => {
  const [s] = parseFeed('<urlset><url><loc>https://www.tbsnews.net/economy/x-1</loc><news:news><news:publication_date>2026-12-23T15:00:00+06:00</news:publication_date><news:title>Reserves climb again</news:title></news:news></url></urlset>', f('tbs'));
  assert.equal(s.title, 'Reserves climb again');
  assert.equal(sectionOf(s), 'economy');
});
test('script links are rejected', () => assert.equal(parseFeed(item('Some headline here', 'javascript:alert(1)', at), f('tbs')).length, 0));
test('dates without a zone are Dhaka time', () => {
  assert.equal(parseDate('Wed, 23 Dec 2026 16:02:57'), Date.parse('2026-12-23T10:02:57Z'));
  assert.equal(parseDate('Wed, 23 Dec 2026 10:02:57 GMT'), Date.parse('2026-12-23T10:02:57Z'));
  assert.equal(parseDate('Tue, 22 Dec 2026 18:59:22 +06:00'), Date.parse('2026-12-22T12:59:22Z'));
});
test('stories go to the right section, and sport is left out', () => {
  const s = (id, title, path) => sectionOf({ title, body: '', path, feed: f(id) });
  assert.equal(s('ajkerpatrika', 'জাতীয় দলে আকবর', '/sports/news/1'), null);
  assert.equal(s('ajkerpatrika', 'তথ্যমন্ত্রীর বক্তব্য', '/national/x'), 'main');
  assert.equal(s('prothomalo', 'বিশ্ববাজারে তেলের দাম কমলো', '/foreign/1/x'), 'world');
  assert.equal(s('prothomalo', 'নেপালে গ্রেফতার ১৭', '/foreign/1/x'), null);
  assert.equal(s('prothomalo', 'চ্যাটজিপিটির নতুন সুবিধা', '/tech-and-gadget/1/x'), 'techWorld');
  assert.equal(s('prothomalo', 'বিটিআরসির নতুন নির্দেশ', '/tech-and-gadget/1/x'), 'techBd');
  assert.equal(s('pa-en', 'Meta platforms face global outage', '/science-technology-environment/technology/1/x'), 'techWorld');
});
test('one event in several papers is one story, placed first', () => {
  const items = [
    ...parseFeed(item('সাধারণ একটা স্থানীয় সংবাদ শিরোনাম', 'https://www.banglatribune.com/country/1/x', 'Wed, 23 Dec 2026 16:20:00 +0600'), f('bdjournal')),
    ...parseFeed(item('১২ ব্যাংকে সাইবার হামলা, গ্রাহকের টাকা নিরাপদ', 'https://www.banglatribune.com/national/2/x', at), f('prothomalo')),
    ...parseFeed(item('সাইবার হামলা ১২ ব্যাংকে, টাকা নিরাপদ', 'https://www.ajkerpatrika.com/national/y', at, 'সারাংশ'), f('ajkerpatrika')),
  ];
  const { bn } = edition(items, now);
  assert.equal(bn.main.length, 2);
  assert.equal(bn.main[0].sources.length, 2);
  assert.equal(bn.main[0].body, 'সারাংশ');
});
test('old stories are dropped', () => assert.equal(edition(parseFeed(item('An old national headline', 'https://www.dhakatribune.com/bangladesh/1/a', 'Mon, 01 Jun 2026 10:43:08 +0000'), f('pa-en')), now).en.main.length, 0));
test('WordPress footers are removed from the excerpt', () => {
  const [s] = parseFeed(item('Helicopter crashes in mountains', 'https://www.aerotime.aero/articles/a', at, '<p>All three on board died.…</p><p>The post Helicopter crashes in mountains appeared first on AeroTime.</p>'), f('pa-en'));
  assert.equal(s.body, 'All three on board died…');
});
