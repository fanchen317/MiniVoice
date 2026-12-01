export const DEFAULT_WALL_SCALE=1;
export const initialWallCamera=value=>({x:Number.isFinite(value?.x)?value.x:12,y:Number.isFinite(value?.y)?value.y:80,scale:Number.isFinite(value?.scale)&&value.scale>0?clampZoom(value.scale):DEFAULT_WALL_SCALE});
export const clampZoom=value=>Math.max(.6,Math.min(1.2,Number.isFinite(value)?value:1));
export function mobileWallViewport(width,height,insets={},layout={}){
 const safe={top:insets.top||0,bottom:insets.bottom||0,left:insets.left||0,right:insets.right||0};
 const w=Math.max(1,width-safe.left-safe.right),h=Math.max(1,height-safe.top-safe.bottom),landscape=width>height;
 const dockWidth=Math.min(440,landscape?Math.min(height-28,w*.48):w-28);
 // iOS centers within the active physical region and reserves separate rows
 // for toolbar and expanded playback; Android retains its leading dock layout.
 const left=layout.centered?Math.max(safe.left,layout.regionLeft||0):landscape?safe.left+16+dockWidth+16:safe.left;
 const right=layout.centered?Math.min(width-safe.right,layout.regionRight||width):landscape?width-safe.right-14-56-16:width-safe.right;
 const available=Math.max(120,right-left);
 const compactCenteredLandscape=layout.centered&&landscape&&h<460;
 const top=layout.regionTop>0?layout.regionTop:safe.top+(compactCenteredLandscape?58:layout.centered?80:landscape?12:80),bottom=layout.regionBottom>0?layout.regionBottom:height-safe.bottom-(compactCenteredLandscape?72:layout.centered?114:landscape?12:114);
 // 120% is the largest square in the usable region; grid gaps belong
 // between posters, not between the focused square and the viewport edges.
 const rawSide=Math.max(120,Math.min(available,Math.max(120,bottom-top)));
 const side=layout.maxSide>0?Math.min(rawSide,layout.maxSide):rawSide;
 let y=(top+bottom)/2;
 if(layout.minCardTop>0&&y-side/2<layout.minCardTop)y=Math.min(bottom-side/2,layout.minCardTop+side/2);
 return {width,height,safe,landscape,dockWidth,side,x:(left+right)/2,y};
}
export function wallCardMetrics(width,height,expanded=false,compact=false){
 const padding=expanded?22:Math.max(10,Math.min(18,width*.045)),header=compact?50:82,footer=compact?44:84;
 const lyricHeight=Math.max(0,height-padding*2-header-footer-12),font=expanded?Math.min(26,Math.max(18,width*.045)):compact?12:Math.max(13,Math.min(19,width*.05));
 const count=lyricHeight>=font*6.25+20?5:3;
 return {padding,header,footer,lyricHeight,font,count,compact};
}
export function lyricWindow(lines,index,count=5){
 if(!lines.length)return {first:0,active:-1,lines:[]};index=Math.max(0,Math.min(lines.length-1,index));const first=Math.max(0,Math.min(index-Math.floor(count/2),lines.length-count));return {first,active:index,lines:lines.slice(first,first+count)};
}
export function mixRect(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,width:a.width+(b.width-a.width)*t,height:a.height+(b.height-a.height)*t};}
