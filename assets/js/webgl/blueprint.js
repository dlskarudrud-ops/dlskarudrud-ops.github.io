// Opaque paper fills the depth buffer before the ink pass. Feature edges
// preserve the profile of the model without drawing every triangulated face.
export function createBlueprint(T, roots) {
  const parts = [];
  const paper = new T.MeshBasicMaterial({
    side:T.DoubleSide, polygonOffset:true, polygonOffsetFactor:.45,
    polygonOffsetUnits:2, toneMapped:false
  });
  const ink = new T.LineBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, toneMapped:false
  });
  const pen = new T.Color();
  let active = false, dark;

  function contours(mesh) {
    const geometry = new T.EdgesGeometry(mesh.geometry, 21);
    if (!mesh.isInstancedMesh) return geometry;
    // The brass tick marks share one box. Bake all their local transforms
    // into one set of strokes rather than drawing a box at the origin.
    const source = geometry.attributes.position;
    const positions = new Float32Array(mesh.count * source.count * 3);
    const matrix = new T.Matrix4(), v = new T.Vector3();
    for (let i=0; i<mesh.count; i++) {
      mesh.getMatrixAt(i,matrix);
      for (let j=0; j<source.count; j++) {
        v.fromBufferAttribute(source,j).applyMatrix4(matrix)
          .toArray(positions,3*(i*source.count+j));
      }
    }
    geometry.setAttribute("position",new T.BufferAttribute(positions,3));
    return geometry;
  }

  function prepare() {
    for (const root of roots) root.traverse(mesh => {
      if (!mesh.isMesh) return;
      const lines = new T.LineSegments(contours(mesh),ink);
      lines.raycast = () => {};
      mesh.add(lines);
      parts.push({mesh, lines, version:mesh.geometry.attributes.position.version});
    });
  }

  function shade({mesh,lines}) {
    const geometry = lines.geometry;
    const points = geometry.attributes.position;
    const tint = geometry.attributes.color ||
      new T.BufferAttribute(new Float32Array(3*points.count),3);
    const c = new T.Color(), a = new T.Vector3(), b = new T.Vector3();
    // Separate fine masonry joints from the long structural lines. Use
    // opaque tints so multiple identical edges don't add up to a bright blob.
    const accent = mesh.isInstancedMesh || mesh.name==="Pennant" || mesh.name==="Lit glass";
    for (let i=0; i<points.count; i+=2) {
      const length = a.fromBufferAttribute(points,i).distanceTo(b.fromBufferAttribute(points,i+1));
      const weight = accent ? .83 : .23+.69*T.MathUtils.smoothstep(length,.02,.22);
      c.copy(paper.color).lerp(pen, dark ? .04+.96*weight*weight : 1-(1-weight)**1.7);
      tint.setXYZ(i,c.r,c.g,c.b);
      tint.setXYZ(i+1,c.r,c.g,c.b);
    }
    geometry.setAttribute("color",tint);
    tint.needsUpdate = true;
  }

  function show(night) {
    if (active && night===dark) return;
    if (!parts.length) prepare();
    const repaint = dark!==night;
    dark = night;
    paper.color.setHex(night ? 0x0a1c2c : 0xeff8ff);
    pen.setHex(night ? 0x92eaff : 0x124979);
    for (const part of parts) {
      const {mesh,lines} = part;
      if (!active) {
        part.material = mesh.material;
        part.cast = mesh.castShadow;
        mesh.material = paper;
        mesh.castShadow = false;
        lines.visible = true;
      }
      // A completed build restores the exact rest vertices. Only the waving
      // pennant needs fresh edges when returning to this view.
      const version = mesh.geometry.attributes.position.version;
      const moved = mesh.name==="Pennant" && version!==part.version;
      if (moved) {
        lines.geometry.dispose();
        lines.geometry = contours(mesh);
        part.version = version;
      }
      if (repaint || moved || !lines.geometry.attributes.color) shade(part);
    }
    active = true;
  }

  function hide() {
    if (!active) return;
    for (const {mesh,lines,material,cast} of parts) {
      mesh.material = material;
      mesh.castShadow = cast;
      lines.visible = false;
    }
    active = false;
  }
  return {show,hide};
}
