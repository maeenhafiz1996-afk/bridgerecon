// The only link to the model. Shape: {elements:[{name,cls,part,material,color:[r,g,b],source,confidence,accuracy,note,v,f}]}
// v = base64 Float32 x,y,z in the bridge frame (s along the bridge, t across to the east, z = DHHN2016 height); f = base64 Uint32 triangles.
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
export async function loadModel(){
  const inline=document.getElementById('model-data');
  const m=inline?JSON.parse(inline.textContent):await fetch('./model.json').then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
  for(const e of m.elements){e.v=new Float32Array(bytes(e.v));e.f=new Uint32Array(bytes(e.f))}
  return m;
}
