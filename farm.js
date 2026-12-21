// Camera faces the glass. Coordinates are in glass-panel units, with y down.
const Farm=(()=>{
 const nodes={
  gate:[310,63],pantry:[282,162,'gate'],nursery:[293,280,'pantry'],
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
 function position(ant,t){
  const id=ant.id,room=ant.route?.at(-1)||'nursery'
  const [x,y]=nodes[room]
  if(ant.job==='Rest'||ant.job==='Shelter'){
   const a=id*2.4+.18*Math.sin(t*.55+id),r=20+id%4*7
   return [x+r*Math.cos(a),y+.53*r*Math.sin(a),a,false]
  }
  const path=paths[room],end=path.length-1
  const phase=(t*(3.8+id%5*.32)+id*.618*2*end)%(2*end)
  const back=phase>=end,u=back?2*end-phase:phase
  const i=Math.min(end-1,Math.floor(u)),[a,b]=path[i],[c,d]=path[i+1]
  const angle=Math.atan2(d-b,c-a)+(back?Math.PI:0)
  return [a+(c-a)*(u-i)-5*Math.sin(angle),b+(d-b)*(u-i)+5*Math.cos(angle),angle,!back&&ant.job==='Forage']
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
 function create(T,canvas){
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setSize(1240,720,false)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,620,360,0,1,300)
  camera.position.z=180
  const sun=new T.DirectionalLight(0xffefd3,2.7)
  sun.position.set(-3,6,5)
  scene.add(sun,new T.HemisphereLight(0xfff7eb,0x855143,1.8))
  const parts=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({roughness:.42}),800)
  parts.frustumCulled=false
  scene.add(parts)
  const obj=new T.Object3D(),color=new T.Color()
  function insect(x,y,angle,scale,gait,cargo,kind){
   const spider=kind==='spider',beetle=kind==='beetle',queen=kind==='queen'
   const dark=spider?0x251635:beetle?0x094939:queen?0x8c2b11:0x331716
   const c=Math.cos(angle),s=Math.sin(angle)
   function part(a,b,z,w,h,d,rot,tint){
    obj.position.set(x+scale*(c*a-s*b),360-y-scale*(s*a+c*b),scale*z)
    obj.rotation.z=-angle-rot
    obj.scale.set(w*scale,h*scale,d*scale)
    obj.updateMatrix()
    parts.setMatrixAt(parts.count,obj.matrix)
    parts.setColorAt(parts.count++,color.set(tint))
   }
   function limb(a,b,u,v,width){
    part((a+u)/2,(b+v)/2,1,Math.hypot(u-a,v-b)/2+.35,width,width,Math.atan2(v-b,u-a),dark)
   }
   for(const side of [-1,1]){
    for(let i=0;i<(spider?4:3);i++){
     const a=i-(spider?1.5:1),swing=Math.sin(gait+i*Math.PI)*side
     const knee=a*3+swing,foot=a*5+2*swing
     limb(a,0,knee,side*4,.58)
     limb(knee,side*4,foot,side*(spider?10:7),.5)
    }
    if(!spider)limb(5,side,10,side*(4+Math.cos(gait*.33)),.48)
   }
   part(-5,0,3,queen?6:4,spider?5:3,3,0,dark)
   part(0,0,3,beetle?7:2.7,beetle?5:2,beetle?5:2,0,beetle?0x117768:dark)
   part(5,0,3,2.6,2.5,2.4,0,dark)
   if(cargo)part(9,0,4,2.6,2,2,0,0xffc52c)
  }
  return (state,t)=>{
   parts.count=0
   insect(293,273,0,2.15,.2*Math.sin(t),false,'queen')
   for(const ant of state.ants){
    const [x,y,a,food]=position(ant,t)
    insect(x,y,a,1,ant.job==='Rest'||ant.job==='Shelter'?Math.sin(t+ant.id):t*9+ant.id,food,'worker')
   }
   if(state.day===3||state.day===5)insect(310+20*Math.sin(t),24,Math.PI/2,2,t*6,false,state.day===3?'spider':'beetle')
   parts.instanceMatrix.needsUpdate=true
   parts.instanceColor.needsUpdate=true
   renderer.render(scene,camera)
  }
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
   paint(ctx,state);last=0;tick(performance.now())
  }
  try{render=create(window.THREE,canvas)}catch{render=null}
  canvas.addEventListener('webglcontextlost',fallback)
  document.addEventListener('visibilitychange',()=>{if(state)update(state)})
  return {update,option:()=>render?[[still?'Motion · off':'Motion · on',()=>{still=!still;update(state)}]]:[]}
 }
 return {mount,position,create,paint}
})()
if(typeof module!=='undefined')module.exports=Farm
