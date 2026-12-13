import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createServer,loadEnv} from 'vite';
import {renderToString} from 'react-dom/server';
import {createElement} from 'react';

const root = process.cwd();
const dist = resolve(root, process.env.PRERENDER_DIR || 'dist');
const env = {...loadEnv('production',resolve(root,'../..'),''), ...loadEnv('production',root,''), ...process.env};
const configured = env.PUBLIC_SITE_URL?.trim();
const origin = configured ? new URL(configured).origin : '';
if (configured && (!/^https?:\/\//.test(configured) || ![origin,origin+'/'].includes(configured))) {
  throw new Error('PUBLIC_SITE_URL must be a public origin without a path');
}
const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const json = value => JSON.stringify(value).replaceAll('<','\\u003c');
const verification = env.GOOGLE_SITE_VERIFICATION || '';
const ga = env.GA4_MEASUREMENT_ID || '';
if (verification && !/^[a-zA-Z0-9_-]+$/.test(verification)) throw Error('Invalid Google verification token');
if (ga && !/^G-[A-Z0-9]+$/.test(ga)) throw Error('Invalid GA4 measurement ID');

const server = await createServer({root,server:{middlewareMode:true,hmr:false},appType:'custom'});
try {
  const {LandingPage,landingTitle,landingDescription} = await server.ssrLoadModule('/src/LandingPage.tsx');
  const {pages,PublicPage} = await server.ssrLoadModule('/src/PublicPages.tsx');
  const template = await readFile(resolve(dist,'index.html'),'utf8');
  const paths = ['/', ...pages.map(p=>p.path)];
  if (new Set(paths).size !== paths.length) throw Error('Duplicate public path');
  const organization = {'@type':'Organization','@id':origin+'/#org',name:'Hacklike43',url:origin+'/',logo:origin+'/optimized/logo.webp'};
  const publisher = {'@id':organization['@id']};
  const website = {'@type':'WebSite','@id':origin+'/#site',name:'Hacklike43',url:origin+'/',inLanguage:'vi-VN',publisher};
  const image = origin+'/optimized/share.jpg';
  await mkdir(resolve(dist,'guides-html'),{recursive:true});
  for (const page of [null,...pages]) {
    const path = page?.path ?? '/';
    const url = origin+path;
    const title = page ? page.title+' | Hacklike43' : landingTitle;
    const description = page?.description ?? landingDescription;
    const graph = [organization,website];
    if (page) {
      graph.push({'@type':'BreadcrumbList',itemListElement:[
        {'@type':'ListItem',position:1,name:'Trang chủ',item:origin+'/'},
        {'@type':'ListItem',position:2,name:page.title,item:url},
      ]});
      if (page.service) graph.push({'@type':'Service',name:page.title,description,url,provider:publisher});
    }
    const metadata = [
      '<meta name="robots" content="'+(origin?'index, follow':'noindex, nofollow')+'">',
      '<meta name="theme-color" content="#fcfaf7">',
      ...Object.entries({type:'website',locale:'vi_VN',site_name:'Hacklike43',title,description,
        ...(origin?{url,image,'image:width':'1200','image:height':'630','image:alt':'Hacklike43 – Dịch vụ tương tác mạng xã hội'}:{})
      }).map(([key,value])=>`<meta property="og:${key}" content="${escape(value)}">`),
      ...Object.entries({card:'summary_large_image',title,description,...(origin?{image}:{})})
        .map(([key,value])=>`<meta name="twitter:${key}" content="${escape(value)}">`),
      origin && `<link rel="canonical" href="${escape(url)}">`,
      origin && `<script type="application/ld+json">${json({'@context':'https://schema.org','@graph':graph})}</script>`,
      origin && !page && verification && `<meta name="google-site-verification" content="${verification}">`,
      origin && ga && `<script defer src="/analytics.js" data-id="${ga}"></script>`,
    ].filter(Boolean).join('\n');
    const body = renderToString(page ? createElement(PublicPage,{page}) : createElement(LandingPage));
    const html = template.replace(/<title>.*?<\/title>/,'<title>'+escape(title)+'</title>')
      .replace(/<meta name="description"[^>]*>/,`<meta name="description" content="${escape(description)}">`)
      .replace('</head>',metadata+'</head>').replace('<div id="root"></div>',()=>'<div id="root">'+body+'</div>');
    await writeFile(resolve(dist,page ? 'guides-html'+path+'.html' : 'index.html'),html);
  }
  await writeFile(resolve(dist,'app.html'),template.replace('</head>','<meta name="robots" content="noindex, nofollow"></head>'));
  await writeFile(resolve(dist,'robots.txt'),origin
    ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\nSitemap: ${origin}/blog-sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n');
  const urls = origin ? paths.map(path=>`<url><loc>${escape(origin+path)}</loc></url>`).join('\n') : '';
  await writeFile(resolve(dist,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  console.log('Public routes:',paths.length,'Indexing:',Boolean(origin));
} finally {await server.close();}
