/* ===== Settings: Google Calendar connection and account ===== */
let GERR='';
async function gConnect(){
 GERR='';
 try{const j=await sbApi.gCall('connect',{tz:Intl.DateTimeFormat().resolvedOptions().timeZone});
  if(j.url){location.href=j.url;return}
  GERR='Google did not return a sign-in link. Try again.';render()}
 catch(e){
  GERR=e.message==='not_configured'?'Google is not set up yet. The Google client ID and secret still need to be saved in Supabase (see the README, Google Calendar section).':e.message==='unauthorized'?'You need to be signed in to connect Google.':'Could not start the Google connection: '+String(e.message||e).slice(0,120);
  render();toast('Google connection failed. See the message in Settings.',6000)}}
function viewSettings(){
 const back='<button class="btn sq" data-act="tab" data-t="home">‹</button>';
 if(!ME)return `<div class="hd">${back}<h1>Settings</h1></div><div class="empty">Sign in to manage settings.</div>`;
 const accts=S.gAccounts||[],cals=S.gCals||[];
 const ag=accts.map(a=>`<div class="hc"><div class="row" style="align-items:center"><b style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(a.email)}</b><button class="btn" data-act="gDisc" data-id="${a.id}">Disconnect</button></div><small style="color:var(--mut)">${a.last_error?'Needs attention: '+esc(a.last_error):(a.last_sync?'Synced '+ago(Date.parse(a.last_sync)):'Not synced yet')}.</small>${a.can_push?'':'<small style="color:var(--hi)">This connection can read events but not send them. Reconnect to allow sending.</small><div><button class="btn" data-act="gConnect">Reconnect</button></div>'}${cals.some(c=>c.account_id===a.id&&c.enabled)?'':'<small style="color:var(--hi)">Pick your family calendar below. Nothing is shown here until you do.</small>'}${cals.filter(c=>c.account_id===a.id).map(c=>`<button class="it${c.enabled?' on':''}" data-act="gPick" data-id="${c.id}"><div class="ck">${c.enabled?'✓':''}</div><span>${esc(c.name)}${c.enabled?`<small style="display:block;color:var(--mut)">${c.write_target?'Shown here. New events you create are added to it.':'Shown here only (read-only, so new events stay in the hub).'}</small>`:''}</span></button>`).join('')}</div>`).join('');
 return `<div class="hd">${back}<h1>Settings</h1></div><div class="wxs"><div class="hc"><h3>Google Calendar</h3><span>Only one of you needs to connect. Pick the Google calendar your family shares: its events show here for both of you, you can edit or move them here, and events you create here are added to it. It refreshes every 15 minutes.</span>${GERR?`<small class="warn">${esc(GERR)}</small>`:''}<div class="row"><button class="btn p" data-act="gConnect">Connect a Google account</button>${accts.length?'<button class="btn" data-act="gSync">Sync now</button>':''}</div></div>${ag}<div class="hc"><h3>Account</h3><span>Signed in as ${esc(ME.name)}</span><div class="row"><button class="btn" data-act="signout">Sign out</button></div></div></div>`}
