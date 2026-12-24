// Two Cesium views of the same place with one camera. Frame: metres, x north-north-west along the bridge, y west, z height.
const ROAD_GAP=.76;                    // m, how much lower the Astra road lies (median); used by "Match road heights"
const MIN_RANGE=3,MAX_RANGE=700;       // camera distance limits, m
const ORBIT=.006, ZOOM_STEP=.135;      // radians per pixel, zoom per wheel notch
const RESOLUTION=1.5;                  // max rendered pixels per CSS pixel, 1-2
const SKY='#dce9f0';                   // same as --sky
// name: focus x,y,z · heading · pitch · distance
export const VIEWS={overview:[4,0,2,.56,.45,215],west:[0,0,7,Math.PI,.07,170],pier:[-34,0,4,3.93,.08,46],underside:[-34,-1,6.5,4.0,-.07,34],steps:[44,9.5,9,1.97,.30,42],crossing:[0,0,10,2.25,.42,27],roadway:[-12,.5,10,1.40,.23,34],lookout:[33,11,9.2,3.94,.48,24],top:[0,0,6,1.9666,1.57076,180]};
export async function createScene(stage,hosts){
  const C=window.Cesium,T=C.Matrix4.fromArray(await fetch('data/placement.json').then(r=>r.json())),v=(x,y,z)=>new C.Cartesian3(x,y,z);
  C.CreditDisplay.cesiumCredit=new C.Credit('<a href="https://cesium.com/" target="_blank"><img alt="CesiumJS" width="90" src="lib/cesium-logo.png"></a>',true);
  const views=await Promise.all(Object.entries(hosts).map(async([name,host])=>{
    const w=new C.CesiumWidget(host,{baseLayer:false,globe:false,skyBox:false,skyAtmosphere:false,scene3DOnly:true,requestRenderMode:true,maximumRenderTimeChange:Infinity,showRenderLoopErrors:false,useBrowserRecommendedResolution:false,msaaSamples:4,contextOptions:{webgl:{alpha:false,antialias:true}}});
    const s=w.scene;s.screenSpaceCameraController.enableInputs=false;s.backgroundColor=C.Color.fromCssColorString(SKY);s.highDynamicRange=false;s.fog.enabled=false;s.camera.frustum.near=.3;w.resolutionScale=Math.min(1,RESOLUTION/devicePixelRatio);
    const m={};await Promise.all([name,'city','water'].map(async k=>{m[k]=await C.Model.fromGltfAsync({url:`data/${k}.glb`,modelMatrix:T,upAxis:C.Axis.Y,forwardAxis:C.Axis.X,allowPicking:false,asynchronous:false});s.primitives.add(m[k])}));
    return {w,s,m,name,host};
  }));
  let cam=[...VIEWS.overview],drag=null;const touches=new Map();
  function draw(){
    const [x,y,z,h,p,r]=cam,sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p),dir=a=>C.Matrix4.multiplyByPointAsVector(T,a,v(0,0,0));
    for(const o of views){
      const a=o.host.clientWidth/o.host.clientHeight;if(!a)continue;const d=r*Math.max(1,1/a);
      o.s.camera.setView({destination:C.Matrix4.multiplyByPoint(T,v(x-d*sh*cp,y-d*ch*cp,z+d*sp),v(0,0,0)),orientation:{direction:dir(v(sh*cp,ch*cp,-sp)),up:dir(v(sh*sp,ch*sp,cp))}});o.s.requestRender();
    }
  }
  const zoom=f=>{cam[5]=Math.max(MIN_RANGE,Math.min(MAX_RANGE,cam[5]*f));draw()},spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  stage.addEventListener('contextmenu',e=>e.preventDefault());
  stage.addEventListener('pointerdown',e=>{if(e.target.closest('a'))return;stage.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,cam:[...cam],pan:e.shiftKey||e.button!==0,spread:touches.size===2?spread():0}});
  for(const n of ['pointerup','pointercancel'])stage.addEventListener(n,e=>{touches.delete(e.pointerId);drag=null});
  stage.addEventListener('pointermove',e=>{
    if(!drag||!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(touches.size===2){const s=spread();cam[5]=drag.cam[5];return zoom(drag.spread/s)}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,[x,y,z,h,p,r]=drag.cam;
    if(drag.pan){const k=r/Math.max(views[0].host.clientWidth,views[0].host.clientHeight)*1.15,sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p);cam=[x+k*(-dx*ch+dy*sh*sp),y+k*(dx*sh+dy*ch*sp),z+k*dy*cp,h,p,r]}
    else cam=[x,y,z,h+dx*ORBIT,Math.max(-1.5,Math.min(1.57076,p+dy*ORBIT)),r];
    draw();
  });
  stage.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(ZOOM_STEP*Math.sign(e.deltaY)))},{passive:false});
  new ResizeObserver(()=>{for(const o of views)o.w.resize();draw()}).observe(stage);
  draw();
  await Promise.all(views.map(o=>new Promise((ok,no)=>{const t0=performance.now(),off=o.s.renderError.addEventListener((s,e)=>no(e)),f=()=>{if(Object.values(o.m).every(m=>m.ready)){off();ok()}else if(performance.now()-t0>60000)no(new Error('Model loading timed out'));else{o.s.requestRender();setTimeout(f,60)}};f()})));
  return {
    view(n){cam=[...VIEWS[n]];draw()},
    layer(k,on){for(const o of views)o.m[k].show=on;draw()},
    matchHeights(on){const o=views.find(o=>o.name==='astra');o.m.astra.modelMatrix=C.Matrix4.multiplyByTranslation(T,v(0,0,on?ROAD_GAP:0),new C.Matrix4());draw()},
    resize(){for(const o of views)o.w.resize();draw()}
  };
}
