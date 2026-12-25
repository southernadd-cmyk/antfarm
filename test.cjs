// Run with node test.cjs. Simulate DOM buttons and the scan clock without speech.
const assert=require('node:assert/strict')
const script=require('node:fs').readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
for(const manual of [false,true]){
 let tick,keydown,time=0
 const nodes={}
 const element=()=>({children:[],focus(){},scrollIntoView(){},classList:{toggle(){}},
 replaceChildren(){this.children=[]},append(b){this.children.push(b)},click(){this.onclick()}})
 const document={querySelector:s=>nodes[s]??=element(),createElement:element,
 addEventListener:(_,f)=>keydown=f,activeElement:{matches:()=>false}}
 const key=k=>keydown({key:k,timeStamp:time+=250,preventDefault(){}})
 new Function('Colony','document','window','setTimeout','clearTimeout',script)(require('./colony.js'),document,{},f=>{tick=f},()=>{tick=null})
 function pick(name,step=manual){
  assert.ok(nodes.nav.children.length<=8)
  for(let i=0;i<10&&nodes['#status'].textContent!==name;i++)step?key(' '):tick()
  assert.equal(nodes['#status'].textContent,name)
  key('Enter')
 }
 assert.doesNotMatch(nodes['#note'].textContent,/\b(?:Space|Enter|Esc|Tab)\b/)
 pick(manual?'Two switches · manual':'One switch · automatic',false)
 assert.equal(nodes['#hint'].textContent,manual?'Next switch moves · Select switch chooses':'Wait for the highlight · Press your switch to choose')
 if(!manual){
  key(' ')
  assert.equal(nodes['#status'].textContent,'Paused · Press your switch to resume')
  key('Enter')
 }
 pick("Build granary");pick("Back");pick("Back");pick("Back")
 pick("Colony");pick("Watch colony");pick("Nest");pick("Entrance");pick("Pantry");pick("Queen");pick("Back");pick("Back")
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Confirm'])pick(name)
 assert.match(nodes['#budget'].textContent,/2 points/)
 pick('Orders');pick('Undo last')
 assert.match(nodes['#budget'].textContent,/4 points/)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Cancel','Lower tunnel · flood risk','Confirm','End day','End day'])pick(name)
 assert.match(nodes['#note'].textContent,/Flood lost/)
 pick("Continue");assert.match(nodes["#heading"].textContent,/Day 2/)
 pick("Colony");pick("Worker log");pick("Next worker");pick("Trail map");pick("Back");pick("Back")
 pick('Build');pick('Sap trap · 3 points');pick('Confirm')
 for(let day=2;day<=7;day++){
  pick('End day');pick('End day')
  if(day<7)pick('Continue')
 }
 assert.equal(nodes['#heading'].textContent,'Goal missed')
 pick('Keep playing')
 assert.match(nodes['#heading'].textContent,/Day 8/)
 pick('Advisor');pick('Restart colony');pick('Cancel')
 assert.match(nodes['#heading'].textContent,/Day 8/)
 pick('Advisor');pick('Restart colony');pick('Start again')
 assert.match(nodes['#heading'].textContent,/Day 1 · Spring/)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Confirm','End day','End day','Continue','Build','Sap trap · 3 points','Confirm'])pick(name)
 for(let day=2;day<=7;day++){
  pick('End day');pick('End day')
  if(day<7)pick('Continue')
 }
 assert.equal(nodes['#heading'].textContent,'Lawn secured')
 pick('Day report');assert.match(nodes['#note'].textContent,/Storm/)
 for(const name of ['Continue','Build','Military buildings','Academy','Confirm','End day','End day','Grant leave','Cancel','Keep working','Confirm','Continue',
  'Train & defend','Train Soldier','Confirm','Orders','Undo last','Train & defend','Train Soldier','Confirm','End day','End day','Continue',
  'Expeditions','Picnic Blanket','Confirm','End day','End day','Continue','Build','Dig east gallery','Confirm','End day','End day','Continue'])pick(name)
 assert.match(nodes['#heading'].textContent,/Day 12/)
 // Reproduce a returning player with a day-three infirmary order.
 for(const name of ['Advisor','Restart colony','Start again','End day','End day','Continue','End day','End day','Continue','Build','Care & rest','Infirmary','Confirm'])pick(name)
 assert.match(nodes['#note'].textContent,/Spider at the gate.*end the day.*Build an infirmary.*Treat bites/i)
 assert.doesNotMatch(nodes['#note'].textContent,/Planned:|Today ·/)
 pick('Build');pick('Sap trap · 3 points');pick('Confirm')
 assert.match(nodes['#note'].textContent,/defences will stop the attack/)
 pick('Orders');pick('Undo last')
 assert.match(nodes['#note'].textContent,/Foragers may bring back less food/)
 // A fresh save must reach the week goal by following only the labelled hints.
 pick('Advisor');pick('Restart colony');pick('Start again')
 pick('Colony');pick('Settings');pick('Change controls')
 pick(manual?'Two switches · manual':'One switch · automatic',manual)
 pick('Colony');pick('Settings');pick('Turn guide on');pick('Back')
 for(let count=0;count<45&&nodes['#heading'].textContent!=='Lawn secured';count++){
  const choices=nodes.nav.children.filter(b=>b.recommended)
  assert.equal(choices.length,1,nodes['#heading'].textContent)
  pick(choices[0].textContent)
 }
 assert.equal(nodes['#heading'].textContent,'Lawn secured')
 console.log(manual?'Manual passed':'Automatic passed')
}

