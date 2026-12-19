// Facial features follow the UVs of the cheek, jaw and nose. Repaint only
// on an expression change; the rig and long hair move independently of it.
function expression(T) {
  const canvas=document.createElement("canvas");
  canvas.width=512;
  canvas.height=512;
  const c=canvas.getContext("2d");
  c.translate(256,0);
  c.scale(1,.8);
  c.lineCap="round";
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  function shape(d,color,thickness=0) {
    const p=new Path2D(d);
    if(thickness) {
      c.strokeStyle=color;
      c.lineWidth=thickness;
      c.stroke(p);
    } else {
      c.fillStyle=color;
      c.fill(p);
    }
  }
  function oval(x,y,w,h,color) {
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
  }
  function gradient(x,y,endX,endY,colors) {
    const g=c.createLinearGradient(x,y,endX,endY);
    for(const [k,v] of colors)g.addColorStop(k,v);
    return g;
  }
  const base=gradient(0,170,0,640,[[0,"#b06477"],[.30,"#f9c3ae"],[.5,"#fff0da"],[.78,"#fff3e2"],[.94,"#ffdfcb"],[1,"#eaab9d"]]);
  const rim=gradient(66,0,229,0,[[0,"#ef739000"],[1,"#d55879aa"]]);
  const violet=gradient(0,342,0,424,[[0,"#191431"],[.38,"#433563"],[.75,"#8b6ac7"],[.94,"#e8bded"],[1,"#fff4d6"]]);
  const blush=c.createRadialGradient(0,0,0,0,0,75);
  blush.addColorStop(0,"#ff778d84");
  blush.addColorStop(1,"#ff728400");
  const ink="#251629";
  let key=-1;
  function paint(blink,look,spell) {
    const lid=Math.round(6*blink),gaze=Math.round(look*8);
    const pose=(lid*20+gaze+10)*2+Number(spell);
    if(key===pose)return;
    key=pose;
    c.fillStyle=base;
    c.fillRect(-256,0,512,640);
    for (const sign of [-1,1]) {
      c.save();
      c.scale(sign,1);
      c.fillStyle=rim;
      c.fillRect(66,0,190,640);
      c.save();
      c.translate(109,434);
      c.scale(1,.48);
      oval(0,0,76,76,blush);
      c.restore();
      for(let k=0;k<4;k++)shape("M"+(88+11*k)+" 447l7 -11","#da7884a8",2);
      oval(115,430,6,2.7,"#fff6f0");
      c.save();
      c.translate(0,spell?6:-4);
      shape("M32 322 Q76 285 127 301 Q73 296 46 324Z","#745473");
      c.restore();
      const x=67+sign*gaze;
      const drop=lid/6;
      if(lid<6){
        c.save();
        const top=338+drop*88;
        const end=353+drop*35;
        const d="M25 398 Q50 "+top+" 114 "+end+" Q100 430 58 419 Q40 416 25 398";
        c.clip(new Path2D(d));
        c.fillStyle="#fffafb";
        c.fillRect(10,330,105,107);
        shape("M22 394 Q54 348 122 381 V317 H22Z","#c4bbd6");
        oval(x,376,32,47,"#271a41");
        oval(x,376,28,43,violet);
        oval(x,370,12,32,"#241638");
        shape("M"+(x-22)+" 390 q18 24 44 -2 q-19 46 -44 2","#f0acce");
        oval(x,404,7,3,"#fff6d1");
        oval(x-13*sign,367,9.5,10,"#fff");
        oval(x+18*sign,392,4.5,5,"#fff");
        oval(x+13*sign,378,3,3,"#98d7ff");
        c.restore();
        shape("M33 354 Q68 313 119 337 Q72 322 33 354","#bc7e86");
        shape("M24 398Q48 "+(top-25)+" 100 "+(end-12)+"L139 "+(end-31)+
          "L123 "+(end-6)+"L136 "+(end-11)+"L111 "+(end+16)+"Q53 "+(top-5)+" 24 398",ink);
        shape("M102 "+end+"l18 -32 -6 28Z",ink);
        shape("M40 412 Q78 435 103 391 Q90 434 40 412","#723b52");
      }else{
        shape("M25 394 Q78 420 114 374 L142 362 L128 385 L139 384 Q86 433 25 394",ink);
        shape("M58 408 Q99 414 113 393","#c17279",2);
      }
      c.restore();
    }
    shape("M-5 457L-3 466L3 470","#de907b",2.4);
    oval(2,454,4,6,"#fffdfa");
    shape(spell?"M-27 517 Q0 509 27 517 Q0 531 -27 517":"M-29 510 Q0 527 28 507 Q1 536 -29 510","#942f46");
    oval(0,530,13,3,"#ea9197");
    oval(-3,529,6,2,"#fff3dc");
    texture.needsUpdate=true;
  }
  paint(0,0,false);
  return {texture,paint};
}

