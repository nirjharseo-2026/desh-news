import { collect } from '../lib/news.js';
import { AVIATION_FEEDS, aviation } from '../lib/aviation.js';

// Cached like api/news.js: at most 15 minutes old when someone opens the page.
export default async function handler(req, res) {
  const { items, status } = await collect(AVIATION_FEEDS);
  const news = aviation(items);
  if (!news.en.bd.length && !news.en.world.length) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'no news sources answered', status });
  }
  res.setHeader('Cache-Control', 'max-age=0, s-maxage=900, stale-if-error=86400');
  res.status(200).json({ updated: Date.now(), news, status });
}
