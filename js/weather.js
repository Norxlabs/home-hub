/* ===== Weather: Open-Meteo forecast, location, and the weather views ===== */
/* Colored line icons (same style as the menu icons) used everywhere a weather emoji used to be. They size with the text around them. */
const WI=(()=>{
 const sv=b=>'<svg class="wi" viewBox="0 0 48 48" width="1em" height="1em" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+b+'</svg>';
 const cp='M14 38h20a8.5 8.5 0 0 0 1.4-16.9A12 12 0 0 0 12.2 24 7 7 0 0 0 14 38Z';
 const cloud=(f,s,t)=>'<path d="'+cp+'" fill="'+f+'" stroke="'+s+'"'+(t?' transform="'+t+'"':'')+'/>';
 const sun='<circle cx="24" cy="24" r="8" fill="#ffc83d" stroke="#f59e0b"/><path d="M36.5 24H41M32.8 32.8 36 36M24 36.5V41M15.2 32.8 12 36M11.5 24H7M15.2 15.2 12 12M24 11.5V7M32.8 15.2 36 12" stroke="#f59e0b"/>';
 const L=['#eef3f8','#9db0c2'],G=['#c6d0da','#7f93a6'],D=['#9aa9b8','#5f7286'];
 return{
  clear:sv(sun),
  moon:sv('<path d="M30 8a16 16 0 1 0 10 28 13 13 0 0 1-10-28Z" fill="#f6dd8a" stroke="#d4a72c"/>'),
  partly:sv('<g transform="translate(-.8 -.8) scale(.7)">'+sun+'</g>'+cloud(L[0],L[1],'translate(9 8) scale(.82)')),
  cloud:sv(cloud(G[0],G[1],'translate(10 -2) scale(.8)')+cloud(L[0],L[1],'translate(-1 3)')),
  fog:sv(cloud(L[0],L[1],'translate(0 -6)')+'<path d="M12 36.5h24M16 42h16" stroke="#9db0c2"/>'),
  drizzle:sv(cloud(G[0],G[1],'translate(0 -4)')+'<path d="M17 36l-1.5 4M25 36l-1.5 4M33 36l-1.5 4" stroke="#4aa3f0"/>'),
  rain:sv(cloud(G[0],G[1],'translate(0 -4)')+'<path d="M16 35l-2.5 7M24 35l-2.5 7M32 35l-2.5 7" stroke="#2f86e8"/>'),
  snow:sv(cloud(L[0],L[1],'translate(0 -4)')+'<g fill="#7cc8f7" stroke="#4aa3df" stroke-width="1.4"><circle cx="16" cy="38" r="2"/><circle cx="24" cy="43" r="2"/><circle cx="32" cy="38" r="2"/></g>'),
  storm:sv(cloud(D[0],D[1],'translate(0 -6)')+'<path d="M26 28 19 39h5l-2 8 9-12h-5l3-7Z" fill="#ffc83d" stroke="#f59e0b" stroke-width="1.6"/>'),
  sunrise:sv('<path d="M6 38h36" stroke="#9db0c2"/><path d="M14 38a10 10 0 0 1 20 0" fill="#ffc83d" stroke="#f59e0b"/><path d="M24 20V8M19 13l5-5 5 5" stroke="#f08a24"/>'),
  sunset:sv('<path d="M6 38h36" stroke="#9db0c2"/><path d="M14 38a10 10 0 0 1 20 0" fill="#ffc83d" stroke="#f59e0b"/><path d="M24 8v12M19 15l5 5 5-5" stroke="#f08a24"/>')}})();
