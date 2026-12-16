// @vitest-environment node
import { readFileSync } from 'node:fs';
import { pageHtml, pages } from './seo-pages.js';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

describe('pageHtml', () => {
  it('gives every page its own title, description and canonical address', () => {
    const titles = new Set();
    for (const page of pages) {
      const html = pageHtml(index, page);
      const title = /<title>(.*)<\/title>/.exec(html)?.[1];
      titles.add(title);
      expect(title).toBe(page.title);
      expect(page.title.length).toBeLessThanOrEqual(60);
      expect(page.description.length).toBeLessThanOrEqual(155);
      expect(html).toContain(`<meta name="description" content="${page.description}" />`);
      expect(html).toContain(`<link rel="canonical" href="https://www.questpin.nl${page.path}" />`);
      expect(html).toContain(`<meta property="og:url" content="https://www.questpin.nl${page.path}" />`);
      expect(html).toContain(`<meta property="og:title" content="${page.title}" />`);
    }
    expect(titles.size).toBe(pages.length);
  });

  it('keeps the canonical address of the home page in index.html itself', () => {
    expect(pageHtml(index, pages[0])).toBe(index);
  });

  it('refuses a template it cannot fill, so a changed index.html never ships pages without their own head', () => {
    expect(() => pageHtml('<html><head></head></html>', pages[1])).toThrow();
  });
});

describe('sitemap', () => {
  it('lists exactly the pages that have their own head', () => {
    const sitemap = readFileSync(new URL('../public/sitemap.xml', import.meta.url), 'utf8');
    const listed = [...sitemap.matchAll(/<loc>(.*)<\/loc>/g)].map((match) => match[1]);
    expect(listed).toEqual(pages.map((page) => `https://www.questpin.nl${page.path}`));
  });
});
