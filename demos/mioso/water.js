const scene = document.querySelector("#scene");
const gpuCanvas = document.querySelector("#water-gl");
const flatCanvas = document.querySelector("#water-2d");
const prefersMotion = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2;
const clamp = (v,min=0,max=1) => Math.min(max,Math.max(min,v));
const mix = (a,b,t) => a+(b-a)*t;

class Surface {
  constructor(size) {
    this.size=size;
    this.height=new Float32Array(size*size);
    this.previous=new Float32Array(size*size);
    this.pixels=new Uint8Array(size*size);
    this.pixels.fill(128);
  }
  touch(x,y,strength=.22,radius=3) {
    const s=this.size,cx=x*(s-1),cy=y*(s-1);
    for(let j=Math.max(1,Math.floor(cy-radius));j<=Math.min(s-2,Math.ceil(cy+radius));j++) {
      for(let i=Math.max(1,Math.floor(cx-radius));i<=Math.min(s-2,Math.ceil(cx+radius));i++) {
        const d=Math.hypot(i-cx,j-cy)/radius;
        if(d<1) {
          const at=j*s+i;
          this.height[at]=clamp(this.height[at]+strength*(1-d)*(1-d),-1.24,1.24);
        }
      }
    }
  }
  tick() {
    const s=this.size,a=this.height,b=this.previous;
    for(let y=1;y<s-1;y++) {
      for(let x=1;x<s-1;x++) {
        const i=y*s+x;
        const lap=a[i-1]+a[i+1]+a[i-s]+a[i+s]-4*a[i];
        const edge=Math.min(x,y,s-1-x,s-1-y);
        const damping=edge<4?.958:.986;
        b[i]=(1.98*a[i]-b[i]+.205*lap)*damping;
      }
    }
    this.previous=a;
    this.height=b;
  }
  encode() {
    for(let i=0;i<this.height.length;i++) this.pixels[i]=128+Math.round(clamp(this.height[i]*106,-127,127));
    return this.pixels;
  }
  get energy() {
    let sum=0;
    for(const height of this.height) sum+=height*height;
    return sum;
  }
  get bytes() {return this.height.byteLength+this.previous.byteLength+this.pixels.byteLength;}
}

