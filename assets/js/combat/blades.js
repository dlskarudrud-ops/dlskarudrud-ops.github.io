// The weapon's +X axis runs from the pommel to the point. All five
// apparitions share this mesh, including the inlaid blade and swept guard.
function forge(T) {
  const p=[],c=[];
  const ink=0x4d47a3, amethyst=0x8474ea, pale=0xc4baff, ice=0xf7f6ff;
  function tri(tint,a,b,d) {
    p.push(...a,...b,...d);
    for(let i=0;i<3;i++) c.push(tint>>16,(tint>>8)&255,tint&255);
  }
  function facet(tint,a,b,d,e) {
    tri(tint,a,b,d);
    tri(tint,a,d,e);
  }
  // Hollow-ground blade with a high ridge, a dark fuller and a silver edge.
  const stations=[[-.256,.021],[-.188,.062],[-.153,.042],[.358,.031],
    [.379,.042],[.498,0]];
  for (const side of [-1,1]) for(const slope of [-1,1]) {
    let prev;
    for (const [x,w] of stations) {
      const section=[[0,.37],[.10,.33],[.23,.25],[.67,.15],[.78,.12],[1,0]]
        .map(([v,h])=>[x,side*v*w,slope*h*w]);
      const colors=[ice,amethyst,side*slope>0 ? 0x6459bf:ink,0x9989ff,ice];
      if(prev) for(let j=0;j<5;j++)
        facet(x>.4 ? (j%2?ice:pale) : colors[j],prev[j],prev[j+1],section[j+1],section[j]);
      prev=section;
    }
  }
  function spindle(x0,x1,r,a,b) {
    const steps=12;
    for(let i=0;i<steps;i++) {
      const pt=(x,j)=>[x,r*Math.sin(Math.PI*j/6),r*Math.cos(Math.PI*j/6)];
      facet(i%4===0 ? a:b,pt(x0,i),pt(x0,i+1),pt(x1,i+1),pt(x1,i));
    }
  }
  spindle(-.459,-.248,.013,ice,amethyst);
  for(const x of [-.438,-.343,-.332,-.267]) spindle(x,x+.009,.022,ice,pale);
  function jewel(x,y,w,h,depth) {
    const rim=[[x-w,y,0],[x,y+h,0],[x+w,y,0],[x,y-h,0]];
    for (const s of [-1,1]) for(let i=0;i<4;i++)
      tri([pale,ice,amethyst,pale][i],rim[i],rim[(i+1)%4],[x-.006,y+.004,s*depth]);
  }
  jewel(-.468,0,.044,.028,.02);
  jewel(-.254,0,.063,.05,.055);
  for(const s of [-1,1]) {
    // Interlocking curled prongs and two tapered rails on each side.
    const sweep=(nodes,width)=>{
      const path=new T.CatmullRomCurve3(nodes.map(([x,y])=>new T.Vector3(x,s*y,0)));
      let last;
      for(let i=0;i<=24;i++) {
        const u=i/24, point=path.getPoint(u),dir=path.getTangent(u);
        const w=width*Math.pow(Math.sin(Math.PI*u),.66);
        const ring=[[1,0],[.48,.63],[0,1.05],[-1,0],[0,-1.05],[.48,-.63]]
          .map(([v,z])=>[point.x-dir.y*v*w,point.y+dir.x*v*w,z*w]);
        if(last) for(let j=0;j<6;j++) {
          const k=(j+1)%6;
          facet([ice,pale,ink,ink,pale,ice][j],last[j],last[k],ring[k],ring[j]);
        }
        last=ring;
      }
    };
    sweep([[-.315,.001],[-.28,.066],[-.314,.105],[-.262,.092],[-.235,.062],[-.196,.055],[-.145,.021]],.018);
    sweep([[-.245,.043],[-.206,.076],[-.15,.059],[-.081,.041],[.035,.012]],.012);
    sweep([[-.337,0],[-.266,.044],[-.244,.033],[-.217,.01]],.011);
    jewel(-.234,.096,.022,.013,.012);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
  geo.setAttribute("tone",new T.Uint8BufferAttribute(c,3,true));
  return geo;
}

const noise=`
float hash(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}`;

// Curved plum petals in the wake of the wrist. Give each petal a spin axis,
// a curved leading edge and two colours so it still reads when seen side-on.
function wake(T,root){
  const V=T.Vector3;
  const path=new T.PlaneGeometry(1,1,8,11);
  const pos=path.attributes.position,col=[];
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2,v=pos.getY(i)+.5;
    const flare=Math.sin(v*2.83)**.71;
    pos.setXYZ(i,u*.38*flare,v-.46-.095*(1-Math.abs(u))*v**8,.23*u*u+.205*v*v);
    col.push(.4+.6*v,.26+.63*v,.78+.22*v);
  }
  path.computeVertexNormals();
  path.setAttribute("color",new T.Float32BufferAttribute(col,3));
  const petals=new T.InstancedMesh(path,new T.MeshBasicMaterial({
    vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,opacity:.86
  }),34);
  petals.renderOrder=6;
  petals.frustumCulled=false;
  root.add(petals);
  const star=new T.Sprite(new T.SpriteMaterial({
    color:0xffffff,blending:T.AdditiveBlending,transparent:true,depthWrite:false
  }));
  const c=document.createElement("canvas");c.width=c.height=256;
  const g=c.getContext("2d");
  const a=g.createRadialGradient(128,128,0,128,128,127);
  for(const [u,s] of [[0,"#fff5ef"],[.08,"#ffdfa9cc"],[.26,"#bb7eff88"],[.67,"#7f52ff33"],[1,"#7945ff00"]])a.addColorStop(u,s);
  g.fillStyle=a;g.fillRect(0,0,256,256);
  g.translate(128,128);
  for(let i=0;i<4;i++){
    g.rotate(Math.PI*.5);
    const size=i%2?106:65;
    g.fillStyle="#fff7e8bf";g.beginPath();g.moveTo(-9,0);
    g.quadraticCurveTo(-2,-9,0,-size);g.quadraticCurveTo(2,-9,9,0);g.fill();
  }
  star.material.map=new T.CanvasTexture(c);
  star.material.map.colorSpace=T.SRGBColorSpace;
  star.renderOrder=7;
  root.add(star);
  const p=new T.Object3D(),from=new V();
  const {sin,cos,PI}=Math,smooth=T.MathUtils.smoothstep;
  return (time,origin,energy,flight,fade,contact)=>{
    const charging=energy*(1-smooth(flight,.01,.38))*(1-smooth(time,9.73,10.19));
    const flash=(.55+.086*sin(time*9)+.42*smooth(time,1.9,2.24)*(1-smooth(time,2.27,2.51)))*charging;
    star.visible=flash>.001;
    star.position.copy(origin);
    star.scale.setScalar(.25*flash+.185*flash**3);
    star.material.rotation=.55*time;
    star.material.opacity=flash;
    const burst=contact<0?0:smooth(contact,0,.41);
    from.copy(origin);
    from.x-=.10;
    for(let i=0;i<petals.count;i++){
      const phase=(i*.618034+time*(.34+.07*sin(i*34.1)))%1;
      const a=i*2.401+phase*3.48;
      const r=.31+.13*sin(i*4.1);
      const h=sin(PI*phase);
      const s=(.018+.041*(.5+.5*sin(7*i)))*h;
      const k=i<12;
      const scale=k?charging:(energy+.49*sin(PI*fade));
      const point=p.position;
      if(k){
        point.set(from.x+phase*.68,from.y+r*h*cos(a),from.z+h*r*sin(a)-.071*phase);
      }else{
        const offset=i%5;
        point.set(.052-.512*cos(a)*h+1.14*flight+.18*burst*sin(a*3),
          .21+1.73*phase+.052*sin(a)+.11*fade,.38*sin(a)-.152);
        if(flight>.48){
          const l=smooth(flight,.48,1);
          point.y=T.MathUtils.lerp(point.y,1.49-.239*offset+.37*sin(a)*h+.42*fade,l);
        }
      }
      p.rotation.set(a*2.52,i+phase*6.22,2*a+.13*time);
      p.scale.setScalar(s*scale);
      p.updateMatrix();petals.setMatrixAt(i,p.matrix);
    }
    petals.instanceMatrix.needsUpdate=true;
  };
}

