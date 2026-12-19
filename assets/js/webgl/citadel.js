/* The keep is assembled in local masonry coordinates. Profiles revolve around Y,
 * with +Z pointing out of a facade. Bake each finish into one mesh. */
export function createCitadel(THREE) {
  const keep = new THREE.Group();
  keep.name = 'Citadel';
  const { sin, cos, PI } = Math;
  const turn = PI * 2;
  const finishes = [];
  function finish(name, roughness, metalness, emissive = 0) {
    const batch = { name, roughness, metalness, emissive, points: [], colors: [], cursor: 0 };
    finishes.push(batch);
    return batch;
  }
  const solid = finish('Ashlar and glazed slate', .81, .06);
  const metal = finish('Gilt bronze', .42, .47);
  const cloth = finish('House standard', .96, 0);
  const pennant = finish('Pennant', .86, 0);
  const fire = finish('Lit glass', .46, 0, 0xff932c);
  const passage = finish('Passage', .89, 0, 0xff8a29);
  const doors = finish('Portcullis', .56, .32);
  // Record the runs of triangles just emitted, across all finishes. This lets
  // the courses rise separately without a mesh or draw call per stone.
  const runs = [];
  function courseTime(start, end, base, ceiling) {
    for (const batch of finishes) {
      const first = batch.cursor, last = batch.points.length;
      if (first === last || batch === pennant) continue;
      runs.push({batch, first, last, start, end, base, ceiling, amount:1});
      batch.cursor = last;
    }
  }
  const stone = 0xa38a75, cut = 0xcfb293, shade = 0x6d594e, joint = 0x423538;
  const gold = 0xe4a955, bronze = 0xa16435, dark = 0x241e26;
  const tile = 0x255d73, ridge = 0x5d9ca0, eave = 0x152d3c;
  const ruby = 0xb31e36;
  const colors = new Map();
  function face(batch, tint, points, value = 1) {
    if (!colors.has(tint)) colors.set(tint, new THREE.Color(tint));
    const { r, g, b } = colors.get(tint);
    for (let i = 2; i < points.length; i++) {
      batch.points.push(...points[0], ...points[i - 1], ...points[i]);
      for (let k = 0; k < 3; k++) batch.colors.push(r * value, g * value, b * value);
    }
  }
  // Rotation of a local master section, including its children.
  function frame(x, y, z, a = 0, parent) {
    const s = sin(a), c = cos(a);
    return (u, v, w) => {
      const px = x + c * u + s * w, py = y + v, pz = z - s * u + c * w;
      return parent ? parent(px, py, pz) : [px, py, pz];
    };
  }
  function around(p, a, r, y = 0) {
    return frame(r * sin(a), y, r * cos(a), a, p);
  }
  function block(p, tint, x, y, z, w, h, d, batch = solid, value = 1) {
    const l = x - w / 2, r = x + w / 2, b = y - h / 2, t = y + h / 2;
    const f = z + d / 2, k = z - d / 2;
    const A = p(l,b,f), B = p(r,b,f), C = p(r,t,f), D = p(l,t,f);
    const E = p(l,b,k), F = p(r,b,k), G = p(r,t,k), H = p(l,t,k);
    face(batch,tint,[A,B,C,D],value);
    face(batch,tint,[B,F,G,C],value);
    face(batch,tint,[F,E,H,G],value);
    face(batch,tint,[E,A,D,H],value);
    face(batch,tint,[D,C,G,H],value);
    face(batch,tint,[A,E,F,B],value);
  }
  function polar(p, a, r, y) {
    return p(sin(a) * r, y, cos(a) * r);
  }
  // A turned course, with a yaw offset that puts the middle of a facet on +Z.
  function course(p, n, y, t, r, R, tint, batch = solid, capped = true) {
    for (let i = 0; i < n; i++) {
      const a = turn * (i - .5) / n, b = a + turn / n;
      const A = polar(p,a,r,y), B = polar(p,b,r,y);
      const C = polar(p,b,R,t), D = polar(p,a,R,t);
      face(batch,tint,[A,B,C,D]);
      if (capped) {
        face(batch,tint,[D,C,p(0,t,0)]);
        face(batch,tint,[B,A,p(0,y,0)]);
      }
    }
  }
  function molding(p, n, y, r, h) {
    course(p,n,y,y+.4*h,r,r+.026,shade);
    course(p,n,y+.4*h,y+h,r+.026,r+.026,cut);
    course(p,n,y+h,y+h+.012,r+.027,r+.017,stone);
  }
  function drum(p, n, r, height) {
    const levels = Math.ceil(height / .103);
    const step = height / levels;
    const apothem = r * cos(PI/n), half = r * sin(PI/n);
    course(p,n,0,height,r-.003,r-.003,shade);
    for (let i = 0; i < n; i++) {
      const q = around(p,turn*i/n,apothem);
      for (let j = 0; j < levels; j++) {
        const y = j * step, t = y + step - .003;
        const split = (j % 2 ? .35 : -.35) * half;
        for (const [a,b] of [[-half,split-.0015],[split+.0015,half]]) {
          const v = .94 + .09 * sin(3.5*i + 17*j + 31*a) - .24 * (1 - j / levels);
          face(solid,stone,[q(a,y,0),q(b,y,0),q(b,t,0),q(a,t,0)],v);
        }
      }
    }
    course(p,n,0,.095,r+.025,r+.025,shade);
    course(p,n,.095,.144,r+.025,r,stone);
  }
  // Nested lancets. The mouth of the gate uses the same mould as the galleries.
  function arch(p, tint, w, h, z, batch = solid) {
    const k = h - w * .65, r = w/2;
    const path = [[-r,0],[r,0],[r,k],[r*.88,k+w*.23],[r*.55,k+w*.45],
      [0,h],[-r*.55,k+w*.45],[-r*.88,k+w*.23],[-r,k]];
    face(batch,tint,path.map(([x,y]) => p(x,y,z)));
  }
  function lancet(p, w, h, lit = true) {
    arch(p,cut,w*1.47,h+w*.27,.005);
    arch(p,joint,w*1.23,h+w*.15,.009);
    arch(p,dark,w,h,.012);
    if (lit) arch(p,0xffcf63,w*.68,h-w*.13,.016,fire);
    block(p,shade,0,-.013,.012,w*1.62,.031,.05);
    block(p,cut,0,.003,.017,w*1.73,.018,.06);
    if (w > .097) {
      block(p,bronze,0,h*.41,.02,.012,h*.82,.009,metal);
      block(p,dark,0,h*.56,.02,w*.79,.012,.009);
    }
  }
  function battlements(p,n,r,y) {
    molding(p,n,y-.083,r,.066);
    course(p,n,y-.01,y+.027,r+.016,r+.016,shade);
    course(p,n,y+.027,y+.03,r-.03,r-.03,joint);
    for (let i=0; i<n; i++) {
      const q = around(p,turn*i/n,r*cos(PI/n)-.015,y);
      const w = r * sin(PI/n) * 1.23;
      block(q,stone,0,.069,0,w,.094,.068);
      block(q,cut,0,.117,0,w+.012,.022,.079);
      block(q,shade,0,-.095,.01,w*.62,.106,.048);
    }
  }
  function standard(p, w, h) {
    block(p,bronze,0,0,.025,w*1.34,.024,.026,metal);
    for (const side of [-1,1]) {
      block(p,gold,w*.675*side,0,.025,.035,.038,.038,metal);
    }
    function silk(u,v,offset=0) {
      const hem = Math.max(0, 1 - Math.abs(u)*2.1) * .24 * v**6;
      return p(w * (.5*u + .045*sin(v*6)*v), -h*(v-hem),
        .041 + .018*sin(u*6+v*3) + .028*v*v + offset);
    }
    for (let j=0; j<10; j++) {
      for (let i=0; i<12; i++) {
        const a=i/6-1, b=(i+1)/6-1, v=j/10, t=(j+1)/10;
        face(cloth,ruby,[silk(a,v),silk(a,t),silk(b,t),silk(b,v)]);
      }
      for (const u of [-.83,.78]) {
        face(cloth,gold,[silk(u,j/10,.004),silk(u,(j+1)/10,.004),
          silk(u+.05,(j+1)/10,.004),silk(u+.05,j/10,.004)]);
      }
    }
    // A lozenge flame between two swept wings.
    const patch = points => face(cloth,0xffcb6b,points.map(([u,v]) => silk(u,v,.015)));
    patch([[0,.135],[-.23,.31],[0,.55],[.23,.31]]);
    for (const s of [-1,1]) patch([[s*.26,.35],[s*.64,.25],[s*.46,.39],[s*.1,.515]]);
  }
  function spire(p,n,r,h,royal,y,start) {
    const rows = royal ? 12 : 8;
    const radius = t => r*(.033+.78*(1-t)+.187*(1-t)**5);
    course(p,n,-.073,-.035,r*.8,r,eave);
    course(p,n,-.035,-.012,r,r,gold,metal);
    course(p,n,-.012,0,r*1.019,r*1.019,eave);
    courseTime(start-.045,start,y-.073);
    const span = royal ? .223 : .165;
    for (let i=0; i<rows; i++) {
      const u=i/rows, v=(i+1)/rows;
      const a=radius(u), b=radius(v), lip=.014*(1-u);
      course(p,n,h*u-.007,h*u,a+lip,a+lip,eave,solid,false);
      // Shingle lapping and seam stagger are built into the roof surface.
      for (let j=0; j<n; j++) {
        const A=turn*(j-.5)/n, B=A+turn/n;
        const left=polar(p,A,a+lip,h*u), right=polar(p,B,a+lip,h*u);
        const topL=polar(p,A,b,h*v), topR=polar(p,B,b,h*v);
        const steps = i > rows*.67 ? 1 : (royal ? 3 : 2);
        const mix=(l,r,t)=>l.map((x,k)=>x+(r[k]-x)*t);
        const divisions = [0];
        for (let k=1;k<steps;k++) divisions.push((k+(i%2 ? .23 : -.23))/steps);
        divisions.push(1);
        for (let k=0;k<steps;k++) {
          const x=divisions[k], y=divisions[k+1];
          face(solid,tile,[mix(left,right,x),mix(left,right,y),mix(topL,topR,y),mix(topL,topR,x)],
            1+.15*sin(k*11+j*3+i*1.73));
        }
        const rib = Math.min(.23,.011/a);
        const seam = polar(p,A,a+lip+.01,h*u), tip = polar(p,A,b+.007,h*v);
        face(solid,ridge,[seam,mix(left,right,rib),mix(topL,topR,rib),tip]);
        face(solid,ridge,[mix(right,left,rib),polar(p,B,a+lip+.01,h*u),polar(p,B,b+.007,h*v),mix(topR,topL,rib)]);
      }
      if (i===rows-3 || (royal && i===3)) course(p,n,h*u,h*u+.016,a+lip+.004,a+lip+.001,bronze,metal);
      courseTime(start+u*span,start+v*span+.009,y+h*u-.007);
    }
    course(p,n,h-.086,h+.031,radius(1-.086/h)+.008,.018,gold,metal);
    course(p,10,h+.031,h+.075,.018,.04,bronze,metal);
    course(p,10,h+.075,h+.11,.04,.014,gold,metal);
    course(p,8,h+.11,h+(royal?.34:.204),.014,.002,gold,metal);
    courseTime(start+span,start+span+.065,y+h-.086);
    if (royal) {
      const fly = frame(0,h+.295,0,.52,p);
      const sample = (u,v) => fly(-.65*u, .055*sin(u*5)*u - v*.153*(1-u*.48) - .038*u,
        .077*sin(u*7));
      for (let i=0;i<20;i++) {
        const a=i/20,b=(i+1)/20;
        for (const [v,t,c] of [[0,.86,ruby],[.86,1,gold]]) {
          face(pennant,c,[sample(a,v),sample(b,v),sample(b,t),sample(a,t)]);
        }
      }
    }
  }
  function tower(x,z,r,y,h,yaw,start,roof,royal=false) {
    const p=frame(x,0,z,yaw);
    const n=royal ? 10 : 8;
    drum(p,n,r,y-.25);
    // The drum has a capped core and separate masonry faces. A moving
    // ceiling exposes the individual rows at their true, fixed thickness.
    courseTime(start,roof-.104,0,y-.25);
    molding(p,n,y-.52,r,.055);
    course(p,n,y-.48,y-.415,r+.013,r+.045,shade);
    course(p,n,y-.415,y-.04,r+.046,r+.046,stone);
    course(p,n,y-.438,y-.415,r+.048,r+.048,cut);
    molding(p,n,y-.117,r+.046,.047);
    courseTime(roof-.165,roof-.041,y-.52);
    for (let i=0; i<n; i++) {
      const a=i*turn/n;
      const q=around(p,a,(r+.046)*cos(PI/n),y-.389);
      if (royal) {
        for (const dx of [-.068,.068]) lancet(frame(dx,0,0,0,q),.071,.213);
      } else lancet(q,.094,.209,i%4!==2);
      const pier=around(p,a+PI/n,r,y-.48);
      block(pier,shade,0,-.041,.008,.056,.163,.053);
      block(pier,cut,0,.222,.046,.035,.32,.037);
      if (i===0 && y>1.2) {
        courseTime(roof-.095,roof-.02,y-.39);
        standard(around(p,a,r*cos(PI/n),y-.526),royal?.234:.164,royal?.823:.586);
        courseTime(.8,.93,y-.526);
      }
      else if (y>1.14) lancet(around(p,a,r*cos(PI/n),y-.964),.083,.261,i%3!==0);
    }
    courseTime(roof-.095,roof-.02,y-.39);
    spire(frame(0,y,0,0,p),n,r+.133,h,royal,y,roof);
  }
  tower(-.12,-.205,.414,2.02,1.125,.5,.17,.63,true);
  tower(-.752,.204,.221,1.36,.722,.47,.07,.455);
  tower(.473,-.606,.226,1.543,.796,.612,.13,.555);
  tower(.717,.175,.245,1.066,.594,.224,.105,.50);

  // Curtain walls and the gatehouse.
  function wall(ax,az,bx,bz,y) {
    const length=Math.hypot(bx-ax,bz-az), p=frame((ax+bx)/2,0,(az+bz)/2,Math.atan2(az-bz,bx-ax));
    block(p,stone,0,y/2,0,length,y,.186);
    block(p,shade,0,.069,0,length,.138,.225);
    block(p,cut,0,y-.034,0,length,.046,.223);
    const count=Math.ceil(length/.164);
    for (let i=0;i<count;i++) {
      const x=((i+.5)/count-.5)*length;
      block(p,stone,x,y+.047,0,.094,.11,.18);
      block(p,cut,x,y+.101,0,.101,.024,.193);
      if (i%2) lancet(frame(x,.195,.094,0,p),.046,.157,false);
    }
  }
  wall(-.752,.204,-.37,.723,.57);
  wall(.37,.723,.717,.175,.5);
  wall(.717,.175,.473,-.606,.618);
  wall(.473,-.606,-.487,-.622,.65);
  wall(-.487,-.622,-.752,.204,.611);
  courseTime(0,.225,0);
  const rear=frame(-.487,0,-.622);
  drum(rear,8,.197,.94);
  courseTime(.08,.31,0,.94);
  battlements(rear,8,.197,.94);
  courseTime(.30,.395,.86);

  const house=frame(0,0,.457);
  block(house,stone,0,.514,-.112,.882,1.028,.578);
  block(house,shade,0,.982,-.112,.923,.086,.609);
  block(house,cut,0,1.026,-.112,.946,.034,.63);
  courseTime(.085,.365,0);
  // Steep chapel gable with inset ribs and a stained-glass wheel.
  const g=frame(0,1.04,.198,0,house);
  face(solid,stone,[g(-.46,0,0),g(.46,0,0),g(0,.533,0)]);
  for (const s of [-1,1]) {
    const q=frame(0,0,0,s<0 ? PI : 0,g);
    const row=(t,z,lip=0)=>q((1-t)*.523+lip,-.013+t*.606,z);
    const front=s>0?.067:.77, back=s>0?-.77:-.067;
    for (let i=0;i<7;i++) {
      const a=i/7,b=(i+1)/7;
      face(solid,tile,[row(a,front,.016),row(a,back,.016),row(b,back),row(b,front)],.84+.07*(i%2));
      face(solid,eave,[row(a,front),row(a,back),row(a,back,.016),row(a,front,.016)]);
    }
    const edge=(t,offset,z)=>g(s*((1-t)*.523+offset),-.013+t*.606,z);
    for (const [x,y,c,batch] of [[-.065,0,eave,solid],[0,.024,gold,metal]]) {
      const points=[edge(0,x,.068),edge(0,y,.068),edge(1,y,.068),edge(1,x,.068)];
      face(batch,c,s===1?points:points.reverse());
    }
  }
  courseTime(.37,.535,1.027);
  function disk(x,y,z,r,c,batch=solid) {
    const points=[];
    for (let i=0;i<24;i++) points.push(g(x+r*cos(turn*i/24),y+r*sin(turn*i/24),z));
    face(batch,c,points);
  }
  disk(0,.131,.005,.16,cut);
  disk(0,.131,.009,.139,bronze,metal);
  disk(0,.131,.013,.119,joint);
  for (let i=0;i<8;i++) disk(.078*cos(i*PI/4),.131+.078*sin(i*PI/4),.017,.023,0xffab43,fire);
  disk(0,.131,.018,.037,0xffcc6b,fire);
  courseTime(.54,.63,1.171);
  for (const s of [-1,1]) {
    lancet(frame(s*.266,.766,.18,0,house),.08,.179);
    courseTime(.37,.445,.766);
    const q=frame(s*.382,0,.644);
    drum(q,8,.172,.71);
    courseTime(.045,.24,0,.71);
    battlements(q,8,.172,.71);
    courseTime(.24,.315,.627);
    standard(around(q,.28,.166,.586),.138,.396);
    courseTime(.78,.895,.586);
  }
  const gate=frame(0,0,.883);
  block(gate,shade,0,.377,-.137,.688,.754,.272);
  block(gate,cut,0,.731,-.126,.709,.066,.307);
  block(gate,stone,0,.784,-.114,.656,.067,.233);
  for(let i=-2;i<=2;i++) block(gate,cut,i*.139,.849,-.069,.084,.082,.135);
  block(gate,shade,0,.012,.049,.555,.024,.173);
  courseTime(.012,.246,0);
  arch(gate,joint,.513,.707,.003);
  arch(gate,cut,.469,.679,.006);
  arch(gate,bronze,.403,.617,.01,metal);
  arch(gate,dark,.374,.595,.013);
  arch(gate,0x8b3821,.299,.502,.015);
  arch(gate,0x451b1b,.326,.528,.018,passage);
  // The iron grille lifts inside the arch. Recess its upper end in the stone.
  for (let i=-3; i<=3; i++) {
    const height=.502-.025*Math.abs(i);
    block(gate,0x402b25,i*.048,height/2,.026,.014,height,.012,doors);
    block(gate,gold,i*.048,.055,.038,.023,.024,.012,doors);
  }
  for (const y of [.085,.343]) block(gate,bronze,0,y,.032,.31,.02,.013,doors);
  // Voussoirs stand proud of the recessed, illuminated passage. Each has
  // a visible soffit, so the portal retains its depth at oblique angles.
  const vault = [[.189,.368],[.17,.464],[.107,.545],[0,.613],
    [-.107,.545],[-.17,.464],[-.189,.368]];
  function vaultPoint(i,t,outer,z) {
    const x=vault[i][0]*(1-t)+vault[i+1][0]*t;
    const y=vault[i][1]*(1-t)+vault[i+1][1]*t;
    return gate(x*(outer?1.32:1),.368+(y-.368)*(outer?1.34:1),z);
  }
  for (let i=0;i<vault.length-1;i++) {
    const depth=i%2?.081:.074;
    const a=vaultPoint(i,.018,false,depth), b=vaultPoint(i,.982,false,depth);
    const c=vaultPoint(i,.982,true,depth), d=vaultPoint(i,.018,true,depth);
    face(solid,cut,[a,d,c,b],i%2?.88:1);
    face(solid,shade,[a,b,vaultPoint(i,.982,false,.011),vaultPoint(i,.018,false,.011)]);
    face(solid,stone,[c,d,vaultPoint(i,.018,true,.003),vaultPoint(i,.982,true,.003)]);
  }
  for (const s of [-1,1]) {
    block(gate,stone,s*.228,.188,.023,.073,.376,.086);
    block(gate,cut,s*.228,.081,.028,.095,.162,.105);
    block(gate,cut,s*.228,.378,.023,.102,.062,.114);
    const lamp=frame(s*.24,.323,.118,0,gate);
    block(lamp,bronze,0,-.049,-.041,.022,.026,.097,metal);
    course(lamp,6,-.061,-.042,.021,.045,bronze,metal);
    course(lamp,6,-.042,.042,.033,.038,0xffda78,fire);
    course(lamp,6,.042,.085,.051,.006,bronze,metal);
  }
  block(gate,gold,0,.66,.071,.067,.097,.069,metal);
  courseTime(.25,.36,0);
  let banner;
  for (const batch of finishes) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.points,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(batch.colors,3));
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    batch.position = geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
    batch.rest = batch.position.array.slice();
    // Typed attributes now own the source data.
    batch.points = batch.colors = null;
    const material = new THREE.MeshStandardMaterial({
      vertexColors:true, roughness:batch.roughness, metalness:batch.metalness,
      emissive:batch.emissive, side:batch===cloth || batch===pennant ? THREE.DoubleSide : THREE.FrontSide
    });
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name=batch.name;
    mesh.castShadow=mesh.receiveShadow=!batch.emissive && batch!==doors;
    if (batch===doors) {
      // Clip above the lintel in local space to avoid a floating gate.
      material.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>',
          'vec3 transformed = position; transformed.y = min(transformed.y, .521 - modelMatrix[3].y - .71 * abs(position.x));');
      };
    }
    if (batch===pennant) {
      banner = mesh;
      const pos=geometry.attributes.position;
      const rest=batch.rest;
      mesh.userData.wave = time => {
        for (let i=0; i<pos.count; i++) {
          const u=Math.min(1,Math.hypot(rest[3*i]+.12,rest[3*i+2]+.205)/.65);
          const phase=6*u-4.6*time;
          pos.setY(i,rest[3*i+1]+.042*u*Math.sin(phase));
          pos.setZ(i,rest[3*i+2]+.092*u*Math.cos(phase));
        }
        pos.needsUpdate=true;
        geometry.computeVertexNormals();
      };
    }
    keep.add(mesh);
  }
  let built=1;
  keep.userData.build=(progress=1)=>{
    const p=THREE.MathUtils.clamp(progress,0,1);
    if (p===built) return;
    built=p;
    keep.visible=p>0;
    if (!keep.visible) return;
    for (const run of runs) {
      const {batch,first,last,start,end,base,ceiling}=run;
      const amount=THREE.MathUtils.smoothstep(p,start,end);
      if (amount===run.amount) continue;
      const {position,rest}=batch, live=position.array;
      if (!amount) live.fill(0,first,last);
      else {
        if (!run.amount || amount===1) live.set(rest.subarray(first,last),first);
        if (amount<1) {
          if (ceiling!==undefined) {
            const top=base+(ceiling-base)*amount;
            for (let i=first+1;i<last;i+=3) live[i]=Math.min(top,rest[i]);
          } else {
            for (let i=first+1;i<last;i+=3) live[i]=base+(rest[i]-base)*amount;
          }
        }
      }
      run.amount=amount;
      position.needsUpdate=true;
    }
    // Unfurl from the mast. The wind still acts on the unscaled cloth.
    const unfurl=THREE.MathUtils.smoothstep(p,.91,1);
    banner.visible=unfurl>0;
    banner.scale.set(unfurl,1,unfurl);
    banner.position.set(-.12*(1-unfurl),0,-.205*(1-unfurl));
  };
  return keep;
}
