const gap = 14;
const buttonSide = 56;
const expandedDockHeight = 84;
const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

export function duoLandscapeWallBottom(width, height, center, contentWidth, settingsRight, occlusions) {
 const bottom = height - gap;
 const compactY = bottom - buttonSide;
 const settingsX = width - settingsRight - buttonSide;
 const fit = (box, horizontal) => {
  const clear = rect => !occlusions.some(region => overlaps(rect, region));
  if (clear(box)) return box;
  const candidates = occlusions.flatMap(region => [
   ...(horizontal ? [
    { ...box, x: region.x - gap - box.width },
    { ...box, x: region.x + region.width + gap },
   ] : []),
   { ...box, y: region.y - gap - box.height },
  ]);
  return candidates
   .filter(rect => rect.x >= gap && rect.x + rect.width <= width - gap && rect.y >= gap && clear(rect))
   .sort((a, b) => b.y - a.y || Math.abs(a.x - box.x) - Math.abs(b.x - box.x))[0] || box;
 };
 const dock = fit({ x: gap, y: compactY, width: buttonSide, height: buttonSide }, true);
 const settings = fit({ x: settingsX, y: compactY, width: buttonSide, height: buttonSide }, true);
 const expandedY = bottom - expandedDockHeight;
 const bottomRegions = occlusions.filter(region => region.y < bottom && region.y + region.height > expandedY);
 const sideClearance = bottomRegions.reduce((clearance, region) => {
  const edge = region.x + region.width;
  const distance = edge <= center ? center - edge : region.x >= center ? region.x - center : 0;
  return Math.min(clearance, Math.max(0, distance - gap));
 }, contentWidth / 2);
 const maxWidth = Math.min(440, contentWidth);
 const besideSettings = settings.y === compactY ? 2 * (settings.x - 12 - center) : maxWidth;
 const widthOnBottom = Math.min(maxWidth, 2 * sideClearance, besideSettings);
 // Leave enough room for five 44px controls and the track information.
 const dockWidth = widthOnBottom >= 288 ? widthOnBottom : maxWidth;
 const expanded = fit({ x: center - dockWidth / 2, y: expandedY, width: dockWidth, height: expandedDockHeight }, false);
 return { dock, settings, expanded, dockWidth };
}

// Localized system cutouts do not reserve a full-height column on the inner display.
export function duoChromeGeometry(width,height,occlusions=[],topInset=0){
 const side=56,gap=14,overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
 const fit=box=>{let r={...box};for(const o of occlusions){if(!overlap(r,o))continue;const candidates=[{...r,x:o.x-gap-side},{...r,x:o.x+o.width+gap},{...r,y:o.y-gap-side},{...r,y:o.y+o.height+gap}].filter(c=>c.x>=gap&&c.y>=topInset+gap&&c.x+side<=width-gap&&c.y+side<=height-gap&&!occlusions.some(o=>overlap(c,o)));candidates.sort((a,b)=>Math.hypot(a.x-box.x,a.y-box.y)-Math.hypot(b.x-box.x,b.y-box.y));if(candidates[0])r=candidates[0];}return r;};
 const menu=fit({x:gap,y:topInset+gap,width:side,height:side}),search=fit({x:width-gap-side,y:topInset+gap,width:side,height:side}),dock=fit({x:gap,y:height-gap-side,width:side,height:side}),settings=fit({x:width-gap-side,y:height-gap-side,width:side,height:side});
 const rowBottom=Math.min(dock.y,settings.y);dock.y=rowBottom;settings.y=rowBottom;
 const rowTop=Math.max(menu.y,search.y);menu.y=rowTop;search.y=rowTop;
 // Search and settings form one trailing column. Avoid the system cutout
 // with that column without reducing the canvas or moving the centered dock.
 const trailingX=Math.min(search.x,settings.x);
 const alignedSearch={...search,x:trailingX},alignedSettings={...settings,x:trailingX};
 if(!occlusions.some(o=>overlap(alignedSearch,o)||overlap(alignedSettings,o))){search.x=trailingX;settings.x=trailingX;}
 return {menu,search,dock,settings};
}
