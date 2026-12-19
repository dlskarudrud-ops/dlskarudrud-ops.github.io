import * as T from "../vendor/three.r169.min.js";
import {createMage} from "./mage.js?v=2";
import {createBlades} from "./blades.js?v=2";
import {createCourt} from "./court.js?v=2";

const reel=document.querySelector(".reel");
const canvas=reel.querySelector("canvas");
function fallback(){
  reel.querySelector(".reel-static").hidden=false;
  reel.querySelector(".reel-tools").hidden=true;
  canvas.hidden=true;
  document.querySelector(".reel-parts").hidden=true;
}
const duration=22.2;
const launch=2.24, impact=launch+.48;
const captions=[
  [0,"공격 준비"],[1.16,"환영검 생성"],[launch,"방출"],[impact,"적중"],[impact+1,"디졸브"],
  [4.44,"대기 복귀"],[5.6,"대기"],[7.3,"자신의 턴"],[9.7,"사망"],
  [12.6,"스턴"],[15.6,"혼란"],[18.6,"수면"],[21.86,"대기 복귀"]
];
const ease=T.MathUtils.smoothstep;
const clamp=T.MathUtils.clamp;

function markers(scene){
  const group=new T.Group();
  scene.add(group);
  const label=(text,color,size)=>{
    const c=document.createElement("canvas");
    c.width=384;c.height=192;
    const ctx=c.getContext("2d");
    ctx.font="italic bold 142px Georgia, serif";ctx.textAlign="center";
    ctx.shadowBlur=13;ctx.shadowColor=color;ctx.fillStyle=color;
    ctx.fillText(text,192,145);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
    group.add(o);
    o.scale.set(size*2,size,1);
    return o;
  };
  const question=label("?","#ffc0fb",.285);
  const sleep=[0,1,2].map(i=>label("Z","#c9eeff",.12+.05*i));
  const orbit=new T.Group();group.add(orbit);
  const glints=[];
  const gold=new T.MeshBasicMaterial({color:0xffdf88});
  const ring=new T.Mesh(new T.TorusGeometry(.257,.0018,8,88),gold);
  ring.rotation.x=Math.PI/2;
  orbit.add(ring);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2;
    const shape=new T.Shape();
    shape.moveTo(0,.041);
    shape.quadraticCurveTo(.005,.006,.03,0);
    shape.quadraticCurveTo(.005,-.006,0,-.041);
    shape.quadraticCurveTo(-.005,-.006,-.03,0);
    shape.quadraticCurveTo(-.005,.006,0,.041);
    const star=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.004,bevelSize:.002,bevelThickness:.003,bevelSegments:2}),gold);
    star.position.set(.257*Math.cos(a),0,.257*Math.sin(a));
    glints.push(star);
    orbit.add(star);
  }
  const inverse=new T.Quaternion();
  return ({time,stun,confuse,sleep:doze},angle)=>{
    orbit.visible=!!stun;
    orbit.scale.setScalar(stun);
    orbit.rotation.set(.19*Math.cos(4*time),time*3.5,.177,"ZXY");
    if(orbit.visible){
      inverse.copy(orbit.quaternion).invert();
      glints.forEach((star,i)=>{
        star.rotation.set(.04,angle,.28*Math.sin(time*3+i));
        star.quaternion.premultiply(inverse);
        star.scale.setScalar(.82+.153*Math.cos(3.5*time+i*1.57));
      });
    }
    question.visible=!!confuse;
    question.position.set(Math.sin(time*4)*.194,.03*Math.sin(time*6),0);
    question.material.opacity=confuse;
    question.material.rotation=.26*Math.sin(time*4);
    sleep.forEach((z,i)=>{
      z.visible=!!doze;
      z.position.set(.15+.112*i,-.15+.076*i+.015*Math.sin(time*2.6-i),0);
      z.material.opacity=doze*(.79+.21*Math.sin(3*time-i));
    });
    group.position.set(-.98,2.028,0);
  };
}

