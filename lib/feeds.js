// Every source the site reads. News sitemaps list about two days of headlines but no summaries; feeds
// have summaries but fewer stories, so some papers use both.
// Not used: Bangla Tribune, Dhaka Tribune and Risingbd (their firewalls refuse automated readers), Jago News (robots.txt).
// `section` is used when the article's own path does not decide it.
export const FEEDS = [
  { id: 'prothomalo', name: 'প্রথম আলো', en: 'Prothom Alo', lang: 'bn', section: null, url: 'https://www.prothomalo.com/feed/' },
  { id: 'prothomalo-map', name: 'প্রথম আলো', en: 'Prothom Alo', lang: 'bn', section: null, url: 'https://www.prothomalo.com/news_sitemap.xml' },
  { id: 'ajkerpatrika-map', name: 'আজকের পত্রিকা', en: 'Ajker Patrika', lang: 'bn', section: null, url: 'https://www.ajkerpatrika.com/news-sitemap.xml' },
  { id: 'ajkerpatrika', name: 'আজকের পত্রিকা', en: 'Ajker Patrika', lang: 'bn', section: null, url: 'https://www.ajkerpatrika.com/feed/' },
  { id: 'bdjournal', name: 'বাংলাদেশ জার্নাল', en: 'Bangladesh Journal', lang: 'bn', section: null, url: 'https://www.bd-journal.com/feed/latest-rss.xml' },
  { id: 'pa-en', name: 'Prothom Alo English', en: 'Prothom Alo English', lang: 'en', section: null, url: 'https://en.prothomalo.com/feed/' },
  { id: 'pa-en-map', name: 'Prothom Alo English', en: 'Prothom Alo English', lang: 'en', section: null, url: 'https://en.prothomalo.com/news_sitemap.xml' },
  { id: 'tbs', name: 'TBS', en: 'TBS', lang: 'en', section: null, url: 'https://www.tbsnews.net/googlenews.xml' },
  { id: 'bbc-business', name: 'BBC', en: 'BBC', lang: 'en', section: 'world', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { id: 'techcrunch', name: 'TechCrunch', en: 'TechCrunch', lang: 'en', section: 'techWorld', url: 'https://techcrunch.com/feed/' },
];
