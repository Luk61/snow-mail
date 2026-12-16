// A small evergreen renderer. World units are fractions of the square viewport.
async function makePine(canvas, compact=false) {
  const gl = canvas.getContext('webgl', {alpha:true,antialias:true,premultipliedAlpha:true});
  if (!gl) return null;
  const sin=Math.sin, cos=Math.cos, pi=Math.PI, tau=pi*2;
  let state=8376;
  const rnd=()=> (state=Math.imul(1664525,state)+1013904223>>>0)/4294967296;
  const jitter=()=>rnd()*2-1;
  const vs=`
    precision highp float;
    attribute vec3 pos, tint;
    attribute vec2 props;
    attribute vec3 target;
    uniform float angle, time, size, magic, arrival, pulse;
    varying vec3 rgb;
    varying float type, alpha;
    void main(){
      float c=cos(angle),s=sin(angle);
      vec3 p=vec3(pos.x*c+pos.z*s,pos.y,pos.z*c-pos.x*s);
      p.y+=p.z*.091;
      p.xy*=1.+.095*p.z;
      float i=target.z;
      float q=0.;
      float phase=55.*i+time*.19;
      float flutter=0.;
      if(magic>0. || props.y>3.5) flutter=sin(phase*3.4+time*1.7);
      // The needles only need the tree-to-crystal transform during the transition.
      if(magic>0.) {
        q=smoothstep(.0,1.,magic*1.24-i*.24);
        float spin=angle*.36+time*.035;
        vec2 flake=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*target.xy;
        vec2 scatter=vec2(sin(phase),cos(phase))*(.09+.39*fract(i*41.3));
        p.xy=mix(p.xy,flake*.91,q)+sin(q*3.141593)*scatter;
        p.z=mix(p.z,.2+.04*flutter,q);
      }
      type=props.y;
      alpha=1.;
      float d=props.x;
      rgb=tint;
      if(type<.5) {
        rgb*=1.005+p.z*.65;
        alpha=(1.-smoothstep(.0,.45,magic))*smoothstep(.23,.89,arrival);
      } else if(type<3.5) {
        d*=1.+p.z*.35;
        alpha=(1.-smoothstep(.0,.52,magic))*smoothstep(.47,.94,arrival);
      } else {
        float f=.80+.20*flutter;
        float flicker=type>5.5 ? f*f*f*f : f;
        d*=.84+.21*flicker+pulse*.18;
        rgb*=.69+.4*flicker+pulse*.32;
        if(arrival<1.) {
          float build=smoothstep(0.,1.,arrival*1.64-i*.64);
          float helix=phase+2.9*build;
          p.xy=mix(vec2(cos(helix),sin(helix))*(.22+.44*fract(i*34.2)),p.xy,build);
          rgb=mix(vec3(1.,.76,.32),rgb,build);
        }
        rgb=mix(rgb, mix(vec3(.98,.76,.34),vec3(.77,.94,1.),step(.18,i))*(.82+.18*flutter),q);
        d=mix(d,(type>4.5?.030:.0053)*(.74+i*.6),q);
      }
      gl_Position=vec4(p.x*2.,-p.y*2.,-p.z,1.);
      gl_PointSize=max(1.,d*size);
    }`;
  const fs=`
    precision mediump float;
    varying vec3 rgb;
    varying float type,alpha;
    void main(){
      if(type<.5) {
        if(alpha<.01)discard;
        gl_FragColor=vec4(rgb,alpha);return;
      }
      vec2 p=gl_PointCoord*2.-1.;
      float r=length(p);
      if(r>=1.) discard;
      if(type<3.5) {
        if(alpha<.01)discard;
        if(type<1.5){gl_FragColor=vec4(rgb,alpha);return;}
        float z=sqrt(max(.0,1.-r*r));
        vec3 n=vec3(p,z);
        float light=max(.0,dot(n,normalize(vec3(-.37,-.63,.57))));
        vec3 color=rgb*(.25+.76*light);
        color+=rgb*pow(max(.0,p.y),2.)*.56;
        color+=vec3(.8,.93,1.)*smoothstep(.96,1.,1.-abs(p.y+.39+.21*p.x*p.x))*.25;
        color+=vec3(1.,.67,.23)*smoothstep(.77,.95,r)*smoothstep(.04,.85,p.y)*.36;
        color+=vec3(.95,.62,.35)*pow(1.-z,2.);
        color+=vec3(1.,.89,.58)*pow(max(0.,dot(n,normalize(vec3(-.34,-.52,.81)))),21.)*.88;
        color+=vec3(1.,.97,.89)*pow(max(0.,1.-length(p-vec2(-.26,-.46))),10.)*1.8;
        color+=vec3(.95,.51,.13)*pow(max(0.,1.-length(p-vec2(.62,-.24))),11.);
        color+=vec3(.62,.57,.47)*pow(max(0.,1.-length(p-vec2(-.32,.68))),8.);
        if(type>2.5) color+=.32*step(.66,fract(sin(dot(floor(p*14.),vec2(14.1,76.2)))*458.63))*light;
        gl_FragColor=vec4(color,alpha);return;
      }
      float a;
      if(type<4.5) a=1.-smoothstep(.53,1.,r);
      else if(type<5.5) a=pow(1.-r,3.)*.58;
      else {
        vec2 ray=abs(p);
        a=(pow(1.-r,8.)+pow(1.-r,2.)*exp(-48.*min(ray.x,ray.y)))*1.3;
      }
      gl_FragColor=vec4(rgb,a);
    }`;
  const prog=gl.createProgram();
  function attach(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(prog,shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER,vs); attach(gl.FRAGMENT_SHADER,fs);
  gl.linkProgram(prog);
  // Let the GPU compile while building the tree in short, interruptible batches.
  const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  let deadline=performance.now()+6;
  // Write directly into a typed buffer to keep peak memory down on phones.
  const vertices=new Float32Array((compact?235000:400000)*11), ornaments=[], lights=[];
  let cursor=0;
  function needle(x,y,z,r,g,b,seed){
    vertices[cursor]=x;vertices[cursor+1]=y;vertices[cursor+2]=z;
    vertices[cursor+3]=r;vertices[cursor+4]=g;vertices[cursor+5]=b;
    // The remaining type and target.xy fields are zero-initialized.
    vertices[cursor+6]=1;vertices[cursor+10]=seed;cursor+=11;
  }
  // Each spray of needles separates as a unit to avoid stretched triangles.
  function blade(x,y,z,dx,dy,dz,width,col,seed){
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;
    const a=width*dz/len,b=width*dx/len;
    needle(x-a,y+width*.58,z+b,col[0],col[1],col[2],seed);
    needle(x+a,y-width*.58,z-b,col[0],col[1],col[2],seed);
    needle(x+dx,y+dy,z+dz,col[0]*1.45,col[1]*1.3,col[2]*1.26,seed);
  }
  const top=-.368, height=.778;
  const radius=t=>.007+.304*Math.pow(t,.98);
  const yAt=t=>top+height*t;
  function branch(theta,t,scale,secondary){
    const X=sin(theta),Z=cos(theta),length=radius(t)*scale;
    const reach=Math.min(.125,length*(.22+rnd()*.26)+.014);
    const spread=(.019+length*.18)*(secondary?.68:1);
    const bend=jitter()*.14;
    function mid(u) {
      const h=yAt(t)-reach*(1-u)-.018*Math.pow(u,5);
      return [X*length*u+Z*length*bend*u*u,h,Z*length*u-X*length*bend*u*u];
    }
    const seed=rnd(),shade=rnd()*.56+.52;
    const [x0,y0,z0]=mid(.02),[xe,ye,ze]=mid(1);
    blade(x0,y0,z0,xe-x0,ye-y0,ze-z0,.006,[.095,.109,.064],seed);
    const twigs=Math.floor((compact?.72:1)*(10+length*48));
    for(let j=0;j<twigs;j++){
      const u=.12+.86*j/twigs;
      const [x,y,z]=mid(u);
      const side=j%2?1:-1;
      const thetaB=theta+side*(.44+rnd()*.78),tx=sin(thetaB),tz=cos(thetaB);
      const dist=spread*(.36+rnd()*.72)*(1.24-u*.67);
      const rise=dist*(.22+jitter()*.52-.64*u);
      const dx=tx*dist, dz=tz*dist;
      const hue=rnd(),f=(.45+u*.62)*shade;
      const frost=(rnd()<.42&&u>.56&&rise<0);
      const gold=rnd()<.12;
      const col=frost?[.42,.60,.67]:gold?[.18,.24,.102]:[.024+.043*hue,.114+.129*hue,.10+.103*hue];
      blade(x,y,z,dx*1.19,rise,dz*1.19,.0048,col.map(k=>k*f*.70),seed);
      const needles=compact?9:13;
      for(let k=0;k<needles;k++){
        const v=k/needles;
        const a=thetaB+jitter()*1.23;
        const l=(.0055+rnd()*.014)*(.56+t*.58);
        const tint=col.map(k=>k*f*(.58+v*.52+rnd()*.3));
        blade(x+dx*v,y+rise*v,z+dz*v,l*sin(a),l*(jitter()*.64-.45),l*cos(a),.00075+rnd()*.0018,tint,seed);
      }
    }
  }
  for(let layer=0;layer<15;layer++){
    if(performance.now()>=deadline){
      await nextFrame();
      if(gl.isContextLost())return null;
      deadline=performance.now()+6;
    }
    let n=7+layer*1.64|0;
    for(let i=0;i<n;i++)branch(i*tau/n+layer*2.4+jitter()*.13,.071+layer*.064+jitter()*.017,.87+rnd()*.19,false);
    for(let i=0;i<n*.74;i++)branch(i*2.404+layer,.061+layer*.064+jitter()*.015,.47+rnd()*.35,true);
  }
  function crystal(){
    const a=(rnd()*6|0)*pi/3;
    let x=0,y=rnd()*.391;
    const side=rnd()<.5?-1:1;
    if(rnd()<.56) {
      const j=rnd()*5|0;
      const len=[.109,.058,.118,.076,.039][j]*rnd();
      y=[.055,.153,.20,.278,.339][j]+len*(j===0?.52:.74);
      x=len*side;
    }
    const jittering=.003+Math.pow(rnd(),6)*.057;
    x+=jitter()*jittering;y+=jitter()*jittering;
    return [x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),rnd()];
  }
  function put(pos,color,d,type){
    const arr=type>3.5?lights:ornaments;
    arr.push(...pos,...color,d,type,...crystal());
  }
  const gold=[1,.624,.122], warm=[1,.49,.105], white=[1,.948,.68];
  const red=[.96,.04,.078];
  function pt(t,a,dr=0,dy=0){
    const r=radius(t)+dr;
    return [sin(a)*r,yAt(t)+dy,cos(a)*r];
  }
  function lamp(p,d,f=1,bright=false) {
    put(p,white,d,4);
    put(p,warm.map(x=>x*f),d*6.3,5);
    if (bright) {
      put(p,[.93,.36,.049],d*13,5);
      put(p,[1,.92,.68],d*9,6);
    }
  }
  // Thin beaded garlands suspended in long arcs.
  for (let j=0;j<6;j++){
    const t=.102+j*.153;
    const n=110+j*70;
    const theta=j*.62+.6;
    for(let k=0;k<n;k++){
      const a=k/n*tau+theta;
      const h=t+Math.sin(a*3+1.3*j)*(.017+.014*t)+.029*sin(a+j*.9);
      const p=pt(h,a,.007);
      put(p,[.45,.24,.037],.0034,1);
      if(k%2===0) put(p,[.81,.52,.13],.0042+rnd()*.002,4);
      if(k%9===0)lamp(p,.006+rnd()*.005,.81,k%36===0);
      if(k%3===0)put(pt(h,a,.011,.009+.01*sin(a*3+1.3*j)),[.86,.56,.25],.0037,4);
    }
  }
  // Double-edged satin garland follows a continuous four-turn helix.
  for(let k=0;k<1600;k++){
    const t=k/1600, a=t*tau*4.1+.36;
    const h=.053+t*.89+.013*sin(a*3);
    const tilt=.7+.3*sin(a*4);
    const w=(.004+.009*t)*tilt;
    for (let j=-2;j<=2;j++){
      const p=pt(h,a,.008,w*j*.5);
      put(p,Math.abs(j)===2?[.91,.56,.16]:[.52+.25*tilt,.038+.019*j,.085],w*.7+.003,1);
    }
  }
  // Hang the ornaments in alternating rows with a little irregularity.
  for (let j=0;j<8;j++){
    const n=4+j*2;
    for(let i=0;i<n;i++){
      const h=.115+j*.113+jitter()*.033;
      const a=(i+jitter()*.24)*tau/n+j*2.4;
      const d=(.025+rnd()*.025)*(.62+h*.54);
      const p=pt(h,a,.015);
      for(let k=0;k<5;k++)put([p[0],p[1]-d*.47-.0014*k,p[2]],gold,d*.191,1);
      put(p,(i+j)%3 ? red : gold,d,(i+j)%3?2:3);
    }
  }
  for(let j=0;j<1250;j++){
    const h=Math.sqrt(rnd())*.949+.017;
    const p=pt(h,rnd()*tau,jitter()*.034);
    if(j%4===0)lamp(p,.004+rnd()*.008,.86,j%17===0);
    else put(p,rnd()>.55?white:gold,.0014+rnd()*.0047,4);
  }
  for(let j=0;j<280;j++){
    const h=rnd()*.91+.04;
    const p=pt(h,rnd()*tau,.028+Math.pow(rnd(),2)*.118);
    put(p,rnd()>.4?white:gold,.001+rnd()*.004,4);
    if(j%9===0)put(p,gold,.036+rnd()*.041,6);
  }
  if(performance.now()>=deadline)await nextFrame();
  if(gl.isContextLost())return null;
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  const loc={};
  for(const name of ['angle','time','size','magic','arrival','pulse'])loc[name]=gl.getUniformLocation(prog,name);
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  vertices.set(ornaments,cursor);
  vertices.set(lights,cursor+ornaments.length);
  gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,cursor+ornaments.length+lights.length),gl.STATIC_DRAW);
  for(const [attr,dim,off] of [['pos',3,0],['tint',3,3],['props',2,6],['target',3,8]]){
    const idx=gl.getAttribLocation(prog,attr);
    gl.enableVertexAttribArray(idx);gl.vertexAttribPointer(idx,dim,gl.FLOAT,false,44,4*off);
  }
  const a=cursor/11,b=ornaments.length/11,c=lights.length/11;
  ornaments.length=lights.length=0;
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  return (angle,time,magic,arrival=1,pulse=0)=>{
    gl.uniform1f(loc.arrival,arrival);gl.uniform1f(loc.pulse,pulse);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(loc.angle,angle);gl.uniform1f(loc.time,time);gl.uniform1f(loc.magic,magic);gl.uniform1f(loc.size,canvas.width);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    if(arrival>.23 && magic<.45)gl.drawArrays(gl.TRIANGLES,0,a);
    if(arrival>.47 && magic<.52)gl.drawArrays(gl.POINTS,a,b);
    gl.depthMask(false);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.POINTS,a+b,c);
  };
}
