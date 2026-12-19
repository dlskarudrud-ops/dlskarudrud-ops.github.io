// The timed performance uses the same origin as the doorway and the bridge.
// Walking distance drives the stride, independently of the screen refresh rate.
export function createEncounter(T, scene, keep, land, gate, knight, hawk) {
  const turn = Math.PI * 2;
  const bearing = land.rotation.y;
  const smooth = T.MathUtils.smoothstep;
  const glass = keep.getObjectByName("Lit glass");
  const arch = keep.getObjectByName("Passage");
  const grille = keep.getObjectByName("Portcullis");
  const lamps = land.getObjectByName("Bridge lanterns");
  const lampColor = lamps.material.color.clone();
  const knightRoot = new T.Group();
  knightRoot.rotation.y = bearing;
  const flight = new T.Group();
  flight.add(hawk);
  knightRoot.add(knight, flight);
  scene.add(knightRoot);
  const flash = new T.PointLight(0x82f5ff,0,1.1);
  const lantern = new T.PointLight(0xffb453,0,1.36);
  lantern.position.set(-.27,.18,1.97);
  knightRoot.add(lantern);
  knight.userData.swordTip.add(flash);
  // The illustrated face, hair and mane use unlit materials. Match their
  // warm side to the bridge lamp without flattening the ink or eye detail.
  const lampPosition={value:lantern.getWorldPosition(new T.Vector3())};
  const bounce={value:0};
  const cel=new Set();
  knight.traverse(part=>{
    if (part.material?.isMeshBasicMaterial) cel.add(part.material);
  });
  for (const material of cel) {
    material.onBeforeCompile=shader=>{
      shader.uniforms.bridgeLamp=lampPosition;
      shader.uniforms.bounce=bounce;
      shader.vertexShader="uniform vec3 bridgeLamp; varying float lamplight;\n"+shader.vertexShader.replace(
        "#include <project_vertex>", `#include <project_vertex>
        vec3 toLamp=(viewMatrix*vec4(bridgeLamp,1.)).xyz-mvPosition.xyz;
        float facing=dot(normalize(normalMatrix*normal),normalize(toLamp));
        lamplight=(.16+.84*smoothstep(-.4,1.,facing))/(1.+dot(toLamp,toLamp));`);
      shader.fragmentShader="uniform float bounce; varying float lamplight;\n"+shader.fragmentShader.replace(
        "#include <opaque_fragment>", `
        float luma=dot(outgoingLight,vec3(.213,.715,.072));
        outgoingLight=mix(outgoingLight,vec3(luma),.12*bounce);
        outgoingLight*=1.+bounce*(lamplight*vec3(.37,.035,-.26)-vec3(.035,.052,.065));
        #include <opaque_fragment>`);
    };
  }
  // A soft optical halo around the emissive surfaces. Opaque objects nearer
  // the camera, including the raised sword, still occlude the center.
  const image = document.createElement("canvas");
  image.width = image.height = 96;
  const ctx = image.getContext("2d");
  const gradient = ctx.createRadialGradient(48,48,0,48,48,48);
  for (const [stop,alpha] of [[0,1],[.1,.7],[.35,.23],[.69,.058],[1,0]]) {
    gradient.addColorStop(stop, "rgba(255,255,255," + alpha + ")");
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,96,96);
  const radial = new T.CanvasTexture(image);
  function bloom(parent,x,y,z,width) {
    const glow = new T.Sprite(new T.SpriteMaterial({
      map:radial, color:0xff9637, transparent:true, depthWrite:false, blending:T.AdditiveBlending
    }));
    glow.scale.setScalar(width);
    glow.position.set(x,y,z);
    parent.add(glow);
    return glow.material;
  }
  const sword = bloom(knight.userData.swordTip,0,0,0,1.10);
  sword.color.setHex(0x72eaff);
  const doorway = bloom(keep,0,.26,.998,1.13);
  const torch = bloom(knightRoot,1.13,.018,1.874,.51);
  const tower = [];
  for (let i=0;i<10;i++) {
    const a=.5+turn*i/10;
    tower.push(bloom(keep,-.12+.48*Math.sin(a),1.73,-.205+.48*Math.cos(a),.54));
  }
  const foot = new T.Mesh(new T.PlaneGeometry(.54,1.32),new T.MeshBasicMaterial({
    color:0x120a04, map:radial, transparent:true, depthWrite:false
  }));
  foot.rotation.x=-Math.PI/2;
  knightRoot.add(foot);

  const path = new T.CatmullRomCurve3([
    [-.46,.03,.80],[-.55,-.078,.96],[-.71,-.254,1.24],
    [-.764,-.377,1.455],[-.626,-.426,1.614],[-.34,-.426,1.669],[.105,-.426,1.67]
  ].map(p=>new T.Vector3(...p)));
  // One descending arc behind the spire, then a low pass over the bridge.
  const sky = new T.CatmullRomCurve3([
    [3.9,1.45,-1.02],[1.72,1.86,-1.55],[.1,1.97,-1.58],[-1.36,1.86,-1.14],
    [-2.19,1.64,-.06],[-1.89,1.23,1.36],[-.66,1.07,2.24],
    [1.15,1.46,2.54],[2.58,2.11,2.13],[4.2,2.91,.85]
  ].map(p=>new T.Vector3(...p)));
  const behind = new T.Vector3(), ahead = new T.Vector3();
  const position = new T.Vector3(), direction = new T.Vector3();
  const focus = new T.Vector3(), center = new T.Vector3(0,.16,0);
  const view = {focus, zoom:1, dolly:0, flying:false};
  const duration = 5.6, cueRate = 8.4/duration, arrival = 4.74;
  const lengths={verify:duration, knight:6.9/cueRate, hawk:3.8, lights:1.65};
  // Keep ambient flight in real time. The gate pass follows the rider's cues.
  let takeoff = null, nextPass = 4 + Math.random()*3;
  let lastLanding = -Infinity, previousCue = -1;
  let flightLength = 0, side = 1, altitude = 0;
  hawk.scale.setScalar(1.16);
  function fly(q) {
    // Pick up speed in the dive, spend it on the climb. Bank slightly
    // before a turn and unwind as the path straightens out.
    const u=q-.22*(Math.sin(turn*(q-.11))+Math.sin(turn*.11))/turn;
    sky.getPointAt(u,hawk.position);
    sky.getTangentAt(u,direction);
    // Average over roughly a wingspan on either side of the bird so the
    // spline knots don't produce sudden rolls. Look farther into the turn.
    sky.getPointAt(Math.max(0,u-.071),behind).sub(hawk.position).negate();
    sky.getPointAt(Math.min(1,u+.108),ahead).sub(hawk.position);
    const bend=Math.atan2(behind.z*ahead.x-behind.x*ahead.z,behind.x*ahead.x+behind.z*ahead.z);
    const roll=-.64*Math.tanh(1.65*bend)*side;
    const pitch=Math.asin(direction.y);
    const power=.66*(1-smooth(q,.05,.23)) + .93*smooth(q,.58,.7)*(1-smooth(q,.9,1));
    const phase=turn*(q*8.6+1.12*q*q);
    hawk.position.x*=side;
    hawk.position.y+=altitude-.024*power*Math.sin(phase-.55);
    hawk.rotation.set(-pitch-.04,Math.atan2(side*direction.x,direction.z),roll,"YXZ");
    hawk.userData.pose(phase,1-power,1,roll);
  }
  function updateHawk(time, cue, orbit, allowMotion) {
    if (takeoff !== null && (!allowMotion || time-takeoff >= flightLength)) {
      takeoff = null;
      lastLanding = time;
      nextPass = time + 15 + Math.random()*11;
    }
    const fromGate = previousCue < arrival && cue >= arrival && time-lastLanding > 6;
    previousCue = cue;
    const ambient = cue < 0 && time >= nextPass;
    if (allowMotion && takeoff === null && (ambient || fromGate)) {
      takeoff = time;
      flightLength = ambient ? 3.9 + Math.random()*.7 : duration-cue/cueRate;
      side = ambient && Math.random()<.5 ? -1 : 1;
      altitude = ambient ? .06 + Math.random()*.38 : 0;
      // Start outside the current view even after the user has rotated the castle.
      flight.rotation.y = -orbit;
    }
    hawk.visible = takeoff !== null;
    if (hawk.visible) fly((time-takeoff)/flightLength);
    view.flying = hawk.visible;
  }
  function update(elapsed, night, time, orbit, allowMotion, mode) {
    const building=mode==="build";
    const solo=mode==="knight" || mode==="hawk" || mode==="lights" || mode==="fire";
    const riding=mode==="verify" || mode==="knight";
    const t=riding ? (allowMotion ? elapsed*cueRate : 3.33) : -1;
    const step = (a,b) => smooth(t,a,b);
    const pulse = (start,peak,end) => step(start,peak)-step(peak,end);
    const opening = step(.18,.77)-step(6.27,6.78);
    const blaze = pulse(2.72,3.27,3.86);
    const flare = pulse(.01,.26,1.18) + pulse(5.94,6.31,6.94);
    const glint = (a,b,c)=>smooth(elapsed,a,b)-smooth(elapsed,b,c);
    const flicker = mode!=="lights" ? 0 : !allowMotion ? 1 :
      glint(.08,.35,.71)+glint(.79,1.09,1.65);
    const shade = mode==="lights" && allowMotion ?
      glint(0,.105,.31)+glint(.47,.74,1.04)+glint(1.18,1.39,1.65) : 0;
    const gleam = solo ? 2.3*flicker :
      pulse(.08,.76,2.15)+pulse(3.37,3.94,4.72)+pulse(5.48,6.17,7.55);
    const dim = night ? 1 : .32;
    grille.position.y = .54*opening;
    grille.visible = opening<.99;
    const lit=1-.93*shade;
    arch.material.emissiveIntensity = (.44*dim + .27 + opening*.43 + flare)*lit+flicker;
    gate.intensity = (.12*dim+.34*flare+.16*opening)*lit+.45*flicker;
    glass.material.emissiveIntensity = (1.22*dim+.12)*lit + 2.23*gleam;
    lamps.material.emissiveIntensity = (.66*dim + .3)*lit + 1.85*gleam;
    glass.material.color.setScalar(lit);
    lamps.material.color.copy(lampColor).multiplyScalar(lit);
    doorway.opacity = (.54*dim + .23*opening + .45*flare)*lit+flicker;
    tower.forEach(glow => {glow.opacity=.38*dim*lit+.78*gleam;});
    torch.opacity=.64*dim*lit + pulse(.09,.28,.66)+.45*gleam;
    bounce.value=(night ? 1 : .62)*pulse(1.14,2.74,5.02);
    lantern.intensity=.11*dim*lit + .23*gleam + .24*bounce.value;
    flash.intensity=blaze*.15;
    sword.opacity=blaze*.84;
    knight.visible=foot.visible=t>.59 && t<6.43;
    const zoom = step(.08,2.32)-step(3.94,5.43);
    focus.copy(center);
    if (knight.visible) {
      const travel=step(.59,2.80)-step(4.29,6.43);
      const salute=step(2.7,3.28)-step(3.88,4.32);
      const walking=step(.6,.94)-step(2.5,2.79)+step(4.02,4.44)-step(6.15,6.42);
      path.getPointAt(travel,position);
      path.getTangentAt(travel,direction);
      knight.position.copy(position);
      const rise = smooth(travel,0,.58);
      const scale = (.299+.216*rise)*smooth(travel,0,.053);
      knight.scale.setScalar(scale);
      // The horse follows the bridge while the rider turns toward the lens.
      const faceFront = step(2.03,2.74)-step(3.96,4.58);
      const turnBack=step(4.01,4.64);
      const heading=Math.atan2(direction.x,direction.z)-.155*faceFront-Math.PI*turnBack;
      const slope=-Math.asin(direction.y)*(1-2*turnBack);
      knight.rotation.set(slope,heading,0,"YXZ");
      const stride=travel*8.6-1.58*travel*travel;
      const gaitPhase=stride+(14.04-2*stride+1.1)*turnBack;
      knight.userData.pose(gaitPhase*turn,walking,salute,t,faceFront);
      foot.position.copy(position);
      foot.position.y+=.014;
      foot.scale.setScalar(scale);
      foot.rotation.set(slope-Math.PI/2,heading,0,"YXZ");
      foot.material.opacity=.85*smooth(travel,0,.1);
      focus.copy(position);
      focus.x+=.02*faceFront;
      focus.y+=(.64+.076*faceFront)*scale;
      focus.applyAxisAngle(T.Object3D.DEFAULT_UP,bearing);
      focus.lerp(center,1-zoom*step(.59,1.24));
    }
    if (building) {
      doorway.opacity=torch.opacity=gate.intensity=lantern.intensity=0;
      tower.forEach(glow => {glow.opacity=0;});
    }
    if (solo) {
      // A direct hit overrides an ambient flight without queuing a second pass.
      takeoff=null;
      nextPass=time+18;
      previousCue=-1;
      hawk.visible=mode==="hawk";
      if (hawk.visible) {
        side=1;
        altitude=0;
        flight.rotation.y=-orbit;
        fly(allowMotion ? .065+.935*elapsed/lengths.hawk : .47);
      }
      view.flying=false;
    } else updateHawk(time,t,orbit,allowMotion && !building);
    view.zoom = 1+zoom*2.15+1.20*(step(1.88,3.02)-step(3.85,4.64));
    view.dolly = zoom;
    return view;
  }
  return {update, lengths, radial};
}
