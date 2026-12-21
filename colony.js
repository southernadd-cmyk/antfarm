// All planning and resolution functions return new state. No clock or DOM input.
const Colony=(()=>{
 const sites=['upper bank','lower tunnel']
 const facilities={
  'Fungus garden':'Grow two extra crumbs every day, even in a storm.',
  'Dormitory':'Rested workers add three morale each day.',
  'Infirmary':'Treat spider bites and prevent the morale loss.',
  'Sap trap':'Keep spiders and beetles outside the gate.'
 }
 const structures=[...sites,...Object.keys(facilities)]
 const forecast=['','Rain. Build a granary to store more food.','Dry. Silk at the gate. A spider arrives tomorrow.',
  'Spider today. A sap trap keeps it out.','Dry. A beetle is heading for the pantry tomorrow.',
  'Beetle today. Protect the food with a sap trap.','Dry. Stock up for tomorrow’s storm.',
  'Storm today. Foragers stay inside. The lower tunnel may flood.']
 const jobs=['Balanced','Gather food','Tend brood']
 // Each chamber connects to its parent through one tunnel.
 const tunnels={'Fungus garden':'pantry','Dormitory':'nursery','Infirmary':'nursery','Sap trap':'gate',pantry:'gate',nursery:'pantry','upper bank':'pantry','lower tunnel':'gate'}
 function route(room){
  const path=[room]
  while(tunnels[room])path.unshift(room=tunnels[room])
  return path
 }
 const fresh=(seed=17)=>({version:1,seed,day:1,food:8,points:4,morale:70,
  brood:[0,0,0],ants:Array.from({length:12},(_,id)=>({id,job:'Rest'})),
  rooms:[],priority:jobs[0],orders:[],log:[],report:''})
 const rain=s=>s.day===1||s.day===7||(s.day>7&&s.seed%3===0)
 const capacity=s=>8+4*s.rooms.filter(x=>sites.includes(x)).length
 const cost=x=>sites.includes(x)?2:structures.includes(x)?3:1
 const available=s=>s.points-s.orders.reduce((v,x)=>v+cost(x),0)
 const priority=s=>s.orders.find(x=>jobs.includes(x))||s.priority
 function choices(s){
  return [...structures.filter(x=>!s.rooms.includes(x)),
   ...jobs.filter(x=>x!==s.priority&&!s.orders.some(y=>jobs.includes(y)))]
   .filter(x=>!s.orders.includes(x)&&available(s)>=cost(x))
 }
 function queue(s,x){
  if(!choices(s).includes(x))throw Error('Unavailable order')
  return {...s,orders:[...s.orders,x]}
 }
 const undo=s=>({...s,orders:s.orders.slice(0,-1)})
 // Colony priorities become public work requests. Each worker reads those
 // requests, local trail strength, its own stamina and its learned preferences.
 const unit=x=>Math.min(1,Math.max(0,x))
 const ramp=(x,a,b)=>unit((x-a)/(b-a))
 const graph={
  Sense:['Claim'],Claim:['Excavate','Fetch meal','Seek bed','Respond','Cultivate','Explore','Follow trail','Take cover'],
  Excavate:['Shore up'], 'Shore up':['Finish chamber'],'Finish chamber':['Return'],
  'Fetch meal':['Carry meal'],'Carry meal':['Feed brood'],'Feed brood':['Return'],
  'Seek bed':['Recover'],Recover:['Return'],'Take cover':['Huddle'],Huddle:['Return'],
  Respond:['Guard gate','Treat bites'],'Guard gate':['Signal danger'],'Signal danger':['Return'],'Treat bites':['Return'],
  Cultivate:['Harvest'],Harvest:['Store crop'],'Store crop':['Return'],
  Explore:['Inspect patch'],'Follow trail':['Inspect patch'],'Inspect patch':['Retreat','Collect','Warn'],
  Warn:['Reroute','Retreat'],Reroute:['Inspect patch'],Retreat:['Return'],
  Collect:['Lay trail'],'Lay trail':['Haul'],Haul:['Wait','Unload'],Wait:['Unload'],Unload:['Return'],
  Return:['Done'],Done:[]
 }
 function shift(n,builds,wet,spider,beetle,storm){
  const has=x=>n.rooms.includes(x),ants=n.ants
  const hunger=ramp(1-n.food/capacity(n),.1,.9)
  const stress=ramp(82-n.morale,0,44)
  const care=n.priority===jobs[2],rush=n.priority===jobs[1]
  const weary=ants.reduce((sum,a)=>sum+ramp(1-(a.energy??1),.35,.85),0)/ants.length
  const recovery=Math.max(Math.min(weary,1-hunger),Math.min(stress,1-hunger))
  const nurseryNeed=Math.min(ramp(n.brood.length,2,5),1-hunger,1-weary)
  const quota={
   Build:builds.length*2,
   Nurse:Math.min(n.brood.length,care?4:rush?1:2+Number(nurseryNeed>.72)),
   Rest:(rush||care?1:2)+Math.round(recovery*2),
   Medic:Number(spider&&has('Infirmary')),
   Garden:Number(has('Fungus garden')),
   Guard:Number(spider||beetle)
  }
  // Do not promise the same worker twice, even with a full build queue.
  let free=ants.length
  for(const job of Object.keys(quota)){
   quota[job]=Math.min(free,quota[job]);free-=quota[job]
  }
  const patches=['meadow','clover','log']
  const trails=n.trails??={}
  for(const p of patches)trails[p]??={food:0,alarm:0}
  const traffic=[0,0,0],stock=[4,5,6],used={},queue=[]
  let stored=0,rest=0,nurses=0,guarded=false,treated=false,harvest=0
  let losses=wet?1:0,ambush=spider?5:0
  const finished=[]
  const random=(id,k)=>((Math.imul(id+1,2654435761)^Math.imul(k+1,2246822519)^n.seed)>>>0)/4294967296
  // Stable tie breaks make resolution independent of display or array order.
  const workers=[...ants].sort((a,b)=>random(a.id,3)-random(b.id,3)||a.id-b.id)
  const schedule=(a,next,t)=>{
   const prev=a.trace.at(-1)
   if(prev&&!graph[prev].includes(next))throw Error(prev+' to '+next)
   a.trace.push(next)
   ;(queue[t]??=[]).push(a)
  }
  for(const a of workers){
   a.trace=[];a.patch=null;a.retry=false;a.delivered=0
   a.energy??=.55+.45*random(a.id,9)
   schedule(a,'Sense',0)
  }
  function choose(a){
   const tired=ramp(1-a.energy,.12,.77)
   const brood=ramp(n.brood.length,0,5)
   const support=Math.min(brood,1-hunger)
   // Fuzzy OR = maximum, AND = minimum. Experience biases, never locks, a role.
   const drive={
    Build:Math.max(.54,Math.min(1-tired,quota.Build/4)),
    Rest:Math.max(tired,stress*.9),
    Nurse:Math.max(support,care?.94:.25),
    Medic:spider?.96:0,Guard:Math.max(spider?.88:0,beetle?.71:0),
    Garden:Math.max(.45,hunger),
    Forage:Math.max(.42,hunger,rush?.97:0,Math.min(1-tired,1-support)),
    Shelter:storm?.78:0
   }
   let best=-1,job
   for(const [i,k] of Object.keys(drive).entries()){
    if(k==='Forage'?storm||!free:k==='Shelter'?!storm||!free:!quota[k])continue
    const score=.62*drive[k]+.18*random(a.id,i+11)+.12*Number(a.job===k)+.08*(k==='Rest'?tired:1-tired)
    if(score>best){best=score;job=k}
   }
   if(job in quota)quota[job]--
   else free--
   a.job=job
   a.confidence=Math.round(100*best)
   used[job]=(used[job]||0)+1
   a.fatigue=Math.round(tired*100)
   const target={Build:builds[Math.floor((used.Build-1)/2)],Rest:has('Dormitory')?'Dormitory':'nursery',
    Shelter:'pantry',Nurse:'nursery',Guard:'gate',Medic:'Infirmary',Garden:'Fungus garden'}[job]
   if(target)a.route=route(target)
  }
  function scout(a){
   const scores=patches.map((p,i)=>{
    const tr=trails[p]
    if(a.patch===p||stock[i]<=0)return -1
    const safe=1-tr.alarm,clear=1-ramp(traffic[i],0,5)
    const recruit=Math.min(safe,tr.food,clear)
    const explore=Math.min(safe,1-tr.food,clear)
    return .48*recruit+.24*explore+.18*clear+.1*random(a.id,i)-.5*tr.alarm
   })
   const idx=scores.indexOf(Math.max(...scores))
   if(scores[idx]<0)return false
   a.patch=patches[idx];traffic[idx]++
   a.route=route(idx===2&&has('lower tunnel')&&!wet?'lower tunnel':idx===1&&has('upper bank')?'upper bank':'pantry')
   return true
  }
  for(let t=0;t<queue.length;t++){
   for(const tr of Object.values(trails)){tr.food*=.979;tr.alarm*=.965}
   for(const a of queue[t]||[]){
    const step=a.trace.at(-1)
    const next=(name,delay=1)=>schedule(a,name,t+delay)
    switch(step){
     case 'Sense':next('Claim',1+Math.floor(random(a.id,6)*7));break
     case 'Claim':{
      choose(a)
      if(a.job==='Forage'){
       if(!scout(a)){a.route=route('pantry');next('Take cover');break}
       next(trails[a.patch].food>.26?'Follow trail':'Explore')
      }else next({Build:'Excavate',Rest:'Seek bed',Shelter:'Take cover',Nurse:'Fetch meal',
       Guard:'Respond',Medic:'Respond',Garden:'Cultivate'}[a.job])
      break
     }
     case 'Respond':next(a.job==='Guard'?'Guard gate':'Treat bites');break
     case 'Guard gate':guarded=true;trails.meadow.alarm=1;next('Signal danger');break
     case 'Treat bites':treated=true;next('Return');break
     case 'Finish chamber':finished.push(a.route.at(-1));next('Return');break
     case 'Recover':rest++;next('Return');break
     case 'Feed brood':nurses++;next('Return');break
     case 'Store crop':harvest+=2;next('Return');break
     case 'Inspect patch':{
      const i=patches.indexOf(a.patch)
      traffic[i]--
      if(spider&&i===0){trails.meadow.alarm=1;next('Warn')}
      else if(stock[i]===0||trails[a.patch].alarm>.82)next('Warn')
      else if(losses>0){losses--;next('Retreat')}
      else if(ambush>0&&!(guarded&&i===2&&trails.log.food>.85)){ambush--;trails[a.patch].alarm=unit(trails[a.patch].alarm+.21);next('Retreat')}
      else{stock[i]--;next('Collect')}
      break
     }
     case 'Warn':
      if(!a.retry&&scout(a)){a.retry=true;next('Reroute')}
      else next('Retreat')
      break
     case 'Lay trail':{
      const tr=trails[a.patch]
      tr.food=unit(tr.food+.44);next('Haul');break
     }
     case 'Haul':next(traffic[patches.indexOf(a.patch)]>=2?'Wait':'Unload');break
     case 'Unload':stored++;a.delivered=1;next('Return');break
     case 'Return':
      a.energy=unit(a.energy+({Rest:.7,Shelter:.4,Build:-.31,Forage:-.22}[a.job]??-.14))
      next('Done');break
     case 'Done':break
     default:next(graph[step][0])
    }
   }
  }
  if(builds.some(x=>finished.filter(y=>x===y).length!==2))throw Error('Incomplete chamber')
  return {collected:stored+harvest,rest,nurses,guarded,treated}
 }
 function resolve(s){
  const n=JSON.parse(JSON.stringify(s))
  n.priority=priority(s)
  const builds=s.orders.filter(x=>structures.includes(x))
  n.rooms.push(...builds)
  const wet=rain(s), workers=n.ants.length
  const has=x=>n.rooms.includes(x)
  const lower=has(sites[1])
  const spider=s.day===3&&!has('Sap trap')
  const beetle=s.day===5&&!has('Sap trap')
  const storm=s.day===7
  const work=shift(n,builds,wet,spider,beetle,storm)
  const {rest,nurses}=work
  const collected=work.collected+(lower&&!wet?Math.min(2,n.ants.filter(a=>a.patch==='log'&&a.delivered).length):0)
  const stolen=beetle?Math.min(work.guarded?5:6,s.food):0
  const meals=Math.ceil(workers/4)+Math.ceil(s.brood.length/3)
  const eaten=Math.min(meals,s.food-stolen+collected)
  const leak=wet&&lower?Math.min(storm?4:2,s.food-stolen+collected-eaten):0
  const stored=s.food-stolen+collected-eaten-leak
  n.food=Math.min(capacity(n),stored)
  const fed=eaten===meals
  n.morale=Math.min(100,Math.max(0,s.morale+(fed?rest:-8)-leak
   +(has('Dormitory')?3:0)-(spider&&!work.treated?18:0)))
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
  if(storm)n.outcome={won:fed&&n.food>=4&&n.morale>=70,food:n.food,morale:n.morale,fed}
  const event=storm?'Storm. Foragers sheltered.':
   s.day===3?(!spider?'Spider trapped.':work.treated?'Spider bites treated. Foraging disrupted.':'Spider bites cost 18 morale and disrupted foraging.'):
   s.day===5?(beetle?'Beetle stole '+stolen+'.':'Beetle trapped.'):wet?'Rain.':'Dry day.'
  n.report=[event,builds.length?'Built: '+builds.join(' and ')+'.':'',
   'Gathered '+collected+', ate '+eaten+' of '+meals+' needed.',
   leak?'Flood lost '+leak+'.':'',stored>n.food?'No space for '+(stored-n.food)+'.':'','Food '+s.food+' → '+n.food+'.',
   fed?'Nursed '+nurses+'. New workers '+(n.ants.length-workers)+'.':'Too little food. Brood growth paused.',
   'Morale '+s.morale+' → '+n.morale+'.'].filter(Boolean).join(' ')
  return n
 }
 return {graph,facilities,forecast,cost,fresh,rain,capacity,available,priority,choices,queue,undo,resolve,sites,jobs}
})()
if(typeof module!=='undefined')module.exports=Colony