export function createBlades(T) {
  const root=new T.Group();
  root.name="Phantom swords";
  const {sin,cos,PI}=Math;
  const ease=T.MathUtils.smoothstep, lerp=T.MathUtils.lerp;
  const clock={value:0}, dissolve={value:0}, light={value:0};
  const blades=new T.InstancedMesh(forge(T),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,forceSinglePass:true,
    uniforms:{clock,dissolve,light},
    vertexShader:`attribute vec3 tone; varying vec3 tint; varying vec3 pos;
      void main() {
        pos=position; tint=tone;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 tint; varying vec3 pos;
      uniform float clock, dissolve, light;
      ${noise}
      void main() {
        float n=noise(pos.xy*19.)+.45*noise(pos.xy*73.);
        float edge=pos.x+.54+.22*n-1.41*dissolve;
        if(edge<0.) discard;
        float sweep=pow(.5+.5*cos(pos.x*6.-clock*5.),8.);
        vec3 c=tint+vec3(.26,.23,.27)*(sweep*.58+light);
        c+=vec3(.6,.82,1.)*(1.-smoothstep(.0,.08,edge));
        gl_FragColor=vec4(c,.93);
      }`
  }),5);
  function add(mesh,order) {
    mesh.renderOrder=order;
    mesh.frustumCulled=false;
    root.add(mesh);
    return mesh;
  }
  add(blades,4);
  const petals=wake(T,root);
  // A lengthwise falloff inside each sword's own transform, including
  // the rotation into attack, keeps its bloom attached to the edges.
  const bloom=add(new T.InstancedMesh(new T.PlaneGeometry(1.38,.54),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,
    uniforms:{dissolve,light},
    vertexShader:`varying vec2 p; void main(){
      p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p; uniform float dissolve,light;
      void main(){
        float x=max(0.,abs(p.x)-.41);
        float glow=exp(-14.*length(vec2(x,p.y)))+.6*exp(-31.*length(p-vec2(-.25,0.)));
        glow*=smoothstep(dissolve-.08,dissolve+.16,p.x+.57)*(1.-dissolve);
        glow*=1.-smoothstep(.16,.265,length(vec2(x,p.y)));
        gl_FragColor=vec4(.35,.29,1.,glow*(.74+light));
      }`
  }),5),5);

  // Contact only blooms from the point of impact. The narrow flare burns
  // away first, followed by the deeper violet pool on each wound.
  const contact={value:0};
  const flashes=add(new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{contact}, transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`varying vec2 p;void main(){
      p=2.*position.xy; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 p;uniform float contact;
      void main(){
        float r=length(p);
        float beam=pow(max(0.,1.-r),3.)*exp(-abs(p.y)*56.);
        float star=beam+.66*pow(max(0.,1.-r),4.)*exp(-abs(p.x)*42.);
        float core=exp(-r*11.);
        float halo=exp(-r*4.)*(1.-smoothstep(.51,1.,r));
        vec3 c=vec3(.3,.23,.94)*halo+vec3(.94,.71,1.)*core+vec3(.91,.84,1.)*star;
        float alpha=clamp(contact*max(halo,star+core),0.,1.);
        gl_FragColor=vec4(c*contact/max(.001,alpha),alpha);
      }`
  }),5),8);
  const count=11, sections=52;
  const index=[],uv=[];
  for(let k=0;k<count;k++) for(let j=0;j<=sections;j++) {
    const a=uv.length/2;
    uv.push(j/sections,-1,j/sections,1);
    if(j) index.push(a-2,a-1,a,a,a-1,a+1);
  }
  const ribbons=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(uv.length*1.5),3).setUsage(T.DynamicDrawUsage);
  ribbons.setIndex(index);
  ribbons.setAttribute("position",pos);
  ribbons.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  const intensity={value:0};
  add(new T.Mesh(ribbons,new T.ShaderMaterial({
    uniforms:{clock,intensity},transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 v; void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v; uniform float clock, intensity;
      ${noise}
      void main() {
        float a=v.x, t=clock*1.8;
        float f=noise(vec2(a*8.-t,v.y*1.6));
        float d=v.y+.65*(f-.5);
        float veil=1.-smoothstep(.05,.92,abs(d));
        float flow=noise(vec2(a*21.-t*2.,d*6.+3.*f));
        float silk=pow(1.-abs(sin(d*6.+f*7.+flow*2.)),3.);
        float line=1.-smoothstep(.0,.057,abs(d-.18));
        vec3 c=mix(vec3(.26,.23,.76),vec3(.67,.79,1.),line);
        float alpha=veil*(.11+.54*silk+.39*line+.36*flow)*sin(a*3.14159);
        gl_FragColor=vec4(c,alpha*intensity);
      }`
  })),6);
  const streaks=add(new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending} ),204),7);
  const matrix=new T.Object3D(), hue=new T.Color();
  const origins=[[-.28,1.62,-.26],[.009,1.51,-.16],[.223,1.35,.04],[.368,1.14,.17],[.496,.902,.305]];
  const aims=[[1.32,1.49,-.075],[1.372,1.269,-.049],[1.404,1.015,-.018],
    [1.35,.802,-.058],[1.319,.56,-.081]];
  const points=origins.map(()=>new T.Vector3());
  for(let i=0;i<streaks.count;i++) {
    hue.setHex([0x8984ff,0xe5b0ff,0xb6cdff,0xffefff][i%4]);
    streaks.setColorAt(i,hue);
  }
  let cursor=0;
  function strip(x,y,z,r,dx,dy,dz) {
    pos.setXYZ(cursor++,x-r*dx,y-r*dy,z-r*dz);
    pos.setXYZ(cursor++,x+r*dx,y+r*dy,z+r*dz);
  }
  function pose({time,summon,flight,hitAge,fade,hand}) {
    root.visible=summon>0 && fade<1;
    if(!root.visible) return;
    clock.value=time;
    dissolve.value=fade;
    const impact=hitAge>=0 ? Math.exp(-hitAge*9.5) : 0;
    const launch=sin(PI*flight);
    const energy=summon*(1-fade);
    petals(time,hand,energy,flight,fade,hitAge);
    light.value=.32*launch+.61*impact;
    flashes.visible=hitAge>=0;
    contact.value=energy*(.33+1.12*impact);
    intensity.value=energy*(.95+.48*launch+.44*impact)*(1-.57*ease(hitAge,0,.55));
    cursor=0;
    for(let i=0;i<5;i++){
      const a=origins[i],b=aims[i];
      const grow=ease(summon,i*.093,.6+i*.093);
      const u=ease(flight,.034*Math.abs(i-2),1);
      const travel=u*u*(1.25-.25*u);
      const startAngle=-1.334-.242*i;
      const destAngle=(i-2)*.123;
      const turn=ease(flight,.02,.48);
      const az=lerp(startAngle,destAngle,turn)+(.19*(2-i))*turn*(1-ease(flight,.45,1));
      const size=(.91+.08*sin(i*1.42))*grow;
      const close=turn*(1-travel);
      const x=lerp(a[0],b[0]-size*.49*cos(destAngle),travel)+(.37-a[0])*close;
      const y=lerp(a[1]+.022*sin(3*time+i)*(1-turn)-(1-grow)*.21,b[1]-size*.49*sin(destAngle),travel)
        +(1.19+.279*(2-i)-a[1])*close;
      const z=lerp(a[2],b[2],travel)+.21*launch;
      const point=points[i].set(x,y,z);
      matrix.position.copy(point);
      // The last part of travel carries the point into the target's depth.
      matrix.rotation.set(.13*sin(3*time+i),.08*launch+.124*travel,az,"ZYX");
      matrix.scale.setScalar(size);
      matrix.updateMatrix();
      blades.setMatrixAt(i,matrix.matrix);
      bloom.setMatrixAt(i,matrix.matrix);
      if(flashes.visible) {
        matrix.position.set(b[0]-.097,b[1],.182);
        matrix.rotation.set(0,0,destAngle);
        matrix.scale.set(.56+.43*impact,.37+.17*impact,1);
        matrix.updateMatrix();
        flashes.setMatrixAt(i,matrix.matrix);
      }

      // Winding around each edge before opening into streaming sword wakes.
      for(let j=0;j<=sections;j++) {
        const v=j/sections, swirl=v*7.3+i*2.16-time*3.1;
        const along=(v-.5)*size-.66*launch*(1-v);
        const r=.1+.047*sin(v*9+i+time*2);
        const bend=r*sin(swirl);
        const w=(.086+.05*cos(v*6+i+time*3)+launch*.058)*grow*sin(PI*v);
        strip(x+cos(az)*along-sin(az)*bend,y+sin(az)*along+cos(az)*bend,z+r*cos(swirl),
          w,-sin(az),cos(az),.47*cos(swirl));
      }
    }
    blades.instanceMatrix.needsUpdate=bloom.instanceMatrix.needsUpdate=true;
    if(flashes.visible) flashes.instanceMatrix.needsUpdate=true;
    // Three coaxial vortices and three broken spirals rising from the palm.
    const center=hand;
    for(let i=0;i<6;i++) for(let j=0;j<=sections;j++) {
      const v=j/sections;
      const a=i*2.13+v*6.42-time*(1.67+.05*i);
      const q=sin(PI*v);
      const w=(.104+.053*sin(v*5+time*3+i))*q*energy;
      if(i<3) {
        const r=.72-.51*v;
        strip(.03+.87*flight+r*sin(a),.158+1.77*v+.093*sin(3*a),-.035+r*cos(a),1.61*w,cos(a),.58,sin(a));
      } else {
        const spiral=q*(.48+.18*sin(i));
        strip(lerp(center.x,points[i-3].x+.24,v),lerp(center.y,points[i-3].y,v)+spiral*cos(a),
          lerp(center.z,-.04,v)+spiral*sin(a),w,.33,sin(a),cos(a));
      }
    }
    pos.needsUpdate=true;
    // Stable seeds keep sparks and chips deterministic when the playhead seeks.
    for(let j=0;j<streaks.count;j++) {
      const i=j%5, a=j*2.39996, point=points[i];
      const b=aims[i], u=(j*.38197+time*.58)%1;
      const flakes=j<121 && fade>0;
      const burst=!flakes && j<121 && hitAge>=0;
      const life=burst ? hitAge/(.36+.59*(j*.103%1)) : u;
      const r=burst ? .49*(1-(1-life)**3) : .12+.18*u+.075*sin(j*8);
      const s=(.0025+.006*(j*.397%1))*energy;
      const scale=life>=1 ? 0 : s*(burst ? (1-life)*1.7 : sin(PI*u));
      const x=burst ? b[0]+r*cos(a) : point.x+r*cos(a)-.42*launch*u;
      const y=burst ? b[1]+r*sin(a)-.44*life*life : point.y+.75*(u-.5)+r*sin(a);
      const z=burst ? .176+r*sin(j*7) : point.z+r*sin(a);
      if (flakes) {
        const seed=(j*.129469)%1;
        const age=fade-.7*seed;
        const w=age<0 ? 0 : .011*sin(PI*age)*sin(PI*fade);
        matrix.position.set(point.x+(seed-.5)*.88+age*.12*sin(a),
          point.y+.08*cos(a)+.48*age,.03+age*.36*sin(a));
        matrix.rotation.set(time,a,time*2+j,"ZXY");
        matrix.scale.set(w*1.45,w*.69,w*.86);
      } else {
        matrix.position.set(x,y,z);
        matrix.rotation.set(a,time+j,burst ? a : .96+sin(2*time+j),"ZXY");
        matrix.scale.set(scale*(burst ? 1.8+8*impact : 2.4),scale*.64,scale*.56);
      }
      matrix.updateMatrix();
      streaks.setMatrixAt(j,matrix.matrix);
    }
    streaks.instanceMatrix.needsUpdate=true;
  }
  root.visible=false;
  return {root,pose};
}
