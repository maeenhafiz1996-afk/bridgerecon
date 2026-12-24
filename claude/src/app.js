import {loadModel,loadScenery} from './api.js';
import {createScene} from './scene.js';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const status=$('.stage-status'),card=$('.card');
try{
  const model=await loadModel();
  const put=(f,v)=>{const d=$(`[data-field=${f}]`);d.textContent=v||'–'};
  const view=createScene($('.stage-canvas'),model,e=>{
    card.hidden=!e;if(!e)return;
    $('.card-title').textContent=e.name;put('cls',e.cls);put('material',e.material);put('source',e.source);put('confidence',e.confidence);put('accuracy',typeof e.accuracy==='number'?`about ${e.accuracy} m`:e.accuracy);put('note',e.note);
  });
  // one checkbox per part group, cloned from the row template in the markup
  const list=$('.part-list'),tpl=$('.part-template');
  for(const part of [...new Set(model.elements.map(e=>e.part))]){
    const row=tpl.content.firstElementChild.cloneNode(true),box=row.querySelector('input');row.querySelector('.part-name').textContent=part;
    row.querySelector('.part-count').textContent=model.elements.filter(e=>e.part===part).length;box.addEventListener('change',()=>view.showPart(part,box.checked));list.append(row);
  }
  const boxes=()=>[...list.querySelectorAll('input')];
  $('.show-all').addEventListener('click',()=>{for(const b of boxes()){b.checked=true;b.dispatchEvent(new Event('change'))}});
  const go=(b,jump)=>{for(const x of all('.view-button'))x.setAttribute('aria-pressed',x===b);view.view(b.dataset.view,jump)};
  for(const b of all('.view-button'))b.addEventListener('click',()=>go(b));
  for(const r of all('[name=color]'))r.addEventListener('change',()=>{view.colorBy(r.value);$('.legend').hidden=r.value!=='confidence'});
  const cut=$('.cut-slider'),max=+cut.max;
  cut.addEventListener('input',()=>{const s=+cut.value,off=s>=max;view.cutAt(off?1e4:s);$('.cut-value').textContent=off?'No cut':`Cut ${Math.abs(s)} m ${s<0?'north':'south'} of the bridge centre`});
  $('.edge-toggle').addEventListener('change',e=>view.edges(e.target.checked));
  $('.card-hide').addEventListener('click',()=>{view.hideSelected();card.hidden=true});$('.card-close').addEventListener('click',()=>{view.clear();card.hidden=true});
  go($('.view-button'),true);status.hidden=true;
  // the bridge shows first; city and water follow, and a failure only disables their switch
  for(const name of ['city','water']){
    const box=$(`.${name}-toggle`);box.addEventListener('change',()=>view.showScenery(name,box.checked));
    loadScenery(name).then(b=>view.addScenery(name,b,box.checked)).catch(err=>{console.error(err);box.checked=false;box.disabled=true;box.nextElementSibling.textContent+=' (could not be loaded)'});
  }
}catch(err){console.error(err);status.textContent='The model could not be shown. Check that the browser supports WebGL, then reload the page.'}
