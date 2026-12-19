// The hem, lining and sash use the same waist line but have independent
// fold profiles. All positions are relative to the planted feet.
export function createRobe(T) {
  const root=new T.Group();
  const {sin,cos,PI}=Math, tau=PI*2;
  const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
  const V=(...args)=>new T.Vector3(...args);
  const ribbonLight=new T.DataTexture(new Uint8Array([42,67,119,188,206,242]),6,1,T.RedFormat);
  ribbonLight.needsUpdate=true;
  function color(color,map=null) {
    return new T.MeshToonMaterial({color,map,gradientMap:ribbonLight,side:T.DoubleSide});
  }
  const satin=color(0x181637), brocade=color(0x373466);
  const gold=new T.MeshStandardMaterial({color:0xefbc78,roughness:.29,metalness:.46,side:T.DoubleSide});
  const edge=new T.MeshStandardMaterial({color:0xffecb5,roughness:.36,metalness:.27,side:T.DoubleSide});
  const opal=new T.MeshStandardMaterial({color:0x7953ed,emissive:0x271058,roughness:.21,side:T.DoubleSide});
  const skin=color(0xffdbcb);
  const bones=[];
  function bone(parent,name,x=0,y=0,z=0){
    const b=new T.Bone();
    b.name=name;
    b.position.set(x,y,z);
    bones.push(b);
    parent.add(b);
    return b;
  }
  const waist=bone(root,'Pelvis',0,1.115);
  const legs=[], pendants=[];

  // Goldwork is woven into the UVs, so the filigree follows every fold.
  function braid(pale,boot=false) {
    const canvas=document.createElement("canvas");
    canvas.width=384;
    canvas.height=1024;
    const c=canvas.getContext("2d");
    const shade=c.createLinearGradient(0,0,0,1024);
    const tones=boot?["#141027","#303059","#161531","#252341"]:
      pale?["#8b80ac","#b8afda","#ebe9ff","#e7e3f4"]:
      ["#18152e","#242143","#3d3b68","#151431"];
    tones.forEach((color,i)=>shade.addColorStop(i/3,color));
    c.fillStyle=shade;
    c.fillRect(0,0,384,1024);
    const thread=pale?"#aa9cb8":"#f0c191";
    c.strokeStyle=c.fillStyle=thread;
    function line(path,width=3) {
      c.lineWidth=width;
      c.stroke(new Path2D(path));
    }
    function bud(x,y,k){
      c.save(); c.translate(x,y); c.scale(k,k);
      for(const s of [-1,1]){
        c.save(); c.scale(s,1);
        line("M0 120 C-8 52 98 36 66 -26 C44 -62 12 -43 20 -17 Q35 4 42 -18");
        line("M4 59 Q73 18 56 -19 Q49 9 4 16 Q53 -3 51 -22",2);
        line("M0 100 Q27 62 72 49 L99 8 Q120 49 80 91 Q56 114 37 94 Q28 78 50 75");
        line("M0 -22 Q41 -60 27 -105 Q22 -73 0 -65 L0 -137",2);
        c.fill(new Path2D("M8 -52 Q43 -112 85 -78 Q38 -82 8 -52 M0 58 Q-8 20 0 -12 Q16 12 0 58"));
        c.restore();
      }
      c.fill(new Path2D("M0 -127 L9 -91 L0 -66 L-9 -91Z M0 154 L8 134 L0 112 L-8 134Z"));
      c.restore();
    }
    c.globalAlpha=.13;
    for(let j=0;j<7;j++) for(let k=0;k<4;k++)bud(96*k+48,j*154+67,.43);
    c.globalAlpha=1;
    if(boot){
      const sheen=c.createLinearGradient(0,0,384,0);
      for (const [u,h] of [[0,'#101122aa'],[.22,'#10102233'],[.34,'#928ac64f'],[.385,'#bac4ff96'],
        [.39,'#554fd24f'],[.51,'#20123a1b'],[.64,'#8978db49'],[.78,'#7f629932'],[1,'#09051988']]) sheen.addColorStop(u,h);
      c.fillStyle=sheen;c.fillRect(0,0,384,1024);c.fillStyle=thread;
      line("M0 25 Q120 32 192 169 Q276 20 384 25 M0 956 Q192 830 384 956",9);
      line("M117 8 Q192 153 267 8 M0 815 Q110 738 192 746 Q253 746 384 815",4);
      line("M148 124 Q180 430 147 823 L192 910 L237 823 Q204 430 236 124",3);
      bud(192,175,.8);
      bud(192,798,.49);
    }else{
      c.globalAlpha=.90;
      line("M6 0 V1020 H378 V0",6);
      line("M19 0 V990 L192 1008 L365 990 V0",2);
      line("M20 946 Q68 911 69 764 Q142 844 192 970 Q248 830 315 764 Q319 908 364 946",4);
      for(const x of [56,328]){
        for(let i=0;i<4;i++)bud(x,136+i*218,.32);
      }
      bud(192,794,1.06);
      c.globalAlpha=.44;
      bud(192,183,.74);
      line("M192 330 Q152 485 192 602 Q232 485 192 330",2);
      c.fill(new Path2D("M192 403 L204 494 L192 552 L180 494Z"));
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return color(0xffffff,map);
  }
  const silk=braid(false), pearl=braid(true), enamel=braid(false,true);

  function surface(parent,mat,n,m) {
    const geo=new T.BufferGeometry(),uv=[],indices=[];
    const p=new T.BufferAttribute(new Float32Array((n+1)*(m+1)*3),3);
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      uv.push(i/n,1-j/m);
      const b=j*(n+1)+i;
      if(i*j) indices.push(b-n-2,b-1,b,b-n-2,b,b-n-1);
    }
    geo.setIndex(indices);
    geo.setAttribute("position",p);
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(geo,mat);
    parent.add(mesh);
    return (fn,weight)=>{
      let k=0;
      for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
        const v=fn(i/n,j/m);
        p.setXYZ(k++,v[0],v[1],v[2]);
      }
      p.needsUpdate=true;
      geo.computeVertexNormals();
      if(weight)mesh.userData.weight=weight;
    };
  }

  // Rounded horizontal cross sections along a Catmull-Rom boot profile.
  function loft(parent,mat,rows,peak=0,weight) {
    const path=new T.CatmullRomCurve3(rows.map(([y,x,z])=>new T.Vector3(y,x,z)),false,'catmullrom',.32);
    const offset=new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(r[3]||0,0,0)),false,'catmullrom',.32);
    const detail=rows.length>4;
    surface(parent,mat,detail?48:28,(rows.length-1)*(detail?5:3))((u,t)=>{
      const a=(u-.5)*tau, p=path.getPoint(t),z=offset.getPoint(t).x;
      const crown=Math.pow(Math.abs(cos(a)),6);
      return [sin(a)*p.y,p.x+peak*crown*(1-t)**4,p.z*cos(a)+z];
    },weight);
  }
  function cord(parent,mat,radius,points,steps=22) {
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    parent.add(new T.Mesh(new T.TubeGeometry(curve,steps,radius,7),mat));
  }
  // A bright bevel and inset stone, tapered in both planes.
  function marquise(parent,x,y,z,w,h,d) {
    const setting=new T.Group();
    parent.add(setting);setting.position.set(x,y,z);
    function jewel(mat,r,depth){
      const shape=new T.OctahedronGeometry(1,0);
      const m=new T.Mesh(shape,mat);
      m.position.z=depth; m.scale.set(w*r,h*r,d);
      setting.add(m);
    }
    jewel(gold,1,0);
    jewel(opal,.75,.005);
    jewel(edge,.18,.010);
    return setting;
  }
  for(const side of [-1,1]){
    const tag=side<0?'R':'L';
    const hip=bone(waist,tag+'_Thigh',side*.101,-.174);
    const knee=bone(hip,tag+'_Shin',0,-.400);
    const ankle=bone(knee,tag+'_Foot',0,-.404);
    const toe=bone(ankle,tag+'_Ball',0,-.113,.091);
    legs.push({side,hip,knee,ankle,toe});

    // A continuous thigh-to-knee surface spans the two joint centres.
    // The rear crease gets a narrower blend than the front of the patella.
    loft(hip,skin,[[.04,.072,.075],[.005,.092,.105],[-.062,.094,.106],[-.133,.087,.093],
      [-.227,.077,.082],[-.296,.068,.074],[-.338,.056,.065],[-.368,.055,.061,.003],
      [-.39,.056,.060,.006],[-.408,.055,.057,.007],[-.431,.051,.053,.002],[-.46,.047,.049]],
      0,(y,z)=>[knee,smooth(-y,.366-.14*z,.448+.06*z)]);
    loft(hip,satin,[[.033,.08,.082],[0,.096,.108],[-.059,.098,.109],[-.113,.094,.104],[-.166,.088,.098]]);
    loft(hip,gold,[[-.16,.09,.10],[-.165,.089,.099],[-.17,.088,.098]]);
    // The greave follows the shin down into a flexible ankle wrap.
    loft(knee,enamel,[[-.042,.061,.064,.002],[-.098,.062,.071,-.002],[-.163,.064,.068,-.01],
      [-.226,.056,.065,-.009],[-.288,.046,.055,-.002],[-.34,.038,.047],[-.38,.035,.044],
      [-.412,.039,.047],[-.432,.041,.048]],.028,
      y=>[ankle,smooth(-y,.319,.432)*.78]);
    // Gilt-edged overlapping crown plates use a V-shaped dip in front.
    function fluted(mat,start,end,lift){
      surface(knee,mat,64,5)((u,v)=>{
        const a=(u-.5)*tau, f=cos(a);
        const horn=Math.exp(-((Math.abs(a)-.94)**2)*6.4);
        const crest=.029*horn-.045*Math.max(0,f)**6-.015*(1-f);
        const y=mix(start,end,v)+crest;
      return [(lift+.065)*sin(a),y,(.076+lift)*f-.001];
      });
    }
    fluted(gold,.012,-.055,0);
    fluted(satin,.001,-.05,.0015);
    fluted(edge,.007,.004,.002);
    marquise(knee,0,-.073,.078,.022,.049,.012);
    for(const s of [-1,1]){
      cord(knee,gold,.003,[[s*.064,-.018,.021],[s*.05,-.061,.051],[s*.026,-.077,.071],
        [s*.009,-.102,.073],[0,-.19,.06]]);
      cord(knee,edge,.0018,[[s*.055,-.008,.045],[s*.045,-.042,.056],[s*.017,-.051,.073],[0,-.033,.077]]);
      cord(knee,gold,.0024,[[s*.052,-.098,.043],[s*.035,-.115,.058],
        [s*.026,-.147,.052],[s*.021,-.25,.051],[s*.013,-.343,.046]]);
    }

    // The shaft and vamp overlap at the ankle so pointing the foot never
    // exposes an unskinned gap.
    loft(ankle,satin,[[.047,.031,.039],[.021,.036,.046],[-.013,.039,.05],
      [-.041,.041,.056,.004],[-.062,.04,.061,.024],[-.08,.043,.07,.048],[-.103,.046,.078,.076],
      [-.122,.049,.081,.095],[-.141,.044,.078,.102]],0,(y,z)=>{
        if(y>0)return [knee,.61*smooth(y,0,.052)];
        return [toe,smooth(z,.059,.126)];
      });
    loft(ankle,gold,[[.031,.038,.048],[.024,.039,.049],[.021,.038,.048]]);
    loft(ankle,edge,[[.017,.038,.049],[.014,.039,.05],[.013,.038,.049]]);
    loft(ankle,gold,[[-.043,.03,.031,-.017],[-.068,.018,.023,-.023],[-.103,.01,.012,-.025],[-.144,.009,.012,-.024]]);
    loft(ankle,satin,[[-.138,.01,.013,-.024],[-.145,.01,.012,-.024],[-.145,.003,.004,-.024]]);
    loft(toe,gold,[[-.022,.048,.081,.006],[-.028,.047,.081,.007],[-.032,.045,.08,.008]]);
    loft(toe,satin,[[-.03,.045,.079,.008],[-.032,.044,.079,.008],[-.032,.001,.001,.008]]);
    // Folded toe cap and thin straps across the instep.
    for(const s of [-1,1]){
      cord(ankle,gold,.0034,[[s*.036,-.003,.027],[s*.028,-.019,.041],[0,-.04,.064],
        [-s*.031,-.061,.061],[-s*.042,-.077,.046]]);
      cord(toe,edge,.003,[[s*.045,-.02,.021],[s*.028,.003,.051],[s*.013,.002,.077],[0,-.015,.088]]);
      cord(ankle,gold,.0029,[[s*.022,.026,.041],[s*.036,.052,.023],[s*.043,.076,.002],
        [s*.043,.019,.011],[s*.022,-.017,.04]]);
    }
    marquise(ankle,0,-.038,.063,.014,.025,.007).rotation.x=-.63;
    marquise(toe,0,.006,.06,.02,.026,.008).rotation.x=-1.06;
  }
  for(const side of [-1,1]){
    const tag=side<0?'R':'L';
    for (const row of [0,1]) {
      const path=[];
      for(let i=0;i<=14;i++) {
        const v=i/14,a=(.03+v*1.59)*side;
        path.push([.218*sin(a),-.077-(.057+.041*row)*sin(v*PI),.177*cos(a)]);
      }
      cord(waist,row?gold:edge,row?.0032:.0022,path,38);
    }
    const brooch=marquise(waist,.161*side,-.118,.139,.029,.052,.013);
    brooch.rotation.y=.48*side;
    for(const s of [-1,1]){
      cord(brooch,gold,.0028,[[0,.051,.002],[s*.026,.026,0],[s*.035,0,0],
        [s*.014,-.031,.006],[0,-.05,.003]]);
      cord(brooch,edge,.002,[[s*.005,.038,.004],[s*.04,.044,0],[s*.051,.055,-.004],[s*.022,.006,0]]);
    }
    // Draped pendant chains have pear-shaped settings between strands.
    for (const [x,y,z] of [[.057,-.102,.171],[.122,-.144,.148]]) {
      const charm=marquise(waist,side*x,y,z,.009,.016,.004);
      charm.rotation.y=x*side*3;
      charm.rotation.z=.24*side;
    }
    const pendant=bone(waist,tag+'_Braid',.161*side,-.155,.154);
    const fringe=bone(pendant,tag+'_Fringe',0,-.093,0);
    pendants.push({side,pendant,fringe});
    loft(pendant,gold,[[.014,.004,.004],[-.085,.004,.004],[-.105,.013,.013]]);
    loft(fringe,side===1?brocade:silk,[[0,.012,.013],[-.034,.014,.015],[-.114,.023,.024]]);
    loft(fringe,gold,[[-.001,.016,.017],[-.015,.015,.017],[-.023,.015,.016]]);
    for(const j of [-1,0,1]) {
      cord(fringe,j?gold:edge,.0017,[[j*.007,-.017,.014],[j*.011,-.063,.016],[j*.014,-.112,.021]]);
    }
  }

  // Merge rigid greave trim and the weighted soft tissue by material,
  // preserving smooth normals, while sharing a single bone palette.
  root.updateMatrixWorld(true);
  const skeleton=new T.Skeleton(bones);
  const batches=new Map(),sources=[];
  const point3=V(),normal=V(),normalMatrix=new T.Matrix3();
  function batch(mesh){
    const {geometry,material}=mesh;
    const {position,normal:ns,uv}=geometry.attributes;
    if(!batches.has(material))batches.set(material,{p:[],n:[],uv:[],index:[],ids:[],weights:[]});
    const dst=batches.get(material),start=dst.p.length/3;
    normalMatrix.getNormalMatrix(mesh.matrixWorld);
    let parent=mesh.parent;
    while(!parent.isBone)parent=parent.parent;
    const own=bones.indexOf(parent);
    for(let i=0;i<position.count;i++){
      point3.fromBufferAttribute(position,i);
      const [other,w]=mesh.userData.weight?.(point3.y,point3.z)??[null,0];
      point3.applyMatrix4(mesh.matrixWorld);
      normal.fromBufferAttribute(ns,i).applyNormalMatrix(normalMatrix);
      dst.p.push(point3.x,point3.y,point3.z);
      dst.n.push(normal.x,normal.y,normal.z);
      dst.uv.push(uv?.getX(i)??0,uv?.getY(i)??0);
      dst.ids.push(own,other?bones.indexOf(other):0,0,0);
      dst.weights.push(1-w,w,0,0);
    }
    const ix=geometry.index;
    for(let i=0;i<(ix?ix.count:position.count);i++) dst.index.push(start+(ix?ix.getX(i):i));
  }
  waist.traverse(o=>{if(o.isMesh)sources.push(o)});
  for (const mesh of sources){
    batch(mesh);
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  for (const [mat,d] of batches){
    const geo=new T.BufferGeometry();
    for(const [name,data,count] of [['position',d.p,3],['normal',d.n,3],['uv',d.uv,2],['skinWeight',d.weights,4]]) {
      geo.setAttribute(name,new T.Float32BufferAttribute(data,count));
    }
    geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(d.ids,4));
    geo.setIndex(d.index);
    const mesh=new T.SkinnedMesh(geo,mat);
    mesh.frustumCulled=false;
    mesh.bind(skeleton,new T.Matrix4());
    root.add(mesh);
  }
  batches.clear();
  sources.length=0;

  // Sample the cloth dynamics on a control lattice and blend four bones
  // per vertex in the GPU. The embroidery and folds share the same weights.
  const panels=[],clothBones=[waist],clothMeshes=[];
  function cloth(material,n,m,shape,cols,rows=7){
    const geo=new T.BufferGeometry();
    const p=[],uv=[],index=[],skinIds=[],weights=[],controllers=[];
    const first=clothBones.length;
    for(let j=1;j<=rows;j++) for(let i=0;i<=cols;i++){
      const u=i/cols,v=j/rows;
      const b=new T.Bone();
      b.name='Silk_'+panels.length+'_'+i+'_'+j;
      const rest=V(...shape(u,v));
      b.position.copy(rest);
      const parent=j===1?waist:controllers[(j-2)*(cols+1)+i].b;
      b.position.sub(j===1?waist.position:controllers[(j-2)*(cols+1)+i].rest);
      parent.add(b);
      controllers.push({u,v,b,rest,current:rest.clone()});
      clothBones.push(b);
    }
    const id=(i,j)=>j===0?0:first+(j-1)*(cols+1)+i;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m;
      p.push(...shape(u,v));
      uv.push(u,1-v);
      const k=j*(n+1)+i;
      if(i*j)index.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
      const x=Math.min(cols-1,Math.floor(u*cols)),y=Math.min(rows-1,Math.floor(v*rows));
      const fx=u*cols-x,fy=v*rows-y;
      skinIds.push(id(x,y),id(x+1,y),id(x,y+1),id(x+1,y+1));
      weights.push((1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy);
    }
    geo.setAttribute("position",new T.Float32BufferAttribute(p,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.setAttribute("skinIndex",new T.Uint16BufferAttribute(skinIds,4));
    geo.setAttribute("skinWeight",new T.Float32BufferAttribute(weights,4));
    geo.setIndex(index);
    geo.computeVertexNormals();
    const mesh=new T.SkinnedMesh(geo,material);
    mesh.frustumCulled=false;
    root.add(mesh);
    clothMeshes.push(mesh);
    panels.push(()=>{
      for(let i=0;i<controllers.length;i++){
        const {u,v,b,current}=controllers[i];
        current.fromArray(shape(u,v));
        b.position.copy(current).sub(i<=cols?waist.position:controllers[i-cols-1].current);
      }
    });
  }
  // The upper edge stays fixed to the waist. The lower edges pool around
  // the shins as the knees land, instead of sinking below the ground.
  let clock=0,air=0,fall=0,swing=0;
  const point=[0,0,0];
  function drape(a,t,length,layer,wave=0) {
    const front=Math.max(0,cos(a)),back=Math.max(0,-cos(a)),side=sin(a);
    const r=t*length;
    const f=r*r;
    const b=smooth(r,0,.185);
    const folds=.035*sin(10*a+wave-r*2)+.013*cos(18*a+wave+r)+.005*sin(29*a-r);
    const phase=clock*2.15+wave-r*4+a*2;
    const float=sin(phase)+.24*sin(phase*2.7+wave);
    const flare=folds*r+layer*smooth(r,.021,.24)+.03*f*float;
    const x=side*(.144+.069*b+.211*f+flare)-f*(.095+air*.164+.068*float+.08*swing);
    const z=cos(a)*(.103+.062*b+.23*f+flare)-.24*f*(1-front)+.038*air*sin(phase*.85)*f;
    const y=1.115-r+f*(.051*float+.15*air);
    const dx=side*(.144+.077*b+.47*f+flare)-.114*f;
    // Extra room for the heels folded under the body. Keep the front
    // panel over the knees and only let it fan out close to the ground.
    const dz=cos(a)*(.105+.075*b+.41*f+flare)
      -.28*back*smooth(r,.168,.447)-front*.1*smooth(r,.25,.5);
    const dy=.625-.91*r-.12*f+.025*float*f+.112*front*r;
    point[0]=mix(x,dx,fall);
    point[1]=mix(y,Math.max(.028+.012*cos(9*a+r*4)+layer*.19,dy),fall);
    point[2]=mix(z,dz,fall);
    return point;
  }
  // Dark underdress and white lining, with elongated split tails.
  cloth(silk,80,20,(u,t)=>drape((u-.5)*tau,t,.33+.013*cos(10*PI*u),0),6,3);
  cloth(pearl,108,44,(u,t)=>{
    const slit=.5+.78*t;
    return drape(slit+u*(tau-2*slit),t,.852+.119*sin(u*PI*7)**2,.01);
  },14);
  for (const s of [-1,1]) {
    cloth(silk,64,52,(u,t)=>{
      const start=.41+.75*t+.1*sin(5*t), end=PI+.06;
      return drape(s*mix(start,end,u),t,.747+.139*sin(3*PI*u)**2+.115*u,.046,s*.27);
    },6);
    cloth(silk,22,48,(u,t)=>{
      const a=s*(1.07+.58*t+.32*u+.25*sin(t*5));
      drape(a,t,.965-.17*u,.074,s*.54);
      point[0]+=s*t*t*.129*(1-fall);
      point[2]+=.081*t*sin(6*t+clock*2)*(1-fall);
      return point;
    },2);
    cloth(pearl,14,48,(u,t)=>{
      const a=s*(1.26+.09*t+.15*u+.38*sin(t*5));
      drape(a,t,.80-.087*u,.05,s*.25);
      point[0]+=s*t*t*(.147+.051*sin(6*t-clock*2))*(1-fall);
      point[2]+=.11*t*sin(6*t+clock*2+1)*(1-fall);
      return point;
    },1);
  }
  for (const lining of [true,false]) {
    cloth(lining?pearl:silk,32,56,(u,t)=>{
      const a=(u-.5)*(1.12-.62*t)-(.47-.42*fall)*t+(lining ? .17 : 0)*t*(1-fall);
      const length=lining ? .79-.035*u : .87-.23*u;
      drape(a,t,length,lining?.035:.052,.18);
      point[2]+=(.045*t+.032*sin(u*PI)*t)*(1-.76*fall);
      if(!lining)point[2]+=.046*t;
      return point;
    },3);
  }
  root.updateMatrixWorld(true);
  const clothRig=new T.Skeleton(clothBones);
  for(const mesh of clothMeshes)mesh.bind(clothRig,new T.Matrix4());
  const inverse=new T.Quaternion(),globalKnee=new T.Quaternion(),aim=new T.Euler();
  function pose({time=0,wind=0,death=0,cast=0,sway=0,stun=0,sleep=0}={}) {
    clock=time;
    air=wind+.25*cast;
    swing=sway+.23*stun*sin(time*8);
    fall=death;
    waist.position.y=1.115-.49*fall;
    for (const {side,pendant,fringe} of pendants) {
      const swing=.08*sin(time*3+side)*(1-.5*sleep)+.11*sway+.047*stun*sin(time*11);
      pendant.rotation.set(-.15-.24*air-1.01*fall,0,side*.14-.31*air+swing);
      fringe.rotation.set(-.07*air-.13*fall,.075*sin(2.7*time),-.18*air+.055*sin(time*3+side-.85));
    }
    for(const {side,hip,knee,ankle,toe} of legs) {
      // Two-bone solve. First fold the thigh, then orient the shin in
      // root space. The toe takes over from the heel at deep flexion.
      const kz=.028+.081*fall+.132*sin(PI*fall);
      const dx=side*(.058-.052*fall);
      const dy=Math.sqrt(.4*.4-kz*kz-dx*dx);
      const ky=waist.position.y+hip.position.y-dy;
      hip.rotation.set(-Math.atan2(kz,dy),0,Math.asin(dx/.4),'XZY');
      const pitch=1.27*smooth(fall,.08,.88);
      const bend=Math.min(.37*sin(PI*fall)**2,.85*pitch);
      const ay=.113*cos(pitch)+.091*sin(pitch)+.032*cos(pitch-bend)+.091*sin(pitch-bend)+.0016*(1-fall);
      const angle=Math.acos(T.MathUtils.clamp((ky-ay)/.404,-1,1));
      globalKnee.setFromEuler(aim.set(angle,.165*side*(1-fall),side*.045*(1-fall),'YZX'));
      knee.quaternion.multiplyQuaternions(inverse.copy(hip.quaternion).invert(),globalKnee);
      ankle.rotation.x=pitch-angle;
      toe.rotation.x=-bend;
    }
    for(const update of panels) update();
  }
  pose();
  return {root,pose};
}
