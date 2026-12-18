const {_electron}=require('playwright-core'),path=require('path'),assert=require('node:assert/strict')
;(async()=>{
let exe=process.argv[2],args=['--user-data-dir='+path.resolve('qa-'+Date.now())]
if(!exe)args.push(path.resolve('app'))
let app,p,errors=[],net=[]
async function launch(){
 app=await _electron.launch({executablePath:exe?path.resolve(exe):require('electron'),args})
 p=await app.firstWindow();p.setDefaultTimeout(6000)
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)});p.on('console',e=>{if(e.type()==='error')console.log(e.text())})
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
 await p.context().setOffline(true)
 await p.waitForSelector('.hero');await p.waitForTimeout(1950)
}
let $=s=>p.locator(s).first(),click=a=>$('[data-do="'+a+'"]:visible').click(),shot=async n=>{await p.waitForTimeout(520);await p.screenshot({path:n+'.jpg',quality:88})}
try{
await launch()
await shot('Kitchen')
await click('fav:r0')
await click('read:r0');await click('more');await click('more');await shot('Recipe')
assert.match(await $('.detail').innerText(),/360 g/)
await p.fill('#notes','Family note');await click('schedule');await p.click('#schedule button.green');await click('plan')
await shot('Week');await click('basket')
assert.match(await $('dialog').innerText(),/360 g/);await click('close')
await click('pantry');await p.fill('#item','tomatoes, garlic, basil');await p.keyboard.press('Enter')
await shot('Pantry');await click('read:r0');await click('cook');await click('next');await shot('Cooking')
await click('timer');await p.fill('#mins','0');await p.fill('#seconds','1');await p.click('#newtime button')
await p.waitForSelector('#alert:visible');await p.click('#alert')
for(let i=0;i<3;i++)await click('next')
await click('finish');await shot('Finish');await click('review');await click('rate:5')
await click('lab');await shot('Lab');await click('make');await click('book')
await click('add');await p.fill('#name','My soup');await p.fill('#ingredients','2 - tomatoes\n0.5 tsp salt');await p.fill('#steps','Chop\n[4] Combine')
await p.setInputFiles('#photo','app/chef.png')
await p.click('#editor button.green');await p.waitForSelector('.detail');assert.equal(await $('h1').innerText(),'My soup')
await click('book');await click('dairy');assert.ok(await p.locator('article').count()<24);await click('dairy');await p.fill('#query','poha');assert.equal(await p.locator('article').count(),1)
await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1000,710))
await click('home');await shot('Small')
await app.close();app=null;await launch()
await click('saved');await click('read:r0');assert.equal(await $('#notes').inputValue(),'Family note')
await click('book');await click('own');assert.equal(await p.locator('article').count(),2);await p.waitForFunction(()=>document.querySelector('article img[src^=blob]')?.naturalWidth>0);await click('basket');assert.match(await $('dialog').innerText(),/360 g/)
assert.deepEqual(errors,[]);assert.deepEqual(net,[]);console.log('PASS · local cookbook, pantry, servings, planner, shopping list, timer, notes, custom recipes, offline restart')
} catch(err){if(p&&!p.isClosed())await shot('error');throw err}finally{if(app)await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

