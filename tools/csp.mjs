// Writes the content rules (CSP) into every page: only the site's own programs run, and the page may talk only to the services listed here.
// Each program written inside a page is allowed by its own fingerprint, so anything added to the page later by somebody else does not run.
//   node tools/csp.mjs <folder> [extra address ...]      the extra addresses are for local tests only
import fs from 'fs';import path from 'path';import crypto from 'crypto';
const NET=['https://script.google.com','https://script.googleusercontent.com','https://plugins.alaahemida.com','https://go.alaahemida.com','https://files.alaahemida.com','https://www.googleapis.com','https://open.er-api.com','https://vimeo.com','https://fonts.googleapis.com','https://fonts.gstatic.com'];
const FRAMES=['https://www.youtube-nocookie.com','https://www.youtube.com','https://player.vimeo.com','https://drive.google.com','https://drive.usercontent.google.com','https://*.googleusercontent.com','https://www.instagram.com','https://www.tiktok.com','https://assets.pinterest.com'];
const TAG=/<meta http-equiv="Content-Security-Policy"[^>]*>/g;
export function csp(html,extra=[]){
  const own=new Set();for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(/\bsrc=/.test(m[1])||/type="application\/(ld\+)?json"/.test(m[1])||!m[2])continue;own.add("'sha256-"+crypto.createHash('sha256').update(m[2].replace(/\r\n?/g,'\n'),'utf8').digest('base64')+"'")}
  const rule=["default-src 'self'","script-src 'self' "+[...own].join(' '),"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' data: blob: https://fonts.gstatic.com","img-src 'self' data: blob: https:","media-src 'self' data: blob: https:","connect-src 'self' data: blob: "+NET.concat(extra).join(' '),"frame-src 'self' blob: "+FRAMES.join(' '),"worker-src 'self' blob:","object-src 'none'","base-uri 'self'","form-action 'self'"].map(x=>x.trim()).join('; ');
  const tag=`<meta http-equiv="Content-Security-Policy" content="${rule}">`;let h=html.replace(TAG,'');
  if(/<meta charset="?utf-8"?[^>]*>/i.test(h))return h.replace(/<meta charset="?utf-8"?[^>]*>/i,x=>x+tag);
  return h}
export function cspAll(root,extra){let n=0;const go=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){if(f.name==='.git')continue;const p=path.join(d,f.name);if(p.endsWith(path.join('tools','404.html')))continue;if(f.isDirectory())go(p);else if(f.name.endsWith('.html')){const a=fs.readFileSync(p,'utf8'),b=csp(a,extra);if(a!==b)fs.writeFileSync(p,b);n++}}};go(path.resolve(root));return n}
if(process.argv[1]&&path.resolve(process.argv[1])===new URL(import.meta.url).pathname)console.log(cspAll(process.argv[2]||'.',process.argv.slice(3))+' pages have the content rules');
