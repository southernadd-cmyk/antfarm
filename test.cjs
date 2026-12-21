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
 new Function('document','window','setTimeout','clearTimeout',script)(document,{},f=>{tick=f},()=>{tick=null})
 function pick(name,step=manual){
  for(let i=0;i<10&&nodes['#status'].textContent!==name;i++)step?key(' '):tick()
  assert.equal(nodes['#status'].textContent,name)
  key('Enter')
 }
 pick(manual?'Two switches · manual':'One switch · automatic',false)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Confirm'])pick(name)
 assert.match(nodes['#budget'].textContent,/2 points/)
 pick('Orders');pick('Undo granary')
 assert.match(nodes['#budget'].textContent,/4 pheromone/)
 for(const name of ['Build','Food','Granary · 2 points','Upper bank · dry','Cancel','Lower tunnel · flood risk','Confirm','End day','End day'])pick(name)
 assert.match(nodes['#note'].textContent,/Ten crumbs/)
 console.log(manual?'Manual passed':'Automatic passed')
}
