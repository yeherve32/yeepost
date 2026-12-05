// YEE Post per-story link previews — Cloudflare Pages Function middleware.
//
// WHY THIS EXISTS: the site is one static page with one set of Open Graph
// tags (generic logo + generic title). Social crawlers (Facebook, X, WhatsApp,
// iMessage, Telegram, LinkedIn, Slack...) do NOT run JavaScript, so they
// cannot read ?story=<id> and swap tags client-side. A client-side fix
// cannot work. This middleware rewrites the OG/Twitter meta tags at the
// edge, per ?story=<id>, BEFORE the page is served to a crawler.
//
// BEHAVIOUR:
// - Normal visitors pass through UNCHANGED (fast static page, no rewrite).
// - Crawler requests WITHOUT ?story=<id> keep the generic homepage tags.
// - Crawler requests WITH ?story=<id> get that article's title, dek
//   (description) and image in og:title / og:description / og:image,
//   twitter:title / twitter:description / twitter:image / twitter:card,
//   og:url (canonical ?story= URL) and the <title>.
// - Article data comes from the live assets/stories.json (fetched at
//   request time, cached in-memory for 60s), so new stories work
//   automatically with no function update. Local images become absolute
//   https://yeepost.com/assets/<file>.jpg; remote Wikimedia/Pexels URLs
//   are used as-is. Unknown story id -> page served unchanged.
//
// DO NOT DELETE: this folder must PERSIST in ~/workspace/ye-post-github-push/
// across hourly news runs. The runs only overwrite index.html, stories.json
// and MP3s; they must never wipe functions/, or link previews break.

const CRAWLER_RE =
  /(facebookexternalhit|facebot|twitterbot|xbot|whatsapp|slackbot|telegrambot|linkedinbot|applebot|googlebot|pinterest|discordbot|skypeuripreview|vkshare|redditbot|bingbot|duckduckbot|yandexbot|baiduspider|embedly|quora|tumblr|instagram)/i;

const CACHE_TTL_MS = 60_000;
let cache = { at: 0, data: null };

async function loadStories(request) {
  const now = Date.now();
  if (cache.data && now - cache.at < CACHE_TTL_MS) return cache.data;
  const url = new URL('/assets/stories.json', request.url);
  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': 'YEEPost-OG-Middleware/1.0' },
  });
  if (!res.ok) throw new Error('stories.json fetch failed: ' + res.status);
  const data = await res.json();
  cache = { at: now, data };
  return data;
}

function absImage(img) {
  if (!img) return 'https://yeepost.com/assets/logo.png';
  if (/^https?:\/\//i.test(img)) return img;
  return 'https://yeepost.com/' + img.replace(/^\//, '');
}

export async function onRequest(context) {
  const { request } = context;
  const url = new URL(request.url);

  // Only the front page, only GET.
  if (request.method !== 'GET') return context.next();
  if (url.pathname !== '/' && url.pathname !== '/index.html') {
    return context.next();
  }

  // Only social crawlers — normal visitors are never rewritten.
  const ua = request.headers.get('User-Agent') || '';
  if (!CRAWLER_RE.test(ua)) return context.next();

  const storyId = url.searchParams.get('story');
  if (!storyId) return context.next();

  let stories;
  try {
    stories = await loadStories(request);
  } catch (e) {
    return context.next();
  }
  const article = stories && stories.articles && stories.articles[storyId];
  if (!article) return context.next();

  const title = article.title || 'YEE Post';
  const desc = article.dek || article.title || '';
  const image = absImage(article.img);
  const canonical = 'https://yeepost.com/?story=' + encodeURIComponent(storyId);

  const response = await context.next();
  const ct = response.headers.get('Content-Type') || '';
  if (!ct.includes('text/html')) return response;

  const rewriter = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(title, { html: false });
      },
    })
    .on('meta[property="og:type"]', {
      element(el) {
        el.setAttribute('content', 'article');
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute('content', desc);
      },
    })
    .on('meta[property="og:image"]', {
      element(el) {
        el.setAttribute('content', image);
      },
    })
    .on('meta[property="og:image:alt"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute('content', canonical);
      },
    })
    .on('meta[name="twitter:card"]', {
      element(el) {
        el.setAttribute('content', 'summary_large_image');
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute('content', desc);
      },
    })
    .on('meta[name="twitter:image"]', {
      element(el) {
        el.setAttribute('content', image);
      },
    })
    .on('meta[name="twitter:image:alt"]', {
      element(el) {
        el.setAttribute('content', title);
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute('href', canonical);
      },
    });

  return rewriter.transform(response);
}
