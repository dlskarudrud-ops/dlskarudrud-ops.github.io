import { createPortrait } from "./portrait.js?v=3";
import { createRegalia } from "./regalia.js?v=1";
import { createSteed } from "./steed.js?v=2";

// The mount owns locomotion. The rider's hips stay on the moving saddle
// while the upper body turns toward the camera independently.
export function createKnight(THREE) {
  const mountRig = createSteed(THREE);
  const knight = new THREE.Group();
  knight.name = "Skyguard";
  knight.position.y = -.209;
  mountRig.userData.saddle.add(knight);
  const {sin,cos,PI} = Math;
  const snow=0xfffaf1, steel=0xcbdcea, slate=0x73879d, mail=0x243044;
  const ink=0x0e1230, ruby=0xbc1635, red=0xff3b52, burgundy=0x611637;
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
  shell([[.213,0,0,0],[.195,.187,.134,0,mail],[.209,.185,.133,0,gold],
    [.26,.148,.117,0,steel],[.288,.119,.102,0,brass],[.317,.123,.1,0,mail],
    [.329,.13,.105,0,gold],[.411,.158,.126,0,snow],[.462,.137,.108,0,steel],
    [.474,.12,.101,0,brass],[.496,.125,.121,0,ruby],[.511,.094,.084,0,red],
    [.512,0,0,0,burgundy]]);
  function tabard(w,y,z,c) {
    face(c,[-w,.328,z],[-w,y+.034,z+.018],[0,y,z+.022],[w,y+.034,z+.018],[w,.328,z]);
  }
  tabard(.069,.157,.118,gold);
  tabard(.059,.171,.123,0x1d3f70);
  crest(0,.244,.144,.85);
  badge(brass,0,.311,.133,.046,.034);
  badge(honey,0,.315,.143,.033,.024);
  badge(gold,0,.403,.13,.05,.057);
  badge(blue,0,.403,.143,.028,.038);
  for(const s of [-1,1]) {
    oval(gold,.113*s,.454,.076,.024,.024,.024);
    face(brass,[s*.038,.407,.123],[s*.12,.448,.072],[s*.1,.413,.102],[s*.047,.386,.122]);
  }
  const body=mount(knight);

  const poseHead=createPortrait(THREE,body,{face,mount,oval,badge,glow});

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
    // Bent thigh, stirrup iron and strap on the outside of each boot.
    oval(mail,s*-.043,.226,-.022,.093,.06,.09);
    face(brass,[s*.059,.19,0],[s*.064,.19,.026],[s*.081,.02,.046],[s*.081,.01,.012]);
    oval(gold,0,.005,.041,.084,.012,.033);
    boots.push(mount(knight,s*.192));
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

  const {shield,sword,tip}=createRegalia(THREE,arms,{shell,face,mount,glow});
  sword.scale.set(1.06,1.22,1);
  mountRig.userData.swordTip=tip;
  const bladeAngle=new THREE.Euler();
  const wrist=new THREE.Quaternion();

  const gait=mountRig.userData.pose;
  mountRig.userData.pose=(phase=0,walking=0,salute=0,time=0,turn=0)=>{
    gait(phase,walking,salute,time);
    const swing=sin(phase)*walking, breath=sin(time*3.1);
    body.position.set(-.008*swing,.004*breath+.01*salute,0);
    body.rotation.set(-.048*walking-.04*salute,.047*swing-.48*turn,-.02*swing-.025*salute,"YXZ");
    poseHead(phase,walking,salute,time,turn);
    for(let i=0;i<2;i++) {
      const s=i*2-1, boot=boots[i], {arm,elbow}=arms[i];
      boot.position.set(s*.193,-.068,.038+.009*s*swing);
      boot.rotation.set(.28+.032*swing,.15*s,.046*s);
      const reach=i===0?salute:0;
      arm.rotation.set(-.12+.09*s*swing-.07*reach,0,s*(.53+1.36*reach+.11*salute),"ZXY");
      elbow.rotation.set(-.56-.17*s*swing+.42*reach,0,s*(.092-.10*reach),"ZXY");
    }
    shield.rotation.set(.63+.08*swing,-.09,-.57-.14*salute);
    // Counter-rotate the hand so that raising the elbow does not swing the
    // cutting edge across the face. Keep the blade clear of the side locks.
    wrist.multiplyQuaternions(arms[0].arm.quaternion,arms[0].elbow.quaternion).invert();
    bladeAngle.set(.48-.42*salute-.045*swing,-.22+.18*salute,
      1.91-1.4*salute+.034*swing,"ZXY");
    sword.quaternion.setFromEuler(bladeAngle).premultiply(wrist);
    const p=cape.geometry.attributes.position;
    for(let i=0;i<indexes.length;i++) {
      const [u,v]=capeVertices[indexes[i]];
      const wave=sin(4*u+time*5-3*v);
      p.setXYZ(i,u*(.144+.157*v)+v*(.034*wave-.08-.4*turn),
        -v*(.333-.028*u*u-.044*walking)+.018*v*wave,
        -.29*v-.09*v*v-.13*v*walking+.027*v*cos(4*PI*u)+.035*v*wave);
    }
    cape.geometry.computeVertexNormals();
    p.needsUpdate=true;
  };
  mountRig.userData.pose();
  return mountRig;
}
