import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('const BM='), html.indexOf('const story='));
const at = (iso, lang = 'en') => new Function('lang', `${src};return bangla`)(lang)(Date.parse(iso));

test('Bangla dates match the official calendar', () => {
  for (const [day, want] of [['2026-04-14', '1 Boishakh 1433'], ['2026-04-13', '30 Choitro 1432'], ['2026-02-21', '8 Falgun 1432'], ['2024-02-21', '8 Falgun 1430'],
    ['2026-03-26', '12 Choitro 1432'], ['2024-03-26', '12 Choitro 1430'], ['2026-12-16', '1 Poush 1433'], ['2026-12-23', '8 Poush 1433'], ['2028-04-13', '30 Choitro 1434']])
    assert.equal(at(`${day}T12:00:00+06:00`), want, day);
  assert.equal(at('2026-12-23T12:00:00+06:00', 'bn'), '৮ পৌষ ১৪৩৩ বঙ্গাব্দ');
});
test('the day changes at midnight in Dhaka', () => {
  assert.equal(at('2026-04-13T17:59:00Z'), '30 Choitro 1432');
  assert.equal(at('2026-04-13T18:01:00Z'), '1 Boishakh 1433');
});
