// Facial features follow the UVs of the cheek, jaw and nose. Repaint only
// on an expression change; the rig and long hair move independently of it.
function expression(T) {
  const canvas=document.createElement("canvas");
  canvas.width=1024;
  canvas.height=1024;
  const c=canvas.getContext("2d");
  c.translate(512,0);
  c.scale(2,1.6);
  c.lineCap="round";
  c.lineJoin="round";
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
  const base=gradient(0,170,0,640,[[0,"#ad647a"],[.27,"#f6bfad"],[.43,"#ffeadc"],[.73,"#fff3e6"],[.93,"#ffe9df"],[1,"#deb1bc"]]);
  const rim=gradient(86,0,182,0,[[0,"#d57e8f00"],[1,"#c47082c0"]]);
  const violet=gradient(0,340,0,425,[[0,"#130f24"],[.32,"#251e4d"],[.61,"#6657a8"],[.83,"#c795db"],[1,"#ffdfa4"]]);
  const lash=gradient(26,0,135,0,[[0,"#713646"],[.28,"#2e1e36"],[.8,"#1a1329"],[1,"#522a48"]]);
  const brow=gradient(29,0,117,0,[[0,"#966772"],[.33,"#56354f"],[1,"#ab7584"]]);
  const blush=c.createRadialGradient(0,0,0,0,0,75);
  blush.addColorStop(0,"#ff809980");
  blush.addColorStop(1,"#ff728400");
  const ink="#251629";
  let key=-1;
  function paint(blink,look,spell,dizzy=false,puzzled=false) {
    const lid=Math.round(9*blink),gaze=Math.round(look*8);
    const pose=(lid*20+gaze+10)*8+Number(spell)+2*dizzy+4*puzzled;
    if(key===pose)return;
    key=pose;
    c.fillStyle=base;
    c.fillRect(-256,0,512,640);
    for (const sign of [-1,1]) {
      c.save();
      c.scale(sign,1);
      c.fillStyle=rim;
      c.fillRect(86,0,170,640);
      shape("M0 290 Q15 287 36 316 Q59 316 71 325 Q108 323 123 356 Q137 395 136 451 Q166 371 176 249 L0 157Z","#ad5f7709");
      c.save();
      c.translate(102,430);
      c.scale(1,.48);
      oval(0,0,76,76,blush);
      c.restore();
      for(let k=0;k<4;k++)shape("M"+(78+9*k)+" 442l7 -11","#d9708080",1.9);
      oval(111,423,5,2.8,"#fff6f0");
      c.save();
      c.translate(0,puzzled?sign*10-12:dizzy?-12:spell?8:-3);
      if(dizzy || puzzled){c.translate(70,299);c.rotate(dizzy?.23:.13*sign);c.translate(-70,-299);}
      shape(spell?"M27 318 C51 314 83 277 121 298 Q91 286 51 319 Q31 330 27 318Z":"M27 310 C58 294 88 281 121 301 C87 291 65 303 35 317Z",brow);
      c.restore();
      const x=64+sign*gaze;
      const focus=dizzy?.78:1;
      const drop=lid/9;
      if(lid<9){
        c.save();
        const top=338+drop*89;
        const end=356+drop*26;
        const d="M25 394 Q51 "+top+" 113 "+end+" C103 419 56 440 25 394";
        c.clip(new Path2D(d));
        c.fillStyle="#fffafb";
        c.fillRect(10,330,105,107);
        shape("M22 394 Q54 349 122 381 V317 H22Z","#bdafcd");
        oval(x,377,32*focus,44*focus,"#331e41");
        oval(x,375,29*focus,43*focus,violet);
        oval(x,370,13*focus,29*focus,"#201535");
        shape("M"+(x-24)+" 389 q20 30 48 -1 q-24 50 -48 1","#f8acdc");
        for(let i=0;i<9;i++){
          const a=.26+i*.33;
          oval(x+24*Math.cos(a),376+34*Math.sin(a),1.2,2.5,i%2?"#fff1b7":"#9768b9");
        }
        oval(x-15*sign,379,7,8,"#5b6ddf");
        oval(x-14*sign,365,9,10,"#fff");
        oval(x-5*sign,354,2.7,3,"#fff");
        oval(x+17*sign,390,4,5,"#fff");
        oval(x+13*sign,378,4,2,"#98d7ff");
        shape("M"+x+" 386 l3 12 7 3 -7 3 -3 9 -3 -9 -8 -3 8 -3Z","#fffbd7");
        c.restore();
        shape("M28 363 Q56 309 114 333 Q68 320 28 363","#995575b0");
        shape("M23 397 Q46 "+(top-23)+" 94 "+(end-12)+"Q119 "+(end-10)+" 135 "+(end-34)+
          "L118 "+(end-4)+"L136 "+(end-12)+"L108 "+(end+21)+"Q57 "+(top-8)+" 23 397Z",lash);
        shape("M94 "+end+"l18 -33 -8 31Z M104 "+end+"l18 -30 -8 35Z",ink);
        shape("M95 "+(end+3)+"l36 -5 -24 19Z",ink);
        shape("M51 417 Q86 428 107 383 Q101 409 87 416 L95 418 Q78 424 51 417","#84415c");
        shape("M77 424 L91 422 L81 420Z M95 410 L110 406 L100 403Z","#6f2e49");
      }else{
        shape("M25 394 Q78 420 114 374 L142 362 L128 385 L139 384 Q86 433 25 394",ink);
        shape("M58 408 Q99 414 113 393","#c17279",2);
      }
      c.restore();
    }
    shape("M-4 450 L-7 464 L0 468 L4 464 L-1 466Z","#e1948c");
    oval(1,452,4,6,"#fffdfa");
    oval(1,516,25,9,"#f59d9d52");
    shape(dizzy?"M-17 517 Q-4 490 16 516 Q0 531 -17 517":puzzled?"M-21 515 Q-3 509 16 511 Q2 520 -21 515":spell?"M-22 515 Q0 506 25 514 Q1 527 -22 515":"M-28 509 Q0 522 28 506 Q1 531 -28 509","#8a3651");
    oval(0,526,12,3.6,"#ed9296");
    oval(-3,524,6,1.8,"#fff3dc");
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
    [0,.0003,.002,.079],[.005,.019,.022,.062],[.018,.042,.049,.041],
    [.036,.064,.067,.028],[.06,.083,.083,.016],[.081,.094,.092,.009],
    [.103,.099,.098,.003],[.13,.103,.104,-.003],[.174,.106,.108,-.005],[.204,.101,.099,-.005],
    [.243,.067,.071,-.009],[.259,.003,.002,-.007]
  ];
  const profile=new T.CatmullRomCurve3(sections.map(([y,w,d])=>new V(w,y,d)),false,"catmullrom");
  const shift=new T.CatmullRomCurve3(sections.map(([y,,,z])=>new V(0,y,z)),false,"catmullrom");
  const seg=104,rows=87;
  const head=new T.PlaneGeometry(1,1,seg,rows);
  const {position,uv}=head.attributes;
  const sq=x=>x*x;
  for(let i=0;i<=rows;i++) {
    const p=profile.getPoint(1-i/rows);
    const off=shift.getPoint(1-i/rows).z;
    for(let j=0;j<=seg;j++) {
      const u=i*(seg+1)+j;
      // Concentrate loops where the eyelids and philtrum meet the cheeks.
      const angle=(j/seg-.5)*tau, a=angle-.44*sin(angle);
      const lobe=(x,y,rx,ry)=>exp(-sq((p.y-y)/ry)-sq((Math.abs(a)-x)/rx));
      const nose=.0102*lobe(0,.077,.102,.0095)+.006*lobe(0,.091,.117,.024);
      const socket=.0036*lobe(.39,.112,.28,.015);
      const lips=.0025*lobe(0,.054,.129,.004)+.0019*lobe(0,.048,.146,.004);
      const blush=.0028*lobe(.47,.087,.38,.02);
      const brow=.0014*lobe(.48,.137,.32,.012);
      position.setXYZ(u,p.x*sin(a),p.y,off+p.z*cos(a)+nose-socket+lips+blush+brow);
      uv.setXY(u,.5+a/PI,p.y/.27);
    }
  }
  head.computeVertexNormals();
  const spellLight={value:0};
  const skin=new T.MeshBasicMaterial({map:face.texture});
  skin.onBeforeCompile=shader=>{
    shader.uniforms.spellLight=spellLight;
    shader.vertexShader="varying vec3 skinN;\n"+shader.vertexShader.replace(
      "#include <project_vertex>", "#include <project_vertex>\n skinN=normalMatrix*normal;");
    shader.fragmentShader="varying vec3 skinN; uniform float spellLight;\n"+shader.fragmentShader.replace(
      "#include <opaque_fragment>",`
      vec3 n=normalize(skinN);
      float shade=1.-smoothstep(-.32,.19,n.y+.45*n.z-.13*n.x);
      outgoingLight*=mix(vec3(1.),vec3(.995,.942,.958),shade);
      outgoingLight+=spellLight*pow(max(0.,n.x),4.)*vec3(.08,.074,.17);
      #include <opaque_fragment>`);
  };
  const visage=new T.Mesh(head,skin);
  visage.name="Sculpted face";
  root.add(visage);

  // Smooth tapered locks. A fine line follows each edge and a band of
  // reflected light travels along the length of each lock rather than
  // across the entire head.
  // The reference has a pearl sheen seen on the brighter strands and an
  // almost ink-black contour in the shadow under each overlapping lock.
  function silk(){
    const mat=new T.MeshBasicMaterial({vertexColors:true});
    mat.onBeforeCompile=shader=>{
      shader.uniforms.spellLight=spellLight;
      shader.vertexShader="varying vec3 viewN;\n"+shader.vertexShader.replace(
        "#include <project_vertex>", `#include <project_vertex>
         #ifdef USE_SKINNING
           viewN=transformedNormal;
         #else
           viewN=normalMatrix*normal;
         #endif`);
      shader.fragmentShader="uniform float spellLight; varying vec3 viewN;\n"+shader.fragmentShader.replace(
        "#include <opaque_fragment>",`
        vec3 N=normalize(viewN);
        float side=dot(N, vec3(-.43,.69,.57));
        float shade=.65+.21*smoothstep(-.21,-.12,side)+.15*smoothstep(.15,.82,side);
        float pearl=pow(max(0., dot(N,vec3(-.26,.42,.868))),20.);
        float edge=pow(1.-abs(N.z),3.);
        float aura=smoothstep(.28,.93,N.x)*spellLight;
        outgoingLight*=vec3(shade,shade,shade*.8+.21);
        outgoingLight+=vec3(.13,.115,.17)*pearl+edge*vec3(.19,.17,.28)+aura*vec3(.1,.065,.23);
        #include <opaque_fragment>`);
    };
    return mat;
  }
  const marble=silk();
  const locks=new T.Group();
  root.add(locks);
  let pos=[],rgb=[],indices=[],skinIDs=[],influence=[];
  function vertex(p,c) {
    pos.push(p.x,p.y,p.z);
    rgb.push(c.r,c.g,c.b);
  }
  function join(ring,n) {
    for(let i=0;i<n;i++){
      const a=ring+i,b=ring+(i+1)%n;
      indices.push(a-n,b-n,b,b,a,a-n);
    }
  }
  function flush(parent,material,rig) {
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(rgb,3));
    if(rig){
      geo.setAttribute("skinIndex",new T.Uint16BufferAttribute(skinIDs,4));
      geo.setAttribute("skinWeight",new T.Float32BufferAttribute(influence,4));
    }
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh=rig?new T.SkinnedMesh(geo,material):new T.Mesh(geo,material);
    parent.add(mesh);
    if(rig){
      mesh.frustumCulled=false;
      for(const chain of rig)mesh.add(chain[0]);
      mesh.bind(new T.Skeleton(rig.flat()));
    }
    pos=[];rgb=[];indices=[];skinIDs=[];influence=[];
    return mesh;
  }
  const outline=new T.Color(0x241a47),shadow=new T.Color(0x413862);
  const pale=new T.Color(0xd6d4fd),shine=new T.Color(0xfff6fa);
  const lilac=new T.Color(0x9999c7);
  const chains=5,segments=7;
  function lock(path,widths,axis=[1,0,0],depth=1,strandID=-1) {
    const curve=new T.CatmullRomCurve3(path.map(p=>new V(...p)));
    const across=new V(...axis).normalize();
    const flow=strandID>=0;
    const fine=Math.max(...widths)<.012;
    const count=flow?56:fine?21:34,n=flow?18:fine?10:20;
    const widthProfile=new T.CatmullRomCurve3(widths.map((w,i)=>new V(i,w,0)),false,"catmullrom");
    const seed=path[1][0]*130;
    const point=new V(),color=new T.Color(),normal=new V(),right=across.clone();
    for(let j=0;j<=count;j++) {
      const t=j/count;
      const w=Math.max(.00004,widthProfile.getPoint(t).y);
      const center=curve.getPoint(t);
      const f=curve.getTangent(t);
      // Project the previous frame onto the next tangent plane so curls
      // cannot invert when the tangent runs parallel to the initial axis.
      normal.crossVectors(f,right).normalize();
      right.crossVectors(normal,f).normalize();
      const ring=pos.length/3;
      for(let i=0;i<n;i++) {
        const a=tau*i/n,x=cos(a),z=sin(a);
        const p=point.copy(center).addScaledVector(right,x*w).addScaledVector(normal,z*w*(flow?.32:.33));
        const edge=Math.pow(Math.abs(x),23);
        const strand=.084*sin(14*x+seed+.58*sin(4*t))+.045*cos(i*3.1+seed);
        const light=T.MathUtils.clamp(depth*(.25+.48*z+.17*x+.13*p.y+strand),0,1);
        const c=color.copy(shadow).lerp(lilac,Math.min(1,light*1.55)).lerp(pale,T.MathUtils.smoothstep(light,.48,.79));
        if(flow){
          c.lerp(pale,.03+.048*sin(t*PI));
          c.lerp(shadow,.37*T.MathUtils.smoothstep(t,.31,.94));
          c.lerp(shine,.23*depth*exp(-sq((t-.37+.048*x+.043*sin(seed))/.039))*Math.max(z,0));
        }else if(p.y>.15){
          const weight=.5+.5*cos(2*i-seed);
          const h=p.y-.205-.009*cos(seed)-.008*x;
          c.lerp(shine,depth*exp(-sq(h/(.006+.005*weight)))*Math.max(z,0));
          c.lerp(pale,.5*depth*exp(-sq((h-.018)/.004))*Math.max(z,0));
        }
        c.lerp(outline,.85*edge);
        vertex(p,c);
        if(flow){
          // Cubic weights blend four joints continuously, including the tips.
          const v=t*(segments-1),k=Math.floor(v),d=v-k;
          const weight0=(1-d)**3/6,weight1=(3*d**3-6*d*d+4)/6,weight3=d**3/6;
          const offset=strandID*segments;
          skinIDs.push(offset+Math.max(k-1,0),offset+k,
            offset+Math.min(segments-1,k+1),offset+Math.min(segments-1,k+2));
          influence.push(weight0,weight1,1-weight0-weight1-weight3,weight3);
        }
      }
      if(j)join(ring,n);
    }
  }
  function wire(path,radius,tint) {
    const line=new T.CatmullRomCurve3(path.map(p=>new V(...p)));
    const steps=path.length*3,n=6;
    const frames=line.computeFrenetFrames(steps,false);
    const color=new T.Color(tint);
    const point=new V();
    for(let j=0;j<=steps;j++) {
      const center=line.getPointAt(j/steps);
      const ring=pos.length/3;
      for(let k=0;k<n;k++){
        const a=k*tau/n;
        point.copy(center).addScaledVector(frames.normals[j],radius*cos(a))
          .addScaledVector(frames.binormals[j],radius*sin(a));
        vertex(point,color);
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
  const gold=0xf4c682,brass=0xa46b3e,ivory=0xffedbe;
  for(const s of [-1,1]){
    ellipsoid([s*.099,.089,-.006],[.016,.029,.013],0xf5b9ab);
    const e=s*.108;
    ellipsoid([e,.056,.025],[.007,.009,.006],brass);
    ellipsoid([e,.056,.029],[.005,.006,.004],ivory);
    wire([[e,.055,.023],[e-.008,.034,.025],[e,.009,.025],[e+.008,.034,.025],[e,.055,.023]],.0017,gold);
    ellipsoid([e,.034,.026],[.004,.01,.004],0xaf82e1);
    ellipsoid([e,.011,.027],[.005,.005,.005],ivory);
    ellipsoid([e,-.003,.027],[.006,.013,.006],0x8b6da1);
    ellipsoid([e-.002,-.001,.032],[.0018,.006,.0018],0xf9e7ff);
    lock([[0,.268,-.023],[s*.078,.248,-.048],[s*.114,.169,-.077],[s*.106,.088,-.091],[s*.146,-.052,-.13]],
      [.021,.052,.046,.036,0],[.7,0,-s*.71],.76);
    lock([[0,.27,-.022],[s*.074,.246,.021],[s*.11,.144,.006],[s*.11,.063,-.02],[s*.146,-.024,-.109]],
      [.02,.059,.036,.032,0],[.7,0,-s*.71],.85);
    lock([[s*.006,.265,.024],[s*.07,.214,.074],[s*.099,.134,.054],[s*.086,.055,.059],[s*.109,-.064,.09]],
      [.036,.036,.023,.012,0],[.72,0,-s*.69],1);
    lock([[s*.007,.267,.009],[s*.067,.23,.08],[s*.099,.161,.078],[s*.121,.107,.047],[s*.154,.089,.036]],
      [.018,.04,.026,.012,0],[.72,0,-s*.69],.92);
    lock([[s*.003,.265,-.038],[s*.039,.25,.063],[s*.053,.199,.106],[s*.075,.148,.091],[s*.119,.119,.066],[s*.143,.119,.036]],
      [.034,.041,.036,.022,.009,0],[.946,0,-s*.32],.99);
    lock([[s*.012,.257,.037],[s*.027,.209,.106],[s*.037,.168,.113],[s*.074,.132,.09]],
      [.016,.022,.014,0],[1,0,-s*.16],1);
    lock([[s*.066,.197,.072],[s*.101,.147,.081],[s*.091,.086,.083],[s*.084,.043,.078],[s*.098,.007,.083]],
      [.002,.014,.008,.004,0],[.91,0,-s*.48],.9);
    lock([[s*.064,.207,.072],[s*.111,.163,.067],[s*.114,.097,.062],[s*.103,.047,.046],[s*.124,-.022,.062]],
      [.001,.006,.004,.003,0],[.8,0,-s*.58],1);
    lock([[s*.091,.192,-.002],[s*.122,.14,.027],[s*.134,.081,-.018],[s*.114,.028,-.083],[s*.126,-.039,-.109]],
      [.003,.012,.009,.006,0],[.65,0,-s*.77],.86);
    lock([[s*.044,.245,.064],[s*.069,.229,.097],[s*.096,.17,.093],[s*.109,.133,.074],[s*.131,.111,.046]],
      [.0005,.012,.009,.005,0],[.78,0,-s*.63],1);
    lock([[s*.018,.273,.013],[s*.047,.25,.087],[s*.067,.211,.113],[s*.074,.169,.11],[s*.092,.142,.089]],
      [.001,.006,.004,.002,0],[.82,0,-s*.58],.88);
  }
  lock([[.004,.273,-.01],[-.034,.252,.077],[-.053,.206,.114],[-.068,.157,.11],[-.102,.128,.086],[-.135,.145,.059]],
    [.01,.031,.031,.02,.008,0],[.92,0,.31]);
  lock([[.005,.266,.035],[-.023,.235,.098],[-.036,.186,.125],[-.052,.153,.121],[-.081,.131,.099]],
    [.013,.022,.019,.009,0]);
  lock([[.025,.247,.083],[.013,.208,.111],[.009,.168,.115],[.018,.137,.113]],
    [.006,.008,.004,0]);
  lock([[.012,.263,.055],[-.009,.232,.111],[-.017,.188,.123],[-.024,.157,.116],[-.047,.138,.115]],
    [.001,.006,.003,.002,0]);
  lock([[-.022,.273,.027],[.038,.258,.084],[.059,.207,.118],[.081,.157,.104],[.103,.137,.079]],
    [.003,.022,.011,.006,0],[.91,0,-.41]);
  lock([[.019,.256,.036],[.048,.241,.099],[.044,.216,.121],[.064,.163,.123],[.073,.159,.115]],
    [.002,.003,.002,.001,0]);
  // Combed loops wrap the crown behind the pins. Cover the scalp where the
  // long guide chains meet the head, including the reverse camera angle.
  for(let j=-5;j<=5;j++){
    const a=j*.223,m=sin(a),f=cos(a);
    lock([[m*.041,.269,-.039],[m*.085,.248,-.035-.068*f],
      [m*.109,.195,-.046-.101*f],[m*.12,.14,-.054-.105*f],
      [m*.119,.093,-.056-.112*f],[m*.112-.015,.058,-.058-.119*f],
      [m*.153-.024,-.022,-.079-.118*f]],
      [.008,.021,.026,.023,.023,.018,.0005],[f,0,m],.983);
    if(j%2===0)lock([[m*.044,.269,-.044],[m*.089,.245,-.039-.071*f],
      [m*.114,.194,-.049-.109*f],[m*.121,.142,-.055-.114*f],
      [m*.121-.015,.053,-.059-.133*f],[m*.13-.03,-.005,-.089-.122*f]],
      [.0004,.002,.006,.004,.002,0],[f,0,m],.91);
  }
  for(const s of [-1,1]){
    wire([[-.043,.257,-.109],[s*.067,.215,-.129],[s*.078,.171,-.132],[s*.048,.152,-.154],[0,.131,-.168]],.0018,gold);
    wire([[s*.064,.213,-.131],[s*.046,.196,-.15],[s*.031,.173,-.158],[0,.162,-.168]],.0011,brass);
    ellipsoid([s*.046,.15,-.16],[.004,.007,.004],ivory,[0,0,.32*s],9,8);
  }
  ellipsoid([0,.135,-.169],[.011,.019,.005],gold);
  ellipsoid([0,.135,-.174],[.008,.015,.004],0x7a4fb6);
  // Coiled topknot, blossom comb, gilt pins and ribbons.
  ellipsoid([-.047,.264,-.069],[.051,.055,.048],0x8e82af);
  for(let j=0;j<6;j++) {
    const a=j*tau/6;
    const p=Array.from({length:6},(_,k)=>{
      const f=PI*k/5,b=a+.7*f;
      return [-.047+.052*sin(f)*cos(b),.258+.061*cos(f),-.063+.052*sin(f)*sin(b)];
    });
    lock(p,[.005,.024,.025,.025,.018,.002],[.4,0,1],.87);
  }
  wire([[-.105,.255,-.08],[-.072,.257,.002],[-.017,.26,.028],[.014,.268,-.028],[.009,.277,-.098]],.0042,brass);
  wire([[-.106,.257,-.078],[-.072,.261,.004],[-.017,.264,.03],[.014,.272,-.026],[.009,.281,-.096]],.0019,gold);
  ellipsoid([-.046,.255,.019],[.14,.004,.004],gold,[0,.29,.31]);
  ellipsoid([-.067,.25,.024],[.115,.004,.004],0xb68a50,[0,.12,.61]);
  wire([[-.148,.205,.063],[-.105,.259,.089],[-.017,.279,.056],[.067,.263,.005]],.0037,brass);
  wire([[-.148,.207,.066],[-.105,.262,.092],[-.017,.282,.059],[.067,.266,.008]],.0015,ivory);
  for(let i=0;i<5;i++) {
    const x=-.086+i*.028,y=.267+.01*sin(i*.77),z=.082-.016*i;
    wire([[x,y,z],[x+.003,y+.014,z],[x+.019,y+.018,z-.002],[x+.015,y+.006,z],[x,y,z]],.00175,gold);
    ellipsoid([x+.009,y+.009,z],[.004,.006,.004],i%2?ivory:0xd093ee,[0,0,-.49],8,7);
  }
  wire([[-.141,.251,.084],[-.174,.234,.09],[-.176,.208,.088],[-.163,.203,.083],[-.162,.217,.082]],.0021,gold);
  wire([[-.115,.253,.086],[-.152,.276,.097],[-.163,.296,.097],[-.141,.284,.094],[-.115,.253,.086]],.0023,gold);
  wire([[-.139,.222,.088],[-.159,.201,.091],[-.164,.178,.081],[-.151,.171,.079],[-.134,.19,.081]],.0017,gold);
  wire([[-.16,.18,.078],[-.164,.164,.08],[-.171,.147,.079],[-.176,.135,.072]],.0013,brass);
  for(const [x,y,z] of [[-.176,.135,.072],[-.146,.177,.084],[-.168,.210,.091],[-.153,.286,.095]]){
    ellipsoid([x,y,z],[.005,.006,.005],gold,[0,0,0],9,8);
    ellipsoid([x,y+.002,z+.004],[.002,.003,.002],ivory,[0,0,0],8,6);
  }
  ellipsoid([-.107,.249,.066],[.057,.018,.015],0x2c2052,[0,0,.78]);
  ellipsoid([-.119,.259,.068],[.022,.053,.011],0x271939,[0,0,.35]);
  ellipsoid([-.123,.28,.072],[.013,.033,.012],0xbf9157,[0,0,.35]);
  ellipsoid([-.124,.28,.078],[.01,.03,.009],0x644b99,[0,0,.35]);
  ellipsoid([-.122,.291,.088],[.0035,.009,.003],gold,[0,0,.35]);
  for(let j=0;j<3;j++) {
    const x=-.14+j*.031,y=.217+j*.031,z=.096-j*.009;
    const r=j===1?.029:.020;
    for(let k=0;k<6;k++) {
      const a=(k+.5)*tau/6;
      ellipsoid([x+cos(a)*r*.73,y+sin(a)*r*.73,z-.004],[r*.66,r*.45,.006],
        k%2===0?0x513060:0x75538b,[0,0,a],11,8);
    }
    for(let k=0;k<6;k++) {
      const a=k*tau/6;
      ellipsoid([x+cos(a)*r*.62,y+sin(a)*r*.62,z],[r*.67,r*.39,.007],
        k%2===0?0xaa70db:0xe5c3ff,[0,-.21,a],12,9);
      ellipsoid([x+cos(a)*r*.48,y+sin(a)*r*.48,z+.006],[r*.34,r*.064,.002],
        0xffd8eb,[0,0,a],8,6);
    }
    ellipsoid([x,y,z+.009],[r*.33,r*.33,.007],gold);
    ellipsoid([x,y,z+.015],[r*.19,r*.19,.004],0x8c503a);
    ellipsoid([x-.002,y+.001,z+.019],[.002,.002,.002],0xffebc2);
  }
  for(let j=0;j<7;j++)ellipsoid([-.143-.005*sin(j*.8),.203-j*.012,.064],[.0035,.005,.0035],gold,[0,0,0],8,6);
  wire([[-.144,.207,.064],[-.147,.172,.064],[-.138,.148,.064],[-.141,.119,.064]],.0013,brass);
  ellipsoid([-.141,.114,.064],[.006,.016,.006],0xb477f2);
  ellipsoid([-.143,.116,.069],[.0017,.008,.0017],0xffecf5);
  lock([[-.111,.221,.012],[-.13,.196,-.021],[-.149,.155,-.041],[-.163,.096,-.074],[-.195,.065,-.112]],
    [.006,.016,.018,.014,.0002],[.83,.18,-.4],.22);
  wire([[-.112,.224,.024],[-.134,.195,-.012],[-.151,.156,-.035],[-.166,.1,-.069],[-.195,.065,-.112]],.0015,gold);
  wire([[-.115,.237,.076],[-.138,.218,.041],[-.149,.169,-.009],[-.157,.122,-.043],[-.176,.096,-.078]],.0012,ivory);
  ellipsoid([-.176,.096,-.078],[.005,.008,.005],gold,[0,0,0],10,7);
  for(const s of [-1,1]) {
    lock([[s*.032,.233,-.113],[s*.103,.193,-.092],[s*.118,.121,-.069],[s*.10,.061,-.104],[s*.127,-.047,-.149]],
      [.01,.029,.026,.016,0],[.81,0,-s*.58],.74);
    lock([[s*.013,.258,-.068],[s*.067,.217,-.107],[s*.089,.144,-.145],[s*.012,.072,-.164],[s*.085,-.034,-.169]],
      [.006,.028,.039,.027,0],[.83,0,s*.5],.82);
  }
  const crown=flush(root,marble);
  crown.name="Crown, fringe and plum blossom pins";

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
      [1,.09*sin(a),.74*cos(a)],.53+.37*(.5+.5*sin(a)),Math.round(u*(chains-1)));
  }
  for(const s of [-1,1]) {
    lock([[s*.079,.164,-.067],[s*.104,.05,-.107],[s*.168,-.132,-.228],
      [s*.209,-.235,-.343],[s*.248,-.349,-.416],[s*.241,-.501,-.478],
      [s*.206,-.676,-.442],[s*.31,-.805,-.397]],
      [.007,.012,.013,.011,.017,.013,.008,0],[.78,0,-s*.53],.86,s<0?0:chains-1);
    lock([[s*.091,.163,-.069],[s*.109,.044,-.116],[s*.128,-.103,-.218],
      [s*.198,-.221,-.31],[s*.273,-.407,-.415],[s*.32,-.613,-.506]],
      [.005,.007,.005,.006,.006,0],[1,0,.47],.8,s<0?0:chains-1);
  }
  // Five guide chains span the nape. Anchor joints follow the skull.
  // The pose is evaluated from the timeline so seeking backwards is stable.
  const guides=Array.from({length:chains},(_,i)=>{
    const strand=[];
    const x=(i/(chains-1)-.5)*.216;
    const last=new V();
    for(let j=0;j<segments;j++) {
      const bone=new T.Bone(),t=j/(segments-1);
      bone.name="Hair_"+i+"_"+j;
      bone.position.set(x*(.6+2*t)-.17*t*t*(3-2*t),.159-1.15*t,-.11-.376*t);
      bone.position.sub(last);
      last.add(bone.position);
      if(j)strand[j-1].add(bone);
      strand.push(bone);
    }
    return strand;
  });
  const lengths=flush(locks,silk(),guides);
  lengths.name="Silver mantle";
  function pose({time=0,cast=0,stun=0,confuse=0,sleep=0,death=0,look=0,wind=0,reach=0}={}) {
    const phase=(time+.21*sin(2.21*time))%3.62;
    const blink=Math.max(0,1-Math.abs(phase-2.74)/.103);
    face.paint(Math.max(blink,sleep,death),stun>.3?.47*sin(time*11):look,!death&&cast>.48,stun>.35,confuse>.25);
    spellLight.value=.8*cast+.2*wind;
    for(let i=0;i<chains;i++) {
      const variation=sin(1.91*i);
      for(let j=0;j<segments;j++){
        const d=j/(segments-1),phase=time*2.23-j*.91+variation;
        const weight=d*(2-d);
        const gust=wind*(.8+.2*sin(phase*.53));
        const drag=sin(phase*1.83)*(.027*wind+.016*stun+.009);
        const x=.041*sin(phase*.86)*weight+.067*gust-.055*sleep-.034*stun;
        const y=weight*(.038*sin(phase*.76)+.047*reach-.044*confuse*sin(4.3*time-.49*j));
        const z=weight*(.06*cos(phase)+drag-.151*gust+.04*reach*variation);
        const rootTilt=j===0 ? -.22*sleep-.42*death+.078*stun : 0;
        guides[i][j].rotation.set(x+rootTilt,y,z-.061*death);
      }
    }
  }
  return {root,pose};
}