const C=require('./colony.js')
const start=C.fresh()
const upper=C.queue(start,'upper bank')
assert.deepEqual(C.undo(upper),start)
assert.throws(()=>C.queue(upper,'upper bank'))
assert.throws(()=>C.queue(start,'invalid'))
assert.equal(C.resolve(upper).points,6)
assert.equal(C.resolve(upper).food-C.resolve(C.queue(start,'lower tunnel')).food,2)
const hungry=C.resolve({...start,food:0,orders:C.sites})
assert.deepEqual(hungry.brood,start.brood)
assert.ok(hungry.morale<start.morale)
for(let seed=0;seed<60;seed++){
 let s=C.fresh(seed)
 for(let day=0;day<60;day++){
  const options=C.choices(s)
  if(options.length)s=C.queue(s,options[(seed+day)%options.length])
  const before=JSON.stringify(s)
  const next=C.resolve(s)
  assert.equal(JSON.stringify(s),before)
  assert.deepEqual(next,C.resolve(JSON.parse(before)))
  assert.ok(next.food>=0&&next.food<=C.capacity(next))
  assert.ok(next.points>=4&&next.points<=8)
  assert.ok(next.morale>=0&&next.morale<=100)
  assert.equal(next.log.length,next.day-1)
  s=next.pending?C.respond(next,C.responses(next)[0][0]):next
 }
 assert.ok(s.ants.length>12&&s.ants.length<=24)
}
console.log('3600 simulated days passed')

function week(plan){
 let s=C.fresh()
 for(let i=0;i<7;i++){
  s=C.resolve(plan[i]?C.queue(s,plan[i]):s)
  if(i<6)assert.equal(s.outcome,undefined)
 }
 assert.deepEqual(C.resolve(s).outcome,s.outcome)
 return s
}
assert.equal(week([]).outcome.won,false)
assert.equal(week(['upper bank']).outcome.won,false)
for(const plan of [['upper bank','Sap trap'],['upper bank','Dormitory','Fungus garden'],
 ['lower tunnel','Sap trap','Fungus garden'],['upper bank','Infirmary','Fungus garden']]){
 assert.equal(week(plan).outcome.won,true)
}
const trap=C.resolve(C.queue(start,'Sap trap'))
assert.equal(C.capacity(trap),8)
assert.ok(!C.choices(trap).includes('Sap trap'))
assert.equal(C.resolve(C.resolve(trap)).report.includes('Spider trapped'),true)
console.log('Backyard Lawn scenarios passed')

// Exercise real Three.js geometry and transforms without requiring a GPU.
const Farm=require('./farm.js')
const THREE=require('./vendor/three.min.js')
const full={...C.fresh(),rooms:[...C.sites,...Object.keys(C.facilities)],food:16,day:3,
 ants:Array.from({length:24},(_,id)=>({id,job:'Forage',route:['gate','pantry']}))}
const snapshot=JSON.stringify(full)
let frames=0
class Probe {
 shadowMap={}
 setSize(){}
 render(scene,camera){
  frames++
  assert.ok(camera.isPerspectiveCamera)
  assert.ok(scene.children.some(x=>x.isGroup&&x.children[0].geometry.attributes.position.count>50000))
  if(frames===1){
   const ground=scene.children.find(x=>x.isGroup).children[0]
   ground.updateMatrixWorld()
   const ray=new THREE.Raycaster()
   function depth(x,y){
    ray.set(new THREE.Vector3(x,360-y,120),new THREE.Vector3(0,0,-1))
    return ray.intersectObject(ground)[0].point.z
   }
   assert.ok(depth(388,238)<1 && depth(239,151)<1)
   assert.ok(depth(370,338)>29)
   assert.ok(ground.geometry.attributes.normal.array.every(Number.isFinite))
   assert.ok(ground.geometry.attributes.position.array.every(Number.isFinite))
  }
  const mesh=scene.children.find(x=>x.isInstancedMesh&&x.geometry.type==="SphereGeometry")
  assert.ok(mesh.count>400&&mesh.count<=mesh.instanceMatrix.count)
  assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
 }
}
const labels={dataset:{},replaceChildren(...nodes){this.children=nodes}}
global.document={createElement:()=>({style:{}})}
const draw=Farm.create({...THREE,WebGLRenderer:Probe},{clientWidth:860,clientHeight:480,parentElement:{querySelector:()=>labels}})
draw.camera("Nest",true)
for(const day of [3,5,7])draw({...full,day},5)
for(const room of [...full.rooms,'nursery','pantry']){
 for(let t=0;t<90;t+=.25){
  const [x,y,a]=Farm.position({id:2,job:'Build',route:['gate',room]},t)
  assert.ok(x>-270&&x<890&&y>-265&&y<625&&Number.isFinite(a))
 }
}
const noop=()=>{}
const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:75})},{get:(o,k)=>o[k]||noop})
const canvas={getContext:()=>ctx,addEventListener:noop}
global.document={querySelector:()=>canvas,addEventListener:noop}
global.window={THREE:{...THREE,WebGLRenderer:Probe}}
global.matchMedia=()=>({matches:true})
let scheduled=false
global.cancelAnimationFrame=()=>{scheduled=false}
global.requestAnimationFrame=()=>{scheduled=true}
const farm=Farm.mount()
farm.update(full)
assert.equal(frames,4)
assert.equal(scheduled,false)
farm.option()[0][1]()
assert.equal(scheduled,true)
farm.option()[0][1]()
assert.equal(scheduled,false)
window.THREE=undefined
Farm.mount().update(full)
assert.equal(canvas.hidden,true)
assert.equal(JSON.stringify(full),snapshot)
console.log('Farm transforms, motion and fallback passed')

