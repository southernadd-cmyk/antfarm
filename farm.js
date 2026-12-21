// Camera faces the glass. Coordinates are in glass-panel units, with y down.
const Farm=(()=>{
 const nodes={
  Academy:[296,389,'nursery'],Barracks:[440,15,'gate'],Watchtower:[126,-36,'gate'],
  'Dig west gallery':[-33,204,'pantry'],'Dig east gallery':[660,203,'pantry'],
  'Aphid Ranch':[-37,63,'Dig west gallery'],'Mess Hall':[-161,102,'Dig west gallery'],
  'Pheromone Club':[-161,249,'Dig west gallery'],'Grooming Spa':[54,387,'Dig west gallery'],
  Midden:[-111,394,'Dig west gallery'],Gym:[663,355,'Dig east gallery'],
  'Scent Lab':[777,320,'Dig east gallery'],'Acid sprayer':[782,160,'Dig east gallery'],
  Drain:[665,62,'Dig east gallery'],Decoy:[772,5,'Dig east gallery'],
  gate:[310,63],meadow:[217,-20,'gate'],clover:[318,-50,'gate'],log:[421,-20,'gate'],pantry:[282,162,'gate'],nursery:[293,280,'pantry'],
  'upper bank':[99,126,'pantry'],'lower tunnel':[524,183,'gate'],
  'Fungus garden':[441,119,'pantry'],Dormitory:[95,256,'nursery'],
  Infirmary:[514,293,'nursery'],'Sap trap':[189,58,'gate']
 }
 function pathTo(room){
  const [x,y,parent]=nodes[room]
  if(!parent)return [[x,y]]
  const [a,b]=nodes[parent]
  const points=pathTo(parent)
  for(let i=1;i<=20;i++){
   const u=i/20
   points.push([a+(x-a)*u+Math.sin(u*Math.PI)*9,b+(y-b)*u+Math.sin(u*Math.PI*2)*6])
  }
  return points
 }
 const paths=Object.fromEntries(Object.keys(nodes).map(k=>[k,pathTo(k)]))
 const journeys=new Map()
 function journey(patch,room){
  if(!patch)return paths[room]
  const key=patch+':'+room
  if(!journeys.has(key))journeys.set(key,paths[patch].slice(1).reverse().concat(paths[room]))
  return journeys.get(key)
 }
 function position(ant,t){
  const id=ant.id,room=ant.route?.at(-1)||'nursery'
  const [x,y]=nodes[room]
  if(room==='gate')return [x+24*Math.sin(t+id*2.4),y+15*Math.cos(t+id*2.4),t+id*2.4,false]
  if(ant.job==='Rest'||ant.job==='Shelter'){
   const a=id*2.4+.14*Math.sin(t*.55+id),r=42+id%3*3
   return [x+r*Math.cos(a),y+.65*r*Math.sin(a),a,false]
  }
  const path=journey(ant.patch,room),end=path.length-1
  const phase=(t*(3.8+id%5*.32)+id*.618*2*end)%(2*end)
  const back=phase>=end,u=back?2*end-phase:phase
  const i=Math.min(end-1,Math.floor(u)),[a,b]=path[i],[c,d]=path[i+1]
  const angle=Math.atan2(d-b,c-a)+(back?Math.PI:0)
  return [a+(c-a)*(u-i)-5*Math.sin(angle),b+(d-b)*(u-i)+5*Math.cos(angle),angle,!back&&ant.job==='Forage'&&ant.delivered!==0]
 }
 function paint(ctx,s){
  ctx.setTransform(2,0,0,2,0,0)
  function oval(x,y,w,h,color,rotation=0){
   ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,rotation,0,Math.PI*2);ctx.fill()
  }
  let seed=171
  function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
  const soil=ctx.createLinearGradient(0,0,0,360)
  ;['#c1e4da','#8fc699','#995734','#603223','#351f20'].forEach((c,i)=>soil.addColorStop([0,.15,.16,.6,1][i],c))
  ctx.fillStyle=soil;ctx.fillRect(0,0,620,360)
  for(let i=0;i<2600;i++)oval(rnd()*620,60+rnd()*300,1+rnd()*4,1+rnd()*2,i%2?'#ffcb831c':'#230b1440',rnd())
  for(let i=0;i<240;i++)oval(rnd()*620,52,3,5+rnd()*18,['#375837','#547939','#90ac42'][i%3],rnd()-.5)
  for(const x of [65,579]){
   for(let i=0;i<6;i++)oval(x+8*Math.cos(i*Math.PI/3),22+8*Math.sin(i*Math.PI/3),8,4,'#fff4cd',i*Math.PI/3)
   oval(x,22,6,6,'#e89517')
  }
  const rooms=['gate','pantry','nursery',...s.rooms]
  if(s.rooms.some(k=>nodes[k][0]<50||nodes[k][0]>570||nodes[k][1]>320||nodes[k][1]<25)){
   ctx.fillStyle='#603223';ctx.fillRect(0,0,620,360)
   ctx.setTransform(1.13,0,0,1.13,270,130)
  }
  ctx.lineJoin=ctx.lineCap='round'
  for(const [w,color] of [[36,'#452018'],[30,'#bf7541'],[24,'#f2bb75']]){
   for(const name of rooms){
    const [x,y]=nodes[name]
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.beginPath()
    for(const [a,b] of paths[name])ctx.lineTo(a,b)
    ctx.stroke()
    oval(x,y,(name==='gate'?17:42)+w/2,14+w/2,color)
   }
  }
  function label(x,y,text){
   ctx.font='bold 17px system-ui';ctx.textAlign='center'
   const w=ctx.measureText(text).width+16
   ctx.fillStyle='#301f1a';ctx.fillRect(x-w/2,y-16,w,22)
   ctx.fillStyle='#fff1cc';ctx.fillText(text,x,y)
  }
  for(const name of rooms){
   const [x,y]=nodes[name]
   if(name!=='gate')label(x,y+48,({nursery:'Nursery',pantry:'Pantry','upper bank':'Upper store','lower tunnel':'Lower store'})[name]||name)
   if(name==='Fungus garden')for(let i=-1;i<=1;i++){
    oval(x+i*20,y,4,10,'#fff4c8');oval(x+i*20,y-8,10,6,'#ca4825')
   }
   if(name==='Sap trap')oval(x,y,18,13,'#db7611')
   if(name==='Infirmary'){ctx.fillStyle='#ad3725';ctx.fillRect(x-12,y-4,24,8);ctx.fillRect(x-4,y-12,8,24)}
  }
  for(let i=0;i<s.brood.length;i++)oval(264+i*13,294,5,8,'#fff9dc',.4)
  const stores=['pantry',...s.rooms.filter(x=>x==='upper bank'||x==='lower tunnel')]
  for(let i=0;i<s.food;i++){
   const [x,y]=nodes[stores[i<8?0:1+Math.floor((i-8)/4)]]
   oval(x-22+i%4*14,y+10-Math.floor(i%8/4)*12,6,4,'#be5918',.4)
  }
  if(s.day===3||s.day===5)label(180,22,s.day===3?'Spider':'Beetle')
  if(s.day===7)label(310,23,'Storm')
 }
 function habitat(T,scene){
  let key='',land
  return state=>{
   const signature=[state.rooms.join('/'),state.food,state.brood.length].join(':')
   if(signature===key)return
   key=signature
   if(land){
    scene.remove(land)
    land.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
   }
   land=new T.Group()
   scene.add(land)
   let seed=401
   const R=()=>((seed=seed*16807%2147483647)/2147483647)
   const {sin,cos,PI}=Math
   const groups={}
   function prop(type,tint,x,y,z,a,b,c,rx=0,ry=0,rz=0){
    ;(groups[type]??=[]).push([tint,x,360-y,z,a,b,c,rx,ry,rz])
   }
   const rooms=['gate','pantry','nursery',...state.rooms,...Object.keys(state.trails||{})]
   const holes=[]
   for(const name of rooms){
    const [x,y]=nodes[name]
    holes.push([x,y,name==='gate'?39:62,name==='gate'?32:42])
    for(const [a,b] of paths[name].slice(-20))holes.push([a,b,19,19])
   }
   // Bin the tunnel footprints so distant soil never scans the full graph.
   const bins=new Map()
   for(const hole of holes){
    const [x,y,w,h]=hole
    for(let a=Math.floor((x-w-60)/48);a<=Math.floor((x+w+60)/48);a++)
     for(let b=Math.floor((y-h-60)/48);b<=Math.floor((y+h+60)/48);b++){
      const k=a*100+b
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(hole)
     }
   }
   function distance(x,y){
    let d=100
    for(const [a,b,w,h] of bins.get(Math.floor(x/48)*100+Math.floor(y/48))||[]){
     if(Math.abs(x-a)>w+60||Math.abs(y-b)>h+60)continue
     d=Math.min(d,(Math.hypot((x-a)/w,(y-b)/h)-1)*h)
    }
    return d+2*sin(.17*x+.09*y)+1.3*cos(.23*y-.1*x)
   }
   function height(d,x,y){
    const f=Math.min(1,Math.max(0,d/16))
    return f*f*(3-2*f)*(22+4*sin(x*.078)+3*cos(y*.095)+2*cos((x+y)*.33))
   }
   const ground=new T.PlaneGeometry(1160,890,320,255)
   const pos=ground.attributes.position,colors=[]
   for(let i=0;i<pos.count;i++){
    const x=pos.getX(i)+310,y=180-pos.getY(i),d=distance(x,y)
    const z=height(d,x,y)
    pos.setXYZ(i,x,360-y,z+(d<0?.45:2)*R()-1)
    const color=new T.Color(d<-5?0xe1a364:d<1?0x9e5a35:d<9?0x6b3726:d<18?0x894626:0x593123)
    color.multiplyScalar((.69+R()*.47)*(.9+.1*sin(x*.3+sin(y*.2))))
    colors.push(color.r,color.g,color.b)
   }
   ground.setAttribute('color',new T.Float32BufferAttribute(colors,3))
   ground.computeVertexNormals()
   const dirt=new T.Mesh(ground,new T.MeshStandardMaterial({vertexColors:true,roughness:1}))
   dirt.receiveShadow=dirt.castShadow=true
   land.add(dirt)
   for(let i=0;i<4900;i++){
    const x=R()*870-130,y=R()*590-120,d=distance(x,y),z=height(d,x,y)
    const size=d<0?.18+R()*.56:1+R()**3*6
    prop('stone',[0x42271f,0x8e5134,0x9f6743,0x5e392c,0xd09259][i%5],x,y,z-.55,size*1.3,size,size*.86,R(),R(),R()*6)
    if(d<21||i%3)continue
    const moss=sin(x*.046)+cos(y*.052)+sin(x*.019+y*.04)
    if(moss<.4&&y>70)continue
    prop('stone',i%2?0x4e7023:0x67862d,x,y,z,9,7,4)
    for(let j=0;j<8;j++){
     const a=R()*6.28,k=R()*7,h=3+R()*(y<90?17:7)
     prop('leaf',[0x719c26,0xa6bf36,0x3c721c,0x628927][j%4],x+k*cos(a),y+k*sin(a),z+h*.58,1.4,.5,h,.8*R(),.8*R(),a)
    }
   }
   for(const [x,y] of [[208,255],[368,316],[390,217],[184,113],[410,49],[247,51],[100,204],[530,100],[68,316],[466,248]]){
    const d=distance(x,y)
    if(d<18)continue
    const z=height(d,x,y)
    for(let i=0;i<7;i++){
     const a=i*.897
     prop('leaf',i%2?0x509633:0x2f741e,x+9*cos(a),y-9*sin(a),z+5,13,5,1.3,0,-.4,a)
    }
    for(let j=0;j<3;j++){
     const a=x+j*2,h=15+R()*19,u=x+cos(a)*10,v=y+sin(a)*10
     prop('leaf',0x5f8722,u,v,z+h/2,.85,.85,h/2)
     for(let i=0;i<9;i++){
      const f=i*PI*2/9
      prop('leaf',j===1?0xffb112:0xfff3cd,u+5*cos(f),v-5*sin(f),z+h,5,2,.9,0,-.3,f)
     }
     prop('round',0xec8610,u,v,z+h,3.6,3.6,2.4)
    }
   }
   for(const name of rooms){
    const [x,y]=nodes[name]
    if(['Academy','Gym','Barracks','Watchtower','Acid sprayer','Decoy'].includes(name)){
     for(let i=-2;i<=2;i++){
      const h=name==='Watchtower'?44:15+5*(i%2)
      prop('round',0x803d1b,x+i*15,y-15,h/2,6,6,h)
      prop('stone',0xebb05e,x+i*15,y-15,h,6,6,5)
     }
     prop('round',0x553111,x,y,19,1,1,22)
     prop('leaf',name==='Barracks'?0xe74119:0xfaba19,x+11,y,34,14,1,7)
    }
    if(['Aphid Ranch','Mess Hall','Pheromone Club','Grooming Spa','Midden','Scent Lab','Drain'].includes(name)){
     const tint={'Aphid Ranch':0x91d432,'Mess Hall':0xda8e25,'Pheromone Club':0xeb4dc2,'Grooming Spa':0x62d6d4,Midden:0x5b3929,'Scent Lab':0x9883ed,Drain:0x4283cb}[name]
     for(let i=0;i<8;i++){
      const a=i*Math.PI/4
      prop('round',tint,x+27*cos(a),y+16*sin(a),5,7,6,5+i%3*4)
     }
    }
    if(name==='Fungus garden'||name==='Infirmary'){
     for(let i=0;i<12;i++){
      const u=x+R()*65-32,v=y+R()*30-15,h=5+R()*10
      prop('round',0xffe3b5,u,v,h/2,2,2,h/2)
      prop('round',name==='Infirmary'?0x7ccdc3:0xd64719,u,v,h,6,6,3)
      for(let j=0;j<4;j++)prop('round',0xffeaca,u+cos(j*1.6)*3,v+sin(j*1.6)*3,h+2.5,.8,.8,.6)
     }
    }
    if(name==='Dormitory')for(let i=0;i<16;i++)prop('leaf',0x87ac35,x+R()*68-34,y+R()*35-17,1,11,4,1,0,0,R()*6)
    if(name==='Sap trap')for(let i=0;i<14;i++)prop('round',0xf4840a,x+R()*48-24,y+R()*25-12,1,7,5,4)
   }
   for(let i=0;i<state.brood.length;i++)prop('round',0xffebc6,269+i*11,301,3.2,4,7,3.6,0,0,.6*sin(i))
   const stores=['pantry',...state.rooms.filter(n=>n==='upper bank'||n==='lower tunnel')]
   for(let i=0;i<state.food;i++){
    const [x,y]=nodes[stores[i<8?0:1+Math.floor((i-8)/4)]]
    prop('stone',i%2?0xffba25:0xe4780c,x-21+i%4*13,y+9-Math.floor(i%8/4)*15,4,7,5,5,R(),R(),R()*6)
   }
   const dummy=new T.Object3D()
   for(const [type,items] of Object.entries(groups)){
    const geometry=type==='stone'?new T.IcosahedronGeometry(1,0):new T.SphereGeometry(1,type==='leaf'?6:12,type==='leaf'?4:8)
    const mesh=new T.InstancedMesh(geometry,new T.MeshStandardMaterial({roughness:.75}),items.length)
    items.forEach(([t,x,y,z,a,b,c,rx,ry,rz],i)=>{
     dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz,'ZYX');dummy.scale.set(a,b,c)
     dummy.updateMatrix()
     mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(t))
    })
    mesh.castShadow=mesh.receiveShadow=true
    land.add(mesh)
   }
  }
 }
 function create(T,canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,2,1600)
  scene.background=new T.Color(0xadc999)
  scene.fog=new T.FogExp2(0xf3d198,.00058)
  const sun=new T.DirectionalLight(0xffe7b6,2.55)
  sun.position.set(100,420,440)
  sun.target.position.set(310,180,0)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-390,right:390,top:370,bottom:-370,near:5,far:1100})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.55
  const rim=new T.DirectionalLight(0xaedcff,1.3)
  rim.position.set(1,-.4,.4)
  scene.add(sun,sun.target,rim,new T.HemisphereLight(0xffecd4,0x946664,1.55))
  const build=habitat(T,scene)
  const parts=new T.InstancedMesh(new T.SphereGeometry(1,12,8),new T.MeshStandardMaterial({roughness:.34}),1000)
  parts.frustumCulled=false
  parts.castShadow=parts.receiveShadow=true
  scene.add(parts)
  let view='Queen',last=-1,focus=null
  const views={Queen:[293,277,163],Entrance:[310,60,167],Trails:[310,20,358],Pantry:[282,162,168],Nest:[310,177,660]}
  // A survey ring previews the selected chamber without changing the save.
  const marker=new T.Mesh(new T.TorusGeometry(1,.018,6,72),new T.MeshBasicMaterial({color:0xffdc6d}))
  marker.scale.set(57,39,1)
  marker.visible=false
  scene.add(marker)
  const rain=new T.InstancedMesh(new T.CylinderGeometry(.24,.24,10,4),new T.MeshBasicMaterial({color:0xc9ebff,transparent:true,opacity:.42}),550)
  rain.frustumCulled=false
  scene.add(rain)
  const drop=new T.Object3D()
  drop.rotation.x=1.45
  drop.rotation.z=.14
  function weather(state,t){
   rain.visible=state.day===7||state.day===1||(state.day>7&&state.seed%3===0)
   if(!rain.visible)return
   rain.count=state.day===7?550:170
   for(let i=0;i<rain.count;i++){
    const z=165-(i*93.61+t*205)%165
    drop.position.set((i*263.54)%680-30+z*.14,(i*73.7)%400-30,z)
    const fade=Math.min(1,Math.max(.0001,(drop.position.distanceTo(camera.position)-65)/55))
    drop.scale.setScalar(fade)
    drop.updateMatrix()
    rain.setMatrixAt(i,drop.matrix)
   }
   rain.instanceMatrix.needsUpdate=true
  }
  function frame(t,state){
   views.Nest=state.rooms.some(x=>x.startsWith("Dig "))?[310,170,1070]:[310,180,state.rooms.includes("Academy")?810:660]
   const width=canvas.clientWidth||1280,height=canvas.clientHeight||720
   const ratio=Math.min(1.5,globalThis.devicePixelRatio||1,1800/width)
   if(canvas.width!==Math.floor(width*ratio)||canvas.height!==Math.floor(height*ratio))renderer.setSize(Math.floor(width*ratio),Math.floor(height*ratio),false)
   const site=nodes[view]
   marker.visible=!!site
   if(site)marker.position.set(site[0],360-site[1],32)
   const target=site?[site[0],site[1]+18,225]:views[view]||views.Nest
   const blend=last<0||t<=last?1:1-Math.exp(-6*(t-last))
   last=t
   focus=focus?focus.map((x,i)=>x+(target[i]-x)*blend):target
   const [x,y,size]=focus
   camera.aspect=width/height
   const portrait=width<=760&&height>width
   const dist=size*Math.max(1,1.43/camera.aspect)*(portrait?1.32:1)
   const tilt=.91-.00042*size
   camera.position.set(x,360-y-dist*Math.sin(tilt),dist*Math.cos(tilt))
   camera.up.set(0,0,1)
   camera.lookAt(x,360-y,0)
   camera.setViewOffset(width,height,portrait?0:width*.15,portrait?height*.23:0,width,height)
   camera.updateProjectionMatrix()
  }
  const obj=new T.Object3D(),color=new T.Color()
  function insect(x,y,angle,scale,gait,cargo,kind){
   const spider=kind==='spider',beetle=kind==='beetle',queen=kind==='queen'
   const dark=spider?0x251635:beetle?0x094939:queen?0x40150d:0x321710
   const c=Math.cos(angle),s=Math.sin(angle)
   function part(a,b,z,w,h,d,rot,tint,pitch=0){
    obj.position.set(x+scale*(c*a-s*b),360-y-scale*(s*a+c*b),scale*z)
    obj.rotation.set(0,pitch,-angle-rot,'ZYX')
    obj.scale.set(w*scale,h*scale,d*scale)
    obj.updateMatrix()
    parts.setMatrixAt(parts.count,obj.matrix)
    parts.setColorAt(parts.count++,color.set(tint))
   }
   function limb(a,b,z,u,v,h,width){
    const len=Math.hypot(u-a,v-b)
    part((a+u)/2,(b+v)/2,(z+h)/2,Math.hypot(len,h-z)/2+.25,width,width,Math.atan2(v-b,u-a),dark,-Math.atan2(h-z,len))
   }
   for(const side of [-1,1]){
    for(let i=0;i<(spider?4:3);i++){
     const a=i-(spider?1.5:1),phase=gait+i*Math.PI+(side<0?Math.PI:0)
     const swing=Math.sin(phase),lift=Math.max(0,Math.cos(phase))
     const knee=a*3+swing,foot=a*5+2*swing
     limb(a,0,2.6,knee,side*4,4+lift,.55)
     limb(knee,side*4,4+lift,foot,side*(spider?10:7),.2+lift,.38)
     limb(foot,side*(spider?10:7),.2+lift,foot+1,side*(spider?11:8),.16+lift,.21)
    }
    if(!spider){
     limb(6,side,4,8,side*3,5,.24)
     limb(8,side*3,5,11,side*(5+Math.cos(gait*.33)),3,.19)
     part(5,side*2.1,4.15,.95,.74,.8,0,0x100d0a)
     part(7.4,side*.92,2.7,1.4,.42,.48,-side*.42,0x22110b)
    }
   }
   part(-6,0,3.6,queen?5.8:4,spider?5:queen?3.8:2.8,queen?3.5:2.7,0,dark)
   part(-2.2,0,3,1.3,1.2,1.25,0,0x64270f)
   part(.4,0,3,beetle?7:2.8,beetle?5:2,beetle?5:2,0,beetle?0x117768:0x893013)
   part(5,0,3.4,2.7,2.55,2.35,0,spider?dark:0x60200c)
   if(kind==='Soldier'||kind==='Major'){
    part(5,0,4,3.8,3.5,3,0,0x962508)
    for(const side of [-1,1])part(9,side*2,3,3,1,.85,-side*.3,0xffdb8d)
    if(kind==='Major')part(4,0,7,4,1.4,2,0,0xffad25)
   }
   if(kind==='Scout')part(6,0,5,1,3.5,1,0,0x8deeff)
   if(cargo)part(9,0,4,2.6,2,2,0,0xffc52c)
  }
  const scent=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial({transparent:true,opacity:.8}),72)
  scent.frustumCulled=false
  scene.add(scent)
  function signals(state,t){
   scent.count=0
   if(view!=='Trails')return
   for(const [patch,tr] of Object.entries(state.trails||{})){
    const danger=tr.alarm>tr.food
    const strength=Math.max(tr.food,tr.alarm)
    for(let i=0;i<20;i++){
     const [x,y]=paths[patch][i]
     obj.position.set(x+6,360-y,2)
     obj.scale.setScalar(.25+strength*(1.3+.4*Math.sin(t*3+i)))
     obj.updateMatrix()
     scent.setMatrixAt(scent.count,obj.matrix)
     scent.setColorAt(scent.count++,color.set(danger?0xff3730:0x7efee0))
    }
   }
   scent.instanceMatrix.needsUpdate=true
   if(scent.instanceColor)scent.instanceColor.needsUpdate=true
  }
  function render(state,t){
   build(state);frame(t,state);weather(state,t);signals(state,t)
   parts.count=0
   insect(293,273,-.24,2.35,.2*Math.sin(t),false,'queen')
   for(const ant of state.ants){
    const [x,y,a,food]=position(ant,t)
    if(state.day===1&&ant.id<9){
     const [u,v,angle]=position({id:ant.id,job:'Patrol',route:['gate','pantry']},t)
     insect(u,v,angle,1,t*9+ant.id,false,'worker')
     continue
    }
    insect(x,y,a,ant.caste==='Major'?1.65:ant.caste==='Soldier'?1.3:1,ant.job==='Rest'||ant.job==='Shelter'?Math.sin(t+ant.id):t*9+ant.id,food,ant.caste||'worker')
   }
   const threat=state.day<=7?(state.day===3?'spider':state.day===5?'beetle':''):({6:'beetle',9:'spider'})[(state.day-8)%10]
   if(threat)insect(310+20*Math.sin(t),55,Math.PI/2,2,t*6,false,threat)
   parts.instanceMatrix.needsUpdate=true
   parts.instanceColor.needsUpdate=true
   renderer.render(scene,camera)
  }
  render.camera=(name,snap)=>{view=name;if(snap)last=-1}
  return render
 }
 function mount(){
  const base=document.querySelector('#earth'),canvas=document.querySelector('#insects')
  const ctx=base.getContext('2d')
  let render,state,frame,last=0,time=0,still=matchMedia('(prefers-reduced-motion: reduce)').matches
  function fallback(){
   render=null
   cancelAnimationFrame(frame)
   canvas.hidden=true
   if(!state)return
   paint(ctx,state)
   for(const ant of [...state.ants,{id:-1}]){
    const [x,y,a]=ant.id===-1?[293,273,0]:position(ant,0)
    ctx.save();ctx.translate(x,y);ctx.rotate(a)
    if(ant.id===-1)ctx.scale(2,2)
    ctx.fillStyle='#331716'
    for(const i of [-5,0,5]){ctx.beginPath();ctx.arc(i,0,i===-5?3.7:2.5,0,7);ctx.fill();ctx.fillRect(i*.6,-6,1,12)}
    ctx.restore()
   }
  }
  function tick(now){
   if(!render||document.hidden)return
   if(now-last>=40||still||!last){
    time+=Math.min(80,now-last)/1000;last=now
    try{render(state,time)}catch{fallback();return}
   }
   if(!still)frame=requestAnimationFrame(tick)
  }
  function update(s){
   state=s;cancelAnimationFrame(frame)
   if(!render)return fallback()
   last=0;tick(performance.now())
  }
  try{render=create(window.THREE,canvas)}catch{render=null}
  globalThis.addEventListener?.('resize',()=>{if(state)update(state)})
  canvas.addEventListener('webglcontextlost',fallback)
  document.addEventListener('visibilitychange',()=>{if(state)update(state)})
  function camera(name){
   if(!render)return
   render.camera(name,still)
   if(still)update(state)
  }
  return {update,camera,option:()=>render?[[still?'Motion · off':'Motion · on',()=>{still=!still;update(state)}]]:[]}
 }
 return {mount,position,create,paint}
})()
if(typeof module!=='undefined')module.exports=Farm
