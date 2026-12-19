import {createPortrait} from "./portrait.js?v=2";
import {createRobe} from "./robe.js?v=2";
import {makeTailor} from "./atelier.js?v=2";
import {animateArms} from "./gesture.js?v=2";

// Bind pose in metres, +Z forward. Hip and ankle travel are intentionally
// independent of spine twist so the cast stays in its original cell.
export function createMage(T) {
  const root=new T.Group(),head=createPortrait(T),robe=createRobe(T);
  const {sin,cos,PI}=Math, ease=T.MathUtils.smoothstep;
  const {bone,cloth,skin,ink,gold,gem,pearl,blue,loft,rigid,jewel,cord,stitch,bead}=makeTailor(T,root);
  const hips=bone("Pelvis",root,0,1.115,0);
  const spine=bone("Spine",hips,0,.106,0);
  const ribs=bone("Thorax",spine,0,.147,0);
  const neck=bone("Neck",ribs,0,.132,0);
  const skull=bone("Head",neck,0,.09,.018);
  root.add(robe.root);
  skull.add(head.root);
  const trunk=({y})=>y>.314?[ribs,neck,ease(y,.314,.453)]:
    y>.151?[spine,ribs,ease(y,.151,.287)]:[hips,spine,ease(y,.02,.151)];
  loft(hips,skin,[[.545,.041,.04,.02],[.482,.042,.042,.014],[.424,.047,.045,0],
    [.392,.061,.052],[.373,.103,.06],[.351,.16,.071],[.338,.194,.069],
    [.291,.19,.083],[.25,.161,.069],[.185,.135,.074]],72,42,trunk);
  // High neck, petal-shaped ivory inset and an embroidered petal collar.
  loft(hips,cloth.collar,[[.462,.055,.056,.009],[.451,.056,.056,.009],
    [.408,.057,.056],[.388,.081,.063],[.356,.12,.082],[.311,.153,.099,.01],
    [.268,.178,.116,.012],[.2,.163,.116,.014],[.13,.145,.1]],80,44,trunk);
  loft(hips,cloth.satin,[[.312,.149,.103,.017],[.285,.165,.121,.03],
    [.254,.172,.126,.039],[.216,.166,.122,.038],[.178,.151,.101,.028],[.147,.135,.089,.011]],
    88,36,trunk,(p,a,v)=>{
      const f=Math.max(0,cos(a));
      p.y+=((.024*sin(a*4)**2-.023)*f-.034*(1-f))*(1-v)**2;
      p.z+=f*(.0035*sin(12*v+6*Math.abs(a))-.014*Math.exp(-39*a*a))*sin(v*PI);
    });
  loft(hips,cloth.waist,[[.166,.155,.135,.012],[.159,.155,.135,.009],[.114,.14,.112],
    [.068,.136,.108],[.02,.149,.119],[-.018,.16,.123],[-.054,.17,.121]],84,36,trunk,(p,a,v)=>{
      p.y+=.019*(sin(a*2)**2)*((1-v)**3+v*v);
    });
  for(const sign of [-1,1]){
    const curve=(m,r,...pts)=>cord(ribs,m,r,pts.map(([x,y,z])=>[x*sign,y-.253,z]));
    curve(blue,.008,[0,.283,.138],[.041,.302,.127],[.093,.307,.102],[.144,.288,.086],[.164,.254,.062]);
    curve(gold,.0035,[0,.278,.14],[.041,.298,.13],[.093,.303,.105],[.144,.283,.089],[.164,.248,.065]);
    curve(gold,.0034,[.029,.348,.093],[.061,.35,.079],[.119,.34,.061],[.151,.313,.056],[.158,.266,.072]);
    curve(blue,.007,[.043,.401,.037],[.084,.38,.036],[.124,.366,.04],[.132,.344,.055],[.104,.303,.103]);
    curve(gold,.0027,[.035,.401,.048],[.082,.38,.045],[.117,.363,.052],[.124,.342,.067],[.097,.305,.107]);
    curve(gold,.0022,[0,.291,.139],[.011,.274,.159],[.027,.263,.164],[.023,.279,.156],[.011,.291,.145]);
    curve(pearl,.0016,[0,.281,.142],[.019,.256,.166],[.035,.249,.167],[.063,.254,.159]);
    curve(gold,.0022,[0,.192,.156],[.032,.184,.149],[.092,.2,.13],[.132,.231,.118],[.161,.274,.078]);
    curve(gold,.002,[0,.162,.153],[.037,.174,.146],[.076,.198,.143],[.088,.222,.146]);
    curve(pearl,.0021,[.012,.346,.099],[.051,.33,.103],[.049,.313,.109],[.034,.32,.109],[.032,.33,.107]);
    curve(gold,.0032,[0,.304,.124],[.028,.345,.095],[.035,.377,.075],[0,.397,.067]);
    curve(gold,.0022,[0,.337,.113],[.016,.32,.117],[.022,.303,.122],[0,.28,.144]);
    for(let i=0;i<5;i++){
      const a=.22*i;
      rigid(hips,pearl,bead,sign*(.035+.108*sin(a)),.052-.043*sin(a*3),.12*cos(a)+.005,.004,.005,.004);
    }
    cord(hips,gold,.003,[[0,.079,.117],[.064*sign,.033,.118],[.094*sign,.023,.103],[.147*sign,.064,.026]]);
    cord(hips,gold,.004,[[0,.046,.131],[.063*sign,-.005,.121],[.104*sign,-.021,.108],[.168*sign,.044,.025]]);
    jewel(hips,.062*sign,.011,.129,.029,-sign*.39);
    jewel(hips,.117*sign,-.015,.104,.022,-sign*.39);
  }
  jewel(ribs,0,.101,.099,.039);
  jewel(ribs,0,-.066,.159,.026);
  jewel(ribs,0,.049,.134,.016);
  jewel(hips,0,.043,.135,.058);
  jewel(hips,0,-.029,.144,.023);
  const drop=bone("Opal fringe",hips,0,-.047,.149);
  cord(drop,gold,.0023,[[0,0,0],[.004,-.029,.006],[0,-.059,.009]]);
  jewel(drop,0,-.077,.011,.025);

  const guard=bone("Scabbard",hips,.17,-.065,-.035);
  loft(guard,ink,[[.283,.019,.017],[.05,.02,.019],[.025,.028,.024],
    [-.06,.027,.024],[-.65,.025,.019],[-.734,.013,.011]],28,22);
  for(let i=0;i<6;i++){
    const y=.056+.042*i;
    loft(guard,gold,[[y+.009,.021,.02],[y+.003,.022,.021],[y,.021,.02]],24,4,null,
      (p,a)=>{p.y+=.011*sin(2*a);});
  }
  for(const s of [-1,1]){
    cord(guard,gold,.008,[[0,.032,0],[.051*s,.049,0],[.09*s,.038,0],[.093*s,.016,0],[.064*s,.022,0],[0,.026,0]]);
    cord(guard,gold,.003,[[s*.017,0,.018],[s*.024,-.035,.015],[s*.019,-.062,.021],[0,-.085,.025]]);
  }
  rigid(guard,gold,bead,0,.29,0,.031,.019,.026);
  jewel(guard,0,.039,.029,.028);
  const tassel=bone("Silk knot",guard,0,.292,0);
  cord(tassel,gold,.002,[[0,0,0],[.009,-.071,0],[0,-.136,0]]);
  rigid(tassel,gold,bead,0,-.143,0,.011,.017,.011);
  loft(tassel,gem,[[-.152,.008,.008],[-.194,.013,.012],[-.258,.024,.018]],32,14,null,
    (p,a,v)=>{p.y+=.006*cos(7*a)*v*v;p.x+=.002*sin(12*a);});

  const arms=[];
  const upper=.268,lower=.253;
  for(const side of [-1,1]){
    const suffix=side<0?".R":".L";
    const clavicle=bone("Clavicle"+suffix,ribs,side*.079,.067,0);
    const shoulder=bone("Humerus"+suffix,clavicle,side*.111,0,0);
    const elbow=bone("Forearm"+suffix,shoulder,0,-upper,0);
    const wrist=bone("Carpus"+suffix,elbow,0,-lower,0);
    // The grade across the deltoid favours the clavicle at its upper pole.
    // The elbow blends from humerus to radius before the dark lace cuff.
    const armWeights=({y})=>y>-.087?[shoulder,clavicle,ease(y,-.061,.049)]:
      y>-.389?[shoulder,elbow,ease(-y,.218,.317)]:[elbow,wrist,ease(-y,.49,.557)];
    loft(shoulder,skin,[[.038,.005,.005,0,-side*.04],[.034,.04,.04,0,-side*.036],
      [.022,.065,.06,0,-side*.024],[-.009,.074,.067,0,-side*.015],[-.045,.069,.063,0,-side*.004],
      [-.087,.06,.058],[-.144,.052,.052],[-.224,.044,.043],[-.268,.04,.04,-.004],
      [-.301,.045,.045],[-.337,.046,.046],[-.406,.038,.037],[-.495,.027,.025],[-.534,.025,.02]],
      44,64,armWeights);
    loft(shoulder,cloth.bracer,[[-.078,.064,.064],[-.093,.066,.064],[-.153,.059,.059],
      [-.211,.053,.054],[-.253,.053,.05],[-.272,.049,.049],[-.301,.052,.052],[-.324,.053,.054]],
      44,44,armWeights,(p,a,v)=>{p.y-=.028*(1-v)**4*Math.cos(a*3);});
    jewel(shoulder,side*.046,-.119,.05,.038,-side*.25);
    // A cut-out clasp on the upper arm, with a loose, articulated blue cord.
    const charm=bone("Shoulder charm"+suffix,shoulder,.072*side,-.126,.023);
    for(let i=0;i<3;i++){
      const y=-.014-.021*i;
      rigid(charm,i===1?gem:pearl,bead,0,y,0,.006,.01,.006);
    }
    cord(charm,gold,.002,[[0,0,0],[0,-.068,0],[.005*side,-.091,0]]);
    loft(charm,blue,[[-.076,.005,.006],[-.121,.012,.01],[-.168,.018,.014]],18,9,null,
      (p,a,v)=>{p.x+=side*.032*v*v;p.y+=v*v*.009*sin(5*a);});
    loft(charm,gold,[[-.067,.009,.009],[-.077,.01,.01],[-.087,.009,.009]],18,4);
    for(const sign of [-1,1]) {
      cord(shoulder,gold,.0026,[[side*.04,-.164,.046],[side*.043+.021*sign,-.126,.061-sign*side*.017],
        [side*.044+.022*sign,-.104,.056-sign*side*.013],[side*.046,-.078,.049]]);
    }
    loft(elbow,ink,[[-.046,.05,.05],[-.133,.044,.044],[-.24,.032,.031],[-.258,.028,.025]],32,23);
    for(const y of [-.222,-.244]){
      loft(elbow,gold,[[y+.004,.035,.035],[y,.038,.038],[y-.004,.035,.035]],28,4);
    }
    // Each luminous half-sleeve rides its own four-link train. It hangs
    // below the bracer, with successively delayed bends towards the hem.
    const silk=[];
    for(let i=0;i<4;i++)silk.push(bone("Chiffon"+i+suffix,silk[i-1]||elbow,0,i?-.092:-.018,0));
    loft(silk[0],cloth.sleeve,[[0,.055,.055],[-.019,.061,.059],[-.07,.069,.068],[-.137,.09,.084],
      [-.181,.104,.094],[-.192,.109,.107],[-.213,.119,.106]],56,43,
      ({y})=>{
        const dist=-y/.092;
        const i=Math.min(2,Math.max(0,Math.floor(dist)));
        const w=ease(dist,i,i+1);
        return [silk[i],silk[i+1],w];
      },(p,a,v)=>{
        const fall=.5+.5*cos(a);
        const z=.018*sin(4*a+v*2.1)*v*v;
        p.x+=sin(a)*z;p.z+=cos(a)*z;
        p.y-=(.04*fall**2+.012*sin(a*4+.3))*v*v;
      });
    const palmWeight=({y})=>[elbow,wrist,ease(-y,-.027,.029)];
    loft(wrist,skin,[[.02,.025,.025],[0,.027,.021],[-.021,.032,.021],
      [-.045,.038,.02],[-.067,.037,.016],[-.081,.034,.012],[-.086,.024,.004]],32,18,palmWeight,
      (p,a,v)=>{p.z+=.004*sin(PI*v)*sin(2*a);});
    const fingers=[];
    for(let i=0;i<5;i++){
      const thumb=i===4;
      const len=[.077,.084,.078,.062,.067][i];
      const x=side*(thumb?-.025:(i-1.5)*.0181);
      const y=thumb?-.025:-.077+.003*Math.abs(i-1);
      const name=["Index","Middle","Ring","Little","Thumb"][i];
      const a=bone(name+"1"+suffix,wrist,x,y,thumb?.011:.001);
      const b=bone(name+"2"+suffix,a,0,-len*.44,0);
      const c=bone(name+"3"+suffix,b,0,-len*.306,0);
      const size=thumb?.012:i===3?.0084:.0093;
      loft(a,skin,[[.011,size*1.21,size*1.16],[0,size*1.08,size*1.12],
        [-len*.36,size*.93,size],[-len*.45,size*.99,size],[-len*.54,size*.92,size*.86],
        [-len*.72,size*.82,size*.84],[-len*.78,size*.86,size*.82],
        [-len*.932,size*.683,size*.73],[-len*.986,size*.42,size*.51],[-len,.0001,.0001]],
        16,24,({y})=>y>-.016?[wrist,a,ease(-y,-.01,.016)]:
          -y/len<.593?[a,b,ease(-y/len,.306,.588)]:[b,c,ease(-y/len,.614,.865)]);
      if(i===2){
        loft(a,gold,[[-.013,.0099,.0106],[-.016,.01,.011],[-.019,.0098,.01]],18,4);
        rigid(a,gem,bead,0,-.016,-.009,.004,.006,.003);
      }
      fingers.push([a,b,c]);
    }
    arms.push({side,clavicle,shoulder,elbow,wrist,silk,fingers,charm});
  }
  const gesture=animateArms(T,root,arms,upper,lower);
  stitch();
  const local=new T.Quaternion(),tiltQ=new T.Quaternion(),swayEuler=new T.Euler();
  function pose(p){
    const {time:t,clock,wind,lift,reach,turn,death,sleep,stun,look,confuse,sway}=p;
    const pulse=(a,b,c,d)=>ease(clock,a,b)-ease(clock,c,d);
    const shock=pulse(9.68,9.91,9.93,10.34)+stun*.36*pulse(12.66,12.9,12.91,13.29);
    const settle=pulse(10.37,10.91,10.93,11.28);
    const coil=pulse(.33,.91,1.06,1.71)+.5*pulse(1.65,1.89,1.9,2.19);
    const release=pulse(1.92,2.26,2.27,2.73);
    const rise=pulse(7.31,8.07,9.77,10.34);
    const breath=(.72*sin(t*2.91)+.28*sin(t*5.82+.15))*(1-sleep)+1.23*sleep*sin(t*1.91);
    const lean=.163*sleep+.411*death+.11*settle-.174*shock-.06*stun+.102*coil-.033*turn+.035*release;
    const twist=.12*lift+.576*reach-.31*sway-.105*rise-.235*coil+.064*release;
    const tilt=.018*sin(2.3*t)+.065*stun*sin(t*8)+.096*sway-.079*death+.105*shock-.039*lift;
    hips.position.y=1.115-.49*death;
    spine.rotation.set(lean*.44,twist*.34,tilt*.44,"YXZ");
    ribs.rotation.set(lean*.56-.018*breath,twist*.66,tilt*.56,"YXZ");
    ribs.position.y=.147+.004*breath-.014*coil+.006*release;
    neck.rotation.set(.025*lift+.13*p.nod+.096*death,(.103*look-.126*reach),-.014*breath);
    skull.rotation.set(.024+.053*coil-.042*reach+.254*p.nod+.202*death-.087*stun-.063*shock,
      (.256+.386*confuse)*look-.342*reach+.095*coil-.06*sin(t*2.61)*(1-lift-reach),
      .02*sin(t*2.61)-.146*confuse*cos(t*4.3)+.06*stun+.092*settle+.043*lift,"YXZ");
    head.pose(p);robe.pose(p);
    guard.rotation.set(.29*death,-.23,-.77-.38*death);
    tassel.rotation.z=.77+.12*sin(t*2.7)-.28*wind+.34*death;
    drop.rotation.set(-.24*death-.18*wind,0,.12*sin(t*2.6)+.21*wind);
    const hand=gesture(p,shock,settle);
    for(const {side,shoulder,charm} of arms){
      shoulder.getWorldQuaternion(local).invert();
      charm.quaternion.copy(local);
      swayEuler.set(-.233*wind+.072*sin(t*3),0,.29*wind+.13*side+.117*sin(t*4.3+.7*side));
      charm.quaternion.multiply(tiltQ.setFromEuler(swayEuler));
    }
    return hand;
  }
  return {root,pose};
}
