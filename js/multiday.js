/* ===== Multi-day all-day events: create, edit the length, delete ===== */
(function(){
const MAXD=31;
const st=document.createElement('style');
st.textContent='input[type=date],input[type=time]{min-width:0;max-width:100%;-webkit-appearance:none;appearance:none;text-align:left}.dtrow{display:grid;grid-template-columns:1fr 1fr;gap:10px}.dtrow>div{min-width:0}@media(max-width:700px){.dtrow{grid-template-columns:1fr}}';
document.head.appendChild(st);
const diff=(a,b)=>Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/864e5);
const soft=()=>{if($('#ov .ov'))return;const a=document.activeElement;if(a&&['ni','rq','nn','wxc','np','np2'].includes(a.id))return;render()};
let ut=0;
function undo(msg,fn){
 const old=$('#utoast');if(old)old.remove();clearTimeout(ut);
 const d=document.createElement('div');d.id='utoast';d.setAttribute('role','status');
 d.innerHTML='<span></span><button type="button">Undo</button>';d.firstChild.textContent=msg;
 d.lastChild.onclick=()=>{clearTimeout(ut);d.remove();run(fn)};
 document.body.appendChild(d);ut=setTimeout(()=>d.remove(),6000)}

/* First and last day of an event. */
function span(e){
 if(e.s)return{s:e.s,e:e.e};
 if(e.multi&&e.src==='google'){
  const p=String(e.ext).split(':')[0],ds=S.events.filter(x=>x.cal===e.cal&&x.multi&&String(x.ext).split(':')[0]===p).map(x=>x.date).sort();
  if(ds.length)return{s:ds[0],e:ds[ds.length-1]}}
 return{s:e.date,e:e.date}}
const isAd=()=>{const b=$('#adb');return b?b.getAttribute('aria-pressed')==='true':true};
function setAd(on){
 const b=$('#adb');if(!b)return;
 b.setAttribute('aria-pressed',String(on));b.classList.toggle('p',on);
 $('#f4w').hidden=!on;const t=$('#trow');if(t)t.hidden=on;
 if(on){const s=$('#f2').value,f=$('#f4');if(!f.value||f.value<s)f.value=s}}
function okRange(d,en){
 if(!d){toast('Pick a start date');return false}
 if(en&&en<d){toast('The end date can\u2019t be before the start date');return false}
 if(en&&diff(d,en)>MAXD-1){toast('Events can be up to '+MAXD+' days long');return false}
 return true}

/* ---------- Forms ---------- */
const dates=(s,en,on)=>`<div class="dtrow"><div><label class="lab" for="f2">Starts</label><input id="f2" type="date" value="${s}"></div><div id="f4w"${on?'':' hidden'}><label class="lab" for="f4">Ends</label><input id="f4" type="date" value="${en}"></div></div>`;
const adBtn=on=>`<div class="row"><button class="btn${on?' p':''}" type="button" id="adb" data-act="adTog" aria-pressed="${on}">All day</button></div>`;
const timeRow=(t,on)=>`<div id="trow"${on?' hidden':''}><label class="lab" for="f3">Time</label><input id="f3" type="time" value="${t||''}"></div>`;

sheetEvent=function(k){
 const gt=(S.gCals||[]).filter(c=>c.write_target);
 sheet(`<h2>New event</h2><input id="f1" placeholder="Event title">${adBtn(false)}${dates(k,k,false)}${timeRow('',false)}${gt.length?`<small style="color:var(--mut)">Also sent to Google Calendar: ${gt.map(c=>esc(c.name)).join(', ')}</small>`:''}
 <div class="row"><button class="btn p" data-act="saveEv">Save event</button><button class="btn" data-act="close">Cancel</button></div>`)};

const _se=sheetEditEv;
sheetEditEv=function(e){
 if(e.src==='google'&&!e.editable)return _se(e);
 const sp=span(e),ad=!e.time,fixed=e.src==='google'&&e.multi;
 sheet(`<h2>Edit event</h2><input id="f1" value="${esc(e.title)}">${fixed?'':adBtn(ad)}${dates(sp.s,sp.e,ad)}${fixed?'':timeRow(e.time,ad)}
 <div class="row"><button class="btn" data-act="mvDay" data-n="1">+1 day</button><button class="btn" data-act="mvDay" data-n="7">+1 week</button></div>
 <div class="row"><button class="btn p" data-act="saveEdit" data-id="${e.id}">Save</button><button class="btn" data-act="delEvAsk" data-id="${e.id}">Delete</button><button class="btn" data-act="close">Cancel</button></div>`)};

/* ---------- Actions ---------- */
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act,id=b.dataset.id;
 if(a==='adTog'){setAd(b.getAttribute('aria-pressed')!=='true')}
 else if(a==='mvDay'){
  e.stopImmediatePropagation();const n=+b.dataset.n;
  ['#f2','#f4'].forEach(q=>{const i=$(q);if(i&&i.value)i.value=ymd(addD(new Date(i.value+'T12:00'),n))})}
 else if(a==='saveEv'){
  e.stopImmediatePropagation();
  const t=$('#f1').value.trim();if(!t){toast('Give the event a name');return}
  const ad=isAd(),d=$('#f2').value,en=ad?$('#f4').value:'';
  if(!okRange(d,en))return;
  const ev={title:t,date:d,time:ad?'':$('#f3').value,end:ad&&en>d?en:''};
  closeSheet();run(()=>api.addEvent(ev))}
 else if(a==='saveEdit'){
  e.stopImmediatePropagation();
  const t=$('#f1').value.trim();if(!t){toast('Give the event a name');return}
  const ev=S.events.find(x=>x.id===id);if(!ev)return;
  const ad=isAd(),d=$('#f2').value,en=ad?$('#f4').value:'';
  if(!okRange(d,en))return;
  const f={title:t,date:d,time:ad?'':($('#f3')?$('#f3').value:''),end:ad&&en>d?en:''};
  closeSheet();run(()=>api.updateEvent(ev,f))}},true);
