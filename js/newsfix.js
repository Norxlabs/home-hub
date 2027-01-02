/* ===== What's new: a preview on Home, a safe popup, and earlier changes that stay available after Mark seen ===== */
(function(){
const KEY=()=>'hubNewsHist_'+(ME?ME.id:'x');
const SHOWN='hubNewsShown';
const WEEK=7*864e5;
const hist=()=>{let h=[];try{h=JSON.parse(localStorage.getItem(KEY()))||[]}catch(e){}return h.filter(x=>x&&Date.now()-x.at<WEEK)};
const saveH=h=>{try{localStorage.setItem(KEY(),JSON.stringify(h.slice(0,30)))}catch(e){}};

/* Before anything is marked seen, keep a copy of it for a week */
function keep(){
 if(!ME)return;
 let N=[];try{N=news()}catch(e){return}
 if(!N.length)return;
 const h=hist(),have=new Set(h.map(x=>x.ts+'|'+x.t)),at=Date.now();
 const add=N.filter(n=>!have.has(n.ts+'|'+n.t)).map(n=>({i:n.i,t:n.t,ts:n.ts,at}));
 saveH(add.concat(h).sort((a,b)=>b.ts-a.ts))}
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('[data-act=seen]');
 if(b){keep();return}
 const h=e.target.closest&&e.target.closest('[data-act=hvhist]');
 if(h){e.stopImmediatePropagation();e.preventDefault();UI.hvh=!UI.hvh;render()}},true);

/* The sign-in popup: Close leaves everything in What's new. It appears once per batch, not on every launch. */
showNews=function(){
 let N=[];try{N=news()}catch(e){return}
 if(!N.length)return;
 let last=0;try{last=+localStorage.getItem(SHOWN)||0}catch(e){}
 if(N[0].ts<=last)return;
 try{localStorage.setItem(SHOWN,String(N[0].ts))}catch(e){}
 sheet('<h2>Since you were last here</h2>'+N.slice(0,12).map(n=>'<div class="ev">'+n.i+' '+esc(n.t)+' <small>'+ago(n.ts)+'</small></div>').join('')+(N.length>12?'<small class="csub">+'+(N.length-12)+' more on Home</small>':'')+'<small class="csub">Closing this keeps these in What\u2019s new on Home.</small><div class="row"><button class="btn p" data-act="close">Close</button><button class="btn" data-act="seen">Mark all seen</button></div>')};

/* Home: a three line preview when What's new is closed, and an Earlier changes card after Mark seen */
const _r=render;
render=function(){
 _r();
 if(UI.tab!=='home'||UI.hedit||!ME)return;
 const home=document.querySelector('#main .home');if(!home)return;
 const nw=home.querySelector('.hv-nw'),card=nw&&nw.closest('.hc');
 if(card&&!UI.hvn){
  let N=[];try{N=news()}catch(e){}
  if(N.length){
   const pv=document.createElement('div');pv.className='hv-pv';
   pv.innerHTML=N.slice(0,3).map(n=>'<div class="hv-pl">'+n.i+' '+esc(n.t)+'</div>').join('');
   card.appendChild(pv)}}
 const H=hist();
 if(!H.length)return;
 const open=!!UI.hvh,c=document.createElement('div');
 c.className='hc wide';
 c.innerHTML='<div class="hv-h"><button type="button" class="hv-hb" data-act="hvhist" aria-expanded="'+open+'">Earlier changes ('+H.length+') '+(open?'\u25b4':'\u25be')+'</button></div>'+(open?H.slice(0,12).map(n=>'<div class="ev">'+n.i+' '+esc(n.t)+' <small>'+ago(n.ts)+'</small></div>').join('')+'<small class="csub">Kept on this device for a week.</small>':'');
 const foot=home.querySelector('.foot');
 if(foot)home.insertBefore(c,foot);else home.appendChild(c)};

const st=document.createElement('style');
st.textContent='.hv-pv{display:flex;flex-direction:column;gap:3px}.hv-pl{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
 '.hv-hb{flex:1;text-align:left;font:inherit;font-weight:700;color:inherit;background:none;border:0;padding:0;min-height:44px;cursor:pointer}';
document.head.appendChild(st);
})();
