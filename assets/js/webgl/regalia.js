// Both heirlooms carry the same cut aquamarine and swept-wing insignia.
export function createRegalia(THREE, arms, kit) {
  const {shell, face, mount, glow} = kit;
  const ink=0x10182f, navy=0x173669, cobalt=0x244d84;
  const ivory=0xfff9e8, pearl=0xcbdfee, brass=0x9d5224;
  const gold=0xf4ae34, gilt=0xffdd80;
  const cut=[0xcaffff,0x0399c1,0x006294,0x48f6ed];

  // A beveled lozenge. The dark facets stay readable in both lighting rigs.
  function stone(y,z,w,h,depth) {
    const corners=[[0,y+h,z],[-w,y,z],[0,y-h,z],[w,y,z]];
    const high=[-.21*w,y+.18*h,z+depth];
    for(let i=0;i<4;i++) face(cut[i],corners[i],corners[(i+1)%4],high);
  }

  // The kite shield curves back towards the arm at both outside edges.
  const outline=[[0,.155],[-.069,.125],[-.122,.118],[-.131,.043],
    [-.111,-.043],[-.072,-.112],[0,-.184],[.072,-.112],[.111,-.043],
    [.131,.043],[.122,.118],[.069,.125]];
  const front=(x,y,z)=>[x,y,z-.17*Math.abs(x)];
  let rim=outline.map(()=>[0,0,-.003]);
  function bevel(radius,z,left,right=left) {
    const next=outline.map(([x,y])=>front(x*radius,y*radius,z));
    for(let i=0;i<rim.length;i++) {
      const j=(i+1)%rim.length;
      face(i<6?left:right,rim[i],rim[j],next[j],next[i]);
    }
    rim=next;
  }
  bevel(.96,.015,ink);
  bevel(1,.033,brass);
  bevel(.897,.044,ivory,pearl);
  bevel(.76,.049,gilt,gold);
  bevel(.715,.035,brass);
  bevel(0,.035,navy,cobalt);
  for(const s of [-1,1]) {
    const plume=(x,y)=>front(s*x,y,.042);
    face(ivory,plume(.019,.012),plume(.083,.069),plume(.074,.025),plume(.03,-.004));
    face(gilt,plume(.022,-.017),plume(.068,.004),plume(.05,-.03),plume(.022,-.044));
    face(s<0?gilt:gold,[0,.101,.05],[s*.05,.003,.042],[0,-.107,.05]);
  }
  const shield=mount(arms[1].elbow,0,-.106,.058);
  stone(.002,.052,.033,.066,.02);
  mount(shield,0,0,0,glow);

  // Wrapped grip, flared pommel and matching two-feather quillons.
  shell([[-.134,0,0,0],[-.1,.031,.031,0,gold],[-.079,.018,.018,0,brass],
    [.052,.019,.019,0,ink],[.065,.035,.035,0,gilt],[.094,.038,.038,0,gold]],8);
  for(const s of [-1,1]) {
    const edge=[[0,.064],[.077,.059],[.131,.102],[.084,.096],
      [.124,.17],[.056,.12],[0,.123]];
    const enamel=[brass,gold,gilt,ivory,pearl,gold,gold];
    for(let i=0;i<edge.length;i++) {
      const [x,y]=edge[i], [u,v]=edge[(i+1)%edge.length];
      if (x || u) face(brass,[s*x,y,-.022],[s*u,v,-.022],[s*u,v,.022],[s*x,y,.022]);
      for(const f of [-1,1]) {
        face(enamel[i],[s*x,y,f*.022],[s*u,v,f*.022],[s*.051,.089,f*.037]);
      }
    }
    face(s<0?gilt:gold,[0,.164,.038],[s*.054,.098,.038],[0,.038,.038]);
  }

  // Cross-sections meet at the blade's tip. Mirrored bevels catch the key
  // light differently as the wrist turns away from the camera.
  const profile=[[.11,.044,.014],[.18,.059,.017],[.222,.047,.014],
    [.448,.035,.009],[.56,0,0]];
  for(const s of [-1,1]) for(const f of [-1,1]) {
    let last;
    for(const [y,w,d] of profile) {
      const row=[[0,y,f*d],[s*w*.33,y,f*d*.9],[s*w*.75,y,f*d*.53],[s*w,y,0]];
      if(last) {
        const colors=s===f ? [0x006497,0x79bcdf,0xf5fcff] : [0x0787a9,0xdffaff,0x53799e];
        for(let i=0;i<3;i++) face(colors[i],last[i],last[i+1],row[i+1],row[i]);
      }
      last=row;
    }
  }
  const sword=mount(arms[0].elbow,0,-.11,0);
  stone(.099,.04,.035,.044,.019);
  face(0x66fff5,[0,.163,.02],[-.011,.211,.02],[0,.488,.009],[.011,.211,.02]);
  mount(sword,0,0,0,glow);
  const tip=new THREE.Object3D();
  tip.position.y=.56;
  sword.add(tip);
  return {shield,sword,tip};
}