// Controlled interventions: same weather, seed, brood and workforce.
const visitors=(food,alarm)=>C.resolve({...C.fresh(),trails:{meadow:{food,alarm}}}).ants.filter(a=>a.patch==='meadow').length
assert.ok(visitors(1,0)>visitors(0,0))
assert.ok(visitors(1,1)<visitors(0,0))
const exhausted=C.fresh()
exhausted.ants.forEach(a=>a.energy=0)
const resting=s=>C.resolve(s).ants.filter(a=>a.job==='Rest').length
assert.ok(resting(exhausted)>resting(C.fresh()))
const covered=new Set()
for(const list of [[],['upper bank','Infirmary','Fungus garden'],['Sap trap','Dormitory']]){
 let s=C.fresh()
 for(let i=0;i<14;i++){
  s=C.resolve(list[i]?C.queue(s,list[i]):s)
  if(s.pending)s=C.respond(s,C.responses(s)[0][0])
  for(const a of s.ants){
   if(!a.trace)continue
   assert.equal(a.trace.at(-1),'Done')
   assert.ok(a.trace.length<24)
   assert.equal(a.trace.includes('Unload'),!!a.delivered)
   for(const step of a.trace)covered.add(step)
   for(const t of [0,2,7,18])assert.ok(Farm.position(a,t).slice(0,3).every(Number.isFinite))
  }
 }
}


const plans=[
 ['Academy'],['Train Soldier','upper bank'],['Dig east gallery'],['Gym','Fungus garden'],
 ['Promote Major'],['Barracks','Vegetable Patch'],['Dormitory'],['Train Scout'],
 ['Picnic Blanket','Drain'],['Compost Heap','Infirmary'],['Desert Edge'],['Scent Lab'],
 ['Rainforest Floor'],['Crop rotation'],['Reinforced gates'],['Quarantine'],['Insulated stores'],
 ['Dig west gallery'],['Mess Hall'],['Grooming Spa'],['Watchtower'],['Decoy'],['Acid sprayer']
]
let colony=C.fresh()
for(let i=0;i<40;i++){
 if(i>=35&&colony.water<8)colony=C.queue(colony,'Collect dew')
 for(const k of plans[i]||[]){
  assert.equal(C.locked(colony,k),'',k+' day '+colony.day+' '+C.locked(colony,k))
  colony=C.queue(colony,k)
 }
 colony=C.resolve(colony)
 if(colony.pending){
  assert.throws(()=>C.resolve(colony))
  colony=C.respond(JSON.parse(JSON.stringify(colony)),C.responses(colony)[0][0])
 }
 for(const a of colony.ants)for(const step of a.trace||[])covered.add(step)
}
assert.ok(colony.campaign.won)

assert.deepEqual(Object.keys(C.graph).filter(x=>!covered.has(x)),[])
console.log('All '+covered.size+' actions reached. Royal charter achieved.')
const academy=C.resolve(C.queue(C.fresh(),'Academy'))
const trained=C.resolve(C.queue(academy,'Train Soldier'))
assert.equal(C.homeStrength(trained),1)
assert.equal(C.resolve(trained).repulsed,1)
const escorted=C.queue(trained,'Picnic Blanket')
assert.equal(C.homeStrength(escorted),0)
assert.throws(()=>C.queue(escorted,'Rally patrol'))
assert.equal(C.resolve(escorted).repulsed||0,0)
assert.deepEqual(C.undo(escorted),trained)
const scouted=C.resolve(C.queue(academy,'Train Scout'))
assert.throws(()=>C.queue(scouted,'Train Scout'))
assert.ok(C.choices(scouted).includes('Train Soldier'))
