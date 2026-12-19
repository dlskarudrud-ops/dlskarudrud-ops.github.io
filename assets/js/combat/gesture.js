// Authored wrist targets are in character space. A two-link solver keeps the
// wrist on its arc as the chest turns and prevents telescoping at full reach.
export function animateArms(T,root,arms,upper,lower) {
  const V=(...v)=>new T.Vector3(...v);
  const {sin,sqrt}=Math, mix=T.MathUtils.lerp,ease=T.MathUtils.smoothstep;
  const elbowPos=V(),palm=V(),target=V(),pole=V(),dir=V(),pivot=V(),fore=V();
  const q=new T.Quaternion(),local=new T.Quaternion(),rot=new T.Quaternion();
  const down=V(0,-1,0),axis=V(),chain=V();
  const rootInverse=new T.Matrix4();
  function aim(node,want){
    node.parent.getWorldQuaternion(q).invert();
    dir.copy(want).transformDirection(root.matrixWorld).applyQuaternion(q);
    node.quaternion.setFromUnitVectors(down,dir);
  }
  function solve(arm,w,guide,roll){
    const {shoulder,elbow,wrist}=arm;
    shoulder.getWorldPosition(pivot).applyMatrix4(rootInverse);
    chain.subVectors(w,pivot);
    // Soft extension. A hard clamp at full length produces a visible
    // elbow snap as the wrist crosses the reach limit.
    const span=upper+lower,soft=.06,raw=Math.max(.062,chain.length());
    const d=raw>span-soft ? span-soft*Math.exp(-(raw-span+soft)/soft) : raw;
    chain.normalize();
    const along=(upper*upper-lower*lower+d*d)/(2*d);
    const height=sqrt(Math.max(0,upper*upper-along*along));
    guide.addScaledVector(chain,-chain.dot(guide)).normalize();
    elbowPos.copy(chain).multiplyScalar(along).addScaledVector(guide,height);
    fore.copy(chain).multiplyScalar(d).sub(elbowPos).normalize();
    aim(shoulder,elbowPos.normalize());
    aim(elbow,fore);
    elbow.quaternion.multiply(rot.setFromAxisAngle(down,roll));
    wrist.quaternion.identity();
  }
  // A delayed, non-uniform fan: index leads on release, ring and little
  // fingers stay curled through anticipation, thumb opposes the palm.
  function fingers(arm,t,open,point,relax){
    arm.fingers.forEach(([a,b,c],i)=>{
      const s=arm.side;
      if(i===4){
        a.rotation.set(-.37-.23*relax,.39*s,-s*(.55+.435*open));
        b.rotation.set(-.28+.22*open,0,-s*.07);
        c.rotation.x=-.155+.145*open;
        return;
      }
      const fan=(i-1.38)*(.064+.167*open+.064*point);
      const curl=.18+.104*i+.13*relax+sin(3.2*t+i*.38)*.036;
      const delay=ease(open,.051*i,.752+.063*i);
      const fold=mix(curl,-.053+.03*i,delay)+point*[0,.035,.3,.58][i];
      a.rotation.set(-fold*.72,0,s*fan);
      b.rotation.x=-fold*.93;
      c.rotation.x=-fold*.48;
    });
  }
  function drape(arm,t,wind,released,impact){
    const {silk,elbow,side}=arm;
    elbow.getWorldQuaternion(local).invert();
    axis.set(0,-1,0).applyQuaternion(local);
    rot.setFromUnitVectors(down,axis);
    for(let i=0;i<4;i++){
      const n=t-.102*i;
      const w=.044*sin(n*3+side)+.043*sin(n*5);
      silk[i].rotation.set(w*.49-.058*wind,0,w*.4-side*.025*impact);
      silk[i].quaternion.slerp(q.identity().slerp(rot,.124+released*.117),i===0?.24:.68);
    }
  }
  const rightArc=[
    // time, wrist XYZ relative to belt, palmar roll, flexion, deviation
    [0,-.292,-.184,.128,-.92,.065,-.08],
    [.31,-.305,-.183,.115,-.92,.07,-.09],
    [.62,-.426,-.093,.178,-1.19,.26,-.22],
    [.89,-.331,.21,.381,-1.29,.35,-.29],
    [1.16,-.049,.335,.387,-1.15,-.012,-.05],
    [1.42,-.012,.31,.397,-1.16,.013,-.09],
    [1.72,.034,.348,.394,-1.06,-.025,-.063],
    [1.92,-.041,.348,.362,-.94,.146,.13],
    [2.08,.107,.356,.406,-.407,-.22,.02],
    [2.24,.357,.359,.301,.61,-.403,-.21],
    [2.32,.362,.364,.292,.63,-.431,-.187],
    [2.72,.341,.336,.301,.56,-.38,-.17],
    [3.08,.313,.319,.32,.48,-.21,-.11],
    [3.51,.135,.19,.451,-.344,.176,-.15],
    [3.94,-.195,-.062,.364,-.75,.22,-.18],
    [4.36,-.365,-.164,.054,-1.1,.14,-.06],
    [4.81,-.292,-.184,.128,-.92,.065,-.08]
  ];
  // Cubic Hermite with a limited slope at extremities. The result is also
  // deterministic during scrubbing, reverse seeks and quarter speed playback.
  function sample(keys,t,col) {
    const last=keys.length-1;
    let i=0;
    while(i<last-1&&keys[i+1][0]<t)i++;
    const a=keys[i],b=keys[i+1],span=b[0]-a[0];
    const u=T.MathUtils.clamp((t-a[0])/span,0,1);
    const slope=n=>{
      if(n===0||n===last)return 0;
      const y=keys[n][col],l=keys[n-1],r=keys[n+1];
      if((r[col]-y)*(y-l[col])<=0)return 0;
      return (r[col]-l[col])/(r[0]-l[0]);
    };
    return mix(a[col],b[col],u*u*(3-2*u))+u*(1-u)*span*((1-u)*slope(i)-u*slope(i+1));
  }
  return (p,shock,settle)=>{
    const {clock,time:t,lift,reach,turn,stun,death,confuse,sleep,wind,sway}=p;
    const pulse=(a,b,c,d)=>ease(clock,a,b)-ease(clock,c,d);
    root.updateWorldMatrix(true,false);
    rootInverse.copy(root.matrixWorld).invert();
    for(const arm of arms){
      const {side:s,wrist,clavicle}=arm,active=s<0;
      const cast=active?lift+reach:0;
      const show=active?0:turn,think=active?0:pulse(15.56,16.31,17.83,18.62);
      const flutter=sin(3*t-.64*s);
      const accent=active?pulse(2.089,2.269,2.91,3.64):0;
      const handWave=active?pulse(.615,1.13,1.63,1.925):0;
      const digits=handWave*.92+accent+show*.935+think*.487;
      const aimTurn=active?0:pulse(7.38,8.12,9.76,10.4);
      const swing=active?0:pulse(.31,1.14,1.74,2.41);
      const balance=active?0:pulse(1.82,2.38,2.79,4.08);
      const reachUp=active?0:pulse(7.63,8.46,9.82,10.48);
      const travel=active?0:pulse(7.59,7.979,8,8.38);
      const loose=1-Math.min(1,cast+show+think+death);
      clavicle.rotation.set(-.063*stun,.08*s*cast-.16*accent,
        s*(.138*cast+.205*reachUp-.12*death-.127*sleep+.123*shock));
      if(active) target.set(sample(rightArc,clock,1),sample(rightArc,clock,2),sample(rightArc,clock,3));
      else target.set(.307+.126*swing+.111*balance+.077*travel,
        -.175+.085*swing+.056*balance+.075*travel,.106-.25*balance+.145*swing+.15*travel);
      target.x+=s*(.016*flutter+.036*stun+.035*shock+.044*confuse-.031*sleep)*loose;
      target.y+=(.008*flutter+.058*shock+.055*stun)*loose;
      target.z+=(.019*flutter+.1*stun+.073*confuse+.055*sleep)*loose;
      target.lerp(axis.set(.488,.53,.309),reachUp);
      target.lerp(axis.set(.233+.027*sway,.515,.132-.034*sway),think);
      // Give the elbow room to open when the hand leaves the temple.
      // A straight interpolation would drive the wrist into the shoulder.
      const clearance=sin(Math.PI*think);
      target.x+=.082*clearance;
      target.z+=.191*clearance;
      target.lerp(axis.set(.172*s,-.158-.026*settle,.366),death);
      target.y+=1.115-.49*death;
      pole.set(s*(.66-.47*cast),-.51-1.22*cast-.75*think-.5*show,-.74+.73*cast+.57*show+.53*think);
      let roll=active?sample(rightArc,clock,4):.87-.51*aimTurn+.12*think;
      roll=mix(roll,-s*.14,death);
      solve(arm,target,pole,roll);
      const pitch=active?sample(rightArc,clock,5):.11-.32*reachUp-.02*think+.1*travel;
      const tilt=active?sample(rightArc,clock,6):.098+.46*reachUp+.07*think;
      wrist.rotation.set(pitch+.042*flutter*loose+.16*death+.19*sleep,.095*s*stun,
        tilt+.04*s*flutter*loose+.17*s*death-.04*shock);
      fingers(arm,t,digits,active?handWave*.83+accent*.29:show*.18,loose*.42+sleep*.62);
      drape(arm,t,wind,cast+show+think,shock);
    }
    const emitting=arms[clock>=5.6&&clock<12.6?1:0];
    return emitting.fingers[0][2].localToWorld(palm.set(0,-.018,0));
  };
}
