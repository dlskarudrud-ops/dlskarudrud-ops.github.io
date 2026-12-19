// A hand-painted ramp over Three's skinned normal. Keep the terminator soft on skin
// and the thin secondary highlight sharp on silk and polished trim.
function lacquer(T,color,map=null,sheen=.14,skin=false) {
  const mat=new T.MeshPhongMaterial({color,map,side:T.DoubleSide});
  mat.customProgramCacheKey=()=>"brocade-v2";
  mat.onBeforeCompile=s=>{
    s.uniforms.lustre={value:sheen};
    s.uniforms.complexion={value:skin?1:0};
    s.fragmentShader="uniform float lustre, complexion;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 N=normalize(normal),V=normalize(vViewPosition);
      vec3 L=normalize(mat3(viewMatrix)*vec3(-.53,.86,.65));
      float key=dot(N,L);
      float facing=clamp(dot(N,V),0.,1.);
      float pearl=smoothstep(.09,.18,key);
      float rim=smoothstep(.64,.99,1.-facing)*(.32+.68*max(0.,N.y));
      vec3 cool=mix(vec3(.44,.416,.62),vec3(.87,.633,.68),complexion);
      vec3 albedo=mix(cool, vec3(1.0,.957,.996),.52*pearl+.48*smoothstep(-.52,.73,key));
      float halfLight=max(0.,dot(N,normalize(L+V)));
      float line=smoothstep(.958,.976,halfLight);
      float gloss=.22*pow(halfLight,9.)+.5*line+.4*pow(halfLight,108.);
      vec3 diffusePaint=diffuseColor.rgb*(albedo+.11*max(key,0.));
      vec3 gleam=mix(vec3(.49,.56,1.),vec3(1.,.81,.57),step(.5,lustre));
      vec3 lit=diffusePaint+lustre*gleam*gloss;
      lit+=vec3(.69,.66,1.)*rim*(.17+.27*lustre);
      lit*=mix(.68,1.,smoothstep(.0,.15,facing));
      outgoingLight=lit+min(reflectedLight.directDiffuse,vec3(1.35))*.096;
      #include <opaque_fragment>
    `);
  };
  return mat;
}

// Motifs are drawn once in the cloth's own UV space. The scrolls, inlaid silk
// panels and cord shadows then deform with the same bone weights as the fabric.
export function weave(T,type) {
  const c=document.createElement("canvas");
  const w=c.width=1024,h=c.height=1024;
  const g=c.getContext("2d");
  const gold="#e9be84",pale="#fff0c8",bronze="#a27464",ink="#121128";
  function line(path,col=gold,width=4,fill=false){
    const shape=new Path2D(path);
    g.lineJoin="round";g.lineCap="round";
    g.strokeStyle=g.fillStyle=col;g.lineWidth=width;
    if(fill)g.fill(shape);else g.stroke(shape);
  }
  function mirror(fn){
    for(const s of [1,-1]){
      g.save();g.scale(s,1);fn();g.restore();
    }
  }
  function sprig(x,y,scale,angle){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(scale,scale);
    line("M0 120 C-15 48 -47 20 -15 -45 Q-7 -67 -4 -94",gold,4);
    line("M-10 68 Q18 35 2 -14 Q-10 -60 19 -94 C32 -118 65 -106 51 -78 Q44 -65 31 -77",gold,3);
    line("M-24 33 Q-23 -2 -57 -40 Q-41 -14 -69 -20 Q-51 -55 -90 -75 Q-80 10 -24 33",bronze,2,true);
    line("M-24 33 Q-23 -2 -57 -40 Q-41 -14 -69 -20 Q-51 -55 -90 -75 Q-80 10 -24 33",gold,3);
    line("M-8 55 Q22 -66 78 -45 C118 -22 77 3 64 -18 Q70 -10 75 -22",gold,4);
    line("M-2 96 Q16 52 47 41 Q84 31 86 10 Q31 3 6 52",gold,1,true);
    line("M-4 -69 L-16 -108 L-2 -162 L7 -115 Z",pale,1,true);
    g.restore();
  }
  const colors={
    satin:["#c0a8c4","#fef5ff","#f8f3ff","#b9b5dd","#8885b4"],
    collar:["#10102b","#27234d","#323567","#211e40","#181729"],
    waist:["#181228","#2d2440","#16152c","#2b2244","#120f20"],
    sleeve:["#161633","#292647","#494374","#352d57","#231f45"],
    bracer:["#232243","#15112d","#363058","#17172e","#2d2548"]
  }[type];
  const grad=g.createLinearGradient(0,0,0,h);
  colors.forEach((col,i)=>grad.addColorStop(i/(colors.length-1),col));
  g.fillStyle=grad;g.fillRect(0,0,w,h);
  g.translate(512,0);
  g.save();g.globalAlpha=type==="satin"?.1:.18;
  for(let i=0;i<6;i++) for(let j=-3;j<4;j++)sprig(j*180+(i%2)*90,i*214,.86,.33);
  g.restore();
  if(type==="waist"){
    mirror(()=>{
      line("M0 708 C90 273 214 354 512 221 V0 H0Z",ink,0,true);
      line("M0 708 C90 273 214 354 512 221",gold,12);
      line("M0 652 C90 240 214 326 512 197",bronze,6);
      line("M0 601 C153 321 162 583 512 406",bronze,6);
      line("M0 380 C100 713 344 691 512 606",gold,7);
      line("M0 976 C95 618 238 994 512 735",gold,9);
      line("M0 922 C95 568 238 940 512 681",bronze,5);
      sprig(92,493,.92,.76);
      sprig(204,704,.79,1.34);
      sprig(413,574,1,1.38);
    });
  }else if(type==="collar"){
    mirror(()=>{
      line("M0 720 C28 540 72 567 129 344 Q174 227 512 236",gold,9);
      line("M0 752 C42 537 85 605 143 362 Q181 267 512 264",bronze,3);
      line("M0 454 Q32 296 77 256 Q62 465 0 454",gold,4);
      sprig(54,542,.82,.54);
      sprig(361,445,.75,-.32);
    });
    for(const y of [31,74,201])line("M-512 "+y+" H512",gold,y===31?19:6);
  }else if(type==="satin"){
    mirror(()=>{
      for(let i=0;i<4;i++){
        const off=i*122;
        line("M-30 "+(230+off)+" Q35 "+(350+off)+" 223 "+(157+off)+" Q34 "+(375+off)+" -30 "+(230+off),"#a39dc5",0,true);
      }
      line("M0 651 C105 518 116 350 199 0 H512 V1024 H66Z","#27284c",0,true);
      line("M60 725 C100 516 128 329 199 0",gold,13);
      sprig(158,510,1.17,.29);
    });
  }else{
    const tall=type==="sleeve";
    for(let j=-2;j<=2;j++){
      g.save();g.translate(j*256,0);
      mirror(()=>{
        line("M0 930 Q79 780 114 487 Q52 596 32 721 Q122 751 128 936",gold,4);
        line("M0 852 Q67 782 67 668 Q97 789 19 889Z",bronze,3,true);
        line("M0 48 L100 80 Q25 155 0 401",gold,6);
      });
      sprig(0,767,tall?.88:1.07,0);
      sprig(0,201,.65,Math.PI);
      line("M0 359 L14 451 L0 580 L-14 451Z",pale,4);
      g.restore();
    }
    for(const y of [16,42,932,973,998])line("M-512 "+y+" H512",y===932?bronze:gold,y===973?25:7);
  }
  const tex=new T.CanvasTexture(c);
  tex.colorSpace=T.SRGBColorSpace;
  tex.anisotropy=4;
  const m=lacquer(T,0xffffff,tex,type==="satin"?.053:.092);
  if(type==="sleeve"){
    m.transparent=true;m.opacity=.81;m.depthWrite=false;m.forceSinglePass=true;
  }
  return m;
}

// All bones have identity rest rotations. Bake trims and inlays into the
// same bind-space batches as the dress to limit WebGL draw calls.
export function makeTailor(T,root) {
  const {sin,cos,PI}=Math, tau=2*PI;
  const V=(...xyz)=>new T.Vector3(...xyz);
  const gold=lacquer(T,0xf4c586,null,.78), ink=lacquer(T,0x14122a,null,.047);
  const skin=lacquer(T,0xffddce,null,.03,true),gem=lacquer(T,0x7145c1,null,.46);
  const pearl=lacquer(T,0xffebbd,null,.32), blue=lacquer(T,0x252452,null,.12);
  const cloth={};
  for(const name of ["waist","satin","collar","sleeve","bracer"])cloth[name]=weave(T,name);
  const bones=[],batches=new Map();
  function bone(name,parent,x=0,y=0,z=0){
    const o=new T.Bone();
    o.position.set(x,y,z);
    o.name=name;
    o.slot=bones.length;
    o.origin=(parent.origin||V()).clone().add(o.position);
    bones.push(o);
    parent.add(o);
    return o;
  }
  function batch(m) {
    if(!batches.has(m))batches.set(m,{p:[],uv:[],idx:[],joints:[],weights:[],seams:[]});
    return batches.get(m);
  }
  // The splines describe stacked horizontal profiles from top to bottom.
  // The UV seam shares a normal, so there is no stripe along the back.
  function loft(anchor,mat,keys,n,rows,blend,adjust){
    const b=batch(mat),start=b.p.length/3;
    const profile=new T.CatmullRomCurve3(keys.map(([y,w,d])=>V(y,w,d)),false,"catmullrom",.43);
    const offset=new T.CatmullRomCurve3(keys.map(k=>V(k[4]||0,0,k[3]||0)),false,"catmullrom",.43);
    const point=V(),r=V(),shift=V();
    for(let j=0;j<=rows;j++){
      const v=j/rows;
      profile.getPoint(v,r);offset.getPoint(v,shift);
      for(let i=0;i<=n;i++){
        const u=i/n,a=(u-.5)*tau;
        point.set(sin(a)*r.y+shift.x,r.x,cos(a)*r.z+shift.z);
        if(adjust)adjust(point,a,v);
        const [one,two=one,q=0]=blend?blend(point,v,a):[anchor];
        point.add(anchor.origin);
        b.p.push(point.x,point.y,point.z);
        b.uv.push(u,1-v);
        b.joints.push(one.slot,two.slot,0,0);
        b.weights.push(1-q,q,0,0);
        const k=start+j*(n+1)+i;
        if(j*i)b.idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
        if(!i)b.seams.push(k,k+n);
      }
    }
  }
  function rigid(anchor,m,g,x=0,y=0,z=0,sx=1,sy=1,sz=1,rz=0){
    const b=batch(m),start=b.p.length/3,ctr=anchor.origin;
    const pt=g.attributes.position,uv=g.attributes.uv;
    for(let i=0;i<pt.count;i++){
      const a=pt.getX(i)*sx,h=pt.getY(i)*sy;
      b.p.push(ctr.x+x+a*cos(rz)-h*sin(rz),ctr.y+y+h*cos(rz)+a*sin(rz),ctr.z+z+pt.getZ(i)*sz);
      b.uv.push(uv.getX(i),uv.getY(i));
      b.joints.push(anchor.slot,0,0,0);
      b.weights.push(1,0,0,0);
    }
    if(g.index)for(const i of g.index.array)b.idx.push(start+i);
    else for(let k=0;k<pt.count;k++)b.idx.push(start+k);
  }
  const stone=new T.OctahedronGeometry(1), bead=new T.SphereGeometry(1,14,10);
  function jewel(node,x,y,z,d,tilt=0) {
    rigid(node,gold,stone,x,y,z,d*.59,d,d*.28,tilt);
    rigid(node,gem,stone,x,y,z+d*.077,d*.446,d*.81,d*.34,tilt);
    rigid(node,pearl,bead,x-d*.113,y+.266*d,z+d*.243,d*.095,d*.143,d*.065,tilt);
  }
  function cord(node,mat,r,pts){
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),pts.length*4,r,7,false);
    rigid(node,mat,g);
  }
  function stitch(){
    root.updateMatrixWorld(true);
    const rig=new T.Skeleton(bones);
    for(const [mat,b] of batches){
      const g=new T.BufferGeometry();
      g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));
      g.setAttribute("uv",new T.Float32BufferAttribute(b.uv,2));
      g.setAttribute("skinIndex",new T.Uint16BufferAttribute(b.joints,4));
      g.setAttribute("skinWeight",new T.Float32BufferAttribute(b.weights,4));
      g.setIndex(b.idx);
      g.computeVertexNormals();
      const N=g.attributes.normal,tmp=V(),prev=V();
      for(let i=0;i<b.seams.length;i+=2){
        const a=b.seams[i],c=b.seams[i+1];
        tmp.fromBufferAttribute(N,a).add(prev.fromBufferAttribute(N,c)).normalize();
        N.setXYZ(a,tmp.x,tmp.y,tmp.z);
        N.setXYZ(c,tmp.x,tmp.y,tmp.z);
      }
      const obj=new T.SkinnedMesh(g,mat);
      obj.bind(rig,new T.Matrix4());
      obj.frustumCulled=false;
      root.add(obj);
    }
    batches.clear();
  }
  return {bone,cloth,skin,ink,gold,gem,pearl,blue,loft,rigid,jewel,cord,stitch,bead};
}