function makeGpu() {
  const gl=gpuCanvas.getContext("webgl",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false,powerPreference:"low-power"});
  if(!gl) throw new Error("WebGLなし");
  function compile(kind,source) {
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const shaderProgram=gl.createProgram();
  const vert=compile(gl.VERTEX_SHADER,waterVertex);
  const frag=compile(gl.FRAGMENT_SHADER,waterFragment);
  gl.attachShader(shaderProgram,vert);gl.attachShader(shaderProgram,frag);gl.linkProgram(shaderProgram);
  if(!gl.getProgramParameter(shaderProgram,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(shaderProgram));
  gl.deleteShader(vert);gl.deleteShader(frag);gl.useProgram(shaderProgram);
  const geometry=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,geometry);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const slot=gl.getAttribLocation(shaderProgram,"aCorner");
  gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,2,gl.FLOAT,false,0,0);
  const uniform={};
  for(const key of ["Resolution","Texel","Water","Label","Body","Tint","Rotation","Tilt","Light","Reveal","Time","Morph","LightMode","Drops[0]","Vortex[0]","Rings[0]"]) uniform[key]=gl.getUniformLocation(shaderProgram,"u"+key);
  function texture(unit) {
    gl.activeTexture(gl.TEXTURE0+unit);
    const id=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,id);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return id;
  }
  const plane=texture(0),labelTexture=texture(1);
  gl.uniform1i(uniform.Water,0);gl.uniform1i(uniform.Label,1);
  const label=document.createElement("canvas");
  label.width=256;label.height=192;
  const ink=label.getContext("2d");
  let previousLabel="",previousSize=0;
  const dropData=new Float32Array(16),vortexData=new Float32Array(12),ringData=new Float32Array(16);
  const ext=gl.getExtension("WEBGL_debug_renderer_info");
  const renderer=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const viewport=[0,0];
  function resize(width,height) {
    viewport[0]=width;viewport[1]=height;
    if(gpuCanvas.width!==width || gpuCanvas.height!==height) {
      gpuCanvas.width=width;gpuCanvas.height=height;
    }
    gl.viewport(0,0,width,height);
  }
  function paint(state) {
    const {surface,product,body,tint,yaw,tilt,light,reveal,time,morph,drops,vortices,rings,quality}=state;
    gl.useProgram(shaderProgram);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,plane);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
    if(surface.size!==previousSize) {
      previousSize=surface.size;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,surface.size,surface.size,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,surface.encode());
    } else gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,surface.size,surface.size,gl.LUMINANCE,gl.UNSIGNED_BYTE,surface.encode());
    if(previousLabel!==product.id) {
      previousLabel=product.id;
      ink.clearRect(0,0,label.width,label.height);
      ink.fillStyle="#15302a";ink.textAlign="center";
      ink.font="37px Georgia, serif";ink.fillText("MIŌSŌ",128,73);
      ink.fillRect(77,87,102,1);
      ink.font="14px sans-serif";ink.fillText(product.engraving,128,111);
      ink.font="11px sans-serif";ink.fillText(product.size,128,135);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,labelTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,label);
    }
    gl.uniform2f(uniform.Resolution,viewport[0],viewport[1]);
    gl.uniform2f(uniform.Texel,1/surface.size,1/surface.size);
    gl.uniform4fv(uniform.Body,body);gl.uniform3fv(uniform.Tint,tint);
    gl.uniform2f(uniform.Rotation,Math.cos(yaw),Math.sin(yaw));
    gl.uniform2f(uniform.Tilt,Math.cos(tilt),Math.sin(tilt));
    gl.uniform2fv(uniform.Light,light);
    gl.uniform1f(uniform.Reveal,reveal);gl.uniform1f(uniform.Time,time);
    gl.uniform1f(uniform.Morph,morph);gl.uniform1f(uniform.LightMode,quality==="light"?1:0);
    dropData.fill(0);vortexData.fill(0);ringData.fill(0);
    for(let i=0;i<drops.length;i++) {
      const d=drops[i],j=i*4;
      dropData[j]=d.x;dropData[j+1]=d.y;dropData[j+2]=d.z;dropData[j+3]=d.r;
    }
    for(let i=0;i<vortices.length;i++) {
      const v=vortices[i],j=i*4;
      vortexData[j]=v.x;vortexData[j+1]=v.y;vortexData[j+2]=v.amount;vortexData[j+3]=v.sign;
    }
    for(let i=0;i<rings.length;i++) {
      const ring=rings[i],j=i*4;
      ringData[j]=ring.x;ringData[j+1]=ring.y;ringData[j+2]=ring.age;ringData[j+3]=ring.strength;
    }
    gl.uniform4fv(uniform["Drops[0]"],dropData);gl.uniform4fv(uniform["Vortex[0]"],vortexData);gl.uniform4fv(uniform["Rings[0]"],ringData);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  return {name:"WebGL",renderer,resize,paint,bytes:()=>viewport[0]*viewport[1]*4+256*192*4+previousSize*previousSize+24};
}

