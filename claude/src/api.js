// The only link to the data.
// model.json: {elements:[{name,cls,part,material,color:[r,g,b] 0-1 sRGB,source,confidence,accuracy,note}]}; an element's index is its feature id in bridge.glb.
// *.glb: x north-north-west along the bridge, height up; placement.json: 4x4 matrix from that frame to the globe.
// The single-file version carries every file gzipped in <script id="data-NAME">.
// build_site.py loads this file as api.js?v=…; the data files get the same version, so a browser never mixes old and new files
const VERSION=new URL(import.meta.url).search;
const inline=name=>document.getElementById(`data-${name}`);
export async function fileUrl(path,mime='application/octet-stream'){
  const el=inline(path.split('/').pop());if(!el)return path+VERSION;
  const raw=Uint8Array.from(atob(el.textContent),c=>c.charCodeAt(0));
  const file=new Blob([await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()],{type:mime});
  // Cesium's credit line strips blob: addresses, so images become data: addresses
  if(mime.startsWith('image/'))return new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(file)});
  return URL.createObjectURL(file);
}
export async function loadJson(path){const r=await fetch(await fileUrl(path));if(!r.ok)throw new Error(`${path}: ${r.status}`);return r.json()}
// lib is where Cesium.js, its licence and logo lie; index.html may point elsewhere with <meta name="cesium-lib">
export const LIB=document.querySelector('meta[name=cesium-lib]')?.content??'lib/';
export async function loadCesium(){
  window.CESIUM_BASE_URL=LIB;const s=document.createElement('script');s.src=await fileUrl(LIB+'Cesium.js','text/javascript');
  await new Promise((ok,no)=>{s.onload=ok;s.onerror=()=>no(new Error('CesiumJS did not load'));document.head.append(s)});return window.Cesium;
}
