// The face is drawn in cylindrical UV space so its features stay on the
// rounded cheeks during the walk, head turn and salute.
function complexion(T, eyesClosed, smile) {
  const canvas = document.createElement("canvas");
  canvas.width=1024;
  canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.translate(512,0);
  const skin=ctx.createLinearGradient(0,110,0,506);
  for (const [p,c] of [[0,"#ca8884"],[.41,"#ffcfb8"],[.7,"#ffe3cd"],[.93,"#ffdcc3"],[1,"#e99c93"]]) {
    skin.addColorStop(p,c);
  }
  ctx.fillStyle=skin;
  ctx.fillRect(-512,0,1024,512);
  ctx.lineJoin="round";
  ctx.lineCap="round";
  function line(path,c,width=0) {
    if (width) {
      ctx.lineWidth=width;
      ctx.strokeStyle=c;
      ctx.stroke(new Path2D(path));
    } else {
      ctx.fillStyle=c;
      ctx.fill(new Path2D(path));
    }
  }
  function disc(x,y,w,h,fill) {
    ctx.fillStyle=fill;
    ctx.beginPath();
    ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
    ctx.fill();
  }
  const ink="#311e38";
  for(const s of [-1,1]) {
    ctx.save();
    ctx.scale(s,1);
    const pink=ctx.createRadialGradient(110,375,3,110,375,66);
    pink.addColorStop(0,"#ff788aac");
    pink.addColorStop(1,"#ff889500");
    disc(110,375,68,45,pink);
    for(let i=0;i<3;i++) line("M"+(93+i*12)+" 388 l6 -11","#e98887",3);
    line("M37 253 Q73 221 114 237 Q80 231 42 261Z","#6a415b");
    if (eyesClosed) {
      line("M33 337 Q74 355 115 321 L129 317 Q89 372 33 344Z",ink);
    } else {
      line("M29 322 Q31 275 76 275 Q118 275 120 314 Q116 371 72 371 Q30 369 29 322","#fff9f6");
      const iris=ctx.createLinearGradient(0,276,0,370);
      for(const [p,c] of [[0,"#151836"],[.34,"#103359"],[.68,"#007f9c"],[.91,"#2fe5dc"],[1,"#c8fff0"]]) iris.addColorStop(p,c);
      disc(70,321,37,50,ink);
      disc(70,321,33,45,iris);
      disc(69,314,17,31,"#122043");
      line("M47 342 Q71 372 95 337 Q75 382 47 342","#9effdf");
      disc(56,302,11,15,"white");
      disc(82,342,6,7,"#fffde9");
      disc(92,317,4,4,"white");
      line("M25 329 C27 274 51 266 84 264 Q106 265 121 276 L144 268 L128 287 L139 287 L119 309 Q108 283 75 282 C43 282 34 302 25 329",ink);
      line("M103 282 115 255 112 286Z",ink);
      line("M49 365 Q60 373 84 370","#7f4447",3);
    }
    ctx.restore();
  }
  disc(-2,391,3,3,"#ea9c8b");
  if (smile) {
    line("M-21 416 Q0 427 21 414 Q14 445 0 444 Q-13 443 -21 416","#913d52");
    line("M-11 435 Q0 426 12 434 Q0 448 -11 435","#ff8090");
    line("M-15 419 Q0 426 15 418 Q0 434 -15 419","#fff7ed");
  } else line("M-16 420 Q-2 433 17 418","#9f4f55",5);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function createPortrait(T, body, kit) {
  const {mount, face, oval, badge, glow}=kit;
  const {sin,cos,PI}=Math;
  const head=new T.Group();
  head.position.set(0,.496,.018);
  body.add(head);
  const skin=[complexion(T,false,false),complexion(T,true,false),complexion(T,false,true)];
  const rows=[
    [0,.006,.006,.074],[.015,.074,.069,.072],[.04,.127,.106,.061],
    [.077,.173,.148,.039],[.126,.198,.171,.027],[.18,.209,.187,.012],
    [.236,.216,.198,.001],[.29,.211,.195,-.002],[.355,.17,.167,-.014],
    [.409,.09,.09,-.018],[.435,.002,.002,-.01]
  ];
  const vertices=[],uv=[],tri=[];
  const n=48;
  rows.forEach(([y,w,d,z],j)=>{
    for(let i=0;i<=n;i++){
      const a=(i/n-.5)*2*PI;
      vertices.push(w*sin(a),y,z+d*cos(a));
      uv.push(i/n,y/.435);
      if (j && i){
        const b=j*(n+1)+i;
        tri.push(b-n-2,b-n-1,b,b-n-2,b,b-1);
      }
    }
  });
  const faceGeo=new T.BufferGeometry();
  faceGeo.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  faceGeo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  faceGeo.setIndex(tri);
  const cheeks=new T.Mesh(faceGeo,new T.MeshBasicMaterial({map:skin[0]}));
  head.add(cheeks);

  // Each lock follows a ridge. The two flanks and the thin lilac hem use
  // separate tones to retain the illustration's silhouette at mobile size.
  const dark=0x4c4169, violet=0x7765a3, silk=0xb5b1eb, pearl=0xebeaff;
  const scarlet=0xe7234f, claret=0x841536, blush=0xff6170;
  const brass=0xa35725, gold=0xffbf45, light=0xffe8a0;
  const hair=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  function lock(points,widths,axis=[1,0,0],shade=0){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const across=new T.Vector3(...axis).normalize();
    let previous;
    const count=16;
    for(let j=0;j<=count;j++){
      const t=j/count, u=t*(widths.length-1), i=Math.min(widths.length-2,Math.floor(u));
      const w=widths[i]+(u-i)*(widths[i+1]-widths[i]);
      const p=curve.getPoint(t), tangent=curve.getTangent(t);
      const normal=new T.Vector3().crossVectors(tangent,across).normalize();
      const right=new T.Vector3().crossVectors(normal,tangent).normalize();
      const sections=[[-1,0],[-.89,.2],[-.55,.38],[.15,.53],[.82,.29],[1,0],[.35,-.34],[-.51,-.29]];
      const ring=sections.map(([x,z])=>p.clone().addScaledVector(right,w*x).addScaledVector(normal,w*z).toArray());
      if(previous){
        const highlight=j===8 && shade===0;
        const colors=[dark,shade?violet:silk,highlight?0xffffff:shade?silk:pearl,highlight?pearl:silk,violet,dark,violet,dark];
        for(let k=0;k<ring.length;k++){
          const next=(k+1)%ring.length;
          face(colors[k],previous[k],previous[next],ring[next],ring[k]);
        }
      }
      previous=ring;
    }
  }
  oval(violet,0,.217,-.066,.25,.25,.218,26);
  oval(silk,0,.293,-.042,.246,.193,.223,28);
  for(const s of [-1,1]) {
    oval(0xffb59c,s*.204,.125,.019,.036,.055,.024);
    // Long side locks frame the cheeks and flick out over the pauldrons.
    lock([[s*.104,.433,.025],[s*.208,.298,.078],[s*.218,.12,.071],[s*.226,.035,.056],[s*.287,-.032,.08]],
      [.06,.071,.059,.043,0],[.8,0,-s*.55],1);
    lock([[s*.099,.42,.071],[s*.188,.292,.131],[s*.197,.169,.119],[s*.181,.077,.127],[s*.167,.005,.165]],
      [.06,.056,.036,.028,0],[.88,0,-s*.4]);
    lock([[s*.091,.398,-.08],[s*.211,.246,-.125],[s*.195,.081,-.129],[s*.26,-.021,-.157]],
      [.054,.076,.067,0],[.63,0,-s*.77],1);
  }
  // Swept fringe. The bangs break at the brow and leave both irises clear.
  lock([[-.033,.46,-.01],[-.124,.395,.119],[-.181,.282,.151],[-.207,.19,.127]],
    [.05,.088,.056,0],[.81,0,.51]);
  lock([[.024,.452,-.02],[.12,.396,.13],[.181,.289,.16],[.209,.209,.14]],
    [.062,.091,.052,0],[.85,0,-.51]);
  lock([[-.04,.455,.027],[-.086,.392,.144],[-.107,.292,.192],[-.174,.178,.158]],
    [.066,.088,.062,0],[.96,0,.22]);
  lock([[-.015,.46,.031],[.07,.388,.155],[.111,.288,.193],[.162,.221,.181]],
    [.062,.089,.07,0],[.94,0,-.22]);
  lock([[-.007,.47,.02],[.007,.414,.15],[-.022,.312,.202],[-.061,.231,.209],[-.029,.177,.201]],
    [.049,.069,.071,.047,0]);
  lock([[.012,.43,.113],[.031,.35,.201],[.036,.275,.212],[.058,.224,.206]],
    [.04,.049,.034,0]);
  // A narrow split curl at the crown.
  lock([[-.04,.444,-.008],[.011,.501,.006],[.073,.531,.009],[.123,.502,.023]],
    [.014,.019,.012,0],[0,0,1]);
  mount(head,0,0,0,hair);

  // Gold, feather-shaped hair clips. A star-cut stone matches the shield.
  for (const s of [-1,1]){
    const clip=(x,y,z)=>[s*x,y,z];
    for(let i=0;i<3;i++){
      const base=.204+i*.019;
      const a=clip(.19,.217-i*.017,.182);
      const b=clip(.211,.29-i*.017,.16);
      const end=clip(base+.074,.393-i*.053,.126);
      const c=clip(.254,.278-i*.02,.134);
      const mid=clip(.227,.283-i*.02,.17);
      face(gold,a,b,mid,c);
      face(light,mid,b,end);
      face(brass,c,mid,end);
    }
    badge(brass,.203*s,.224,.192,.039,.061);
    badge(light,.203*s,.224,.199,.032,.052);
    badge(0x00c9d0,.203*s,.224,.208,.019,.034);
    oval(gold,.222*s,.083,.115,.013,.022,.014);
    badge(0x2ccbd6,.221*s,.041,.117,.015,.028);
  }
  mount(head,0,0,0,glow);
  const tie=new T.Group();
  tie.position.set(.119,.367,-.184);
  head.add(tie);
  // Satin bow anchored to the ponytail tie, with a separate trailing ribbon.
  for (const s of [-1,1]) {
    const knot=[0,.01,.003];
    const a=[s*.134,.124,.043], b=[s*.149,.036,.04], c=[s*.125,-.013,.051];
    face(scarlet,knot,a,b);
    face(claret,knot,b,c);
    face(blush,knot,[s*.104,.095,.046],[s*.116,.065,.052]);
    face(claret,knot,a,[s*.143,.08,-.07],b);
    face(scarlet,knot,b,[s*.143,.08,-.07],c);
  }
  oval(scarlet,0,.009,-.009,.061,.051,.054);
  badge(gold,0,.01,.049,.024,.04);
  mount(tie,0,0,0,hair);

  const pony=new T.Group();
  tie.add(pony);
  lock([[0,0,0],[.14,.015,-.082],[.26,-.136,-.122],[.3,-.388,-.145],[.449,-.475,-.15]],
    [.049,.128,.135,.09,0],[.91,0,-.36],1);
  lock([[0,.01,0],[.14,.045,-.062],[.242,-.086,-.106],[.282,-.285,-.112],[.405,-.379,-.123]],
    [.073,.118,.129,.078,0],[.95,0,-.3]);
  lock([[0,0,-.03],[.123,-.054,-.12],[.178,-.24,-.178],[.214,-.437,-.207],[.294,-.536,-.19]],
    [.07,.114,.123,.07,0],[.94,0,-.22],1);
  lock([[0,.036,.01],[.14,.073,-.025],[.29,-.025,-.073],[.369,-.215,-.09]],
    [.04,.07,.063,0]);
  mount(pony,0,0,0,hair);
  const ribbon=[[.044,.041,.048],[.174,-.048,.024],[.273,-.216,.024],[.404,-.263,-.02]];
  for(let i=1;i<ribbon.length;i++){
    const a=ribbon[i-1], b=ribbon[i];
    const offset=(v,d)=>[v[0]+d,v[1]+d,v[2]];
    face(i===2?claret:scarlet,offset(a,-.027),offset(b,-.027),offset(b,.027),offset(a,.027));
    face(gold,offset(a,.019),offset(b,.019),offset(b,.025),offset(a,.025));
  }
  const streamer=mount(pony,0,0,0,hair);
  return function pose(phase,walking,salute,t,turn){
    const beat=sin(phase-.65)*walking;
    head.rotation.set(-.118-.072*salute-.085*walking,-.072*beat-.52*turn-.14*salute,.04*salute);
    pony.rotation.set(.093*sin(3.7*t)+.19*beat,.24*beat+.13*salute,
      .076*sin(3.4*t)+.082*walking*sin(phase*2-.85)+.13*salute);
    streamer.rotation.z=.09*cos(t*5)+.12*beat;
    const blink=(t>2.61 && t<2.715) || (t>4.04 && t<4.14);
    cheeks.material.map=skin[blink?1:salute>.66?2:0];
  };
}
