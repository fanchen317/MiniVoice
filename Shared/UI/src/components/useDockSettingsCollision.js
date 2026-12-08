import {useLayoutEffect} from 'react';
import {dockOverlapsSettings} from './dockCollision.js';
/** Content geometry owns collision; tablet/phone breakpoints do not guess it. */
export function useDockSettingsCollision(root,style){
 useLayoutEffect(()=>{
  const node=root.current,dock=node?.querySelector('.mv-wall-dock'),settings=node?.querySelector('[data-wall-control=settings]');
  if(!node||style!=='wall'||!dock||!settings)return;
  let active=true;
  node.dataset.dockGeometryReady='false';
  const measure=()=>{
   if(!active)return;
   const bounds=(dock.closest('.mv-scene')||node).getBoundingClientRect(),button=settings.getBoundingClientRect();
   const bottom=parseFloat(getComputedStyle(dock).bottom)||0;
   const settingsBottom=node.dataset.wallLocalized==='true'
    ? parseFloat(getComputedStyle(settings).getPropertyValue('--mv-chrome-settings-bottom'))
    : bottom;
   const resting={left:button.left,top:bounds.bottom-(Number.isFinite(settingsBottom)?settingsBottom:bottom)-button.height,width:button.width,height:button.height};
   // Chrome travel must not change the resting collision decision.
   const rect=dock.getBoundingClientRect();
   const collision=!dock.classList.contains('is-compact')&&dockOverlapsSettings({...rect.toJSON(),top:bounds.bottom-bottom-rect.height},resting);
   node.dataset.dockOverlap=String(collision);
  };
  // Width transitions produce ResizeObserver callbacks for intermediate frames.
  const observer=new ResizeObserver(measure);observer.observe(node);observer.observe(dock);observer.observe(settings);
   const geometry=new MutationObserver(measure);geometry.observe(node,{attributes:true,attributeFilter:['style']});
  globalThis.addEventListener('minivoice-insets',measure);measure();
  // Resolve the initial resting/raised style before enabling transitions, avoiding a startup jump.
  settings.getBoundingClientRect();node.dataset.dockGeometryReady='true';
  return()=>{active=false;observer.disconnect();geometry.disconnect();globalThis.removeEventListener('minivoice-insets',measure);delete node.dataset.dockOverlap;delete node.dataset.dockGeometryReady;};
 },[root,style]);
}
