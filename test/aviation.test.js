import test from 'node:test';
import assert from 'node:assert/strict';
import { regionOf, aviation, AVIATION_FEEDS } from '../lib/aviation.js';

const f = id => AVIATION_FEEDS.find(x => x.id === id), now = Date.parse('2026-12-23T15:00:00Z');
const it = (id, title, path, hoursAgo = 1) => ({ title, body: '', path, url: `https://x.test${path}${hoursAgo}`, time: now - hoursAgo * 3600e3, feed: f(id) });

test('aviation stories go to the right page', () => {
  assert.equal(regionOf(it('monitor-bn', 'আইকাওর নিরাপত্তা নিরীক্ষা, সক্ষমতা বাড়াচ্ছে বাংলাদেশ', '/bn/a')), 'bd');
  assert.equal(regionOf(it('bdnews24-en', 'Biman to resume Narita flights', '/aviation/a')), 'bd');
  assert.equal(regionOf(it('monitor-bn', 'কাজাখস্তান ও রাশিয়ায় ফ্লাইদুবাইয়ের সরাসরি ফ্লাইট চালু', '/bn/b')), 'world');
  assert.equal(regionOf(it('aerotime', 'Carrier receives second tranche of funding', '/articles/a')), 'world');
});
test('air strikes, railways and sport are left out', () => {
  assert.equal(regionOf(it('prothomalo', 'আফগানিস্তানে বিমান হামলা করেছে পাকিস্তান, নিহত ১২', '/world/a')), null);
  assert.equal(regionOf(it('monitor-bn', 'যাত্রী বাড়ছে, তবু লোকসানের বৃত্তে রেল', '/bn/c')), null);
  assert.equal(regionOf(it('bdnews24-en', 'Team flight delayed before final', '/cricket/a')), null);
});
test('accidents lead, guides trail, and thin Bangla lists get English stories', () => {
  const out = aviation([
    it('simpleflying', 'How to pick the best seat on a flight', '/a', 1), it('aerotime', 'Airline opens a lounge', '/b', 2), it('aerotime', 'Three killed in helicopter crash', '/c', 5),
    it('monitor-bn', 'দিল্লি-লন্ডন রুটে নতুন এয়ারবাস চালু করছে এয়ার ইন্ডিয়া', '/d', 3),
  ], now);
  assert.deepEqual(out.en.world.map(s => s.title), ['Three killed in helicopter crash', 'Airline opens a lounge', 'How to pick the best seat on a flight']);
  assert.deepEqual(out.bn.world.map(s => s.lang), ['bn', 'en', 'en', 'en']);
});
