import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,copyFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const cwd = fileURLToPath(new URL('..',import.meta.url));
for (const origin of ['https://hacklike43.net','']) {
  test(origin ? 'Public pages have distinct metadata and crawlable links' : 'Preview is excluded from indexing',()=>{
    const dir = mkdtempSync(join(tmpdir(),'hl43-seo-'));
    try {
      copyFileSync(join(cwd,'index.html'),join(dir,'index.html'));
      execFileSync(process.execPath,['scripts/prerender.mjs'],{cwd,env:{...process.env,
        PRERENDER_DIR:dir,PUBLIC_SITE_URL:origin,GOOGLE_SITE_VERIFICATION:'test-only',GA4_MEASUREMENT_ID:'G-TESTONLY'}});
      const read = name=>readFileSync(join(dir,name),'utf8');
      const home = read('index.html');
      const links = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
      assert.match(read('app.html'),/noindex, nofollow/);
      assert.doesNotMatch(read('app.html'),/analytics.js|canonical/);
      if (!origin) {
        assert.equal(links.length,0);
        assert.doesNotMatch(home,/canonical|analytics.js|google-site-verification/);
        assert.match(home,/noindex, nofollow/);
        return;
      }
      assert.match(home,/google-site-verification/);
      assert.match(read('robots.txt'),/blog-sitemap.xml/);
      assert.ok(links.length>=13);
      const titles = new Set();
      for (const url of links) {
        assert.equal(new URL(url).origin,origin);
        const path = new URL(url).pathname;
        const html = path==='/' ? home : read('guides-html'+path+'.html');
        assert.ok(home.includes('href="'+path+'"'),path);
        assert.ok(html.includes('rel="canonical" href="'+url+'"'));
        assert.equal(html.match(/<h1[ >]/g)?.length,1);
        assert.match(html,/property="og:image"/);
        assert.match(html,/twitter:card" content="summary_large_image"/);
        assert.doesNotMatch(html,/noindex/);
        const graph = JSON.parse(html.match(/application\/ld\+json">(.+?)<\/script>/)[1])['@graph'];
        assert.ok(graph.some(n=>n['@type']==='Organization'));
        if (path!=='/') assert.ok(graph.some(n=>n['@type']==='BreadcrumbList'));
        titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
      }
      assert.equal(titles.size,links.length);
    } finally {rmSync(dir,{recursive:true,force:true})}
  });
}
