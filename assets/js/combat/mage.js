import {createPortrait} from "./portrait.js?v=1";
import {createRobe} from "./robe.js?v=1";

// Local +Z is the face. Keep the hips independent of the shoulder and
// elbow chains so neither the wind-up nor the release moves the feet.
export function createMage(T) {
  const root=new T.Group();
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group();
    parent.add(g);
    g.position.set(x,y,z);
    return g;
  };
  const {sin,cos,PI}=Math, tau=2*PI;
  const V=(...xyz)=>new T.Vector3(...xyz);
  const mat=(color,metalness=0,roughness=.68)=>new T.MeshStandardMaterial({
    color,metalness,roughness,side:T.DoubleSide
  });
  const skin=mat(0xffd7c4), silk=mat(0x29244f,.12), dark=mat(0x110f24);
  const white=mat(0xf4efff), hem=mat(0x53447d,.24), gold=mat(0xf2be72,.53,.36);
  const black=mat(0x161329,.23), gem=mat(0x825ade,.29,.23);
  gem.emissive.setHex(0x2c1263);
  const sphere=new T.SphereGeometry(1,22,16);
  function add(parent,geo,material,x=0,y=0,z=0){
    const m=new T.Mesh(geo,material);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function oval(p,m,x,y,z,w,h,d) {
    const o=add(p,sphere,m,x,y,z);
    o.scale.set(w,h,d);
    return o;
  }
  function cord(p,m,r,points){
    const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)));
    return add(p,new T.TubeGeometry(curve,Math.max(10,points.length*4),r,7,false),m);
  }
  // Profiles are in the horizontal plane. Adjacent rings share their normals.
  function lathe(p,m,rows,segments=40){
    const a=[],ix=[];
    rows.forEach(([y,w,d,z=0],j)=>{
      for(let i=0;i<segments;i++){
        const u=tau*i/segments;
        a.push(w*sin(u),y,d*cos(u)+z);
        const b=j*segments+i,c=j*segments+(i+1)%segments;
        if(j) ix.push(b-segments,c-segments,b,b,c-segments,c);
      }
    });
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(a,3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    return add(p,geo,m);
  }
  function band(p,m,y,w,d,h,z=0) {
    return lathe(p,m,[[y-h,w,d,z],[y,w+.002,d+.002,z],[y+h,w,d,z]]);
  }
  function jewel(p,x,y,z,size) {
    const g=group(p,x,y,z);
    g.scale.setScalar(size);
    const stone=new T.OctahedronGeometry(1);
    add(g,stone,gold).scale.set(.58,1,.29);
    add(g,stone,gem,0,0,.12).scale.set(.4,.78,.28);
    return g;
  }
  const hips=group(root,0,1.115,0), torso=group(hips);
  const head=createPortrait(T), robe=createRobe(T);
  root.add(robe.root);
  torso.add(head.root);
  head.root.position.set(0,.475,.018);
  // High collar, cross-over brocade and ivory bodice.
  lathe(torso,skin,[[.24,.15,.09],[.3,.186,.089],[.34,.19,.078],
    [.366,.13,.063],[.385,.077,.055],[.424,.048,.048],[.502,.043,.041,.015]]);
  lathe(torso,silk,[[-.046,.149,.114],[.03,.136,.095],[.127,.145,.1],
    [.188,.164,.113,.009],[.243,.18,.126,.018],[.29,.177,.114,.009],
    [.323,.153,.093],[.365,.11,.082],[.412,.065,.062]]);
  lathe(torso,white,[[.136,.131,.078,.028],[.165,.151,.095,.035],[.222,.174,.119,.043],
    [.26,.176,.121,.04],[.289,.152,.104,.024],[.323,.105,.078,.02]]);
  band(torso,dark,.421,.06,.059,.043);
  for(const y of [.38,.464]) band(torso,gold,y,.062,.061,.004);
  for(const s of [-1,1]){
    cord(torso,gold,.004,[[s*.154,.188,.079],[s*.165,.275,.072],[s*.14,.329,.06],[s*.091,.368,.056],[s*.052,.397,.043]]);
    cord(torso,hem,.005,[[0,.291,.125],[.034*s,.306,.115],[.09*s,.314,.09],[.13*s,.301,.083]]);
    cord(torso,gold,.004,[[0,.287,.131],[.041*s,.298,.123],[.113*s,.303,.095],[.157*s,.284,.082]]);
    cord(torso,gold,.003,[[0,.327,.103],[s*.051,.361,.084],[s*.048,.394,.055],[0,.414,.068]]);
  }
  jewel(torso,0,.367,.092,.037);
  lathe(torso,black,[[-.058,.164,.122],[.03,.147,.115],[.102,.149,.113],[.151,.165,.136,.009],[.17,.166,.142,.014]]);
  for (const [y,w,d,z] of [[-.044,.166,.123,0],[.028,.152,.117,0],[.14,.166,.134,.01],[.16,.169,.143,.014]])
    band(torso,gold,y,w,d,.004,z);
  for(const s of [-1,1]) {
    for(const y of [0,.048,.084]) {
      cord(torso,gold,.003,[[s*.15,y+.04,.033],[s*.105,y+.047,.098],[s*.052,y+.028,.118],[0,y,.129]]);
    }
    for(let i=0;i<4;i++){
      const x=s*(.047+.023*i);
      oval(torso,gold,x,.009+.007*i,.125-.009*i,.008,.012,.008);
    }
  }
  jewel(torso,0,.031,.139,.07);
  jewel(torso,0,-.053,.14,.025);
  // Sword at the far hip, with a wrapped grip and trailing silk knot.
  const grip=group(hips,.173,-.045,0);
  grip.rotation.z=-.86;
  lathe(grip,black,[[-.68,.015,.012],[-.62,.026,.02],[.03,.03,.023],[.044,.023,.022],[.287,.019,.018]]);
  for (let i=0;i<6;i++) band(grip,gold,.066+i*.041,.023,.021,.002);
  oval(grip,gold,0,.041,0,.086,.016,.039);
  jewel(grip,0,.05,.034,.031);
  oval(grip,gold,0,.296,0,.027,.019,.025);
  const knot=group(grip,0,.308,0);
  cord(knot,gold,.003,[[0,0,0],[.009,-.071,0],[0,-.136,0]]);
  oval(knot,gold,0,-.143,0,.014,.019,.013);
  lathe(knot,gem,[[-.25,.025,.018],[-.225,.021,.013],[-.152,.008,.008]],16);

  const arms=[];
  // A silk sleeve is a flared bell hanging from the forearm. The top edge
  // follows the wrist while the weight below it falls in world space.
  function sleeve(p) {
    const n=38, rows=13, a=new Float32Array((rows+1)*n*3), ix=[],uv=[];
    for(let j=0;j<=rows;j++) for(let i=0;i<n;i++){
      const b=j*n+i,c=j*n+(i+1)%n;
      if(j) ix.push(b-n,c-n,b,b,c-n,c);
      uv.push(i/n,j/rows);
    }
    const geo=new T.BufferGeometry(), pos=new T.BufferAttribute(a,3);
    pos.setUsage(T.DynamicDrawUsage);
    geo.setAttribute("position",pos);
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);
    const fabric=mat(0x645884,.07);
    fabric.transparent=true;
    fabric.opacity=.81;
    fabric.depthWrite=false;
    const silkMesh=add(p,geo,fabric);
    silkMesh.frustumCulled=false;
    const hems=[0,1].map(()=>{
      const g=new T.BufferGeometry();
      const coord=new T.BufferAttribute(new Float32Array(n*6),3);
      g.setAttribute("position",coord);
      const idx=[];
      for(let i=0;i<n;i++){
        const b=i*2,c=(b+2)%(2*n);
        idx.push(b,b+1,c,c,b+1,c+1);
      }
      g.setIndex(idx);
      add(p,g,gold).frustumCulled=false;
      return {g,coord};
    });
    const down=V(), windDir=V(), q=new T.Quaternion();
    return (time,wind,reach)=>{
      p.getWorldQuaternion(q).invert();
      down.set(0,-1,0).applyQuaternion(q);
      windDir.set(-1,0,-.4).applyQuaternion(q);
      for(let j=0;j<=rows;j++){
        const v=j/rows, flare=v*v;
        for(let i=0;i<n;i++){
          const u=tau*i/n;
          const scallop=.009*sin(u*5+time*2+v*3);
          const radius=.06+.058*flare+v*scallop;
          // The loose half of the hem is always the lower half, even when
          // the forearm rolls over. Keep the upper edge near the cuff.
          const lower=.5+.5*(down.x*sin(u)+down.z*cos(u));
          const fall=v*(.056+.24*reach+.052*wind)*lower*lower;
          const drift=flare*(.012+.056*wind)*(.8+.2*sin(time*3+u*2));
          const x=sin(u)*radius+down.x*fall+windDir.x*drift;
          const y=-.227*v+down.y*fall+windDir.y*drift+.016*reach*flare;
          const z=cos(u)*radius+down.z*fall+windDir.z*drift;
          pos.setXYZ(j*n+i,x,y,z);
          if(j===rows || j===rows-2){
            const attr=hems[j===rows?0:1].coord;
            attr.setXYZ(i*2,x,y,z);
            attr.setXYZ(i*2+1,x,y+(j===rows?.012:.005),z);
          }
        }
      }
      pos.needsUpdate=true;
      geo.computeVertexNormals();
      for(const {coord,g} of hems){coord.needsUpdate=true;g.computeVertexNormals();}
    };
  }
  for(const s of [-1,1]){
    const shoulder=group(torso,s*.201,.315,0);
    oval(shoulder,skin,0,-.048,0,.064,.111,.065);
    lathe(shoulder,skin,[[-.265,.041,.044],[-.171,.047,.051],[-.066,.063,.063]],24);
    lathe(shoulder,silk,[[-.259,.052,.052],[-.204,.062,.054],[-.107,.069,.067]],28);
    for(const y of [-.115,-.139,-.23]) band(shoulder,gold,y,.07+(y+.115)*.09,.069+(y+.115)*.09,.004);
    jewel(shoulder,s*.048,-.13,.056,.043);
    const elbow=group(shoulder,0,-.267,0);
    oval(elbow,silk,0,.003,0,.053,.055,.055);
    lathe(elbow,black,[[-.258,.033,.036],[-.18,.039,.041],[-.071,.045,.048],[0,.045,.048]],24);
    const cloth=sleeve(elbow);
    for(const y of [-.24,-.22]) band(elbow,gold,y,.046,.045,.005);
    const wrist=group(elbow,0,-.255,0);
    oval(wrist,skin,0,-.043,.002,.038,.065,.022);
    const fingers=[];
    for(let i=0;i<4;i++){
      const digit=group(wrist,(i-1.5)*.016,-.077,0);
      const len=[.066,.074,.071,.056][i];
      oval(digit,skin,0,-len*.42,0,.0087,len*.53,.009);
      fingers.push(digit);
    }
    const thumb=oval(wrist,skin,-s*.033,-.048,.012,.013,.04,.013);
    const palm=group(wrist,0,-.148,.004);
    arms.push({s,shoulder,elbow,wrist,thumb,fingers,cloth,palm});
  }
  const hand=V();
  function pose(p) {
    const {time,wind,stun,confuse,sleep,death,look,reach,lift,cast,turn,follow}=p;
    const breath=.007*sin(time*3.1)*(1-sleep)+sleep*.012*sin(time*1.92);
    hips.position.y=1.115-.49*death;
    torso.rotation.set(.09*lift+.17*sleep+.43*death-.09*stun-.033*cast,
      .12*lift+.53*reach-.29*p.sway,
      .016*sin(3*time)+.042*stun*sin(10*time)+.08*p.sway-.08*death,"YXZ");
    torso.scale.y=1+breath-.042*lift+.024*reach;
    head.root.rotation.set(.033+.07*lift-.05*reach+.34*p.nod+.28*death-.1*stun,
      (.39+.22*confuse)*look-.43*reach,.037*sin(time*2)-.12*confuse*cos(time*4.3)+.04*stun);
    head.pose(p);
    robe.pose(p);
    knot.rotation.z=.89+.12*sin(time*2.7)-.19*wind;
    for(const {s,shoulder,elbow,wrist,thumb,fingers,cloth} of arms){
      const active=s===-1;
      const r=active?reach:0, l=active?lift:0;
      const high=active?0:turn, puzzle=active?0:confuse;
      const open=l*.85+r+high;
      const spread=active?follow:high;
      const sway=.037*sin(3*time+.8*s);
      shoulder.rotation.set(-.09-sway-.13*stun-.14*confuse-.29*death-1.02*l-1.49*r-1.62*high-1.03*puzzle,
        -.14*s+.40*r+.47*l+.59*high-.08*puzzle,s*(.24+.16*stun+.11*confuse-.12*sleep+.13*wind+.15*death-.12*l-.25*r+.23*high+.19*puzzle),"YXZ");
      elbow.rotation.set(-.21-.36*death-.18*confuse-.065*sleep-1.29*l+.14*r-.23*high-2.05*puzzle,
        .1*s,-s*(.085+.19*l+.09*r+.13*high+.14*puzzle));
      wrist.rotation.set(.16-.21*l-.49*spread-.15*death+.19*high,-.32*s+.19*l-1.19*spread+.8*high,-s*(.07+.51*l+.13*r));
      thumb.rotation.z=-s*(.46+open*.48);
      fingers.forEach((d,i)=>{
        d.rotation.x=-.28-.13*i+.44*open+.115*spread+.05*sin(time*3+i);
        d.rotation.z=(i-1.5)*(.054+.148*l+.235*spread);
      });
      cloth(time,wind,open);
    }
    arms[turn>0?1:0].palm.getWorldPosition(hand);
    return hand;
  }
  return {root,pose};
}
