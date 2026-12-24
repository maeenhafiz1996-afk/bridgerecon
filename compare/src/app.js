import {createScene} from './scene.js?v=6c48be767a';
const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)],stage=$('.stage'),status=$('.stage-status'),mix=$('.mix');
const press=(list,b)=>{for(const x of list)x.setAttribute('aria-pressed',x===b)};
try{
  const scene=await createScene(stage,{astra:$('.pane-astra .pane-view'),claude:$('.pane-claude .pane-view')});
  const views=all('.view-button'),modes=all('.mode-button');
  for(const b of views)b.addEventListener('click',()=>{press(views,b);scene.view(b.dataset.view)});
  for(const b of modes)b.addEventListener('click',()=>{press(modes,b);stage.dataset.mode=b.dataset.mode;mix.hidden=b.dataset.mode==='side';$('.swipe-line').hidden=b.dataset.mode!=='swipe';scene.resize()});
  $('.mix-slider').addEventListener('input',e=>stage.style.setProperty('--split',e.target.value));
  for(const k of ['city','water'])$(`.${k}-toggle`).addEventListener('change',e=>scene.layer(k,e.target.checked));
  $('.height-toggle').addEventListener('change',e=>scene.matchHeights(e.target.checked));
  status.hidden=true;
}catch(e){console.error(e);status.textContent='The 3D views could not start. They need WebGL 2 and hardware acceleration; reload after enabling it. The measurements below still apply.'}
