# দেশ নিউজ

A news page that runs on ordinary code, with no AI and no database.

- `public/index.html`: the page. It loads `/api/news`, then again every 15 minutes while open.
- `api/news.js`: reads the feeds and returns the stories. Vercel's CDN keeps the answer for 15 minutes (`s-maxage=900`).
- `lib/feeds.js`: the list of news sources. Add or remove one here.
- `lib/news.js`: sorts stories into sections, merges the same event from different papers, and ranks by number of papers, topic and age.
- `lib/aviation.js` and `api/aviation.js`: the two aviation pages, `/bangladesh-aviation` and `/world-aviation`. They use the same `index.html`.

Test with `npm test`. The `status` field of `/api/news` shows which sources answered.
Hosted on Vercel's free Hobby plan, which is for non-commercial use only (no ads).
