/* ===== Lists: checking an item applies at once and saves in the background (batched, retried, kept on this phone until it goes through) ===== */
(function(){
const KEY='hubQ1';
let Q={},busy=false,fails=0,tmr=0,pt=0,rr=0,since=0,pill=null;
try{Q=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){Q={}}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(Q))}catch(e){}};
const n=()=>Object.keys(Q).length;
const on=()=>api===sbApi&&!!ME&&!!sb;

/* A small note that only appears if saving takes a while or the signal is gone */
function ui(){
 if(!pill){pill=document.createElement('div');pill.id='qpill';pill.setAttribute('role','status');document.body.appendChild(pill)}
 if(!n()){pill.style.display='none';since=0;return}
 if(!since)since=Date.now();
 const wait=fails?0:2000-(Date.now()-since);
 if(wait>0){pill.style.display='none';clearTimeout(pt);pt=setTimeout(ui,wait);return}
 pill.textContent=fails?'Waiting for signal. '+n()+' change'+(n()>1?'s':'')+' saved on this phone':'Saving '+n()+' change'+(n()>1?'s':'')+'\u2026';
 pill.style.display='block'}

/* Send everything waiting in two requests: one for items now checked, one for items now unchecked */
async function drain(){
 if(busy||!n()||!on())return;
 busy=true;
 const snap=Object.assign({},Q),keys=Object.keys(snap);
 const yes=keys.filter(k=>snap[k]),no=keys.filter(k=>!snap[k]);
 try{
  if(yes.length)chk(await sb.from('list_items').update({done:true}).in('id',yes));
  if(no.length)chk(await sb.from('list_items').update({done:false}).in('id',no));
  keys.forEach(k=>{if(Q[k]===snap[k])delete Q[k]});
  save();fails=0
 }catch(e){
  fails++;
  if(fails>10){keys.forEach(k=>{if(Q[k]===snap[k])delete Q[k]});save();fails=0;toast('Some checked items could not be saved.',6000)}
  else{clearTimeout(tmr);tmr=setTimeout(drain,Math.min(30000,2000*fails))}}
 busy=false;ui();
 if(n()&&!fails)drain();
 else if(!n()){try{await sync()}catch(e){}}}

/* Tapping a circle changes the list at once. The screen is redrawn once, shortly after the last tap, so quick taps never get lost. */
sbApi.toggleItem=async function(l,i){
 i.done=!i.done;
 Q[i.id]=i.done;save();ui();
 clearTimeout(rr);
 if(UI.tab==='lists')rr=setTimeout(render,260);else render();
 clearTimeout(tmr);tmr=setTimeout(drain,400)};

/* A reload from the server must not undo a change that has not been saved yet */
const _l=sbApi.load;
sbApi.load=async function(){
 await _l.apply(this,arguments);
 if(n())S.lists.forEach(l=>l.items.forEach(it=>{if(it.id in Q)it.done=Q[it.id]}));
 if(n())setTimeout(drain,0)};
const _s=sync;
sync=async function(){
 if(n())return;
 return _s.apply(this,arguments)};

window.addEventListener('online',()=>{fails=0;clearTimeout(tmr);drain()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&n()){clearTimeout(tmr);drain()}});
setTimeout(()=>{ui();drain()},1500);

const st=document.createElement('style');
st.textContent='#qpill{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + 6px);z-index:9;background:var(--card);color:var(--ink);border:1px solid var(--line);border-radius:99px;padding:6px 14px;font-size:14px;box-shadow:0 4px 14px #0003;display:none;max-width:92vw;text-align:center}';
document.head.appendChild(st);
})();
