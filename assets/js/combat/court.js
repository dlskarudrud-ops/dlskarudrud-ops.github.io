// A moonlit training court. The carved stone and the far ridgeline remain
// separate from the rig so a turn of the camera preserves parallax.
export function createCourt(T,scene,redraw) {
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
  scene.background=new T.Color(0x191d3a);
  const sky=new T.TextureLoader().load(
    new URL("../../images/combat-presentation-v2/cloud-court.webp",import.meta.url).href,
    texture=>{ scene.background=texture; redraw(); }
  );
  sky.colorSpace=T.SRGBColorSpace;
  // A little margin for the distant scenery to follow a change of viewpoint.
  sky.repeat.set(.955,.955);
  sky.offset.set(.023,.023);
  const floor=map(1536,1536,(c,w,h)=>{
    const fog=c.createRadialGradient(w/2,h/2,40,w/2,h/2,754);
    for(const [p,t] of [[0,"#373853"],[.43,"#242740"],[.83,"#11152b"],[1,"#10122200"]]) fog.addColorStop(p,t);
    c.fillStyle=fog;c.fillRect(0,0,w,h);
    c.translate(768,768);
    for(let i=0;i<16;i++) {
      c.rotate(tau/16);
      c.beginPath();c.moveTo(0,124);c.bezierCurveTo(39,147,45,225,0,251);
      c.bezierCurveTo(-45,225,-39,147,0,124);
      c.strokeStyle="#bca6d347";c.lineWidth=1.8;c.stroke();
      c.beginPath();c.moveTo(0,147);c.quadraticCurveTo(34,191,0,230);
      c.quadraticCurveTo(-34,191,0,147);c.fillStyle="#b3b3fe11";c.fill();
    }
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
  // The sword fan lights the engraved stone in a small, moving pool.
  const bounce=plane(map(256,256,c=>{
    const g=c.createRadialGradient(128,128,2,128,128,128);
    g.addColorStop(0,"#bdbbffba");g.addColorStop(.32,"#7266d770");g.addColorStop(1,"#3a30a900");
    c.fillStyle=g;c.fillRect(0,0,256,256);
  }),2.45,1.7,0);
  bounce.position.y=.002;
  bounce.material.blending=T.AdditiveBlending;
  const shadow=plane(contact,1.36,.84,0);
  shadow.position.x=-.98;
  const enemyShade=plane(contact,1.26,.98,-.15);
  const underfoot=plane(contact,.83,.5,.02);
  underfoot.position.x=-.98;
  const underTrain=plane(contact,.94,.58,-.17);
  underTrain.position.x=1.414;
  const specter=warden(T,scene);
  enemyShade.position.x=1.38;
  const motes=new T.BufferGeometry();
  const specks=[];
  for(let i=0;i<110;i++) specks.push(rand()*5-2.5,rand()*2.8,-.5-rand()*2);
  motes.setAttribute("position",new T.Float32BufferAttribute(specks,3));
  const dust=new T.Points(motes,new T.PointsMaterial({color:0xddceff,transparent:true,opacity:.45,size:.009}));
  scene.add(dust);
  return (time,hitAge,show,death,angle,detail,energy,flight)=>{
    bounce.visible=energy>.001;
    bounce.position.x=.045+flight*1.24;
    bounce.material.opacity=energy*(.46+.07*cos(time*7)+.37*(hitAge<0?0:Math.exp(-9*hitAge)));
    sky.offset.set(.022+.022*sin(angle),.011+.028*detail);
    sky.repeat.set(.955-.022*detail,.955-.022*detail);
    underTrain.visible=enemyShade.visible=show>.002;
    underTrain.material.opacity=enemyShade.material.opacity=show;
    shadow.scale.x=1+.33*death;
    dust.position.y=.08*sin(time*.98);
    dust.position.x=.16*cos(.42*time);
    specter(time,hitAge,show);
  };
}

// One skinned surface for the warden. Rest coordinates face +Z; the
// shoulder, spine and train have different delays on the same impact.
function warden(T,scene) {
  const {sin,cos,PI}=Math,tau=PI*2;
  const target=new T.Group();
  target.name="Keeper of the eclipse";
  target.position.set(1.38,0,-.15);
  target.rotation.y=-.55;
  scene.add(target);
  const bones=[];
  function bone(name,parent,x,y,z) {
    const joint=new T.Bone();
    joint.name=name;
    joint.position.set(x,y,z);
    if(parent) parent.add(joint);
    joint.userData.index=bones.length;
    bones.push(joint);
    return joint;
  }
  const pelvis=bone("Waist",null,0,.916,0);
  const spine=bone("Spine",pelvis,0,.105,0);
  const chest=bone("Chest",spine,0,.243,0);
  const neck=bone("Neck",chest,0,.215,0);
  const head=bone("Veil",neck,0,.082,0);
  const hem=bone("Train",pelvis,0,-.19,0);
  const fringe=bone("Fringe",hem,0,-.41,0);
  const arms=[],tails=[];
  const positions=[],colors=[],skin=[],weights=[],faces=[],glints=[];
  const palette=new Map();
  const abyss=0x070718,ink=0x11112a,silk=0x212047,lace=0x39315b;
  const steel=0x464069,onyx=0x25223f,bronze=0x836244,gold=0xd0a579,moon=0xff913d;
  const between=(a,b,u)=>[a,b,u];
  function cloth(y) {
    if(y<.726)return between(fringe,hem,T.MathUtils.smoothstep(y,.28,.726));
    if(y<.916)return between(hem,pelvis,T.MathUtils.smoothstep(y,.726,.916));
    if(y<1.1)return between(pelvis,spine,T.MathUtils.smoothstep(y,.916,1.1));
    return between(spine,chest,T.MathUtils.smoothstep(y,1.1,1.29));
  }
  function vertex(x,y,z,tone,rig,light=0,shade=1) {
    let color=palette.get(tone);
    if(!color){color=new T.Color(tone);palette.set(tone,color);}
    positions.push(x,y,z);
    colors.push(color.r*shade,color.g*shade,color.b*shade);
    glints.push(light);
    const parts=rig===cloth?cloth(y):rig;
    const [a,b=a,u=0]=Array.isArray(parts)?parts:[parts];
    skin.push(a.userData.index,b.userData.index,0,0);
    weights.push(1-u,u,0,0);
  }
  // Rings and ribbons share a single indexed surface builder. Seams for
  // closed sections use the first vertex again for continuous normals.
  function grid(cols,rows,emit,closed=true){
    const stride=cols+(closed?0:1),base=positions.length/3;
    for(let j=0;j<=rows;j++) for(let i=0;i<stride;i++){
      emit(i/cols,j/rows);
      if(!j||(!closed&&i===cols))continue;
      const a=base+(j-1)*stride+i,b=base+(j-1)*stride+(i+1)%stride;
      faces.push(a,b,a+stride,b,b+stride,a+stride);
    }
  }
  function ellipsoid(rig,color,x,y,z,rx,ry,rz,luminous=0) {
    grid(24,16,(u,v)=>{
      const a=tau*u,b=PI*v;
      vertex(x+rx*sin(a)*sin(b),y-ry*cos(b),z+rz*cos(a)*sin(b),color,rig,luminous);
    });
  }
  // Tapered filigree and horns, with the ellipse parallel-transported along
  // its spline to avoid a visible twist when the tangent becomes vertical.
  function sweep(rig,color,points,width,depth=1,luminous=0,n=16,m=7) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const frame=path.computeFrenetFrames(n,false);
    const spline=path.getSpacedPoints(n);
    grid(m,n,(u,v)=>{
      const i=Math.round(v*n);
      const p=spline[i],N=frame.normals[i],B=frame.binormals[i];
      const r=typeof width==="number"?width:width(v);
      const a=r*cos(tau*u),b=r*depth*sin(tau*u);
      vertex(p.x+a*N.x+b*B.x,p.y+a*N.y+b*B.y,p.z+a*N.z+b*B.z,color,rig,luminous);
    });
  }
  function pendant(rig,x,y,z,w,h,tone) {
    grid(10,6,(u,v)=>{
      const R=Math.sin(PI*v);
      vertex(x+w*R*sin(tau*u),y+h*(2*v-1),z+w*.67*R*cos(tau*u),tone,rig,tone===moon?.85:.15);
    });
  }
  // An ankle-length, fluted underskirt with a deep waist and a swept train.
  const body=new T.CatmullRomCurve3([
    [.228,.065,.182],[.248,.22,.204],[.211,.58,.184],[.175,.84,.147],
    [.136,1.056,.113],[.172,1.205,.134],[.222,1.36,.144],[.192,1.45,.108],
    [.084,1.49,.081],[.072,1.58,.067]
  ].map(p=>new T.Vector3(...p)));
  function robePoint(a,t,offset=0) {
    const {x:w,y,z:d}=body.getPoint(t);
    const fall=Math.max(0,1-y);
    const fold=1+fall*(.105*sin(a*11+1.2*t)+.041*sin(a*21+t));
    const sweep=fall*fall;
    return [(w*fold+offset)*sin(a)+.124*sweep,
      y+sweep*(.034*sin(7*a)+.039*cos(5*a)+.034),
      (d*fold+offset)*cos(a)-.102*sweep];
  }
  grid(94,38,(u,v)=>{
    const a=u*tau, pt=robePoint(a,v);
    vertex(...pt,ink,cloth,0,.64+.41*v+.26*sin(11*a+v*1.2));
  });
  // Overlapping brocade panels. The central sash ends in a spearhead,
  // the outer ones curl behind the robe.
  for(let i=0;i<8;i++) {
    const arc=i*tau/8;
    grid(12,26,(u,v)=>{
      const d=2*u-1,t=.044+v*.51+(1-v)*(.13*Math.abs(d)+.041*sin(arc*3));
      const a=arc+d*(.45-.137*v)+.14*(1-v)**2;
      const pt=robePoint(a,t,.018+.013*(1-d*d)+.012*cos(arc*3));
      const trim=u===0||u===1||v===0;
      vertex(...pt,trim?bronze:i%2===0?silk:onyx,cloth,trim?.14:0,.53+.52*v+.14*sin(8*u));
    },false);
    if(i%2===0) for(const s of [-1,1]) {
      const loop=[[.02,.105],[.16,.147],[.22,.214],[.14,.288],[.02,.333]]
        .map(([x,t])=>robePoint(arc+x*s+.14*(1-t/.55)**2,t,.046+.012*cos(arc*3)));
      sweep(cloth,steel,loop,v=>.0048*sin(v*PI)**.7,.88,.074,17);
      const spear=[[.04,.218],[.19,.311],[.04,.403]]
        .map(([x,t])=>robePoint(arc+x*s+.14*(1-t/.55)**2,t,.046+.012*cos(arc*3)));
      sweep(cloth,bronze,spear,v=>.0057*sin(v*PI)**.81,.94,.081,15);
    }
  }
  // Nested cuirass plates protect the sternum. The front seam shares the
  // chest and waist weights so the embroidery bends with the spine.
  for(let i=0;i<4;i++) {
    grid(48,6,(u,v)=>{
      const a=tau*u,f=cos(a),w=.153+.013*i+.008*sin(PI*v);
      const y=1.018+i*.057+.085*v-.048*Math.pow(Math.max(0,f),5);
      vertex(w*sin(a),y,(.121+.009*i+.01*(1-v))*f, v===0?bronze:onyx,cloth);
    });
  }
  for(let i=0;i<3;i++) {
    grid(56,7,(u,v)=>{
      const a=tau*u,r=.208+.013*i-.065*v*v;
      vertex(r*sin(a),1.278+.063*i+.097*v-.087*Math.max(0,cos(a))**4,
        r*.75*cos(a),v===0?steel:i===2?silk:onyx,chest,0,.8+.22*v);
    });
  }
  for(const side of [-1,1]) {
    const S=side;
    sweep(chest,bronze,[[0,1.242,.173],[S*.092,1.299,.157],[S*.205,1.422,.093],[S*.211,1.454,-.054]],.006);
    sweep(chest,gold,[[0,1.304,.171],[S*.086,1.347,.162],[S*.163,1.428,.124]],.003);
    sweep(chest,steel,[[0,1.236,.181],[S*.103,1.318,.169],[S*.15,1.406,.135],[S*.102,1.478,.118]],.007);
    sweep(chest,bronze,[[0,1.39,.178],[S*.081,1.431,.155],[S*.146,1.477,.09]],.004);
    for(let i=0;i<3;i++){
      const t=i/2;
      pendant(chest,S*(.061+.038*t),1.294+t*.046,.176-.023*t,.007,.018,gold);
    }
    sweep(cloth,bronze,[[0,.817,.18],[S*.066,.942,.169],[S*.136,1.008,.099],[S*.15,1.029,0]],.006);
    sweep(cloth,steel,[[0,.476,.213],[S*.07,.723,.194],[S*.064,.924,.169]],.005);
    for(let j=0;j<3;j++) pendant(cloth,S*(.024+j*.026),.91+j*.025,.18,.007,.018,bronze);
  }
  pendant(chest,0,1.327,.177,.048,.088,gold);
  pendant(chest,0,1.327,.192,.039,.078,abyss);
  pendant(chest,0,1.327,.212,.015,.042,moon);
  pendant(pelvis,0,.967,.161,.034,.067,bronze);
  pendant(pelvis,0,.961,.174,.018,.046,lace);
  // A faceless, lacquered visor tucked under a deep pointed hood.
  ellipsoid(head,abyss,0,1.645,.016,.122,.168,.126);
  function cowl(u,v) {
    const angle=.776+.105*sin(PI*v)-.77*Math.pow(v,5);
    const a=angle+(tau-2*angle)*u;
    const r=(.183-.032*sin(PI*v)-.017*v)*(1-.99*Math.pow(v,7));
    const back=Math.max(0,-cos(a));
    return [r*sin(a)*(1+.049*cos(a*8+v)),1.455+v*.394+.045*back*v*v+.028*cos(a)*v,
      (r+.023)*cos(a)+.036-.17*Math.pow(v,5)-.056*back*v];
  }
  grid(56,31,(u,v)=>{
    const a=u*tau;
    vertex(...cowl(u,v),ink,head,0,.91+.35*cos(a*7-v)+.38*v);
  },false);
  for(const s of [-1,1]) {
    const edge=Array.from({length:13},(_,i)=>cowl(s===1?0:1,i/12));
    sweep(head,steel,edge,u=>.015*(1-u**6),1,0,26);
    sweep(head,bronze,edge.map(([x,y,z])=>[x,y,z+.013]),u=>.0049*(1-u**5),1,.12,26);
    // Tapered split gold crescents mirror the five swords' wing motifs.
    const points=[[0,1.633,.16],[s*.059,1.686,.139],[s*.104,1.702,.113],
       [s*.149,1.747,.093],[s*.183,1.836,.067]];
    sweep(head,bronze,points,t=>.023*sin(PI*t)**.72,1.3,.09,26,10);
    sweep(head,gold,points.map(([x,y,z])=>[x,y+.01,z+.016]),t=>.006*sin(PI*t),1,.17,24);
    sweep(head,steel,[[s*.016,1.546,.123],[s*.064,1.584,.132],[s*.104,1.655,.101],
       [s*.139,1.676,.102]],v=>.016*sin(PI*v),.77);
    sweep(head,moon,[[s*.014,1.631,.151],[s*.049,1.643,.146],[s*.091,1.66,.122]],
       u=>.008*sin(PI*u)**.74,1.04,.78,18);
    sweep(head,lace,[[s*.012,1.56,.14],[s*.091,1.579,.115],[s*.119,1.609,.104]],
       u=>.007*sin(PI*u),1,.09);
    pendant(head,s*.134,1.589,.101,.008,.054,gold);
  }
  pendant(head,0,1.672,.171,.015,.044,gold);
  pendant(head,0,1.671,.18,.008,.022,moon);
  sweep(head,bronze,[[0,1.665,.16],[0,1.583,.15],[0,1.529,.127]],t=>.012*sin(PI*t)**.6);

  for(const s of [-1,1]) {
    const shoulder=bone("Shoulder"+s,chest,s*.198,.149,0);
    const elbow=bone("Elbow"+s,shoulder,s*.081,-.277,.001);
    const wrist=bone("Wrist"+s,elbow,s*.014,-.234,.055);
    const claw=bone("Fingers"+s,wrist,0,-.057,.012);
    arms.push({s,shoulder,elbow,wrist,claw});
    // Bell sleeves feed into a pair of quartered vambraces. Three
    // overlapping shoulder fins trail upward to a swept hook.
    sweep(shoulder,ink,[[s*.187,1.425,0],[s*.246,1.285,0],[s*.278,1.131,0]],
      v=>.066+.034*sin(PI*v),1,0,20,18);
    for(let k=0;k<3;k++) {
      grid(30,9,(u,v)=>{
        const a=tau*u, r=1-.999*v*v;
        const w=.126-.008*k;
        const crest=Math.max(0,sin(a)*s)**5*r;
        vertex(s*(.224+.015*(2-k)+.069*crest)+sin(a)*w*r,
          1.322+.046*k+.091*v+.074*crest-.058*cos(a)**4*r,
          .133*r*cos(a),v===0?bronze:k===2?steel:onyx,shoulder,0,.77+.23*v);
      });
    }
    sweep(shoulder,gold,[[s*.179,1.449,.093],[s*.261,1.437,.107],
      [s*.352,1.475,.077],[s*.408,1.552,.016]],v=>.008*sin(PI*v));
    for(let j=0;j<2;j++) {
      const y=1.315+.047*j;
      sweep(shoulder,bronze,[[s*.177,y,.127],[s*.235,y-.011,.135],
        [s*.292,y-.003,.127],[s*.366,y+.046,.067]],.003);
    }
    pendant(shoulder,s*.263,1.391,.137,.014,.029,bronze);
    sweep(elbow,onyx,[[s*.272,1.184,0],[s*.283,1.042,.028],[s*.293,.894,.063]],
      v=>.041+.032*(1-v)+.009*sin(PI*v),1,0,20,16);
    for(let k=0;k<3;k++){
      grid(20,5,(u,v)=>{
        const a=tau*u,w=.064+.006*k+.008*v;
        vertex(s*.29+w*sin(a),.922+.077*k+.079*v-.027*cos(a)**3,
          .057-.016*k+w*cos(a),v===0?bronze:onyx,elbow);
      });
    }
    ellipsoid(wrist,ink,s*.293,.854,.066,.047,.077,.039);
    for(let k=0;k<5;k++){
      const x=s*(.259+.015*k),y=k===0?.795:.758+.014*Math.abs(k-2);
      sweep(claw,k%2?steel:onyx,[[x,.851,.074],[x+s*.009,y,.085],
        [x-s*.009,y-.047,.112]],v=>.012*(1-v**3),1,0,9,6);
    }
    // Five narrow silk streamers emerge at each shoulder. Every train
    // has three independent weighted joints and a softly tapered tip.
    for(let j=0;j<5;j++) {
      const a=bone("Ribbon"+s+"_"+j,chest,s*.176,.151,-.077);
      const b=bone("Fold"+s+"_"+j,a,s*.075,-.391,-.09);
      const c=bone("Tip"+s+"_"+j,b,s*.078,-.351,-.081);
      tails.push({s,j,a,b,c});
      grid(6,28,(u,v)=>{
        const r=2*u-1,phase=j*2.4;
        const tip=1-v**4;
        const w=(.039+.019*cos(phase))*tip;
        const offset=s>0 ? .094+.128*Math.max(0,cos(phase)) : 0;
        const x=s*(.159+.163*v+.055*sin(v*9+phase)+.035*v*v*cos(phase))-(.034+offset)*v*v;
        const y=1.439-v*(1.178+.177*sin(phase+1));
        const z=-.078-.213*v-.064*v*cos(phase+1)-.067*sin(v*8+phase)*v;
        vertex(x+r*w,y+.026*r*sin(phase)*tip,z+s*.039*(r*r-.5)*tip,
          j%3===0&&u===1?bronze:j%2===0?ink:silk,
          v<.49 ? between(a,b,v/.49):between(b,c,(v-.49)/.51),0,.91-.59*v);
      },false);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(faces);
  geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geo.setAttribute("skinIndex",new T.Uint16BufferAttribute(skin,4));
  geo.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
  geo.setAttribute("gleam",new T.Float32BufferAttribute(glints,1));
  geo.computeVertexNormals();
  const pulse={value:0}, presence={value:1};
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
    roughness:.54,metalness:.31});
  material.onBeforeCompile=shader=>{
    shader.uniforms.impact=pulse;
    shader.uniforms.presence=presence;
    shader.vertexShader="attribute float gleam;varying float amber;varying vec3 bindPos;\n"+shader.vertexShader
      .replace("#include <begin_vertex>","#include <begin_vertex>\n amber=gleam;bindPos=position;");
    shader.fragmentShader="varying float amber;varying vec3 bindPos;uniform float impact,presence;\n"+shader.fragmentShader
      .replace("#include <opaque_fragment>",`
        float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float mist=sin(bindPos.x*31.+bindPos.y*18.)*.047+cos(bindPos.z*49.-bindPos.y*35.)*.057;
        float reveal=presence*2.33-(1.97-bindPos.y)-mist-.13;
        if(reveal<0.) discard;
        vec3 cool=vec3(.115,.102,.247);
        outgoingLight+=mix(cool*.18,cool,clamp(bindPos.y-.16,.0,1.))*rim*.66;
        outgoingLight+=vec3(.93,.237,.039)*amber;
        outgoingLight+=cool*(1.-smoothstep(.0,.10,reveal));
        outgoingLight+=vec3(.184,.127,.36)*impact*(.58+.59*rim);
        #include <opaque_fragment>`);
  };
  const model=new T.SkinnedMesh(geo,material);
  model.name="Crescent keeper";
  model.frustumCulled=false;
  model.add(pelvis);
  model.bind(new T.Skeleton(bones));
  target.add(model);
  // The sternum takes the impulse before head and sleeves. All secondary
  // motion is analytic so replay and seek agree to the same frame.
  return (time,age,show)=>{
    target.visible=show>.001;
    if(!target.visible)return;
    presence.value=show;
    pulse.value=age<0?0:Math.exp(-7.35*age);
    const wave=(delay,rate)=>{
      const t=age-delay;
      return t>0 ? 1.72*Math.sin(t*rate)*Math.exp(-t*rate*.51) : 0;
    };
    const breath=sin(time*2.19),drift=sin(time*1.31);
    const knock=wave(0,16),follow=wave(.054,13);
    pelvis.position.y=.925+.011*breath+.01*drift;
    pelvis.rotation.z=-.034*knock+.012*drift;
    spine.rotation.set(-.043*knock+.014*breath,.037*drift,-.065*knock);
    chest.rotation.set(.033+.023*breath-.067*knock,-.055+.057*knock,-.069*knock);
    neck.rotation.x=.043-.171*follow;
    head.rotation.set(.053+.037*sin(time*2.19-.6)+.069*wave(.144,14),
      -.24+.035*drift+.103*follow,-.04-.106*follow);
    hem.rotation.set(.023*drift,0,.025*breath+.056*follow);
    fringe.rotation.set(.047*breath,.076*drift,.078*sin(time*2-.74)+.101*wave(.157,9));
    for(const {s,shoulder,elbow,wrist,claw} of arms){
      shoulder.rotation.set(-.121-.053*s+.108*follow,.09*s,.043*s*(breath-.26)+.138*s*knock);
      elbow.rotation.set(-.16-.068*s+.074*sin(time*1.79+s)-.193*follow,.071*drift,-s*.045);
      wrist.rotation.x=-.104+.089*sin(time*2.28+s)+.14*follow;
      claw.rotation.x=-.09+.081*drift+.131*follow;
    }
    for(const {s,j,a,b,c} of tails){
      const t=time*2+j*1.747+s;
      const response=s>0 ? .58 : 1;
      a.rotation.z=s*.04*cos(t)+.041*wave(.04,10);
      b.rotation.set(.082*sin(t-.62),.071*breath,response*(.114*cos(t-.73)+.121*wave(.141,10)));
      c.rotation.set(.117*sin(t-1.2),.088*drift,response*(.161*cos(t-1.53)+.206*wave(.239,10)));
    }
  };
}