export function createPortrait(T) {
  const {sin,cos,PI,exp}=Math,tau=PI*2;
  const V=T.Vector3;
  const root=new T.Group();
  root.name="Jade pin";
  const face=expression(T);
  // Vertical cross-sections, interpolated through the mandible, nose and brow.
  const sections=[
    [0,.0003,.002,.080],[.007,.024,.027,.059],[.021,.047,.048,.042],
    [.045,.075,.074,.021],[.077,.094,.091,.009],[.107,.10,.095,.002],
    [.136,.102,.105,-.004],[.176,.106,.108,-.005],[.204,.101,.099,-.005],
    [.243,.067,.071,-.009],[.259,.003,.002,-.007]
  ];
  const profile=new T.CatmullRomCurve3(sections.map(([y,w,d])=>new V(w,y,d)),false,"catmullrom");
  const shift=new T.CatmullRomCurve3(sections.map(([y,,,z])=>new V(0,y,z)),false,"catmullrom");
  const head=new T.PlaneGeometry(1,1,64,62);
  const {position,uv}=head.attributes;
  for(let i=0;i<=62;i++) {
    const p=profile.getPoint(1-i/62);
    const off=shift.getPoint(1-i/62).z;
    for(let j=0;j<=64;j++) {
      const a=(j/64-.5)*tau,u=i*65+j;
      const bridge=.010*exp(-(((p.y-.075)/.012)**2))+.006*exp(-(((p.y-.09)/.03)**2));
      const nose=bridge*exp(-((a/.115)**2));
      const socket=.0025*exp(-(((p.y-.11)/.014)**2+((Math.abs(a)-.43)/.28)**2));
      position.setXYZ(u,p.x*sin(a),p.y,off+p.z*cos(a)+nose-socket);
      uv.setXY(u,.5+a/PI,p.y/.27);
    }
  }
  head.computeVertexNormals();
  root.add(new T.Mesh(head,new T.MeshBasicMaterial({map:face.texture})));

  // Smooth tapered locks. A fine line follows each edge and a band of
  // reflected light travels along the length of each lock rather than
  // across the entire head.
  const marble=new T.MeshBasicMaterial({vertexColors:true});
  const locks=new T.Group();
  root.add(locks);
  let pos=[],rgb=[],indices=[],weights=[];
  function vertex(p,c,weight=0) {
    pos.push(p.x,p.y,p.z);
    rgb.push(c.r,c.g,c.b);
    weights.push(weight);
  }
  function join(ring,n) {
    for(let i=0;i<n;i++){
      const a=ring+i,b=ring+(i+1)%n;
      indices.push(a-n,b-n,b,b,a,a-n);
    }
  }
  function flush(parent,material) {
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    geo.setAttribute("bend",new T.Float32BufferAttribute(weights,1));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    parent.add(mesh);
    pos=[];rgb=[];indices=[];weights=[];
    return mesh;
  }
  const outline=new T.Color(0x211933),shadow=new T.Color(0x443a69);
  const pale=new T.Color(0xe3e0ff),shine=new T.Color(0xfffaff);
  const lilac=new T.Color(0xa19bc8);
  const sq=x=>x*x;
  function lock(path,widths,axis=[1,0,0],depth=1,flow=false) {
    const curve=new T.CatmullRomCurve3(path.map(p=>new V(...p)));
    const across=new V(...axis).normalize();
    const count=flow?42:26,n=flow?14:18;
    const widthProfile=new T.CatmullRomCurve3(widths.map((w,i)=>new V(i,w,0)),false,"catmullrom");
    const seed=path[1][0]*130;
    const point=new V(),color=new T.Color();
    for(let j=0;j<=count;j++) {
      const t=j/count;
      const w=Math.max(.00004,widthProfile.getPoint(t).y);
      const center=curve.getPoint(t);
      const f=curve.getTangent(t);
      const normal=new V().crossVectors(f,across).normalize();
      const right=new V().crossVectors(normal,f);
      const ring=pos.length/3;
      for(let i=0;i<n;i++) {
        const a=tau*i/n,x=cos(a),z=sin(a);
        const p=point.copy(center).addScaledVector(right,x*w).addScaledVector(normal,z*w*(flow?.32:.38));
        const edge=Math.pow(Math.abs(x),22);
        const crown=flow?.33+.037*sin(seed):.43;
        const strand=.094*sin(11*x+seed+.58*sin(4*t))+.036*cos(i*3.1+seed);
        const light=T.MathUtils.clamp(depth*(.22+.53*z+.17*x+.13*p.y+strand),0,1);
        const c=color.copy(shadow).lerp(lilac,Math.min(1,light*1.42)).lerp(pale,Math.max(0,(light-.55)*2.2));
        const spec=exp(-sq((t-crown+.079*x)/(flow?.042:.039)));
        const spec2=exp(-sq((t-crown+.075*x-.074)/.013));
        c.lerp(shine,depth*(spec*.56+spec2*.31)*Math.max(z,0));
        if(flow)c.lerp(pale,.025+.035*sin(t*PI));
        if(!flow&&p.y>.15) c.lerp(shine,depth*.65*exp(-sq((p.y-.208-.006*cos(seed)-.012*x)/.008))*Math.max(z,0));
        c.lerp(outline,.85*edge);
        vertex(p,c,t);
      }
      if(j)join(ring,n);
    }
  }
  function ellipsoid(center,radii,tint,rotation=[0,0,0],n=16,m=12) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(...rotation));
    const origin=new V(...center);
    for(let j=0;j<=m;j++){
      const a=PI*(1-j/m),ring=pos.length/3;
      for(let i=0;i<n;i++) {
        const u=tau*i/n;
        const p=new V(sin(a)*sin(u),cos(a),sin(a)*cos(u));
        const c=new T.Color(tint).multiplyScalar(.79+.24*p.y+.15*p.z);
        p.set(p.x*radii[0],p.y*radii[1],p.z*radii[2]).applyQuaternion(q).add(origin);
        vertex(p,c);
      }
      if(j)join(ring,n);
    }
  }
  ellipsoid([0,.142,-.046],[.115,.119,.102],0x776d9a,[0,0,0],30,20);
  ellipsoid([0,.187,-.015],[.111,.087,.112],0xbdb6d9,[0,0,0],32,22);
  const gold=0xf4c682;
  for(const s of [-1,1]){
    ellipsoid([s*.099,.089,-.006],[.016,.029,.013],0xf5b9ab);
    ellipsoid([s*.109,.056,.017],[.006,.009,.006],gold);
    ellipsoid([s*.109,.032,.016],[.004,.02,.004],0xc69351);
    ellipsoid([s*.109,.011,.016],[.007,.013,.007],0xad86e3);
    lock([[0,.268,-.023],[s*.078,.248,-.048],[s*.114,.169,-.077],[s*.106,.088,-.091],[s*.146,-.052,-.13]],
      [.021,.052,.046,.036,0],[.7,0,-s*.71],.76);
    lock([[0,.27,-.022],[s*.074,.246,.021],[s*.11,.144,.006],[s*.11,.063,-.02],[s*.146,-.024,-.109]],
      [.02,.059,.036,.032,0],[.7,0,-s*.71],.85);
    lock([[s*.006,.265,.024],[s*.07,.214,.074],[s*.099,.134,.054],[s*.086,.055,.059],[s*.109,-.064,.09]],
      [.036,.036,.023,.012,0],[.72,0,-s*.69],1);
    lock([[s*.007,.267,.009],[s*.067,.23,.076],[s*.099,.161,.078],[s*.121,.107,.047],[s*.154,.089,.036]],
      [.018,.039,.026,.012,0],[.72,0,-s*.69],.92);
    lock([[s*.003,.265,-.038],[s*.039,.25,.063],[s*.053,.199,.106],[s*.075,.148,.091],[s*.119,.119,.066],[s*.143,.119,.036]],
      [.034,.041,.036,.022,.009,0],[.946,0,-s*.32],.99);
    lock([[s*.012,.257,.037],[s*.02,.209,.1],[s*.027,.161,.112],[s*.061,.122,.092]],
      [.016,.027,.018,0],[1,0,-s*.16],.94);
    lock([[s*.066,.184,.091],[s*.1,.141,.089],[s*.094,.087,.09],[s*.086,.043,.078],[s*.098,.007,.083]],
      [.009,.012,.008,.004,0],[.91,0,-s*.48],.9);
  }
  lock([[.004,.273,-.01],[-.034,.252,.077],[-.045,.206,.114],[-.058,.155,.11],[-.103,.119,.086],[-.139,.127,.06]],
    [.01,.034,.032,.018,.008,0],[.92,0,.31]);
  lock([[.005,.266,.035],[-.023,.235,.098],[-.036,.184,.125],[-.037,.155,.123],[-.051,.127,.117]],
    [.013,.021,.017,.009,0]);
  lock([[.023,.242,.082],[.011,.208,.111],[.006,.164,.116],[.016,.144,.116]],
    [.006,.01,.004,0]);
  // Coiled topknot, blossom comb, gilt pins and ribbons.
  ellipsoid([-.047,.264,-.069],[.059,.061,.054],0x8e82af);
  for(let j=0;j<6;j++) {
    const a=j*tau/6;
    const p=Array.from({length:6},(_,k)=>{
      const f=PI*k/5,b=a+.7*f;
      return [-.047+.06*sin(f)*cos(b),.258+.067*cos(f),-.063+.06*sin(f)*sin(b)];
    });
    lock(p,[.005,.026,.028,.028,.018,.002],[.4,0,1],.8);
  }
  ellipsoid([-.046,.255,.019],[.14,.004,.004],gold,[0,.29,.31]);
  ellipsoid([-.067,.25,.024],[.115,.004,.004],0xb68a50,[0,.12,.61]);
  ellipsoid([-.107,.249,.066],[.057,.018,.015],0x2c2052,[0,0,.78]);
  ellipsoid([-.119,.259,.068],[.022,.053,.011],0x271939,[0,0,.35]);
  ellipsoid([-.123,.28,.072],[.013,.033,.012],0xbf9157,[0,0,.35]);
  ellipsoid([-.124,.28,.078],[.01,.03,.009],0x644b99,[0,0,.35]);
  ellipsoid([-.122,.291,.088],[.0035,.009,.003],gold,[0,0,.35]);
  for(let j=0;j<3;j++) {
    const x=-.136+j*.03,y=.222+j*.031,z=.088-j*.014;
    const r=j===1?.027:.019;
    for(let k=0;k<6;k++) {
      const a=k*tau/6;
      ellipsoid([x+cos(a)*r*.62,y+sin(a)*r*.62,z],[r*.67,r*.39,.007],
        k%2===0?0xaa70db:0xe5c3ff,[0,0,a],10,8);
    }
    ellipsoid([x,y,z+.009],[r*.33,r*.33,.007],gold);
    ellipsoid([x,y,z+.015],[r*.19,r*.19,.004],0x8c503a);
    ellipsoid([x-.002,y+.001,z+.019],[.002,.002,.002],0xffebc2);
  }
  for(let j=0;j<7;j++)ellipsoid([-.143-.005*sin(j*.8),.203-j*.012,.064],[.0035,.005,.0035],gold,[0,0,0],8,6);
  ellipsoid([-.141,.114,.064],[.006,.016,.006],0xb477f2);
  lock([[-.132,.223,-.011],[-.142,.173,-.022],[-.162,.118,-.061],[-.204,.039,-.16]],
    [.008,.015,.014,0],[1,0,.35],.23);
  flush(root,marble);

  for(let i=0;i<22;i++) {
    const u=i/21,a=i*2.4,x=-.116+.232*u;
    const w=i%3===0?.011:.039+.011*cos(a);
    const length=1.22+.126*cos(a);
    const path=Array.from({length:15},(_,k)=>{
      const t=k/14;
      const rhythm=t*tau*1.23+a;
      const drift=sq(t)*(3-2*t);
      return [
        x*(.52+2.37*t)-.193*drift+.106*t*sin(rhythm)+.071*t*t*sin(rhythm*1.7),
        .167-length*t-.054*t*t*cos(rhythm*1.7),
        -.092-.335*t-.041*sin(PI*t)+.069*t*cos(rhythm)+.114*t*t*sin(a)
      ];
    });
    lock(path,[w*.3,w*.59,w,w*1.45,w*1.34,w*.92,w*.47,w*.11,0],
      [1,.09*sin(a),.74*cos(a)],.53+.37*(.5+.5*sin(a)),true);
  }
  for(const s of [-1,1]) {
    lock([[s*.079,.164,-.067],[s*.104,.05,-.107],[s*.168,-.132,-.228],
      [s*.209,-.235,-.343],[s*.248,-.349,-.416],[s*.241,-.501,-.478],
      [s*.206,-.676,-.442],[s*.31,-.805,-.397]],
      [.007,.012,.013,.011,.017,.013,.008,0],[.78,0,-s*.53],.86,true);
    lock([[s*.091,.163,-.069],[s*.109,.044,-.116],[s*.128,-.103,-.218],
      [s*.198,-.221,-.31],[s*.273,-.407,-.415],[s*.32,-.613,-.506]],
      [.005,.007,.005,.006,.006,0],[1,0,.47],.8,true);
  }
  const flow=marble.clone();
  const clock={value:0},gust={value:0},kneel={value:0};
  flow.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{clock,gust,kneel});
    shader.vertexShader="attribute float bend; uniform float clock,gust,kneel;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`
        vec3 transformed=position;
        float fall=smoothstep(0.08,1.26,bend);
        float wave=clock*2.45-5.6*bend+position.z*8.;
        transformed.x+=fall*(.086*sin(wave)-.36*gust-.14*kneel);
        transformed.z+=fall*(.06*cos(wave+.5)-.131*gust-.111*kneel);
        transformed.y+=fall*(.025*cos(wave*1.2)+.23*gust+.24*kneel);
      `);
  };
  const lengths=flush(locks,flow);
  lengths.frustumCulled=false;
  lengths.position.set(0,-.15,.1);
  locks.position.set(0,.15,-.1);
  function pose({time=0,cast=0,stun=0,confuse=0,sleep=0,death=0,look=0,wind=0}={}) {
    const phase=(time+.21*sin(2.21*time))%3.62;
    const blink=Math.max(0,1-Math.abs(phase-2.74)/.103);
    face.paint(Math.max(blink,sleep,death),look,cast>.48||stun>.4||confuse>.4);
    clock.value=time;
    gust.value=wind;
    kneel.value=death;
    locks.rotation.set(-.27*sleep-.56*death+.127*stun,-.21*confuse*sin(time*4),-.024*sin(2.5*time));
  }
  return {root,pose};
}
