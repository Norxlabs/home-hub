/* ===== Demo backend (browser storage). Only used when ALLOW_DEMO is true. ===== */
const mock={ready:false,
 async load(){if(this.ready)return;
  try{const j=localStorage.getItem('hub');if(j){S=JSON.parse(j);S.recipes=S.recipes||[];this.ready=true;return}}catch(e){}
  const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return ymd(x)};
  S={events:[{id:'e1',title:'Soccer practice',date:d(1),time:'16:30',ts:Date.now()-72e5},{id:'e2',title:'Dentist',date:d(3),time:'09:00',ts:Date.now()-36e5},{id:'e3',title:'Game night',date:d(0),time:'19:00',ts:Date.now()-18e5},{id:'e4',title:'Trash day',date:d(2),time:'',ts:Date.now()-2592e5}],
   chores:[{id:'c1',title:'Take out recycling',who:'Alex',col:0,ts:Date.now()-12e5},{id:'c2',title:'Vacuum living room',who:'Dad',col:1,ts:Date.now()-2592e5},{id:'c3',title:'Feed the dog',who:'Sam',col:2,ts:Date.now()-2592e5}],
   lists:[{id:'l1',name:'Groceries',items:[{id:'i1',text:'Milk',done:false,ts:Date.now()-9e5},{id:'i2',text:'Eggs',done:false,ts:Date.now()-6e5},{id:'i3',text:'Bananas',done:true}]}],
   recipes:[{id:'r1',title:'Pancakes',src:'Mine',ts:1,time:25,fav:false,ing:['1 1/2 cups flour','3 1/2 tsp baking powder','1 tbsp sugar','1 1/4 cups milk','1 egg','3 tbsp melted butter'],steps:['Whisk flour, baking powder, sugar and a pinch of salt in a large bowl.','Make a well in the middle. Pour in milk, egg and melted butter, then mix until just combined. Small lumps are fine.','Heat a lightly oiled pan over medium heat. Pour in about 1/4 cup of batter per pancake.','Cook until bubbles form and the edges look set, about 2 minutes. Flip and cook until golden.','Serve warm.']}]};
  this.ready=true},
 save(){try{localStorage.setItem('hub',JSON.stringify(S))}catch(e){}},
 async addEvent(e){e.id=uid();e.ts=Date.now();S.events.push(e);this.save()},
 async addChore(c){c.id=uid();c.col=0;c.ts=Date.now();S.chores.push(c);this.save()},
 async moveChore(c,col){c.col=col;c.ts=Date.now();this.save()},
 async addList(n){S.lists.push({id:uid(),name:n,items:[]});this.save()},
 async addItem(l,t){l.items.push({id:uid(),text:t,done:false,ts:Date.now()});this.save()},
 async toggleItem(l,i){i.done=!i.done;this.save()},
 async addRecipe(r){r.id=uid();S.recipes.push(r);this.save()},
 async updateRecipe(r){this.save()},
 async updateEvent(e,f){Object.assign(e,f);e.ts=Date.now();this.save()},
 async delEvent(e){S.events=S.events.filter(x=>x!==e);this.save()},
 async renameList(l,n){l.name=n;this.save()},
 async delList(l){S.lists=S.lists.filter(x=>x!==l);this.save()},
 async delItem(l,i){l.items=l.items.filter(x=>x!==i);this.save()},
 async delRecipe(r){S.recipes=S.recipes.filter(x=>x!==r);this.save()}};
let api=mock;