function mount(){
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"low-power"});
  if(!gl) return fallback();
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-2,2,1.25,-1.25,.05,24);
  const key=new T.DirectionalLight(0xffe8da,2.18);
  const rim=new T.DirectionalLight(0xb2c1ff,2);
  key.position.set(-2.8,4,3);rim.position.set(2,2,-3);
  const shine=new T.PointLight(0x9575ff,0,2);
  scene.add(key,rim,new T.HemisphereLight(0xffefff,0x9784ce,1.63),shine);
  const court=createCourt(T,scene,request);
  const mage=createMage(T), swords=createBlades(T);
  scene.add(mage.root,swords.root);
  mage.root.position.x=-.98;
  mage.root.rotation.y=.36;
  const marks=markers(scene);
  const buttons=[...document.querySelectorAll(".reel-parts [data-cue]")];
  const play=reel.querySelector("[data-play]"), speed=reel.querySelector("[data-speed]");
  const expand=reel.querySelector("[data-expand]"), bar=reel.querySelector("input");
  const clock=reel.querySelector("output"), caption=reel.querySelector(".reel-caption");
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  let playing=!reduce.matches, visible=false, lost=false, angle=0, rate=1;
  let time=playing ? 0 : 1.8, frame=0, previous=null, drag=null;
  let firstFrame=true;
  function paint(t){
    const step=(a,b)=>ease(t,a,b);
    const pulse=(a,b,c,d)=>step(a,b)-step(c,d);
    const attack=t<5.6;
    const turn=pulse(7.56,8.49,9.71,10.43)+.052*pulse(8.36,8.51,8.51,8.72);
    const lift=pulse(.37,1.16,1.86,launch);
    const reach=pulse(1.87,launch,2.86,3.83);
    const wind=pulse(.53,launch+.07,2.67,4.58)+.54*pulse(7.5,8.33,9.68,11.1);
    const summon=pulse(1.16,1.81,4.48,4.54)+pulse(8.49,8.99,12.26,12.31);
    const fade=attack?step(impact+1,4.44):step(11.33,12.18);
    const flight=attack ? clamp((t-launch)/.48,0,1):0;
    const hitAge=attack?t-impact:-1;
    const stun=pulse(12.68,12.89,15.07,15.53);
    const confuse=pulse(15.67,16,18.01,18.55);
    const sleep=pulse(18.7,19.58,21.27,22.1);
    const death=pulse(9.88,10.89,12.17,12.61);
    const look=.9*pulse(.12,.55,3.02,3.92)+.89*pulse(7.32,7.73,9.75,10.28)
      +confuse*Math.sin(4.3*t+.62);
    const motionTime=t-clamp(t-11.28,0,.89);
    const pose={time:motionTime,clock:t,cast:lift+reach+turn,wind,lift,reach,turn,death,stun,confuse,sleep,look};
    pose.sway=confuse*Math.sin(4.3*t);
    pose.nod=pulse(18.61,19.16,21.29,21.96);
    const hand=mage.pose(pose);
    swords.pose({time:t,summon,flight,hitAge,fade,hand});
    shine.position.copy(hand);
    shine.intensity=.117*summon*(1-fade)*(1-flight);

    // The attack keeps a single shot. Reframe around the planted character
    // for the state poses, without translating the rig across the floor.
    const closer=pulse(4.72,5.6,7.32,8.45)+pulse(12.05,12.7,21.48,22.2);
    const mid=pulse(7.32,8.45,12.05,12.7);
    const detail=pulse(4.76,6.04,6.87,8.42)+pulse(12.3,13.45,21.18,22.2);
    const x=-.98*closer-.375*mid;
    const y=1.017-.036*death+.507*detail+.036*mid;
    const view=angle+detail*(.346+.169*Math.sin(.88*t));
    marks(pose,view);
    court(t,hitAge,1-step(4.58,5.56)+step(21.64,22.2),death,view,detail,summon*(1-fade),flight);
    camera.position.set(x+6*Math.sin(view),y+.68-.475*detail,6*Math.cos(view));
    camera.lookAt(x,y,0);
    camera.zoom=1+.057*closer+.029*mid+.761*detail;
    camera.updateProjectionMatrix();
    renderer.render(scene,camera);
    const cue=captions.findLast(([at])=>t>=at)[1];
    if(caption.textContent!==cue) {
      caption.textContent=cue;
      buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(t>=+b.dataset.cue && (!buttons[i+1] || t<+buttons[i+1].dataset.cue))));
    }
    bar.value=String(t);
    bar.style.setProperty("--played",100*t/duration+"%");
    clock.textContent=t.toFixed(1).padStart(4,"0")+" / "+duration;
    bar.setAttribute("aria-valuetext",cue+" "+t.toFixed(1)+"초");
  }
  function request(){
    if(!frame && !lost && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!visible || lost || document.hidden) return;
    if(playing && previous!==null) time=Math.min(duration,time+rate*(now-previous)/1000);
    previous=now;
    try {paint(time);} catch(error) {
      fallback();
      console.error(error);
      return;
    }
    // Compilation and texture uploads can block the first render.
    // Start the clock only after the opening pose has reached the screen.
    if(firstFrame){previous=null;firstFrame=false;}
    if(time>=duration && playing)setPlay(false);
    if(playing)request();
  }
  function setPlay(next){
    playing=next;
    previous=null;
    play.setAttribute("aria-label",playing?"일시정지":time>=duration?"다시 재생":"재생");
    play.title=play.getAttribute("aria-label");
    play.querySelector("path").setAttribute("d",playing?"M5 4h5v16H5ZM14 4h5v16h-5Z":"M6 4l13 8L6 20Z");
    request();
  }
  function resize(){
    const width=canvas.clientWidth;
    const px=Math.min(1760,Math.round(width*Math.min(2,Math.max(1.3,devicePixelRatio))));
    if(px && (px!==canvas.width || canvas.height!==Math.round(px*5/8)))renderer.setSize(px,Math.round(px*5/8),false);
    request();
  }
  function reset(){angle=0;request();}
  function toggle(){
    if(time>=duration)time=0;
    setPlay(!playing);
  }
  play.onclick=toggle;
  speed.onclick=()=>{
    rate=rate===1 ? .5 : rate===.5 ? .25 : 1;
    speed.textContent=rate+"×";
  };
  bar.oninput=()=>{time=Number(bar.value);setPlay(false);};
  buttons.forEach(b=>{
    b.disabled=false;
    b.onclick=()=>{time=+b.dataset.cue;reset();setPlay(true);};
  });
  reel.querySelector("[data-reset]").onclick=reset;
  const dialog=document.querySelector(".reel-dialog");
  function labelView(large){
    expand.title=large?"화면 축소":"화면 확대";
    expand.setAttribute("aria-label",expand.title);
    expand.querySelector("path").setAttribute("d",large?
      "M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6":"M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6");
  }
  expand.onclick=()=>{
    if(dialog.open){dialog.close();return;}
    dialog.append(reel);
    dialog.showModal();
    labelView(true);
    expand.focus({preventScroll:true});
  };
  dialog.addEventListener("close",()=>{
    dialog.before(reel);
    labelView(false);
    expand.focus({preventScroll:true});
  });
  canvas.addEventListener("keydown",e=>{
    if(e.key==="Home") reset();
    else if(e.key===" "||e.key==="Enter") toggle();
    else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      angle+=(e.key==="ArrowRight"?1:-1)*Math.PI/12;
      request();
    }else return;
    e.preventDefault();
  });
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,angle};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    angle=drag.angle+(drag.x-e.clientX)*Math.PI*2/canvas.clientWidth;
    request();
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.addEventListener("webglcontextlost",e=>{
    e.preventDefault();
    lost=true;
    if(dialog.open)dialog.close();
    fallback();
  });
  canvas.addEventListener("webglcontextrestored",()=>{
    lost=false;
    firstFrame=true;
    canvas.hidden=false;
    reel.querySelector(".reel-static").hidden=true;
    document.querySelector(".reel-parts").hidden=false;
    reel.querySelector(".reel-tools").hidden=false;
    previous=null;resize();
  });
  function sync(){previous=null;cancelAnimationFrame(frame);frame=0;request();}
  new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync();}).observe(canvas);
  document.addEventListener("visibilitychange",sync);
  reduce.addEventListener("change",()=>{if(reduce.matches)setPlay(false);});
  new ResizeObserver(resize).observe(canvas);
  reel.querySelector(".reel-tools").hidden=false;
  resize();setPlay(playing);
}
try{mount();}catch(error){fallback();console.error(error);}
