import {loadJson} from './api.js?v=b1143800bb';
import {createScene} from './scene.js?v=b1143800bb';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const status=$('.stage-status'),card=$('.card');
try{
  const {elements}=await loadJson('model.json');
  const put=(f,v)=>{$(`[data-field=${f}]`).textContent=v||'–'};
  const view=await createScene($('.stage-view'),elements,{
    onMove(name,d){$('.hud-name').textContent=name;$('.hud-distance').textContent=`View distance · ${d.toFixed(1)} m`},
    onPick(e){
      card.hidden=!e;if(!e)return;
      $('.card-title').textContent=e.name;put('cls',e.cls);put('material',e.material);put('source',e.source);put('confidence',e.confidence);put('accuracy',typeof e.accuracy==='number'?`about ${e.accuracy} m`:e.accuracy);put('note',e.note);
    }
  });
  // one checkbox per part group, cloned from the row template in the markup
  const list=$('.part-list'),tpl=$('.part-template');
  for(const part of [...new Set(elements.map(e=>e.part))]){
    const row=tpl.content.firstElementChild.cloneNode(true),box=row.querySelector('input');row.querySelector('.part-name').textContent=part;
    row.querySelector('.part-count').textContent=elements.filter(e=>e.part===part).length;box.addEventListener('change',()=>view.showPart(part,box.checked));list.append(row);
  }
  $('.show-all').addEventListener('click',()=>{for(const b of list.querySelectorAll('input')){b.checked=true;b.dispatchEvent(new Event('change'))}});
  for(const b of all('.view-button'))b.addEventListener('click',()=>{for(const x of all('.view-button'))x.setAttribute('aria-pressed',x===b);view.view(b.dataset.view)});
  $('.zoom-in').addEventListener('click',()=>view.zoom(.8));$('.zoom-out').addEventListener('click',()=>view.zoom(1.25));$('.zoom-reset').addEventListener('click',()=>view.reset());
  for(const r of all('[name=color]'))r.addEventListener('change',()=>{view.colorBy(r.value);$('.legend').hidden=r.value!=='confidence'});
  const cut=$('.cut-slider'),max=+cut.max;
  cut.addEventListener('input',()=>{const s=+cut.value,off=s>=max;view.cutAt(off?null:s);$('.cut-value').textContent=off?'No cut':`Cut ${Math.abs(s)} m ${s<0?'north':'south'} of the bridge centre`});
  $('.card-hide').addEventListener('click',()=>{view.hideSelected();card.hidden=true});$('.card-close').addEventListener('click',()=>{view.clear();card.hidden=true});
  status.hidden=true;
  // the bridge shows first; city and water follow, and a failure only disables their switch
  for(const k of ['city','water']){
    const box=$(`.${k}-toggle`);box.addEventListener('change',()=>view.showLayer(k,box.checked));
    view.addLayer(k,box.checked).then(()=>view.showLayer(k,box.checked)).catch(err=>{console.error(err);box.checked=false;box.disabled=true;box.nextElementSibling.textContent+=' (could not be loaded)'});
  }
}catch(err){console.error(err);status.textContent='The model could not be shown. CesiumJS needs WebGL 2 and a recent browser. Turn on hardware acceleration, then reload the page.'}
