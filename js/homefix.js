/* ===== Home and Meals touch-ups: no repeated Today label, What's new banner up top, recipe list tucked away when adding a meal ===== */
(function(){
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

/* Adding a meal: type the name. The recipe list stays folded until you ask for it. */
const _sh=sheet;
sheet=function(h){
 if(typeof h==='string'&&h.indexOf('Or pick from your recipes')>=0&&h.indexOf('id="cfl"')>=0&&h.indexOf('class="mrr on"')<0){
  const n=h.split('data-act="cfpr"').length-1;
  h=h.replace('<span class="ms-l">Or pick from your recipes</span>',()=>'<button type="button" class="mrt" data-act="mrtog" aria-expanded="false"><span>Choose from your recipes ('+n+')</span><i>\u25be</i></button>')
   .replace('<input id="cf3"',()=>'<input class="mrhide" id="cf3"')
   .replace('<div class="ms-list" id="cfl">',()=>'<div class="ms-list mrhide" id="cfl">')}
 return _sh.apply(this,[h].concat([].slice.call(arguments,1)))};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=mrtog]');if(!b)return;
 e.stopImmediatePropagation();e.preventDefault();
 const sh=b.closest('.sh');if(!sh)return;
 const open=sh.classList.toggle('mropen');
 b.setAttribute('aria-expanded',String(open));
 const i=b.querySelector('i');if(i)i.textContent=open?'\u25b4':'\u25be';
 if(open){const s=document.getElementById('cf3');if(s)s.scrollIntoView({block:'nearest'})}},true);

const st=document.createElement('style');
st.textContent='.hc.hv-news{border:1.5px solid var(--acc)!important;background:color-mix(in srgb,var(--acc) 12%,var(--card))!important}'+
'.hv-news .hv-nw{color:var(--ink);font-weight:700;display:flex;align-items:center;gap:10px}'+
'.hv-news .hv-nw::before{content:"";width:10px;height:10px;border-radius:50%;background:var(--acc);flex:none}'+
'.sh:not(.mropen) .mrhide{display:none}'+
'.mrt{display:flex;align-items:center;justify-content:space-between;width:100%;min-height:50px;margin-top:10px;padding:0 14px;border:1px solid var(--line);border-radius:14px;background:var(--bg);color:inherit;font:inherit;font-weight:600;text-align:left;cursor:pointer}'+
'.mrt i{font-style:normal;color:var(--mut)}';
document.head.appendChild(st);
})();
