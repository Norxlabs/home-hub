/* ===== Weather additions: place name for device location, sky-colored header ===== */
(function(){
async function nameLoc(){
 const L=getLoc();if(!L||L.name||CONFIG.WEATHER_DEMO)return;
 try{const r=await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude='+L.lat+'&longitude='+L.lon+'&localityLanguage=en');
  const j=await r.json(),n=[j.city||j.locality,j.principalSubdivision].filter(Boolean).join(', ');
  if(n){saveLoc(Object.assign({},L,{name:n}));if((UI.tab==='home'||UI.tab==='weather')&&!$('#ov .ov')&&!['wxc','ni','rq','nn'].includes(document.activeElement.id))render()}}
 catch(x){}}
const _lw=loadWx;loadWx=async function(){await _lw();await nameLoc()};
const _cw=cardWx;cardWx=function(){const h=_cw(),n=(getLoc()||{}).name;return n&&!CONFIG.WEATHER_DEMO?h.replace('<h3>Weather</h3>','<h3>Weather · '+esc(n)+'</h3>'):h};
const sky=(c,h)=>c<=1?(h<6||h>=18?'night':'clear'):c<=3?'cloud':c<50?'fog':c<70?'rain':c<80?'snow':c<85?'rain':c<90?'snow':'storm';
const _vw=viewWeather;viewWeather=function(){const h=_vw();return W?h.replace('<div class="wxhead">','<div class="wxhead" data-sky="'+sky(W.current.code,new Date().getHours())+'">'):h};
})();
