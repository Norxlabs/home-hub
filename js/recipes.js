/* ===== Recipes, cooking view and timer ===== */
const imgStyle=u=>/^https:\/\//.test(u||'')?`background-image:url('${esc(u.replace(/['"()\\\s]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,'0')))}')`:'';
const SAMPLES=[
{title:'Sheet-Pan Lemon Chicken & Potatoes',time:50,ing:['4 bone-in chicken thighs','1 1/2 lb baby potatoes, halved','2 tbsp olive oil','1 lemon, sliced','3 cloves garlic, minced','1 tsp dried oregano','Salt and pepper'],steps:['Heat the oven to 425°F (220°C).','Toss the potatoes with half the oil, salt and pepper on a large sheet pan. Roast 10 minutes.','Rub the chicken with the remaining oil, garlic, oregano, salt and pepper.','Nestle the chicken and lemon slices among the potatoes. Roast 30 to 35 minutes, until the chicken reaches 165°F (74°C) and the skin is crisp.','Rest 5 minutes, then serve with the pan juices.']},
{title:'Garlic Butter Pasta',time:20,ing:['12 oz spaghetti','4 tbsp butter','5 cloves garlic, sliced','1/2 tsp red pepper flakes','1/2 cup grated Parmesan','2 tbsp chopped parsley','Salt'],steps:['Boil the spaghetti in well-salted water until just tender. Save 1 cup of pasta water, then drain.','Melt the butter in a large pan over medium-low heat. Cook the garlic and pepper flakes about 2 minutes, until fragrant.','Add the pasta and 1/2 cup of the pasta water. Toss over the heat until glossy.','Stir in the Parmesan and parsley, adding more pasta water if needed. Serve right away.']},
{title:'Weeknight Beef Chili',time:45,ing:['1 lb ground beef','1 onion, diced','3 cloves garlic, minced','2 tbsp chili powder','1 tsp cumin','1 can (28 oz) crushed tomatoes','1 can (15 oz) kidney beans, drained','1 cup beef broth','Salt'],steps:['Brown the beef in a large pot over medium-high heat, breaking it up. Drain the excess fat.','Add the onion and cook 5 minutes. Stir in the garlic, chili powder and cumin for 1 minute.','Add the tomatoes, beans and broth. Bring to a boil, then simmer 25 to 30 minutes, stirring now and then.','Season with salt and serve with your favorite toppings.']},
{title:'Veggie Fried Rice',time:20,ing:['3 cups cooked rice, cold','2 tbsp neutral oil','2 eggs, beaten','1 cup frozen peas and carrots','3 green onions, sliced','2 cloves garlic, minced','3 tbsp soy sauce','1 tsp sesame oil'],steps:['Heat 1 tbsp oil in a large pan or wok over high heat. Scramble the eggs, then set them aside.','Add the remaining oil, the vegetables and the garlic. Stir-fry 2 minutes.','Add the rice and press it into the pan, letting it sizzle before stirring. Repeat for 3 to 4 minutes.','Stir in the soy sauce, eggs, green onions and sesame oil. Taste and adjust.']},
{title:'Easy Beef Tacos',time:25,ing:['1 lb ground beef','2 tbsp taco seasoning','2/3 cup water','8 taco shells or small tortillas','Shredded lettuce','Diced tomatoes','Shredded cheese','Sour cream'],steps:['Brown the beef in a skillet over medium-high heat. Drain the fat.','Stir in the seasoning and water. Simmer 5 to 8 minutes, until thickened.','Warm the shells or tortillas.','Fill with beef and set out the toppings so everyone builds their own.']},
{title:'Banana Bread',time:70,ing:['3 ripe bananas, mashed','1/3 cup melted butter','3/4 cup sugar','1 egg','1 tsp vanilla','1 tsp baking soda','Pinch of salt','1 1/2 cups flour'],steps:['Heat the oven to 350°F (175°C) and grease a loaf pan.','Mix the bananas and melted butter in a large bowl. Stir in the sugar, egg and vanilla.','Sprinkle the baking soda and salt over the batter, then stir in the flour until just combined.','Pour into the pan. Bake 55 to 60 minutes, until a toothpick comes out clean.','Cool in the pan 10 minutes, then turn out onto a rack.']},
{title:'Creamy Tomato Soup',time:30,ing:['2 tbsp butter','1 onion, chopped','2 cloves garlic, minced','1 can (28 oz) whole tomatoes','2 cups vegetable broth','1/2 cup cream','1 tsp sugar','Salt and pepper'],steps:['Melt the butter in a pot over medium heat. Cook the onion until soft, about 5 minutes, then add the garlic for 1 minute.','Add the tomatoes, broth and sugar. Simmer 15 minutes.','Blend until smooth with an immersion blender, or carefully in batches in a blender.','Stir in the cream, season, and serve warm, for example with grilled cheese.']},
{title:'Overnight Oats',time:5,ing:['1/2 cup rolled oats','1/2 cup milk','1/4 cup plain yogurt','1 tbsp maple syrup','1/2 cup berries'],steps:['Stir the oats, milk, yogurt and maple syrup together in a jar.','Cover and chill at least 4 hours or overnight.','Top with berries and eat cold, or warm it for a minute.']}
].map(r=>({src:'Sample',url:'',img:'',fav:false,...r}));
async function loadSamples(){
 const have=new Set(S.recipes.map(x=>x.title));let n=0;
 for(const r of SAMPLES){if(have.has(r.title))continue;await api.addRecipe({...r,ts:Date.now()-n});n++}}
