import {fileUrl,loadJson,loadCesium,LIB} from './api.js?v=163ff79eec';
// Frame: metres, x north-north-west along the bridge, y west, z height.
// --- the Astra page's views, same values (Side was added to both) except Roadway's heading (Astra 1.33; a lamp mast of this model stands there): focus x,y,z · heading · pitch · distance
export const VIEWS={'Bridge':[0,0,6,.56,.53,192],'HafenCity':[0,0,1,.24,1.02,404],'North up':[0,0,6,1.9666,1.57076,246],'Side':[0,0,8,3.392,.031,165],'Waterline':[-30,-1,5,.97,-.055,47],'Underside':[-23,-13,7.75,.77,-.32,14],'Railing':[-29,-12.5,9,.65,.20,11],'Roadway':[-12,.5,10,1.40,.23,34],'Lookout':[33,11,9.2,3.94,.48,24]};
const WIDE={'North up':.70,'Bridge':.49,'HafenCity':.58}; // extra distance on wide screens, same as Astra
// --- tunable constants
const MIN_RANGE=1.6,MAX_RANGE=695;     // camera distance limits, m
const ORBIT=.006,ZOOM_STEP=.135;       // radians per pixel, zoom per wheel notch
const RESOLUTION=1.85;                 // max rendered pixels per CSS pixel, 1-2
const CLICK_PX=5;                      // pointer travel that still counts as a click
const SHADE_GAIN=1.24;                 // brightest baked shade; must match export_viewer.py
const S0=.18;                          // bridge station s = S0 - x, m; from the data, not for tuning
export async function createScene(host,elements,{onPick,onMove}){
  const C=await loadCesium(),T=C.Matrix4.fromArray(await loadJson('placement.json')),v=(x,y,z)=>new C.Cartesian3(x,y,z);
  const css=getComputedStyle(document.documentElement),tok=n=>C.Color.fromCssColorString(css.getPropertyValue(n).trim());
  C.CreditDisplay.cesiumCredit=new C.Credit(`<a href="https://cesium.com/" target="_blank"><img alt="CesiumJS" width="105" src="${await fileUrl(LIB+'cesium-logo.png','image/png')}"></a>`,true);
  const w=new C.CesiumWidget(host,{baseLayer:false,globe:false,skyBox:false,skyAtmosphere:false,scene3DOnly:true,requestRenderMode:true,maximumRenderTimeChange:Infinity,showRenderLoopErrors:false,useBrowserRecommendedResolution:false,msaaSamples:4,contextOptions:{webgl:{alpha:false,antialias:true}}});
  const s=w.scene,canvas=s.canvas;s.screenSpaceCameraController.enableInputs=false;s.backgroundColor=tok('--sky');s.highDynamicRange=false;s.fog.enabled=false;s.camera.frustum.near=.08;w.resolutionScale=Math.min(1.45,RESOLUTION/devicePixelRatio);
  let name='Bridge',cam=[...VIEWS[name]],drag=null;const touches=new Map();
  function draw(){
    const a=host.clientWidth/host.clientHeight;if(!a)return;
    const [x,y,z,h,p,r]=cam,d=r*Math.max(1,.94/a,(WIDE[name]??0)*a),sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p),dir=q=>C.Matrix4.multiplyByPointAsVector(T,q,v(0,0,0));
    s.camera.setView({destination:C.Matrix4.multiplyByPoint(T,v(x-d*sh*cp,y-d*ch*cp,z+d*sp),v(0,0,0)),orientation:{direction:dir(v(sh*cp,ch*cp,-sp)),up:dir(v(sh*sp,ch*sp,cp))}});s.requestRender();onMove(name,d);
  }
  const zoom=f=>{cam[5]=Math.max(MIN_RANGE,Math.min(MAX_RANGE,cam[5]*f));draw()},spread=()=>{const [a,b]=[...touches.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])};
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,cam:[...cam],pan:e.shiftKey||e.button!==0,spread:touches.size===2?spread():0,click:touches.size===1&&e.button===0}});
  canvas.addEventListener('pointercancel',e=>{touches.delete(e.pointerId);drag=null});
  canvas.addEventListener('pointerup',e=>{
    const d=drag;touches.delete(e.pointerId);drag=null;
    if(!d?.click||Math.hypot(e.clientX-d.x,e.clientY-d.y)>CLICK_PX)return;
    const b=canvas.getBoundingClientRect(),hit=s.pick(new C.Cartesian2(e.clientX-b.left,e.clientY-b.top));
    selected=hit instanceof C.ModelFeature?hit.getProperty('id'):null;paint();onPick(selected===null?null:elements[selected]);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag||!touches.has(e.pointerId))return;touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(touches.size===2){cam[5]=drag.cam[5];return zoom(drag.spread/spread())}
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y,[x,y,z,h,p,r]=drag.cam;
    if(drag.pan){const k=r/Math.max(host.clientWidth,host.clientHeight)*1.14,sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p);cam=[x+k*(-dx*ch+dy*sh*sp),y+k*(dx*sh+dy*ch*sp),z+k*dy*cp,h,p,r]}
    else cam=[x,y,z,h+dx*ORBIT,Math.max(-1.56,Math.min(1.57076,p+dy*ORBIT)),r];
    draw();
  });
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(ZOOM_STEP*Math.sign(e.deltaY)))},{passive:false});
  new ResizeObserver(()=>{w.resize();draw()}).observe(host);
  const errors=[];s.renderError.addEventListener((_,e)=>errors.push(e));
  async function add(file){
    const m=await C.Model.fromGltfAsync({url:await fileUrl(`${file}.glb`,'model/gltf-binary'),modelMatrix:T,upAxis:C.Axis.Y,forwardAxis:C.Axis.X,asynchronous:false});
    m.errorEvent.addEventListener(e=>errors.push(e));s.primitives.add(m);
    const t0=performance.now();while(!m.ready){if(errors.length)throw errors[0];if(performance.now()-t0>60000)throw new Error(`${file} took too long to load`);s.requestRender();await new Promise(ok=>setTimeout(ok,50))}
    s.requestRender();return m;
  }
  draw();
  const bridge=await add('bridge'),table=bridge.featureTables[bridge.featureTableId],layers={};
  const cut=new C.ClippingPlane(v(1,0,0),0);bridge.clippingPlanes=new C.ClippingPlaneCollection({planes:[cut],enabled:false});
  // the model holds only light and shade; each part's colour is multiplied on, so shading survives every colour mode
  const conf={high:tok('--high'),medium:tok('--medium'),low:tok('--low')},pick=tok('--pick'),gain=([r,g,b])=>new C.Color(Math.min(1,r*SHADE_GAIN),Math.min(1,g*SHADE_GAIN),Math.min(1,b*SHADE_GAIN));
  const base=elements.map(e=>gain(e.color)),hidden=new Set();let mode='material',selected=null;
  function paint(){elements.forEach((e,i)=>{const f=table.getFeature(i);f.color=i===selected?pick:mode==='confidence'?conf[e.confidence]:base[i];f.show=!hidden.has(i)});s.requestRender()}
  paint();
  return {
    view(n){name=n;cam=[...VIEWS[n]];draw()},reset(){cam=[...VIEWS[name]];draw()},zoom,
    showPart(part,on){elements.forEach((e,i)=>{if(e.part===part)on?hidden.delete(i):hidden.add(i)});paint()},
    hideSelected(){if(selected!==null){hidden.add(selected);selected=null;paint()}},
    clear(){selected=null;paint()},
    colorBy(m){mode=m;paint()},
    // keeps the bridge north of station at (m from the centre, south positive); null removes the cut
    cutAt(at){bridge.clippingPlanes.enabled=at!==null;if(at!==null)cut.distance=at-S0;s.requestRender()},
    async addLayer(k,on){layers[k]=await add(k);layers[k].show=on;s.requestRender()},
    showLayer(k,on){if(layers[k])layers[k].show=on;s.requestRender()}
  };
}
