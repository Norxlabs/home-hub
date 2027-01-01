/* ===== Home: the summary card no longer repeats the word Today (the date line and the Coming up list already say it) ===== */
(function(){
const _vh=viewHome;
viewHome=function(){
 let h=_vh.apply(this,arguments);
 ['Free day','Done for today'].forEach(x=>{h=h.split('<small>Today</small><b>'+x+'</b>').join('<b>'+x+'</b>')});
 h=h.split('data-t="cal"><small>Today</small>').join('data-t="cal"><small>All day</small>');
 return h};
})();