function makeFlat() {
  const ctx=flatCanvas.getContext("2d");
  function resize(w,h){flatCanvas.width=w;flatCanvas.height=h;}
  function paint({surface,product,body,tint,yaw,reveal,time,morph,drops,light}) {
    const w=flatCanvas.width,h=flatCanvas.height;
    const background=ctx.createLinearGradient(0,0,w*.18,h);
    background.addColorStop(0,"#e9efe0");background.addColorStop(.57,"#b3d0c0");background.addColorStop(1,"#759e92");
    ctx.fillStyle=background;ctx.fillRect(0,0,w,h);
    const n=surface.size;
    ctx.lineWidth=1;
    for(let j=1;j<n-1;j+=2) {
      ctx.beginPath();
      const baseline=(1-j/(n-1))*h;
      for(let i=0;i<n;i++) {
        const x=i/(n-1)*w,y=baseline+surface.height[j*n+i]*19+Math.sin(i*.27+j*.38-time*2.2)*2.7;
        if(i===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.strokeStyle=j<n*.59?"#f1faec63":"#d3eddd37";ctx.stroke();
    }
    const bw=h*body[0]*(.56+Math.abs(Math.cos(yaw))*.34);
    const bh=h*body[1]*.75;
    const x=w/2-bw/2,y=h*.55-bh/2-reveal*h*.18;
    const glass=ctx.createLinearGradient(x,y,x+bw,y);
    const colored=tint.map(c=>Math.round(c*214)).join(",");
    glass.addColorStop(0,"#41685f");glass.addColorStop(clamp(light[0],.12,.82),"#dbece1");
    glass.addColorStop(.91,"rgb("+colored+")");glass.addColorStop(1,"#41695c");
    ctx.fillStyle=glass;ctx.beginPath();ctx.roundRect(x,y,bw,bh,10+morph*8);ctx.fill();
    const cw=bw*(body[1]<.45?.82:.52),ch=h*body[3]*.41;
    ctx.fillStyle="#b6b7a1";ctx.beginPath();ctx.roundRect(w/2-cw/2,y-ch,cw,ch+3,4);ctx.fill();
    ctx.fillStyle="#183b34";ctx.font=Math.round(h*.052)+"px Georgia";ctx.textAlign="center";
    if(Math.cos(yaw)>.27) ctx.fillText("MIŌSŌ",w/2,y+bh*.49);
    ctx.font=Math.round(h*.027)+"px sans-serif";
    if(Math.cos(yaw)>.27) ctx.fillText(product.engraving,w/2,y+bh*.64);
    for(const drop of drops) {
      const px=w*(.5+drop.x*.35),py=h*(.83-drop.y*.33),r=h*drop.r*.31;
      ctx.fillStyle="#d0ebe1b0";ctx.strokeStyle="#568a7960";ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fill();ctx.stroke();
    }
  }
  return {name:"Canvas 2D",renderer:"2D CPU / browser",resize,paint,bytes:()=>flatCanvas.width*flatCanvas.height*4};
}

function buildStudio() {
  let backend,glFailure="";
  try {backend=makeGpu();} catch(error) {glFailure=error.message;backend=makeFlat();}
  function showBackend() {
    flatCanvas.hidden=backend.name==="WebGL";
    gpuCanvas.hidden=!flatCanvas.hidden;
    scene.dataset.backend=backend.name;
  }
  showBackend();
  const initial=products[0];
  const state={
    surface:new Surface(56), product:initial,body:[...initial.body],tint:[...initial.tint],
    yaw:0,tilt:0,light:[.46,.68],reveal:0,time:0,morph:0,drops:[],vortices:[],rings:[],quality:"standard"
  };
  let transition,sample,frameId=0,last=0,paintAt=0,budget=0,frames=0,active=true,dirty=true;
  let mergeCount=0,landCount=0,impulses=0,yawSpeed=0,tiltSpeed=0,orbitDrag=false,covered=false;
  let w=0,h=0,reduced=prefersMotion.matches;
  const settings=document.querySelector("#quality");
  const label=document.querySelector("#render-status");
  const angle=document.querySelector("#angle");
  function modeLabel() {
    label.textContent=backend.name+" · "+(state.quality==="light"?"軽量":"通常")+(prefersMotion.matches?" · 動き軽減":"");
  }
  function size() {
    const bounds=scene.getBoundingClientRect();
    const scale=state.quality==="light"?.64:Math.min(1.40,Math.max(1,devicePixelRatio || 1));
    w=Math.max(2,Math.round(bounds.width*scale));
    h=Math.max(2,Math.round(bounds.height*scale));
    backend.resize(w,h);
    wake();
  }
  function setQuality(value) {
    state.quality=value==="light"?"light":"standard";
    state.surface=new Surface(state.quality==="light"?36:56);
    settings.value=state.quality;
    modeLabel();
    size();
  }
  function choose(product) {
    if(state.product===product) return;
    transition=prefersMotion.matches?null:{
      fromBody:[...state.body],fromTint:[...state.tint],toBody:product.body,toTint:product.tint,elapsed:0
    };
    state.product=product;
    if(!transition) {state.body=[...product.body];state.tint=[...product.tint];state.morph=0;}
    state.surface.touch(.5,.27,.32,4);
    wake();
  }
  function orbit(dx,dy,flick) {
    state.yaw+=dx;
    if(Math.abs(state.yaw)>TAU*300) state.yaw%=TAU;
    state.tilt=clamp(state.tilt+dy,-.54,.54);
    yawSpeed=flick?dx:0;tiltSpeed=flick?dy:0;
    wake();
  }
  function ring(x,y,strength) {
    if(prefersMotion.matches)return;
    if(state.rings.length===4)state.rings.shift();
    state.rings.push({x,y,strength,age:0});
  }
  function coordinate(x,y,strength,swirl) {
    state.light[0]=x;state.light[1]=y;
    if(strength) {
      impulses++;
      if(strength>.4)ring(x,y,strength*1.8);
      state.surface.touch(x,y,strength,prefersMotion.matches?4:3);
      if(prefersMotion.matches) {
        state.surface.tick();state.surface.tick();
      }
    }
    if(swirl&&!prefersMotion.matches) {
      if(state.vortices.length===3)state.vortices.shift();
      const sign=swirl>0?1:-1;
      state.vortices.push({x,y,amount:.98,sign});
      state.surface.touch(x+.045*sign,y-.025,.14,3);
      state.surface.touch(x-.035*sign,y+.034,-.12,3);
    }
    wake();
  }
  function dropPair() {
    if(prefersMotion.matches) return;
    if(state.drops.length>2) state.drops.splice(0,state.drops.length-2);
    state.drops.push({x:-.96,y:2.17,z:.27,r:.09,vx:.51,vy:-.05},{x:-.50,y:2.21,z:.27,r:.083,vx:-.39,vy:-.10});
    wake();
  }
  function tickDrops(dt) {
    for(const drop of state.drops) {
      drop.vy-=4.4*dt;
      drop.x+=drop.vx*dt;drop.y+=drop.vy*dt;
    }
    for(let i=0;i<state.drops.length;i++) for(let j=i+1;j<state.drops.length;j++) {
      const a=state.drops[i],b=state.drops[j];
      if(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)>a.r+b.r)continue;
      const ma=a.r**3,mb=b.r**3,total=ma+mb;
      for(const coordinate of ["x","y","z","vx","vy"]) a[coordinate]=(a[coordinate]*ma+b[coordinate]*mb)/total;
      a.r=Math.cbrt(total);state.drops.splice(j--,1);mergeCount++;
    }
    state.drops=state.drops.filter(drop=>{
      if(drop.y>drop.r)return true;
      const x=clamp(.5+drop.x*.25);
      state.surface.touch(x,.22,.48,4);
      ring(x,.22,.92);
      landCount++;return false;
    });
  }
  function evolve(dt) {
    if(prefersMotion.matches)return;
    state.time=(state.time+dt)%1200;
    budget=Math.min(.048,budget+dt);
    while(budget>=1/60) {state.surface.tick();budget-=1/60;}
    tickDrops(dt);
    for(const item of state.rings)item.age+=dt;
    if(state.rings[0]?.age>1.36)state.rings.shift();
    for(const vortex of state.vortices)vortex.amount*=Math.exp(-dt*1.75);
    if(state.vortices[0]?.amount<.025)state.vortices.shift();
    if(!orbitDrag) {
      const damping=Math.exp(-dt*11);
      state.yaw+=yawSpeed*dt*52;state.tilt=clamp(state.tilt+tiltSpeed*dt*52,-.54,.54);
      yawSpeed*=damping;tiltSpeed*=damping;
    }
    if(transition) {
      transition.elapsed+=dt;
      const x=clamp(transition.elapsed/.52),p=x*x*(3-2*x);
      for(let i=0;i<4;i++)state.body[i]=mix(transition.fromBody[i],transition.toBody[i],p);
      for(let i=0;i<3;i++)state.tint[i]=mix(transition.fromTint[i],transition.toTint[i],p);
      state.morph=Math.sin(Math.PI*x);
      if(x>=1)transition=null;
    }
  }
  function inspect() {
    return {engine:backend.name,renderer:backend.renderer,failure:glFailure,quality:state.quality,
      width:w,height:h,surface:state.surface.size,energy:state.surface.energy,
      impulses,drops:state.drops.length,dropY:state.drops[0]?.y??null,dropRadius:state.drops[0]?.r??null,merges:mergeCount,landings:landCount,
      vortices:state.vortices.length,rings:state.rings.length,light:[...state.light],yaw:state.yaw,tilt:state.tilt,reveal:state.reveal,morph:state.morph,body:[...state.body],
      product:state.product.id,frames,cpuArrayBytes:state.surface.bytes,canvasTextureEstimateBytes:backend.bytes()
    };
  }
  function draw(timestamp) {
    frameId=0;
    if(document.hidden)return;
    syncMotionPreference();
    const ticking=!prefersMotion.matches && ((active && !covered) || Boolean(sample));
    if(!sample && (!active || covered) && !dirty) {last=0;return;}
    if(state.quality==="light" && paintAt && timestamp-paintAt<30 && (ticking || sample)) {
      frameId=requestAnimationFrame(draw);
      return;
    }
    const dt=last?Math.min(.05,(timestamp-last)/1000):1/60;
    last=timestamp;paintAt=timestamp;
    if(ticking)evolve(dt);
    if(w>1)backend.paint(state);
    frames++;dirty=false;
    const degrees=((Math.round(state.yaw*180/Math.PI)%360)+360)%360;
    const text=(degrees===0?"正面 · ":"")+degrees+"°";
    if(angle.textContent!==text)angle.textContent=text;
    if(sample) {
      if(sample.previous)sample.deltas.push(timestamp-sample.previous);
      sample.previous=timestamp;
      if(timestamp-sample.start>=sample.duration) {
        const completed=sample;
        sample=null;
        const values=completed.deltas.sort((a,b)=>a-b);
        const mean=values.reduce((total,x)=>total+x,0)/Math.max(1,values.length);
        completed.resolve({samples:values.length,fps:mean?1000/mean:0,p95:values[Math.floor((values.length-1)*.95)]||0,...inspect()});
      }
    }
    if(ticking || sample)frameId=requestAnimationFrame(draw);
  }
  function wake() {
    dirty=true;
    if(!frameId && !document.hidden)frameId=requestAnimationFrame(draw);
  }
  function measure(duration=1600) {
    if(sample)return sample.promise;
    let resolve;
    const promise=new Promise(done=>{resolve=done;});
    sample={start:performance.now(),previous:0,duration,deltas:[],resolve,promise};
    wake();
    return promise;
  }
  function updateReveal() {
    const r=scene.getBoundingClientRect();
    state.reveal=prefersMotion.matches ? .74 : clamp((1-r.top/(innerHeight*.4))*.78);
  }
  function reveal() {updateReveal();wake();}
  let scrollFrame=0;
  addEventListener("scroll",()=>{
    if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;reveal();});
  },{passive:true});
  new IntersectionObserver(items=>{
    active=items[0].isIntersecting;
    if(active){last=0;wake();}
  },{threshold:.02}).observe(scene);
  new ResizeObserver(size).observe(scene);
  gpuCanvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();
    glFailure="context lost";
    backend=makeFlat();showBackend();size();modeLabel();
  });
  function syncMotionPreference() {
    if(reduced===prefersMotion.matches)return;
    reduced=prefersMotion.matches;
    if(reduced) {
      state.drops=[];state.vortices=[];state.rings=[];yawSpeed=0;tiltSpeed=0;
      transition=null;state.body=[...state.product.body];state.tint=[...state.product.tint];state.morph=0;
    }
    document.querySelector("#drop").disabled=reduced;
    modeLabel();updateReveal();dirty=true;
  }
  prefersMotion.addEventListener("change",()=>{syncMotionPreference();wake();});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){last=0;wake();}});
  const low=(navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=4;
  document.querySelector("#drop").disabled=prefersMotion.matches;
  setQuality(low?"light":"standard");
  reveal();
  return {setQuality,choose,orbit,coordinate,dropPair,inspect,measure,
    drag(active){orbitDrag=active;if(active){yawSpeed=0;tiltSpeed=0;}},
    cover(value){covered=value;if(!covered){last=0;wake();}}
  };
}
const waterStudio=buildStudio();
