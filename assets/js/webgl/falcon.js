// +Z faces forward. Each moving part has its own pivot and a single color buffer.
export function createFalcon(THREE) {
  const bird = new THREE.Group();
  bird.name = "Snow hawk";
  const {sin, cos, PI} = Math;
  const snow = 0xfff9e9, pearl = 0xd5e1e7, grey = 0x91a7bc;
  const ink = 0x182134, gold = 0xffad23, black = 0x090d15;
  const plumage = new THREE.MeshStandardMaterial({
    vertexColors:true, side:THREE.DoubleSide, roughness:.84
  });
  const colors = new Map();
  let vertices = [], tints = [];
  function quad(color, a,b,c,d) {
    if (!colors.has(color)) colors.set(color, new THREE.Color(color));
    const {r,g,b:blue} = colors.get(color);
    vertices.push(...a,...b,...c,...a,...c,...d);
    for (let i=0;i<6;i++) tints.push(r,g,blue);
  }
  function part(parent, x=0, y=0, z=0) {
    const shape = new THREE.BufferGeometry();
    shape.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
    shape.setAttribute("color",new THREE.Float32BufferAttribute(tints,3));
    shape.computeVertexNormals();
    const mesh = new THREE.Mesh(shape,plumage);
    mesh.position.set(x,y,z);
    parent.add(mesh);
    vertices = [];
    tints = [];
    return mesh;
  }
  // Loft elliptical sections along the beak-to-tail axis.
  function loft(rows, n=12) {
    let previous;
    for (const [x,y,z,w,h,color] of rows) {
      const ring = Array.from({length:n},(_,i) => [x+w*cos(i*2*PI/n),y+h*sin(i*2*PI/n),z]);
      if (previous) for (let i=0;i<n;i++) {
        const j=(i+1)%n;
        quad(color,previous[i],previous[j],ring[j],ring[i]);
      }
      previous = ring;
    }
  }
  function oval(x,y,z,w,h,d,color) {
    const sections=[];
    for (let i=0;i<=6;i++) {
      const a=i*PI/6;
      sections.push([x,y,z-d*cos(a),w*sin(a),h*sin(a),color]);
    }
    loft(sections,8);
  }
  // Arched vanes with a midrib and colored flight bars.
  function feather(x,y,z,dx,dy,dz,w,base,bar,tip) {
    const scale=w/Math.hypot(dx,dz);
    let previous;
    for (const [t,width,color] of [[0,.5,base],[.44,1,base],[.7,.86,bar],[.89,.54,tip],[1,.018,tip]]) {
      const section=[-1,0,1].map(i => [
        x+dx*t-i*dz*scale*width,
        y+dy*t+.009*sin(t*PI)-Math.abs(i)*w*.24*width,
        z+dz*t+i*dx*scale*width
      ]);
      if (previous) for (let i=0;i<2;i++) quad(color,previous[i],section[i],section[i+1],previous[i+1]);
      previous=section;
    }
  }

  loft([[0,.002,-.148,.004,.003],[0,.003,-.087,.045,.035,grey],
    [0,0,.012,.071,.067,pearl],[0,.004,.077,.065,.065,snow],
    [0,.019,.12,.041,.045,snow],[0,.02,.138,.003,.004,snow]]);
  oval(0,.037,.121,.054,.057,.061,snow);
  loft([[0,.039,.157,.034,.018],[0,.036,.19,.024,.018,gold],
    [0,.025,.207,.014,.016,gold],[0,.006,.212,.001,.003,0xcf7915]],8);
  for (const s of [-1,1]) {
    oval(.045*s,.041,.127,.012,.013,.032,ink);
    oval(.045*s,.047,.148,.012,.012,.012,gold);
    oval(.05*s,.047,.154,.008,.009,.008,black);
    oval(.047*s,.061,.137,.011,.006,.022,snow);
  }
  part(bird);

  for (let i=-4;i<=4;i++) {
    feather(.007*i,.004-.001*Math.abs(i),0,.014*i,-.008,-.166+.002*i*i,.018,pearl,ink,snow);
  }
  const tail=part(bird,0,.002,-.084);
  for (const s of [-1,1]) {
    const x=.029*s;
    oval(x,-.019,-.008,.018,.031,.024,grey);
    oval(x,-.052,-.007,.009,.029,.009,gold);
    for (const i of [-1,1]) {
      oval(x+i*.007,-.078,.009,.007,.008,.024,gold);
      oval(x+i*.007,-.084,.028,.004,.009,.006,ink);
    }
  }
  const feet=part(bird,0,-.047,-.009);

  // Mirror the pivots as well as the feathers. Both wings share their geometry.
  const arms=[];
  for (const s of [-1,1]) {
    let shoulder;
    if (arms.length) shoulder=arms[0].clone();
    else {
      for (let i=0;i<=8;i++) {
        const t=i/8;
        feather(.204*t,.004+.008*t,.028*t,.028+.032*t,-.013,-.162-.05*sin(PI*t),
          .025,i%2?pearl:snow,pearl,i%2?grey:0x667991);
      }
      for (let i=0;i<=7;i++) {
        feather(.029*i,.017,.029+.004*i,.024,-.006,-.117,.028,snow,snow,pearl);
      }
      oval(.109,.014,.024,.135,.021,.043,snow);
      shoulder=part(bird,.036,0,.028);
      // Primary tips fan out and sweep back from the wrist.
      const fan=[[.284,.01],[.286,-.037],[.271,-.083],[.242,-.127],
        [.208,-.16],[.165,-.184],[.121,-.197],[.079,-.199],[.034,-.19]];
      fan.forEach(([x,z],i) => {
        const u=i/8;
        feather(-.008,.001-u*.004,.036-u*.066,x+.008,-.029+u*.011,z-.036+u*.066,
          .024,snow,i<3?grey:pearl,ink);
      });
      for (let i=0;i<6;i++) {
        feather(-.012,.009,.036-i*.012,.166-i*.021,-.004,-.027-i*.018,.023,snow,pearl,grey);
      }
      part(shoulder,.22,.012,.031);
    }
    shoulder.scale.x=s;
    shoulder.position.x=.036*s;
    if (!shoulder.parent) bird.add(shoulder);
    arms.push(shoulder);
  }

  bird.userData.pose=(phase,glide,tuck=1,roll=0) => {
    const beat=1-glide;
    // Faster downstroke, folded primaries on the slower recovery.
    const stroke=phase-.24*sin(phase);
    const lift=sin(stroke), recovery=Math.max(0,cos(stroke));
    for (const arm of arms) {
      // Rotate the mirrored shoulder in the opposite direction in parent space.
      arm.rotation.z=arm.scale.x*(.145+beat*.8*lift)-roll*.09;
      const wrist=arm.children[0];
      wrist.rotation.z=-.125-beat*(.42*cos(stroke)+.16*recovery);
      wrist.rotation.y=.045+beat*.46*recovery+.15*Math.abs(roll);
      wrist.rotation.x=beat*.22*cos(stroke);
    }
    feet.rotation.x=1.29*tuck;
    feet.position.y=-.047+.039*tuck;
    tail.rotation.x=-.32*(1-tuck)+.08*beat*sin(phase-.6);
    tail.rotation.y=roll*.22;
    tail.scale.x=.88+.51*(1-tuck)+.66*Math.abs(roll);
  };
  bird.userData.pose(0,1);
  return bird;
}
