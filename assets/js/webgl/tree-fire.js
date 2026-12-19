// One reusable effect, in the same local coordinates as the firs.
export function createTreeFire(T, scene, land, radial) {
  const anchor = new T.Group();
  anchor.name = "Fir fire";
  anchor.rotation.y = land.rotation.y;
  const fire = new T.Group();
  anchor.add(fire);
  scene.add(anchor);
  const light = new T.PointLight(0xff6516,0,1.2);
  scene.add(light);
  const halo = new T.Sprite(new T.SpriteMaterial({
    map:radial,
    color:0xff5a0a,blending:T.AdditiveBlending,depthWrite:false,transparent:true
  }));
  halo.position.set(0,.65,0);
  halo.scale.set(1.16,1.65,1);
  fire.add(halo);
  const tau = Math.PI*2;
  const {sin,cos} = Math;
  const smooth = T.MathUtils.smoothstep;
  const ember = new T.MeshBasicMaterial({color:0xffda68});
  const coal = new T.OctahedronGeometry(1);
  const sparks = Array.from({length:18},()=>new T.Mesh(coal,ember));
  const cloud = new T.DodecahedronGeometry(1);
  const smoke = Array.from({length:10},()=>new T.Mesh(cloud,new T.MeshLambertMaterial({
    color:0x77747e,transparent:true,depthWrite:false,flatShading:true
  })));
  fire.add(...sparks,...smoke);

  // Tapered rings form separate tongues around the branches and crown.
  // Each tip trails its base as a little of the heat drifts sideways.
  const layers = [0,.23,.49,.74,1];
  const widths = [.38,1,.84,.47,0];
  const tongues = 16, sides = 6;
  const xyz = new T.BufferAttribute(new Float32Array(tongues*layers.length*sides*3),3);
  xyz.setUsage(T.DynamicDrawUsage);
  const colors=[],indices=[];
  for (let i=0;i<tongues;i++) {
    const ramp = i%3===0 ? [0xff7010,0xffbf22,0xffec72,0xffcd34,0xff7917]
                        : [0xff4511,0xff9d10,0xff6510,0xff3c0b,0xe82409];
    for (let j=0;j<layers.length;j++) {
      const tint = new T.Color(ramp[j]);
      const start=(i*layers.length+j)*sides;
      for (let k=0;k<sides;k++) {
        colors.push(tint.r,tint.g,tint.b);
        if (!j) continue;
        const a=start+k,b=start+(k+1)%sides;
        indices.push(a-sides,a,b,b,b-sides,a-sides);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position",xyz);
  geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  const flames = new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  flames.frustumCulled=false;
  fire.add(flames);

  function ignite(tree) {
    fire.position.set(tree.x,tree.y,tree.z);
    fire.scale.setScalar(tree.h);
    light.distance=tree.h*1.22;
  }
  function update(time) {
    anchor.visible = time>=0;
    if (!anchor.visible) {
      light.intensity=0;
      return;
    }
    const heat=smooth(time,0,.36)*(1-smooth(time,2.05,3.08));
    const gust=.07*sin(4*time)+.035*sin(9*time);
    light.position.set(.04,.43+.37*smooth(time,.05,1.1),.16);
    fire.localToWorld(light.position);
    light.intensity=heat*fire.scale.y**2*(.81+.12*sin(15*time)+.08*sin(28*time));
    halo.material.opacity=heat*(.63+.12*sin(12*time));
    flames.visible=heat>0;
    for (let i=0;i<tongues && heat>0;i++) {
      const a=i*2.4;
      const base=.16+.16*Math.floor(i/4);
      const size=heat*smooth(time,base-.16,base+.18);
      const height=(.34+.13*sin(time*8+a)+.067*sin(time*13+i)+.16*base)*size;
      const spread=(i%3===0 ? .058 : .093)*size;
      const radius=.217-.163*base+(i%3===0 ? .038 : 0);
      for (let j=0;j<layers.length;j++) {
        const t=layers[j],wave=7*time-4*t+a;
        const r=radius*(1-.29*t);
        const x=cos(a)*r+t*(.064*sin(wave)+gust+.065);
        const z=sin(a)*r+t*.061*cos(wave);
        const w=spread*widths[j];
        for (let k=0;k<sides;k++) {
          const b=tau*k/sides+a;
          xyz.setXYZ((i*layers.length+j)*sides+k,x+w*cos(b),base+height*t,z+w*sin(b));
        }
      }
    }
    xyz.needsUpdate=true;
    sparks.forEach((spark,i)=>{
      const u=(time*(.81+.05*(i%7))+i*.618)%1;
      const a=i*2.4+u*2;
      const r=.17+.17*u;
      spark.position.set(cos(a)*r+u*.17,.44+u*(.76+.13*(i%5)),r*sin(a));
      const w=heat*(.009+.006*(i%3))*sin(Math.PI*u);
      spark.scale.set(w,w*2.1,w);
      spark.rotation.z=-.37*cos(a);
    });
    smoke.forEach((puff,i)=>{
      const age=time-.47-i*.244;
      const u=age/1.82;
      puff.visible=u>0 && u<1;
      if (!puff.visible) return;
      const x=.093*cos(4*u+i*2.4)+.42*u*u;
      puff.position.set(x,1.01+.99*u,.1*sin(i*2.4+3*u));
      puff.rotation.set(i+.8*u,i*2-u,.5*u+i);
      puff.scale.setScalar((.079+.159*u)*smooth(u,0,.22));
      puff.material.opacity=.65*(1-smooth(u,.25,1));
    });
  }
  update(-1);
  return {ignite,update,duration:4.5};
}
