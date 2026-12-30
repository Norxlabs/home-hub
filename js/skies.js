/* ===== Weather backgrounds: sky colors with moving sun glow, stars, clouds, rain, snow, fog and lightning ===== */
(function(){
const sky=c=>c<=1?'clear':c===2?'partly':c===3?'cloud':c<50?'fog':c<70?'rain':c<80?'snow':c<85?'rain':c<90?'snow':'storm';
const mins=s=>{const m=/T(\d\d):(\d\d)/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
function isNight(){
 const d=new Date(),n=d.getHours()*60+d.getMinutes(),r=W&&W.daily&&W.daily[0],a=r&&mins(r.sunrise),b=r&&mins(r.sunset);
 return a==null||b==null?(d.getHours()<6||d.getHours()>=18):(n<a||n>=b)}
const R=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const an=(dur,off)=>'animation-duration:'+dur.toFixed(2)+'s;animation-delay:-'+(((Date.now()/1000)+off)%dur).toFixed(2)+'s;';
/* Moon phase from the date: 0 = new, .25 = first quarter, .5 = full, .75 = last quarter. Reference new moon: Jan 6 2000, 18:14 UTC. */
function moonPhase(){const p=((Date.now()-Date.UTC(2000,0,6,18,14))/864e5/29.530588853)%1;return p<0?p+1:p}
function moon(){
 const p=moonPhase(),q=p<.5?p:1-p,c=Math.cos(2*Math.PI*q),rx=22*Math.abs(c),sw=c>0?0:1,lit=(1-Math.cos(2*Math.PI*p))/2;
 const svg='<svg viewBox="0 0 44 44" aria-hidden="true"'+(p>.5?' style="transform:scaleX(-1)"':'')+'><circle cx="22" cy="22" r="21.5" fill="rgba(246,241,216,.1)" stroke="rgba(246,241,216,.22)" stroke-width="1"/>'+(lit>.01?'<path d="M22 0A22 22 0 0 1 22 44A'+rx.toFixed(2)+' 22 0 0 '+sw+' 22 0Z" fill="#f6f1d8"/>':'')+'</svg>';
 return '<i class="mo" style="filter:drop-shadow(0 0 '+(3+9*lit).toFixed(1)+'px rgba(246,241,216,'+(.12+.4*lit).toFixed(2)+'))">'+svg+'</i>'}
/* Cloud sizes and how many of each kind. Partly cloudy gets a few distinct white clouds; overcast fills the sky. */
const NC={partly:4,cloud:8,rain:6,storm:7,snow:5};
const SZ={partly:[170,120],cloud:[300,170],rain:[260,160],storm:[280,160],snow:[240,140]};
const TOP={partly:52,cloud:68,rain:40,storm:45,snow:55};
function fx(k,nt){
 let h='';
 const add=(c,s)=>{h+='<i class="'+c+'" style="'+s+'"></i>'};
 if(!nt&&(k==='clear'||k==='partly'))add('sun','');
 if(nt&&(k==='clear'||k==='partly')){
  h+=moon();
  for(let i=0;i<46;i++){
   const big=i%9===0,s=big?3+R(i)*1.5:.8+R(i)*1.4,warm=R(i+13)>.72;
   add('star'+(big?' starbig':'')+(warm?' starwarm':''),'left:'+(R(i+7)*100).toFixed(1)+'%;top:'+(R(i+19)*78).toFixed(1)+'%;width:'+s.toFixed(1)+'px;height:'+s.toFixed(1)+'px;'+an(2.5+R(i+3)*4,R(i)*6))}
  add('ss','left:'+(8+R(5)*30).toFixed(0)+'%;top:'+(6+R(9)*20).toFixed(0)+'%;'+an(14,3))}
 const nc=NC[k]||0,sz=SZ[k]||[200,100];
 for(let i=0;i<nc;i++){
  const w=sz[0]+R(i+31)*sz[1],g=w*(k==='partly'?.42:.48),t=k==='partly'?4+R(i+11)*TOP[k]:(i/nc)*TOP[k]+R(i+11)*10;
  add('cl','top:'+t.toFixed(0)+'%;width:'+w.toFixed(0)+'px;height:'+g.toFixed(0)+'px;opacity:'+(.7+R(i+51)*.3).toFixed(2)+';'+an(80+R(i+5)*70,R(i+2)*150))}
 if(k==='rain'||k==='storm'){const n=k==='storm'?60:46;for(let i=0;i<n;i++)add('rn','left:'+(R(i+60)*110-5).toFixed(1)+'%;height:'+(14+R(i+80)*16).toFixed(0)+'px;opacity:'+(.35+R(i+90)*.5).toFixed(2)+';'+an(.6+R(i+70)*.4,R(i)*3))}
 if(k==='snow')for(let i=0;i<40;i++){const s=3+R(i+20)*4;add('fl','left:'+(R(i+60)*100).toFixed(1)+'%;width:'+s.toFixed(1)+'px;height:'+s.toFixed(1)+'px;opacity:'+(.55+R(i+90)*.4).toFixed(2)+';'+an(7+R(i+70)*7,R(i)*10))}
 if(k==='fog')for(let i=0;i<3;i++)add('fg','top:'+(15+i*28)+'%;'+an(14+i*4,i*3));
 if(k==='storm')add('fh',an(7,0));
 return h}
function apply(el,code){
 const k=sky(code),nt=isNight();
 el.dataset.s=k+(nt?'n':'d');el.dataset.sky=k;
 if(nt)el.dataset.night='1';else delete el.dataset.night;
 el.classList.add('wxscene');
 const d=document.createElement('div');d.className='wxfx';d.setAttribute('aria-hidden','true');d.innerHTML=fx(k,nt);
 el.insertBefore(d,el.firstChild)}
function dec(){
 if(typeof W==='undefined'||!W||!W.current)return;
 document.querySelectorAll('#main .wxhead:not([data-s]),#main .hc[data-act=tab][data-t=weather]:not([data-s])').forEach(e=>apply(e,W.current.code))}

const G=(a,b,c)=>'linear-gradient(180deg,'+a+' 0%,'+b+' 60%,'+c+' 100%)';
/* A cloud is a cluster of soft round puffs with a shaded underside, drawn with gradients (no blur filter, so it stays smooth). */
const PF=(rgb,a)=>'radial-gradient(closest-side,rgba('+rgb+','+a+') 0%,rgba('+rgb+','+(a*.6).toFixed(2)+') 50%,rgba('+rgb+',0) 100%)';
const PUFFS=[[0,58,42,62],[16,30,44,78],[38,8,48,92],[62,28,40,78],[80,56,38,60],[28,52,50,56]];
const layer=(rgb,a,dy)=>PUFFS.map(p=>PF(rgb,a)+' '+p[0]+'% '+Math.min(100,p[1]+dy)+'%/'+p[2]+'% '+p[3]+'% no-repeat').join(',');
const CL=(top,ta,shade,sa)=>'background:'+layer(top,ta,0)+','+layer(shade,sa,16);
const st=document.createElement('style');
st.textContent=
 '.wxscene{position:relative;overflow:hidden!important;color:#fff;isolation:isolate;text-shadow:0 1px 3px rgba(0,0,0,.25)}'+
 '.wxscene>*:not(.wxfx){position:relative;z-index:1}'+
 '.wxscene h3,.wxscene small,.wxscene .sub{color:rgba(255,255,255,.88)!important}'+
 '.wxscene b,.wxscene span{color:#fff}'+
 '.wxscene .wxd>div{background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'+
 '.wxscene.wxscene[data-sky=clear]{background:'+G('#1e6fd0','#4ea3ee','#8fcaf7')+'}'+
 '.wxscene.wxscene[data-sky=partly]{background:'+G('#3a7fc4','#6aa8dc','#a3c8e6')+'}'+
 '.wxscene.wxscene[data-sky=cloud]{background:'+G('#5a7389','#8199ab','#a9bbc7')+'}'+
 '.wxscene.wxscene[data-sky=fog]{background:'+G('#74848e','#97a5ad','#b9c3c9')+'}'+
 '.wxscene.wxscene[data-sky=rain]{background:'+G('#34475a','#506679','#6f8597')+'}'+
 '.wxscene.wxscene[data-sky=snow]{background:'+G('#647f96','#8ea8bb','#bfd0dc')+'}'+
 '.wxscene.wxscene[data-sky=storm]{background:'+G('#1d2634','#38475c','#53647a')+'}'+
 '.wxscene.wxscene[data-sky=clear][data-night]{background:'+G('#070d24','#14285a','#27468a')+'}'+
 '.wxscene.wxscene[data-sky=partly][data-night]{background:'+G('#0b1430','#1b3068','#31508f')+'}'+
 '.wxscene.wxscene[data-sky=cloud][data-night]{background:'+G('#161e2a','#2a3745','#3f4e5e')+'}'+
 '.wxscene.wxscene[data-sky=fog][data-night]{background:'+G('#20272d','#38424a','#515c64')+'}'+
 '.wxscene.wxscene[data-sky=rain][data-night]{background:'+G('#0f1620','#202d3b','#34475a')+'}'+
 '.wxscene.wxscene[data-sky=snow][data-night]{background:'+G('#1f2e40','#3c5068','#62788f')+'}'+
 '.wxscene.wxscene[data-sky=storm][data-night]{background:'+G('#080c12','#161e2a','#2a3646')+'}'+
 '.wxfx{position:absolute;left:0;top:0;right:0;bottom:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit}'+
 '.wxfx i{position:absolute;display:block;animation-timing-function:linear;animation-iteration-count:infinite}'+
 '.wxfx .sun{right:-30px;top:-40px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(255,244,190,.95) 0,rgba(255,220,120,.45) 25%,rgba(255,220,120,0) 62%);animation:wxpulse 6s ease-in-out infinite}'+
 '@keyframes wxpulse{50%{transform:scale(1.08);opacity:.85}}'+
 '.wxfx .star{border-radius:50%;background:#fff;border:0;padding:0;box-shadow:0 0 3px 1px rgba(255,255,255,.55);animation-name:wxtw;animation-timing-function:ease-in-out}'+
 '.wxfx .star.starwarm{background:#ffe9b8;box-shadow:0 0 4px 1px rgba(255,214,140,.5)}'+
 '.wxfx .star.starbig{background:#fff;box-shadow:0 0 8px 2px rgba(190,215,255,.7)}'+
 '.wxfx .star.starbig::before,.wxfx .star.starbig::after{content:"";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}'+
 '.wxfx .star.starbig::before{width:24px;height:1px;background:linear-gradient(90deg,rgba(255,255,255,0),#fff,rgba(255,255,255,0))}'+
 '.wxfx .star.starbig::after{width:1px;height:24px;background:linear-gradient(180deg,rgba(255,255,255,0),#fff,rgba(255,255,255,0))}'+
 '@keyframes wxtw{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}'+
 '.wxfx .mo{right:34px;top:24px;width:44px;height:44px;animation:none}'+
 '.wxfx .mo svg{display:block;width:100%;height:100%;overflow:visible}'+
 '.wxfx .ss{width:80px;height:1.5px;border-radius:2px;background:linear-gradient(90deg,rgba(255,255,255,0),#fff);animation-name:wxss}'+
 '@keyframes wxss{0%,86%{opacity:0;transform:rotate(25deg) translateX(0)}88%{opacity:1}100%{opacity:0;transform:rotate(25deg) translateX(260px)}}'+
 '.wxfx .cl{left:0;animation-name:wxcl}'+
 '@keyframes wxcl{from{transform:translateX(-100%)}to{transform:translateX(100vw)}}'+
 '.wxscene[data-sky=partly] .wxfx .cl{'+CL('255,255,255',.95,'150,175,205',.4)+'}'+
 '.wxscene[data-sky=cloud] .wxfx .cl{'+CL('238,243,248',.85,'96,112,128',.55)+'}'+
 '.wxscene[data-sky=snow] .wxfx .cl{'+CL('235,242,248',.7,'120,140,158',.4)+'}'+
 '.wxscene[data-sky=rain] .wxfx .cl{'+CL('150,165,180',.8,'40,52,66',.6)+'}'+
 '.wxscene[data-sky=storm] .wxfx .cl{'+CL('96,108,124',.85,'18,24,34',.7)+'}'+
 '.wxscene[data-night][data-sky=partly] .wxfx .cl{'+CL('120,140,175',.55,'40,55,90',.5)+'}'+
 '.wxscene[data-night][data-sky=cloud] .wxfx .cl{'+CL('110,125,145',.7,'30,40,52',.6)+'}'+
 '.wxscene[data-night][data-sky=snow] .wxfx .cl{'+CL('140,160,185',.5,'50,65,85',.5)+'}'+
 '.wxscene[data-night][data-sky=rain] .wxfx .cl{'+CL('70,85,100',.8,'15,22,30',.6)+'}'+
 '.wxscene[data-night][data-sky=storm] .wxfx .cl{'+CL('50,60,75',.85,'8,12,18',.7)+'}'+
 '.wxfx .rn{top:-40px;width:1.5px;background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.75));animation-name:wxrn}'+
 '@keyframes wxrn{from{transform:translate(0,0) rotate(12deg)}to{transform:translate(-110px,540px) rotate(12deg)}}'+
 '.wxfx .fl{top:-10px;border-radius:50%;background:#fff;animation-name:wxsn}'+
 '@keyframes wxsn{0%{transform:translate(0,0)}33%{transform:translate(16px,150px)}66%{transform:translate(-12px,300px)}100%{transform:translate(10px,460px)}}'+
 '.wxfx .fg{left:-20%;width:140%;height:50px;border-radius:50px;background:rgba(255,255,255,.18);filter:blur(14px);animation-name:wxfg;animation-direction:alternate;animation-timing-function:ease-in-out}'+
 '@keyframes wxfg{from{transform:translateX(-6%)}to{transform:translateX(6%)}}'+
 '.wxfx .fh{left:0;top:0;width:100%;height:100%;background:#fff;opacity:0;animation-name:wxfh}'+
 '@keyframes wxfh{0%,90%,100%{opacity:0}92%{opacity:.55}93%{opacity:.05}95%{opacity:.6}97%{opacity:0}}'+
 '@media(prefers-reduced-motion:reduce){.wxfx i{animation:none!important}.wxfx .rn,.wxfx .fl,.wxfx .fh,.wxfx .ss{display:none}}';
document.head.appendChild(st);

let raf=0;
const m=$('#main');
if(m)new MutationObserver(()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(dec)}).observe(m,{childList:true,subtree:true});
dec();
})();
