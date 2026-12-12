// Motion stays on a single clock, paused while reading a letter.
function snowScene(of, onFlip) {
  const stage=of('stage'), pine=of('pine'), sky=of('weather'), ctx=sky.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let compact=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=3;
  const R=Math.random, min=Math.min, max=Math.max, sin=Math.sin, cos=Math.cos;
  const clamp=n=>min(1,max(0,n));
  let w,h,side,draw,angle=.10,speed=0,drag,last=0,t=0,dirty=true,started=false;
  let build=1,flake=false,frost=0,storm=0,until=0,shootAt=4,sleighAt=5.8,slow=0;
  let dust=[],meteors=[],snow=[],wishAt=-100,hasWish=false,busy=false;
  function sprite(c0,c1,c2){
    const s=document.createElement('canvas');s.width=s.height=48;
    const c=s.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,c0);g.addColorStop(.25,c1);g.addColorStop(1,c2);
    c.fillStyle=g;c.fillRect(0,0,48,48);return s;
  }
  const white=sprite('white','#fffefaff','#ddefff00');
  const gold=sprite('#fffce8','#ffe787','#ff8c1700');
  function flare(x,y,d){
    ctx.drawImage(gold,x-d,y-d,d*2,d*2);
    ctx.fillStyle='#fff9d8';ctx.beginPath();
    for(let i=0;i<8;i++){
      const r=d*(i%2?.11:.92);
      ctx.lineTo(x+cos(i*Math.PI/4)*r,y+sin(i*Math.PI/4)*r);
    }
    ctx.closePath();ctx.fill();
  }
  function resize(){
    w=sky.clientWidth;h=sky.clientHeight;side=stage.clientWidth;
    const dpi=min(devicePixelRatio||1,compact?1.25:2);
    pine.width=pine.height=Math.round(min(compact?860:1320,side*max(dpi,compact?1:1.5)));
    sky.width=w*dpi;sky.height=h*dpi;ctx.setTransform(dpi,0,0,dpi,0,0);
    const count=Math.round(min(560,w*h/3200+58)*(compact?.62:1));
    snow=Array.from({length:count*3},()=>({
      x:R()*w,y:R()*h,depth:R()**2.5,phase:R()*7
    }));
    dirty=true;
  }
  function buildDone(){
    build=1;stage.classList.remove('build');stage.classList.add('lit');
  }
  function flat(){
    document.documentElement.classList.remove('opening');
    draw=null;build=1;stage.classList.remove('ready','build');
    onFlip(flake,false);dirty=true;
  }
  function start(){
    try{
      draw=makePine(pine,compact);
      if(!draw)return flat();
      if(!reduce.matches&&!started&&document.documentElement.classList.contains("opening")&&!flake&&!busy&&of('veil').hidden){
        build=0;stage.classList.add('build');
      }
      document.documentElement.classList.remove('opening');
      started=true;dirty=true;last=0;
      onFlip(flake,true);
    }catch{flat()}
  }
  pine.addEventListener('webglcontextlost',e=>{e.preventDefault();flat()});
  pine.addEventListener('webglcontextrestored',start);
  function trail(x,y,n,force=1){
    if(reduce.matches)return;
    for(let j=0;j<n;j++){
      const a=R()*Math.PI*2,v=(10+R()*57)*force;
      dust.push({x,y,vx:cos(a)*v,vy:sin(a)*v-16,r:1+R()*3,life:.42+.37*R()});
    }
    if(dust.length>168)dust.splice(0,dust.length-168);
    dirty=true;
  }
  function meteor(delay=0){
    meteors.push({x:w*(.29+R()*.86),y:h*(.01+R()*.25),r:3+4*R(),a:.4+R()*.29,start:t+delay});
  }
  function skyFrame(dt){
    ctx.clearRect(0,0,w,h);
    const count=snow.length/3;
    for(let i=0;i<count*(1+storm*2);i++){
      const f=snow[i],z=f.depth;
      f.y=(f.y+dt*(12+48*z+storm*(38+z*73)))%(h+22);
      f.x=(f.x+dt*(5+sin(f.phase+t*.93)*16+storm*24)+w+22)%(w+22);
      const r=(.96+4.05*z)*(1+.39*storm);
      ctx.globalAlpha=(.44+.37*sin(f.phase+t*.55)**2)*(z>.87?.68:1)*clamp(1+storm*2-i/count);
      ctx.drawImage(white,f.x-11-r,f.y-11-r,r*2,r*2);
    }
    ctx.globalAlpha=1;
    if(!reduce.matches){
      if(t>shootAt){meteor();shootAt=t+5+R()*9}
      if(t>sleighAt){
        sleigh.classList.add('fly');
        sleighAt=t+26+R()*8;
      }
      // A thin wake lingers at the runner as the sleigh moves out of frame.
      if(sleigh.classList.contains('fly')){
        const rect=sleigh.getBoundingClientRect();
        if(rect.left>0&&rect.left<w&&R()<.82)
          trail(rect.left,rect.top+rect.height*.9,1,.34);
      }
      for(const m of meteors){
        const life=(t-m.start)/1.37;
        if(life<0||life>1)continue;
        const vx=cos(m.a)*min(w*.68,h*.63),vy=sin(m.a)*min(w*.68,h*.63);
        const x=m.x-vx*life,y=m.y+vy*life,tx=x+vx*.43,ty=y-vy*.43;
        const tail=ctx.createLinearGradient(x,y,tx,ty);
        tail.addColorStop(0,'#fff8da');tail.addColorStop(1,'#ffe5ae00');
        ctx.globalAlpha=sin(life*Math.PI);ctx.strokeStyle=tail;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();flare(x,y,m.r);
      }
      meteors=meteors.filter(m=>t-m.start<1.4);
    }
    ctx.globalAlpha=1;
    if(hasWish){
      const age=reduce.matches?1:clamp((t-wishAt)/2.34);
      const q=1-(1-age)**2,x=w*(.5-.33*q)+sin(age*Math.PI*2)*w*.085,y=h*(.72-.39*q);
      if(age<1)trail(x,y,3);
      flare(x,y,9+2*sin(t*2.7)+sin(age*Math.PI)*10);
    }
    for(const p of dust){
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=46*dt;p.life-=dt;
      ctx.globalAlpha=clamp(p.life*2.2);
      flare(p.x,p.y,p.r*1.45);
    }
    dust=dust.filter(p=>p.life>0);
    ctx.globalAlpha=1;
  }
  function flip(value,blizzard=false){
    busy=true;
    if(build<1)buildDone();
    flake=value;dirty=true;
    of('winter').classList.toggle('crystal',value);
    stage.classList.toggle('flake',value);
    of('tree').setAttribute('aria-pressed',String(value));
    of('presents').toggleAttribute('inert',value);
    until=value&&!reduce.matches?t+(blizzard?7.8:5.6):0;
    if(!value&&reduce.matches)storm=0;
    if(value){
      storm=blizzard?1:.36;
      if(blizzard&&!reduce.matches){
        for(let k=0;k<8;k++)meteor(.2+k*.48);
        trail(w/2,h*.51,110,4.2);
        sleighAt=t+1.05;
      }
    }
    onFlip(value,!!draw);
  }
  function tick(ms){
    requestAnimationFrame(tick);
    if(document.hidden||!of('veil').hidden||(!dirty&&reduce.matches))return;
    const elapsed=ms-last;
    if(!dirty&&elapsed<1000/(drag?60:compact?26:35))return;
    if(last&&elapsed>67&&!compact&&build===1){
      if(++slow>=13){compact=true;resize()}
    }else slow=max(0,slow-1);
    const dt=last?min(.1,elapsed*.001):0;
    last=ms;
    if(reduce.matches){
      frost=flake?1:0;
      if(build<1)buildDone();
    }else{
      t+=dt;
      if(build<1){build+=dt/1.95;if(build>=1)buildDone()}
      if(!drag){angle+=(speed+.079)*dt;speed*=Math.exp(-dt*3.67)}
      frost=clamp(frost+dt*(flake?.76:-.86));
      storm=max(0,storm-dt*(flake?.064:.29));
      if(until&&t>until)flip(false);
    }
    if(draw){
      draw(angle,t,frost,build,window.winterMusic?.pulse()||0);
      stage.classList.add('ready');
    }
    skyFrame(reduce.matches?0:dt);
    dirty=false;
  }
  const tree=of('tree');
  tree.addEventListener('pointerdown',e=>{
    if(drag||e.button!==0)return;
    busy=true;
    if(build<1)buildDone();
    tree.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,prev:e.clientX,at:e.timeStamp,moved:false};
    speed=0;
  });
  tree.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;
    if(!drag.moved)return;
    const offset=(e.clientX-drag.prev)/side*5.4;
    speed=max(-6,min(6,1000*offset/max(12,e.timeStamp-drag.at)));
    angle+=offset;drag.prev=e.clientX;drag.at=e.timeStamp;dirty=true;
  });
  function toggle(){flip(!flake);window.winterMusic?.chime()}
  tree.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    if(e.timeStamp-drag.at>100)speed=0;
    if(!drag.moved)toggle();
    drag=null;
  });
  tree.addEventListener('lostpointercapture',()=>{drag=null});
  tree.addEventListener('click',e=>{if(e.detail===0)toggle()});
  tree.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-.31:.31;dirty=true}
  });
  of('winter').addEventListener('pointermove',e=>trail(e.clientX,e.clientY,compact?1:3),{passive:true});
  of('winter').addEventListener('pointerdown',e=>trail(e.clientX,e.clientY,14,1.6),{passive:true});
  const sleigh=of('sleigh');
  function land(e){
    if(e.animationName==='fly')sleigh.classList.remove('fly');
  }
  sleigh.addEventListener('animationend',land);
  sleigh.addEventListener('animationcancel',land);
  function resume(){last=0;dirty=true}
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',resume);
  reduce.addEventListener?.('change',()=>{if(reduce.matches)storm=0;resume()});
  resize();requestAnimationFrame(tick);
  requestAnimationFrame(()=>requestAnimationFrame(start));
  return {
    flip,resume,
    wish(exists,animate=false){hasWish=exists;wishAt=animate?t:-100;dirty=true},
    get flake(){return flake}
  };
}
