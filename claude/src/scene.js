import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// --- tunable constants
const FOV=42;              // camera angle in degrees, 30-60
const FIT_ASPECT=1.75;     // below this width:height ratio the camera steps back, 1.3-2.2
const FLY_MS=700;          // camera move duration, 0-1500
const EDGE_ANGLE=22;       // crease angle that draws an edge, 10-40 degrees
const EDGE_OPACITY=.38;    // 0-1
const EDGE_LIFT=.1;       // pushes faces behind their edges, 0-.3; higher lets hidden edges show through
const FAR=4000;            // how far the camera sees, m; the water reaches 1500 m out, 1500-6000
const SCENERY_X=.18, SCENERY_Z=.08; // where the Astra scene's origin lies in this scene, m; measured, not for tuning
const SUN=2.3, SKY=1.7;    // light strength, 0.5-4
const CLICK_PX=5;          // pointer travel that still counts as a click
// bridge frame (s,t,z) -> three.js (x,y up,z)
const P=(s,t,z)=>new THREE.Vector3(s,z,-t);
export const VIEWS={overview:[P(-95,-105,52),P(-10,0,3)],side:[P(-32,-125,12),P(0,0,8)],underside:[P(6,-30,2.6),P(34,1,6.2)],pier:[P(12,-34,8.5),P(38,0,4.5)],steps:[P(-12,-24,18),P(-46,-9.5,9.3)],top:[P(-.1,-1,205),P(0,0,8)]};
export function createScene(canvas,model,onPick){
  const css=getComputedStyle(document.documentElement),tok=n=>new THREE.Color(css.getPropertyValue(n).trim());
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.localClippingEnabled=true;renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  const scene=new THREE.Scene();scene.background=tok('--bg');
  const camera=new THREE.PerspectiveCamera(FOV,1,1,FAR),controls=new OrbitControls(camera,canvas);controls.maxDistance=600;controls.minDistance=2;
  scene.add(new THREE.HemisphereLight('#ffffff','#8d8a80',SKY));const sun=new THREE.DirectionalLight('#fff6e6',SUN);sun.position.copy(P(-60,-90,120));scene.add(sun);
  const cut=new THREE.Plane(new THREE.Vector3(-1,0,0),1e4),conf={high:tok('--high'),medium:tok('--medium'),low:tok('--low')},accent=tok('--accent');
  const edgeMat=new THREE.LineBasicMaterial({color:'#1c252c',transparent:true,opacity:EDGE_OPACITY,clippingPlanes:[cut]});
  const meshes=model.elements.map(e=>{
    const p=new Float32Array(e.v.length);for(let i=0;i<p.length;i+=3){p[i]=e.v[i];p[i+1]=e.v[i+2];p[i+2]=-e.v[i+1]}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(e.f,1));
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(g,EDGE_ANGLE),edgeMat);g=g.toNonIndexed();g.computeVertexNormals();
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({side:THREE.DoubleSide,clippingPlanes:[cut],polygonOffset:true,polygonOffsetFactor:EDGE_LIFT,polygonOffsetUnits:1}));
    m.userData={e,edges,base:new THREE.Color().setRGB(...e.color,THREE.SRGBColorSpace)};edges.raycast=()=>{};m.add(edges);scene.add(m);return m;
  });
  // city and water: glTF in the Astra frame, which is this frame turned by 180 degrees
  const scenery={},solid=[];
  let mode='material',selected=null,queued=false,fly=0;
  const draw=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;renderer.render(scene,camera)})}};
  const paint=()=>{for(const m of meshes)m.material.color.copy(m===selected?accent:mode==='confidence'?conf[m.userData.e.confidence]:m.userData.base);draw()};
  controls.addEventListener('change',draw);controls.addEventListener('start',()=>{fly++});
  new ResizeObserver(()=>{const w=canvas.parentElement.clientWidth,h=canvas.parentElement.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)}).observe(canvas.parentElement);
  const ray=new THREE.Raycaster();let down=null;
  canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  canvas.addEventListener('pointerup',e=>{
    if(!down||e.button||Math.hypot(e.clientX-down[0],e.clientY-down[1])>CLICK_PX)return;
    const b=canvas.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);
    const h=ray.intersectObjects([...meshes.filter(m=>m.visible),...(scenery.city?.visible?solid:[])],false).find(h=>solid.includes(h.object)||cut.distanceToPoint(h.point)>=0);selected=h&&!solid.includes(h.object)?h.object:null;paint();onPick(selected?.userData.e??null);
  });
  const api={
    view(name,jump=false){
      const [to,at]=VIEWS[name],k=Math.max(1,FIT_ASPECT/camera.aspect),end=at.clone().add(to.clone().sub(at).multiplyScalar(name==='steps'||name==='underside'?1:k)),a=camera.position.clone(),b=controls.target.clone(),id=++fly,t0=performance.now();
      const set=u=>{camera.position.lerpVectors(a,end,u);controls.target.lerpVectors(b,at,u);controls.update();draw()};
      if(jump||matchMedia('(prefers-reduced-motion: reduce)').matches)return set(1);
      const step=()=>{if(id!==fly)return;const x=Math.min(1,(performance.now()-t0)/FLY_MS);set(x*x*(3-2*x));if(x<1)requestAnimationFrame(step)};step();
    },
    showPart(part,on){for(const m of meshes)if(m.userData.e.part===part)m.visible=on;draw()},
    hideSelected(){if(selected){selected.visible=false;selected=null;paint()}},
    clear(){selected=null;paint()},
    colorBy(m){mode=m;paint()},
    cutAt(s){cut.constant=s;draw()},
    edges(on){for(const m of meshes)m.userData.edges.visible=on;draw()},
    async addScenery(name,bytes,on){
      const g=(await new GLTFLoader().parseAsync(bytes,'')).scene;g.rotation.y=Math.PI;g.position.set(SCENERY_X,0,SCENERY_Z);g.visible=on;
      if(name==='city')g.traverse(o=>{if(o.isMesh)solid.push(o)});scenery[name]=g;scene.add(g);draw();
    },
    showScenery(name,on){if(scenery[name])scenery[name].visible=on;draw()}
  };
  paint();return api;
}
