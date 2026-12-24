/* ===== Startup (loaded last) ===== */
const tick=()=>{$('#clk').textContent=new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
tick();setInterval(tick,15000);
loadWx();setInterval(loadWx,18e5);
setInterval(()=>{if(UI.online)sync()},60000);
(()=>{const q=new URLSearchParams(location.search),g=q.get('google');if(g){history.replaceState(null,'',location.pathname);UI.tab='settings';setTimeout(()=>toast(g==='connected'?'Google Calendar connected':'Google connection failed: '+(q.get('msg')||'please try again'),7000),900)}})();
if(CONFIG.SUPABASE_URL){if(window.supabase)initSb();else{$('#lg').hidden=false;$('#lge').textContent='The sign-in library did not load. Check your connection and reload the page.'}}else sync();
pushInit();
