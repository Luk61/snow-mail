// Motion stays on a single clock, paused while reading a letter.
function snowScene(of, onFlip) {
  const stage=of('stage'), pine=of('pine'), sky=of('weather'), ctx=sky.getContext('2d');
  const veil=of('veil'), sleigh=of('sleigh');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let compact=navigator.hardwareConcurrency<=4||navigator.deviceMemory<=3;
  const R=Math.random, min=Math.min, max=Math.max, sin=Math.sin, cos=Math.cos;
  const clamp=n=>min(1,max(0,n));
  let w=0,h=0,side,draw,angle=.10,speed=0,drag,last=0,t=0,frame=0,started=false;
  let build=1,flake=false,frost=0,storm=0,until=0,shootAt=4,sleighAt=5.8;
  let wishAt=-100,hasWish=false,busy=false,slowTime=0,nextWake=0,sparks=0;
  const dust=[],meteors=[],snow=[];
  function schedule(){
    if(!frame && !document.hidden && veil.hidden)frame=requestAnimationFrame(tick);
  }
  function sprite(c0,c1,c2){
    const s=document.createElement('canvas');s.width=s.height=48;
    const c=s.getContext('2d'),g=c.createRadialGradient(24,24,0,24,24,24);
    g.addColorStop(0,c0);g.addColorStop(.25,c1);g.addColorStop(1,c2);
    c.fillStyle=g;c.fillRect(0,0,48,48);return s;
  }
  const white=sprite('white','#fffefaff','#ddefff00');
  // Cache the star and its halo together, including during the burst of snow.
  const gold=sprite('#fffce8','#ffe787','#ff8c1700');
  const star=gold.getContext('2d');
  star.fillStyle='#fff9d8';star.beginPath();
  for(let i=0;i<8;i++){
    const r=24*(i%2?.11:.92);
    star.lineTo(24+cos(i*Math.PI/4)*r,24+sin(i*Math.PI/4)*r);
  }
  star.closePath();star.fill();
  function flare(x,y,d){ctx.drawImage(gold,x-d,y-d,d*2,d*2)}
  function resize(){
    const prevWidth=w,prevHeight=h;
    w=max(1,sky.clientWidth);h=max(1,sky.clientHeight);side=max(1,stage.clientWidth);
    const dpi=min(devicePixelRatio||1,compact?1.25:2);
    const size=Math.round(min(compact?860:1320,side*max(dpi,compact?1:1.5)));
    if(pine.width!==size||pine.height!==size)pine.width=pine.height=size;
    if(sky.width!==Math.round(w*dpi))sky.width=Math.round(w*dpi);
    if(sky.height!==Math.round(h*dpi))sky.height=Math.round(h*dpi);
    ctx.setTransform(dpi,0,0,dpi,0,0);
    const count=Math.round(min(560,w*h/3200+58)*(compact?.62:1));
    for(const f of snow){f.x*=w/prevWidth;f.y*=h/prevHeight}
    snow.length=min(snow.length,count*3);
    while(snow.length<count*3)snow.push({x:R()*w,y:R()*h,depth:R()**2.5,phase:R()*7});
    schedule();
  }
  function buildDone(){
    build=1;stage.classList.remove('build');stage.classList.add('lit');
  }
  function flat(){
    document.documentElement.classList.remove('opening');
    draw=null;build=1;stage.classList.remove('ready','build');
    onFlip(flake,false);schedule();
  }
  let generation=0;
  async function start(){
    const id=++generation;
    try{
      const render=await makePine(pine,compact);
      if(id!==generation)return;
      draw=render;
      if(!draw)return flat();
      if(!reduce.matches&&!started&&document.documentElement.classList.contains("opening")&&!flake&&!busy&&of('veil').hidden){
        build=0;stage.classList.add('build');
      }
      started=true;resume();
      onFlip(flake,true);
    }catch{if(id===generation)flat()}
  }
  pine.addEventListener('webglcontextlost',e=>{e.preventDefault();generation++;flat()});
  pine.addEventListener('webglcontextrestored',start);
  function trail(x,y,n,force=1){
    if(reduce.matches)return;
    for(let j=0;j<n;j++){
      const a=R()*Math.PI*2,v=(10+R()*57)*force;
      dust.push({x,y,vx:cos(a)*v,vy:sin(a)*v-16,r:1+R()*3,life:.42+.37*R()});
    }
    if(dust.length>168)dust.splice(0,dust.length-168);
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
      if(t>=nextWake && sleigh.classList.contains('fly')){
        nextWake=t+1/32;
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
      while(meteors.length&&t-meteors[0].start>=1.4)meteors.shift();
    }
    ctx.globalAlpha=1;
    if(hasWish){
      const age=reduce.matches?1:clamp((t-wishAt)/2.34);
      const q=1-(1-age)**2,x=w*(.5-.33*q)+sin(age*Math.PI*2)*w*.085,y=h*(.72-.39*q);
      if(age<1){
        sparks+=dt*(compact?48:96);
        trail(x,y,Math.floor(sparks));sparks%=1;
      }
      flare(x,y,9+2*sin(t*2.7)+sin(age*Math.PI)*10);
    }
    let live=0;
    for(const p of dust){
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=46*dt;p.life-=dt;
      if(p.life<=0)continue;
      dust[live++]=p;
      ctx.globalAlpha=clamp(p.life*2.2);
      flare(p.x,p.y,p.r*1.45);
    }
    dust.length=live;
    ctx.globalAlpha=1;
  }
  function flip(value,blizzard=false){
    busy=true;
    if(build<1)buildDone();
    flake=value;schedule();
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
    frame=0;
    if(document.hidden||!veil.hidden)return;
    const dt=last?min(.05,(ms-last)*.001):0;
    last=ms;
    if(reduce.matches){
      frost=flake?1:0;
      if(build<1)buildDone();
    }else{
      // Match the screen clock. Under sustained load reduce pixels, not cadence.
      schedule();
      if(!compact && build===1){
        slowTime=max(0,slowTime+(dt>.023?dt:-dt*1.7));
        if(slowTime>1.15){compact=true;resize()}
      }
      t+=dt;
      if(build<1){build+=dt/1.95;if(build>=1)buildDone()}
      if(!drag){
        const decay=Math.exp(-dt*3.67);
        angle+=.079*dt+speed*(1-decay)/3.67;
        speed*=decay;
      }
      frost=clamp(frost+dt*(flake?.76:-.86));
      storm=max(0,storm-dt*(flake?.064:.29));
      if(until&&t>until)flip(false);
    }
    if(draw){
      draw(angle,t,frost,build,window.winterMusic?.pulse()||0);
      if(!stage.classList.contains('ready')){
        stage.classList.add('ready');
        document.documentElement.classList.remove('opening');
      }
    }
    skyFrame(reduce.matches?0:dt);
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
    const ms=max(1,e.timeStamp-drag.at);
    const velocity=max(-6,min(6,1000*offset/ms));
    speed+=(velocity-speed)*(1-Math.exp(-ms/35));
    angle+=offset;drag.prev=e.clientX;drag.at=e.timeStamp;schedule();
  });
  function toggle(){flip(!flake);window.winterMusic?.chime()}
  tree.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    speed*=Math.exp(-max(0,e.timeStamp-drag.at-20)/40);
    if(reduce.matches||e.timeStamp-drag.at>140)speed=0;
    if(!drag.moved)toggle();
    drag=null;
  });
  tree.addEventListener('lostpointercapture',e=>{
    if(drag?.id===e.pointerId){drag=null;speed=0}
  });
  tree.addEventListener('click',e=>{if(e.detail===0)toggle()});
  tree.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){angle+=e.key==='ArrowLeft'?-.31:.31;schedule()}
  });
  // Use distance for the trail so high-rate touch screens don't flood the sky.
  let x0,y0;
  of('winter').addEventListener('pointermove',e=>{
    if(reduce.matches)return;
    const x=e.clientX,y=e.clientY;
    if(x0!==undefined){
      const n=min(8,Math.floor(Math.hypot(x-x0,y-y0)/(compact?8:4)));
      if(!n)return;
      for(let k=1;k<=n;k++)trail(x0+(x-x0)*k/n,y0+(y-y0)*k/n,1);
    }
    x0=x;y0=y;
  },{passive:true});
  of('winter').addEventListener('pointerdown',e=>{
    x0=e.clientX;y0=e.clientY;trail(x0,y0,14,1.6);
  },{passive:true});
  function land(e){
    if(e.animationName==='fly')sleigh.classList.remove('fly');
  }
  sleigh.addEventListener('animationend',land);
  sleigh.addEventListener('animationcancel',land);
  function resume(){last=0;slowTime=0;schedule()}
  addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{drag=null;speed=0;resume()});
  reduce.addEventListener?.('change',()=>{
    if(reduce.matches){storm=speed=0;dust.length=meteors.length=0}
    resume();
  });
  resize();
  requestAnimationFrame(()=>requestAnimationFrame(start));
  return {
    flip,resume,
    sparkle(x,y){trail(x,y,38,1.8)},
    wish(exists,animate=false){hasWish=exists;wishAt=animate?t:-100;schedule()},
    get flake(){return flake}
  };
}
