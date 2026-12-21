// All planning and resolution functions return new state. No clock or DOM input.
const Colony=(()=>{
 const sites=['upper bank','lower tunnel']
 const jobs=['Balanced','Gather food','Tend brood']
 // Each chamber connects to its parent through one tunnel.
 const tunnels={pantry:'gate',nursery:'pantry','upper bank':'pantry','lower tunnel':'gate'}
 function route(room){
  const path=[room]
  while(tunnels[room])path.unshift(room=tunnels[room])
  return path
 }
 const fresh=(seed=17)=>({version:1,seed,day:1,food:8,points:4,morale:70,
  brood:[0,0,0],ants:Array.from({length:12},(_,id)=>({id,job:'Rest'})),
  rooms:[],priority:jobs[0],orders:[],log:[],report:''})
 const rain=s=>s.day===1||s.seed%3===0
 const capacity=s=>8+4*s.rooms.length
 const cost=x=>sites.includes(x)?2:1
 const available=s=>s.points-s.orders.reduce((v,x)=>v+cost(x),0)
 const priority=s=>s.orders.find(x=>jobs.includes(x))||s.priority
 function choices(s){
  return [...sites.filter(x=>!s.rooms.includes(x)),
   ...jobs.filter(x=>x!==s.priority&&!s.orders.some(y=>jobs.includes(y)))]
   .filter(x=>!s.orders.includes(x)&&available(s)>=cost(x))
 }
 function queue(s,x){
  if(!choices(s).includes(x))throw Error('Unavailable order')
  return {...s,orders:[...s.orders,x]}
 }
 const undo=s=>({...s,orders:s.orders.slice(0,-1)})
 function resolve(s){
  const n=JSON.parse(JSON.stringify(s))
  n.priority=priority(s)
  const builds=s.orders.filter(x=>sites.includes(x))
  n.rooms.push(...builds)
  const wet=rain(s), workers=n.ants.length
  // Rotate crews so the same workers do not always take the building jobs.
  const builders=builds.length*2
  const nurses=Math.min(s.brood.length,n.priority===jobs[2]?4:n.priority===jobs[1]?1:2)
  const rest=n.priority===jobs[0]?2:1
  let collected=0
  for(const ant of n.ants){
   const i=(ant.id+s.day)%workers
   ant.job=i<builders?'Build':i<builders+nurses?'Nurse':i<builders+nurses+rest?'Rest':'Forage'
   const target=ant.job==='Build'?builds[Math.floor(i/2)]:
    ant.job==='Nurse'?'nursery':ant.job==='Forage'&&!wet&&n.rooms.includes(sites[1])?sites[1]:'pantry'
   ant.route=route(target)
   if(ant.job==='Forage')collected++
  }
  // The lower route gives a bonus in dry weather but leaks during rain.
  const lower=n.rooms.some(room=>route(room).length===2)
  collected=Math.max(0,collected+(lower&&!wet?2:0)-(wet?1:0))
  const meals=Math.ceil(workers/4)+Math.ceil(s.brood.length/3)
  const eaten=Math.min(meals,s.food+collected)
  const leak=wet&&lower?Math.min(2,s.food+collected-eaten):0
  const stored=s.food+collected-eaten-leak
  n.food=Math.min(capacity(n),stored)
  const fed=eaten===meals
  n.morale=Math.min(100,Math.max(0,s.morale+(fed?rest:-8)-leak))
  if(fed){
   for(let i=0;i<nurses;i++)n.brood[i]++
   while(n.brood[0]>=3&&n.ants.length<24){
    n.brood.shift()
    n.ants.push({id:n.ants.length,job:'Rest'})
   }
   if(n.brood.length<5&&n.ants.length<24)n.brood.push(0)
  }
  n.log.push({day:s.day,orders:s.orders.slice()})
  n.points=Math.min(8,available(s)+4)
  n.orders=[]
  n.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  n.day++
  n.report=[wet?'Rain.':'Dry day.',builds.length?'Built at '+builds.join(' and ')+'.':'',
   'Gathered '+collected+', ate '+eaten+' of '+meals+' needed.',
   leak?'Flood lost '+leak+'.':'',stored>n.food?'No space for '+(stored-n.food)+'.':'','Food '+s.food+' → '+n.food+'.',
   fed?'Nursed '+nurses+'. New workers '+(n.ants.length-workers)+'.':'Too little food. Brood growth paused.',
   'Morale '+s.morale+' → '+n.morale+'.'].filter(Boolean).join(' ')
  return n
 }
 return {fresh,rain,capacity,available,priority,choices,queue,undo,resolve,sites,jobs}
})()
if(typeof module!=='undefined')module.exports=Colony
