import {dishes,recipe,swaps} from './recipes'
import {createElement,ChefHat,House,BookOpen,Refrigerator,CalendarDays,FlaskConical,Heart,ShoppingBasket,Timer,Search,ArrowRight,ArrowLeft,Clock3,Utensils,Plus,Minus,X,ChevronLeft,ChevronRight,Check,Maximize,Bookmark,Star,Trash2,Pencil,Pause,Play,RotateCcw,SlidersHorizontal,Leaf,Flame,ShoppingCart,Printer,NotebookPen,Sparkles,Salad,History} from 'lucide'
const $=s=>document.querySelector(s),root=$('main'),modal=$('dialog'),esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const data=Object.assign({own:[],saved:[],pantry:[],plan:{},notes:{},ratings:{},done:[],timers:[],cart:[],checked:[],album:{}},JSON.parse(localStorage.stuart||'{}'))
const images=new Map()
let db
function vault(){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('stuartKitchen',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('photos')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{db=req.result;let tx=db.transaction('photos'),store=tx.objectStore('photos')
 for(const r of data.own)if(r.hasPhoto){const q=store.get(r.id);q.onsuccess=()=>{if(q.result)images.set(r.id,URL.createObjectURL(q.result))}}
 tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error)}
 })
}
function putPhoto(id,blob){
 return new Promise((resolve,reject)=>{
 const tx=db.transaction('photos','readwrite'),store=tx.objectStore('photos')
 if(blob)store.put(blob,id);else store.delete(id)
 tx.onabort=()=>reject(tx.error)
 tx.oncomplete=()=>{if(images.has(id))URL.revokeObjectURL(images.get(id));images.delete(id);if(blob)images.set(id,URL.createObjectURL(blob));resolve()}
 })
}
const pose=(p,sz=125)=>'<div class="pose" style="width:'+sz+'px;background-position:'+(p%2*100)+'% '+(p>1?100:0)+'%"></div>'
const all=()=>[...data.own,...dishes],get=id=>all().find(r=>r.id===id)
const kinds=['Breakfast','Lunch','Dinner','Snack','Dessert','Drinks'],slots=['Breakfast','Lunch','Snack','Dinner']
let dairy=false;const noDairy=r=>r.index!=null&&!r.ing.some(a=>/milk|cream|paneer|mozzarella|cheddar|parmesan|feta|butter|yogurt/.test(a[2]))
let screen='home',from='home',current,n=2,step=0,checks=[],search='',kind='',cuisine='',quick=0,scope='',week=0,pickDate='',pickMeal='',mode='',notif,returnY=0,pantryNames=[],cartKeys=[],planId,editId,formBusy=false,pair=['Tomato','Basil']
const icon=g=>createElement(g).outerHTML
const b=(act,g,text='',cl='',title='')=>'<button type="button" data-do="'+act+'" class="'+cl+'" '+(title?'aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+(g?icon(g):'')+text+'</button>'
const circ=(act,g,title,cl='')=>b(act,g,'','round '+cl,title)
const opts=(a,x)=>a.map(o=>'<option '+(x===o?'selected':'')+'>'+esc(o)+'</option>').join('')
const fmt=v=>Number(v.toFixed(2)).toString()
const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
const today=()=>localDate(new Date())
const dateText=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{month:'short',day:'numeric'})
const isSaved=id=>data.saved.includes(id)
function toggle(arr,x){let i=arr.indexOf(x);if(i<0)arr.push(x);else arr.splice(i,1)}
function save(){try{localStorage.stuart=JSON.stringify(data);return true}catch{alert('This change could not be saved. Free some storage or use a smaller photo.');return false}}
function toast(s){let el=$('#toast');clearTimeout(notif);el.textContent=s;el.hidden=false;notif=setTimeout(()=>el.hidden=true,2900)}
function header(){
 $('header').innerHTML=b('home',ChefHat,'Stuart','brand')+'<nav>'+[['home',House,'Kitchen'],['book',BookOpen,'Cookbook'],['pantry',Refrigerator,'Pantry'],['plan',CalendarDays,'Meal planner'],['lab',FlaskConical,'Flavour lab']].map(([a,g,t])=>b(a,g,t,screen===a?'selected':'')).join('')+'</nav><div class="row tools">'+b('timer',Timer,'<span id="clock"></span>','','Timers')+circ('saved',Heart,'Favourites',scope==='saved'&&screen==='book'?'on red':'')+circ('basket',ShoppingBasket,'Shopping list','outline')+'</div>';tick()
}
function shell(page,html,top=true){
 screen=page;header();root.innerHTML=html;if(top)window.scrollTo(0,0)
}
function dialog(type,title,html,wide=false){
 mode=type;modal.className=wide?'wide':'';modal.innerHTML='<div class="bar"><h2>'+esc(title)+'</h2>'+circ('close',X,'Close')+'</div>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
function close(){modal.close();mode=''}
const title=(t,desc='',tools='')=>'<div class="bar"><div><h1>'+esc(t)+'</h1>'+(desc?'<p>'+esc(desc)+'</p>':'')+'</div><div class="row">'+tools+'</div></div>'
const sub=(t,tools='')=>'<div class="bar"><h2>'+esc(t)+'</h2>'+tools+'</div>'
function photo(r){
 let i=r.index
 return '<div class="photo">'+(i!=null?'<div class="food" style="background-image:url(dishes'+Math.floor(i/12)+'.png);background-position:'+i%4*100/3+'% '+Math.floor(i%12/4)*50+'%"></div>':'<img '+(images.has(r.id)?'src="'+images.get(r.id)+'"':'class="chef" src="chef.png"')+'>')+'</div>'
}
const meta=r=>'<div class="meta row"><span>'+icon(Clock3)+r.mins+' min</span><span>'+icon(Utensils)+esc(r.cuisine)+'</span>'+(data.ratings[r.id]?'<span>★ '+data.ratings[r.id]+'</span>':'')+'</div>'
function card(r,i,extra=''){
 return '<article class="card" style="--i:'+Math.min(i,5)+'"><button class="recipe" data-do="read:'+r.id+'">'+photo(r)+'<h3>'+esc(r.title)+'</h3>'+meta(r)+'</button>'+circ('fav:'+r.id,Heart,'Favourite '+r.title,'save '+(isSaved(r.id)?'on':''))+extra+'</article>'
}
const empty=(text,action='')=>'<div class="empty">'+pose(0,140)+'<h3>'+esc(text)+'</h3>'+action+'</div>'
const grid=list=>list.length?'<div class="grid">'+list.map((r,i)=>card(r,i)).join('')+'</div>':empty('Nothing here yet.',b('book',BookOpen,'Browse recipes','green'))
const searchBox=()=>'<form class="search">'+icon(Search)+'<input id="query" aria-label="Search recipes" placeholder="Search recipes, ingredients or cuisines…" value="'+esc(search)+'"><button class="round green" aria-label="Search">'+icon(ArrowRight)+'</button></form>'
function home(){
 search='';scope='';dairy=false
 const picks=[0,1,2,3,6,17,18,20].map(i=>dishes[i])
 shell('home','<section class="hero"><div class="heroText"><div class="row greet">Welcome to Stuart’s kitchen</div><h1>What shall we<br>cook today?</h1>'+searchBox()+'</div><div class="steam">'+[0,1,2,3,4].map(i=>'<i style="left:'+(49+i*2.5)+'%;animation-delay:-'+i*.76+'s"></i>').join('')+'</div></section>'+sub('Stuart’s picks',b('book',ArrowRight,'View all recipes','link reverse'))+grid(picks.slice(0,4))+'<div class="strip"><img src="chef.png"><div class="grow"><h2>What’s in your fridge?</h2><p>Tell Stuart what you have and find the closest matches.</p></div>'+b('pantry',Refrigerator,'Open pantry','green')+'</div>'+(data.done.length?sub('Recently cooked')+grid(data.done.map(get).filter(Boolean).slice(0,4)):'')+sub('More to explore')+grid(picks.slice(4)))
}
function norm(s){return s.trim().toLowerCase().replace(/\s+/g,' ')}
function match(r,q){const hay=norm([r.title,r.cuisine,r.kind,...r.ing.map(a=>a[2])].join(' '));return norm(q).split(/[ ,]+/).every(t=>hay.includes(t.replace(/s$/,'')))}
function book(reset=false){
 if(reset){dairy=false;kind=cuisine=scope=search='';quick=0}
 let list=scope==='saved'?data.saved.map(get).filter(Boolean):scope==='own'?data.own:scope==='done'?data.done.map(get).filter(Boolean):all()
 shell('book',title(scope==='saved'?'Favourites':scope==='own'?'My recipes':scope==='done'?'Recently cooked':'The cookbook','',b('own',NotebookPen,'My recipes','line')+b('done',History,'Cooked','line')+b('add',Plus,'Add recipe','green'))+'<div class="row filters">'+searchBox()+'<select id="cuisine" aria-label="Cuisine">'+opts(['All cuisines',...new Set(all().map(r=>r.cuisine))],cuisine)+'</select><select id="quick" aria-label="Time">'+opts(['Any time','15 min or less','30 min or less'],quick?quick+' min or less':'Any time')+'</select></div><div class="filters row">'+['All',...kinds].map((k,i)=>b('kind:'+i,null,k,'pill '+(kind===(i?k:'')?'active':''))).join('')+b('dairy',Leaf,'No dairy listed','pill '+(dairy?'active':''),'Built-in recipes with no listed dairy ingredients. Check product labels for allergens.')+'</div><div id="result"></div>')
 function refresh(){
 const a=list.filter(r=>(!dairy||noDairy(r))&&(!kind||r.kind===kind)&&(!cuisine||r.cuisine===cuisine)&&(!quick||r.mins<=quick)&&match(r,search))
 $('#result').innerHTML=a.length?grid(a):empty('No matching recipes.',b('book',RotateCcw,'Show all recipes','green'))
 }
 $('#query').oninput=e=>{search=e.target.value;refresh()}
 $('#cuisine').onchange=e=>{cuisine=e.target.selectedIndex?e.target.value:'';refresh()}
 $('#quick').onchange=e=>{quick=parseInt(e.target.value)||0;refresh()}
 refresh()
}
function measure(r,num){
 return r.ing.map(([q,u,name])=>[q*num/r.serves,u,name])
}
function ingredients(){
 return measure(current,n).map(([qty,u,name],i)=>'<label class="check"><input type="checkbox" data-ing="'+i+'" '+(checks.includes(i)?'checked':'')+'>'+esc(name)+'<strong>'+fmt(qty)+' '+esc(u)+'</strong></label>').join('')
}
const timerBtn=t=>t?b('start:'+t,Timer,'Start '+t+' min','pill active'):''
function read(r,amount){
 if(!r)return
 if(screen!=='detail'&&screen!=='cook'){from=screen;returnY=scrollY}
 current=r;n=amount||r.serves;checks=[];step=0;detail()
}
function detail(top=true){
 const r=current,changes=r.ing.filter(([q,u,k])=>Object.hasOwn(swaps,k))
 shell('detail','<div class="bar">'+b('back',ArrowLeft,'Back','link')+'<div class="row">'+(r.index==null?b('edit',Pencil,'Edit recipe','outline'):'')+b('fav:'+r.id,Heart,isSaved(r.id)?'Saved':'Save','line '+(isSaved(r.id)?'on red':''))+b('schedule',CalendarDays,'Plan meal','line')+b('cook',Play,'Start cooking','green')+'</div></div><div class="detail"><div class="stack">'+photo(r)+'<h1>'+esc(r.title)+'</h1>'+meta(r)+(r.kcal?'<small>About '+r.kcal+' kcal per serving · estimate</small>':'')+'<div class="row between"><h2>Ingredients</h2><div class="row serves">'+circ('less',Minus,'Fewer servings')+n+' '+(n===1?'serving':'servings')+circ('more',Plus,'More servings')+'</div></div><div>'+ingredients()+'</div>'+b('cart',ShoppingBasket,'Add ingredients to list','line')+'</div><div class="stack"><h2>Method</h2><ol class="steps">'+r.steps.map(([t,s],i)=>'<li><span class="num">'+(i+1)+'</span>'+esc(s)+(t?'<div style="margin-top:9px">'+timerBtn(t)+'</div>':'')+'</li>').join('')+'</ol>'+(changes.length?'<div class="tip"><h3>Stuart’s swaps</h3>'+changes.map(([q,u,k])=>'<p>Instead of '+esc(k)+', try '+esc(swaps[k])+'.</p>').join('')+'</div>':'')+'<div class="row between"><h3>My notes</h3><div class="row">'+[1,2,3,4,5].map(i=>b('rate:'+i,Star,'',data.ratings[r.id]>=i?'star':'muted starOff',i+' stars')).join('')+'</div></div><textarea id="notes" rows="3" maxlength="4000" placeholder="What would you change next time?">'+esc(data.notes[r.id])+'</textarea><small>Notes save automatically on this computer.</small></div></div>',top)
 $('#notes').oninput=e=>{data.notes[r.id]=e.target.value;save()}
}
function cook(){
 let [t,s]=current.steps[step],last=step===current.steps.length-1
 shell('cook','<div class="bar">'+b('exitCook',ArrowLeft,'Recipe','line')+'<h2>'+esc(current.title)+'</h2>'+circ('full',Maximize,'Toggle full screen','outline')+'</div><div class="cook"><section class="block"><h3>For '+n+' '+(n===1?'serving':'servings')+'</h3>'+ingredients()+'</section><section class="step block"><div class="row between"><h3>Step '+(step+1)+' of '+current.steps.length+'</h3>'+pose(step===0?0:/simmer|cook|boil|heat|pan|roast|bake/i.test(s)?2:1,111)+'</div><div class="progress"><div style="width:'+(step+1)/current.steps.length*100+'%"></div></div><h2>'+esc(s)+'</h2><div class="row">'+timerBtn(t)+b('timer',Timer,'Timers','line')+'</div><div class="row between">'+(step?b('prev',ChevronLeft,'Previous','line'):'<span></span>')+b(last?'finish':'next',last?Check:ChevronRight,last?'Finish cooking':'Next step','green')+'</div></section></div>')
}
function finish(){
 data.done=[current.id,...data.done.filter(i=>i!==current.id)];save();detail()
 dialog('finished','Bon appétit!','<div class="empty">'+pose(3,174)+'<h3>You cooked '+esc(current.title)+'!</h3>'+b('review',NotebookPen,'Rate & add notes','green')+b('home',House,'Back to kitchen','line')+'</div>')
}
const aliases={potato:'potatoes',tomato:'tomatoes',onions:'onion',lemons:'lemon',capsicum:'bell pepper',curd:'yogurt',yoghurt:'yogurt',cheese:'cheddar',tofu:'firm tofu',chickpeas:'canned chickpeas',eggplant:'aubergine',zucchini:'courgette',cilantro:'coriander',pasta:'spaghetti','garlic cloves':'garlic',poha:'thick poha',banana:'banana',berries:'blueberries',mushroom:'mushrooms',lentils:'red lentils'}
const clean=x=>known().includes(norm(x))?norm(x):Object.hasOwn(aliases,norm(x))?aliases[norm(x)]:norm(x)
const known=()=>[...new Set(all().flatMap(r=>r.ing.map(a=>a[2])))].sort()
function pantry(top=true){
 pantryNames=known()
 const scores=all().map(r=>{let missing=r.ing.map(a=>a[2]).filter(k=>!data.pantry.includes(k));return {r,missing,score:1-missing.length/r.ing.length}}).filter(a=>a.score>0).sort((a,b)=>b.score-a.score)
 shell('pantry',title('My pantry','Choose ingredients to find your closest matches.',b('lab',FlaskConical,'Build a bowl','green'))+'<div class="two"><div class="block stack pantry"><div class="row between"><h3>On hand</h3>'+b('clearPantry',null,'Clear','link')+'</div><form id="addPantry" class="row"><input id="item" class="grow" list="options" placeholder="e.g. tomatoes, basil" maxlength="300" required><button class="round green" aria-label="Add ingredient">'+icon(Plus)+'</button></form><datalist id="options">'+opts(pantryNames)+'</datalist><div class="row wrap">'+data.pantry.map((k,i)=>b('unstock:'+i,X,esc(k),'tag active')).join('')+'</div><h3>Ingredients</h3><div class="row wrap">'+pantryNames.map((k,i)=>data.pantry.includes(k)?'':b('stock:'+i,Plus,esc(k),'tag line')).join('')+'</div></div><div>'+(scores.length?'<div class="grid">'+scores.map(({r,missing},i)=>card(r,i,'<p class="small '+(missing.length?'muted':'active')+'" style="padding:8px 0">'+(missing.length?'Missing '+missing.length+' · '+esc(missing.join(', ')):'All ingredients on hand')+'</p>')).join('')+'</div>':empty(data.pantry.length?'No matches yet. Try another ingredient.':'What’s in your kitchen?',b('basic',Plus,'Add oil, salt & garlic','green')))+'</div></div>',top)
}
function dates(){
 let d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7+week*7)
 return Array.from({length:7},()=>{let key=localDate(d);d.setDate(d.getDate()+1);return key})
}
function plan(){
 const ds=dates()
 shell('plan',title('Meal planner',dateText(ds[0])+' – '+dateText(ds[6])+', '+ds[6].slice(0,4),circ('lastWeek',ChevronLeft,'Previous week','line')+b('now',null,'This week','line')+circ('nextWeek',ChevronRight,'Next week','line')+b('basket',ShoppingBasket,'Shopping list','green'))+'<div class="week"><span></span>'+ds.map((d,i)=>'<div class="day '+(d===today()?'today':'')+'"><b>'+['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]+'</b>'+dateText(d)+'</div>').join('')+slots.map(s=>'<div class="meal">'+s+'</div>'+ds.map(d=>{
 let k=d+s,slot=data.plan[k],r=get(slot?.id)
 return b('slot:'+k,r?null:Plus,r?photo(r)+esc(r.title)+' · '+slot.n:'','cell '+(r?'filled':''),s+' '+d)
 }).join('')).join('')+'</div><p class="muted" style="margin-top:20px">Select a space to add a dish. The number after each title shows the servings planned.</p>')
}
function schedule(k){
 pickDate=k?k.slice(0,10):today();pickMeal=k?k.slice(10):slots.includes(current.kind)?current.kind:'Dinner'
 let existing=data.plan[k];planId=k?existing?.id:current.id
 dialog('schedule','Plan a meal','<form id="schedule" class="stack"><div class="row"><input id="date" class="grow" type="date" required min="1900-01-01" max="9999-12-31" value="'+pickDate+'" '+(k?'readonly':'')+'><select id="meal" '+(k?'disabled':'')+'>'+opts(slots,pickMeal)+'</select></div><label>Recipe<select style="width:100%" id="dish" required><option value="">Choose a recipe</option>'+all().map(r=>'<option value="'+r.id+'" '+(r.id===planId?'selected':'')+'>'+esc(r.title)+'</option>').join('')+'</select></label><label>Servings &nbsp;<input type="number" min="1" max="30" id="size" required value="'+(existing?.n||(k?2:n))+'"></label><button class="green">Save meal</button>'+(existing?'<div class="row between">'+b('read:'+existing.id+':'+existing.n,BookOpen,'View recipe','line')+b('removeSlot:'+k,Trash2,'Remove','red')+'</div>':'')+'</form>')
 $('#dish').onchange=e=>$('#size').value=get(e.target.value)?.serves||2
}
function basket(){
 const ds=dates(),items=new Map(),chosen=Object.entries(data.plan).filter(([k])=>ds.includes(k.slice(0,10))).map(([,v])=>v)
 for(const slot of [...chosen,...data.cart]){
 let r=get(slot.id);if(!r)continue
 for(const [qty,unit,name] of measure(r,slot.n)){
 let u=unit==='clove'?'cloves':unit,key=name+'|'+u
 if(!items.has(key))items.set(key,{qty:0,u,name})
 items.get(key).qty+=qty
 }}
 cartKeys=[...items.keys()].sort().map(k=>ds[0]+'|'+k+'|'+fmt(items.get(k).qty))
 dialog('basket','Shopping list','<div class="stack"><p class="muted">'+dateText(ds[0])+' – '+dateText(ds[6])+' · '+chosen.length+' planned meals and '+data.cart.length+' extra recipes</p>'+(items.size?'<div>'+[...items.keys()].sort().map((k,i)=>{const {qty,u,name}=items.get(k);return '<label class="check"><input type="checkbox" data-cart="'+i+'" '+(data.checked.includes(cartKeys[i])?'checked':'')+'>'+esc(name)+(data.pantry.includes(name)?' <small>In pantry</small>':'')+'<strong>'+fmt(qty)+' '+esc(u)+'</strong></label>'}).join('')+'</div>':empty('Add meals to your week to start a list.'))+data.cart.map((s,i)=>b('uncart:'+i,X,esc(get(s.id)?.title)+' × '+s.n,'line')).join('')+b('plan',CalendarDays,'Open planner','green')+'</div>')
}
function editor(r){
 editId=r?.id
 dialog('editor',r?'Edit recipe':'Add a recipe','<form class="formgrid" id="editor"><label class="span">Recipe name<input id="name" maxlength="80" required value="'+esc(r?.title)+'"></label><label>Cuisine<input id="origin" maxlength="28" required value="'+esc(r?.cuisine||'Home kitchen')+'"></label><label>Meal<select id="category">'+opts(kinds,r?.kind||'Dinner')+'</select></label><label>Servings<input id="yield" type="number" min="1" max="30" required value="'+(r?.serves||2)+'"></label><label>Total minutes<input id="minutes" type="number" min="1" max="1440" required value="'+(r?.mins||20)+'"></label><label class="span">Ingredients · one per line, with amount and unit. Use a dash for whole items.<textarea rows="4" id="ingredients" required maxlength="4000" placeholder="150 g paneer&#10;1 - onion&#10;0.5 tsp salt">'+esc(r?.ing.map(([q,u,x])=>[q,u||'-',x].join(' ')).join('\n'))+'</textarea></label><label class="span">Steps · one per line. Start with [5] to include a five-minute timer.<textarea id="steps" rows="5" maxlength="9000" required>'+esc(r?.steps.map(([t,x])=>(t?'['+t+'] ':'')+x).join('\n'))+'</textarea></label><label class="span">Recipe photo (optional)<input type="file" id="photo" accept="image/jpeg,image/png,image/webp"></label><p class="span red" id="problem"></p><button class="green">Save recipe</button>'+(r?b('delete',Trash2,'Delete recipe','red'):'')+'</form>',true)
}
async function storeRecipe(){
 if(formBusy)return
 formBusy=true
 try{
 const old=get(editId),title=$('#name').value.trim(),cuisine=$('#origin').value.trim()
 let ing=$('#ingredients').value.trim().split(/\n+/).map(line=>{let [q,u,...rest]=norm(line).split(' '),item=rest.join(' ');if(!item||!(+q>0&&+q<=99999))throw Error('Use an amount, unit and ingredient on each line, e.g. 1.5 cups milk or 1 - onion.');return [+q,u==='-'?'':u,item]})
 let steps=$('#steps').value.trim().split(/\n+/).map(line=>{let m=line.trim().match(/^(?:\[(\d+)\]\s*)?(.*)$/);if(!m[2]||+m[1]>1440)throw Error('Each step needs text. Timers can run up to 1440 minutes.');return [+m[1]||0,m[2]]})
 if(!title||!cuisine)throw Error('Enter the recipe name and cuisine.')
 let r={id:editId||crypto.randomUUID(),title,cuisine,kind:$('#category').value,mins:+$('#minutes').value,serves:+$('#yield').value,ing,steps,hasPhoto:old?.hasPhoto}
 let file=$('#photo').files[0]
 if(file){
 const pic=await createImageBitmap(file),cv=document.createElement('canvas'),sc=Math.min(1,1152/Math.max(pic.width,pic.height))
 cv.width=Math.max(1,pic.width*sc);cv.height=Math.max(1,pic.height*sc);cv.getContext('2d').drawImage(pic,0,0,cv.width,cv.height);pic.close();const blob=await new Promise(resolve=>cv.toBlob(resolve,'image/jpeg',.87));if(!blob)throw Error('Photo could not be saved');await putPhoto(r.id,blob);r.hasPhoto=true
 }
 const prev=data.own;data.own=[r,...prev.filter(x=>x.id!==r.id)]
 if(!save()){data.own=prev;return}
 close();read(r)
 }catch(e){if($('#problem'))$('#problem').textContent=e.message}finally{formBusy=false}
}
const flavours={
 Tomato:['#f56941','sweet acidity','a drizzle of olive oil'],Basil:['#97e36c','a fresh peppery aroma','torn leaves at the end'],Lemon:['#f9de45','bright acidity','a little zest'],Garlic:['#ffe4a8','savoury depth','a gently softened minced clove'],Mango:['#ffab31','juicy sweetness','small ripe cubes'],Chilli:['#f25439','lingering heat','a pinch of flakes'],Yogurt:['#fef3dd','a cool tang','a spoonful off the heat'],Mint:['#4ce6b1','a cooling finish','a few fresh leaves'],Chocolate:['#e7a46e','bittersweet richness','a dusting of dark chocolate'],Cinnamon:['#db834d','warm spice','a small pinch']}
