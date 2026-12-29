/* ===== Color contrast fixes (WCAG AA): darker teal buttons, orange text, tab colors, rain percentages, swipe-delete red, weather text ===== */
(function(){
const L=(s,d)=>'html[data-theme=light] '+s+'{'+d+'}@media(prefers-color-scheme:light){html:not([data-theme=dark]) '+s+'{'+d+'}}';
const D=(s,d)=>'html[data-theme=dark] '+s+'{'+d+'}@media(prefers-color-scheme:dark){html:not([data-theme=light]) '+s+'{'+d+'}}';
const tabs={home:['#0a7173','#36c2c4'],cal:['#b93a0a','#ff8460'],chores:['#1a6e3e','#4cc38a'],lists:['#1d4ed8','#6aa3ff'],weather:['#8f4b00','#f5b84f'],recipes:['#7435c4','#b894f0']};
let c='';
for(const k in tabs)c+=L('[data-t='+k+']','--c:'+tabs[k][0])+D('[data-t='+k+']','--c:'+tabs[k][1]);
c+='html[data-theme=light]{--hi:#b93a0a;--rain:#1d6fd1}@media(prefers-color-scheme:light){html:not([data-theme=dark]){--hi:#b93a0a;--rain:#1d6fd1}}';
c+=':root{--accb:#0b7a7c}'+
 '.btn.p{background:var(--accb);border-color:var(--accb);color:#fff}'+
 '.mv.ok,.st .n,.edone,.it.tick .ck,.it.done .ck,.it.on .ck{background:var(--accb)}'+
 '.it.tick .ck,.it.done .ck,.it.on .ck{border-color:var(--accb)}'+
 '.t.on{background:color-mix(in srgb,var(--c,var(--acc)) 12%,transparent)}'+
 '.swd{background:#c62828}'+
 '.gr{opacity:.8}'+
 '.wxscene.wxscene[data-sky=clear]:not([data-night]){background:linear-gradient(180deg,#1e6fd0 0%,#3f88dd 60%,#5a9be0 100%)}'+
 '.wxscene.wxscene[data-sky=partly]:not([data-night]){background:linear-gradient(180deg,#3a7fc4 0%,#5a95cf 60%,#76a8d6 100%)}'+
 '.wxscene.wxscene[data-sky=cloud]:not([data-night]){background:linear-gradient(180deg,#5a7389 0%,#6f8799 60%,#8199ab 100%)}'+
 '.wxscene.wxscene[data-sky=fog]:not([data-night]){background:linear-gradient(180deg,#74848e 0%,#85949d 60%,#97a5ad 100%)}'+
 '.wxscene.wxscene[data-sky=snow]:not([data-night]){background:linear-gradient(180deg,#647f96 0%,#7a93a8 60%,#8ea8bb 100%)}'+
 '.wxscene::after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;z-index:0;pointer-events:none;border-radius:inherit;background:rgba(0,0,0,.32)}'+
 '.wxscene h3,.wxscene small,.wxscene .sub{color:rgba(255,255,255,.95)!important}'+
 '.wxscene .wxd>div{background:rgba(0,0,0,.2)}'+
 '.wxfx .sun{right:-50px;top:-60px;width:180px;height:180px}';
const st=document.createElement('style');st.textContent=c;document.head.appendChild(st);
})();