(()=>{const s=document.createElement('style');s.textContent='.wi{display:inline-block;width:1em;height:1em;vertical-align:-.14em;flex:none}.sumt .ti .wi{width:26px;height:26px}';document.head.appendChild(s)})();
const WX=c=>c===0?[WI.clear,'Clear']:c<3?[WI.partly,'Partly cloudy']:c===3?[WI.cloud,'Cloudy']:c<50?[WI.fog,'Fog']:c<60?[WI.drizzle,'Drizzle']:c<70?[WI.rain,'Rain']:c<80?[WI.snow,'Snow']:c<85?[WI.rain,'Showers']:c<90?[WI.snow,'Snow showers']:[WI.storm,'Thunderstorms'];
let W=null,WXERR='',LOCASKED=false;
const deg=n=>Math.round(n)+'°',ico=(c,h)=>c<=1&&(h<6||h>=18)?WI.moon:WX(c)[0],hr=d=>d.toLocaleTimeString([],{hour:'numeric'}).replace(/\s/g,'').toLowerCase();
/* Location order: CONFIG.LAT/LON, then the saved location (device or city), else none. */
const getLoc=()=>{if(CONFIG.LAT!=null)return{lat:CONFIG.LAT,lon:CONFIG.LON};try{return JSON.parse(localStorage.getItem('hubLoc'))}catch(e){return null}};
const saveLoc=l=>{try{localStorage.setItem('hubLoc',JSON.stringify(l))}catch(e){}};
function demoWx(){
 const n=new Date(),codes=[2,0,61,3,63,1,71],his=[48,52,44,41,46,55,36],los=[36,38,35,30,37,40,26],pops=[10,0,70,20,85,5,60],wind=[8,6,14,10,18,7,12],uv=[1,2,1,1,1,3,1],hourly=[],daily=[];
 for(let d=0;d<7;d++){
  const day=new Date(n.getFullYear(),n.getMonth(),n.getDate()+d),k=ymd(day);
  daily.push({date:k,code:codes[d],hi:his[d],lo:los[d],pop:pops[d],sunrise:k+'T07:12',sunset:k+'T16:38',uv:uv[d],wind:wind[d]});
  for(let h=0;h<24;h++){const f=Math.sin((h-9)/24*2*Math.PI)*.5+.5;hourly.push({t:new Date(day.getFullYear(),day.getMonth(),day.getDate(),h).getTime(),temp:los[d]+(his[d]-los[d])*f,code:codes[d],pop:Math.max(0,Math.round(pops[d]*(.6+.4*Math.sin(h/3))))})}}
 const cur=hourly[n.getHours()];
 return{current:{temp:cur.temp,feels:cur.temp-4,code:codes[0],humidity:64,wind:8},hourly,daily}}
function normWx(j){
 const H=j.hourly,D=j.daily,c=j.current;
 return{current:{temp:c.temperature_2m,feels:c.apparent_temperature,code:c.weather_code,humidity:c.relative_humidity_2m,wind:c.wind_speed_10m},
  hourly:H.time.map((t,i)=>({t:new Date(t).getTime(),temp:H.temperature_2m[i],code:H.weather_code[i],pop:H.precipitation_probability[i]||0})),
  daily:D.time.map((d,i)=>({date:d,code:D.weather_code[i],hi:D.temperature_2m_max[i],lo:D.temperature_2m_min[i],pop:D.precipitation_probability_max[i]||0,sunrise:D.sunrise[i],sunset:D.sunset[i],uv:D.uv_index_max[i],wind:D.wind_speed_10m_max[i]}))}}
