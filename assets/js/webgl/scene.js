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

function mount(T, createCitadel, createHighland, createEncounter, createKnight, createFalcon) {
  const controls = stage.nextElementSibling;
  const trigger = controls.querySelector(".diorama__play");
  const reset = controls.querySelector('[data-turn="0"]');
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {alpha:true, antialias:true, powerPreference:"low-power"});
  if (!gl) return;
  const renderer = new T.WebGLRenderer({canvas, context:gl, alpha:true, antialias:true});
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-3.45,3.45,3.45,-3.45,.1,32);
  const keep = createCitadel(T);
  const land = createHighland(T);
  scene.add(createStand(T), land, keep);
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
  const flag = keep.getObjectByName("Pennant");
  let night;
  function lighting() {
    night = document.documentElement.dataset.theme === "dark";
    sky.color.set(night ? 0xa4c8ff : 0xe1f2ff);
    sky.groundColor.set(night ? 0x716789 : 0xd6ac86);
    sky.intensity = night ? 1.65 : 1.78;
    sun.color.set(night ? 0xffd3a0 : 0xffe3bf);
    sun.intensity = night ? 2.8 : 3.18;
    rim.color.set(night ? 0x8bd5ff : 0xffefcb);
    rim.intensity = night ? 4.15 : 1.72;
  }

  let current = 0, target = 0, previous = 0, frame = 0;
  let visible = true, lost = false, drag = null;
  let time = 0, elapsed = -1, timer, skipTap = false;
  const originalName = stage.getAttribute("aria-label");
  const home = () => Math.round(current/TAU)*TAU;
  function requestDraw() {
    clearTimeout(timer);
    if (!frame && visible && !lost && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function toggleEncounter(active) {
    elapsed = active ? 0 : -1;
    stage.setAttribute("aria-label", active ? "장면 닫기" : "기사와 매 등장");
    stage.setAttribute("aria-pressed", String(active));
    trigger.setAttribute("aria-pressed", String(active));
    trigger.textContent = active ? "돌아가기" : "기사 부르기";
    if (active) orbit(home());
    requestDraw();
  }
  function draw(now) {
    frame = 0;
    if (!visible || lost || document.hidden) return;
    if (elapsed >= 0 && !reduced.matches && now - previous < 15) {
      requestDraw();
      return;
    }
    const dt = previous ? Math.min(125,now-previous) : 0;
    previous = now;
    const diff = target - current;
    if (reduced.matches || drag || Math.abs(diff) < .001) current = target;
    else current += diff * (1 - Math.exp(-dt/105));
    // On reduced motion, a tap toggles the salute as a still image.
    if (elapsed >= 0) {
      elapsed = reduced.matches ? 3.33 : elapsed + dt/1000;
      if (!reduced.matches && elapsed >= play.duration) toggleEncounter(false);
    }
    if (!reduced.matches) time += dt/1000;
    flag.userData.wave(time);
    land.userData.flow(time);
    const view = play.update(elapsed,night);
    const a = front - current - .13*view.dolly;
    camera.position.set(11.56*Math.sin(a), 4.6-1.75*view.dolly, 11.56*Math.cos(a));
    camera.position.add(view.focus);
    camera.lookAt(view.focus);
    if (camera.zoom !== view.zoom) {
      camera.zoom = view.zoom;
      camera.updateProjectionMatrix();
      stage.style.setProperty("--vignette", String(view.dolly));
    }
    renderer.render(scene, camera);
    if (gl.isContextLost()) return;
    if (controls.hidden) {
      stage.classList.add("is-ready");
      stage.setAttribute("role","button");
      stage.setAttribute("aria-label","기사와 매 등장");
      stage.setAttribute("aria-pressed","false");
      stage.tabIndex = 0;
      controls.hidden = false;
    }
    if (current !== target || (elapsed>=0 && !reduced.matches)) requestDraw();
    else if (!reduced.matches) timer = setTimeout(requestDraw, 65);
  }
  function resize() {
    const px = Math.round(stage.clientWidth * Math.min(2,Math.max(1.4,window.devicePixelRatio || 1)));
    if (px && canvas.width !== px) renderer.setSize(px,px,false);
    requestDraw();
  }
  function orbit(angle) {
    target = angle;
    reset.hidden = Math.abs(Math.sin(target/2)) < .0001;
    requestDraw();
  }
  function stepView(step) {
    if (elapsed >= 0) toggleEncounter(false);
    orbit(step ? target + step * TAU/8 : home());
  }

  stage.append(canvas);
  // Some touch browsers consume the next synthetic click to stop a fling.
  // Handle an actual release only inside the same button. A scroll dispatches
  // pointercancel instead, and keyboard activation still uses the click path.
  let release = -Infinity;
  function activate(button) {
    if (button===trigger || button===stage) {
      toggleEncounter(elapsed < 0);
      return;
    }
    const step = Number(button.dataset.turn);
    if (!step && button.matches(":focus-visible")) stage.focus({preventScroll:true});
    stepView(step);
  }
  function handleTouch(e) {
    if (!e.isPrimary || e.pointerType!=="touch" || controls.hidden || lost) return;
    const button = e.target.closest("button") || stage;
    release = e.timeStamp;
    if (!button.contains(document.elementFromPoint(e.clientX,e.clientY))) return;
    if (button!==stage || !skipTap) activate(button);
  }
  function touchClick(e) {
    return e.detail && e.pointerType!=="mouse" && e.timeStamp-release<550;
  }
  controls.addEventListener("pointerup",handleTouch);
  stage.addEventListener("pointerup",handleTouch);
  stage.addEventListener("click", e => {
    if (lost || controls.hidden || touchClick(e) || (skipTap && e.detail)) return;
    activate(stage);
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
  controls.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (button && !touchClick(e)) activate(button);
  });
  stage.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || lost || controls.hidden) return;
    skipTap = false;
    drag = {id:e.pointerId, x:e.clientX, start:current};
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", e => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    if (!skipTap && Math.abs(dx)<7) return;
    skipTap = true;
    if (elapsed >= 0) toggleEncounter(false);
    orbit(drag.start + dx * Math.PI / stage.clientWidth);
  });
  stage.addEventListener("lostpointercapture", () => { drag = null; });
  canvas.addEventListener("webglcontextlost", e => {
    e.preventDefault();
    lost = true;
    drag = null;
    toggleEncounter(false);
    stage.classList.remove("is-ready");
    stage.style.removeProperty("--vignette");
    stage.setAttribute("role","img");
    stage.setAttribute("aria-label",originalName);
    stage.removeAttribute("aria-pressed");
    stage.removeAttribute("tabindex");
    controls.hidden = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    renderer.shadowMap.needsUpdate = true;
    resize();
  });
  reduced.addEventListener("change", requestDraw);
  window.addEventListener("themechange", () => { lighting(); requestDraw(); });
  document.addEventListener("visibilitychange", requestDraw);
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestDraw();
  }).observe(stage);
  lighting();
  renderer.shadowMap.needsUpdate = true;
  resize();
}

if (stage && window.WebGL2RenderingContext && !navigator.connection?.saveData &&
    !matchMedia("(forced-colors: active)").matches) {
  Promise.all([import(THREE_URL), import("./citadel.js?v=1"), import("./highland.js?v=1"),
    import("./encounter.js?v=1"), import("./knight.js?v=1"), import("./falcon.js?v=1")])
    .then(([T, keep, terrain, event, guard, bird]) =>
      mount(T, keep.createCitadel, terrain.createHighland, event.createEncounter, guard.createKnight, bird.createFalcon))
    .catch(error => console.warn("3D 미리보기를 불러오지 못했습니다.", error));
}
