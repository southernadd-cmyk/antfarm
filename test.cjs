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
  for(let i=0;i<10&&nodes['#status'].textContent!==name;i++)step?key(' '):tick()
  assert.equal(nodes['#status'].textContent,name)
  key('Enter')
 }
 pick(manual?'Two switches · manual':'One switch · automatic',false)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Confirm'])pick(name)
 assert.match(nodes['#budget'].textContent,/2 points/)
 pick('Orders');pick('Undo last')
 assert.match(nodes['#budget'].textContent,/4 points/)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Cancel','Lower tunnel · flood risk','Confirm','End day','End day'])pick(name)
 assert.match(nodes['#note'].textContent,/Flood lost/)
 pick("Continue");assert.match(nodes["#heading"].textContent,/Day 2/)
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
  s=next
 }
 assert.ok(s.ants.length>12&&s.ants.length<=24)
}
console.log('3600 simulated days passed')