async function importLinks(b){
 const ls=$('#f0').value.split(/\s+/).filter(x=>/^https?:\/\//.test(x));if(!ls.length)return toast('Paste at least one link');
 let ok=0,bad=0,why='';
 for(let i=0;i<ls.length;i++){
  b.textContent=`Importing ${i+1}/${ls.length}…`;
  try{const x=await (await fetch(CONFIG.IMPORT_URL+'?url='+encodeURIComponent(ls[i]))).json();
   if(x.error)throw new Error(x.error);if(!x.title||!x.steps||!x.steps.length)throw new Error('No steps found on that page');
   x.ts=Date.now();await api.addRecipe(x);ok++}
  catch(e){bad++;why=e.message==='Failed to fetch'?'Importer not reachable':e.message}}
 closeSheet();toast(`Imported ${ok}`+(bad?`, ${bad} failed: ${why}`:''));await sync()}
function recipeBar(){
 const srcs=[...new Set(S.recipes.map(x=>x.src||'Mine'))],F=[['all','All'],['fav','♥ Favorites'],...srcs.map(x=>[x,x])];
 return `<input id="rq" placeholder="Search recipes or ingredients" value="${esc(UI.q)}"><div class="chips">${[['new','Newest'],['az','A–Z'],['time','Quickest']].map(([k,t])=>`<button class="btn${UI.sort===k?' p':''}" data-act="sort" data-id="${k}">${t}</button>`).join('')}<span class="gap"></span>${F.map(([k,t])=>`<button class="btn${UI.src===k?' p':''}" data-act="srcf" data-id="${esc(k)}">${esc(t)}</button>`).join('')}</div>`}
function recipeGrid(){
 const q=UI.q.toLowerCase();
 const L=S.recipes.filter(x=>(UI.src==='all'||(UI.src==='fav'?x.fav:(x.src||'Mine')===UI.src))&&(!q||(x.title+' '+x.ing.join(' ')).toLowerCase().includes(q)));
 L.sort(UI.sort==='az'?(a,b)=>a.title.localeCompare(b.title):UI.sort==='time'?(a,b)=>(a.time||9e9)-(b.time||9e9):(a,b)=>(b.ts||0)-(a.ts||0));
 return L.map(x=>`<div class="rc"><button class="rb" data-act="rec" data-id="${x.id}"><div class="im" style="${imgStyle(x.img)}"></div><div class="rt">${esc(x.title)}<small>${esc(x.src||'Mine')}${x.time?' · '+x.time+' min':''}</small></div></button><button class="fv" data-act="fav" data-id="${x.id}">${x.fav?'♥':'♡'}</button></div>`).join('')||`<div class="empty">${S.recipes.length?'No matches.':'No recipes yet. Tap “Load samples” to try some, or “+ Recipe” to add your own.'}</div>`}
function viewRecipes(){
 const r=S.recipes.find(x=>x.id===UI.recipe);
 if(!r)return head('Recipes',(S.recipes.length<4?'<button class="btn" data-act="samples">Load samples</button>':'')+'<button class="btn p" data-act="addRecipe">+ Recipe</button>')+recipeBar()+'<div class="rg" id="rg">'+recipeGrid()+'</div>';
 const src=/^https:\/\//.test(r.url||'')?`<a class="btn lnk" href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.src)} ↗</a>`:'';
 return `<div class="hd"><button class="btn sq" data-act="rback">‹</button><h1>${esc(r.title)}</h1>${src}<button class="btn" data-act="toList">Ingredients to list</button><button class="btn" data-act="delRecipe">Delete</button></div>
 <div class="tmr"><b>Timer</b>${[5,10,15,30].map(m=>`<button class="btn" data-act="tm" data-id="${m}">${m} min</button>`).join('')}<button class="btn" data-act="tmx">Clear</button><span id="tm"></span></div>
 <div class="cook"><div class="ings"><h3 class="lab">Ingredients</h3>${r.ing.map((t,i)=>`<button class="it${UI.got[i]?' done':''}" data-act="ing" data-id="${i}"><div class="ck">${UI.got[i]?'✓':''}</div><span>${esc(t)}</span></button>`).join('')}</div>
 <div class="steps"><h3 class="lab">Steps</h3>${r.steps.map((t,i)=>`<button class="st${UI.did[i]?' done':''}" data-act="did" data-id="${i}"><span class="n">${i+1}</span><span class="tx">${esc(t)}</span></button>`).join('')}</div></div>`}
let timer=0,ac=null;
function beep(){if(!ac)return;for(let i=0;i<3;i++){const o=ac.createOscillator();o.connect(ac.destination);o.frequency.value=880;o.start(ac.currentTime+i*.4);o.stop(ac.currentTime+i*.4+.25)}}
function tmTick(){const el=$('#tm');if(!timer){if(el)el.textContent='';return}
 const left=Math.ceil((timer-Date.now())/1000);
 if(left<=0){timer=0;beep();toast('Timer done');if(el)el.textContent='';return}
 if(el)el.textContent=`⏱ ${Math.floor(left/60)}:${pad(left%60)}`}
setInterval(tmTick,500);