document.addEventListener('change',e=>{
 if(e.target.id==='f2'){const f=$('#f4');if(f&&f.value&&f.value<e.target.value)f.value=e.target.value}});

/* ---------- Saving ---------- */
sbApi.addEvent=async function(e){
 const end=e.end&&e.end>e.date&&!e.time?e.end:null,n=end?diff(e.date,end)+1:1;
 for(let i=0;i<n;i++)S.events.push({id:'t'+uid(),title:e.title,date:ymd(addD(new Date(e.date+'T12:00'),i)),time:e.time||'',ts:Date.now(),by:ME&&ME.id,multi:n>1,s:e.date,e:end||e.date,ext:'',cal:''});
 soft();
 chk(await sb.from('events').insert({title:e.title,date:e.date,time:e.time||'',end_date:end}))};
sbApi.updateEvent=async function(e,f){
 if(e.src==='google'){await sbApi.gCall('update-event',{event_id:e.id,title:f.title,date:f.date,time:f.time||'',end_date:f.time?undefined:(f.end||f.date)});return}
 chk(await sb.from('events').update({title:f.title,date:f.date,time:f.time||'',end_date:f.time?null:(f.end&&f.end>f.date?f.end:null)}).eq('id',e.id))};
sbApi.delEvent=async function(e){
 if(e.src==='google'){await sbApi.gCall('delete-event',{event_id:e.id});return}
 const sp=span(e);
 S.events=S.events.filter(x=>x.id!==e.id);soft();
 undo('Event deleted',()=>api.addEvent({title:e.title,date:sp.s,end:sp.e>sp.s?sp.e:'',time:e.time}));
 chk(await sb.from('events').delete().eq('id',e.id))};
})();
