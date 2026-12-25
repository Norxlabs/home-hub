/* ===== Polish: settings extras, notes sending, accessibility labels, tab badge, offline ===== */
(function(){
/* Notifications live in Settings, not on the home screen. */
const _cp=cardPush;
cardPush=function(){return ''};

/* Settings: notifications, appearance and change password (the password fields only appear when asked for). */
const _vs=viewSettings;
viewSettings=function(){
 const h=_vs();if(!ME)return h;
 let t='auto';try{t=localStorage.getItem('hubTheme')||'auto'}catch(e){}
 const seg=[['auto','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>`<button class="btn${t===k?' p':''}" type="button" data-act="theme" data-id="${k}">${l}</button>`).join('');
 const pw=UI.pwOpen
  ?`<form id="pwf" autocomplete="on"><div style="display:flex;flex-direction:column;gap:10px"><input type="text" name="username" autocomplete="username" value="${esc((SESSION&&SESSION.user.email)||'')}" style="display:none" tabindex="-1" aria-hidden="true"><input id="np" name="new-password" type="password" autocomplete="new-password" placeholder="New password (8+ characters)"><input id="np2" name="confirm-password" type="password" autocomplete="new-password" placeholder="Type it again"><button class="btn p" type="submit">Save new password</button><button class="btn" type="button" data-act="pwhide">Cancel</button><small id="pwm"></small></div></form>`
  :'<div class="row"><button class="btn" type="button" data-act="pwshow">Change password</button></div>';
 const card=_cp()+`<div class="hc"><h3>Appearance</h3><div class="row">${seg}</div></div><div class="hc"><h3>Password</h3>${pw}</div>`;
 return h.slice(0,h.lastIndexOf('</div>'))+card+'</div>'};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='theme'){setTheme(b.dataset.id);render()}
 else if(a==='pwshow'){UI.pwOpen=true;render();const x=$('#np');x&&x.focus()}
 else if(a==='pwhide'){UI.pwOpen=false;render()}});

/* Keep half-typed passwords when the page refreshes itself. */
const _r=render;
render=function(){
 if(UI.tab!=='settings')UI.pwOpen=false;
 const a=document.activeElement,np=$('#np'),np2=$('#np2'),keep=np?{id:a&&a.id,a:np.value,b:np2?np2.value:''}:null;
 _r();
 if(keep&&$('#np')){$('#np').value=keep.a;if($('#np2'))$('#np2').value=keep.b;if(keep.id==='np'||keep.id==='np2'){const x=$('#'+keep.id);x&&x.focus()}}};

/* Notes: send to the right person, clear the box, confirm. */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=sendNote]');if(!b)return;
 e.stopImmediatePropagation();
 const inp=$('#nn'),t=inp.value.trim(),sel=$('#nt'),to=sel?sel.value:inp.dataset.to;
 if(!t){toast('Type a note first');return}
 if(!to){toast('There is no one to send to yet');return}
 const who=nm(to);inp.value='';inp.blur();
 run(async()=>{await api.sendNote(to,t);toast('Sent to '+who+' \u2713')})},true);

/* Screen-reader labels for symbol-only buttons, and the unread-notes badge. */
const LAB={'✕':'Remove','←':'Move back','→':'Move forward','‹':'Previous','›':'Next','✎':'Edit','✓':'Mark done'};
let raf=0;
function dec(){
 document.querySelectorAll('button').forEach(b=>{const t=b.textContent.trim();if(!b.hasAttribute('aria-label')&&LAB[t])b.setAttribute('aria-label',LAB[t])});
 const n=ME?(S.notes||[]).filter(x=>x.to===ME.id&&!x.read).length:0,h=document.querySelector('.t[data-t=home]');
 if(h){if(n)h.dataset.badge=n;else delete h.dataset.badge}}
new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(dec)}).observe(document.body,{childList:true,subtree:true});

/* Refresh when the app comes back to the front. */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&UI.online)sync()});

/* The service worker (sw.js) handles notifications and offline use. */
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
