// The face is drawn in cylindrical UV space so its features stay on the
// rounded cheeks during the walk, head turn and salute.
function complexion(T, eyesClosed, smile, wink=false) {
  const canvas = document.createElement("canvas");
  canvas.width=1024;
  canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.translate(512,0);
  const skin=ctx.createLinearGradient(0,110,0,506);
  for (const [p,c] of [[0,"#d38896"],[.4,"#ffd6cc"],[.62,"#fff1e7"],[.88,"#ffe6d9"],[1,"#f5afb0"]]) {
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
  const ink="#241634";
  for(const s of [-1,1]) {
    ctx.save();
    ctx.scale(s,1);
    const rim=ctx.createLinearGradient(64,0,198,0);
    rim.addColorStop(0,"#ea828500");
    rim.addColorStop(1,"#c96286a0");
    ctx.fillStyle=rim;
    ctx.fillRect(64,0,444,512);
    ctx.save();
    ctx.translate(103,378);
    ctx.scale(1,.41);
    const pink=ctx.createRadialGradient(0,0,0,0,0,84);
    pink.addColorStop(0,"#ff668783");
    pink.addColorStop(1,"#ff829100");
    disc(0,0,84,84,pink);
    ctx.restore();
    for(let i=0;i<3;i++) line("M"+(87+i*12)+" 385 l6 -9","#eb7783",2.5);
    disc(116,372,6,3,"#fff3de");
    line("M31 261 Q77 236 115 254 Q77 245 36 269Z","#856080");
    if (wink && s===1) {
      line("M27 342 Q63 294 110 311 L131 300 L123 315 L134 318 L114 328 Q72 311 27 342Z",ink);
      line("M38 348 Q72 323 104 335","#d17e79",3);
    } else if (eyesClosed) {
      line("M25 327 Q67 355 111 319 L135 312 Q84 375 25 327Z",ink);
    } else {
      ctx.save();
      const eye=new Path2D("M25 329 Q39 264 115 296 C113 352 91 368 64 368 Q32 361 25 329Z");
      ctx.clip(eye);
      ctx.fillStyle="#fffbff";
      ctx.fill(eye);
      line("M20 332 Q59 291 120 313 V260 H20Z","#baadd5");
      const iris=ctx.createLinearGradient(0,286,0,358);
      for(const [p,c] of [[0,"#191233"],[.33,"#28205c"],[.59,"#1761a0"],[.84,"#0dd3da"],[1,"#bcfff3"]]) iris.addColorStop(p,c);
      disc(64,317,35,50,"#131339");
      disc(64,316,31,47,iris);
      disc(64,311,15,27,"#191338");
      line("M43 329 Q62 353 87 327 Q67 369 43 329","#84ffff");
      line("M64 332 67 342 76 345 67 347 64 355 61 347 54 345 61 342Z","#fff7ce");
      // Both eyes catch the same light, even though the lash shapes mirror.
      disc(64-14*s,306,10,11,"#fff");
      disc(65+17*s,331,5,6,"#fffef4");
      disc(65+10*s,316,3,3,"#adf5ff");
      ctx.restore();
      line("M32 300 Q66 263 111 279 Q70 270 32 300","#c98b93");
      line("M21 331 C31 290 58 263 95 279 Q113 289 135 274 L125 291 L138 290 L111 313 Q51 269 21 331Z",ink);
      line("M100 287 119 265 113 291Z M110 298 136 294 108 316Z",ink);
      line("M86 357 Q103 347 113 322 Q112 347 86 357Z","#633149");
      line("M44 355 Q62 363 81 358","#9d6465",2.5);
    }
    ctx.restore();
  }
  line("M-1 375 -6 383 0 384","#e6a196",3);
  if (wink) {
    line("M-26 407 Q0 416 27 404 Q6 447 -26 407Z","#9b384d");
    line("M-15 418 Q1 411 16 417 Q2 434 -15 418Z","#fa8191");
  } else if (smile) {
    line("M-29 405 Q-1 420 29 401 Q5 447 -29 405Z","#932e49");
    line("M-12 419 Q0 414 13 417","#fd8996",5);
  } else line("M-18 409 Q0 421 19 406","#a44960",4);
  disc(1,431,9,2.5,"#ffffffcd");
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
  const neutral=complexion(T,false,false), closed=complexion(T,true,false);
  const smiling=complexion(T,false,true), wink=complexion(T,false,true,true);
  const rows=[
    [0,.006,.006,.115],[.009,.041,.04,.115],[.036,.093,.082,.102],
    [.076,.141,.134,.062],[.105,.165,.149,.047],[.135,.184,.165,.036],[.18,.201,.184,.017],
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
  const cheeks=new T.Mesh(faceGeo,new T.MeshBasicMaterial({map:neutral}));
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
  oval(violet,0,.263,-.077,.25,.198,.209,26);
  oval(silk,0,.293,-.042,.246,.193,.223,28);
  for(const s of [-1,1]) {
    oval(0xffb59c,s*.204,.125,.019,.036,.055,.024);
    // Long side locks frame the cheeks and flick out over the pauldrons.
    lock([[s*.104,.433,.025],[s*.208,.298,.078],[s*.218,.12,.071],[s*.226,.035,.056],[s*.287,-.032,.08]],
      [.06,.071,.059,.043,0],[.8,0,-s*.55],1);
    lock([[s*.099,.42,.071],[s*.188,.292,.131],[s*.193,.169,.119],[s*.17,.077,.127],[s*.141,-.018,.165]],
      [.06,.056,.039,.032,0],[.88,0,-s*.4]);
    lock([[s*.167,.27,.136],[s*.161,.174,.159],[s*.154,.095,.162],[s*.128,.053,.151]],
      [.024,.019,.014,0],[.97,0,-s*.28]);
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
  lock([[-.007,.47,.02],[.007,.414,.15],[-.019,.312,.202],[-.038,.257,.208],[-.012,.202,.215]],
    [.049,.069,.066,.038,0]);
  lock([[-.079,.413,.127],[-.127,.327,.174],[-.137,.261,.19],[-.172,.191,.166]],
    [.032,.036,.018,0],[.93,0,.28]);
  lock([[.012,.43,.113],[.031,.35,.201],[.036,.275,.212],[.058,.224,.206]],
    [.04,.049,.034,0]);
  // Short tapered strands break up the edge of the fringe above the lashes.
  lock([[.035,.399,.14],[.078,.337,.199],[.118,.259,.205],[.156,.236,.191]],
    [.02,.029,.017,0],[.98,0,-.18]);
  lock([[-.049,.386,.162],[-.079,.328,.207],[-.082,.277,.218],[-.067,.235,.221]],
    [.018,.023,.014,0]);
  // A narrow split curl at the crown.
  lock([[-.04,.444,-.008],[.011,.517,.006],[.078,.554,.009],[.139,.511,.023]],
    [.018,.022,.013,0],[.71,.7,0]);
  mount(head,0,0,0,hair);

  // Gold, feather-shaped hair clips. A star-cut stone matches the shield.
  for (const s of [-1,1]){
    const clip=(x,y,z)=>[s*x,y,z];
    for(let i=0;i<3;i++){
      const base=.204+i*.019;
      const a=clip(.19,.217-i*.017,.182);
      const b=clip(.211,.29-i*.017,.16);
      const end=clip(base+.104,.393-i*.053,.159);
      const c=clip(.254,.278-i*.02,.134);
      const mid=clip(.227,.283-i*.02,.17);
      face(gold,a,b,mid,c);
      face(light,mid,b,end);
      face(brass,c,mid,end);
    }
    badge(brass,.203*s,.224,.192,.039,.061);
    badge(light,.203*s,.224,.199,.032,.052);
    badge(0x00c9d0,.203*s,.224,.208,.019,.034);
    badge(0xe4ffff,.2*s,.235,.221,.006,.014);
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
    head.rotation.set(-.118-.113*salute-.085*walking,-.072*beat-.43*turn+.102*salute,.089*salute,"YXZ");
    pony.rotation.set(.093*sin(3.7*t)+.19*beat,.24*beat+.13*salute,
      .076*sin(3.4*t)+.082*walking*sin(phase*2-.85)+.13*salute);
    streamer.rotation.z=.09*cos(t*5)+.12*beat;
    const blink=(t>2.61 && t<2.715) || (t>4.04 && t<4.14);
    const flourish=t>3.54 && t<3.89;
    cheeks.material.map=blink ? closed : flourish ? wink : salute>.66 ? smiling : neutral;
  };
}
