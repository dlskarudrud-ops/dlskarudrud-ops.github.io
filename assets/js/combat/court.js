// A moonlit training court. The carved stone and the far ridgeline remain
// separate from the rig so a turn of the camera preserves parallax.
export function createCourt(T,scene) {
  const tau=Math.PI*2,{sin,cos}=Math;
  let seed=27112;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function map(w,h,paint){
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    paint(c.getContext("2d"),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }
  function plane(tex,w,h,depth,opacity=1) {
    const mat=new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false});
    const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    m.position.set(0,.004,depth);
    m.rotation.x=-Math.PI/2;
    scene.add(m);
    return m;
  }
  scene.background=map(1800,1125,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h);
    for(const [u,c] of [[0,"#0d1022"],[.38,"#303459"],[.69,"#655c85"],[1,"#24253d"]])g.addColorStop(u,c);
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const moon=ctx.createRadialGradient(246,209,0,246,209,460);
    for(const [p,c] of [[0,"#e7dfff"],[.19,"#a69cec"],[.36,"#837dcc60"],[1,"#7771aa00"]])moon.addColorStop(p,c);
    ctx.fillStyle=moon;ctx.fillRect(0,0,w,h);
    for(let i=0;i<580;i++){
      ctx.fillStyle="rgba(204,212,255,"+rand()*.8+")";
      ctx.fillRect(rand()*w,rand()*570,1+rand()*2,1.6);
    }
    ctx.beginPath();ctx.arc(246,209,84,0,tau);
    ctx.fillStyle="#eeeaffbf";ctx.fill();
    for(let row=0;row<5;row++){
      const y=560+row*79;
      ctx.fillStyle=["#555482","#47476e","#35385e","#212843","#191f38"][row];
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w;x+=5) {
        const f=x*.008+row*4.5;
        ctx.lineTo(x,y+106*sin(f)+68*cos(2.48*f)+16*sin(7.1*f)-rand()*16);
      }
      ctx.lineTo(w,h);ctx.fill();
      for(let j=0;j<16;j++){
        const x=rand()*w,cy=y+rand()*135-100;
        const fog=ctx.createRadialGradient(x,cy,0,x,cy,250);
        fog.addColorStop(0,"#cec5ff28");fog.addColorStop(1,"#aca4ed00");
        ctx.save();ctx.translate(x,cy);ctx.scale(1,.075+rand()*.17);ctx.translate(-x,-cy);
        ctx.fillStyle=fog;ctx.fillRect(x-250,cy-250,500,500);ctx.restore();
      }
    }
    // Tiered roofs in the middle distance.
    function pavilion(x,y,s,levels){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      ctx.fillStyle="#171a31";
      ctx.fillRect(-36,0,72,720);
      for(let i=0;i<levels;i++) {
        ctx.save();ctx.translate(0,-52*i);ctx.scale(1-i*.11,1);
        ctx.fillStyle="#26253f";ctx.fillRect(-42,-15,84,60);
        ctx.fillStyle="#ffd9a888";
        for(let j=-3;j<=3;j++)ctx.fillRect(10*j-2,11,4,12);
        ctx.fillStyle="#14182e";ctx.beginPath();ctx.moveTo(-101,-7);
        ctx.quadraticCurveTo(-60,4,0,-43);ctx.quadraticCurveTo(57,3,101,-7);
        ctx.quadraticCurveTo(77,9,0,6);ctx.quadraticCurveTo(-84,9,-101,-7);ctx.fill();
        ctx.restore();
      }
      ctx.fillRect(-2,-52*levels-46,4,58);
      ctx.restore();
    }
    pavilion(80,466,1.7,4);pavilion(1650,464,1.23,5);pavilion(1450,557,.67,3);
    const edge=ctx.createRadialGradient(930,524,330,930,524,1000);
    edge.addColorStop(0,"#0a0d2200");edge.addColorStop(1,"#090917ae");
    ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
  });
  const floor=map(1536,1536,(c,w,h)=>{
    const fog=c.createRadialGradient(w/2,h/2,40,w/2,h/2,754);
    for(const [p,t] of [[0,"#373853"],[.43,"#242740"],[.83,"#11152b"],[1,"#10122200"]]) fog.addColorStop(p,t);
    c.fillStyle=fog;c.fillRect(0,0,w,h);
    c.translate(768,768);
    for(const r of [123,136,255,361,372,380,435,569,573]) {
      c.strokeStyle=r===372?"#d5ab7259":"#938acf46";c.lineWidth=2;
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    }
    for(let i=0;i<32;i++){
      c.rotate(tau/32);c.strokeStyle="#aaa1dc42";
      c.beginPath();c.moveTo(0,136);c.lineTo(0,361);c.moveTo(0,380);c.lineTo(0,570);c.stroke();
      c.fillStyle="#cda9759e";c.beginPath();c.moveTo(0,342);c.lineTo(-6,367);
      c.lineTo(0,394);c.lineTo(6,367);c.fill();
    }
  });
  const stone=plane(floor,9,9,0);
  stone.position.y=-.005;
  const contact=map(256,256,c=>{
    const g=c.createRadialGradient(128,128,5,128,128,128);
    g.addColorStop(0,"#040317ed");g.addColorStop(.48,"#06041da1");g.addColorStop(1,"#07041d00");
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const shadow=plane(contact,1.36,.84,0);
  shadow.position.x=-.98;
  const enemyShade=plane(contact,1.2,.75,-.15);
  const target=new T.Group();scene.add(target);
  target.position.set(1.38,0,-.15);
  enemyShade.position.x=1.38;
  const dark=new T.MeshStandardMaterial({color:0x171329,roughness:.8,side:T.DoubleSide});
  const trim=new T.MeshStandardMaterial({color:0x423c61,metalness:.47,roughness:.45,side:T.DoubleSide});
  const slit=new T.MeshBasicMaterial({color:0xff7951});
  const ball=new T.SphereGeometry(1,28,18);
  function part(m,x,y,z,w,h,d,angle=0) {
    const o=new T.Mesh(ball,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=angle;
    target.add(o);return o;
  }
  const cloak=new T.LatheGeometry([[.328,.02],[.29,.24],[.188,.88],[.141,1.12],
    [.21,1.39],[.165,1.51],[.09,1.56],[.06,1.7]].map(([x,y])=>new T.Vector2(x,y)),48);
  const mantle=new T.Mesh(cloak,dark);target.add(mantle);
  const attr=cloak.attributes.position, rest=attr.array.slice();
  const hood=new T.Group();
  hood.position.set(-.04,1.625,.012);
  hood.rotation.y=-.77;
  target.add(hood);
  const cowl=new T.Mesh(new T.LatheGeometry([[.195,-.194],[.159,-.10],[.155,.042],
    [.131,.116],[.081,.163],[.044,.181],[0,.19]].map(([x,y])=>new T.Vector2(x,y)),52,.82,tau-1.64),dark);
  hood.add(cowl);
  const voidMat=new T.MeshBasicMaterial({color:0x09081a});
  const shade=new T.Mesh(ball,voidMat);
  shade.scale.set(.141,.177,.13);
  hood.add(shade);
  function line(p,m,r,points){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    p.add(new T.Mesh(new T.TubeGeometry(path,24,r,7,false),m));
  }
  const ornament=new T.MeshStandardMaterial({color:0x7b6790,metalness:.58,roughness:.38});
  for(const s of [-1,1]){
    const eye=new T.Mesh(ball,slit);
    eye.position.set(s*.056,-.008,.119);
    eye.scale.set(.034,.007,.012);
    eye.rotation.z=.32*s;
    hood.add(eye);
    line(hood,trim,.017,[[0,.17,.09],[s*.078,.117,.112],[s*.11,.05,.108],[s*.099,-.044,.115],[s*.154,-.18,.127]]);
    line(hood,ornament,.004,[[0,.17,.108],[s*.078,.117,.13],[s*.108,.05,.126],[s*.097,-.044,.134],[s*.154,-.18,.144]]);
    line(target,trim,.024,[[s*.19,1.5,.042],[s*.151,1.435,.139],[s*.04,1.385,.205],[-s*.146,1.455,.142]]);
    part(dark,s*.211,1.237,.006,.084,.239,.086,.28*s);
    for(let i=0;i<3;i++){
      const o=new T.Mesh(new T.LatheGeometry([[.116,.005],[.111,.036],[.079,.063],
        [.016,.081],[0,.084]].map(([x,y])=>new T.Vector2(x,y)),32),i===2?trim:dark);
      o.rotation.z=-s*.22;
      o.position.set(s*(.236-.018*i),1.317+.047*i,.012);
      o.scale.z=1.34;
      target.add(o);
    }
    part(dark,s*.274,.954,.041,.071,.166,.08,.025*s);
    part(trim,s*.27,1.034,.03,.074,.019,.082);
    part(dark,s*.27,.814,.065,.055,.092,.047);
    for(let j=0;j<4;j++)part(dark,s*(.233+.022*j),.754,.092,.014,.054-.004*j,.019,s*.093);
    line(target,trim,.008,[[s*.168,1.373,.13],[s*.069,1.15,.153],[s*.118,.665,.188],[s*.246,.09,.252]]);
  }
  const gem=new T.Mesh(new T.OctahedronGeometry(.043),ornament);
  gem.position.set(0,1.367,.216);gem.scale.y=1.6;target.add(gem);
  // Shredded hem and drifting strips make the dark silhouette readable
  // against the court, including when the camera is behind the target.
  const tails=[];
  for(let j=0;j<9;j++){
    const g=new T.PlaneGeometry(1,1,1,19), p=g.attributes.position;
    const tail=new T.Mesh(g,j%3===1?trim:dark);
    tail.frustumCulled=false;
    target.add(tail);tails.push(g);
  }
  const motes=new T.BufferGeometry();
  const specks=[];
  for(let i=0;i<110;i++) specks.push(rand()*5-2.5,rand()*2.8,-.5-rand()*2);
  motes.setAttribute("position",new T.Float32BufferAttribute(specks,3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xddceff,transparent:true,opacity:.45,size:.009}));
  scene.add(dust);
  return (time,hitAge,show,death)=>{
    target.visible=enemyShade.visible=show>.002;
    target.scale.set(show,1,show);
    enemyShade.material.opacity=show;
    shadow.scale.x=1+.33*death;
    dust.position.y=.08*sin(time*.98);
    dust.position.x=.16*cos(.42*time);
    const hit=hitAge<0?0:Math.exp(-5*hitAge);
    target.rotation.z=-.065*hit+.009*sin(2.7*time);
    dark.emissive.setRGB(.28*hit,.17*hit,.58*hit);
    if(!target.visible)return;
    tails.forEach((g,i)=>{
      const p=g.attributes.position;
      const a=i*2.39996;
      for(let k=0;k<=19;k++){
        const t=k/19, w=.064*(1-t*t);
        const v=.18+.157*t*t;
        const wave=sin(time*2.5+6*t+a);
        const x=v*sin(a)+t*t*(.23+.094*wave+.054*sin(i*5));
        const y=1.45-(1.28+.123*sin(3*i))*t+.087*t*t*wave;
        const z=v*cos(a)+t*t*.137*cos(a+t*4+time*2);
        p.setXYZ(k*2,x-w*cos(a),y+.03*t,z+w*sin(a));
        p.setXYZ(k*2+1,x+w*cos(a),y-.03*t,z-w*sin(a));
      }
      p.needsUpdate=true;
      g.computeVertexNormals();
    });
    for(let i=0;i<rest.length;i+=3){
      const y=rest[i+1], a=Math.atan2(rest[i],rest[i+2]);
      const u=1+(.022+.067*Math.max(0,1-y))*sin(11*a+2*y+.39*sin(time*3));
      attr.array[i]=rest[i]*u+.15*Math.max(0,1-y)**2*(1+.24*sin(time*3+a));
      attr.array[i+2]=rest[i+2]*u;
    }
    attr.needsUpdate=true;
  };
}
