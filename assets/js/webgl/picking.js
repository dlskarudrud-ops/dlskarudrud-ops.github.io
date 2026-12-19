// Pick the visible face first. The lit passage and the gate lamps are
// deliberately separate targets, even when the grille is raised.
export function createPicker(T, stage, camera, keep, land, stand) {
  const flag = keep.getObjectByName("Pennant");
  const actions = new Map([
    [flag, "hawk"],
    [keep.getObjectByName("Passage"), "knight"],
    [keep.getObjectByName("Portcullis"), "knight"],
    [keep.getObjectByName("Lit glass"), "lights"],
    [land.getObjectByName("Bridge lanterns"), "lights"]
  ]);
  // Exclude the wireframe lines, flares and other decorative children.
  const surfaces = [keep, land, stand].flatMap(root => root.children.filter(o => o.isMesh));
  const targets = [...actions.keys()];
  const trees = surfaces.filter(o => o.userData.treeAt);
  const treeAt = hit => hit?.object.userData.treeAt?.(hit.faceIndex);
  const ray = new T.Raycaster();
  const pointer = new T.Vector2();

  return event => {
    const {left, top, width, height} = stage.getBoundingClientRect();
    const x = event.clientX-left, y = event.clientY-top;
    if (!width || !height || x<0 || x>width || y<0 || y>height) return null;
    const visible = surfaces.filter(o => o.visible && o.parent.visible);
    const active = targets.filter(o => o.visible && o.parent.visible);
    // The waving cloth can move outside its original bounding sphere.
    if (flag.visible) flag.geometry.computeBoundingSphere();
    function aim(dx, dy) {
      pointer.set(2*(x+dx)/width-1, 1-2*(y+dy)/height);
      ray.setFromCamera(pointer, camera);
    }

    aim(0,0);
    const first = ray.intersectObjects(visible, false)[0];
    const hit = first?.object;
    if (actions.has(hit)) return actions.get(hit);
    const tree = treeAt(first);
    if (tree) return tree;
    if (hit?.parent === stand || hit?.name === "House standard") return "all";

    // Sample small rings in CSS pixels, nearest first. Test only the few
    // interactive meshes until a candidate needs a full occlusion check.
    const touch = event.pointerType === "touch";
    const padding = Math.min(width*.03, touch ? 10 : 5);
    // Allow a narrow gap between branches against the sky or a hillside.
    // Never move a tap from a building, bridge or lamp onto a nearby tree.
    const canopy = !hit || hit.userData.ground
      ? trees.filter(o => o.visible && o.parent.visible) : [];
    let nearbyTree;
    for (let ring=1; ring<=3; ring++) {
      const radius = padding*ring/3;
      const count = 4*(ring+1);
      for (let i=0; i<count; i++) {
        const angle = 2*Math.PI*i/count;
        aim(radius*Math.cos(angle), radius*Math.sin(angle));
        if (ring===1 && !nearbyTree && canopy.length &&
            treeAt(ray.intersectObjects(canopy, false)[0])) {
          nearbyTree = treeAt(ray.intersectObjects(visible, false)[0]);
        }
        const near = ray.intersectObjects(active, false)[0]?.object;
        if (!near || (!hit && near!==flag)) continue;
        if (ray.intersectObjects(visible, false)[0]?.object === near) return actions.get(near);
      }
    }
    return nearbyTree || (hit ? "all" : null);
  };
}
