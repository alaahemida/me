(function(){'use strict';
const D=document,$$=(s,e)=>[...(e||D).querySelectorAll(s)];
/* the price that is on sale now */
if(D.querySelector('[data-p]'))fetch('https://plugins.alaahemida.com/a/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({p:'fontmark'})}).then(r=>r.json()).then(r=>{const i=r.info;if(!i||!i.plans)return;const v={was:i.was||i.egp};i.plans.forEach(p=>v[p.k]=p.egp);$$('[data-p]').forEach(e=>{if(v[e.dataset.p])e.textContent=v[e.dataset.p]})}).catch(()=>{});
/* kashida: the same words, stretched in a good place and in a bad one */
$$('[data-w=kash]').forEach(w=>{const K=[['نهاي|ة','ن|هاية'],['الس|نة','ال|سنة'],['جدي|د','ج|ديد']],r=w.querySelector('input'),s=$$('span',w),go=()=>{const t='\u0640'.repeat(+r.value);s.forEach((e,i)=>e.textContent=K.map(k=>k[i].replace('|',t)).join(' '))};r.oninput=go;go()});
/* the price block: three arrangements of the visitor's own numbers */
$$('[data-w=price]').forEach(w=>{const I=$$('input',w),out=w.querySelector('.g3'),num=s=>parseFloat(String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\d.]/g,''))||0,el=(t,x,c)=>{const e=D.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},price=(n,c,k)=>{const b=el('b',n,k);b.append(el('sup',c));return b};
 const go=()=>{const n=num(I[0].value),o=num(I[1].value),c=I[2].value,p=o>n&&n?Math.round((1-n/o)*100):0,z=Math.max(26,Math.min(54,240/Math.max(4,String(n).length+c.length*.4)));out.style.setProperty('--z',z+'px');const box=(...a)=>{const d=el('div');d.append(...a.filter(Boolean));return d},s=()=>p?el('s',o):null;
  out.replaceChildren(box(s(),price(n,c)),box(price(n,c,'pl'),s()),p?box(el('em',p+'%'),price(n,c,'sm')):box(price(n,c)))};
 I.forEach(i=>i.oninput=go);go()});
})();
/* the eight tools: one at a time */
(function(){const B=[...document.querySelectorAll('.t9b [role=tab]')];if(!B.length)return;const on=(b,f)=>{B.forEach(x=>{const y=x===b;x.setAttribute('aria-selected',y);x.tabIndex=y?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!y});if(f)b.focus();const p=b.parentElement;if(p.scrollWidth>p.clientWidth)b.scrollIntoView({inline:'center',block:'nearest',behavior:'smooth'})};
B.forEach((b,i)=>{b.tabIndex=i?-1:0;b.onclick=()=>on(b);b.onkeydown=e=>{const r=document.documentElement.dir==='rtl',d={ArrowDown:1,ArrowUp:-1,ArrowLeft:r?1:-1,ArrowRight:r?-1:1}[e.key];if(d){e.preventDefault();on(B[(i+d+B.length)%B.length],1)}}})})();
