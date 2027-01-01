/* ===== Home and Meals touch-ups: no repeated Today label, What's new banner up top, recipe list tucked away when adding a meal ===== */
(function(){
const st=document.createElement('style');
st.textContent='.hc.hv-news{border:1.5px solid var(--acc)!important;background:color-mix(in srgb,var(--acc) 12%,var(--card))!important}'+
'.hv-news .hv-nw{color:var(--ink);font-weight:700;display:flex;align-items:center;gap:10px}'+
'.hv-news .hv-nw::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--acc);flex:none}'+
'.sh:not(.mropen) .mrhide{display:none}'+
'.mrt{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:50px;margin-top:10px;padding:0 14px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:inherit;font:inherit;font-weight:600;text-align:left;cursor:pointer}'+
'.mrt i{font-style:normal;color:var(--mut)}';
document.head.appendChild(st);

/* The summary card no longer repeats the word Today (the date line and the Coming up list already say it) */
const _vh=viewHome;
viewHome=function(){
 let h=_vh.apply(this,arguments);
 ['Free day','Done for today'].forEach(x=>{h=h.split('<small>Today</small><b>'+x+'</b>').join('<b>'+x+'</b>')});
 h=h.split('data-t="cal"><small>Today</small>').join('data-t="cal"><small>All day</small>');
 return h};

/* What's new moves to the top of Home as a highlighted banner (it only exists when there is something new) */
const _r=render;
render=function(){
 _r();
 if(UI.tab!=='home'||UI.hedit)return;
 const nw=document.querySelector('#main .hv-nw'),card=nw&&nw.closest('.hc'),home=document.querySelector('#main .home');
 if(!card||!home||card===home.firstElementChild)return;
 card.classList.add('hv-news');
 home.insertBefore(card,home.firstElementChild)};

/* Adding or editing a meal: type the name. The recipe list stays folded until you ask for it. */
function fold(){
 const list=document.getElementById('cfl');
 if(!list||list.dataset.fold)return;
 list.dataset.fold='1';
 if(list.querySelector('.mrr.on'))return;
 const sh=list.closest('.sh');if(!sh)return;
 const lab=[...sh.querySelectorAll('.ms-l')].find(x=>x.textContent.indexOf('Or pick from your recipes')>=0);
 const n=list.querySelectorAll('.mrr').length;
 const b=document.createElement('button');
 b.type='button';b.className='mrt';b.dataset.act='mrtog';b.setAttribute('aria-expanded','false');
 b.innerHTML='<span>Choose from your recipes ('+n+')</span><i>\u25be</i>';
 if(lab)lab.replaceWith(b);else list.before(b);
 list.classList.add('mrhide');
 const s=document.getElementById('cf3');if(s)s.classList.add('mrhide')}
const ov=document.getElementById('ov');
if(ov)new MutationObserver(fold).observe(ov,{childList:true,subtree:true});
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=mrtog]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 const sh=b.closest('.sh');if(!sh)return;
 const open=sh.classList.toggle('mropen');
 b.setAttribute('aria-expanded',String(open));
 const i=b.querySelector('i');if(i)i.textContent=open?'\u25b4':'\u25be';
 if(open){const s=document.getElementById('cf3');if(s)s.scrollIntoView({block:'nearest'})}},true);
})();
