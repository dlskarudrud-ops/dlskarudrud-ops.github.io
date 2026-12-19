// The hem, lining and sash use the same waist line but have independent
// fold profiles. All positions are relative to the planted feet.
export function createRobe(T) {
  const root=new T.Group();
  const {sin,cos,PI}=Math, tau=PI*2;
  const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
  const velvet=0x1d1e44, gilt=0xe5b675;
  const satin=new T.MeshStandardMaterial({color:velvet,roughness:.57});
  const gold=new T.MeshStandardMaterial({color:gilt,roughness:.34,metalness:.32});
  const opal=new T.MeshStandardMaterial({color:0x9478fc,emissive:0x311058,roughness:.26});
  const skin=new T.MeshStandardMaterial({color:0xffd7c7,roughness:.87});
  const sphere=new T.SphereGeometry(1,16,10);
  function egg(parent,m,x,y,z,w,h,d) {
    const mesh=new T.Mesh(sphere,m);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    parent.add(mesh);
    return mesh;
  }

  // Goldwork is woven into the UVs, so the filigree follows every fold.
  function braid(pale,boot=false) {
    const canvas=document.createElement("canvas");
    canvas.width=384;
    canvas.height=1024;
    const c=canvas.getContext("2d");
    const shade=c.createLinearGradient(0,0,0,1024);
    const tones=boot?["#121127","#2c2951","#171831","#2a284c"]:
      pale?["#a39dc4","#c8c5e7","#f3f1ff","#fffbff"]:
      ["#1a1837","#25264f","#454176","#212346"];
    tones.forEach((color,i)=>shade.addColorStop(i/3,color));
    c.fillStyle=shade;
    c.fillRect(0,0,384,1024);
    const thread=pale?"#ab95b1":"#efc78b";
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
    c.globalAlpha=.32;
    for(let j=0;j<7;j++) for(let k=0;k<4;k++)bud(96*k+48,j*154+67,.43);
    c.globalAlpha=1;
    if(boot){
      line("M0 25 Q120 32 192 169 Q276 20 384 25 M0 956 Q192 830 384 956",9);
      line("M117 8 Q192 153 267 8 M0 815 Q110 738 192 746 Q253 746 384 815",4);
      line("M148 124 Q180 430 147 823 L192 910 L237 823 Q204 430 236 124",3);
      bud(192,175,.8);
      bud(192,798,.49);
    }else{
      line("M6 0 V1020 H378 V0",9);
      line("M19 0 V990 L192 1008 L365 990 V0",3);
      line("M20 946 Q68 911 69 764 Q142 844 192 970 Q248 830 315 764 Q319 908 364 946",4);
      for(const x of [56,328]){
        for(let i=0;i<4;i++)bud(x,136+i*218,.36);
      }
      bud(192,794,1.06);
      bud(192,183,.77);
      line("M192 330 Q152 485 192 602 Q232 485 192 330",3);
      c.fill(new Path2D("M192 403 L204 494 L192 552 L180 494Z"));
    }
    const map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;
    return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:boot?.43:.64,metalness:.075});
  }
  const silk=braid(false), pearl=braid(true), enamel=braid(false,true);

  function surface(parent,mat,n,m,animated=false) {
    const geo=new T.BufferGeometry(),uv=[],indices=[];
    const p=new T.BufferAttribute(new Float32Array((n+1)*(m+1)*3),3);
    if(animated) p.setUsage(T.DynamicDrawUsage);
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      uv.push(i/n,1-j/m);
      const b=j*(n+1)+i;
      if(i*j) indices.push(b-n-2,b-1,b,b-n-2,b,b-n-1);
    }
    geo.setIndex(indices);
    geo.setAttribute("position",p);
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    const mesh=new T.Mesh(geo,mat);
    mesh.frustumCulled=!animated;
    parent.add(mesh);
    return fn=>{
      let k=0;
      for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
        const v=fn(i/n,j/m);
        p.setXYZ(k++,v[0],v[1],v[2]);
      }
      p.needsUpdate=true;
      geo.computeVertexNormals();
    };
  }

  // Rounded horizontal cross sections along a Catmull-Rom boot profile.
  function loft(parent,mat,rows,peak=0) {
    const path=new T.CatmullRomCurve3(rows.map(([y,x,z])=>new T.Vector3(y,x,z)),false,'catmullrom',.32);
    const offset=new T.CatmullRomCurve3(rows.map(r=>new T.Vector3(r[3]||0,0,0)),false,'catmullrom',.32);
    const detail=rows.length>4;
    surface(parent,mat,detail?32:20,(rows.length-1)*(detail?4:2))((u,t)=>{
      const a=(u-.5)*tau, p=path.getPoint(t),z=offset.getPoint(t).x;
      const crown=Math.pow(Math.abs(cos(a)),6);
      return [sin(a)*p.y,p.x+peak*crown*(1-t)**4,p.z*cos(a)+z];
    });
  }
  const legs=[];
  for (const side of [-1,1]) {
    const hip=new T.Group(),knee=new T.Group(),ankle=new T.Group();
    root.add(hip,knee); knee.add(ankle);
    ankle.position.y=-.404;
    loft(hip,skin,[[.038,.066,.075],[0,.093,.107],[-.097,.091,.094],[-.224,.078,.084],
      [-.331,.059,.066],[-.397,.055,.058],[-.423,.027,.04]]);
    egg(knee,skin,0,0,0,.054,.059,.061);
    loft(knee,enamel,[[-.025,.062,.068],[-.092,.063,.071,-.002],[-.162,.068,.07,-.006],
      [-.25,.054,.058,-.005],[-.345,.036,.046],[-.406,.038,.044],[-.431,.041,.045]],.045);
    loft(knee,gold,[[-.025,.063,.069],[-.031,.065,.071],[-.038,.063,.069]],.045);
    loft(knee,gold,[[-.347,.038,.048],[-.356,.039,.048],[-.36,.038,.048]]);
    egg(knee,gold,0,-.074,.071,.018,.034,.007);
    egg(knee,opal,0,-.074,.077,.011,.021,.006);
    loft(ankle,satin,[[.033,.035,.043],[-.014,.041,.05],[-.046,.04,.059,.006],
      [-.081,.041,.067,.043],[-.101,.047,.077,.084],[-.124,.049,.081,.093],[-.14,.039,.071,.101]]);
    loft(ankle,gold,[[-.136,.043,.076,.097],[-.14,.043,.076,.097],[-.145,.042,.075,.097]]);
    loft(ankle,gold,[[-.046,.028,.031,-.012],[-.081,.014,.017,-.02],[-.145,.01,.011,-.024]]);
    egg(ankle,gold,0,-.123,.152,.037,.017,.027);
    egg(ankle,opal,0,-.104,.111,.015,.012,.026);
    egg(ankle,gold,0,-.072,.071,.012,.041,.006).rotation.x=-.64;
    legs.push({side,hip,knee,ankle});
  }

  const waist=new T.Group();
  root.add(waist);
  const pendants=[];
  for(const s of [-1,1]){
    const cord=new T.CatmullRomCurve3(Array.from({length:12},(_,i)=>{
      const a=(.05+i*.164)*s;
      return new T.Vector3(.203*sin(a),-.064-.068*sin(i*PI/11),.164*cos(a));
    }));
    waist.add(new T.Mesh(new T.TubeGeometry(cord,24,.0035,5),gold));
    const tassel=new T.Group();
    tassel.position.set(.166*s,-.102,.126);
    waist.add(tassel);
    egg(tassel,gold,0,0,0,.024,.038,.018);
    egg(tassel,opal,0,0,.013,.016,.024,.011);
    loft(tassel,gold,[[-.025,.005,.005],[-.121,.004,.004],[-.133,.015,.015]]);
    loft(tassel,s===1?gold:silk,[[-.13,.009,.01],[-.175,.014,.016],[-.242,.025,.026]]);
    pendants.push(tassel);
  }

  const panels=[];
  function cloth(material,n,m,shape) {
    const update=surface(root,material,n,m,true);
    panels.push(()=>update(shape));
  }
  // The upper edge stays fixed to the waist. The lower edges pool around
  // the shins as the knees land, instead of sinking below the ground.
  let clock=0,air=0,fall=0;
  const point=[0,0,0];
  function drape(a,t,length,layer,wave=0) {
    const front=Math.max(0,cos(a)),side=sin(a);
    const r=t*length;
    const f=r*r;
    const b=smooth(r,0,.185);
    const folds=.026*sin(10*a+wave-r*2)+.012*cos(18*a+wave+r);
    const float=sin(clock*2.15+wave-r*4+a*2);
    const flare=folds*r+layer*smooth(r,.021,.24)+.035*f*float;
    const x=side*(.144+.069*b+.211*f+flare)-f*(.095+air*.164+.068*float);
    const z=cos(a)*(.103+.062*b+.23*f+flare)-.24*f*(1-front);
    const y=1.115-r+f*(.051*float+.15*air);
    const dx=side*(.144+.077*b+.48*f+flare)-.19*f;
    const dz=cos(a)*(.105+.075*b+.47*f+flare+front*.09*b);
    const dy=.625-.87*r-.12*f+.025*float*f+.12*front*r;
    point[0]=mix(x,dx,fall);
    point[1]=mix(y,Math.max(.021+.016*cos(9*a+r*4)+layer*.15,dy),fall);
    point[2]=mix(z,dz,fall);
    return point;
  }
  // Dark underdress and white lining, with elongated split tails.
  cloth(silk,48,14,(u,t)=>drape((u-.5)*tau,t,.322+.02*cos(10*PI*u),0));
  cloth(pearl,60,26,(u,t)=>{
    const slit=.5+.78*t;
    return drape(slit+u*(tau-2*slit),t,.852+.121*sin(u*PI*7)**2,.006);
  });
  for (const s of [-1,1]) {
    cloth(silk,33,26,(u,t)=>{
      const start=.39+.85*t, end=PI+.08;
      return drape(s*mix(start,end,u),t,.75+.19*sin(3*PI*u)**2+.12*u,.023,s*.63);
    });
    cloth(silk,12,28,(u,t)=>{
      const a=s*(1.07+.58*t+.31*u+.21*sin(t*5));
      drape(a,t,.96-.13*u,.052,s*1.2);
      point[0]+=s*t*t*.155*(1-fall);
      point[2]+=.08*t*sin(6*t+clock*2)*(1-fall);
      return point;
    });
  }
  for (const lining of [true,false]) {
    cloth(lining?pearl:silk,18,32,(u,t)=>{
      const a=(u-.5)*(1.12-.62*t)-(.47-.42*fall)*t;
      const length=lining ? .785-.035*u : .87-.23*u;
      drape(a,t,length,lining?.035:.052,.18);
      point[2]+=.045*t+.032*sin(u*PI)*t;
      if(!lining)point[2]+=.046*t;
      return point;
    });
  }
  function pose({time=0,wind=0,death=0,cast=0}={}) {
    clock=time;
    air=wind+.25*cast;
    fall=death;
    waist.position.y=1.115-.49*fall;
    pendants.forEach((p,i)=>{
      p.rotation.set(-.18-.17*air-1.08*fall,0,(i?1:-1)*.21-.35*air+.066*sin(3*time+i));
    });
    for (const {side,hip,knee,ankle} of legs) {
      const kz=.028+.067*fall+.153*sin(PI*fall);
      const kx=side*(.159-.052*fall);
      hip.position.set(.101*side,.941-.49*fall,0);
      const dx=kx-hip.position.x;
      const dy=Math.sqrt(.4**2-kz*kz-dx*dx);
      // Leave clearance for the raised knee guard at full flexion.
      const ky=hip.position.y-dy+.0095*smooth(fall,.9,1);
      knee.position.set(kx,ky,kz);
      hip.rotation.set(-Math.atan2(kz,dy),0,Math.asin(dx/.4),'XZY');
      // The toe takes over from the heel while the shin folds under.
      const pitch=1.32*smooth(fall,.08,.88);
      const ay=.145*cos(pitch)+.174*sin(pitch)+.0014*(1-smooth(fall,.08,.2));
      const angle=Math.acos(Math.min(1,(ky-ay)/.404));
      knee.rotation.set(angle,.165*side*(1-fall),side*.045*(1-fall),'YZX');
      ankle.rotation.x=pitch-angle;
    }
    for(const update of panels) update();
  }
  pose();
  return {root,pose};
}
