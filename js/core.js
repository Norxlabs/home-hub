/* ===== Shared helpers and app state ===== */
const COLS=['To Do','Doing','Done'],PAL=['#f4b183','#9dc3e6','#a9d18e','#ffd966','#c9a7eb'];
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pad=n=>String(n).padStart(2,'0'),ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,uid=()=>Math.random().toString(36).slice(2);
const people=()=>PROF.length?PROF.map(p=>p.name):CONFIG.PEOPLE;
const hue=n=>PAL[Math.max(0,people().indexOf(n))%PAL.length];
let S={events:[],chores:[],lists:[],recipes:[],notes:[]},UI={tab:'home',month:new Date(),list:null,online:false,recipe:null,step:0,got:{},q:'',sort:'new',src:'all',did:{},cur:new Date(),cv:'month'},pick='';
let SESSION=null,sb=null,ME=null,PROF=[],rt=0,seenNotes=null,sbLive=false;
let SEEN=(()=>{try{return +localStorage.getItem('hubSeen')||Date.now()-864e5}catch(e){return Date.now()-864e5}})();
const head=(t,btn)=>`<div class="hd"><h1>${t}</h1>${btn}</div>`;
const fmtT=t=>t?new Date('2000-01-01T'+t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'All day';
const byTime=(a,b)=>a.time.localeCompare(b.time);
const addD=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const ago=ms=>{const m=Math.round((Date.now()-ms)/6e4);return m<1?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const nm=id=>(PROF.find(p=>p.id===id)||{}).name||'Someone';
function toast(t,ms=3500){const d=document.createElement('div');d.id='toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),ms)}
const sheet=h=>{$('#ov').innerHTML=`<div class="ov"><div class="sh">${h}</div></div>`},closeSheet=()=>{$('#ov').innerHTML=''};