async function loadWx(){
 if(CONFIG.WEATHER_DEMO)W=demoWx();
 else{const L=getLoc();
  if(!L){if(!LOCASKED){LOCASKED=true;useLoc(true)}return}
  try{const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,uv_index_max,wind_speed_10m_max&temperature_unit=${CONFIG.UNIT}&wind_speed_unit=mph&timezone=auto&forecast_days=7`);
   if(!r.ok)throw new Error('Weather service '+r.status);W=normWx(await r.json());WXERR=''}
  catch(e){WXERR='Could not load the forecast. '+(W?'Showing the last forecast.':'Check your connection.')}}
 if((UI.tab==='home'||UI.tab==='weather')&&!$('#ov .ov')&&!['wxc','ni','rq','nn'].includes(document.activeElement.id))render()}
function useLoc(silent){
 if(!navigator.geolocation){WXERR='Location is not available on this device. Enter a city instead.';render();return}
 navigator.geolocation.getCurrentPosition(p=>{saveLoc({lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2),name:''});WXERR='';W=null;loadWx()},
  ()=>{WXERR='Could not get this device’s location. Allow location for this site, or enter a city below.';if(!silent)toast('Could not get your location');render()},{timeout:10000,maximumAge:3600e3})}
async function setCity(q){
 if(!q)return toast('Type a city name');
 try{const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name='+encodeURIComponent(q));const j=await r.json(),x=j.results&&j.results[0];
  if(!x)return toast('Could not find that place');
  saveLoc({lat:+x.latitude.toFixed(2),lon:+x.longitude.toFixed(2),name:[x.name,x.admin1].filter(Boolean).join(', ')});WXERR='';W=null;toast('Location set to '+x.name);loadWx()}
 catch(e){toast('Could not look that up')}}
const locCard=()=>`<div class="hc"><h3>Location</h3>${WXERR?`<small class="warn">${esc(WXERR)}</small>`:''}<div class="row"><button class="btn" data-act="loc">Use this device’s location</button></div><div class="add"><input id="wxc" placeholder="City, for example Boston" enterkeyhint="search"><button class="btn p" data-act="wxcity">Set city</button></div></div>`;
const hrCell=(x,lab)=>{const d=new Date(x.t);return `<div><small>${lab||hr(d)}</small><span>${ico(x.code,d.getHours())}</span><em>${x.pop>=20?x.pop+'%':'&nbsp;'}</em><b>${deg(x.temp)}</b></div>`};
/* Hourly row with Sunrise and Sunset cells dropped in right after the hour each falls in. */
const sunCell=(s,rise)=>`<div class="sunc"><small>${fmtT(s.slice(11,16))}</small><span>${rise?WI.sunrise:WI.sunset}</span><em>&nbsp;</em><b>${rise?'Sunrise':'Sunset'}</b></div>`;
const hrRow=(hrs,first)=>{
 const ev=[];W.daily.forEach(d=>{if(d.sunrise)ev.push([d.sunrise,1]);if(d.sunset)ev.push([d.sunset,0])});
 let h='';
 hrs.forEach((x,i)=>{
  h+=hrCell(x,first&&!i?'Now':'');
  ev.forEach(e=>{const st=new Date(e[0]).getTime();if(st>=x.t&&st<x.t+36e5)h+=sunCell(e[0],e[1])})});
 return h};
function viewWeather(){
 if(!W)return `<div class="wxs">${getLoc()&&!WXERR?'<div class="empty">Loading…</div>':''}${locCard()}</div>`;
 const c=W.current,d0=W.daily[0],w=WX(c.code),now=Date.now(),hrs=W.hourly.filter(x=>x.t>now-36e5).slice(0,24);
 const mn=Math.min(...W.daily.map(d=>d.lo)),mx=Math.max(...W.daily.map(d=>d.hi)),sp=(mx-mn)||1;
 return `<div class="wxs"><div class="wxhead"><small>${CONFIG.WEATHER_DEMO?'My Location · sample data':((getLoc()||{}).name||'My Location')}</small><b>${deg(c.temp)}</b><span>${w[0]} ${w[1]}</span><small>H:${deg(d0.hi)}  L:${deg(d0.lo)}</small></div>
 <div class="hc"><h3>Hourly forecast</h3><div class="hrs">${hrRow(hrs,1)}</div></div>
 <div class="hc"><h3>7-day forecast</h3>${W.daily.map((d,i)=>`<button class="wr" data-act="wday" data-id="${i}"><span class="dn">${i?new Date(d.date+'T12:00').toLocaleDateString(undefined,{weekday:'short'}):'Today'}</span><span class="di">${WX(d.code)[0]}${d.pop>=30?`<em>${d.pop}%</em>`:''}</span><span class="lo">${deg(d.lo)}</span><span class="rb2"><i style="left:${(d.lo-mn)/sp*100}%;width:${Math.max(8,(d.hi-d.lo)/sp*100)}%"></i></span><span class="hi">${deg(d.hi)}</span></button>`).join('')}</div>
 <div class="tiles"><div class="hc"><h3>Feels like</h3><b>${deg(c.feels)}</b></div><div class="hc"><h3>Humidity</h3><b>${Math.round(c.humidity)}%</b></div><div class="hc"><h3>Wind</h3><b>${Math.round(c.wind)} mph</b></div></div>${CONFIG.WEATHER_DEMO?'':locCard()}</div>`}
function sheetDay(i){
 const d=W.daily[i],hrs=W.hourly.filter(x=>ymd(new Date(x.t))===d.date),t=x=>x?fmtT(x.slice(11,16)):'—',w=WX(d.code);
 sheet(`<h2>${new Date(d.date+'T12:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</h2>
 <div class="wxn"><span>${w[0]}</span><b>${deg(d.hi)}</b><small>${w[1]}<br>Low ${deg(d.lo)}</small></div>
 <div class="hrs">${hrRow(hrs)}</div>
 <div class="tiles"><div class="hc"><h3>Chance of rain</h3><b>${d.pop}%</b></div><div class="hc"><h3>Wind</h3><b>${Math.round(d.wind)} mph</b></div><div class="hc"><h3>UV index</h3><b>${Math.round(d.uv)}</b></div><div class="hc"><h3>Sunrise</h3><b>${t(d.sunrise)}</b></div><div class="hc"><h3>Sunset</h3><b>${t(d.sunset)}</b></div></div>
 <button class="btn p" data-act="close">Done</button>`)}
function cardWx(){
 if(!W)return `<div class="hc wide"><h3>Weather</h3>${WXERR?`<small class="warn">${esc(WXERR)}</small>`:(getLoc()?'<div class="empty">Loading…</div>':'')}${getLoc()&&!WXERR?'':'<div class="row"><button class="btn p" data-act="loc">Use my location</button><button class="btn" data-act="tab" data-t="weather">Enter a city</button></div>'}</div>`;
 const c=W.current,w=WX(c.code),d0=W.daily[0];
 return `<div class="hc wide" data-act="tab" data-t="weather"><h3>Weather</h3><div class="wxn"><span>${w[0]}</span><b>${deg(c.temp)}</b><small>${w[1]}<br>H:${deg(d0.hi)} L:${deg(d0.lo)}</small></div><div class="wxd">${W.daily.slice(0,5).map((d,i)=>`<div><small>${i?new Date(d.date+'T12:00').toLocaleDateString(undefined,{weekday:'short'}):'Today'}</small><span>${WX(d.code)[0]}</span><small>${deg(d.hi)} / ${deg(d.lo)}</small></div>`).join('')}</div></div>`}
