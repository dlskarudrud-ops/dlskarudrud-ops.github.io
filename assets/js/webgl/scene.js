// A tabletop map for the masthead. The camera orbits the model so its
// lighting stays fixed, and a single shadow map is enough for every view.
const stage = document.querySelector(".diorama__stage");
const THREE_URL = "../vendor/three.r169.min.js";
const TAU = Math.PI * 2;
const front = Math.atan2(5.8, 10);

function createStand(T) {
  const stand = new T.Group();
  const enamel = new T.MeshStandardMaterial({color: 0x253039, metalness: .23, roughness: .38});
  const brass = new T.MeshStandardMaterial({color: 0xd9a35b, metalness: .44, roughness: .36});
  const bronze = new T.MeshStandardMaterial({color: 0x895029, metalness: .31, roughness: .47});
  function turn(material, profile) {
    const geometry = new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 128);
    const mesh = new T.Mesh(geometry, material);
    mesh.receiveShadow = true;
    stand.add(mesh);
  }
  turn(enamel, [[0,-2.24],[2.48,-2.24],[2.58,-2.20],[2.59,-2.14],[2.54,-2.08],
    [2.54,-1.94],[2.62,-1.90],[2.62,-1.85],[2.56,-1.81],[0,-1.81]]);
  turn(brass, [[2.59,-2.17],[2.61,-2.156],[2.60,-2.14],[2.55,-2.10]]);
  turn(bronze, [[2.53,-1.958],[2.62,-1.922],[2.63,-1.886]]);
  turn(brass, [[2.62,-1.889],[2.64,-1.85],[2.59,-1.805],[2.54,-1.805]]);
  turn(brass, [[2.51,-1.807],[2.49,-1.807]]);
  const ticks = new T.InstancedMesh(new T.BoxGeometry(), brass, 120);
  const mark = new T.Object3D();
  for (let i = 0; i < ticks.count; i++) {
    const a = i * TAU / ticks.count + front;
    const major = i % 10 === 0;
    mark.position.set(Math.sin(a)*2.542, -2.024, Math.cos(a)*2.542);
    mark.rotation.set(0, a, major ? Math.PI/4 : 0);
    mark.scale.set(major ? .078 : .014, major ? .078 : i%5 ? .032 : .075, .012);
    mark.updateMatrix();
    ticks.setMatrixAt(i, mark.matrix);
  }
  stand.add(ticks);
  return stand;
}

