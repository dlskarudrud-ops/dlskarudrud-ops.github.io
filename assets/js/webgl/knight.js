// Unit-height royal guard. Local +Z is forward, the origin is between the soles.
export function createKnight(THREE) {
  const knight = new THREE.Group();
  knight.name = "Royal guard";
  const {sin,cos,PI} = Math;
  const snow=0xfffaf1, steel=0xcbdcea, slate=0x73879d, mail=0x243044;
  const ink=0x090f20, ruby=0xc01535, red=0xf53641, burgundy=0x700e27;
  const gold=0xffbb40, brass=0xb7671d, honey=0xffe295, blue=0x13bcee;
  const plate=new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.35, metalness:.22, side:THREE.DoubleSide
  });
  const fabric=new THREE.MeshStandardMaterial({
    vertexColors:true, roughness:.91, side:THREE.DoubleSide
  });
  const glow=new THREE.MeshBasicMaterial({vertexColors:true});
  const colors=new Map();
  let positions=[], tints=[];
  function face(color,...points) {
    if (!colors.has(color)) colors.set(color,new THREE.Color(color));
    const c=colors.get(color);
    for(let i=2;i<points.length;i++) {
      positions.push(...points[0],...points[i-1],...points[i]);
      for(let j=0;j<3;j++) tints.push(c.r,c.g,c.b);
    }
  }
  function mount(parent,x=0,y=0,z=0,material=plate) {
    const geom=new THREE.BufferGeometry();
    geom.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    geom.setAttribute("color",new THREE.Float32BufferAttribute(tints,3));
    geom.computeVertexNormals();
    positions=[];
    tints=[];
    const part=new THREE.Mesh(geom,material);
    part.position.set(x,y,z);
    parent.add(part);
    return part;
  }
  // Each profile row describes height, transverse radius, depth and fore/aft offset.
  function shell(rows,n=16,x=0) {
    let last;
    for (const [height,width,depth,z,color] of rows) {
      const ring=Array.from({length:n},(_,i)=>[x+width*sin(i*2*PI/n),height,z+depth*cos(i*2*PI/n)]);
      if(last) for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        face(color,last[i],last[j],ring[j],ring[i]);
      }
      last=ring;
    }
  }
  function oval(color,x,y,z,w,h,d,n=10) {
    shell(Array.from({length:9},(_,i)=>{
      const a=i*PI/8;
      return [y-h*cos(a),w*sin(a),d*sin(a),z,color];
    }),n,x);
  }
  function badge(color,x,y,z,w,h) {
    const rim=[[x,y+h,z],[x-w,y,z],[x,y-h,z],[x+w,y,z]];
    for(let i=0;i<4;i++) face(color,rim[i],rim[(i+1)%4],[x,y,z+.013]);
  }
  function crest(x,y,z,k) {
    badge(honey,x,y,z,.021*k,.055*k);
    for(const s of [-1,1]) {
      face(gold,[x+s*.024*k,y,z],[x+s*.054*k,y+.027*k,z],
        [x+s*.041*k,y-.008*k,z],[x+s*.013*k,y-.034*k,z]);
    }
  }

  // Breastplate, faulds and the banner hanging below the belt.
  shell([[.213,0,0,0],[.213,.148,.112,0,mail],[.229,.149,.114,0,gold],
    [.278,.122,.099,0,steel],[.288,.125,.102,0,brass],[.317,.123,.1,0,mail],
    [.329,.13,.105,0,gold],[.411,.158,.126,0,snow],[.462,.137,.108,0,steel],
    [.474,.12,.101,0,brass],[.496,.125,.121,0,ruby],[.511,.094,.084,0,red],
    [.512,0,0,0,burgundy]]);
  function tabard(w,y,z,c) {
    face(c,[-w,.328,z],[-w,y+.034,z+.018],[0,y,z+.022],[w,y+.034,z+.018],[w,.328,z]);
  }
  tabard(.069,.157,.118,gold);
  tabard(.059,.171,.123,ruby);
  crest(0,.244,.144,.85);
  badge(brass,0,.311,.133,.046,.034);
  badge(honey,0,.315,.143,.033,.024);
  badge(gold,0,.403,.13,.05,.057);
  badge(ruby,0,.403,.143,.028,.038);
  for(const s of [-1,1]) {
    oval(gold,.113*s,.454,.076,.024,.024,.024);
    face(brass,[s*.038,.407,.123],[s*.12,.448,.072],[s*.1,.413,.102],[s*.047,.386,.122]);
  }
  const body=mount(knight);

  // Helmet pivots at the neck. The full-width eye slit is recessed between two lips.
  shell([[-.025,0,0,0],[-.017,.103,.103,.006,mail],[.002,.152,.154,.009,brass],
    [.016,.165,.17,.011,gold],[.069,.195,.186,.009,steel],[.089,.204,.194,.01,snow],
    [.097,.203,.191,.01,gold],[.105,.19,.174,.008,mail],[.187,.193,.18,.008,ink],
    [.198,.214,.205,.008,brass],[.218,.218,.209,.008,gold],[.228,.211,.203,.008,honey],
    [.273,.201,.193,.005,snow],[.318,.17,.167,0,snow],[.353,.113,.123,0,steel],
    [.371,.047,.057,0,snow],[.372,0,0,0,gold]],24);
  for(const s of [-1,1]) {
    oval(steel,s*.175,.141,-.005,.05,.103,.113);
    oval(brass,s*.205,.154,.018,.026,.063,.065);
    oval(gold,s*.222,.154,.018,.018,.041,.044);
    oval(ruby,s*.237,.154,.018,.009,.023,.024);
    // Slanted breathing slots cut across the lower face guard.
    for(let i=0;i<3;i++) {
      const x=.04+i*.03;
      const slot=(u,v)=>[s*u,v,.012+(.169+.245*v)*Math.sqrt(1-(u/.191)**2)];
      face(mail,slot(x,.04),slot(x+.012,.041),slot(x+.017,.078),slot(x+.004,.078));
    }
  }
  const ridge=[[.087,.209,.009],[.19,.205,.019],[.221,.221,.025],[.271,.204,.021],
    [.319,.173,.018],[.36,.115,.017],[.38,.012,.016]];
  for(let i=1;i<ridge.length;i++) {
    const [a,b,w]=ridge[i-1], [c,d,v]=ridge[i];
    for(const s of [-1,1]) face(s>0?gold:honey,[0,a,b+.012],[s*w,a,b],[s*v,c,d],[0,c,d+.012]);
  }
  badge(brass,0,.242,.219,.054,.065);
  badge(gold,0,.242,.228,.046,.055);
  badge(ruby,0,.242,.239,.025,.036);
  shell([[.35,.052,.056,0],[.376,.056,.056,0,brass],[.397,.042,.046,0,gold],
    [.406,.046,.052,0,honey]],12);
  const head=mount(body,0,.481);
  for (const s of [-1,1]) {
    oval(0xffad26,s*.074,.145,.178,.024,.036,.014);
    oval(0xfff8bf,s*.074,.147,.188,.014,.028,.008);
  }
  mount(head,0,0,0,glow);

  // The plume spills over the back of the helmet in three swept locks.
  for(const s of [0,-1,1]) {
    const x=s*.035, h=s===0?0:-.023;
    shell([[-.114,0,0,-.228],[-.049,.026,.031,-.212,burgundy],
      [.038,.041,.061,-.167,ruby],[.086+h,.044,.093,-.091,red],
      [.114+h,.031,.061,-.061,ruby],[.122+h,0,0,-.067,red]],10,x);
  }
  oval(ruby,0,.046,-.023,.064,.06,.057);
  const plume=mount(head,0,.392,0,fabric);

  // A pleated mantle with a woven hem. Deform one shared grid every pose.
  const rows=[0,.21,.49,.72,.89,.935,1], columns=19;
  const capeVertices=[];
  for(let j=0;j<rows.length;j++) for(let i=0;i<columns;i++) {
    capeVertices.push([i/(columns-1)*2-1,rows[j]]);
  }
  const indexes=[];
  for(let j=1;j<rows.length;j++) for(let i=1;i<columns;i++) {
    const d=j*columns+i,b=d-columns;
    indexes.push(b-1,b,d,d,d-1,b-1);
  }
  for(const k of indexes) {
    const [u,v]=capeVertices[k];
    const tint=new THREE.Color(Math.abs(u)>.97 || v===.935 ? gold : v===1?burgundy:ruby);
    positions.push(0,0,0);
    tints.push(tint.r,tint.g,tint.b);
  }
  const cape=mount(body,0,.468,-.12,fabric);
  cape.frustumCulled=false;

  const boots=[],arms=[];
  for(const s of [-1,1]) {
    shell([[0,0,0,.029],[0,.073,.105,.029,ink],[.027,.074,.107,.029,mail],
      [.05,.073,.105,.029,slate],[.069,.066,.099,.029,steel],
      [.092,.056,.066,0,snow],[.142,.059,.064,0,steel],
      [.158,.065,.068,0,gold],[.171,.062,.063,0,brass],
      [.194,.055,.055,0,mail],[.255,.049,.049,0,mail],[.259,0,0,0,mail]],12);
    oval(snow,0,.16,.054,.052,.047,.03);
    badge(gold,0,.161,.084,.022,.03);
    boots.push(mount(knight,s*.084));
    shell([[-.122,.039,.042,0],[-.049,.054,.058,0,mail],
      [-.046,.086,.083,0,brass],[-.029,.087,.085,0,gold],
      [.015,.082,.08,0,snow],[.043,.061,.059,0,steel],
      [.055,.026,.031,0,snow],[.057,0,0,0,gold]],12);
    oval(gold,0,-.006,.081,.015,.015,.012);
    const arm=mount(body,s*.164,.441,0);
    shell([[-.098,.038,.034,0],[-.083,.049,.047,0,mail],
      [-.07,.054,.051,0,brass],[-.058,.054,.054,0,gold],
      [-.018,.058,.053,0,snow],[0,.05,.046,0,slate],[.014,0,0,0,mail]],12);
    oval(mail,0,-.11,0,.054,.052,.054);
    oval(steel,0,-.105,.024,.048,.039,.04);
    const elbow=mount(arm,0,-.105);
    arms.push({arm,elbow});
  }

  // Convex buckler and the same winged lozenge as the castle standards.
  function shieldBand(r1,z1,r2,z2,color) {
    for(let i=0;i<24;i++) {
      const a=i*PI/12,b=a+PI/12;
      face(color,[r1*cos(a),r1*sin(a),z1],[r2*cos(a),r2*sin(a),z2],
        [r2*cos(b),r2*sin(b),z2],[r1*cos(b),r1*sin(b),z1]);
    }
  }
  shieldBand(0,0,.129,0,mail);
  shieldBand(.129,0,.132,.022,brass);
  shieldBand(.132,.022,.118,.033,gold);
  shieldBand(.118,.033,.107,.03,honey);
  shieldBand(.107,.03,.093,.037,mail);
  shieldBand(.093,.037,0,.054,ruby);
  for(let i=0;i<8;i++) oval(brass,.119*cos(i*PI/4),.119*sin(i*PI/4),.033,.009,.009,.007,6);
  crest(0,0,.056,1.32);
  const shield=mount(arms[1].elbow,0,-.106,.058);

  // Diamond-section blade with a fuller, swept quillons and a set sapphire.
  shell([[-.134,0,0,0],[-.11,.031,.031,0,gold],[-.084,.018,.019,0,brass],
    [.066,.017,.017,0,mail],[.079,.036,.026,0,gold]],8);
  const blade=[[.077,.042],[.146,.053],[.181,.04],[.459,.031],[.56,0]];
  for(const s of [-1,1]) {
    const rim=[[0,.055],[.093,.069],[.132,.108],[.084,.093],[0,.099]];
    for(let i=0;i<rim.length;i++) {
      const [x,y]=rim[i],[u,v]=rim[(i+1)%rim.length];
      face(brass,[s*x,y,-.019],[s*u,v,-.019],[s*u,v,.019],[s*x,y,.019]);
      for(const f of [-1,1]) face(i<2?gold:honey,[s*x,y,f*.019],[s*u,v,f*.019],[s*.052,.078,f*.029]);
    }
    for(let i=1;i<blade.length;i++) {
      const [y,w]=blade[i-1],[v,r]=blade[i];
      for(const f of [-1,1]) face(s===f?snow:steel,[0,y,f*w*.45],[s*w,y,0],[s*r,v,0],[0,v,f*r*.45]);
    }
    face(slate,[0,.124,s*.026],[-.012,.158,s*.021],[0,.432,s*.016],[.012,.158,s*.021]);
    badge(gold,0,.089,s*.03,.046,.053);
  }
  badge(blue,0,.091,.045,.026,.032);
  const sword=mount(arms[0].elbow,0,-.11,0);
  const tip=new THREE.Object3D();
  tip.position.y=.56;
  sword.add(tip);
  knight.userData.swordTip=tip;
  const bladeAngle=new THREE.Euler();
  const wrist=new THREE.Quaternion();

  knight.userData.pose=(phase=0,walking=0,salute=0,time=0)=>{
    const swing=sin(phase)*walking, breath=sin(time*3.1);
    body.position.set(-.015*swing,.005*breath+.019*walking*cos(2*phase)+.014*salute,0);
    body.rotation.set(.072*walking-.055*salute,.17*swing+.18*salute,-.046*swing-.075*salute);
    head.rotation.set(-.064-.18*salute-.052*walking,-.11*swing-.4*salute,.044*salute);
    plume.rotation.x=.06*breath+.095*walking*sin(phase*2-.5)-.11*salute;
    plume.rotation.z=.26+.05*breath+.14*salute;
    for(let i=0;i<2;i++) {
      const s=i*2-1, boot=boots[i], {arm,elbow}=arms[i];
      const lift=walking*Math.max(0,s*cos(phase));
      boot.position.set(s*(.084+.021*salute),.065*lift,.091*s*swing+.032*s*salute);
      boot.rotation.set(.26*lift,-.1*s,0);
      const reach=i===0?salute:0;
      arm.rotation.set(-.072+.32*s*swing-.1*reach,0,s*(.37+1.48*reach+.14*salute),"ZXY");
      elbow.rotation.set(-.56-.17*s*swing+.42*reach,0,s*(.092+.33*reach),"ZXY");
    }
    shield.rotation.set(.63+.15*swing,.26,-.47-.14*salute);
    // Counter-rotate the hand so that raising the elbow does not swing the
    // cutting edge across the face. Keep the blade angled away from the visor.
    wrist.multiplyQuaternions(arms[0].arm.quaternion,arms[0].elbow.quaternion).invert();
    bladeAngle.set(.62-.47*salute-.08*swing,-.22+.14*salute,
      1.89-1.36*salute+.06*swing,"ZXY");
    sword.quaternion.setFromEuler(bladeAngle).premultiply(wrist);
    const p=cape.geometry.attributes.position;
    for(let i=0;i<indexes.length;i++) {
      const [u,v]=capeVertices[indexes[i]];
      const wave=sin(4*u+time*5-3*v);
      p.setXYZ(i,u*(.144+.177*v)+v*(.034*wave-.042-.057*salute),
        -v*(.437-.028*u*u-.044*walking)+.018*v*wave,
        -.054*v-.042*v*v-.129*v*walking+.027*v*cos(4*PI*u)+.035*v*wave);
    }
    cape.geometry.computeVertexNormals();
    p.needsUpdate=true;
  };
  knight.userData.pose();
  return knight;
}
