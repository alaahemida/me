// Makes a real page for every work, service, course and article, in Arabic and English, plus sitemap.xml, robots.txt and 404.html.
// It opens the site itself in a browser and writes down what a visitor sees, so the pages always match the site.
//   node tools/seo.mjs [--root .] [--data site.json] [--preview]
import fs from 'fs';import path from 'path';import http from 'http';import crypto from 'crypto';import {createRequire} from 'module';import {cspAll} from './csp.mjs';
const arg=k=>{const i=process.argv.indexOf('--'+k);return i<0?null:process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true};
const HERE=path.dirname(new URL(import.meta.url).pathname),ROOT=path.resolve(arg('root')||path.join(HERE,'..')),BASE=(arg('base')||JSON.parse(fs.readFileSync(HERE+'/site.json')).base).replace(/\/*$/,'/'),PREVIEW=!!arg('preview');
const {chromium}=createRequire(process.env.PW||import.meta.url)('playwright');
const F=p=>path.join(ROOT,p),rd=p=>fs.readFileSync(F(p),'utf8'),today=new Date().toISOString().slice(0,10);
const MF='tools/pages.json',old=fs.existsSync(F(MF))?JSON.parse(rd(MF)):{slugs:{},pages:{}},slugs=old.slugs||{},vids=JSON.parse(fs.readFileSync(HERE+'/seo-video.json'));
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const slug=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/&/g,' and ').replace(/['’]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'');
// an address never changes once it is given, even if the title is edited later
const give=(k,id,name)=>{const m=slugs[k]=slugs[k]||{};if(m[id])return m[id];let b=slug(name);if(b.length<3)b=k==='w'?'project-'+id:id;let s=b,n=2;const used=new Set(Object.values(m));while(used.has(s))s=b+'-'+n++;return m[id]=s};

const MIME={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2'};
const tpl=rd('index.html');
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=F('.'+p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':MIME[p.split('.').pop()]||'application/octet-stream'});r.end(fs.readFileSync(f))});
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));const O=`http://127.0.0.1:${srv.address().port}/`;
const br=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME}:{}),data=arg('data')?JSON.parse(fs.readFileSync(arg('data'))):null;
let PGX={w:{},post:{},c:{},svc:[]},live=null;
async function ctx(lang){const c=await br.newContext({bypassCSP:true,viewport:{width:1280,height:900},reducedMotion:'reduce',locale:lang});
  await c.route('**/*',async r=>{const q=r.request(),u=q.url();if(u.startsWith(O))return r.continue();
    if(/script\.google(usercontent)?\.com|api\.test/.test(u)){let a='';try{a=JSON.parse(q.postData()||'{}').action}catch(e){}
      if(data)return r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(a==='site'?{site:data}:a==='post'&&data._posts?{kind:'blocks',content:JSON.stringify(data._posts[JSON.parse(q.postData()).id]||[])}:{error:'offline'})});
      return a==='site'||a==='post'||!a?r.continue():r.abort()}
    return r.abort()});
  await c.addInitScript(([l])=>{try{localStorage.setItem('qt-lang',JSON.stringify(l))}catch(e){}},[lang]);return c}
const CT={ar:await ctx('ar'),en:await ctx('en')};
async function open(q,lang){const p=await CT[lang].newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));let ok=false;if(!data)p.on('response',async r=>{try{const j=await r.json();if(j&&j.site)ok=true}catch(e){}});
  await p.addInitScript(x=>{window.__pgx=x},PGX);await p.goto(O+'?'+(q||'site')+'&nobuild',{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__seo&&document.querySelector('#app h1'),null,{timeout:30000});await p.evaluate(()=>window.__seo.ready());
  if(q.startsWith('post='))await p.waitForFunction(()=>!window.__seo.now().wait,null,{timeout:30000});await p.waitForTimeout(250);
  if(errs.length)throw new Error((q||'home')+': '+errs[0]);if(!data&&!ok&&live===null)throw new Error('The site data did not load; nothing was changed.');return p}

