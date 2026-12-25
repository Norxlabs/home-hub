/* ===== Weather: header with location buttons, hidden city search, place name, sky-colored top ===== */
(function(){
async function nameLoc(){
 const L=getLoc();if(!L||L.name||CONFIG.WEATHER_DEMO)return;
 try{const r=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+L.lat+'&longitude='+L.lon+'&localityLanguage=en');
  const j=await r.json(),n=[j.city||j.locality,j.principalSubdivision].filter(Boolean).join(', ');
  if(n){saveLoc(Object.assign({},L,{name:n}));if((UI.tab==='home'||UI.tab==='weather')&&!$('#ov .ov')&&!['wxc','ni','rq','nn'].includes(document.activeElement.id))render()}}
 catch(x){}}
const _lw=loadWx;loadWx=async function(){await _lw();await nameLoc()};
const _cw=cardWx;cardWx=function(){const h=_cw(),n=(getLoc()||{}).name;return n&&!CONFIG.WEATHER_DEMO?h.replace('<h3>Weather</h3>','<h3>Weather \u00b7 '+esc(n)+'</h3>'):h};

const sky=(c,h)=>c<=1?(h<6||h>=18?'night':'clear'):c<=3?'cloud':c<50?'fog':c<70?'rain':c<80?'snow':c<85?'rain':c<90?'snow':'storm';

function wxHead(){
 const L=getLoc(),place=L?(L.name||'Current location'):'Set your location';
 return `<div class="hd"><div style="flex:1;min-width:0"><h1>Weather</h1><div class="sub">${esc(place)}</div></div><button class="btn sq" data-act="loc" aria-label="Use this device\u2019s location">\ud83d\udccd</button><button class="btn sq" data-act="wxsearch" aria-label="Search for a city">\ud83d\udd0d</button></div>`
  +(UI.wxs?`<div class="add"><input id="wxc" placeholder="City, for example Boston" enterkeyhint="search" autocomplete="off"><button class="btn p" data-act="wxcity">Set city</button></div>`:'')
  +(WXERR?`<small class="warn">${esc(WXERR)}</small>`:'')}

viewWeather=function(){
 const head=wxHead();
 if(!W)return head+`<div class="wxs">${getLoc()&&!WXERR?'<div class="empty">Loading\u2026</div>':'<div class="hc"><span>Show the forecast for where you are.</span><div class="row"><button class="btn p" data-act="loc">Use this device\u2019s location</button></div></div>'}</div>`;
 const c=W.current,d0=W.daily[0],w=WX(c.code),now=Date.now(),hrs=W.hourly.filter(x=>x.t>now-36e5).slice(0,24);
 const mn=Math.min(...W.daily.map(d=>d.lo)),mx=Math.max(...W.daily.map(d=>d.hi)),sp=(mx-mn)||1;
 return head+`<div class="wxs"><div class="wxhead" data-sky="${sky(c.code,new Date().getHours())}"><b>${deg(c.temp)}</b><span>${w[0]} ${w[1]}</span><small>H:${deg(d0.hi)}  L:${deg(d0.lo)}</small></div>
 <div class="hc"><h3>Hourly forecast</h3><div class="hrs">${hrs.map((x,i)=>hrCell(x,i?'':'Now')).join('')}</div></div>
 <div class="hc"><h3>7-day forecast</h3>${W.daily.map((d,i)=>`<button class="wr" data-act="wday" data-id="${i}"><span class="dn">${i?new Date(d.date+'T12:00').toLocaleDateString(undefined,{weekday:'short'}):'Today'}</span><span class="di">${WX(d.code)[0]}${d.pop>=30?`<em>${d.pop}%</em>`:''}</span><span class="lo">${deg(d.lo)}</span><span class="rb2"><i style="left:${(d.lo-mn)/sp*100}%;width:${Math.max(8,(d.hi-d.lo)/sp*100)}%"></i></span><span class="hi">${deg(d.hi)}</span></button>`).join('')}</div>
 <div class="tiles"><div class="hc"><h3>Feels like</h3><b>${deg(c.feels)}</b></div><div class="hc"><h3>Humidity</h3><b>${Math.round(c.humidity)}%</b></div><div class="hc"><h3>Wind</h3><b>${Math.round(c.wind)} mph</b></div></div></div>`};

document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='wxsearch'){UI.wxs=!UI.wxs;render();if(UI.wxs){const i=$('#wxc');i&&i.focus()}}
 else if(a==='wxcity'||a==='loc')UI.wxs=false});
})();
