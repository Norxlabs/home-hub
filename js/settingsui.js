/* ===== Settings, redesigned: a grouped list with a detail page for each topic ===== */
(function(){
const P={
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
 food:'<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 3c-2 1.5-3 4-3 6.5 0 1.5 1 2.5 3 2.5V21"/>',
 moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.01"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+P[n]+'</svg>';
const CATS=[['likes','Likes'],['dislikes','Dislikes'],['allergies','Allergies'],['cookbooks','Cookbooks']];
const arr=v=>Array.isArray(v)?v:[];
UI.sset='';
try{if(new URLSearchParams(location.search).get('google'))UI.sset='google'}catch(e){}

const st=document.createElement('style');
st.textContent='.sset{flex:1;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:22px;width:100%;max-width:640px;margin:0 auto;padding-bottom:24px}.sset>*{flex:none}'+
 '@media(max-width:700px){.sset{flex:none;overflow:visible}}'+
 '.sx{display:flex;flex-direction:column;gap:7px}'+
 '.sg{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden}'+
 '.sg>*+*{border-top:1px solid var(--line)}'+
 '.sr{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:8px 16px;text-align:left;text-decoration:none;color:inherit;font-size:17px}'+
 '.sr .st{flex:1;min-width:0}'+
 '.sr .ss{display:block;color:var(--mut);font-size:14px;font-weight:400;overflow-wrap:anywhere}'+
 '.sr:active{background:var(--bg)}'+
 'button.sr,a.sr{cursor:pointer}'+
 '.sv{color:var(--mut);text-align:right;min-width:0}'+
 '.sc{color:var(--mut);font-size:22px;line-height:1}'+
 '.sck{color:var(--acc);font-size:22px;font-weight:700}'+
 '.si{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;color:#fff;flex:none}'+
 '.sav{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;font-weight:700;font-size:22px;color:#1c2b36;flex:none}'+
 '.pr{min-height:76px}'+
 '.sl{color:var(--mut);font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;padding:0 16px;overflow-wrap:anywhere}'+
 '.sl2{color:var(--mut);font-size:13px;font-weight:700;margin-bottom:8px}'+
 '.sf{color:var(--mut);font-size:14px;line-height:1.35;padding:0 16px}'+
 '.sf.warn{color:var(--hi)}'+
 '.sb{padding:12px 16px;line-height:1.35}'+
 '.sr.red{color:color-mix(in srgb,var(--hi) 85%,#000);font-weight:600}'+
 '.sr.ctr{justify-content:center}'+
 '.sgm{display:flex;background:var(--bg);border-radius:10px;padding:3px;gap:2px;width:100%}'+
 '.sgm button{flex:1;min-height:40px;border-radius:8px;font-weight:600;color:var(--mut)}'+
 '.sgm button.on{background:var(--card);color:var(--ink);box-shadow:0 1px 3px #0003}'+
 '.sw{width:51px;height:31px;border-radius:16px;background:var(--line);position:relative;flex:none;transition:background .2s}'+
 '.sw::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #0004;transition:transform .2s}'+
 '.sw.on{background:#34c759}.sw.on::after{transform:translateX(20px)}'+
 '.sfm{display:flex;flex-direction:column;gap:10px}'+
 '.sb .add{align-items:center}';
document.head.appendChild(st);

const tile=(n,c)=>'<span class="si" style="background:'+c+'">'+svg(n)+'</span>';
const row=(id,icon,color,label,val)=>'<button class="sr" data-act="stgo" data-id="'+id+'">'+tile(icon,color)+'<span class="st">'+label+'</span>'+(val?'<span class="sv">'+esc(val)+'</span>':'')+'<span class="sc" aria-hidden="true">\u203a</span></button>';
const group=rows=>'<div class="sg">'+rows.join('')+'</div>';
const theme=()=>{try{return localStorage.getItem('hubTheme')||'auto'}catch(e){return'auto'}};
const ok=()=>api===sbApi&&!!ME;

function notif(){
 if(isIOS&&!standalone())return{k:'ios',s:'Install first'};
 if(!pushOK())return{k:'no',s:'Unavailable'};
 if(PUSH&&Notification.permission==='granted')return{k:'on',s:'On'};
 if(Notification.permission==='denied')return{k:'denied',s:'Blocked'};
 return{k:'off',s:'Off'}}

function root(){
 const accts=S.gAccounts||[],cals=S.gCals||[],em=(SESSION&&SESSION.user&&SESSION.user.email)||'';
 const gv=accts.some(a=>a.last_error)?'Needs attention':accts.length?(cals.some(c=>c.enabled)?'On':'Pick a calendar'):'Off';
 const me=(S.food||[]).find(x=>x.user_id===ME.id)||{},n=CATS.reduce((t,[k])=>t+arr(me[k]).length,0);
 const th=theme(),v=($('#ver')?$('#ver').textContent:'').replace(/^Build\s*/,'');
 return '<div class="sg"><button class="sr pr" data-act="stgo" data-id="account"><span class="sav" style="background:'+pcol(ME.id)+'">'+esc(initial(ME.name))+'</span><span class="st"><b>'+esc(ME.name)+'</b><small class="ss">'+esc(em)+'</small></span><span class="sc" aria-hidden="true">\u203a</span></button></div>'+
  group([row('google','cal','#3b82f6','Google Calendar',gv),row('notif','bell','#e5484d','Notifications',notif().s)])+
  group([row('food','food','#e8710a','Food and AI',n?n+' saved':'')])+
  '<div class="sg"><div class="sr">'+tile('moon','#6e56cf')+'<span class="st">Appearance</span></div><div class="sb"><div class="sgm">'+[['auto','Auto'],['light','Light'],['dark','Dark']].map(([k,l])=>'<button type="button" class="'+(th===k?'on':'')+'" data-act="theme" data-id="'+k+'">'+l+'</button>').join('')+'</div></div></div>'+
  group([row('about','info','#6b7a83','About',v)])+
  '<div class="sg"><button class="sr red ctr" data-act="signout">Sign out</button></div>'}

function gPage(){
 const accts=S.gAccounts||[],cals=S.gCals||[];
 let h='<div class="sx"><div class="sg"><button class="sr" data-act="gConnect"><span class="st">Connect a Google account</span><span class="sc" aria-hidden="true">+</span></button>'+(accts.length?'<button class="sr" data-act="gSync"><span class="st">Sync now</span></button>':'')+'</div><div class="sf">Only one of you needs to connect. Pick the calendar your family shares: its events show here for both of you, and events you create are added to it. It refreshes every 15 minutes.</div>'+(GERR?'<div class="sf warn">'+esc(GERR)+'</div>':'')+'</div>';
 accts.forEach(a=>{
  const mine=cals.filter(c=>c.account_id===a.id),none=!mine.some(c=>c.enabled);
  const status=a.last_error?'Needs attention: '+esc(a.last_error):(a.last_sync?'Synced '+ago(Date.parse(a.last_sync)):'Not synced yet');
  h+='<div class="sx"><div class="sl">'+esc(a.email)+'</div><div class="sg">'+
   (mine.length?mine.map(c=>'<button class="sr" data-act="gPick" data-id="'+c.id+'"><span class="st">'+esc(c.name)+(c.enabled?'<small class="ss">'+(c.write_target?'Shown here. New events you create are added to it.':'Shown here only (read-only, so new events stay in the hub).')+'</small>':'')+'</span>'+(c.enabled?'<span class="sck" aria-hidden="true">\u2713</span>':'')+'</button>').join(''):'<div class="sb" style="color:var(--mut)">No calendars yet. Tap Sync now.</div>')+
   '</div><div class="sf'+(a.last_error?' warn':'')+'">'+status+'.'+(none&&mine.length?' Pick your family calendar above. Nothing is shown until you do.':'')+(a.can_push?'':' This connection can read events but not send them.')+'</div>'+
   '<div class="sg">'+(a.can_push?'':'<button class="sr" data-act="gConnect"><span class="st">Reconnect to allow sending</span></button>')+'<button class="sr red" data-act="gDisc" data-id="'+a.id+'"><span class="st">Disconnect this account</span></button></div></div>'});
 return h}

function nPage(){
 const n=notif();
 if(n.k==='ios')return '<div class="sg"><div class="sb">To get notifications on this iPhone or iPad, tap Share, choose Add to Home Screen, then open Home Hub from your Home Screen.</div></div>';
 if(n.k==='no')return '<div class="sg"><div class="sb">This browser can\u2019t receive notifications.</div></div>';
 const on=n.k==='on';
 return '<div class="sx"><div class="sg"><div class="sr"><span class="st">Notifications on this device</span><button type="button" class="sw'+(on?' on':'')+'" role="switch" aria-checked="'+on+'" aria-label="Notifications on this device" data-act="'+(on?'pushoff':'pushon')+'"></button></div></div><div class="sf">'+(n.k==='denied'?'Notifications are blocked for this site. Allow them in the iOS Settings app, then come back.':'Get a notification when your partner sends a note, adds an event or gives you a chore.')+'</div></div>'}

function chips(c,list,own){
 return list.length?'<div class="cw">'+list.map((t,i)=>'<span class="xchip">'+esc(t)+(own?'<button data-act="cfpdel" data-c="'+c+'" data-i="'+i+'" aria-label="Remove '+esc(t)+'">\u00d7</button>':'')+'</span>').join('')+'</div>':'<small style="color:var(--mut)">None yet</small>'}
function fPage(){
 const me=(S.food||[]).find(x=>x.user_id===ME.id)||{};
 let h='<div class="sx"><div class="sl">Your tastes</div><div class="sg">'+CATS.map(([k,n])=>'<div class="sb"><div class="sl2">'+n+'</div>'+chips(k,arr(me[k]),true)+'</div>').join('')+
  '<div class="sb"><div class="add"><select id="cfcat" style="width:auto;flex:none;min-height:56px">'+CATS.map(([k,n])=>'<option value="'+k+'">'+n+'</option>').join('')+'</select><input id="aip" placeholder="Add one" enterkeyhint="done" autocomplete="off"><button class="btn p" data-act="cfpadd">Add</button></div></div></div>'+
  '<div class="sf">The AI avoids everything on both of your dislikes and never suggests an allergy. In Meals, then Ask, you can also say "I hate cilantro" and it will offer to save it.</div></div>';
 PROF.filter(p=>p.id!==ME.id).forEach(p=>{
  const f=(S.food||[]).find(x=>x.user_id===p.id)||{};
  h+='<div class="sx"><div class="sl">'+esc(p.name)+'\u2019s tastes</div><div class="sg">'+CATS.map(([k,n])=>'<div class="sb"><div class="sl2">'+n+'</div>'+chips(k,arr(f[k]),false)+'</div>').join('')+'</div></div>'});
 h+='<div class="sx"><div class="sl">AI helper</div><div class="sg"><button class="sr red" data-act="cfwipe"><span class="st">Clear my AI chat history</span></button></div><div class="sf">Questions, recipes and grocery screenshots you send are processed by Google Gemini on its free tier. Chat history is saved so it can remember context.</div></div>';
 return h}

function aPage(){
 const em=(SESSION&&SESSION.user&&SESSION.user.email)||'';
 let h='<div class="sg"><div class="sr"><span class="st">Name</span><span class="sv">'+esc(ME.name)+'</span></div><div class="sr"><span class="st">Email</span><span class="sv" style="overflow-wrap:anywhere">'+esc(em)+'</span></div></div>';
 h+=UI.pwOpen?'<div class="sg"><div class="sb"><form id="pwf" autocomplete="on"><div class="sfm"><input type="text" name="username" autocomplete="username" value="'+esc(em)+'" style="display:none" tabindex="-1" aria-hidden="true"><input id="np" name="new-password" type="password" autocomplete="new-password" placeholder="New password (8+ characters)"><input id="np2" name="confirm-password" type="password" autocomplete="new-password" placeholder="Type it again"><button class="btn p" type="submit">Save new password</button><button class="btn" type="button" data-act="pwhide">Cancel</button><small id="pwm"></small></div></form></div></div>'
  :'<div class="sg"><button class="sr" data-act="pwshow"><span class="st">Change password</span><span class="sc" aria-hidden="true">\u203a</span></button></div>';
 return h}

function bPage(){
 const v=($('#ver')?$('#ver').textContent:'').replace(/^Build\s*/,'');
 return '<div class="sg"><div class="sr"><span class="st">Build</span><span class="sv">'+esc(v)+'</span></div><button class="sr" data-act="refreshApp"><span class="st">Refresh app</span></button><a class="sr" href="privacy.html" target="_blank" rel="noopener"><span class="st">Privacy policy</span><span class="sc" aria-hidden="true">\u2197</span></a></div>'+
  '<div class="sg"><button class="sr" data-act="stdiag"><span class="st">Display info</span><span class="sc" aria-hidden="true">'+(UI.sdiag?'\u2304':'\u203a')+'</span></button>'+(UI.sdiag?'<div class="sb"><pre id="dg" style="margin:0;white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,monospace;user-select:text">Measuring\u2026</pre></div>':'')+'</div>'}

const TITLES={google:'Google Calendar',notif:'Notifications',food:'Food and AI',account:'Account',about:'About'};
const PAGES={google:gPage,notif:nPage,food:fPage,account:aPage,about:bPage};

viewSettings=function(){
 if(!ME)return '<div class="hd"><button class="btn sq" data-act="tab" data-t="home" aria-label="Back">\u2039</button><h1>Settings</h1></div><div class="empty">Sign in to manage settings.</div>';
 const pg=UI.sset;
 if(pg&&PAGES[pg]&&(pg!=='food'||ok()))return '<div class="hd"><button class="btn sq" data-act="stback" aria-label="Back to Settings">\u2039</button><h1>'+TITLES[pg]+'</h1></div><div class="sset">'+PAGES[pg]()+'</div>';
 return '<div class="hd"><button class="btn sq" data-act="tab" data-t="home" aria-label="Back">\u2039</button><h1>Settings</h1></div><div class="sset">'+root()+'</div>'};

/* Opening Settings always starts on the main list. */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 if(['tab','settings','mset'].includes(b.dataset.act))UI.sset=''},true);
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='stgo'){UI.sset=b.dataset.id;render();$('#main').scrollTop=0}
 else if(a==='stback'){UI.sset='';render();$('#main').scrollTop=0}
 else if(a==='stdiag'){UI.sdiag=!UI.sdiag;render()}});
})();
