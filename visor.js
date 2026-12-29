/* Visor 360 propio, sin librerías. Va del "planeta" (d=1) a la vista normal (d=0).
   Cámara: yaw y pitch en grados, R = tangente de medio ángulo vertical,
   d = tipo de proyección, ox/oy = corrimiento del centro en píxeles. */
(function(){
const VS=`#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FS=`#version 300 es
precision highp float;
uniform sampler2D t;uniform vec2 res,off;uniform float yaw,pitch,R,d;out vec4 o;
const float PI=3.14159265359;
void main(){
  vec2 q=(gl_FragCoord.xy-res*.5-off)/(res.y*.5)*R;
  float r=length(q)+1e-6,k=r/(1.+d);
  float a=atan(k)+asin(clamp(k*d/sqrt(1.+k*k),-1.,1.));
  vec3 v=vec3(q*sin(a)/r,cos(a));
  float c=cos(pitch),s=sin(pitch);v=vec3(v.x,v.y*c+v.z*s,-v.y*s+v.z*c);
  c=cos(yaw);s=sin(yaw);v=vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);
  vec2 u=vec2(atan(v.x,v.z)/(2.*PI)+.5,.5-atan(v.y,length(v.xz))/PI);
  // derivadas sin el salto de la costura, para que no aparezca una línea
  float w=fract(u.x+.5);vec2 gx=dFdx(u),gy=dFdy(u);
  float bx=dFdx(w),by=dFdy(w);
  if(abs(bx)<abs(gx.x))gx.x=bx;if(abs(by)<abs(gy.x))gy.x=by;
  vec3 col=textureGrad(t,u,gx,gy).rgb;
  col=(col-.5)*1.06+.51;float g=(col.r+col.g+col.b)/3.;
  o=vec4(clamp(mix(vec3(g),col,1.12),0.,1.),1.);
}`;
const rad=x=>x*Math.PI/180,quieto=matchMedia("(prefers-reduced-motion: reduce)").matches;
const suave=x=>x*x*x*(x*(6*x-15)+10);

window.Visor=class{
  constructor(caja,op={}){
    this.caja=caja;this.op=op;this.c={yaw:0,pitch:-12,R:.6,d:0,ox:0,oy:0,...op.camara};
    this.zoom=1;this.giro=op.giro||0;this.base=()=>Math.max(.44,Math.min(.8,1.12/(this.w/this.h)));
    this.cv=document.createElement("canvas");this.cv.setAttribute("aria-hidden","true");caja.prepend(this.cv);
    const gl=this.gl=this.cv.getContext("webgl2",{antialias:false,preserveDrawingBuffer:!!op.guardar});
    this.ok=!!gl;if(!gl){caja.classList.add("sin-visor");return;}
    const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);return x};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
    if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error(gl.getProgramInfoLog(pr));this.ok=false;this.cv.remove();caja.classList.add("sin-visor");return;}
    gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const l=gl.getAttribLocation(pr,"p");gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,2,gl.FLOAT,false,0,0);
    this.u={};for(const n of["res","off","yaw","pitch","R","d"])this.u[n]=gl.getUniformLocation(pr,n);
    this.max=gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.cv.addEventListener("webglcontextlost",e=>{e.preventDefault();this.ok=false;caja.classList.add("sin-visor")});
    this.obsT=new ResizeObserver(()=>this.medir());this.obsT.observe(caja);
    this.obsV=new IntersectionObserver(es=>{this.visible=es[es.length-1].isIntersecting;if(this.visible)this.pedir()},{rootMargin:"120px"});this.obsV.observe(caja);
    this.gestos();this.medir();
  }
  medir(){
    const w=this.caja.clientWidth,h=this.caja.clientHeight;if(!w||!h)return;
    this.w=w;this.h=h;this.dpr=Math.min(devicePixelRatio||1,w*h>9e5?1.5:2);
    this.cv.width=Math.round(w*this.dpr);this.cv.height=Math.round(h*this.dpr);
    this.op.alMedir?.(this);this.pintar();
  }
  textura(img,id){
    const gl=this.gl;if(id!==this.escena)return;
    if(this.tx)gl.deleteTexture(this.tx);this.tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.tx);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    this.lista=true;this.caja.classList.add("lista");this.pintar();
  }
  async cargar(id,fina=true){
    if(!this.ok||(this.escena===id&&(this.fina||!fina)))return;
    const nueva=this.escena!==id;this.escena=id;this.fina=fina;
    const pone=async w=>{const i=new Image();i.src=`fotos/${id}-${w}.jpg`;await i.decode();this.textura(i,id)};
    try{
      if(nueva)await pone(1024);
      const grande=matchMedia("(min-width:900px) and (pointer:fine)").matches&&this.max>=6144;
      if(this.max>=4096)await pone(fina&&grande?6144:4096);
    }catch(e){if(!this.lista)this.caja.classList.add("sin-visor")}
  }
  pedir(){if(!this.raf&&this.ok)this.raf=requestAnimationFrame(t=>this.cuadro(t))}
  cuadro(t){
    this.raf=0;const dt=Math.min(.05,(t-(this.t0||t))/1000);this.t0=t;let sigue=false;const c=this.c;
    if(this.va){
      const v=this.va,x=Math.min(1,(v.t+=dt)/v.dur),e=suave(x);
      for(const k in v.a)c[k]=k==="R"?Math.exp(Math.log(v.de.R)*(1-e)+Math.log(v.a.R)*e):v.de[k]+(v.a[k]-v.de[k])*e;
      if(x>=1){this.va=null;v.fin?.()}else sigue=true;
    }else if(this.vel&&!this.drag){
      c.yaw+=this.vel[0]*dt;c.pitch+=this.vel[1]*dt;this.vel=this.vel.map(v=>v*Math.exp(-dt*4));
      if(Math.hypot(...this.vel)<.6)this.vel=null;sigue=true;
    }else if(this.giro&&!this.drag&&!quieto){c.yaw+=this.giro*dt;sigue=true}
    if(this.zt){const q=Math.log(this.zt/this.zoom);if(Math.abs(q)<.004){this.zoom=this.zt;this.zt=0}else{this.zoom*=Math.exp(q*(1-Math.exp(-dt*11)));sigue=true}}
    this.pintar();
    if((sigue||this.drag)&&this.visible&&!document.hidden)this.pedir();else this.t0=0;
  }
  pintar(){
    const c=this.c,gl=this.gl;if(!this.ok||!this.lista||!this.w)return;
    if(!c.d&&!this.va)c.pitch=Math.max(-72,Math.min(35,c.pitch));
    const R=this.Rv=c.R*(c.d?1:this.zoom),p=this.dpr,u=this.u;
    gl.viewport(0,0,this.cv.width,this.cv.height);
    gl.uniform2f(u.res,this.cv.width,this.cv.height);gl.uniform2f(u.off,c.ox*p,-c.oy*p);
    gl.uniform1f(u.yaw,rad(((c.yaw%360)+360)%360));gl.uniform1f(u.pitch,rad(c.pitch));gl.uniform1f(u.R,R);gl.uniform1f(u.d,c.d);
    gl.drawArrays(gl.TRIANGLES,0,3);this.op.alPintar?.(this);
  }
  /* mueve la cámara; el giro va siempre por el lado corto */
  ir(a,dur=1.6,fin){
    if(!this.ok)return;const c=this.c;
    if(!c.d&&this.zoom!==1){c.R*=this.zoom;this.zoom=1}
    if("yaw" in a){a={...a};a.yaw=c.yaw+((a.yaw-c.yaw+540)%360+360)%360-180}
    this.vel=null;this.zt=0;this.op.alAcercar?.(true,true);
    if(quieto){Object.assign(c,a);fin?.();this.pintar();return}
    this.va={de:{...c},a,dur,t:0,fin};this.pedir();
  }
  /* límites de acercamiento: .2 es muy cerca, 1.1 es bien abierto */
  limite(z){const b=this.c.R;return Math.max(.2/b,Math.min(1.1/b,z))}
  acercar(f,lento){
    if(this.c.d||!this.ok)return;const z=this.limite((this.zt||this.zoom)*f);
    if(lento&&!quieto){this.zt=z;this.pedir()}else{this.zt=0;this.zoom=z;this.pintar()}
    this.op.alAcercar?.(this.limite(z*.97)<z*.99,this.limite(z*1.03)>z*1.01);
  }
  /* dirección (x,y,z) del mundo a píxeles de la caja; null si queda detrás */
  punto(x,y,z){
    const c=this.c,a=rad(c.yaw),p=rad(c.pitch),X=x*Math.cos(a)-z*Math.sin(a),Z=x*Math.sin(a)+z*Math.cos(a);
    const Y=y*Math.cos(p)-Z*Math.sin(p),W=y*Math.sin(p)+Z*Math.cos(p);if(W<8)return null;
    const f=this.h/2/this.Rv;return[this.w/2+c.ox+f*X/W,this.h/2+c.oy-f*Y/W];
  }
  gestos(){
    const P=new Map(),el=this.caja;let dist=0;
    const sobre=e=>e.target.closest("button,a,select,.encima");
    el.addEventListener("pointerdown",e=>{
      if(sobre(e)||(e.button&&e.pointerType==="mouse"))return;
      P.set(e.pointerId,[e.clientX,e.clientY]);this.mov=0;this.drag=true;this.vel=null;if(this.va&&!this.c.d)this.va=null;
      this.toca=e.target;el.classList.add("agarrado");el.focus?.({preventScroll:true});
      if(e.pointerType==="mouse")el.setPointerCapture(e.pointerId);this.pedir();
    });
    el.addEventListener("pointermove",e=>{
      const a=P.get(e.pointerId);if(!a)return;const dx=e.clientX-a[0],dy=e.clientY-a[1];a[0]=e.clientX;a[1]=e.clientY;
      if(P.size===2){const[q,r]=[...P.values()],n=Math.hypot(q[0]-r[0],q[1]-r[1]);if(dist)this.acercar(dist/n);dist=n;this.mov=99;return}
      this.mov+=Math.abs(dx)+Math.abs(dy);const c=this.c;if(this.va)return;
      const g=c.d?.35:2*this.Rv/this.h*180/Math.PI,m=[-dx*g,c.d?0:dy*g];
      if(e.pointerType!=="mouse"&&!this.libre)m[1]=0;
      c.yaw+=m[0];c.pitch+=m[1];const n=performance.now(),s=Math.max(8,n-(this.tm||n-16))/1000;this.tm=n;this.vel=[m[0]/s*.6,m[1]/s*.6].map(v=>Math.max(-160,Math.min(160,v)));
    });
    const fin=e=>{
      if(!P.delete(e.pointerId))return;dist=0;if(P.size)return;this.drag=false;el.classList.remove("agarrado");
      if(performance.now()-(this.tm||0)>90||quieto)this.vel=null;
      if(e.type==="pointerup"&&this.mov<8)this.op.alTocar?.(this.toca);this.pedir();
    };
    el.addEventListener("pointerup",fin);el.addEventListener("pointercancel",fin);
    el.addEventListener("wheel",e=>{if(!this.libre&&!e.ctrlKey)return;e.preventDefault();this.acercar(Math.exp(e.deltaY*.0012))},{passive:false});
    el.addEventListener("keydown",e=>{
      if(e.target!==el)return;const k={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];
      if(k&&!this.c.d){e.preventDefault();this.c.yaw+=k[0];this.c.pitch+=k[1];this.pintar()}
      else if(e.key==="+"||e.key==="-"){this.acercar(e.key==="+"?.85:1.18)}
    });
  }
};
})();
