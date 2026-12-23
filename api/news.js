import { collect, edition } from '../lib/news.js';

// The CDN keeps each result for 15 minutes; the first visit after that waits for a fresh one.
export default async function handler(req, res) {
  const { items, status } = await collect();
  const news = edition(items);
  if (!news.bn.main.length && !news.en.main.length) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'no news sources answered', status });
  }
  res.setHeader('Cache-Control', 'max-age=0, s-maxage=900, stale-if-error=86400');
  res.status(200).json({ updated: Date.now(), news, status });
}
