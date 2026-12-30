/* ===== Weather tab details, Apple Weather style: air quality, UV index, sunrise or sunset, wind, precipitation, feels like, humidity, visibility, pressure and moon phase ===== */
(function(){
let XD=null;
const F=()=>String(CONFIG.UNIT||'fahrenheit').toLowerCase()!=='celsius';
const kf=L=>L.lat+','+L.lon;
const num=n=>typeof n==='number'&&isFinite(n);
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
async function loadX(){
 if(CONFIG.WEATHER_DEMO)return;
 const L=getLoc();if(!L)return;
 const f=F();
 try{
  const u='https://api.open-meteo.com/v1/forecast?latitude='+L.lat+'&longitude='+L.lon+'&current=wind_gusts_10m,wind_direction_10m&hourly=dew_point_2m,visibility,uv_index,pressure_msl,precipitation&daily=precipitation_sum&temperature_unit='+(f?'fahrenheit':'celsius')+'&precipitation_unit='+(f?'inch':'mm')+'&wind_speed_unit=mph&timezone=auto&past_days=1&forecast_days=2';
  const a='https://air-quality-api.open-meteo.com/v1/air-quality?latitude='+L.lat+'&longitude='+L.lon+'&current=us_aqi&timezone=auto';
  const [r1,r2]=await Promise.all([fetch(u),fetch(a).catch(()=>null)]);
  if(!r1.ok)throw new Error('details '+r1.status);
  const j=await r1.json(),H=j.hourly,ct=j.current.time,i=H.time.indexOf(ct.slice(0,13)+':00');
  if(i<0)return;
  const di=j.daily.time.indexOf(ct.slice(0,10));
  let aqi=null;
  try{if(r2&&r2.ok){const k=await r2.json();aqi=k.current&&k.current.us_aqi}}catch(e){}
  const ph=H.precipitation.slice(i,i+24).map(v=>v||0),p24=ph.reduce((s,v)=>s+v,0);
  XD={key:kf(L),gust:j.current.wind_gusts_10m,dir:j.current.wind_direction_10m,dew:H.dew_point_2m[i],vis:H.visibility[i],uv:H.uv_index[i],pres:H.pressure_msl[i],dp:i>=3&&num(H.pressure_msl[i-3])?H.pressure_msl[i]-H.pressure_msl[i-3]:0,rain:di>=0?j.daily.precipitation_sum[di]:null,p24:p24,ph:ph,aqi:aqi};
 }catch(e){}
}
function moonInfo(){
 let p=((Date.now()-Date.UTC(2000,0,6,18,14))/864e5/29.530588853)%1;if(p<0)p+=1;
 const q=p<.5?p:1-p,c=Math.cos(2*Math.PI*q),rx=22*Math.abs(c),sw=c>0?0:1,lit=(1-Math.cos(2*Math.PI*p))/2;
 const name=p<.03||p>.97?'New moon':p<.22?'Waxing crescent':p<.28?'First quarter':p<.47?'Waxing gibbous':p<.53?'Full moon':p<.72?'Waning gibbous':p<.78?'Last quarter':'Waning crescent';
 const svg='<svg class="xm" viewBox="0 0 44 44" aria-hidden="true"'+(p>.5?' style="transform:scaleX(-1)"':'')+'><circle cx="22" cy="22" r="21.5" style="fill:var(--line)"/>'+(lit>.01?'<path d="M22 0A22 22 0 0 1 22 44A'+rx.toFixed(2)+' 22 0 0 '+sw+' 22 0Z" fill="#e8cf6a"/>':'')+'</svg>';
 return{name:name,lit:lit,svg:svg}}
const gz=p=>'<div class="xz"><i style="left:'+(cl(p,0,1)*100).toFixed(0)+'%"></i></div>';
const fillBar=(p,c)=>'<div class="xf'+(c?' '+c:'')+'"><i style="width:'+(cl(p,0,1)*100).toFixed(0)+'%"></i></div>';
function sunArc(a,b,nm){
 const day=nm>=a&&nm<=b,t=day?(nm-a)/((b-a)||1):(nm<a?0:1),u=1-t,x=10*u*u+120*u*t+110*t*t,y=40*u*u-40*u*t+40*t*t;
 return '<svg class="xw" viewBox="0 0 120 50" aria-hidden="true"><path d="M0 40H120" fill="none" style="stroke:var(--line)" stroke-width="1.5"/><path d="M10 40Q60 -20 110 40" fill="none" style="stroke:var(--mut)" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(day?6:4.5)+'" style="fill:'+(day?'var(--sun)':'var(--mut)')+'"/></svg>'}
function dial(p){
 const ang=-90+cl((p-980)/60,0,1)*180;
 return '<svg class="xd" viewBox="0 0 80 52" aria-hidden="true"><path d="M8 44A32 32 0 0 1 72 44" fill="none" style="stroke:var(--line)" stroke-width="6" stroke-linecap="round"/><g transform="rotate('+ang.toFixed(0)+' 40 44)"><path d="M40 44V19" fill="none" style="stroke:var(--ink)" stroke-width="2.5" stroke-linecap="round"/></g><circle cx="40" cy="44" r="3.5" style="fill:var(--ink)"/><text x="5" y="51" font-size="7" style="fill:var(--mut)">Low</text><text x="75" y="51" font-size="7" text-anchor="end" style="fill:var(--mut)">High</text></svg>'}
function rainBars(a,f){
 const mx=Math.max.apply(null,a.concat([f?0.05:1]));let r='';
 for(let k=0;k<a.length;k++){const h=Math.max(1.5,a[k]/mx*28);r+='<rect x="'+(k*4+.5)+'" y="'+(30-h).toFixed(1)+'" width="3" height="'+h.toFixed(1)+'" rx="1" style="fill:var(--rain)" opacity="'+(a[k]>0?1:.3)+'"/>'}
 return '<svg class="xb" viewBox="0 0 96 30" preserveAspectRatio="none" aria-hidden="true">'+r+'</svg>'}
function tscale(a,b,lo,hi){
 const sp=(hi-lo)||1,pa=cl((a-lo)/sp,0,1)*100,pb=cl((b-lo)/sp,0,1)*100;
 return '<div class="xz xtz"><u style="left:'+pb.toFixed(0)+'%"></u><i style="left:'+pa.toFixed(0)+'%"></i></div>'}
function xTiles(){
 const f=F(),c=W.current,d0=W.daily[0],d1=W.daily[1],L=getLoc(),X=XD&&L&&XD.key===kf(L)?XD:null;
 const t=x=>x?fmtT(x.slice(11,16)):'\u2014';
 const T=(lab,big,sub,extra)=>'<div class="hc xt"><h3>'+lab+'</h3><b class="xv">'+big+'</b>'+(sub?'<span class="xs">'+sub+'</span>':'')+(extra||'')+'</div>';
 const o=[];
 if(X&&num(X.aqi)){const a=Math.round(X.aqi),cat=a<=50?'Good':a<=100?'Moderate':a<=150?'Unhealthy for sensitive groups':a<=200?'Unhealthy':a<=300?'Very unhealthy':'Hazardous';o.push(T('Air quality',a,cat,gz(a/300)))}
 if(X&&num(X.uv)){const u=Math.round(X.uv),cat=u<=2?'Low':u<=5?'Moderate':u<=7?'High':u<=10?'Very high':'Extreme';o.push(T('UV index',u,cat+(num(d0.uv)?' \u00b7 Peak today '+Math.round(d0.uv):''),gz(X.uv/11)))}
 const nm=new Date().getHours()*60+new Date().getMinutes(),m=s=>+s.slice(11,13)*60+ +s.slice(14,16);
 if(d0.sunrise&&d0.sunset){
  const arc=sunArc(m(d0.sunrise),m(d0.sunset),nm);
  if(nm<m(d0.sunrise))o.push(T('Sunrise',t(d0.sunrise),'Sunset: '+t(d0.sunset),arc));
  else if(nm<m(d0.sunset))o.push(T('Sunset',t(d0.sunset),'Sunrise: '+t(d0.sunrise),arc));
  else o.push(T('Sunrise',t((d1||d0).sunrise),'Sunset: '+t(d0.sunset),arc))}
 const dirs=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
 let ws='',wx='';
 if(X&&num(X.dir)){ws=(num(X.gust)?'Gusts '+Math.round(X.gust)+' mph \u00b7 ':'')+'From '+dirs[Math.round(X.dir/22.5)%16];wx='<svg class="xc" viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="27" fill="none" style="stroke:var(--line)" stroke-width="2"/><g font-size="7" text-anchor="middle" style="fill:var(--mut)"><text x="30" y="10">N</text><text x="52" y="33">E</text><text x="30" y="55">S</text><text x="8" y="33">W</text></g><g transform="rotate('+Math.round(X.dir+180)+' 30 30)"><path d="M30 15L35 37L30 32L25 37Z" style="fill:var(--acc)"/></g></svg>'}
 o.push(T('Wind',Math.round(c.wind)+' <small>mph</small>',ws,wx));
 if(X&&num(X.rain)){const u=f?' in':' mm',dg=f?2:1;o.push(T('Precipitation',X.rain.toFixed(dg)+'<small>'+u+'</small>','Today \u00b7 Next 24 h: '+X.p24.toFixed(dg)+u,rainBars(X.ph,f)))}
 const df=c.feels-c.temp,lo=Math.min(d0.lo,c.temp,c.feels),hi=Math.max(d0.hi,c.temp,c.feels);
 o.push(T('Feels like',deg(c.feels),Math.abs(df)<2?'Similar to the actual temperature':df<0?'Feels colder than the actual temperature':'Feels warmer than the actual temperature',tscale(c.temp,c.feels,lo,hi)));
 o.push(T('Humidity',Math.round(c.humidity)+'%',X&&num(X.dew)?'The dew point is '+deg(X.dew)+' right now':'',fillBar(c.humidity/100)));
 if(X&&num(X.vis)){const mi=X.vis/1609.34,d=mi>=10?'Excellent':mi>=6?'Good':mi>=3?'Moderate':mi>=1?'Poor':'Very poor';o.push(T('Visibility',f?Math.round(mi)+'<small> mi</small>':Math.round(X.vis/1000)+'<small> km</small>',d,fillBar(mi/10,'va')))}
 if(X&&num(X.pres)){const tr=X.dp>1?'Rising':X.dp<-1?'Falling':'Steady';o.push(T('Pressure',f?(X.pres*0.02953).toFixed(2)+'<small> inHg</small>':Math.round(X.pres)+'<small> hPa</small>',tr,dial(X.pres)))}
 const mo=moonInfo();
 o.push(T('Moon',mo.name,Math.round(mo.lit*100)+'% illuminated',mo.svg));
 return '<div class="xg">'+o.join('')+'</div>'}
const st=document.createElement('style');
st.textContent='.xg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}'+
 '@media(min-width:701px){.xg{grid-template-columns:repeat(3,minmax(0,1fr))}}'+
 '.xt{position:relative;min-height:170px;gap:4px}'+
 '.xv{font-size:32px;font-weight:600;line-height:1.1}'+
 '.xv small{font-size:16px;font-weight:500;color:var(--mut)}'+
 '.xs{color:var(--mut);font-size:15px;line-height:1.25}'+
 '.xz{position:relative;height:6px;border-radius:3px;margin-top:auto;background:linear-gradient(90deg,#4caf7a,#e8c53a,#f08a24,#d94b3a,#9b4bc4)}'+
 '.xz.xtz{background:linear-gradient(90deg,#4aa3df,#e8c53a,#f08a24)}'+
 '.xz i{position:absolute;top:-3px;width:12px;height:12px;border-radius:50%;background:var(--ink);border:2px solid var(--card);transform:translateX(-50%)}'+
 '.xz u{position:absolute;top:-5px;width:16px;height:16px;border-radius:50%;border:2px solid var(--acc);transform:translateX(-50%);text-decoration:none}'+
 '.xf{height:6px;border-radius:3px;margin-top:auto;background:var(--line);overflow:hidden}'+
 '.xf i{display:block;height:100%;border-radius:3px;background:var(--rain)}'+
 '.xf.va i{background:var(--acc)}'+
 '.xw{margin-top:auto;width:100%;height:50px}'+
 '.xb{margin-top:auto;width:100%;height:30px}'+
 '.xc{position:absolute;right:12px;top:12px;width:60px;height:60px}'+
 '.xd{display:block;margin-top:auto;width:86px;height:56px;flex:none}'+
 '.xm{display:block;margin-top:auto;width:44px;height:44px;flex:none}';
document.head.appendChild(st);
const _lw=loadWx;
loadWx=async function(){await _lw();await loadX();if(UI.tab==='weather'&&!$('#ov .ov')&&!['wxc','ni','rq','nn'].includes(document.activeElement.id))render()};
const _vw=viewWeather;
viewWeather=function(){
 const h=_vw();if(!W)return h;
 const i=h.lastIndexOf('<div class="tiles">');if(i<0)return h;
 return h.slice(0,i)+xTiles()+'</div>'};
})();