// what a visitor reads on the page, as plain readable HTML
const grab=([O,cover,EN])=>{const BL=/^(H[1-6]|P|LI|BLOCKQUOTE|SUMMARY|FIGCAPTION|PRE)$/,SK=/^(SCRIPT|STYLE|SVG|BUTTON|IFRAME|VIDEO|AUDIO|CANVAS|FORM|INPUT|TEXTAREA|SELECT|DIALOG|TEMPLATE|NOSCRIPT)$/i,E=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const txt=n=>n.textContent.replace(/\s+/g,' ').trim(),bad=n=>SK.test(n.nodeName)||n.hidden||n.getAttribute('aria-hidden')==='true'||n.matches('.seg,.ck,.wk-pn small,.wk-back,.tp-nav,.pn-r,.rm-n,.hl-tag,.hx-tag');
  const inl=n=>{let o='';for(const c of n.childNodes){if(c.nodeType===3)o+=E(c.data.replace(/\s+/g,' '));else if(c.nodeType===1&&!bad(c)){if(c.nodeName==='BR')o+=' ';else{const i=inl(c);o+=c.nodeName==='A'?lk(c,i):(/^(DIV|SMALL|B|SPAN|EM|SECTION)$/.test(c.nodeName)?' '+i+' ':i)}}}return o};
  const lk=(a,i)=>{i=i.replace(/\s+/g,' ').trim()||E(a.getAttribute('aria-label')||'');if(!i)return '';let h=a.href;if(h.startsWith(O))h=h.slice(O.length).replace(/^\?[^#]*nobuild(?=#|$)/,EN?'en/':'')||'./',h=h[0]==='#'?'./'+h:h;else if(!/^https?:/.test(h))return i;return `<a href="${E(h)}">${i}</a>`};
  const hasB=n=>[...n.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,blockquote,summary,pre,table')].length>0;
  const go=n=>{if(bad(n))return '';const N=n.nodeName;if(N==='IMG')return '';
    if(N==='NAV'||n.matches('.pn,.pf')){const l=[...n.querySelectorAll('a[href]')].map(a=>lk(a,inl(a))).filter(Boolean);return l.length?`<nav>${l.join(' ')}</nav>`:''}
    if(BL.test(N)){const i=inl(n).replace(/\s+/g,' ').trim();if(!i)return '';const T=N==='SUMMARY'?'h3':N==='FIGCAPTION'?'p':N.toLowerCase();return `<${T}>${i}</${T}>`}
    if(N==='TABLE')return '<table>'+[...n.rows].map(r=>'<tr>'+[...r.cells].map(c=>{const t=c.nodeName.toLowerCase();return `<${t}>${inl(c).trim()}</${t}>`}).join('')+'</tr>').join('')+'</table>';
    if(N==='A'&&!hasB(n)){const l=lk(n,inl(n));return l?`<p>${l}</p>`:''}
    if(N==='UL'||N==='OL'){const i=[...n.children].map(go).join('');return i?`<${N.toLowerCase()}>${i}</${N.toLowerCase()}>`:''}
    if(!hasB(n)&&!n.querySelector('a[href]')){const i=inl(n).replace(/\s+/g,' ').trim();return i?`<p>${i}</p>`:''}
    return [...n.childNodes].map(c=>c.nodeType===3?(c.data.trim()?`<p>${E(c.data.trim())}</p>`:''):c.nodeType===1?go(c):'').join('')};
  const app=document.querySelector('#app');let h=[...app.children].map(go).join('\n');
  if(cover){const im=[...app.querySelectorAll('.wk-cover img,.wk-frame,.pa-cover img,.svc-med img')].find(x=>x.nodeName==='IMG'&&/^https/.test(x.src));if(im)h=h.replace('</h1>',`</h1><img src="${E(im.src)}" alt="${E(im.alt)}" loading="lazy">`)}
  return h.replace(/\u0640/g,'').replace(/ +([,.،؟!])/g,'$1')};

// ---- the bar: pages that stand on their own (CV, Fontmark, 404) get the site's own bar, copied with its links, words and shapes as they are now
const BARS=async l=>{const q=await open('privacy',l);const look=()=>q.evaluate(()=>{const $=s=>document.querySelector(s),vis=e=>!!e&&getComputedStyle(e).display!=='none',st=document.createElement('style');st.textContent='*{transition:none!important}';document.head.append(st);
    const on=$('.pn-links a');if(on)on.classList.add('on');
    const M=[['.nb','.pn','background border border-radius box-shadow padding'],['.nb-b','.pn .alogo','font-size letter-spacing'],['.nb-l','.pn-links','background padding border-radius gap'],['.nb-l a','.pn-links a:not(.on)','font-size font-weight color padding border-radius'],['.nb-l a.on','.pn-links a.on','background'],['.nb-s','.pn-r .seg','background border border-radius padding'],['.nb-s>*','.pn-r .seg button:not(.on)','font-size font-weight color padding border-radius'],['.nb-s>.on','.pn-r .seg button.on','color'],['.nb-s>.on','.pn-r .seg-ind','background box-shadow border-radius'],['.nb-m','.pn-menu','color'],['.nb-c','.pn-r>.pbtn','background color box-shadow border-radius padding font-size']];
    const get=()=>M.map(([k,s,p])=>{const e=$(s);if(!e)return '';const c=getComputedStyle(e);return k+'{'+p.split(' ').map(x=>x+':'+c.getPropertyValue(x)).join(';')+'}'}),R=document.documentElement,was=R.dataset.theme,one=t=>{R.dataset.theme=t;return get()},vars=t=>{R.dataset.theme=t;const c=getComputedStyle(R);return ['ink','surface','line'].map(k=>'--n-'+k+':'+c.getPropertyValue('--'+k).trim()).join(';')};
    const d=one('dark'),L=one('light'),vd=vars('dark'),vl=vars('light');R.dataset.theme=was;const bk=$('.pn-r>.pbtn');
    return {d:['.nb{'+vd+'}',...d],L:['.nb{'+vl+'}',...L],wd:getComputedStyle(R).getPropertyValue('--wd').trim()||'1240px',svg:$('.pn .alogo svg').outerHTML,seg:vis($('.pn-r>.seg')),bk:vis(bk)?[bk.querySelector('svg').outerHTML,bk.textContent.trim()]:null,links:[...document.querySelectorAll('.pn-links a')].map(a=>[a.textContent.trim(),a.getAttribute('href')||'',a.target==='_blank'?1:0])}});const r=await look();await q.setViewportSize({width:390,height:844});await q.waitForTimeout(200);const m=await look();await q.close();
  const css=(x,o)=>x.d.filter((v,i)=>v!==(o?o.d[i]:'')).join('')+x.L.filter((v,i)=>v!==(o?o.L[i]:x.d[i])).map(v=>v&&'[data-theme=light] '+v).join('');r.css=css(r)+`@media(max-width:700px){${css(m,r)}}`;return r};
const barURL=(h,l)=>{const pre=l==='en'?'en/':'',m=h.match(/(?:^|[?\/])(services|courses|blog|tools|brief|companies|book|privacy)(?=\/|&|=|$)/),k=h.match(/#([\w-]+)$/);return /cv\.html/.test(h)?'cv.html?l='+l:m?pre+m[1]+'/':k?pre+'#'+k[1]:!/^(https?|mailto|tel):/.test(h)||h.startsWith(O)?pre:h};
const BAR={ar:await BARS('ar'),en:await BARS('en')},RP=new URL(BASE).pathname;
const barCSS=l=>{const b=BAR[l];return `.nb{position:fixed;top:calc(12px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:40;width:min(calc(${b.wd} - 40px),calc(100% - 24px));display:flex;align-items:center;justify-content:space-between;gap:12px;font:400 15px/1.6 "Inter Tight","Tajarib",system-ui,sans-serif;-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);color:var(--n-ink);box-sizing:border-box}.nb *{box-sizing:border-box}.nb a{text-decoration:none}:where(.nb button){font:inherit;border:0;background:none;cursor:pointer}.nb-b{display:inline-flex;align-items:baseline;gap:.05em;direction:ltr;color:inherit;font-weight:600;line-height:1.2;white-space:nowrap;padding:8px 6px}.nb-b svg{height:.73em;width:auto;fill:currentColor;display:block}.nb-l{display:flex}.nb-l a{white-space:nowrap;transition:background .25s,color .25s}.nb-r{display:flex;align-items:center;gap:6px}.nb-s{display:flex}.nb-s>*{display:block;text-align:center;min-width:24px;line-height:1.6}.nb-c{display:flex;align-items:center;gap:9px;font-weight:500;line-height:1.2;white-space:nowrap}.nb-c svg{width:16px;height:16px;flex:none}.nb-m{display:none;width:40px;height:40px;place-items:center;border-radius:11px;padding:0}.nb-m svg{width:20px;height:20px}${b.css}.nb-l a:hover,.nb-l a.on{color:var(--n-ink)}.nb :focus-visible{outline:2px solid #AEDF22;outline-offset:2px}@media(max-width:960px){.nb-l{display:none}.nb-m{display:grid}.nb.open .nb-l{display:flex;position:absolute;top:calc(100% + 8px);inset-inline:0;flex-direction:column;padding:8px;border-radius:22px;background:var(--n-surface);border:1px solid var(--n-line);box-shadow:0 20px 50px -20px rgba(0,0,0,.6)}.nb.open .nb-l a{padding:12px 16px}}@media(max-width:720px){.nb-c span{display:none}}@media print{.nb{display:none!important}}`};
// g: the two addresses of the page, or nothing when the page changes its language by itself
const barHTML=(l,here,g)=>{const b=BAR[l],T=l==='ar'?['القائمة','اللغة']:['Menu','Language'],u=x=>RP+barURL(x,l),s=['en','ar'].map(x=>{const n=x==='en'?'EN':'ع',c=x===l?' class="on"':'';return g?`<a href="${g[x]}" hreflang="${x}" lang="${x}"${c}${x===l?' aria-current="true"':''}>${n}</a>`:`<button type="button" data-l="${x}" aria-pressed="${x===l}"${c}>${n}</button>`}).join('');
  return `<header class="nb"><a class="nb-b" href="${RP}${l==='en'?'en/':''}" aria-label="Alaa Hemida">${b.svg}<span aria-hidden="true">laa Hemida</span></a><nav class="nb-l" aria-label="${T[0]}">${b.links.map(([t,h,n])=>{const a=/^(https?|mailto|tel):/.test(h)&&!h.startsWith(O)?h:u(h),o=here&&a.replace(/\?.*/,'')===RP+(here==='cv.html'?here:(l==='en'?'en/':'')+here);return `<a href="${esc(a)}"${n?' target="_blank" rel="noopener"':''}${o?' class="on" aria-current="'+(here==='cv.html'?'page':'true')+'"':''}>${esc(t)}</a>`}).join('')}</nav><div class="nb-r">${b.seg||!g?`<div class="nb-s" role="group" aria-label="${T[1]}">${s}</div>`:''}<button type="button" class="nb-m" aria-label="${T[0]}" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg></button>${b.bk?`<a class="nb-c" href="${RP}${l==='en'?'en/':''}book/" aria-label="${esc(b.bk[1])}">${b.bk[0]}<span>${esc(b.bk[1])}</span></a>`:''}</div></header>`};
const BARJS=`document.addEventListener('click',function(e){var b=document.querySelector('.nb');if(!b)return;var m=e.target.closest('.nb-m'),o=m?!b.classList.contains('open'):false;b.classList.toggle('open',o);b.querySelector('.nb-m').setAttribute('aria-expanded',o)});document.addEventListener('keydown',function(e){if(e.key==='Escape'){var b=document.querySelector('.nb.open');if(b)b.classList.remove('open')}});`;
const putBar=(h,l,here,g)=>h.replace(/<!--bar-->[\s\S]*?<!--\/bar-->/,()=>`<!--bar--><style>${barCSS(l)}</style>${barHTML(l,here,g)}<script>${BARJS}</script><!--/bar-->`);

// ---- the list of pages
let p=await open('','en');const L=await p.evaluate(()=>window.__seo.list());live=1;await p.close();let LLMS='';
L.works.forEach(w=>PGX.w[w.id]=give('w',w.id,w.n));L.posts.forEach(x=>PGX.post[x.id]=[give('post',x.id,x.n),x.l]);L.courses.forEach(c=>PGX.c[c.id]=[give('c',c.id,c.n),c.l]);PGX.tl={};(L.tools||[]).forEach(x=>PGX.tl[x.id]=[give('tl',x.id,x.n),x.l]);PGX.svc=L.svc?L.services:[];if(L.off&&L.off.length)PGX.off=L.off;const on=k=>!(L.off||[]).includes(k);
const both=['ar','en'],R=[{q:'',p:'',l:both,pr:1}];
if(L.svc){R.push({q:'services',p:'services/',l:both});L.services.forEach(s=>R.push({q:'svc='+s,p:'services/'+s+'/',l:both}))}
if(on('brief'))R.push({q:'brief',p:'brief/',l:both});if(L.co)R.push({q:'companies',p:'companies/',l:both});if(L.book)R.push({q:'book',p:'book/',l:both});
L.works.forEach(w=>R.push({q:'w='+w.id,p:'work/'+PGX.w[w.id]+'/',l:both}));
if(on('blog'))R.push({q:'blog',p:'blog/',l:both,no:!L.posts.length});L.posts.forEach(x=>R.push({q:'post='+encodeURIComponent(x.id),p:'blog/'+PGX.post[x.id][0]+'/',l:x.l}));
if(on('courses'))R.push({q:'courses',p:'courses/',l:both,no:!L.courses.length});L.courses.forEach(c=>R.push({q:'c='+c.id,p:'courses/'+PGX.c[c.id][0]+'/',l:c.l}));
if(on('tools')){R.push({q:'tools',p:'tools/',l:both,no:!(L.tools||[]).length&&!L.plug});(L.tools||[]).forEach(x=>R.push({q:'tool='+encodeURIComponent(x.id),p:'tools/'+PGX.tl[x.id][0]+'/',l:x.l}))}
R.push({q:'privacy',p:'privacy/',l:both});

// Google wants the full moment with its time zone. Vimeo gives New York time with no zone written: turn it into UTC
const utc=t=>{const g=new Date(String(t).replace(' ','T')+'Z');if(isNaN(g))return '';const ny=x=>new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',dateStyle:'short',timeStyle:'medium'}).format(x).replace(' ','T')+'Z');let u=new Date(+g+(g-ny(g)));u=new Date(+u+(g-ny(u)));return u.toISOString().slice(0,19)+'+00:00'};
const vid=async k=>{const had=vids[k],old=had?{...had,d:had.d.length>10?had.d:had.d+'T00:00:00+00:00'}:null;if(had&&had.d.length>10)return had;if(data)return old;try{const [s,id]=k.split(':');if(s!=='vimeo')return old;const j=await (await fetch('https://vimeo.com/api/oembed.json?url=https://vimeo.com/'+id)).json();const d=utc(j.upload_date);if(!d)return old;return vids[k]={d,s:j.duration||0,t:(String(j.thumbnail_url).match(/video\/(.*?)-d_/)||[])[1]||''}}catch(e){return old}};
const pg=JSON.stringify(PGX).replace(/</g,'\\u003c'),out={},pages={};
for(const r of R)for(const l of r.l){const file=(l==='en'?'en/':'')+r.p;
  p=await open(r.q,l);const {s,ld}=await p.evaluate(()=>window.__seo.now()),html=await p.evaluate(grab,[O,/^(w|svc|post|c|tool)=/.test(r.q),l==='en']);await p.close();if(!s||!s.t)throw new Error('no title: '+file+' '+l);
  const url=BASE+file;
  for(const g of ld['@graph']){const v=g.video;if(v){const m=await vid(v._v);if(!m)delete g.video;else{delete v._v;v.uploadDate=m.d;if(m.s)v.duration=`PT${m.s/60|0}M${m.s%60}S`;if(m.t)v.thumbnailUrl=[`https://i.vimeocdn.com/video/${m.t}-d_1280`]}}}
  const fix=x=>JSON.parse(JSON.stringify(x).split(O).join(BASE));const LD=fix(ld);for(const g of LD['@graph']){if(g['@type']==='BreadcrumbList')g.itemListElement[g.itemListElement.length-1].item=url;if(g.url&&g['@type']!=='Person'&&g['@type']!=='WebSite')g.url=url}
  const im=s.im?s.im.split(O).join(BASE):BASE+`share-${/^(book|brief)\/$/.test(r.p)?r.p.slice(0,-1)+'-':''}${l}.jpg`,alt=r.l.length>1?r.l.map(x=>`<link rel="alternate" hreflang="${x}" href="${BASE}${x==='en'?'en/':''}${r.p}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${BASE}en/${r.p}">`:'';
  const head=`<title>${esc(s.t)}</title><meta name="description" content="${esc(s.d)}">${PREVIEW||r.no?'<meta name="robots" content="noindex">':'<meta name="robots" content="max-image-preview:large,max-video-preview:-1">'}<meta name="theme-color" content="#06070A"><meta name="site-root" content="${BASE}"><link rel="canonical" href="${url}">${alt}<meta property="og:type" content="${/^post=/.test(r.q)?'article':r.q?'website':'profile'}"><meta property="og:site_name" content="${l==='en'?'Alaa Hemida':'علاء حميده'}"><meta property="og:locale" content="${l==='en'?'en_US':'ar_AR'}"><meta property="og:title" content="${esc(s.t)}"><meta property="og:description" content="${esc(s.d)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(im)}">${s.im?'':'<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">'}<meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify(LD).replace(/</g,'\\u003c')}</script>`;
  const deep=file.split('/').length-1,up=deep?'../'.repeat(deep):'';
  let h=tpl.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/,()=>`<!--seo-->${head}<!--/seo-->`).replace(/<!--pre-->[\s\S]*?<!--\/pre-->/,()=>`<!--pre--><div class="seo0">${html}</div><!--/pre-->`).replace(/\/\*pg\*\/[\s\S]*?\/\*\/pg\*\//,()=>`/*pg*/${pg}/*/pg*/`).replace(/\/\*r\*\/[\s\S]*?\/\*\/r\*\//,()=>file?`/*r*/window.__r=${JSON.stringify(r.q||'home')};window.__l=${JSON.stringify(l)};window.__b=${JSON.stringify(up)};/*/r*/`:'/*r*//*/r*/');
  if(l==='en')h=h.replace('<html lang="ar" dir="rtl">','<html lang="en" dir="ltr">').replace('fonts/tajarib-500.woff2" as="font"','fonts/inter-tight.woff2" as="font"');
  if(up)h=h.replace('<head data-own>',`<head data-own><base href="${up}">`);
  const sum=crypto.createHash('sha1').update(s.t+s.d+html).digest('hex').slice(0,12),was=(old.pages||{})[file];
  pages[file]={h:sum,m:was&&was.h===sum?was.m:today,...(r.no?{no:1}:{})};out[file]={h,alt:r.l.map(x=>[x,BASE+(x==='en'?'en/':'')+r.p]),t:s.t,d:s.d}}
{const q=await open('','en');LLMS=await q.evaluate(()=>window.__seo.llms());await q.close()}
await br.close();srv.close();

// ---- everything worked: write the files
for(const [f,x] of Object.entries(out)){fs.mkdirSync(F(f),{recursive:true});fs.writeFileSync(F(f+'index.html'),x.h)}
// a page that is gone sends its visitors to the list it was in
for(const f of Object.keys(old.pages||{}))if(!pages[f]&&f){const up=f.replace(/[^/]+\/$/,'').replace(/work\/$/,'');const to=BASE+up;fs.mkdirSync(F(f),{recursive:true});fs.writeFileSync(F(f+'index.html'),`<!DOCTYPE html><meta charset="utf-8"><title>…</title><link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0;url=${to}">`)}
const map=Object.entries(pages).filter(x=>!x[1].no).map(([f,x])=>`<url><loc>${BASE}${f}</loc><lastmod>${x.m}</lastmod>${out[f].alt.length>1?out[f].alt.concat([['x-default',out[f].alt[1][1]]]).map(a=>`<xhtml:link rel="alternate" hreflang="${a[0]}" href="${a[1]}"/>`).join(''):''}</url>`);
if(on('cv'))map.push(`<url><loc>${BASE}cv.html</loc></url>`);
const GD=fs.existsSync(F('fontmark/guides/list.json'))?JSON.parse(rd('fontmark/guides/list.json')):[];   // the articles about Fontmark's tools
for(const x of ['zonemark/','fontmark/',...GD])if(on('tools')&&fs.existsSync(F(x+'index.html')))for(const l of both)map.push(`<url><loc>${BASE}${l==='en'?'en/':''}${x}</loc>${[['ar',''],['en','en/'],['x-default','en/']].map(a=>`<xhtml:link rel="alternate" hreflang="${a[0]}" href="${BASE}${a[1]}${x}"/>`).join('')}</url>`);   // his plugins have pages of their own
fs.writeFileSync(F('sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${map.join('\n')}\n</urlset>\n`);
fs.writeFileSync(F('robots.txt'),PREVIEW?'User-agent: *\nDisallow: /\n':`User-agent: *\nAllow: /\nSitemap: ${BASE}sitemap.xml\n`);
if(LLMS&&!PREVIEW){const g=GD.map(x=>{const f=F('en/'+x+'index.html');if(!fs.existsSync(f))return'';const h=fs.readFileSync(f,'utf8'),q=r=>(h.match(r)||[])[1]||'';return`- [${q(/<h1>([^<]*)/)}](${BASE}en/${x}): ${q(/name="description" content="([^"]*)/)}`}).filter(Boolean);fs.writeFileSync(F('llms.txt'),LLMS.split(O).join(BASE).trimEnd()+(g.length?'\n\n## Fontmark guides\n'+g.join('\n'):'')+'\n')}
if(fs.existsSync(F('cv.html')))fs.writeFileSync(F('cv.html'),rd('cv.html').replace(/\/\*nav\*\/[\s\S]*?\/\*\/nav\*\//,()=>'/*nav*/'+JSON.stringify(Object.fromEntries(both.map(l=>[l,`<style>${barCSS(l)}</style>`+barHTML(l,'cv.html')]))).replace(/</g,'\\u003c')+'/*/nav*/'));
for(const x of ['fontmark/','fontmark/license/','zonemark/','zonemark/license/',...GD])for(const l of both){const f=F((l==='en'?'en/':'')+x+'index.html');if(fs.existsSync(f))fs.writeFileSync(f,putBar(fs.readFileSync(f,'utf8'),l,'tools/',{ar:RP+x,en:RP+'en/'+x}))}
const rootPath=new URL(BASE).pathname;
fs.writeFileSync(F('404.html'),putBar(fs.readFileSync(HERE+'/404.html','utf8'),'ar','',{ar:RP,en:RP+'en/'}).split('{{root}}').join(PREVIEW&&arg('at')||rootPath));
fs.mkdirSync(F('tools'),{recursive:true});fs.writeFileSync(F(MF),JSON.stringify({slugs,pages},null,1));if(!data)fs.writeFileSync(HERE+'/seo-video.json',JSON.stringify(vids,null,1));
cspAll(ROOT,String(process.env.CSP_EXTRA||'').split(' ').filter(Boolean));
console.log(Object.keys(pages).length+' pages, '+map.length+' in the sitemap');
