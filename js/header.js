/* ===== One consistent top bar on every page: short title, same-size buttons, context on a line below ===== */
(function(){
function line(h){const d=document.createElement('div');d.className='hdsub';d.innerHTML=h;return d}
function norm(){
 const hd=document.querySelector('#main .hd');
 if(!hd||hd.dataset.hn)return;
 hd.dataset.hn='1';
 const h1=hd.querySelector('h1');if(!h1)return;
 let sub=null;
 if(UI.tab==='home'){
  const s=hd.querySelector('.sub');
  sub=line('<b>'+esc(h1.textContent.trim())+'</b>'+(s?'<span>'+esc(s.textContent.trim())+'</span>':''));
  if(s)s.remove();
  h1.textContent='Home'}
 else if(UI.tab==='cal'){
  const t=hd.querySelector('.ttl2');
  if(t){sub=document.createElement('div');sub.className='hdsub';sub.appendChild(t)}
  h1.textContent='Calendar'}
 else if(UI.tab==='weather'){
  const s=hd.querySelector('.sub');
  if(s){sub=line('<b>'+esc(s.textContent.trim())+'</b>');s.remove()}}
 if(sub)hd.after(sub)}
const _r=render;
render=function(){_r();norm()};

const css=[
 '#main .hd{display:flex;flex-wrap:nowrap;align-items:center;gap:8px;min-height:56px;flex:none}',
 '#main .hd h1{flex:1 1 auto;min-width:0;margin:0;font-size:26px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
 '#main .hd .btn,#main .hd .aib,#main .hd .av{height:44px;min-height:44px;flex:none}',
 '#main .hd .btn.sq,#main .hd .aib,#main .hd .av{width:44px;padding:0;border-radius:50%}',
 '#main .hd .btn:not(.sq){padding:0 14px;border-radius:22px}',
 '#main .hd .aib,#main .hd .av,#main .hd .aib+.av{margin-left:0}',
 '.hdsub{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 10px;flex:none;margin:-2px 0 2px;color:var(--mut)}',
 '.hdsub b{color:var(--ink);font-size:18px;font-weight:700}',
 '#main .hdsub .ttl2{font:inherit;font-size:18px;font-weight:700;color:var(--ink);background:none;border:0;padding:0;min-height:40px;display:inline-flex;align-items:center;cursor:pointer}',
 /* Room below the iPhone and iPad status bar, the same on every page */
 '#main{padding-top:calc(env(safe-area-inset-top,0px) + 14px)!important}',
 '@media(max-width:700px){#main{padding-top:calc(env(safe-area-inset-top,0px) + 12px)!important}#rail{padding-top:4px!important}}',
 '@media(min-width:701px) and (min-height:521px){#rail{padding-top:calc(env(safe-area-inset-top,0px) + 16px)!important}}',
 '#aipanel{padding-top:calc(env(safe-area-inset-top,0px) + 12px)!important}',
 '.cz-wall{padding-top:calc(env(safe-area-inset-top,0px) + 20px)!important}',
 /* A solid strip behind the status bar, so scrolling content does not show through blurred */
 'body::before{content:"";position:fixed;left:0;right:0;top:0;height:env(safe-area-inset-top,0px);background:var(--bg);z-index:8;pointer-events:none}'
].join('');
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
})();
