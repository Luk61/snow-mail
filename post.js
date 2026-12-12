(() => {
  'use strict';
  const el=id=>document.getElementById(id);
  const stage=el('stage'), pine=el('pine'), veil=el('veil'), magic=el('magic');
  const music=el('music'), weather=el('weather'), ctx=weather.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const R=Math.random;
  let draw, flakes=[], width, height, scale;
  let angle=.06, velocity=0, dragging=null, progress=0, time=0, last=0, timer, toastTimer, toSnow=false;
  let changed=true, storm=0;
  const originalHint=el('hint').innerHTML;

  function setHint(){
    const text=toSnow?'再点一下，变回圣诞树':'轻点圣诞树有惊喜';
    el('hint').innerHTML=(!toSnow && draw)?originalHint:text;
    magic.setAttribute('aria-label',toSnow?'变回圣诞树':draw?'轻点圣诞树变出雪花，左右滑动旋转':text);
  }
  function fallback(){
    draw=null;
    stage.classList.add('flat');
    setHint();
  }
  function prepare(){
    try{
      draw=makePine(pine);
      if(!draw) return fallback();
      stage.classList.remove('flat');
      setHint();
      changed=true;
    }catch{fallback()}
  }
  pine.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback()});
  pine.addEventListener('webglcontextrestored',prepare);

  function resize(){
    const pixel=Math.min(2,devicePixelRatio||1);
    width=weather.clientWidth;height=weather.clientHeight;
    scale=stage.clientWidth;
    pine.width=pine.height=Math.min(1390,Math.round(scale*Math.max(pixel,1.42)));
    weather.width=width*pixel; weather.height=height*pixel;
    ctx.setTransform(pixel,0,0,pixel,0,0);
    flakes=Array.from({length:Math.min(530,Math.round(width*height/3200+60))},()=>{
      const z=R()**2.5;
      return {x:R()*width,y:R()*height,z,r:.54+z*2.35,seed:R()*20};
    });
    changed=true;
  }
  // Cache soft snow sprites once. Larger, faster flakes are closer to the viewer.
  const sprite=document.createElement('canvas');
  sprite.width=sprite.height=48;
  const g=sprite.getContext('2d'),gr=g.createRadialGradient(24,24,0,24,24,24);
  gr.addColorStop(0,'white');gr.addColorStop(.28,'#fffffff2');gr.addColorStop(.53,'#ecf5ff66');gr.addColorStop(1,'#ebf6ff00');
  g.fillStyle=gr;g.fillRect(0,0,48,48);
  function snow(dt){
    ctx.clearRect(0,0,width,height);
    for(const f of flakes){
      const phase=f.seed+time*.8;
      f.y=(f.y+(13+41*f.z+storm*74)*dt)%(height+24);
      f.x=(f.x+(8+Math.sin(phase)*12+storm*34)*dt+width+24)%(width+24);
      ctx.globalAlpha=(.45+.36*Math.sin(phase*.69)**2)*(f.z>.85?.64:1);
      const radius=f.r*(1.76+storm);
      ctx.drawImage(sprite,f.x-12-radius,f.y-12-radius,radius*2,radius*2);
    }
    ctx.globalAlpha=1;
  }
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden||!veil.hidden||(!changed&&reduce.matches))return;
    if(!changed && now-last<1000/(dragging?60:32))return;
    const dt=last?Math.min(.075,(now-last)/1000):0;
    last=now;
    if(!reduce.matches){
      time+=dt;
      storm*=Math.exp(-dt*.73);
      if(!dragging){
        angle+=(velocity+.085)*dt;
        velocity*=Math.exp(-dt*3.65);
      }
      progress=Math.max(0,Math.min(1,progress+(toSnow?1:-1)*dt*.77));
    }else progress=toSnow?1:0;
    if(draw)draw(angle,time,progress);
    snow(reduce.matches?0:dt);
    changed=false;
  }
  function toggle(value, sound=true){
    clearTimeout(timer);
    toSnow=value; changed=true;
    magic.setAttribute('aria-pressed',String(value));
    stage.classList.toggle('enchanted',value);
    el('winter').classList.toggle('magic',value);
    setHint();
    if(sound)window.winterMusic?.chime();
    if(value){
      storm=1;
      if(!reduce.matches)timer=setTimeout(()=>toggle(false,false),6500);
    }
  }
  magic.addEventListener('pointerdown',e=>{
    if(dragging||e.button!==0)return;
    magic.setPointerCapture(e.pointerId);
    dragging={id:e.pointerId,origin:e.clientX,prev:e.clientX,at:e.timeStamp,moved:false};
    velocity=0;
  });
  magic.addEventListener('pointermove',e=>{
    if(!dragging||e.pointerId!==dragging.id)return;
    if(Math.abs(e.clientX-dragging.origin)>6)dragging.moved=true;
    if(!dragging.moved)return;
    const delta=(e.clientX-dragging.prev)/scale*5.5;
    angle+=delta;
    velocity=Math.min(5,Math.max(-5,delta*1000/Math.max(10,e.timeStamp-dragging.at)));
    dragging.prev=e.clientX;dragging.at=e.timeStamp;
    changed=true;
  });
  magic.addEventListener('pointerup',e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    const moved=dragging.moved;
    if(e.timeStamp-dragging.at>90)velocity=0;
    dragging=null;
    if(!moved)toggle(!toSnow);
  });
  magic.addEventListener('lostpointercapture',()=>{dragging=null});
  magic.addEventListener('click',e=>{if(e.detail===0)toggle(!toSnow)});
  magic.addEventListener('keydown',e=>{
    if(e.key.startsWith('Arrow')){angle+=e.key==='ArrowLeft'?-.27:.27;changed=true}
  });
  function toast(text){
    clearTimeout(toastTimer);el('toast').textContent=text;
    el('toast').classList.add('show');
    toastTimer=setTimeout(()=>el('toast').classList.remove('show'),2400);
  }
  music.addEventListener('click',async()=>{
    const on=music.getAttribute('aria-pressed')!=='true';
    const played=await window.winterMusic?.setPlaying(on);
    if(on&&!played)toast('这台设备暂时无法播放音乐');
    music.setAttribute('aria-pressed',String(!!played));
    music.title=played?'暂停八音盒':'播放八音盒';
    music.setAttribute('aria-label',music.title);
  });
  el('open').addEventListener('click',()=>{
    if(toSnow)toggle(false,false);
    window.winterMusic?.chime();
    veil.hidden=false;
    el('winter').setAttribute('inert','');
    el('close').focus({preventScroll:true});
    veil.firstElementChild.scrollTop=0;
  });
  function close(){
    veil.hidden=true;
    el('winter').removeAttribute('inert');
    el('open').focus({preventScroll:true});
    storm=1.15;changed=true;
  }
  el('close').addEventListener('click',close);
  veil.addEventListener('click',e=>{if(e.target===veil)close()});
  document.addEventListener('keydown',e=>{
    if(veil.hidden)return;
    if(e.key==='Escape')close();
    if(e.key==='Tab'){e.preventDefault();el('close').focus()}
  });
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{last=0;changed=true});
  resize();prepare();requestAnimationFrame(frame);
})();
