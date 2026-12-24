/* ===== Loading indicators: a spinner on the tapped button while it waits on the network ===== */
(function(){
let pending=0,cur=null,seen=false,clickAt=0,t1=0,t2=0;
const clear=()=>{if(cur){cur.classList.remove('busy');cur=null}seen=false;clearTimeout(t1);clearTimeout(t2)};
const _f=window.fetch.bind(window);
window.fetch=function(){
 pending++;
 if(cur&&!seen&&Date.now()-clickAt<1500){seen=true;cur.classList.add('busy');clearTimeout(t1);t1=setTimeout(clear,20000)}
 return _f.apply(null,arguments).finally(()=>{pending--;if(!pending&&cur&&seen){clearTimeout(t2);t2=setTimeout(()=>{if(!pending)clear()},300)}})};
document.addEventListener('click',e=>{
 const b=e.target.closest&&e.target.closest('button[data-act],button[type=submit]');
 if(!b||b.classList.contains('busy'))return;
 if(['close','tab','rback','showlogin','who','tm','tmx','theme'].includes(b.dataset.act))return;
 clear();cur=b;clickAt=Date.now();
 if(b.dataset.act==='loc'){seen=true;b.classList.add('busy');t1=setTimeout(clear,12000)}
 else t1=setTimeout(()=>{if(!seen)clear()},1500)},true);
})();