function mount(T, createCitadel, createHighland, createEncounter, createKnight, createFalcon, createBlueprint, createPicker, createTreeFire) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {alpha:true, antialias:true, powerPreference:"low-power"});
  if (!gl) return;
  const renderer = new T.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
  const scene = new T.Scene();
  const haze = new T.Fog(0x17223b,32,34);
  scene.fog=haze;
  const camera = new T.OrthographicCamera(-3.45,3.45,3.45,-3.45,.1,32);
  const keep = createCitadel(T);
  const land = createHighland(T);
  const stand=createStand(T);
  scene.add(stand, land, keep);
  const sky = new T.HemisphereLight();
  const sun = new T.DirectionalLight();
  const rim = new T.DirectionalLight();
  const gate = new T.PointLight(0xff9232, 0, 1.55);
  gate.position.set(0,.39,1.15);
  sun.position.set(-3.2,6,5.6);
  rim.position.set(3,4,-4);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  sun.castShadow = true;
  const size = matchMedia("(pointer: coarse)").matches ? 1024 : 2048;
  sun.shadow.mapSize.set(size,size);
  Object.assign(sun.shadow.camera, {left:-3.6, right:3.6, bottom:-3.6, top:3.6, near:3, far:15});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00016;
  sun.shadow.normalBias = .006;
  scene.add(sky,sun,rim,gate);
  const play = createEncounter(T, scene, keep, land, gate, createKnight(T), createFalcon(T));
  const fire = createTreeFire(T,scene,land,play.radial);
  const flag = keep.getObjectByName("Pennant");
  let night;
  function lighting() {
    night = document.documentElement.dataset.theme === "dark";
    haze.color.setHex(night ? 0x17223b : 0xe0e5ee);
    sky.color.set(night ? 0xa4c8ff : 0xe1f2ff);
    sky.groundColor.set(night ? 0x716789 : 0xd6ac86);
    sky.intensity = night ? 1.65 : 1.78;
    sun.color.set(night ? 0xffd3a0 : 0xffe3bf);
    sun.intensity = night ? 2.8 : 3.18;
    rim.color.set(night ? 0x8bd5ff : 0xffefcb);
    rim.intensity = night ? 4.15 : 1.72;
  }

  const buttons = [...document.querySelectorAll(".system-loop__track [data-phase]")];
  const blueprint = createBlueprint(T,[stand,land,keep]);
  const originalName = stage.getAttribute("aria-label");
  const home = () => Math.round(current/TAU)*TAU;
  const ease = T.MathUtils.smoothstep;
  const actions = {...play.lengths, fire:fire.duration};
  const durations = {design:3.6, build:4.8, ...actions};
  // The wall clock keeps running off screen, while the animation clock pauses.
  const cooldown = 180_000;
  let replayAt = Infinity;
  function resetCooldown() {
    replayAt = Date.now()+cooldown;
  }
  const focus = new T.Vector3(0,.16,0);
  let current = 0, target = 0, previous = 0, frame = 0, timer;
  let visible = false, lost = false, flying = false, drag = null, skipTap = false;
  let openingPending = true;
  let time = 0, mode = "idle", elapsed = 0, sequence = false;
  let spinStart = 0, spinEnd = 0;
  const stopped = () => mode === "idle" || elapsed >= durations[mode];
  function requestDraw() {
    clearTimeout(timer);
    if (!frame && visible && !lost && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function changeMode(next) {
    blueprint.hide();
    if (mode==="fire") fire.update(-1);
    land.userData.build(Infinity);
    keep.userData.build(1);
    mode = next;
    elapsed = 0;
    stage.dataset.scene = next;
    for (const button of buttons) {
      button.setAttribute("aria-pressed", String(button.dataset.phase===next));
    }
    stage.setAttribute("aria-label", sequence ? "전체 연출 닫기" : "성채 전체 연출 재생");
    stage.setAttribute("aria-pressed", String(sequence));
    if (next === "design") {
      // Settle the gate and flag before extracting the hidden-line geometry.
      play.update(0,night,time,current,false,"idle");
      flag.userData.wave(0);
      blueprint.show(night);
      spinStart = current;
      spinEnd = current + TAU;
    } else if (next==="build" || next==="verify" || next==="knight") {
      target = home();
    }
    requestDraw();
  }
  function start(next) {
    if (lost || !stage.classList.contains("is-ready")) return;
    if (typeof next==="object") {
      fire.ignite(next);
      next="fire";
    }
    resetCooldown();
    previous = 0;
    sequence = next==="all";
    changeMode(sequence ? "design" : next);
  }
  function finish() {
    sequence = false;
    changeMode("idle");
  }
  function toggleSequence() {
    if (sequence) finish();
    else start("all");
  }
  for (const button of buttons) {
    button.addEventListener("click", () => start(button.dataset.phase));
    button.addEventListener("keydown", e => {
      if (e.key === "Escape") finish();
    });
  }

  function draw(now) {
    frame = 0;
    if (!visible || lost || document.hidden) return;
    if ((!stopped() || flying) && !reduced.matches && now-previous < 15) {
      requestDraw();
      return;
    }
    const delta = previous ? (now-previous)/1000 : 0;
    previous = now;
    const dt = Math.min(.125,delta);
    if (!reduced.matches) {
      time += delta;
      // The visibility guard above defers a missed replay to the first visible
      // frame. A fresh deadline replaces any number of missed intervals.
      if (!drag && Date.now()>=replayAt) start("all");
    }
    if (mode!=="idle") {
      if (reduced.matches) {
        // Show the three stills in order for an explicit full replay.
        if (sequence) {
          elapsed+=dt;
          if (elapsed>=1.4 && mode!=="verify") changeMode(mode==="design"?"build":"verify");
        } else elapsed=durations[mode];
      } else if (previous && !stopped()) {
        // Carry the last frame's overshoot across cuts so the full shot
        // stays at 14 seconds even when a device draws fewer frames.
        elapsed+=delta;
        while (stopped()) {
          if (mode==="design") current=target=spinEnd;
          if (mode in actions) {
            finish();
            break;
          }
          if (!sequence) break;
          const carry=elapsed-durations[mode];
          changeMode(mode==="design"?"build":"verify");
          elapsed=carry;
        }
      }
    }

    let elevation=4.6, zoom=1, vignette=0, yaw=0;
    focus.set(0,.16,0);
    const drafting=mode==="design";
    const building=mode==="build" && !stopped() && !reduced.matches;
    if (drafting && !reduced.matches && !stopped()) {
      const p=elapsed/durations.design;
      // A short low-angle approach, an elevated rear view and a level return.
      // Linear middle segment with smooth acceleration and braking at both ends.
      const ramp=.18;
      const easeIn=x => x*x/(2*ramp*(1-ramp));
      const u=p<ramp ? easeIn(p) : p>1-ramp ? 1-easeIn(1-p) : (p-ramp/2)/(1-ramp);
      current=target=spinStart+(spinEnd-spinStart)*u;
      // Frame both the flag and the front edge of the plinth as the camera
      // rises. The rim projects lower than the spire at high elevations.
      const height = Math.sin(Math.PI*p)**2;
      elevation+=height*(2.65-5.85*Math.sin(TAU*p));
      const pitch=Math.atan2(elevation,11.56);
      const high=ease(elevation,4.6,10);
      focus.y=.16-.47*high;
      const lower=(2.24+focus.y)*Math.cos(pitch)+2.61*Math.sin(pitch);
      const upper=(3.49-focus.y)*Math.cos(pitch)+.42*Math.sin(pitch);
      zoom=Math.min(1+height*.04,3.32/Math.max(lower,upper));
    } else {
      const diff=target-current;
      if (reduced.matches || drag || Math.abs(diff)<.001) current=target;
      else current+=diff*(1-Math.exp(-dt/.105));
    }

    if (drafting) {
      blueprint.show(night);
      flying=false;
    } else {
      // Preserve the authored 7.4-second construction cues and their order.
      const buildTime=building ? 7.4*elapsed/durations.build : Infinity;
      land.userData.build(buildTime);
      keep.userData.build(ease(buildTime,4.52,7.14));
      if (flag.visible) flag.userData.wave(time);
      land.userData.flow(time);
      if (mode==="fire") fire.update(reduced.matches ? 1.43 : elapsed);
      const view=play.update(elapsed,night,time,current,!reduced.matches,
        mode==="build" && !building ? "idle" : mode);
      flying=view.flying;
      if (building) {
        // Follow the low features first, then pull back for the roof and flag.
        const close=1-ease(buildTime,4.15,7.1);
        focus.y-=1.21*close;
        zoom+=.19*close;
        elevation+=1.95*close;
        yaw=.19*Math.sin(TAU*elapsed/durations.build);
      } else {
        focus.copy(view.focus);
        zoom=view.zoom;
        vignette=view.dolly;
        yaw=.54*view.dolly;
        elevation-=1.1*view.dolly;
      }
    }
    // No completed-tower shadows on the unbuilt terrain.
    sun.castShadow=!building && !drafting;
    const a=front-current+yaw;
    // Ease in atmospheric depth behind the rider, leaving the whole horse clear.
    const distance=Math.hypot(11.56,elevation);
    const close=ease(vignette,.76,1);
    haze.near=distance+.19+5*(1-close);
    haze.far=haze.near+.87;
    camera.position.set(11.56*Math.sin(a),elevation,11.56*Math.cos(a));
    camera.position.add(focus);
    camera.lookAt(focus);
    if (camera.zoom!==zoom) {
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
      stage.style.setProperty("--vignette",String(vignette));
    }
    renderer.render(scene, camera);
    if (gl.isContextLost()) return;
    if (!stage.classList.contains("is-ready")) {
      stage.classList.add("is-ready");
      stage.setAttribute("role","button");
      stage.setAttribute("aria-label","성채 전체 연출 재생");
      stage.setAttribute("aria-pressed","false");
      stage.tabIndex=0;
      for (const button of buttons) button.disabled=false;
      // The first render bakes the shadow map. Restoring a lost context
      // also makes the stage ready, but should not restart the opening.
      if (openingPending) {
        openingPending=false;
        const shot=new URLSearchParams(location.search).get("scene");
        if (shot==="fire") start(land.userData.trees[13]);
        else if (["hawk","knight","lights","design","build","verify"].includes(shot)) start(shot);
        else if (!reduced.matches) start("all");
      }
    }
    if (current!==target || flying || (!stopped() && !reduced.matches)) requestDraw();
    else if (!reduced.matches || (sequence && mode!=="verify")) timer=setTimeout(requestDraw,65);
  }
  function resize() {
    const px = Math.round(stage.clientWidth * Math.min(2,Math.max(1.4,window.devicePixelRatio || 1)));
    if (px && canvas.width !== px) renderer.setSize(px,px,false);
    requestDraw();
  }
  function orbit(angle) {
    resetCooldown();
    target = angle;
    requestDraw();
  }
  function stepView(step) {
    if (mode!=="idle" && (!step || !stopped() || sequence || mode in actions)) finish();
    orbit(step ? target + step * TAU/8 : home());
  }

  stage.append(canvas);
  const pick=createPicker(T,stage,camera,keep,land,stand);
  function activate(e) {
    // Don't pick through the rider in a close-up. Elsewhere a visible
    // detail can interrupt the reel, even during the opening orbit.
    const closeUp=mode==="verify" || mode==="knight";
    const action=closeUp ? "all" : pick(e);
    if (action && action!=="all") start(action);
    else if (sequence || action || (mode==="build" && !stopped())) toggleSequence();
  }

  let release = -Infinity;
  stage.addEventListener("pointerup", e => {
    if (!e.isPrimary || e.pointerType !== "touch" || lost) return;
    release = e.timeStamp;
    if (drag?.id === e.pointerId && !skipTap) activate(e);
  });
  stage.addEventListener("click", e => {
    if (lost || !stage.classList.contains("is-ready")) return;
    // WebKit can label the compatibility click after a tap as a mouse
    // click. A genuine second press gets its own pointerdown below.
    if (e.detail && (skipTap || e.timeStamp-release < 550)) return;
    if (e.detail) activate(e);
    else toggleSequence();
  });
  stage.addEventListener("keydown", e => {
    if (e.repeat && (e.key === "Enter" || e.key === " ")) return;
    switch (e.key) {
      case "ArrowLeft": stepView(-1); break;
      case "ArrowRight": stepView(1); break;
      case "Home": case "Escape": stepView(0); break;
      case "Enter": case " ": stage.click(); break;
      default: return;
    }
    e.preventDefault();
  });
  stage.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || lost || !stage.classList.contains("is-ready")) return;
    release = -Infinity;
    resetCooldown();
    skipTap = false;
    drag = {id:e.pointerId, x:e.clientX, y:e.clientY, start:current};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!skipTap && Math.hypot(dx,e.clientY-drag.y) < 7) return;
    skipTap = true;
    if (Math.abs(dx) < 7 && !drag.orbiting) return;
    drag.orbiting = true;
    if (!stopped() || sequence || mode in actions) finish();
    orbit(drag.start + dx * Math.PI / stage.clientWidth);
  });
  stage.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("webglcontextlost", e => {
    e.preventDefault();
    lost = true;
    drag = null;
    finish();
    for (const button of buttons) button.disabled=true;
    stage.classList.remove("is-ready");
    stage.style.removeProperty("--vignette");
    stage.setAttribute("role","img");
    stage.setAttribute("aria-label",originalName);
    stage.removeAttribute("aria-pressed");
    stage.removeAttribute("tabindex");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    renderer.shadowMap.needsUpdate = true;
    resize();
  });
  reduced.addEventListener("change", requestDraw);
  window.addEventListener("themechange", () => { lighting(); requestDraw(); });
  function syncVisibility() {
    previous = 0;
    if (!visible || document.hidden) {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame=0;
      return;
    }
    requestDraw();
  }
  document.addEventListener("visibilitychange", syncVisibility);
  new ResizeObserver(resize).observe(stage);
  // Exclude the fixed navigation and the transparent edge of the stage.
  const nav=document.querySelector("[data-nav]");
  const threshold=.1;
  let observer;
  function observeStage() {
    observer?.disconnect();
    observer=new IntersectionObserver(entries => {
      const entry=entries.at(-1);
      visible=entry.isIntersecting && entry.intersectionRatio>=threshold;
      syncVisibility();
    },{threshold,rootMargin:`-${nav?.offsetHeight || 0}px 0px 0px`});
    observer.observe(stage);
  }
  if (nav) new ResizeObserver(observeStage).observe(nav);
  else observeStage();
  lighting();
  renderer.shadowMap.needsUpdate = true;
  resize();
}

if (stage && window.WebGL2RenderingContext && !navigator.connection?.saveData &&
    !matchMedia("(forced-colors: active)").matches) {
  Promise.all([import(THREE_URL), import("./citadel.js?v=2"), import("./highland.js?v=5"),
    import("./blueprint.js?v=2"), import("./encounter.js?v=9"), import("./knight.js?v=4"), import("./falcon.js?v=2"),
    import("./picking.js?v=2"), import("./tree-fire.js?v=1")])
    .then(([T, keep, terrain, draft, event, guard, bird, input, effect]) =>
      mount(T, keep.createCitadel, terrain.createHighland, event.createEncounter, guard.createKnight,
        bird.createFalcon, draft.createBlueprint, input.createPicker, effect.createTreeFire))
    .catch(error => console.warn("3D 미리보기를 불러오지 못했습니다.", error));
}
