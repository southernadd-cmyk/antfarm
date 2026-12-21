const {chromium}=require('playwright')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},reducedMotion:'reduce'})
  page.on('pageerror',err=>console.log(err.message))
  page.on('console',m=>console.log(m.text().slice(0,200)))
  await page.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
  async function shot(name){
   await page.screenshot({path:name+'.jpg',quality:81})
   assert.equal(await page.locator('#insects').isVisible(),true)
  }
  const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:5000})
  await shot('opening')
  await click('Two switches · manual')
  await shot('planning')
  await click('Colony')
  await click('Watch colony')
  await click('Nest')
  await shot('nest')
  await click('Entrance')
  await shot('entrance')
  await page.setViewportSize({width:390,height:844})
  await click('Queen')
  await shot('phone')
 }finally{await browser.close()}
})()
