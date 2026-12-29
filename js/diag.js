/* ===== Display info card in Settings: shows how the phone or iPad reports its screen, to track down the gap at the bottom ===== */
(function(){
const _v=viewSettings;
viewSettings=function(){
 const h=_v();if(!ME)return h;
 const card='<div class="hc"><h3>Display info</h3><pre id="dg" style="margin:0;white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,monospace;user-select:text">Measuring\u2026</pre></div>';
 return h.slice(0,h.lastIndexOf('</div>'))+card+'</div>'};
function probe(css){const p=document.createElement('div');p.style.cssText='position:fixed;left:0;width:1px;visibility:hidden;pointer-events:none;'+css;document.body.appendChild(p);return p}
function hgt(css){const p=probe(css),v=Math.round(p.getBoundingClientRect().height);p.remove();return v}
function fill(){
 const el=document.getElementById('dg');if(!el)return;
 const sa=probe('top:0;height:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'),cs=getComputedStyle(sa),st=cs.paddingTop,sb=cs.paddingBottom;sa.remove();
 const r=id=>{const e=document.querySelector(id);if(!e)return 'none';const b=e.getBoundingClientRect();return Math.round(b.top)+' to '+Math.round(b.bottom)};
 const vv=window.visualViewport?Math.round(window.visualViewport.height):'n/a';
 const sa2=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone;
 el.textContent=[
  'Installed app: '+(sa2?'yes':'no (Safari tab)'),
  'Window: '+innerWidth+' x '+innerHeight+'   Visual: '+vv,
  'Screen: '+screen.width+' x '+screen.height+'   Pixel ratio: '+devicePixelRatio,
  'Safe area top / bottom: '+st+' / '+sb,
  '100vh: '+hgt('top:0;height:100vh')+'   100dvh: '+hgt('top:0;height:100dvh')+'   100svh: '+hgt('top:0;height:100svh')+'   100lvh: '+hgt('top:0;height:100lvh'),
  'Pinned to edges: '+hgt('top:0;bottom:0'),
  'Page bottom edge: body '+r('body')+'   menu '+r('#rail')+'   content '+r('#main')
 ].join('\n')}
const _r=render;
render=function(){_r();setTimeout(fill,0)};
addEventListener('resize',()=>setTimeout(fill,100));
})();
