(function(){
const $=s=>document.querySelector(s),TEL="5493804985423";
const wa=t=>`https://wa.me/${TEL}?text=${encodeURIComponent(t)}`;
document.querySelectorAll("a[data-wa]").forEach(a=>{a.href=wa(a.dataset.wa);a.target="_blank";a.rel="noopener"});

/* menú en celular y tablet vertical */
{
  const b=$("#abrir-menu"),m=$("#menu"),pon=si=>{m.classList.toggle("abierto",si);b.setAttribute("aria-expanded",si);b.setAttribute("aria-label",si?"Cerrar menú":"Abrir menú")};
  b.onclick=()=>pon(!m.classList.contains("abierto"));
  m.addEventListener("click",e=>{if(e.target.closest("a"))pon(false)});
  addEventListener("pointerdown",e=>{if(!e.target.closest("nav"))pon(false)});
  addEventListener("keydown",e=>{if(e.key==="Escape"&&m.classList.contains("abierto")){pon(false);b.focus()}});
}

/* Brújula. NORTE es el rumbo real del centro de cada panorámica, en grados desde el norte.
   Sale de comparar el perfil de las montañas de la foto con un modelo de elevación (SRTM) visto
   desde el GPS del dron; en las dos fotos que guardan el rumbo del dron coincide con error de 1°. */
const NORTE={cerro:199,olivares:90,estacion:186};
const brujula=(caja,alNorte)=>{
  const b=document.createElement("button");b.type="button";b.className="brujula encima";b.title="Mirar al norte";
  b.innerHTML=`<svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48" fill="#1D2B36" fill-opacity=".9"/><g class="rosa">${Array.from({length:24},(_,i)=>`<path d="M0 -44V${i%6?-39:-36}" transform="rotate(${i*15})" stroke="#fff" stroke-opacity="${i%6?.45:.9}" stroke-width="2"/>`).join("")}<path d="M0 -19L6.5 0H-6.5Z" fill="#E8C21A"/><path d="M0 19L6.5 0H-6.5Z" fill="#fff"/>${["N","E","S","O"].map((l,i)=>`<g transform="rotate(${i*90}) translate(0 -27)"><text text-anchor="middle" dominant-baseline="central" fill="${i?"#fff":"#E8C21A"}">${l}</text></g>`).join("")}</g><path d="M0 -50L6 -41H-6Z" fill="#E8C21A" stroke="#1D2B36" stroke-width="1.5"/></svg>`;
  b.onclick=alNorte;caja.append(b);
  const r=b.querySelector(".rosa"),t=[...r.querySelectorAll("text")],P=["norte","noreste","este","sureste","sur","suroeste","oeste","noroeste"];
  return h=>{h=((h%360)+360)%360;r.setAttribute("transform",`rotate(${(-h).toFixed(1)})`);t.forEach((x,i)=>x.setAttribute("transform",`rotate(${(h-i*90).toFixed(1)})`));b.setAttribute("aria-label",`Brújula: mirando al ${P[Math.round(h/45)%8]}. Tocar para mirar al norte`)};
};
const conBrujula=(caja,v)=>{const pon=brujula(caja,()=>v.ir({yaw:-NORTE[v.escena]},1.4)),antes=v.op.alPintar;v.op.alPintar=x=>{antes?.(x);pon(x.c.yaw+NORTE[x.escena])}};

/* carga cada visor recién cuando se acerca a la pantalla */
const alLlegar=(el,f)=>{const o=new IntersectionObserver(e=>{if(e.some(x=>x.isIntersecting)){o.disconnect();f()}},{rootMargin:"500px"});o.observe(el)};
const mandos=(caja,v,marco=caja)=>{
  const d=document.createElement("div");d.className="mandos encima";
  const b=(i,t,f)=>{const x=document.createElement("button");x.type="button";x.setAttribute("aria-label",t);x.title=t;x.innerHTML=`<svg><use href="#${i}"/></svg>`;x.onclick=f;d.append(x);return x};
  const bm=b("mas","Acercar",()=>v.acercar(.72,true)),bn=b("menos","Alejar",()=>v.acercar(1.39,true));
  v.op.alAcercar=(mas,menos)=>{bm.setAttribute("aria-disabled",!mas);bn.setAttribute("aria-disabled",!menos)};
  const g=b("grande","Ver en pantalla completa",()=>llenar(!marco.classList.contains("llena")));
  const llenar=si=>{marco.classList.toggle("llena",si);v.libre=si;document.body.classList.toggle("fijo",si);const t=si?"Salir de pantalla completa":"Ver en pantalla completa";g.querySelector("use").setAttribute("href",si?"#cerrar":"#grande");g.title=t;g.setAttribute("aria-label",t)};
  addEventListener("keydown",e=>{if(e.key==="Escape"&&marco.classList.contains("llena"))llenar(false)});
  caja.append(d);
};

/* ---------- portada: planeta que se abre ---------- */
{
  const caja=$("#inicio");let adentro=false,yaw0=0;
  const planeta=v=>{const m=innerWidth<=820,r=m?Math.min(v.w*.37,v.h*.23):Math.min(v.h*.36,v.w*.235);
    return{R:v.h/r,d:1,pitch:-90,ox:m?0:v.w*.21,oy:m?v.h*.23:0}};
  const v=new Visor(caja,{camara:{yaw:150,pitch:-90,d:1,R:3},giro:5,guardar:location.hash==="#captura",alMedir:v=>{if(!adentro&&!v.va)Object.assign(v.c,planeta(v));else if(adentro&&!v.va)v.c.R=v.base()}});
  if(location.hash==="#captura")window.V1=v;
  if(v.ok){
    conBrujula(caja,v);v.cargar("estacion",false);
    const e=$("#entrar"),s=$("#salir");
    const entrar=()=>{if(adentro)return;adentro=true;v.giro=0;v.libre=false;caja.classList.add("adentro");v.cargar("estacion",true);
      v.ir({yaw:-118,pitch:-13,R:v.base(),d:0,ox:0,oy:0},2.6,()=>{v.giro=2;s.hidden=false;s.focus({preventScroll:true})})};
    e.onclick=entrar;
    s.onclick=()=>{s.hidden=true;v.giro=0;v.ir({...planeta(v),yaw:v.c.yaw+40},2.2,()=>{adentro=false;caja.classList.remove("adentro");v.giro=5;Object.assign(v.c,planeta(v));v.pedir();e.focus({preventScroll:true})})};
  }else $("#entrar").hidden=true;
}

/* ---------- loteo de muestra ---------- */
/* Plano del suelo en metros: "a" sigue el rumbo HD y "b" va hacia la derecha; ALT es la altura del dron. */
{
  const caja=$("#visor-lotes"),svg=$("#lotes"),NS="http://www.w3.org/2000/svg",HD=190*Math.PI/180,ALT=66;
  const filas=[[78,108],[108,138],[150,180],[180,210],[222,252],[252,282]],vendidos=new Set([3,8,14,17,22,27,31,36,41,45]);
  const L=[];filas.forEach(f=>{for(let j=0;j<8;j++)L.push({n:L.length+1,a:f,b:[-29-15*j,-14-15*j]})});
  const nodo=(t,p,c)=>{const e=document.createElementNS(NS,t);if(c)e.setAttribute("class",c);p.append(e);return e};
  const suelo=nodo("polygon",svg,"suelo");
  [...L].reverse().forEach(l=>{l.g=nodo("g",svg,vendidos.has(l.n)?"vendido":"");l.g.dataset.n=l.n;l.p=nodo("polygon",l.g);l.t=nodo("text",l.g);l.t.setAttribute("y","3");l.t.textContent=l.n});
  let v,sel=20,solo=false;
  const m=(a,b)=>v.punto(a*Math.sin(HD)+b*Math.cos(HD),-ALT,a*Math.cos(HD)-b*Math.sin(HD));
  const poli=(e,q)=>{const p=q.map(x=>m(...x));if(p.some(x=>!x)){e.setAttribute("points","");return false}e.setAttribute("points",p.map(x=>x[0].toFixed(1)+","+x[1].toFixed(1)).join(" "));return true};
  const pintar=()=>{
    poli(suelo,[[66,-2],[294,-2],[294,-146],[66,-146]]);
    for(const l of L){const[a0,a1]=l.a,[b0,b1]=l.b,g=.6,ok=poli(l.p,[[a0+g,b0+g],[a1-g,b0+g],[a1-g,b1-g],[a0+g,b1-g]]);l.t.style.display=ok?"":"none";if(!ok)continue;
      const ca=(a0+a1)/2,cb=(b0+b1)/2,o=m(ca,cb),x=m(ca,cb+1),y=m(ca+1,cb);
      l.t.setAttribute("transform",`matrix(${[x[0]-o[0],x[1]-o[1],o[0]-y[0],o[1]-y[1],...o].map(z=>z.toFixed(3)).join(" ")})`)}
  };
  const elegir=n=>{
    sel=n;const no=vendidos.has(n);L.forEach(l=>l.g.classList.toggle("elegido",l.n===n));
    $("#l-nombre").textContent="Lote "+n;const e=$("#l-estado");e.textContent=no?"Vendido":"Disponible";e.classList.toggle("no",no);
    $("#l-cuenta").textContent=`${L.length-vendidos.size} de ${L.length} disponibles`;
  };
  const paso=d=>{let n=sel;do n=(n-1+d+L.length)%L.length+1;while(solo&&vendidos.has(n));elegir(n)};
  $("#l-ant").onclick=()=>paso(-1);$("#l-sig").onclick=()=>paso(1);
  $("#l-solo").onchange=e=>{solo=e.target.checked;svg.classList.toggle("solo",solo);if(solo&&vendidos.has(sel))paso(1)};
  const w=$("#l-wa");w.href=wa("Hola, vi el loteo de muestra y quiero algo así para mi loteo.");w.target="_blank";w.rel="noopener";
  elegir(20);
  alLlegar(caja,()=>{
    v=new Visor(caja,{guardar:location.hash==="#captura",camara:{yaw:innerWidth>820?170:171,pitch:innerWidth>820?-21:-22},alMedir:x=>{x.c.R=x.base();x.c.ox=innerWidth>820?-x.w*.16:0},alPintar:x=>{v=x;pintar()},alTocar:t=>{const g=t.closest?.("g[data-n]");if(g)elegir(+g.dataset.n)}});
    if(v.ok){mandos(caja,v,caja.parentElement);conBrujula(caja,v);v.cargar("estacion")}
  });
}

/* ---------- recorridos ---------- */
{
  const caja=$("#visor-usos"),bs=[...document.querySelectorAll("[data-uso]")];
  const U=[["cerro",62,-9,"Al pie del cerro, Villa Mazán"],["olivares",34,-12,"Entre olivares, Villa Mazán"],["estacion",-118,-14,"Estación Mazán"]];
  let v;
  const ver=async i=>{
    const[id,yaw,pitch,t]=U[i];bs.forEach((b,j)=>b.setAttribute("aria-pressed",j===i));$("#u-lugar").textContent=t;
    if(!v?.ok){caja.style.backgroundImage=`url(${bs[i].querySelector("img").getAttribute("src")})`;return}
    v.giro=0;v.va=null;v.vel=null;const cambio=v.escena!==id;const c=v.cargar(id);
    if(cambio){v.zoom=1;Object.assign(v.c,{yaw:yaw-28,pitch,R:v.base()})}
    v.ir({yaw,pitch,R:v.base()},1.8,()=>{v.giro=1.2;v.pedir()});await c;
  };
  bs.forEach((b,i)=>b.onclick=()=>{ver(i);const r=caja.getBoundingClientRect();if(r.top<62||r.top>innerHeight*.6)caja.scrollIntoView({block:"center"})});
  alLlegar(caja,()=>{v=new Visor(caja,{guardar:location.hash==="#captura",camara:{yaw:34,pitch:-9},alMedir:x=>{if(!x.va)x.c.R=x.base()}});if(v.ok){mandos(caja,v);conBrujula(caja,v)}ver(0);if(location.hash==="#captura")window.V3=v});
}

/* ---------- informes: foto, relieve y modelo 3D ---------- */
{
  const c=$("#comparar"),r=$("#corte"),caja=$("#caja3d"),av=$("#carga3d"),pie=$("#pie-plano"),bm=$("#m-mapa"),b3=$("#m-3d"),txt=pie.textContent;
  r.oninput=()=>c.style.setProperty("--x",r.value+"%");
  let pedido=false,pinta=()=>{};
  const modelo=async()=>{
    pedido=true;av.textContent="Cargando el modelo 3D…";let gl;
    try{
      const[T,{GLTFLoader},{OrbitControls}]=await Promise.all([import("./lib/three.module.min.js"),import("./lib/GLTFLoader.js"),import("./lib/OrbitControls.js")]);
      gl=new T.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(devicePixelRatio,2));
      const g=await new GLTFLoader().loadAsync("tajamar/modelo.json",e=>{av.textContent=`Cargando el modelo 3D: ${(e.loaded/1e6).toFixed(1).replace(".",",")} MB de 14,4`});
      const s=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.5,2000),luz=new T.DirectionalLight(0xffffff,1.1);
      luz.position.set(-50,80,40);s.add(new T.HemisphereLight(0xffffff,0x8a8a8a,2.2),luz,g.scene);cam.position.set(-70,93,133);
      caja.append(gl.domElement);
      const o=new OrbitControls(cam,gl.domElement);o.target.set(0,2,0);o.maxPolarAngle=Math.PI*.47;o.minDistance=20;o.maxDistance=260;o.enableZoom=matchMedia("(pointer:coarse)").matches;o.enablePan=false;
      pinta=()=>{const w=caja.clientWidth,h=caja.clientHeight;if(!w)return;gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();gl.render(s,cam)};
      /* el modelo está en UTM: x es el este y -z el norte (el norte de cuadrícula difiere 1° del geográfico) */
      const rumbo=()=>Math.atan2(o.target.x-cam.position.x,cam.position.z-o.target.z)*180/Math.PI;
      const marca=brujula(caja,()=>{const x=cam.position.x-o.target.x,z=cam.position.z-o.target.z,r=Math.hypot(x,z),a0=Math.atan2(x,z),t0=performance.now(),d=matchMedia("(prefers-reduced-motion: reduce)").matches?1:900;
        const paso=t=>{const k=Math.max(0,Math.min(1,(t-t0)/d)),a=a0*(1-k*k*(3-2*k));cam.position.x=o.target.x+Math.sin(a)*r;cam.position.z=o.target.z+Math.cos(a)*r;o.update();if(k<1)requestAnimationFrame(paso)};requestAnimationFrame(paso)});
      const antes=pinta;pinta=()=>{antes();marca(rumbo())};
      o.addEventListener("change",()=>{gl.render(s,cam);marca(rumbo())});new ResizeObserver(()=>pinta()).observe(caja);o.update();pinta();av.textContent="";caja.dataset.listo=1;
    }catch(e){console.error(e);gl?.dispose();pedido=false;av.textContent="No se pudo cargar el modelo 3D. Probá de nuevo tocando el botón."}
  };
  const ver=d3=>{c.hidden=d3;caja.hidden=!d3;bm.setAttribute("aria-pressed",!d3);b3.setAttribute("aria-pressed",d3);pie.textContent=d3?"Arrastrá para girarlo. Los árboles y algunos techos se ven derretidos porque el relieve es preliminar.":txt;if(d3)pedido?pinta():modelo()};
  bm.onclick=()=>ver(false);b3.onclick=()=>ver(true);
}

/* ---------- curvas de nivel, como en la bitácora ---------- */
{
  let h="";[[210,150,34,12,.7],[1190,520,36,13,2.1]].forEach(([x,y,r,n,f])=>{for(let i=1;i<=n;i++){let d="";for(let a=0;a<=96;a++){const t=a/96*Math.PI*2,k=1+.13*Math.sin(3*t+f+i*.35)+.07*Math.sin(5*t-f*i*.2)+.04*Math.cos(7*t+i);d+=(a?"L":"M")+(x+Math.cos(t)*r*i*k*1.15).toFixed(1)+" "+(y+Math.sin(t)*r*i*k*.85).toFixed(1)}h+=`<path d="${d}Z"${i%4?"":' class="m"'}/>`}});
  $("#curvas").innerHTML=h;
  const r=$(".ruta"),o=new IntersectionObserver(e=>{if(e[0].isIntersecting){r.classList.add("anda");o.disconnect()}},{threshold:.4});o.observe(r);
}
})();
