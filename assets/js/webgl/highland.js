/**
 * Castle headland. Local x runs along the viaduct, z toward the spectator.
 * Build only the exposed faces for small details and batch by stone/leaf tint.
 */
export function createHighland(THREE) {
  const land = new THREE.Group();
  land.name = "The high pass";
  const bearing = Math.atan2(5.8, 10);
  land.rotation.y = bearing;
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  let seed = 18403;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const pick = list => list[Math.floor(rand() * list.length)];
  const batches = new Map();
  // Faces stay batched by material. Record contiguous spans for each stone,
  // tree or water course so replaying the build never reallocates meshes.
  const schedule = new Map();
  let part;
  function piece(start, length, x, y, z, lift=0) {
    part={start, length, x, y, z, lift};
  }
  const rock = [0x34404b, 0x45515a, 0x515c62, 0x646b6d, 0x737777];
  const grass = [0x435839, 0x596d3f, 0x74834a, 0x8c9550];
  const pine = [0x133532, 0x1e5142, 0x306e50, 0x508b5b, 0x8cab5a];
  const roots = [];
  const masonry = [0x4e5050, 0x696860, 0x888174, 0xaba28c, 0xc3b89e, 0xd4c7a9];
  const bronze = 0x47392e, gold = 0xb18a48, fire = 0xffce73;
  function face(color, a, b, c, d) {
    if (!batches.has(color)) {
      batches.set(color, []);
      schedule.set(color, []);
    }
    const p = batches.get(color);
    const spans=schedule.get(color);
    if (spans.at(-1)?.part !== part) spans.push({part,offset:p.length});
    p.push(...a, ...b, ...c);
    if (d) p.push(...a, ...c, ...d);
  }
  function join(low, high, color) {
    for (let i = 0; i < low.length; i++) {
      const j = (i + 1) % low.length;
      face(Array.isArray(color) ? pick(color) : color, low[i], high[i], high[j], low[j]);
    }
  }
  function lid(ring, color) {
    for (let i = 2; i < ring.length; i++) face(color, ring[0], ring[i], ring[i - 1]);
  }
  function block(x, y, z, w, h, d, color, angle = 0, taper = 1) {
    const right = cos(angle), down = sin(angle);
    const ring = (dy, scale) => [[1,1],[-1,1],[-1,-1],[1,-1]].map(([u,v]) =>
      [x + (u*w*right - v*d*down)*scale/2, y + dy, z + (u*w*down + v*d*right)*scale/2]);
    const hi = ring(h/2, taper), lo = ring(-h/2, 1);
    join(lo, hi, color);
    lid(hi, color);
    lid(lo.reverse(), color);
  }
  // Angular bedding planes, sheared with height and broken at the rim.
  function crag(x, z, rx, rz, bottom, top, moss = false, count = 7) {
    piece(.02+.16* Math.hypot(x,z)+.085*(1+sin(x*9+z*13)),.69,x,-1.819,z);
    const phase = rand()*tau;
    const shape = Array.from({length:count}, (_,i) => {
      const a = phase + (i + rand()*.32)*tau/count;
      return [rx*cos(a)*(.86+rand()*.24), rz*sin(a)*(.87+rand()*.24), rand()-.5];
    });
    const h = top-bottom, sx = (rand()-.5)*rx*.45, sz = (rand()-.5)*rz*.46;
    const ring = (t, size, roughness) => shape.map(([u,v,r]) => {
      let px=x + sx*(1-t) + u*size, pz=z + sz*(1-t) + v*size;
      // Cut the platform back from the stairs and spillway.
      const limit = px < -.26 ? (1.025+px*sin(bearing))/cos(bearing) : 1.12;
      if (count>=16) pz=Math.min(pz,limit);
      if (pz>1.37 && top> -1.68 && count<16) {
        if (x<-.45) px=Math.min(px,-.84-.06*t);
        else if (x>.91) px=Math.max(px,1.14+.06*t);
        else pz=1.37;
      }
      return [px, bottom+h*t + r*roughness, pz];
    });
    const foot = ring(0, .88, 0), shoulder = ring(.36, 1.07, h*.28);
    const edge = ring(.88, 1, Math.min(h*.19,.17)), crown = ring(1, .78, Math.min(h*.09,.068));
    join(foot, shoulder, [rock[0],rock[0],rock[1],rock[2]]);
    join(shoulder, edge, [rock[1],rock[2],rock[2],rock[3]]);
    join(edge, crown, moss ? grass.slice(0,3) : rock.slice(2));
    lid(crown, moss ? pick(grass.slice(1)) : rock[4]);
    lid(foot.reverse(), rock[0]);
  }
  // The keep stands on an unbroken shelf, with a recess below the spillway.
  crag(0, -.09, 1.36, 1.26, -1.89, -.037, true, 17);
  crag(0, 0, 1.38, 1.35, -.32, .001, true, 16);
  const spurs = [
    [-1.07,-.96,.61,.62,-.36],[-1.55,-.29,.59,.68,-.29],
    [-1.70,.36,.58,.64,-.49],[-1.57,.91,.56,.51,-.68],
    [-1.19,1.27,.49,.54,-.38],[-.93,1.61,.43,.47,-.47],
    [-.63,1.20,.36,.32,-.39],[-.39,.97,.35,.26,-.51],
    [.04,.98,.32,.29,-.46],[.94,1.07,.31,.33,-.34],
    [1.32,1.32,.51,.56,-.46],[1.31,1.68,.38,.40,-.51],
    [1.67,.89,.47,.52,-.62],[1.68,.29,.64,.65,-.37],
    [1.46,-.41,.69,.55,-.18],[1.04,-1.15,.55,.47,-.36],
    [.35,-1.38,.58,.5,-.53],[-.50,-1.36,.54,.55,-.42]
  ];
  for (const [x,z,w,d,y] of spurs) {
    crag(x,z,w,d,-1.89,y,true,9);
    const a = Math.atan2(z,x);
    for (let i=-1; i<=1; i++) {
      const b = a+i*.74;
      const px=x+cos(b)*w*.76, pz=z+sin(b)*d*.80;
      const r = .13+rand()*.17;
      if (Math.hypot(px,pz)+r > 2.55 || (pz>1.46 && px>-.7 && px<1.03)) continue;
      crag(px,pz,r,r*.89,-1.89,y-.14-rand()*.71,rand()<.46,6);
    }
  }
  // Small slivers at the feet of the scarps break up the skyline in profile.
  for (let i=0; i<66; i++) {
    const a = rand()*tau, r = 1.74+rand()*.55;
    const x = cos(a)*r, z = sin(a)*r;
    if (z>1.22 && x>-.95 && x<1.24) continue;
    crag(x,z,.085+rand()*.17,.10+rand()*.12,-1.89,-1.63+rand()*.55,false,5);
  }
  // Fir whorls alternate long and short boughs and droop toward the tips.
  land.userData.trees = [];
  function fir(x, y, z, h) {
    piece(3.35+.48*(1.85-z)/3.55+.11*(1+sin(7*x+3*z)),.33+.17*h,x,y,z);
    part.tree = {x,y,z,h};
    land.userData.trees.push(part.tree);
    roots.push([x, y, z, .32*h]);
    block(x,y+h*.21,z,h*.067,h*.54,h*.067,bronze,rand(),.52);
    const shade = rand()>.58 ? 1 : 0;
    const layers = h>.72 ? 5 : 4;
    for (let k=0; k<layers; k++) {
      const t = k/(layers-1), a = rand()*tau, n = h>.62 ? 14 : 10;
      const r = h*(.205-.116*t);
      const skirt = Array.from({length:n}, (_,i) => {
        const b = a+i*tau/n, size=r*(i%2 ? .62 : .88+rand()*.25);
        return [x+cos(b)*size, y+h*(.17+.56*t+(i%2 ? .069 : rand()*.056)),z+sin(b)*size];
      });
      const peak = [x+h*.018*t, y+h*(.57+.45*t),z];
      for (let i=0; i<n; i++) {
        const next = skirt[(i+1)%n];
        const tone = shade + Math.floor(t*1.5) + (i%2) + (rand()>.75 ? 1 : 0);
        face(pine[tone],skirt[i],peak,next);
        face(pine[0],skirt[i],next,[x,y+h*(.22+.56*t),z]);
      }
    }
  }
  for (const [x,z,y,h] of [
    [-1.90,-.23,-.36,1.27],[-1.64,-.43,-.34,1.54],[-1.45,-.07,-.34,.87],
    [-1.92,.42,-.55,.87],[-1.61,.51,-.54,1.13],[-1.37,.76,-.56,.76],
    [-1.73,1.02,-.73,.89],[-1.49,1.14,-.74,.62],[-1.24,1.38,-.44,.61],
    [-1.13,1.75,-.55,.46],[-1.32,1.65,-.78,.49],[-1.40,-1,-.43,1.06],
    [1.33,-.59,-.22,1.22],[1.72,-.48,-.25,1.42],[1.97,.04,-.46,1.04],
    [1.56,.25,-.44,.94],[1.86,.48,-.43,.66],[1.49,.76,-.65,.86],
    [1.77,.98,-.68,.91],[1.55,1.16,-.68,.63],[1.34,1.29,-.52,.68],
    [1.49,1.63,-.58,.46],[.95,1.09,-.4,.47],[-.12,1.09,-.48,.36],
    [.08,1.08,-.52,.48],[-.28,1.10,-.55,.42],[-.74,-1.39,-.49,1.02],
    [.22,-1.55,-.59,.98],[1.03,-1.36,-.46,1.12]
  ]) fir(x,y,z,h);

  // Water drops behind the crossing. The flared toe joins a shelf of still water.
  const water = [0x256272,0x307e8b,0x4ba5ad,0x8ccbc7,0xc6e5d8];
  const pool = [.1,-1.793,1.77];
  piece(3.36,.64,.54,-1.808,1.64);
  const bank = Array.from({length:24}, (_,i) => {
    const a = tau*i/24;
    return [.1+cos(a)*1.16,-1.793,1.77+sin(a)*(.59+rand()*.083)];
  });
  const bed = bank.map(([x,,z]) => [x,-1.88,z]);
  join(bed,bank,water[0]);
  for (let i=0; i<bank.length; i++) face(water[1],pool,bank[(i+1)%bank.length],bank[i]);
  const fall = [[-.038,.87,.43,.24],[-.08,1.16,.43,.26],[-.26,1.34,.45,.28],
    [-.82,1.41,.52,.26],[-1.54,1.47,.54,.32],[-1.78,1.63,.54,.51]];
  for (let i=0; i<10; i++) {
    const strip = fall.map(([y,z,x,w]) => [x+w*(i/10-.5),y,z+.013*sin(i*1.7)]);
    const color = pick([water[1],water[2],water[2],water[3]]);
    for(let k=0;k<strip.length-1;k++) {
      const a=strip[k], b=strip[k+1];
      piece(2.89+k*.098,.16,a[0],a[1],a[2]);
      const across = (v,idx) => [v[0]+fall[idx][3]*.1,v[1],v[2]+.013*(sin((i+1)*1.7)-sin(i*1.7))];
      face(k===4 ? water[3] : color, a,b,across(b,k+1),across(a,k));
    }
  }
  for(let i=0;i<38;i++) {
    const x=rand()*1.59-.65, z=1.56+rand()*.68;
    piece(3.45+.43*Math.hypot(x-.54,z-1.64),.14,x,-1.795,z);
    block(x,-1.79+rand()*.006,z,.035+rand()*.15,.006,.012,pick(water.slice(2)),rand()*.19);
  }
  for(let i=0;i<21;i++) {
    const a=rand()*PI, r=.87+rand()*.19;
    crag(.1+cos(a)*r,1.76+sin(a)*r*.59,.05+rand()*.12,.057+rand()*.067,-1.88,-1.77+rand()*.12,false,5);
  }

  function lantern(x,y,z) {
    block(x,y+.046,z,.085,.092,.085,masonry[3],0,.8);
    block(x,y+.164,z,.027,.168,.027,bronze);
    block(x,y+.235,z,.083,.032,.083,gold,0,1.18);
    block(x,y+.289,z,.075,.086,.075,fire,0,1.1);
    block(x,y+.363,z,.118,.063,.118,bronze,0,.16);
    block(x,y+.399,z,.016,.032,.016,gold);
  }
  // Descend from the gate in the castle's own coordinate system.
  const stair = (x,z) => [x*cos(bearing)-z*sin(bearing),x*sin(bearing)+z*cos(bearing)];
  const deck = -.43, Z = 1.67;
  const pitch = .069, landing = deck+.009;
  for(let i=0;i<14;i++) {
    const t=i/13, level=.018+(landing-.018)*t;
    const d=.885+i*pitch;
    const [x,z]=stair(0,d);
    // Grow down from the finished walking surface. Only the tread owns
    // that plane, including where the lowest step meets the bridge.
    piece(2.22+(1-t)*.52,.22,x,level,z);
    block(x,level-.155,z,.355,.25,pitch,masonry[1],bearing);
    block(x,level-.015,z,.392,.03,pitch,pick(masonry.slice(3)),bearing);
    for (const s of [-1,1]) {
      const [u,v] = stair(s*.2,d);
      if (i>10 && s===1) continue;
      block(u,level-.024,v,.062,.169,pitch,masonry[2],bearing);
      if (i===4 || (i===10 && s===-1)) lantern(u,level+.06,v);
    }
  }
  // Extrude a counterclockwise polygon across the depth of the crossing.
  function stone(points, depth, color) {
    const front = points.map(([x,y]) => [x,y,Z+depth/2]);
    const rear = points.map(([x,y]) => [x,y,Z-depth/2]);
    for(let i=2;i<points.length;i++) {
      face(color,front[0],front[i-1],front[i]);
      face(color,rear[0],rear[i],rear[i-1]);
    }
    for(let i=0;i<points.length;i++) {
      const j=(i+1)%points.length;
      face(color,front[i],rear[i],rear[j],front[j]);
    }
  }
  const spring = -1.17;
  for(const x of [-.85,.14,1.13]) {
    piece(1.19+(x+.85)*.08,.38,x,-1.82,Z);
    block(x,-1.52,Z,.26,.73,.49,masonry[1],0,.67);
    for(let i=0;i<5;i++) block(x,-1.725+i*.117,Z,.257-.017*i,.112,.51-i*.019,masonry[2-i%2]);
    block(x,spring-.031,Z,.248,.081,.51,masonry[3]);
    block(x,-.858,Z,.175,.625,.376,masonry[2]);
  }
  for(const mid of [-.355,.635]) {
    const point=(a,r) => [mid+cos(a)*r,spring+sin(a)*r];
    for(let i=0;i<13;i++) {
      const a=i*PI/13, b=(i+1)*PI/13;
      piece(1.68+Math.min(i,12-i)*.047,.21,mid+.425*cos((a+b)/2),spring+.425*sin((a+b)/2),Z,.24);
      const p=point(a,.408), q=point(b,.408);
      stone([p,[p[0],-.535],[q[0],-.535],q],.375,masonry[2]);
      const r=i===6 ? .565 : .505;
      stone([point(a+.006,.404),point(a+.006,r),point(b-.006,r),point(b-.006,.404)],
        i===6 ? .477 : .442,i===6 ? masonry[5] : masonry[3+i%2]);
    }
  }
  piece(2.09,.19,.14,deck-.14,Z);
  block(.14,deck-.095,Z,2.30,.098,.448,masonry[1]);
  for(let i=0;i<23;i++) {
    const x=-.96+i*.1;
    // The paving under the stairs must never pass through the landing.
    piece(2.19+i*.017,.21,x,deck,Z);
    block(x,deck-.032,Z,.098,.064,.478,pick(masonry.slice(3)));
    for(const s of [-1,1]) {
      if (s===-1 && (i<4 || i>20)) continue;
      // The centre bay opens onto the parade deck. Keep a low stone
      // curb here so the horse's feet meet a visible ground plane.
      if (s===1 && i>=6 && i<=18) {
        block(x,deck+.005,Z+s*.207,.10,.022,.062,masonry[3]);
        continue;
      }
      block(x,deck+.034,Z+s*.207,.098,.07,.056,masonry[2+i%2]);
      block(x,deck+.081,Z+s*.207,.10,.026,.07,masonry[4]);
    }
  }
  for(let i=0;i<=6;i++) {
    const x=-.85+i*.33;
    piece(2.41+i*.052,.23,x,deck,Z,.16);
    for(const s of [-1,1]) {
      if(s===-1 && (i===0 || i===6)) continue;
      if(s===1 && i>=2 && i<=4) continue;
      const z=Z+s*.204;
      block(x,deck+.039,z,.096,.193,.098,masonry[2]);
      block(x,deck+.143,z,.11,.036,.115,masonry[4],0,.82);
      if (i===6) lantern(x,deck+.159,z);
    }
  }
  // Clusters of young firs on the lower ledges.
  for (const [x,z,y,h] of [
    [-1.87,.89,-.78,.48],[-2.00,.73,-.8,.37],[-1.35,1.32,-.62,.36],
    [1.91,.76,-.83,.42],[1.33,1.49,-.57,.34],[1.98,.31,-.49,.48],
    [-1.46,.99,-.74,.53],[-1.83,-.55,-.41,.67],[1.35,.24,-.45,.46]
  ]) fir(x,y,z,h);
  const clock = {value: 0};
  land.userData.flow = time => { clock.value = time; };
  function current(shader) {
    shader.uniforms.flowTime = clock;
    shader.vertexShader = 'varying vec3 river;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n river = position;');
    shader.fragmentShader = 'varying vec3 river; uniform float flowTime;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      float a = river.x * 53.0;
      float downstream = river.y - river.z * 0.48;
      float channel = floor(a);
      float speed = 10.5 + 3.4*sin(19.3*channel);
      float stream = sin(12.0 * downstream + flowTime * speed + 17.1*channel);
      float r = length((river.xz - vec2(0.54,1.64)) * vec2(0.87,1.3));
      float ripple = sin(57.0*r - 6.0*flowTime + 0.56*sin(a));
      float foam = river.y > -1.785 ? .4*smoothstep(.63,1.0,stream) * sin(3.14*fract(a))
        : (1.0-smoothstep(.04,.64,r))*smoothstep(.61,1.0,ripple);
      totalEmissiveRadiance += vec3(.42,.86,.96) * (foam+.045);
      `);
  }
  const construction=[];
  for (const [color, positions] of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions,3));
    geometry.computeVertexNormals();
    const wet = water.includes(color);
    const material = new THREE.MeshStandardMaterial({
      color, roughness: wet ? .34 : .87,
      metalness: color===gold ? .52 : 0,
      emissive: color===fire ? 0xff9428 : 0,
      emissiveIntensity: color===fire ? 2.1 : 0
    });
    if (wet) material.onBeforeCompile = current;
    if (grass.includes(color) || rock.includes(color)) {
      // Bake contact darkening around the tower footings, roots and plinth.
      material.vertexColors = true;
      const tint = new Float32Array(positions.length);
      for (let i=0; i<positions.length; i+=3) {
        const x=positions[i], y=positions[i+1], z=positions[i+2];
        let light=.53+.47*THREE.MathUtils.smoothstep(y,-1.82,-1.21);
        if (y>-.26) light *= .45+.55*THREE.MathUtils.smoothstep(x*x+z*z,.55,1.49);
        for (const [a,b,c,r] of roots) {
          const d = (x-a)**2 + (y-b)**2 + (z-c)**2;
          if (d < r*r) light *= .45+.55*d/(r*r);
        }
        tint.fill(light,i,i+3);
      }
      geometry.setAttribute("color", new THREE.BufferAttribute(tint,3));
    }
    const mesh = new THREE.Mesh(geometry,material);
    geometry.computeBoundingSphere();
    const attr=geometry.attributes.position;
    const spans=schedule.get(color);
    // A single fir spans several materials. Reuse its construction spans
    // for picking, including the trunk that shares bronze with the lamps.
    if (spans.some(span => span.part.tree)) {
      mesh.userData.treeAt = faceIndex =>
        spans.findLast(span => span.offset <= faceIndex*9)?.part.tree;
    }
    mesh.userData.ground = grass.includes(color) || rock.includes(color);
    construction.push({attr,spans,original:attr.array.slice()});
    mesh.name = color===fire ? "Bridge lanterns" : "Highland";
    mesh.castShadow = mesh.receiveShadow = !wet && color!==fire;
    land.add(mesh);
  }
  let last = Infinity;
  land.userData.build = seconds => {
    if (seconds===last || (last>=4.6 && seconds>=4.6)) return;
    land.visible = seconds>0;
    for (const {attr,spans,original} of construction) {
      const xyz=attr.array;
      let dirty=false;
      for (let j=0;j<spans.length;j++) {
        const {part,offset}=spans[j];
        const {start,length,x,y,z,lift}=part;
        const end=start+length;
        if ((seconds>=end && last>=end) || (seconds<=start && last<=start)) continue;
        const limit=spans[j+1]?.offset ?? xyz.length;
        dirty=true;
        if (seconds>=end) {
          xyz.set(original.subarray(offset,limit),offset);
          continue;
        }
        const p=THREE.MathUtils.smoothstep(seconds,start,end);
        const spread=1-(1-p)**2;
        for(let i=offset;i<limit;i+=3) {
          xyz[i]=x+(original[i]-x)*spread;
          xyz[i+1]=y+(original[i+1]-y)*p+lift*(1-p);
          xyz[i+2]=z+(original[i+2]-z)*spread;
        }
      }
      if (dirty) attr.needsUpdate=true;
    }
    last=seconds;
  };
  return land;
}
