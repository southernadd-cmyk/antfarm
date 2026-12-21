// All planning and resolution functions return new state. No clock or DOM input.
const Colony=(()=>{
 const sites=['upper bank','lower tunnel']
 const facilities={
  'Fungus garden':'Grow two extra crumbs every day, even in a storm.',
  'Dormitory':'Rested workers add three morale each day.',
  'Infirmary':'Treat spider bites and prevent the morale loss.',
  'Sap trap':'Repel spiders and the tutorial beetle. Later beetles need acid or three defence.'
 }
 const rooms={
  Academy:'Turn one worker per day into a Soldier or Scout. They leave the civilian workforce.',
  Barracks:'Raise the service limit from two to five. Each home patrol gains one extra defence.',
  Gym:'Promote a Soldier to a Major. Majors have three defence but eat one extra crumb daily.',
  Watchtower:'Reveal the next two threats and add one defence to a staffed patrol.',
  'Scent Lab':'Commission permanent improvements to food, medicine and defences.',
  'Aphid Ranch':'Turn one water into two honeydew crumbs each day. Adds a little morale.',
  'Mess Hall':'Shared meals add two morale when fed. A spare seat has been requisitioned for the minutes.',
  'Pheromone Club':'Gain four morale. Next to the dormitory, loud music cancels its rest bonus.',
  'Grooming Spa':'Spend one water to clear mites. Beside a dormitory it adds two morale.',
  Midden:'Keep waste out of the nest and prevent outbreaks of existential mites.',
  Drain:'Protect the lower store and recover two water on rainy days.',
  'Acid sprayer':'Repel armoured beetles and add two defence against raiders.',
  Decoy:'Draw wasps away from the brood.'
 }
 const wings={'Dig west gallery':['Aphid Ranch','Mess Hall','Pheromone Club','Grooming Spa','Midden'],
  'Dig east gallery':['Gym','Scent Lab','Acid sprayer','Drain','Decoy']}
 const lessons={'Train Soldier':'Academy','Train Scout':'Academy','Promote Major':'Gym'}
 const studies={'Crop rotation':'Gardens yield two extra crumbs.','Reinforced gates':'Two extra defence at home.',
  'Quarantine':'Prevent mites without building a Midden.','Insulated stores':'Save two crumbs per day in winter.'}
 const places={
  'Vegetable Patch':[0,0,4,4,'Bring back water and four materials.'],
  'Picnic Blanket':[1,7,2,0,'Bring home seven crumbs and two materials. A Soldier must escort the party.'],
  'Compost Heap':[0,1,7,0,'Salvage seven materials. Risk mites without sanitation.'],
  'Desert Edge':[2,3,5,-2,'Spend two water to recover three crumbs and five materials.'],
  'Rainforest Floor':[3,6,3,6,'Recover six water, six crumbs and three materials.']
 }
 const moves={...Object.fromEntries(Object.keys(lessons).map(k=>[k,'Training takes one shift. Ready tomorrow.'])),
  ...studies,...Object.fromEntries(Object.entries(places).map(([k,v])=>[k,v[4]])),
  'Rally patrol':'Double home defence for today. The patrol needs two extra crumbs.',
  'Collect dew':'Refill four water without sending a patrol.'}
 const season=s=>['Spring','Summer','Autumn','Winter'][Math.floor((s.day-1)/10)%4]
 const threat=d=>d<=7?({3:'Spider',5:'Beetle',7:'Storm'}[d]||''):
  ['Wasps','','Raiders','','Hosepipe','','Beetle','Heatwave','','Spider'][((d-8)%10)]
 const enlisted=s=>s.ants.filter(a=>a.caste)
 const strength=a=>({Soldier:1,Major:3,Scout:0}[a.caste]||0)
 const price=k=>k in rooms?3:k in studies?2:0
 const materials=s=>(s.materials??8)-s.orders.reduce((v,k)=>v+price(k),0)
 const objective='Day 40 inspection: five sites, 60 rating, 70 morale, four food and four water.'
 function locked(s,k){
  const has=x=>s.rooms.includes(x),troops=enlisted(s)
  if(s.orders.includes(k)||has(k)||s.research?.includes(k))return 'Already commissioned.'
  const wing=Object.keys(wings).find(w=>wings[w].includes(k))
  if(wing&&!has(wing))return 'First select '+wing+' under Build.'
  if(k==='Train Scout'&&troops.some(a=>a.caste==='Scout'))return 'Your Scout already covers the whole territory.'
  if(k in lessons){
   if(!has(lessons[k]))return 'Build the '+lessons[k]+' first.'
   if(s.orders.some(x=>x in lessons))return 'One lesson per shift.'
   if(k==='Promote Major'){
    if(!troops.some(a=>a.caste==='Soldier'))return 'Train a Soldier first.'
    if(s.orders.some(x=>x in places))return 'The patrol is away.'
   }else if(troops.length>=(has('Barracks')?5:2))return has('Barracks')?'All five bunks occupied.':'Build Barracks to expand beyond two recruits.'
  }
  if(k in studies&&!has('Scent Lab'))return 'Build a Scent Lab in the east gallery.'
  if(k in places){
   if(s.orders.some(x=>x in places||x==='Promote Major'))return 'One trip per day. No trips during promotion.'
   if((s.water??6)+places[k][3]<0)return 'Save two water first.'
   if(troops.reduce((v,a)=>v+strength(a),0)<places[k][0])return 'Requires escort strength '+places[k][0]+'.'
  }
  if(k==='Rally patrol'&&!troops.some(strength))return 'Train a Soldier first.'
  if((k==='Rally patrol'||s.orders.includes('Rally patrol'))&&
    homeStrength(s,[...s.orders,k])===0)return 'Leave at least one defender at home to rally.'
  if(materials(s)<price(k))return 'Need '+price(k)+' materials. Try the Vegetable Patch.'
  if(available(s)<cost(k))return 'Need '+cost(k)+' points. Bank points overnight.'
  return ''
 }
 function homeStrength(s,orders=s.orders){
  const trip=orders.find(k=>k in places)
  let required=trip?places[trip][0]:0,home=0,promotion=orders.includes('Promote Major')
  for(const a of enlisted(s)){
   if(promotion&&a.caste==='Soldier'){promotion=false;continue}
   if(required>0)required-=strength(a)
   else home+=strength(a)
  }
  return home
 }
 function prepare(s,n){
  const log=[],has=k=>n.rooms.includes(k),ordered=k=>s.orders.includes(k)
  const trip=s.orders.find(k=>k in places),lesson=s.orders.find(k=>k in lessons)
  const troops=enlisted(n),visits=new Set(n.visits||[])
  n.research=[...(n.research||[]),...s.orders.filter(k=>k in studies)]
  const tech=k=>n.research.includes(k)
  n.materials=materials(s)+1+s.orders.filter(k=>k in wings).length*3
  n.water=Math.min(12,(s.water??6)+(rain(s)?(has('Drain')?4:2):0)+(ordered('Collect dew')?4:0))
  let food=0,mood=0,defence=0,escort=trip?places[trip][0]:0
  const trainee=lesson&&n.ants.find(a=>lesson==='Promote Major'?a.caste==='Soldier':!a.caste)
  for(const a of troops){
   if(a===trainee)continue
   const away=!!trip&&(escort>0||a.caste==='Scout')
   a.job=away?'Expedition':a.caste==='Scout'?'Survey':'Patrol'
   a.patch=away?'clover':null
   a.route=route(away?'pantry':'gate')
   a.trace=['Sense','Claim',a.job,'Return','Done']
   a.delivered=0
   if(away)escort-=strength(a)
   else defence+=strength(a)
  }
  if(trainee){
   trainee.caste=lesson.split(' ')[1]
   trainee.job='Drill';trainee.route=route(lessons[lesson]);trainee.patch=null
   trainee.trace=['Sense','Claim','Drill','Return','Done']
   log.push('Ant '+(trainee.id+1)+' qualified as '+trainee.caste+'.')
  }
  if(defence)defence+=(has('Barracks')?1:0)+(has('Watchtower')?1:0)
  if(ordered('Rally patrol'))defence*=2
  if(tech('Reinforced gates'))defence+=2
  if(trip){
   const [,f,m,w]=places[trip]
   visits.add(trip);food+=f;n.materials+=m;n.water=Math.min(12,n.water+w)
   log.push(trip+' returned '+f+' food, '+m+' materials, '+w+' water.')
  }
  n.visits=[...visits]
  const hazard=threat(s.day)
  const need={Wasps:3,Raiders:5,Spider:1,Beetle:3}[hazard]
  if(hazard==='Raiders'&&has('Acid sprayer'))defence+=2
  const safe=need&&(defence>=need||hazard==='Wasps'&&has('Decoy')||hazard==='Beetle'&&has('Acid sprayer')||
   has('Sap trap')&&(hazard==='Spider'||hazard==='Beetle'&&s.day<=7))
  if(safe){
   n.repulsed=(n.repulsed||0)+1
   log.push(hazard+' repelled. The General has awarded himself a medal.')
  }else if(hazard==='Wasps'){
   n.brood.pop();mood-=5;log.push('Wasps raided the nursery. Build a Decoy or muster three defence.')
  }else if(hazard==='Raiders'){
   n.materials=Math.max(0,n.materials-4);mood-=6;log.push('Raiders seized supplies. Five defence needed.')
  }else if(hazard==='Hosepipe'&&!has('Drain')){
   food-=4;log.push('A human watered the lawn. Four crumbs now qualify as soup.')
  }
  if(s.day>7)n.water=Math.max(0,n.water-(hazard==='Heatwave'?4:1))
  if(has('Aphid Ranch')&&n.water){n.water--;food+=2;mood++}
  const mites=!has('Midden')&&!tech('Quarantine')&&(trip==='Compost Heap'||s.day>7&&s.day%5===0)
  if(mites)n.sick=Math.min(5,(n.sick||0)+2)
  if(n.sick&&has('Grooming Spa')&&n.water){n.sick=0;n.water--}
  n.sick=Math.max(0,(n.sick||0)-(has('Infirmary')?1:0))
  if(n.sick){mood-=n.sick;food-=n.sick;log.push(n.sick+' cases of existential mites. Try an Infirmary.')}
  if(season(s)==='Summer'&&s.day%2===0)n.water=Math.max(0,n.water-1)
  if(!n.water){mood-=10;food-=3;log.push('Dry taps. Collect dew or visit the Vegetable Patch.')}
  if(has('Pheromone Club'))mood+=has('Dormitory')?1:4
  if(has('Grooming Spa')&&has('Dormitory'))mood+=2
  if(tech('Crop rotation')&&has('Fungus garden'))food+=2
  
  if(season(s)==='Autumn')food++
  if(season(s)==='Winter'&&!tech('Insulated stores'))food-=2
  n.dispatch=log
  n.defence=defence
  return {food,mood,safe,hazard,upkeep:troops.filter(a=>a.caste==='Major').length+(ordered('Rally patrol')?2:0)}
 }
 Object.assign(facilities,rooms,{'Dig west gallery':'Recover three materials and open five social and food sites.','Dig east gallery':'Recover three materials and open five research and defence sites.'})
 const structures=[...sites,...Object.keys(facilities)]
 const forecast=['','Rain. Build a granary to store more food.','Dry. Silk at the gate. A spider arrives tomorrow.',
  'Spider today. A sap trap keeps it out.','Dry. A beetle is heading for the pantry tomorrow.',
  'Beetle today. Protect the food with a sap trap.','Dry. Stock up for tomorrow’s storm.',
  'Storm today. Foragers stay inside. The lower tunnel may flood.']
 const jobs=['Balanced','Gather food','Tend brood']
 // Each chamber connects to its parent through one tunnel.
 const tunnels={'Fungus garden':'pantry','Dormitory':'nursery','Infirmary':'nursery','Sap trap':'gate',pantry:'gate',nursery:'pantry','upper bank':'pantry','lower tunnel':'gate'}
 for(const [w,items] of Object.entries(wings)){
  tunnels[w]='pantry'
  for(const k of items)tunnels[k]=w
 }
 Object.assign(tunnels,{Academy:'nursery',Barracks:'gate',Watchtower:'gate'})
 function route(room){
  const path=[room]
  while(tunnels[room])path.unshift(room=tunnels[room])
  return path
 }
 const fresh=(seed=17)=>({version:1,seed,materials:8,water:6,rating:0,visits:[],research:[],day:1,food:8,points:4,morale:70,
  brood:[0,0,0],ants:Array.from({length:12},(_,id)=>({id,job:'Rest'})),
  rooms:[],priority:jobs[0],orders:[],log:[],report:''})
 const rain=s=>s.day===1||s.day===7||(s.day>7&&s.seed%3===0)
 const capacity=s=>8+4*s.rooms.filter(x=>sites.includes(x)).length
 const cost=x=>sites.includes(x)?2:structures.includes(x)?3:x in moves?2:1
 const available=s=>s.points-s.orders.reduce((v,x)=>v+cost(x),0)
 const priority=s=>s.orders.find(x=>jobs.includes(x))||s.priority
 function choices(s){
  if(s.pending)return []
  return [...structures,...Object.keys(moves),
   ...jobs.filter(x=>x!==s.priority&&!s.orders.some(y=>jobs.includes(y)))]
   .filter(x=>!locked(s,x))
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
  Patrol:['Return'],Survey:['Return'],Expedition:['Return'],Drill:['Return'],
  Sense:['Claim'],Claim:['Patrol','Survey','Expedition','Drill','Excavate','Fetch meal','Seek bed','Respond','Cultivate','Explore','Follow trail','Take cover'],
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
  const has=x=>n.rooms.includes(x),ants=n.ants.filter(a=>!a.caste)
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
 const events={
  8:['The union has wings','Workers request a shorter shift. The minutes describe this as a long meeting.',[
   ['Grant leave',-2,0,6,'Two crumbs paid in holiday entitlement.'],['Keep working',0,3,-4,'Three materials gained. The union has ordered a larger table.']]],
  12:['The ladybird exchange','A ladybird offers water for building supplies.',[
   ['Decline',0,0,0,'The ladybird took her business elsewhere.'],['Trade 3 materials',0,-3,0,'Six water delivered.',6]]],
  16:['Antenna inspection','The nurses suspect existential mites. A deep clean will cost two water.',[
   ['Risk mites',0,0,-2,'Two ants now question the meaning of crumbs.',0,2],['Clean the nest',0,0,3,'The floor passed inspection.',-2,-5]]],
  21:['A royal banquet','The queen proposes a feast. The pantry has requested representation.',[
   ['Save supplies',0,0,0,'The queen ate the invitation.'],['Spend 4 crumbs',-4,0,10,'Morale rose by up to ten.']]],
  28:['Raiders at the border','The rival colony wants four materials. A strong patrol can turn them back.',[
   ['Refuse tribute',0,0,-8,'The border dispute cost eight morale.'],['Pay tribute',0,-4,0,'A receipt has been demanded.'],['Send patrol',0,0,5,'The patrol secured the border.',0,0,3]]],
  34:['Winter ration vote','The Quartermaster offers to stretch the soup.',[
   ['Normal rations',0,0,0,'Nobody asked what was in the soup.'],['Stretch rations',4,0,-5,'Up to four crumbs saved. The soup is now transparent.']]]
 }
 function responses(s){
  if(!s.pending)return []
  return events[s.pending][2].filter(([,f,m,, ,w=0,,power=0])=>s.food+f>=0&&s.materials+m>=0&&s.water+w>=0&&s.defence>=power)
 }
 function respond(s,label){
  const action=responses(s).find(x=>x[0]===label)
  if(!action)throw Error('Unavailable response')
  const [,food,mat,mood,line,water=0,sick=0]=action
  return {...s,food:Math.min(capacity(s),s.food+food),materials:s.materials+mat,water:Math.min(12,s.water+water),
   morale:Math.min(100,Math.max(0,s.morale+mood)),sick:Math.max(0,s.sick+sick),pending:null,
   log:[...s.log.slice(0,-1),{...s.log.at(-1),response:label}],dispatch:[line,...s.dispatch]}
 }
 function resolve(s){
  if(s.pending)throw Error('Choose a dusk response first')
  const n=JSON.parse(JSON.stringify(s))
  n.priority=priority(s)
  const builds=s.orders.filter(x=>structures.includes(x))
  n.rooms.push(...builds)
  const wet=rain(s), workers=n.ants.length
  const has=x=>n.rooms.includes(x)
  const lower=has(sites[1])
  const day=prepare(s,n)
  const spider=day.hazard==='Spider'&&!day.safe
  const beetle=day.hazard==='Beetle'&&!day.safe
  const storm=s.day===7
  const work=shift(n,builds,wet,spider,beetle,storm)
  const {rest,nurses}=work
  const collected=work.collected+(lower&&!wet?Math.min(2,n.ants.filter(a=>a.patch==='log'&&a.delivered).length):0)
  const stolen=beetle?Math.min(work.guarded?5:6,s.food):0
  const meals=day.upkeep+Math.ceil(workers/4)+Math.ceil(s.brood.length/3)
  const supply=Math.max(0,s.food-stolen+collected+day.food)
  const eaten=Math.min(meals,supply)
  const leak=wet&&lower&&!has('Drain')?Math.min(storm?4:2,supply-eaten):0
  const stored=supply-eaten-leak
  n.food=Math.min(capacity(n),stored)
  const fed=eaten===meals
  n.morale=Math.min(100,Math.max(0,s.morale+day.mood+(fed&&has('Mess Hall')?2:0)+(fed?rest:-8)-leak
   +(has('Dormitory')?3:0)-(spider&&!work.treated?18:0)))
  if(fed){
   for(let i=0;i<nurses;i++)n.brood[i]++
   while(n.brood[0]>=3&&n.ants.length<24){
    n.brood.shift()
    n.ants.push({id:n.ants.length,job:'Rest'})
   }
   if(n.brood.length<5&&n.ants.length<24)n.brood.push(0)
  }
  n.rating=Math.min(100,n.visits.length*6+n.research.length*4+n.rooms.length*2+(n.repulsed||0)*3+Math.floor(n.morale/10))
  if(s.day===40)n.campaign={won:n.rating>=60&&n.visits.length===5&&n.morale>=70&&n.food>=4&&n.water>=4,food:n.food,water:n.water,rating:n.rating,morale:n.morale,visits:n.visits.length}
  n.pending=events[s.day]?s.day:null
  n.dispatch.push('Materials '+(s.materials??8)+' → '+n.materials+'. Water '+(s.water??6)+' → '+n.water+'. Defence '+n.defence+'. Rating '+n.rating+'.')
  n.log.push({day:s.day,orders:s.orders.slice()})
  n.points=Math.min(8,available(s)+4)
  n.orders=[]
  n.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0
  n.day++
  if(storm)n.outcome={won:fed&&n.food>=4&&n.morale>=70,food:n.food,morale:n.morale,fed}
  const event=storm?'Storm. Foragers sheltered.':
   day.hazard==='Spider'?(!spider?(has('Sap trap')?'Spider trapped.':'Spider repelled.'):work.treated?'Spider bites treated. Foraging disrupted.':'Spider bites cost 18 morale and disrupted foraging.'):
   day.hazard==='Beetle'?(beetle?'Beetle stole '+stolen+'.':'Beetle repelled.'):wet?'Rain.':'Dry day.'
  n.report=[event,builds.length?'Built: '+builds.join(' and ')+'.':'',
   'Gathered '+collected+', ate '+eaten+' of '+meals+' needed.',
   leak?'Flood lost '+leak+'.':'',stored>n.food?'No space for '+(stored-n.food)+'.':'','Food '+s.food+' → '+n.food+'.',
   fed?'Nursed '+nurses+'. New workers '+(n.ants.length-workers)+'.':'Too little food. Brood growth paused.',
   'Morale '+s.morale+' → '+n.morale+'.'].filter(Boolean).join(' ')
  return n
 }
 // Forecast using the same build, escort, training and defence rules as resolution.
 function previewDefence(s){
  const copy=JSON.parse(JSON.stringify(s))
  copy.rooms.push(...s.orders.filter(k=>structures.includes(k)))
  const {safe}=prepare(s,copy)
  return {safe:!!safe,defence:copy.defence}
 }
 return {previewDefence,homeStrength,events,responses,respond,rooms,wings,moves,places,lessons,studies,season,threat,objective,locked,materials,enlisted,strength,graph,facilities,forecast,cost,fresh,rain,capacity,available,priority,choices,queue,undo,resolve,sites,jobs}
})()
if(typeof module!=='undefined')module.exports=Colony