function lab(){
 const keys=Object.keys(flavours)
 shell('lab',title('Flavour lab','Explore pairings or build a custom bowl from ingredients you like.')+'<div class="lab"><section class="block"><h2>Pair two flavours</h2><div class="row"><select class="grow" id="f1">'+opts(keys,pair[0])+'</select> + <select class="grow" id="f2">'+opts(keys,pair[1])+'</select></div><div id="pair"></div></section><section class="block"><h2>Build a bowl</h2><p class="muted">A quick lunch for two, made from ready-to-eat ingredients.</p>'+[['Base','cooked rice','cooked couscous','cooked quinoa'],['Protein','canned chickpeas','canned black beans','cooked tofu'],['Vegetable','cucumber','tomatoes','bell pepper'],['Dressing','Lemon & olive oil','Lime & yogurt','Sesame & soy']].map(([s,...a],i)=>'<label class="row between">'+s+'<select id="choose'+i+'">'+opts(a)+'</select></label>').join('')+b('make',Sparkles,'Save my bowl','green')+'</section></div>')
 $('#f1').onchange=$('#f2').onchange=mix;mix()
}
function mix(){
 let a=$('#f1').value,b=$('#f2').value;pair=[a,b];let x=flavours[a],y=flavours[b]
 $('#pair').innerHTML='<div class="mix">'+Array.from({length:50},(_,i)=>'<i style="--c:'+(i%2?x[0]:y[0])+';--a:'+i*43+'deg;--d:-'+i*.18+'s;--r:'+(48+i*17%118)+'px"></i>').join('')+'</div><p style="margin-top:18px">'+(a===b?'Choose a different second flavour.':a+' brings '+x[1]+'. '+b+' adds '+y[1]+'. Try '+x[2]+' with '+y[2]+' in a small sample before seasoning the whole dish.')+'</p>'
}
function make(){
 let [base,protein,veg,dress]=[0,1,2,3].map(i=>$('#choose'+i).value)
 let sauce=['1 - lemon|2 tbsp olive oil','1 - lime|4 tbsp yogurt','1 tbsp sesame oil|1 tbsp soy sauce'][$('#choose3').selectedIndex]
 const r=recipe(dress+' '+protein.split(' ').slice(1).join(' ')+' bowl','Lunch','Flavour lab',10,0,'300 g '+base+'|200 g '+protein+'|150 g '+veg+'|'+sauce,'0 Divide the '+base+' between two bowls.|0 '+(protein==='cooked tofu'?'Cube the cooked tofu.':'Drain and rinse the '+protein+'.')+' Dice the '+veg+' and arrange with the protein over the base.|0 '+['Whisk the lemon juice with olive oil.','Stir lime juice into yogurt.','Whisk sesame oil with soy sauce.'][$('#choose3').selectedIndex]+' Spoon over the bowls and toss.')
 r.id=crypto.randomUUID();data.own.unshift(r);if(!save()){data.own.shift();return}read(r)
}
function timeLeft(t){return t.paused??Math.max(0,Math.ceil((t.end-Date.now())/1000))}
function pretty(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function tick(){
 let left=data.timers.map(timeLeft)
 if($('#clock'))$('#clock').textContent=left.length?pretty(Math.min(...left)):''
 let changed=false
 data.timers.forEach((t,i)=>{
 if(!left[i]&&!t.done){t.done=true;changed=true;window.kitchen.ring(t.title)}
 let el=$('#t'+i);if(el)el.textContent=left[i]?pretty(left[i]):'Done'
 })
 if(changed)save()
 let finished=data.timers.filter(t=>t.done),alert=$('#alert')
 alert.hidden=!finished.length;alert.textContent=finished.length?'Timer finished · '+finished.map(t=>t.title).join(', ')+' · Dismiss':''
}
function start(title,sec){
 data.timers.push({title,end:Date.now()+sec*1000});save();tick();toast(title+' · '+pretty(sec)+' started')
}
function timers(){
 dialog('timers','Kitchen timers','<div class="stack">'+data.timers.map((t,i)=>'<div class="row"><span class="grow">'+esc(t.title)+'</span><b id="t'+i+'">'+pretty(timeLeft(t))+'</b>'+circ('pause:'+i,t.paused?Play:Pause,t.paused?'Resume':'Pause')+circ('stop:'+i,X,'Remove timer')+'</div>').join('')+'<form id="newtime" class="stack"><input id="label" placeholder="Timer name" maxlength="30"><div class="row"><input id="mins" class="grow" type="number" aria-label="Minutes" min="0" max="1440" value="5" required> min <input id="seconds" aria-label="Seconds" class="grow" type="number" min="0" max="59" value="0" required> sec</div><button class="green">Start timer</button><small>Keep Stuart open and your computer awake for alerts.</small></form></div>')
}
$('#alert').onclick=()=>{data.timers=data.timers.filter(t=>!t.done);save();tick();if(modal.open&&mode==='timers')timers()}
function back(){
 if(from==='home')home();else if(from==='book')book();else if(from==='plan')plan();else if(from==='lab')lab();else pantry()
 window.scrollTo(0,returnY)
}
function act(a){
 const [op,key,count]=a.split(':'),i=+key
 if(['home','book','plan','read'].includes(op))close()
 switch(op){
 case 'home':home();break
 case 'book':book(true);break
 case 'own':case 'saved':case 'done':scope=op;dairy=false;search=kind=cuisine='';quick=0;book();break
 case 'dairy':dairy=!dairy;book();break
 case 'kind':kind=kinds[i-1]||'';book();break
 case 'read':read(get(key),+count);break
 case 'back':back();break
 case 'fav':toggle(data.saved,key);save()
 if(screen==='detail')detail(false)
 else if(scope==='saved'&&screen==='book')book()
 else document.querySelectorAll('[data-do="fav:'+key+'"]').forEach(el=>el.classList.toggle('on',isSaved(key)))
 toast(isSaved(key)?'Saved to favourites':'Removed from favourites');break
 case 'review':close();$('#notes').focus();break
 case 'rate':data.ratings[current.id]=i;save();detail(false);break
 case 'less':case 'more':n=Math.max(1,Math.min(30,n+(op==='less'?-1:1)));detail(false);break
 case 'cook':step=0;cook();break
 case 'exitCook':detail();break
 case 'next':step++;cook();break
 case 'prev':step--;cook();break
 case 'finish':finish();break
 case 'full':window.kitchen.full();break
 case 'close':close();break
 case 'timer':timers();break
 case 'start':start(current.title,i*60);break
 case 'pause':{let t=data.timers[i];if(!timeLeft(t))return;if(t.paused!=null){t.end=Date.now()+t.paused*1000;delete t.paused}else t.paused=timeLeft(t);save();timers();break}
 case 'stop':data.timers.splice(i,1);save();tick();timers();break
 case 'pantry':pantry();break
 case 'stock':case 'unstock':case 'clearPantry':case 'basic':{
 let y=$('.pantry').scrollTop
 if(op==='stock')data.pantry.push(pantryNames[i])
 else if(op==='basic')data.pantry=[...new Set([...data.pantry,'oil','salt','garlic'])]
 else if(op==='unstock')data.pantry.splice(i,1)
 else data.pantry=[]
 save();pantry(false);$('.pantry').scrollTop=y;break}
 case 'plan':plan();break
 case 'lastWeek':week--;plan();break
 case 'nextWeek':week++;plan();break
 case 'now':week=0;plan();break
 case 'slot':schedule(key);break
 case 'schedule':schedule();break
 case 'removeSlot':delete data.plan[key];save();close();plan();break
 case 'cart':data.cart.push({id:current.id,n});save();basket();break
 case 'basket':basket();break
 case 'uncart':data.cart.splice(i,1);save();basket();break
 case 'add':editor();break
 case 'edit':editor(current);break
 case 'delete':if(confirm('Delete this recipe and remove it from your plans and list?')){
 let id=current.id;if(current.hasPhoto)putPhoto(id,null).catch(()=>toast('Could not remove photo'));data.own=data.own.filter(r=>r.id!==id);data.done=data.done.filter(k=>k!==id);data.saved=data.saved.filter(k=>k!==id);data.cart=data.cart.filter(s=>s.id!==id);for(let [k,s] of Object.entries(data.plan))if(s.id===id)delete data.plan[k]
 delete data.notes[id];delete data.ratings[id];save();close();book(true)
 }break
 case 'lab':lab();break
 case 'make':make();break
 }
}
document.onclick=e=>{let el=e.target.closest('[data-do]');if(el&&!formBusy)act(el.dataset.do)}
document.onchange=e=>{let {ing,cart}=e.target.dataset;if(ing!=null)toggle(checks,+ing);if(cart!=null){toggle(data.checked,cartKeys[+cart]);save()}}
document.onsubmit=e=>{
 e.preventDefault()
 let form=e.target
 if(form.classList.contains('search')){search=$('#query').value;book();return}
 if(form.id==='addPantry'){
 const values=$('#item').value.split(',').map(clean).filter(Boolean)
 data.pantry=[...new Set([...data.pantry,...values])];save();pantry(false);$('#item').focus()
 }
 if(form.id==='editor')storeRecipe()
 if(form.id==='schedule'){
 let d=$('#date').value,k=d+$('#meal').value
 if(data.plan[k]&&!$('#meal').disabled&&!confirm('Replace the existing meal in this slot?'))return
 data.plan[k]={id:$('#dish').value,n:+$('#size').value}
 week=0;week=Math.floor((Date.parse(d)-Date.parse(dates()[0]))/604800000)
 save();close();if(screen==='plan')plan();toast('Meal planned for '+dateText(d))
 }
 if(form.id==='newtime'){
 const secs=+$('#mins').value*60+(+$('#seconds').value)
 if(secs){close();start(form.querySelector('#label').value.trim()||'Kitchen timer',secs)}
 }
}
document.onkeydown=e=>{
 if(e.key==='F11'){e.preventDefault();window.kitchen.full();return}
 if(modal.open||e.target.matches('input,textarea,select'))return
 if(e.key==='Escape'){if(screen==='cook')detail();else if(screen==='detail')back();else home()}
 if(screen==='cook'){if(e.key==='ArrowLeft'&&step>0)act('prev');if(e.key==='ArrowRight'&&step<current.steps.length-1)act('next')}
}
vault().catch(()=>toast('Photo storage is unavailable.')).finally(()=>{home();setInterval(tick,500)})
function dismiss(){let el=$('#intro');if(!el)return;el.style.opacity=0;el.style.pointerEvents='none';setTimeout(()=>el.remove(),360)}
$('#intro').onclick=dismiss;setTimeout(dismiss,1370)

