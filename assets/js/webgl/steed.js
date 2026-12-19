// Silver-maned courser. +Z forward, Y up. Each moving part is batched
// independently so the rider, tack and legs share the same gait clock.
export function createSteed(T) {
  const horse = new T.Group();
  horse.name = 'Moonrise';
  const {sin,cos,PI} = Math, tau = PI*2;
  const ink=0x111528, night=0x20243d, bay=0x333955, slate=0x485372;
  const ivory=0xfff9e8, pearl=0xd3dff5, mist=0x98adda, lilac=0x697bb1;
  const bronze=0x955021, gold=0xf0ab38, gilt=0xffde8c, teal=0x23e6ec;
  const velvet=0x771435, ruby=0xc72a46, rose=0xf14b57;
  const coat = new T.MeshStandardMaterial({
    vertexColors:true, roughness:.69, metalness:.06, side:T.DoubleSide
  });
  const cel = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const colors = new Map();
  let vertices=[], shades=[];
  function face(tint,...points) {
    if (!colors.has(tint)) colors.set(tint,new T.Color(tint));
    const c=colors.get(tint);
    for(let i=2;i<points.length;i++) {
      vertices.push(...points[0],...points[i-1],...points[i]);
      for(let j=0;j<3;j++) shades.push(c.r,c.g,c.b);
    }
  }
  function mount(parent,material=coat,x=0,y=0,z=0) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    vertices=[];
    shades=[];
    return mesh;
  }
  function join(a,b,tint) {
    for(let i=0;i<a.length;i++) {
      const j=(i+1)%a.length;
      face(Array.isArray(tint)?tint[i]:tint,a[i],a[j],b[j],b[i]);
    }
  }
  // Cross sections in XZ or XY planes for vertical or longitudinal lofts.
  function loft(rows,alongZ=false,n=12) {
    let last;
    for(const [x,y,z,w,h,tint] of rows) {
      const ring=Array.from({length:n},(_,i)=>{
        const a=tau*i/n,u=x+w*sin(a),v=h*cos(a);
        return alongZ?[u,y-v,z]:[u,y,z+v];
      });
      if(last) join(last,ring,tint);
      last=ring;
    }
  }
  function oval(c,x,y,z,w,h,d,n=10) {
    loft(Array.from({length:7},(_,i)=>{
      const a=i*PI/6;
      return [x,y-h*cos(a),z,w*sin(a),d*sin(a),c];
    }),false,n);
  }
  // Section plane is perpendicular to the tangent. Broad, creased ribbons
  // form the mane and tail, round sections form piping and leather straps.
  function sweep(points,widths,palette,axis=[1,0,0],length=10) {
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const ref=new T.Vector3(...axis);
    const section=Array.isArray(palette)?
      [[-1,0],[-.77,.35],[-.14,.58],[.23,.53],[.83,.27],[1,0],[.46,-.42],[-.57,-.34]]:
      Array.from({length:6},(_,i)=>[cos(i*tau/6),sin(i*tau/6)]);
    let last;
    for(let i=0;i<=length;i++) {
      const t=i/length,k=t*(widths.length-1),j=Math.min(widths.length-2,Math.floor(k));
      const w=widths[j]+(k-j)*(widths[j+1]-widths[j]);
      const p=curve.getPoint(t),v=curve.getTangent(t);
      const h=new T.Vector3().crossVectors(v,ref).normalize();
      const u=new T.Vector3().crossVectors(h,v).normalize();
      const row=section.map(([a,b])=>p.clone().addScaledVector(u,a*w).addScaledVector(h,b*w).toArray());
      if(last) join(last,row,palette);
      last=row;
    }
  }
  const line=(points,w,c,axis=[1,0,0])=>sweep(points,[w,w],c,axis,points.length*2);
  const frost=[lilac,mist,pearl,ivory,pearl,mist,lilac,pearl];
  const moon=[mist,pearl,ivory,0xffffff,pearl,lilac,mist,pearl];
  const shade=[lilac,mist,pearl,mist,lilac,lilac,mist,pearl];

  // Barrel, rounded quarters, shoulders and raised withers.
  loft([[0,.418,-.513,0,0],[0,.423,-.484,.108,.107,night],
    [0,.416,-.417,.169,.177,bay],[0,.415,-.313,.189,.196,slate],
    [0,.397,-.191,.167,.166,bay],[0,.376,-.061,.169,.16,bay],
    [0,.395,.085,.189,.171,bay],[0,.407,.198,.18,.187,bay],
    [0,.408,.284,.135,.151,bay],[0,.41,.346,.078,.106,night],
    [0,.422,.352,0,0,night]],true,16);
  for(const s of [-1,1]){
    oval(bay,s*.087,.414,-.334,.11,.162,.139);
    oval(bay,s*.094,.407,.19,.085,.148,.112);
  }
  loft([[0,.336,.203,.135,.12],[0,.452,.209,.166,.161,bay],
    [0,.561,.214,.135,.162,bay],[0,.668,.254,.113,.144,slate],
    [0,.753,.315,.098,.125,bay],[0,.803,.38,.091,.102,slate],
    [0,.816,.421,.053,.072,bay]],false,16);

  // Crimson caparison and gold hem drape over the back on both sides.
  for(const s of [-1,1]) {
    let last;
    for(const [x,y,w,z,c] of [[0,.558,.221,-.076,ruby],[.119,.548,.216,-.083,velvet],
      [.173,.461,.218,-.092,ruby],[.188,.368,.214,-.109,ruby],
      [.191,.343,.214,-.111,velvet],[.193,.324,.213,-.114,gold],[.194,.308,.212,-.115,velvet]]) {
      const row=Array.from({length:9},(_,i)=>{
        const k=i/4-1;
        return [s*(x+.022*(k<0?-k:0)),y-.05*(1-Math.abs(k))*x/.194,z+w*k];
      });
      if(last) for(let i=1;i<row.length;i++) face(c,last[i-1],last[i],row[i],row[i-1]);
      last=row;
    }
    const strap=[[s*.118,.563,.137],[s*.163,.464,.269],[s*.121,.389,.319],[0,.362,.354]];
    line(strap,.025,night,[0,1,0]);
    line(strap.map(([x,y,z])=>[x*1.09,y,z+.015]),.012,gold,[0,1,0]);
    oval(gilt,s*.17,.448,.29,.015,.025,.019);
  }
  oval(0x573343,0,.533,-.071,.152,.039,.168);
  oval(ink,0,.563,-.22,.135,.056,.042);
  const body=mount(horse);
  const saddle = new T.Group();
  saddle.position.set(0,.55,-.07);
  body.add(saddle);
  horse.userData.saddle=saddle;

  // Wing motif around a faceted pectoral stone.
  for(const s of [-1,1]){
    // Repeat the diamond and wings on the outer edge of the saddle cloth.
    const mark=(z,y)=>[s*.213,.417+y,-.204+z];
    for (const sign of [-1,1]) {
      face(gilt,mark(0,.078),mark(.039*sign,0),mark(0,-.068));
      face(ivory,mark(.033*sign,.012),mark(.085*sign,.05),
        mark(.069*sign,.008),mark(.028*sign,-.015));
      face(sign>0?teal:0x0979a1,[s*.216,.46,-.204],[s*.216,.417,-.204+sign*.022],
        [s*.216,.385,-.204]);
    }
    face(gold,[0,.456,.397],[s*.056,.362,.39],[0,.272,.372]);
    face(s<0?0x88fff5:0x0097bc,[0,.415,.401],[s*.03,.36,.398],[0,.309,.389],[0,.364,.425]);
    face(gilt,[s*.034,.392,.396],[s*.136,.458,.345],[s*.109,.403,.363],[s*.051,.353,.389]);
    face(gold,[s*.04,.348,.392],[s*.101,.382,.356],[s*.077,.338,.363],[s*.028,.327,.39]);
  }
  mount(body,cel);

  // Poll, cheek, sloping nose and rounded muzzle. Positions below are
  // relative to a joint at the base of the skull.
  loft([[0,.025,-.087,0,0],[0,.013,-.046,.085,.095,bay],
    [0,-.002,.036,.133,.132,slate],[0,-.004,.104,.124,.119,bay],
    [0,-.026,.162,.098,.098,bay],[0,-.084,.222,.084,.075,night],
    [0,-.134,.269,.074,.067,bay],[0,-.157,.305,.084,.061,slate],
    [0,-.165,.347,.064,.049,slate],[0,-.168,.363,0,0,bay]],true,16);
  for(const s of [-1,1]){
    oval(bay,s*.062,-.05,.066,.074,.09,.092);
    oval(ink,s*.047,-.153,.344,.019,.012,.011);
    oval(night,s*.038,-.178,.339,.031,.01,.011);
    loft([[s*.067,.074,.01,.043,.036],[s*.09,.127,.003,.043,.025,slate],
      [s*.106,.167,.011,.027,.022,bay],[s*.13,.202,.025,.003,.003,night]],false,8);
    face(0xaf7580,[s*.067,.111,.033],[s*.126,.188,.027],[s*.113,.123,.031]);
    oval(ink,s*.104,.006,.151,.032,.048,.027);
    const cheek=[[s*.087,.105,.048],[s*.135,.001,.056],
      [s*.115,-.077,.139],[s*.082,-.151,.258]];
    line(cheek,.015,ink);
    line(cheek.map(([x,y,z])=>[x*1.098,y,z]),.006,gold);
    oval(bronze,s*.085,-.156,.26,.017,.028,.028);
    oval(gilt,s*.098,-.156,.26,.011,.019,.019);
    oval(gold,s*.139,-.014,.059,.009,.027,.027);
  }
  function band(y,z,w,d,h,c) {
    const ring=off=>Array.from({length:16},(_,i)=>{
      const a=i*tau/16;
      return [w*sin(a),y+d*cos(a)-off*.58,z+d*cos(a)*.8+off];
    });
    join(ring(-h),ring(h),c);
  }
  band(-.121,.257,.085,.061,.021,night);
  band(-.119,.26,.088,.064,.009,gold);
  const head=mount(body,coat,0,.764,.379);
  for(const s of [-1,1]){
    oval(0x312c4b,s*.11,.005,.156,.027,.038,.026);
    oval(0x1888ab,s*.115,-.003,.159,.023,.028,.024);
    oval(ink,s*.116,.009,.161,.023,.028,.024);
    oval(ivory,s*.126,.022,.179,.009,.012,.009);
    oval(0x8af6ff,s*.119,-.016,.176,.005,.006,.005);
    oval(teal,s*.148,-.014,.059,.006,.015,.015);
  }
  // Forehead blaze tapers into a pale snip above the muzzle.
  let prev;
  for(const [z,y,w] of [[.114,.121,.062],[.154,.084,.043],[.189,.039,.022],
                         [.238,-.015,.013],[.31,-.094,.022],[.34,-.118,.009]]) {
    const row=[[-w,y,z],[0,y+.006,z],[w,y,z]];
    if(prev) for(let i=1;i<3;i++) face(pearl,prev[i-1],prev[i],row[i],row[i-1]);
    prev=row;
  }
  for(const s of [-1,1]) {
    line([[0,.064,.18],[s*.086,.075,.126],[s*.134,.046,.057]],.009,gold,[0,1,0]);
    face(gilt,[0,.102,.176],[s*.033,.068,.181],[0,.021,.204]);
    face(s<0?0x99ffff:0x0cb5dd,[0,.089,.184],[s*.018,.065,.19],[0,.043,.203]);
  }
  // Asymmetric forelock and the swept silver crest behind the ears.
  sweep([[.04,.128,.012],[.012,.153,.065],[-.058,.125,.145],[-.101,.054,.188]],
    [.038,.06,.044,0],moon);
  sweep([[-.04,.12,.01],[.016,.141,.083],[.074,.112,.14],[.103,.079,.17]],
    [.04,.045,.041,0],frost);
  mount(head,cel);

  // The mane spills over the near (-X) shoulder in broad tapering locks.
  for(const s of [-1,1]) {
    const k=s<0?1:.74;
    for(let i=4;i>=0;i--) {
      const f=i/4,y=.857-.224*f*f,z=.339-.236*f;
      sweep([[0,y-.042,z+.02],[s*.056,y+.018,z-.036],
        [s*(.134+.038*f),y-.085*k,z-.086],
        [s*(.164+.026*f),y-.18*k,z-.173+.041*f]],
        [.044,.067,.064,0],i%2?frost:moon,[0,1,-.65]);
    }
    sweep([[s*.034,.807,.337],[s*.116,.817,.276],
      [s*.144,.709,.274],[s*.149,.583,.154]],
      [.047,.052,.062,0],shade,[0,.54,-.8]);
    sweep([[s*.064,.858,.369],[s*.108,.836,.348],
      [s*.141,.734,.306],[s*.175,.667,.218]],
      [.026,.054,.051,0],moon,[0,1,-.57]);
  }
  const crest=mount(body,cel);

  // The long tail swings from the dock, keeping the tips clear of the heels.
  for(const s of [-1,1]){
    sweep([[0,0,0],[s*.04,.002,-.108],[s*.071,-.116,-.227],
      [s*.082,-.293,-.27],[s*.134,-.386,-.37]],
      [.044,.074,.083,.052,0],s<0?moon:frost,[.41,0,-1]);
    sweep([[0,-.015,0],[s*.031,-.042,-.11],[s*.045,-.218,-.143],
      [s*.04,-.373,-.216],[s*.068,-.425,-.178]],
      [.045,.066,.054,.044,0],shade,[.38,0,-1]);
  }
  sweep([[0,0,0],[0,.017,-.136],[0,-.082,-.241],
    [.018,-.158,-.341],[.019,-.273,-.416]],
    [.031,.072,.085,.036,0],moon);
  const tail=mount(body,cel,0,.514,-.439);

  // Reins are anchored at the bit and saddle and follow the nodding head.
  for(const s of [-1,1]){
    const lead=[[s*.097,.608,.639],[s*.136,.535,.405],
      [s*.173,.515,.268],[s*.165,.586,.123],[s*.104,.622,.023]];
    line(lead,.009,bronze);
    line(lead.map(([x,y,z])=>[x,y+.006,z]),.005,gilt);
  }
  const reins=mount(body);
  const legs=[];
  for (const front of [true,false]) for (const s of [-1,1]) {
    const sock=front ? s<0 : s>0;
    const a=front?.17:.19, b=front?.157:.161;
    const root=new T.Group();
    root.position.set(s*.107,.371,front?.22:-.29);
    horse.add(root);
    const width=front?.069:.089;
    loft([[0,-a-.026,0,0,0],[0,-a,0,.041,.043,night],
      [0,-a+.054,0,.043,.051,bay],[0,-.048,.006,width*.9,width,bay],
      [0,.024,.008,width,width*1.25,slate],[0,.066,0,width*.81,width,bay],
      [0,.119,0,0,0,bay]],false,10);
    const upper=mount(root);
    loft([[0,-b-.024,.014,.026,.028],[0,-b+.012,0,.037,.035,sock?ivory:ink],
      [0,-b+.037,0,.031,.029,sock?pearl:night],
      [0,-b+.054,0,.039,.041,sock?pearl:night],
      [0,-b+.064,0,.041,.042,gold],[0,-.058,0,.041,.039,night],
      [0,-.043,0,.045,.046,gold],[0,-.021,0,.044,.048,night],
      [0,.002,0,.047,.049,bay],[0,.038,0,0,0,slate]],false,10);
    const lower=mount(upper,coat,0,-a,0);
    loft([[0,-.059,.025,0,0],[0,-.059,.025,.049,.068,ink],
      [0,-.043,.024,.05,.068,night],[0,-.038,.023,.048,.065,bronze],
      [0,-.015,.012,.04,.046,slate],[0,.011,.003,.036,.034,sock?ivory:ink],
      [0,.03,0,0,0,sock?pearl:night]],false,10);
    const hoof=mount(lower,coat,0,-b,0);
    legs.push({root,upper,lower,hoof,front,s,a,b});
  }

  horse.userData.pose=(phase=0,walking=0,salute=0,time=0)=>{
    const breath=.004*sin(time*3);
    const bounce=.012*walking*sin(2*phase)+breath;
    body.position.set(.012*walking*sin(phase),bounce,0);
    body.rotation.z=.024*walking*sin(phase);
    head.rotation.set(.094*walking*sin(2*phase-.68)+.038*sin(time*3)-.084*salute,
      .054*walking*cos(phase)+.029*sin(time*2),-.023*salute);
    crest.rotation.x=.015*walking*sin(2*phase-.94)+.008*sin(time*3);
    tail.rotation.set(-.15*walking+.093*sin(time*3.6),.27*sin(time*2.9)+.12*walking*cos(phase),.08*sin(time*2.51));
    reins.rotation.x=.012*walking*sin(2*phase-.68)-.018*salute;
    // Four-beat walk. A loaded hoof moves back at constant speed until
    // lift-off. During recovery it clears the ground and folds forward.
    for(const {root,upper,lower,hoof,front,s,a,b} of legs) {
      const t=((phase/tau+(front?.75:0)+(s<0?.5:0))%1+1)%1;
      const q=Math.max(0,(t-.58)/.42);
      const swing=(.145-.5*t+.5*q*q*(3-2*q))*walking;
      const lift=.083*sin(PI*q)**2*walking;
      // Paw once as the rider raises her sword. The other three feet stay planted.
      const paw=front && s===-1 ? salute : 0;
      const y=.312+bounce-lift-.12*paw;
      const z=.045*paw+swing+(front?.024:-.018)+.01*s*(1-walking);
      const bend=(front?1:-1)*Math.acos(T.MathUtils.clamp((y*y+z*z-a*a-b*b)/(2*a*b),-1,1));
      const tilt=-Math.atan2(z,y)-Math.atan2(b*sin(bend),a+b*cos(bend));
      root.position.y=.371+bounce;
      upper.rotation.x=tilt;
      lower.rotation.x=bend;
      hoof.rotation.x=-tilt-bend+.81*paw+.32*walking*sin(q*tau)*sin(PI*q);
    }
  };
  horse.userData.pose();
  return horse;
}
