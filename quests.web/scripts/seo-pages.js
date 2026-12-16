// The app is one index.html, but a search engine and a shared link only see the head of the HTML they get. So each
// public page gets a copy of index.html with its own title, description and address, written next to it at build time.
// The home page's values live in index.html itself; the sitemap lists the same pages (seo-pages.test.js checks both).

const site = 'https://www.questpin.nl';

export const pages = [
  {
    path: '/',
    file: 'index.html',
    title: 'Questpin: side quests on the map for the people you love',
    description: 'Drop a quest on the map for someone you love, and see it done. Free, by Mikapp.',
  },
  {
    path: '/privacy',
    file: 'privacy.html',
    title: 'Privacy | Questpin',
    description: 'What Questpin keeps about you, where it goes and what it never does with it.',
  },
];

function replaceOnce(html, pattern, replacement) {
  if (!pattern.test(html)) throw new Error(`seo-pages: index.html has no match for ${pattern}.`);
  return html.replace(pattern, replacement);
}

export function pageHtml(index, page) {
  const url = `${site}${page.path}`;
  let html = index;
  html = replaceOnce(html, /<title>.*<\/title>/, `<title>${page.title}</title>`);
  html = replaceOnce(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${page.description}" />`);
  html = replaceOnce(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`);
  html = replaceOnce(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`);
  html = replaceOnce(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${page.title}" />`);
  html = replaceOnce(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${page.description}" />`);
  return html;
}
