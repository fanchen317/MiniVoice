import {useArtworkIndexing} from './useArtworkIndexing.js';
import {mobileArtworkCandidate} from './artworkIndexing.js';
import {analyzeArtworkSubjects} from './artworkSubjectDetector.js';
import {useFoldPresentation} from './components/useFoldPresentation.js';
import TableIdle from './components/TableIdle.jsx';
import './components/foldMotion.css';
import {duoChromeGeometry} from './components/duoChromeGeometry.js';
import {duoCatalogLayout,landscapePlayerMetrics,duoWallFocusRegion} from './components/duoCatalogLayout.js';
import {ArtworkModeScope,ArtworkBlur} from './components/ArtworkModeButton.jsx';
import ArtworkFramingOptions from './components/ArtworkFramingOptions.jsx';
import {normalizeArtworkFraming,updateArtworkAnchor} from './components/artworkFraming.js';
import {startSnapshotPolling} from './hostPolling.js';
import {samplePlaybackClock,playbackTime} from './components/playbackClock.js';
import {createLyricTimeline,lyricTimelineIndex} from './components/lyricTimeline.js';
import {useWallChromeMotion} from './useWallChromeMotion.js';
import {useDockSettingsCollision} from './components/useDockSettingsCollision.js';
import {displayLine,normalizeLyrics,regularLyricMetrics} from './components/lyricPresentation.js';
import {clearLyricSweep,paintLyricSweep,lyricSweepDelay} from './components/lyricSweep.js';
import {FeedbackContext} from './components/FeedbackContext.jsx';
import DrawerLayer from './components/DrawerLayer.jsx';
import ScanStatus from './components/ScanStatus.jsx';
import SearchControl from './components/SearchControl.jsx';
import ActionButton from './components/ActionButton.jsx';
import {transitionStyle} from './styleTransition.js';
import DrawerMaterial from './DrawerMaterial.jsx';
import WallDrawerBackdrop from './WallDrawerBackdrop.jsx';
import {useLongPress} from './components/useLongPress.js';
import Slider from './components/Slider.jsx';
import ScrollRail from './components/ScrollRail.jsx';
import './components/foundation.css';
import {Button,Icon} from './components/PlayerControls.jsx';
import WallPlayer from './WallPlayer.jsx';
import WallDock from './WallDock.jsx';
import {usePresentation} from './components/usePresentation.js';
import React,{useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {platformAdapter} from './platform.js';
import {createWorkspaceController,stableSnapshot,playlistPageActions} from './state.js';
import {catalogFor,sections} from './catalog.js';
import Wall from './Wall.jsx';
import Modal from './Modal.jsx';
import Artwork from './Artwork.jsx';
import CollectionDialogs from './CollectionDialogs.jsx';
import MobileSettings from './MobileSettings.jsx';
import './player.css';
import './wall.css';
import './components/materials.css';
import './mobileSurfaces.css';
import './mobilePlayer.css';
const EMPTY_LYRICS=[];
const pageKey=(section,group='')=>`${section}\n${group}`;
const ms=value=>`${Math.floor(Math.max(0,value||0)/60000)}:${String(Math.floor(Math.max(0,value||0)/1000)%60).padStart(2,'0')}`;
export function GlassPanel({children,className='',...props}){return <section className={`mv-glass ${className}`} {...props}>{children}</section>;}
function flyArtwork(event){if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;const source=event?.target?.closest('.mv-song,.mv-wall-card')?.querySelector('img'),destination=document.querySelector('.mv-dock .mv-now>img,.mv-dock .mv-now>.mv-small-art,.mv-dock .mv-now>.mv-art-fallback');if(!source||!destination)return;const a=source.getBoundingClientRect(),b=destination.getBoundingClientRect(),image=source.cloneNode();image.className='mv-flight';Object.assign(image.style,{position:'fixed',left:`${a.left}px`,top:`${a.top}px`,width:`${a.width}px`,height:`${a.height}px`});document.body.append(image);image.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px) scale(${b.width/a.width})`,opacity:.2}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'}).finished.catch(()=>{}).finally(()=>image.remove());}
export default function PortablePlayer({adapter:provided}){
 const root=useRef(null),wall=useRef(null),settingsButton=useRef(null),searchSurface=useRef(null),styleSwitching=useRef(false),styleIntent=useRef(null),wallExpansionIntent=useRef(0),wallExpansionContext=useRef(null);
 const [styleBusy,setStyleBusy]=useState(false);
 const [scaleRevision,setScaleRevision]=useState(0);
 const changeWallScale=value=>{const next=Math.max(.6,Math.min(1.2,value));setWallScale(next);setScaleRevision(revision=>revision+1);wall.current?.zoomTo(next/1.2);};
 const [wallScale,setWallScale]=useState(1),[dockCompact,setDockCompact]=useState(false);
 const adapter=useMemo(()=>provided||platformAdapter(),[provided]),controller=useMemo(()=>createWorkspaceController(adapter),[adapter]);
 usePresentation(root,adapter.presentation);
 const [ready,setReady]=useState(false),[snapshot,setSnapshot]=useState({songs:[],position:0,playing:false}),[workspace,setWorkspace]=useState({version:1,pages:{}}),[drawer,setDrawer]=useState(false),[modal,setModal]=useState(null),[error,setError]=useState(''),[search,setSearch]=useState(false),[parsedLyrics,setParsedLyrics]=useState({id:null,raw:null,lines:[]}),[frame,setFrame]=useState({index:-1,characters:0}),[location,setLocation]=useState(0),[wallLocationId,setWallLocationId]=useState(null),[playlistName,setPlaylistName]=useState(''),[manager,setManager]=useState(null),[selecting,setSelecting]=useState(false),[selected,setSelected]=useState([]);
 const nativeNavigation=useRef(0),themeRevision=useRef(0),locatedList=useRef(0);
 const [themeOverride,setThemeOverride]=useState(null);
 const [systemDark,setSystemDark]=useState(()=>matchMedia('(prefers-color-scheme:dark)').matches);
 useEffect(()=>{const media=matchMedia('(prefers-color-scheme:dark)'),changed=()=>setSystemDark(media.matches);media.addEventListener('change',changed);return()=>media.removeEventListener('change',changed);},[]);
 const songIndex=useMemo(()=>new Map(snapshot.songs.map(song=>[song.id,song])),[snapshot.songs]);
 const artworkCandidates=useMemo(()=>snapshot.songs.map(song=>mobileArtworkCandidate(song,adapter.name)).filter(Boolean),[snapshot.songs,adapter.name]);
 useArtworkIndexing(artworkCandidates);
 const section=workspace.section||'音乐库',group=workspace.group||'',key=pageKey(section,group),page=workspace.pages?.[key]||{},appearance=workspace.pages?.appearance||{},style=appearance.style||snapshot.style||'library',theme=(themeOverride??appearance.theme??snapshot.theme??'system')==='system'?((snapshot.systemDark??systemDark)?'dark':'light'):(themeOverride??appearance.theme??snapshot.theme??'light'),query=page.query||'',current=songIndex.get(snapshot.current)||null;
 useDockSettingsCollision(root,style);
 // Fill the document's exposed backing during host rotation, before paint.
 useLayoutEffect(()=>{if(!ready||!root.current)return;const canvas=getComputedStyle(root.current).getPropertyValue('--bg').trim();document.documentElement.style.setProperty('--mv-canvas-bg',canvas);},[style,theme,ready]);
 const favorites=useMemo(()=>new Set(snapshot.favorites||[]),[snapshot.favorites]),playlist=(snapshot.playlists||[]).find(p=>'歌单:'+p.id===section),heading=group||playlist?.name||section;
 const listing=useMemo(()=>catalogFor(snapshot,section,group,query,page.sort||'title',page.descending),[snapshot.songs,snapshot.favorites,snapshot.recent,snapshot.playlists,section,group,query,page.sort,page.descending]);
 const sidebarSongs=useMemo(()=>catalogFor(snapshot,section==='最近播放'?'最近播放':'音乐库','',query,page.sort||'title',page.descending).items,[snapshot.songs,snapshot.recent,section,query,page.sort,page.descending]);
 const lyrics=parsedLyrics.id===snapshot.current&&parsedLyrics.raw===snapshot.rawLyrics?parsedLyrics.lines:EMPTY_LYRICS;
 const artworkFraming=useMemo(()=>normalizeArtworkFraming(appearance.artworkFraming),[appearance.artworkFraming]);
 const saveArtworkAnchor=(identity,anchor)=>reduce(state=>({type:'page',key:'appearance',patch:{artworkFraming:updateArtworkAnchor(state.pages?.appearance?.artworkFraming,identity,anchor)}})).catch(report);
 const showTranslation=appearance.translation!==false,displayLyrics=useMemo(()=>showTranslation?lyrics:lyrics.map(line=>({...line,translation:''})),[lyrics,showTranslation]);
 const [insetsState,setInsetsState]=useState(()=>({fold:globalThis.miniVoiceFold||{top:0,bottom:0},revision:0}));
 const fold=insetsState.fold,insetsRevision=insetsState.revision;
 useLayoutEffect(()=>{const sync=()=>setInsetsState(prev=>({fold:globalThis.miniVoiceFold||{top:0,bottom:0},revision:prev.revision+1}));globalThis.addEventListener('minivoice-insets',sync);sync();return()=>globalThis.removeEventListener('minivoice-insets',sync);},[]);
 const targetTableMode=adapter.name==='iOS'&&fold.top>0&&fold.bottom>=fold.top;
 const animateFold=adapter.name==='iOS'&&style==='wall'&&!(fold.left>0)&&(root.current?.clientWidth||innerWidth)<(root.current?.clientHeight||innerHeight);
 const foldPresentation=useFoldPresentation(root,targetTableMode,animateFold),tableMode=foldPresentation.active;
 const [tablePreviewId,setTablePreviewId]=useState(null);
 const foldMid=targetTableMode?(fold.top+fold.bottom)/2:0;
 const tableCanvas=useRef({height:foldMid,contentHeight:fold.top});
 if(targetTableMode)tableCanvas.current={height:foldMid,contentHeight:fold.top};
 const bookMode=adapter.name==='iOS'&&fold.left>0;
 const [regionLandscape,setRegionLandscape]=useState(()=>innerWidth>innerHeight-foldMid);
 const [viewportBox,setViewportBox]=useState(()=>({width:innerWidth,height:innerHeight}));
 useLayoutEffect(()=>{const node=root.current;if(!node)return;const measure=()=>{setRegionLandscape(node.clientWidth>node.clientHeight-foldMid);setViewportBox(prev=>prev.width===node.clientWidth&&prev.height===node.clientHeight?prev:{width:node.clientWidth,height:node.clientHeight});};const observer=new ResizeObserver(measure);observer.observe(node);measure();return()=>observer.disconnect();},[foldMid]);
 const canExpandLyrics=style!=='wall'&&!(adapter.name==='iOS'&&(regionLandscape||bookMode||tableMode));
 const player=style==='wall'?Boolean(page.wallOpen??page.player):style==='simple'?!page.catalog:Boolean(page.player),expanded=style==='wall'?Boolean(page.wallExpanded):Boolean(canExpandLyrics&&page.lyrics),blocked=drawer||Boolean(modal)||Boolean(manager);
 wallExpansionContext.current={key,style,player,expanded,blocked,focusId:page.wallFocus||snapshot.current,playingId:snapshot.current};
 function cancelWallExpansion(){wallExpansionIntent.current++;wall.current?.cancelExpansion?.();}
 useLayoutEffect(()=>{cancelWallExpansion();return cancelWallExpansion;},[key,style,player,expanded,blocked,page.wallFocus,snapshot.current]);
 useLayoutEffect(()=>{cancelWallExpansion();if(!tableMode||style!=='wall')setTablePreviewId(null);},[targetTableMode,tableMode,key,style]);
 const isDuo=Boolean(fold.duo||tableMode||bookMode);
 const localizedCatalog=adapter.name==='iOS'&&isDuo;
 const foldGap=targetTableMode?(fold.bottom-fold.top)/2:0;
 const catalogLayout=useMemo(()=>{
  if(!localizedCatalog)return null;
  const s=getComputedStyle(document.documentElement);
  const safe={top:parseFloat(s.getPropertyValue('--mv-safe-top'))||0,bottom:parseFloat(s.getPropertyValue('--mv-safe-bottom'))||0,left:parseFloat(s.getPropertyValue('--mv-safe-left'))||0,right:parseFloat(s.getPropertyValue('--mv-safe-right'))||0};
  return duoCatalogLayout(viewportBox.width,viewportBox.height,safe,globalThis.miniVoiceOcclusions||[],{tableMode,foldMid,foldGap,foldLeft:fold.left||0});
 },[localizedCatalog,viewportBox.width,viewportBox.height,fold,insetsRevision,tableMode,foldMid,foldGap]);
 const iosBarLandscapeStyle=useMemo(()=>{
  if(adapter.name!=='iOS'||style==='wall'||isDuo||!regionLandscape)return null;
  const s=getComputedStyle(document.documentElement);
  const safeLeft=parseFloat(s.getPropertyValue('--mv-safe-left'))||0,safeRight=parseFloat(s.getPropertyValue('--mv-safe-right'))||0,safeTop=parseFloat(s.getPropertyValue('--mv-safe-top'))||0,safeBottom=parseFloat(s.getPropertyValue('--mv-safe-bottom'))||0;
  const padTop=Math.max(10,safeTop),padBottom=Math.max(12,safeBottom),usableW=Math.max(1,viewportBox.width-safeLeft-safeRight-32),bodyH=Math.max(1,viewportBox.height-padTop-48-10-padBottom);
  const lp=landscapePlayerMetrics(usableW,bodyH);
  return {'--mv-lp-left':`${lp.leftWidth}px`,'--mv-lp-cover':`${lp.coverSize}px`,'--mv-lp-gap':`${lp.columnGap}px`,'--mv-lp-top-gap':'10px'};
 },[adapter.name,style,isDuo,regionLandscape,viewportBox.width,viewportBox.height,insetsRevision]);
 const localizedWall=adapter.name==='iOS'&&style==='wall'&&isDuo;
 const chromeWidth=viewportBox.width,chromeHeight=viewportBox.height-foldMid;
 const chrome=localizedWall?duoChromeGeometry(chromeWidth,chromeHeight,(globalThis.miniVoiceOcclusions||[]).map(o=>({...o,y:o.y-foldMid})),foldGap):null;
 const catalogStyle=catalogLayout?{'--mv-duo-pad-top':`${catalogLayout.paddingTop}px`,'--mv-duo-pad-bottom':`${catalogLayout.paddingBottom}px`,'--mv-duo-pad-left':`${catalogLayout.paddingLeft}px`,'--mv-duo-pad-right':`${catalogLayout.paddingRight}px`,'--mv-duo-toolbar-left':`${catalogLayout.toolbarLeft}px`,'--mv-duo-toolbar-right':`${catalogLayout.toolbarRight}px`,'--mv-duo-toolbar-gap':`${catalogLayout.toolbarGap}px`,'--mv-duo-body-top-left':`${catalogLayout.bodyTopLeft}px`,'--mv-duo-body-top-right':`${catalogLayout.bodyTopRight}px`,'--mv-duo-rail-top':`${catalogLayout.lyricRailTop}px`,'--mv-drawer-safe-top':`${catalogLayout.drawerSafeTop}px`,'--mv-drawer-safe-left':`${catalogLayout.drawerSafeLeft}px`,'--mv-drawer-safe-right':`${catalogLayout.drawerSafeRight}px`,'--mv-drawer-pad-y':`${catalogLayout.drawerPadY}px`,'--mv-duo-modal-top':`${catalogLayout.modalSafeTop}px`,'--mv-lp-left':`${catalogLayout.lpLeft}px`,'--mv-lp-cover':`${catalogLayout.lpCover}px`,'--mv-lp-gap':`${catalogLayout.lpGap}px`,'--mv-lp-top-gap':`${catalogLayout.toolbarGap}px`}:(iosBarLandscapeStyle||{});
 // Music wall shares the catalog styles' menu/search/sidebar geometry and aligns
 // its focused card & expanded dock center with those actual bounds on every Duo posture.
 const wallOcclusions=localizedWall?(globalThis.miniVoiceOcclusions||[]).map(o=>({...o,y:o.y-foldMid})):[];
 const wallRegion=chrome&&catalogLayout?duoWallFocusRegion(chromeWidth,chromeHeight,catalogLayout,chrome,{tableMode,foldGap,occlusions:wallOcclusions}):null;
 const wallCatalogAlignment=wallRegion?{'--mv-chrome-btn':`${wallRegion.wallBtn}px`,'--mv-chrome-menu-left':`${wallRegion.menuLeft}px`,'--mv-chrome-menu-top':`${wallRegion.menuTop}px`,'--mv-chrome-search-right':`${wallRegion.searchRight}px`,'--mv-chrome-search-top':`${wallRegion.menuTop}px`,'--mv-chrome-settings-right':`${wallRegion.settingsRight}px`,'--mv-chrome-settings-bottom':`${wallRegion.settingsBottomGap}px`,'--mv-chrome-dock-left':`${wallRegion.dockLeft}px`,'--mv-chrome-dock-bottom':`${wallRegion.dockBottomGap}px`,'--mv-chrome-expanded-bottom':wallRegion.expandedBottomGap===wallRegion.dockBottomGap?undefined:`${wallRegion.expandedBottomGap}px`,'--mv-focus-max-side':`${wallRegion.maxSide}px`,'--mv-content-left':`${wallRegion.contentLeft}px`,'--mv-content-right':`${wallRegion.contentRight}px`,'--mv-content-top':`${wallRegion.contentTop}px`,'--mv-content-bottom':`${wallRegion.contentBottom}px`,'--mv-content-min-top':`${wallRegion.minCardTop}px`,'--mv-dock-content-center':`${wallRegion.dockCenter}px`,'--mv-dock-content-width':`${wallRegion.dockWidth}px`,'--mv-drawer-pad-y':`${catalogLayout.drawerPadY}px`,'--mv-drawer-safe-left':`${catalogLayout.drawerSafeLeft}px`,'--mv-drawer-safe-right':`${catalogLayout.drawerSafeRight}px`}:{};
 const chromeStyle=chrome?{'--mv-content-left':`${chrome.menu.x}px`,'--mv-content-right':`${chrome.search.x+56}px`,'--mv-dock-content-center':`${(chrome.menu.x+chrome.search.x+56)/2}px`,'--mv-dock-content-width':`${Math.max(1,chrome.search.x+56-chrome.menu.x)}px`,'--mv-safe-left':'0px','--mv-safe-right':'0px','--mv-chrome-safe-top':`${chrome.menu.y-14}px`,'--mv-chrome-safe-bottom':`${chromeHeight-chrome.dock.y-70}px`,'--mv-safe-top':'var(--mv-chrome-safe-top)','--mv-safe-bottom':'var(--mv-chrome-safe-bottom)','--mv-chrome-menu-left':`${chrome.menu.x}px`,'--mv-chrome-menu-top':`${chrome.menu.y}px`,'--mv-chrome-search-right':`${chromeWidth-chrome.search.x-56}px`,'--mv-chrome-search-top':`${chrome.search.y}px`,'--mv-chrome-dock-left':`${chrome.dock.x}px`,'--mv-chrome-dock-bottom':`${chromeHeight-chrome.dock.y-56}px`,'--mv-chrome-settings-right':`${chromeWidth-chrome.settings.x-56}px`,'--mv-chrome-settings-bottom':`${chromeHeight-chrome.settings.y-56}px`,...wallCatalogAlignment}:catalogStyle;
 const wallChrome=useWallChromeMotion(style==='wall'&&expanded&&!tableMode);

 const iosCatalogDrawer = adapter.name === 'iOS' && style !== 'wall';
 const report=err=>setError(err.message||String(err));
 const reduce=action=>controller.reduce(action).then(next=>{setWorkspace(next);return next;});
 const patch=(name,value)=>reduce({type:'page',key:name,patch:value});
 useEffect(()=>{if(targetTableMode&&style==='wall'&&expanded)patch(key,{wallExpanded:false}).catch(report);},[targetTableMode,style,key,expanded]);
 async function toggleWallExpansion(){
  const request=++wallExpansionIntent.current,target=wallExpansionContext.current,surface=wall.current;
  try{
   if(tableMode&&tablePreviewId===target.focusId){setTablePreviewId(null);return;}
   if(!tableMode&&target.expanded){surface?.cancelExpansion?.();await patch(target.key,{wallExpanded:false});return;}
   if(target.style!=='wall'||!target.player||target.blocked||!surface||!(await surface.prepareExpansion()))return;
   const latest=wallExpansionContext.current;
   if(request!==wallExpansionIntent.current||surface!==wall.current||latest.key!==target.key||latest.style!=='wall'||!latest.player||latest.expanded||latest.blocked||latest.focusId!==target.focusId||latest.playingId!==target.playingId)return;
   if(tableMode)setTablePreviewId(target.focusId);else{setSearch(false);await patch(target.key,{wallExpanded:true});}
  }catch(error){if(request===wallExpansionIntent.current)report(error);}
 }
 async function changeAppearance(value){cancelWallExpansion();const revision=++themeRevision.current;if(value.theme)setThemeOverride(value.theme);try{if(value.style==='simple'&&style!=='simple')await patch(key,{catalog:false,player:true,lyrics:false});await patch('appearance',value);}catch(error){report(error);}finally{if(revision===themeRevision.current)setThemeOverride(null);}}
 async function refresh(){const value=await adapter.snapshot();setSnapshot(previous=>stableSnapshot(previous,value));return value;}
 async function skipTrack(delta){cancelWallExpansion();await adapter.skip(delta);await refresh();}
 function action(name,payload={}){return adapter.action(name,payload).then(refresh).catch(report);}
 useEffect(()=>{let cancelled=false,readReady=false,snapshotReady=false,pollError='';const markReady=()=>{if(!cancelled&&readReady&&snapshotReady)setReady(true);};adapter.read().then(state=>{if(!cancelled){if((state.pages?.appearance?.style||'')==='simple'){const active=pageKey(state.section||'音乐库',state.group||'');state={...state,pages:{...state.pages,[active]:{...state.pages?.[active],catalog:false,player:true,lyrics:false}}};}controller.hydrate(state);setWorkspace(state);readReady=true;markReady();}}).catch(failure=>{if(!cancelled)report(failure);});
  const stopPolling=startSnapshotPolling({read:()=>adapter.snapshot(),onValue:value=>{setSnapshot(previous=>stableSnapshot(previous,value));snapshotReady=true;markReady();},onError:failure=>{const previousPollError=pollError;pollError='播放器连接暂时中断，正在重连：'+(failure.message||String(failure));setError(previous=>!previous||previous===previousPollError?pollError:previous);},onRecovered:()=>{setError(previous=>previous===pollError?'':previous);pollError='';}});
  return()=>{cancelled=true;stopPolling();};},[adapter,controller]);
 useEffect(()=>{let cancelled=false;adapter.core({op:'lyrics.parse',raw:snapshot.rawLyrics||''}).then(value=>{if(!cancelled)setParsedLyrics({id:snapshot.current,raw:snapshot.rawLyrics,lines:value});}).catch(report);return()=>{cancelled=true;};},[snapshot.current,snapshot.rawLyrics,adapter]);
 const lyricClock=useRef(null);lyricClock.current=samplePlaybackClock(lyricClock.current,(snapshot.position||0)/1000,Boolean(snapshot.playing),performance.now());
 const lyricTimeline=useMemo(()=>createLyricTimeline(lyrics,line=>line.ms/1000),[lyrics]),lyricFrame=useRef(-1);
 useEffect(()=>{if(style==='wall')return;let animation;const tick=()=>{let index=lyricTimelineIndex(lyricTimeline,playbackTime(lyricClock.current,performance.now()));if(index<0&&lyrics.length)index=0;if(lyricFrame.current!==index){lyricFrame.current=index;setFrame({index,characters:0});}if(snapshot.playing)animation=requestAnimationFrame(tick);};tick();return()=>cancelAnimationFrame(animation);},[snapshot.position,snapshot.playing,lyricTimeline,style]);
 function navigate(nextSection,nextGroup=''){cancelWallExpansion();globalThis.dispatchEvent(new Event('minivoice-flush'));reduce({type:'navigate',section:nextSection,group:nextGroup}).then(()=>style==='simple'?patch(pageKey(nextSection,nextGroup),{catalog:true}):null).catch(report);setDrawer(false);}
 useEffect(()=>{setSelecting(false);setSelected([]);},[key,query]);
 useEffect(()=>{const allowed=new Set(listing.items.map(item=>item.id));setSelected(previous=>{const next=previous.filter(id=>allowed.has(id));return next.length===previous.length?previous:next;});},[listing.items]);
 async function playlistChanged(oldId,newId){globalThis.dispatchEvent(new Event('minivoice-flush'));await controller.flush();for(const change of playlistPageActions(controller.current(),oldId,newId))await reduce(change);}
 function songMenu(ids){setManager({type:'song',ids,playlist});}
 function choose(song,event){if(selecting&&!listing.grouped){setSelected(previous=>previous.includes(song.id)?previous.filter(id=>id!==song.id):[...previous,song.id]);return;}if(listing.grouped){navigate(section,song.id);return;}flyArtwork(event);adapter.play(song.id,listing.items.map(item=>item.id)).then(refresh).then(()=>style==='library'?null:patch(key,{player:true,catalog:false})).catch(report);}
 async function switchStyle(){cancelWallExpansion();const base=styleSwitching.current?styleIntent.current:style;styleIntent.current=base==='simple'?'library':base==='library'?'wall':'simple';if(styleSwitching.current)return;styleSwitching.current=true;setStyleBusy(true);try{globalThis.dispatchEvent(new Event('minivoice-flush'));while(true){const next=styleIntent.current;await transitionStyle(async()=>{await controller.flush();if(next==='library'){await reduce({type:'navigate',section:'音乐库',group:''});await patch(pageKey('音乐库'),{query:'',player:false,catalog:true,lyrics:false});}if(next==='simple'){const active=controller.current();await patch(pageKey(active.section||'音乐库',active.group||''),{catalog:false,player:true,lyrics:false});}await patch('appearance',{style:next});if(next==='library')setLocation(value=>value+1);},root.current,adapter.captureStyle,adapter.styleTransition);if(styleIntent.current===next)break;}}catch(error){report(error);}finally{styleSwitching.current=false;setStyleBusy(false);}}
 function back(){cancelWallExpansion();if(tableMode&&tablePreviewId){setTablePreviewId(null);return;}if(style==='wall'&&expanded){patch(key,{wallExpanded:false}).catch(report);return;}if(style==='wall'&&player){patch(key,{wallOpen:false,player:false,wallExpanded:false}).catch(report);return;}if(group)navigate(section);else patch(key,{player:false,lyrics:false,catalog:style==='simple'}).catch(report);}
 function wallFocus(song,event){cancelWallExpansion();if(listing.grouped){choose(song,event);return;}patch(key,{wallFocus:song.id,wallOpen:true,player:true,catalog:false}).catch(report);}
 async function locateWall(){cancelWallExpansion();if(!current)return;const id=current.id;setDrawer(false);setWallLocationId(id);if(listing.grouped||!listing.items.some(item=>item.id===id)){await reduce({type:'navigate',section:'音乐库',group:''});await patch(pageKey('音乐库'),{query:'',wallFocus:id,wallOpen:true,player:true,wallExpanded:false});}else await patch(key,{wallFocus:id,wallOpen:true,player:true,wallExpanded:false});setLocation(value=>value+1);}
 useEffect(()=>{adapter.chrome?.(style==='wall'&&expanded&&!tableMode).catch(report);return()=>{if(style==='wall'&&expanded)adapter.chrome?.(false).catch(()=>{});};},[style,expanded,tableMode,adapter]);
 useEffect(()=>{const handle=event=>{if(event.type==='keydown'&&(event.key!=='Escape'||event.defaultPrevented))return;event.preventDefault();if(manager)setManager(null);else if(modal)setModal(null);else if(search)setSearch(false);else if(selecting){setSelecting(false);setSelected([]);}else if(drawer)setDrawer(false);else if(group||player&&style!=='simple')back();else adapter.exit().catch(report);};globalThis.addEventListener('minivoice-back',handle);globalThis.addEventListener('keydown',handle);return()=>{globalThis.removeEventListener('minivoice-back',handle);globalThis.removeEventListener('keydown',handle);};},[manager,modal,search,drawer,group,player,expanded,key,style,selecting]);
 useEffect(()=>{const token=snapshot.navigationToken,action=snapshot.navigationAction;if(!ready||!action||nativeNavigation.current===token)return;if(action.endsWith('LOCATE_PLAYING')&&!current)return;nativeNavigation.current=token;if(action.endsWith('SHOW_SCAN')){setDrawer(false);setModal('settings');adapter.action('ackNavigation',{token}).catch(report);return;}if(action.endsWith('LOCATE_PLAYING')){setWallLocationId(current.id);setModal(null);setManager(null);setDrawer(false);reduce({type:'navigate',section:'音乐库',group:''}).then(()=>patch(pageKey('音乐库'),{query:'',player:style==='wall'||style==='simple',catalog:style!=='wall'&&style!=='simple',wallFocus:current.id,wallOpen:style==='wall'})).then(()=>{setLocation(value=>value+1);return adapter.action('ackNavigation',{token});}).catch(report);}},[ready,snapshot.navigationToken,snapshot.navigationAction,current?.id,style]);
 useEffect(()=>{if(snapshot.playbackError)setError(snapshot.playbackError);},[snapshot.playbackErrorToken]);
 useEffect(()=>{if(snapshot.nativeNotice)setError(snapshot.nativeNotice);},[snapshot.noticeToken]);
 const previousPlaying=useRef(snapshot.current);
 useEffect(()=>{const before=previousPlaying.current;previousPlaying.current=snapshot.current;if(style==='wall'&&snapshot.current&&before&&before!==snapshot.current&&(expanded||page.wallFocus===before))patch(key,{wallFocus:snapshot.current}).catch(report);},[snapshot.current,style,key,expanded]);
 function favorite(id){action('favorite',{id});}
 function seekTo(position){const nextPos=Math.max(0,position||0);lyricClock.current=samplePlaybackClock(null,nextPos/1000,Boolean(snapshot.playing),performance.now());setSnapshot(previous=>({...previous,position:nextPos}));if(style!=='wall'){let idx=lyricTimelineIndex(lyricTimeline,nextPos/1000);if(idx<0&&lyrics.length)idx=0;lyricFrame.current=idx;setFrame({index:idx,characters:0});}return adapter.seek(nextPos).then(refresh).catch(report);}
 const listProps={emptyText:query.trim()?'没有匹配的内容':section==='最近播放'?'暂无最近播放记录':section==='收藏'?'尚未收藏歌曲':playlist?'歌单中暂无歌曲':snapshot.songs.length?'此分类暂无歌曲':'暂无歌曲，请在设置中添加音乐文件夹',items:listing.items,current:snapshot.current,page,onAnchor:anchor=>patch(key,anchor).catch(report),onSelect:choose,grouped:listing.grouped,adapter,favorites,onFavorite:favorite,location:locatedList.current===location?0:location,onLocated:token=>{locatedList.current=token;},playing:snapshot.playing,selecting,selected,onContext:song=>songMenu([song.id])};
 const tableSong=tableMode&&tablePreviewId?(songIndex.get(tablePreviewId)||current):current;
 const renderWallPlayer=(song,card,isExpanded=expanded,tablePlayer=false)=><WallPlayer showSeam={adapter.name!=='iOS'} song={song} card={card} current={song.id===snapshot.current} playing={snapshot.playing} favorite={favorites.has(song.id)} lines={displayLyrics} frame={frame} position={snapshot.position} expanded={isExpanded} expansionActive={tableMode&&!tablePlayer?tablePreviewId===song.id:isExpanded} mode={snapshot.mode} onPlay={()=>{adapter.play(song.id,listing.items.map(item=>item.id)).then(refresh).catch(report);}} onToggle={()=>adapter.toggle().catch(report)} onSkip={delta=>skipTrack(delta).catch(report)} onFavorite={()=>favorite(song.id)} allowCollapse={!tablePlayer||Boolean(tablePreviewId)} onExpand={tablePlayer?()=>setTablePreviewId(null):toggleWallExpansion} onClose={back} onSeek={seekTo} onMode={()=>setModal('mode')} kinetic={Boolean(page.wallKinetic)} onKinetic={()=>patch(key,{wallKinetic:!page.wallKinetic}).catch(report)} hasTranslation={lyrics.some(line=>typeof line.translation==='string'&&line.translation.trim())} showTranslation={showTranslation} onTranslation={()=>patch('appearance',{translation:!showTranslation}).catch(report)}/>;
 const hero=<div className="mv-hero"><div className="mv-cover">{current?.artwork?<Artwork src={current.artworkDetail||current.artwork} alt="专辑封面"/>:<div className="mv-art-placeholder">♫</div>}</div><div className="mv-track-meta"><h1>{current?.title||'选择歌曲'}</h1><p>{current?.artist||'MiniVoice'}</p><small>{current?.album||'音乐让生活更美好'}</small></div>{current&&<Button label={favorites.has(current.id)?'取消收藏':'收藏歌曲'} icon="heart" selected={favorites.has(current.id)} onClick={()=>favorite(current.id)}/>}</div>;
 const lyricCard=<GlassPanel className="mv-lyrics">{canExpandLyrics&&<Button label={expanded?'收起歌词':'展开歌词'} icon={expanded?'collapse':'expand'} onClick={()=>patch(key,{lyrics:!expanded}).catch(report)}/>}<Lyrics visible={player||bookMode} layoutKey={style} position={snapshot.position} duration={current?.duration||0} playing={snapshot.playing} expanded={expanded} hasTranslation={lyrics.some(line=>typeof line.translation==='string'&&line.translation.trim())} showTranslation={showTranslation} onTranslation={()=>patch('appearance',{translation:!showTranslation}).catch(report)} lines={displayLyrics} frame={frame} seek={seekTo}/></GlassPanel>;
 const transport=<div className="mv-transport"><Button label="播放模式" icon={['single','modeList','shuffle','repeatOne','repeat'][snapshot.mode]||'modeList'} onClick={()=>setModal('mode')}/><Button label="上一首" icon="prev" onClick={()=>skipTrack(-1).catch(report)}/><Button label={snapshot.playing?'暂停':'播放'} icon={snapshot.playing?'pauseFilled':'play'} onClick={()=>adapter.toggle().catch(report)} selected/><Button label="下一首" icon="next" onClick={()=>skipTrack(1).catch(report)}/><Button label="播放队列" icon="queue" onClick={()=>setModal('queue')}/></div>;
 const seek=<div className="mv-seek"><span>{ms(snapshot.position)}</span><Slider label="播放进度" min={0} max={Math.max(1,current?.duration||1)} step={100} value={Math.min(snapshot.position||0,current?.duration||1)} disabled={!current||!current.duration} resetKey={current?.id} valueText={value=>`${ms(value)} / ${ms(current?.duration)}`} onCommit={seekTo}/><span>{ms(current?.duration)}</span></div>;
 const drawerSearch = style === 'simple' && <input className="mv-drawer-search" placeholder="搜索歌曲、歌手或专辑" aria-label="侧边栏搜索" value={query} onChange={event=>patch(key,{query:event.target.value}).catch(report)}/>;
 const toggleSelection = ()=>{setSelecting(!selecting);setSelected([]);};
 return <FeedbackContext.Provider value={adapter.haptic}><main ref={root} className={`mv-workspace style-${style} theme-${theme} ${player?'is-player':''}`} data-fold-animate={foldPresentation.moving} data-wall-localized={localizedWall} style={{...chromeStyle,'--mv-fold-mid':`${foldMid}px`,'--mv-table-canvas-height':`${tableCanvas.current.height}px`,'--mv-table-content-height':`${tableCanvas.current.contentHeight}px`,'--mv-fold-gap':`${targetTableMode?(fold.bottom-fold.top)/2:0}px`,'--mv-fold-top':`${targetTableMode?fold.top:0}px`,'--mv-fold-bottom':`${targetTableMode?fold.bottom:0}px`,'--mv-book-end':bookMode?`${fold.left}px`:'0px','--mv-book-start':bookMode?`${fold.right}px`:'0px'}} data-region-landscape={regionLandscape} data-duo={Boolean(fold.duo||tableMode||bookMode)} data-book-mode={bookMode} data-table-mode={tableMode} data-ready={ready||Boolean(error)} data-style={style} data-theme={theme} data-presentation="mobile" data-host={adapter.name} data-reference="android" data-wall-expanded={style==='wall'&&expanded&&!tableMode} data-wall-chrome={wallChrome.phase} data-dock-compact={dockCompact} data-portrait-dock={adapter.portraitDock||'leading'} data-style-busy={styleBusy}>
   <div className="mv-atmosphere" style={current?.artwork?{backgroundImage:`url("${current.artwork}")`}:undefined} aria-hidden="true"/>
  {style==='wall'&&adapter.name!=='iOS'&&<WallDrawerBackdrop open={drawer} wall={wall} sourceKey={key+query}/>}

  {tableMode&&<ArtworkModeScope className="mv-table-player" data-mv-component="table-player" aria-label={tableSong?(tableSong.id===snapshot.current?'正在播放':'歌曲预览'):'待播放'} inert={blocked}><div className="mv-table-canvas">{tableSong?<><Artwork src={tableSong.artworkDetail||tableSong.artwork} alt="专辑封面"/><ArtworkBlur src={tableSong.artworkDetail||tableSong.artwork}/>{renderWallPlayer(tableSong,{width:root.current?.clientWidth||600,height:tableCanvas.current.contentHeight},true,true)}</>:<TableIdle/>}</div></ArtworkModeScope>}
  {tableMode&&<div className="mv-fold-blend" data-mv-component="fold-blend" aria-hidden="true"/>}
  <div className={`mv-scene ${blocked?'is-blurred':''} ${drawer?'is-drawer-behind':''}`} inert={blocked} aria-hidden={blocked}>
   <header inert={style==='wall'&&wallChrome.concealed} aria-hidden={style==='wall'&&wallChrome.concealed||undefined} className={`mv-toolbar ${search?'search-open':''}`} onPointerDownCapture={style==='wall'?()=>wall.current?.interrupt():undefined}><Button label="打开侧边栏" aria-expanded={drawer} icon={style==='wall'?'wallMenu':'menu'} onClick={()=>{setDrawer(true);}}/>{(group||player&&style!=='simple'&&style!=='wall'||style==='simple'&&page.catalog)&&<ActionButton className="mv-back" onClick={back}><Icon name="back"/>返回</ActionButton>}<SearchControl surfaceRef={searchSurface} key={key} open={search} onOpenChange={setSearch} value={query} onValueChange={value=>patch(key,{query:value}).catch(report)} wall={style==='wall'}/></header>
   {adapter.demo&&<p className="mv-preview-note">演示音乐库</p>}
   <div className={`mv-body ${player?'show-player':''} ${expanded?'lyrics-expanded':''}`}>
    {style==='wall'?<Wall artworkAnalysisFixedQuality animateViewportFocus={localizedWall&&regionLandscape&&!foldPresentation.moving} artworkFraming={artworkFraming} onArtworkAnchorCommit={saveArtworkAnchor} onAnalyzeArtwork={id=>{const song=songIndex.get(id),candidate=mobileArtworkCandidate(song,adapter.name);return analyzeArtworkSubjects(candidate?.source||song?.artworkDetail||song?.artworkCard||song?.artwork,{identity:candidate?.identity});}} nativeScrolling={false} recessed={drawer} ref={wall} key={key+query} items={listing.items} current={page.wallFocus||snapshot.current} playingId={snapshot.current} playing={snapshot.playing} page={page} focused={!listing.grouped&&player} expanded={!tableMode&&!listing.grouped&&expanded} blocked={blocked} grouped={listing.grouped} location={location} locationId={wallLocationId} loading={!ready||snapshot.scanning} onScale={value=>setWallScale(value*1.2)} focusContent={(song,card)=>renderWallPlayer(song,card,tableMode?false:expanded)} onCamera={camera=>patch(key,{camera}).catch(report)} onSelect={wallFocus} onDoubleSelect={(song,event)=>{if(listing.grouped)choose(song,event);else if(song.id===snapshot.current)adapter.toggle().catch(report);else adapter.play(song.id,listing.items.map(item=>item.id)).then(refresh).catch(report);}} onContext={listing.grouped?null:song=>songMenu([song.id])}/>:<section className="mv-library" aria-label="音乐库"><div className="mv-section-title"><h1>{heading}</h1><span>{listing.items.length} {listing.grouped?'项':'首'}</span><div className="mv-list-tools">{!listing.grouped&&!group&&<Button label="定位正在播放的歌曲" icon="locate" onClick={()=>setLocation(value=>value+1)}/>}{!listing.grouped&&<Button label={selecting?'退出选择':'选择歌曲'} icon="queue" selected={selecting} onClick={()=>{setSelecting(!selecting);setSelected([]);}}/>}{playlist&&<Button label="歌单操作" icon="settings" onClick={()=>setManager({type:'playlist',playlist})}/>}<Button label="排序方式" icon="sort" onClick={()=>setModal('sort')}/></div></div>{selecting&&<div className="mv-selection-bar"><strong>已选择 {selected.length} 首</strong><ActionButton onClick={()=>setSelected(selected.length===listing.items.length?[]:listing.items.map(item=>item.id))}>{selected.length===listing.items.length?'取消全选':'全选'}</ActionButton><ActionButton disabled={!selected.length} onClick={()=>songMenu(selected)}>批量操作</ActionButton><ActionButton onClick={()=>{setSelecting(false);setSelected([]);}}>完成</ActionButton></div>}{!ready||snapshot.scanning&&!snapshot.songs.length?<div className="mv-loading" role="status"><span/>{snapshot.scanDetail||'正在加载音乐库…'}</div>:<SongList key={`${key}:${query}`} {...listProps}/>}</section>}
    {style!=='wall'&&<div className="mv-player-page">{hero}{lyricCard}</div>}
   </div>
   {style==='wall'?<><Button ref={settingsButton} label="音乐墙设置" icon="wallSettings" aria-expanded={modal==='wallSettings'} onClick={()=>setModal('wallSettings')} data-wall-control="settings" inert={wallChrome.concealed} aria-hidden={wallChrome.concealed||undefined}/><WallDock mode={snapshot.mode} onMode={()=>setModal('mode')} song={current} playing={snapshot.playing} position={snapshot.position} hidden={wallChrome.concealed} suspended={wallChrome.paused} blocked={blocked} onLocate={()=>locateWall().catch(report)} onToggle={()=>adapter.toggle().catch(report)} onSkip={delta=>skipTrack(delta).catch(report)} onQueue={()=>setModal('queue')} onSeek={seekTo} onCompact={setDockCompact}/></>:(<GlassPanel className="mv-dock"><div className="mv-now"><ActionButton className="mv-now-artwork" aria-label="展开正在播放" onClick={()=>patch(key,{player:!page.player,catalog:false,wallFocus:snapshot.current}).catch(report)}>{current?.artwork?<Artwork src={current.artwork}/>:<span className="mv-small-art">♫</span>}</ActionButton><span><strong>{current?.title||'选择歌曲'}</strong><span>{current?.artist||'MiniVoice'}</span></span></div>{transport}{seek}</GlassPanel>)}

  </div>
  <ScanStatus snapshot={snapshot} onOpen={()=>{setDrawer(false);setModal('settings');}}/>
  <DrawerLayer open={drawer} inert={!drawer||Boolean(modal||manager)} aria-hidden={!drawer||Boolean(modal||manager)} className="mv-drawer-shade" onClick={()=>setDrawer(false)}><GlassPanel className="mv-drawer" aria-label="侧边栏面板" onClick={event=>event.stopPropagation()}><DrawerMaterial open={drawer} sampleKey={style} sample={()=>wall.current?.backdrop?.()} artwork={current?.artwork||snapshot.songs[0]?.artwork}/>
    <header><ActionButton type="button" feedback="none" className="mv-brand-logo" data-style-switch={style} aria-busy={styleBusy} aria-label={`切换到${style==='simple'?'音乐库':style==='library'?'音乐墙':'简易'}样式`} onClick={switchStyle}><img src="./assets/minivoice_icon.png" alt=""/><span className="mv-brand-switch"><Icon name="styleSwitch"/></span></ActionButton><div><strong>MiniVoice</strong><small>音乐让生活更美好</small></div><Button label="设置" icon="settings" onClick={()=>{setDrawer(false);setModal('settings');}}/><Button label="关闭侧边栏" icon="close" onClick={()=>setDrawer(false)}/></header>
    {!iosCatalogDrawer&&drawerSearch}
    <nav aria-label={style==='simple'?'简易目录切换':'页面导航'}>{(style==='simple'?sections.slice(0,2):sections).map((name,index)=><ActionButton key={name} className={name===section?'active':''} aria-current={name===section?'page':undefined} onClick={()=>{if(style==='simple'){if(iosCatalogDrawer&&name===section&&!group)return;reduce({type:'navigate',section:name,group:''}).then(()=>patch(pageKey(name),{catalog:false,query:''})).catch(report);}else navigate(name);}}><Icon name={['music','recent','heart','artist','album'][index]}/>{name}</ActionButton>)}{style!=='simple'&&<><h3>我的歌单</h3>{(snapshot.playlists||[]).map(list=><div className="mv-playlist-nav-row" key={list.id}><ActionButton aria-current={section==='歌单:'+list.id?'page':undefined} onClick={()=>navigate('歌单:'+list.id)}><Icon name="queue"/>{list.name}</ActionButton><ActionButton aria-label={`歌单操作 ${list.name}`} onClick={()=>{setDrawer(false);setManager({type:'playlist',playlist:list});}}>⋯</ActionButton></div>)}<ActionButton onClick={()=>{setDrawer(false);setModal('createPlaylist');}}><Icon name="plus"/>新建歌单</ActionButton></>}</nav>
    {iosCatalogDrawer && drawerSearch && <div className="mv-catalog-filter">{drawerSearch}<span>{sidebarSongs.length} 首</span></div>}
    {style==='simple'&&<div className="mv-sidebar-catalog">{!iosCatalogDrawer && <><div className="mv-sidebar-title"><strong>{section==='最近播放'?'最近播放':'音乐库'}</strong><span>{sidebarSongs.length} 首</span><Button label={selecting?'退出选择':'选择歌曲'} icon="checklist" selected={selecting} onClick={()=>{setSelecting(!selecting);setSelected([]);}}/><Button label="定位正在播放的歌曲" icon="locate" onClick={()=>setLocation(value=>value+1)}/><Button label="排序方式" icon="sort" onClick={()=>{setDrawer(false);setModal('sort');}}/></div>{selecting&&<div className="mv-selection-bar"><strong>已选择 {selected.length} 首</strong><ActionButton disabled={!selected.length} onClick={()=>songMenu(selected)}>批量操作</ActionButton><ActionButton onClick={()=>{setSelecting(false);setSelected([]);}}>完成</ActionButton></div>}</>}
      <SongList key={`sidebar:${key}`} {...listProps} sidebar grouped={false} selecting={selecting} selected={selected} items={sidebarSongs} onSelect={(song,event)=>{if(selecting){setSelected(ids=>ids.includes(song.id)?ids.filter(id=>id!==song.id):[...ids,song.id]);return;}flyArtwork(event);adapter.play(song.id,sidebarSongs.map(item=>item.id)).then(()=>patch(key,{catalog:false,player:true})).then(()=>setDrawer(false)).catch(report);}} onAnchor={anchor=>patch('sidebar',anchor).catch(report)} page={workspace.pages?.sidebar||{}}/>
      {iosCatalogDrawer && <div className="mv-catalog-actions" role="group" aria-label={selecting?'已选歌曲操作':'歌曲操作'}>
       {selecting ? <>
        <span>{selected.length} 首已选</span>
        <ActionButton disabled={!selected.length} onClick={()=>songMenu(selected)}>批量操作</ActionButton>
        <ActionButton onClick={toggleSelection}>完成</ActionButton>
       </> : <>
        <ActionButton label="选择歌曲" disabled={!sidebarSongs.length} onClick={toggleSelection}><Icon name="checklist"/>多选</ActionButton>
        <ActionButton label="定位正在播放的歌曲" disabled={!current || !sidebarSongs.some(song=>song.id===current.id)} onClick={()=>setLocation(value=>value+1)}><Icon name="locate"/>定位</ActionButton>
        {section!=='最近播放' && <ActionButton label="排序方式" onClick={()=>setModal('sort')}><Icon name="sort"/>排序</ActionButton>}
       </>}
      </div>}
     </div>}
   </GlassPanel></DrawerLayer>
  {modal&&<Modal variant={modal==='wallSettings'?'wall-settings':undefined} anchorRef={settingsButton} topAnchorRef={searchSurface} expandable={modal==='queue'} title={{queue:`播放队列 · ${(snapshot.queue||[]).length} 首`,sort:'排序方式',wallSettings:'音乐墙',settings:'设置',mode:'播放模式',createPlaylist:'新建歌单'}[modal]} onClose={()=>setModal(null)}>
   {modal==='wallSettings'&&<div className="wp-settings"><div className="wp-scale-label"><strong>显示比例</strong><span>{Math.round(wallScale*100)}%</span></div><div className="wp-scale-controls"><Button label="缩小" icon="zoomOut" disabled={wallScale<=.601} onClick={()=>changeWallScale(Math.max(.6,(Math.ceil(wallScale*10)-1)/10))}/><Slider label="显示比例" resetKey={scaleRevision} min={60} max={120} step={1} marks={[60,70,80,90,100,110,120]} value={wallScale*100} valueText={value=>`${Math.round(value)}%`} onValueChange={value=>wall.current?.zoomTo(value/120)}/><Button label="放大" icon="zoomIn" disabled={wallScale>=1.199} onClick={()=>changeWallScale(Math.min(1.2,(Math.floor(wallScale*10)+1)/10))}/></div><ActionButton className="mv-option wp-reset-zoom" disabled={Math.abs(wallScale-1)<.001} onClick={()=>changeWallScale(1)}>恢复 100%</ActionButton><ArtworkFramingOptions value={artworkFraming.mode} onValueChange={mode=>reduce(state=>({type:'page',key:'appearance',patch:{artworkFraming:{...normalizeArtworkFraming(state.pages?.appearance?.artworkFraming),mode}}})).catch(report)}/>{section!=='最近播放'&&<><h3>列表排序</h3>{(listing.grouped?[['title',section==='歌手'?'歌手姓名':'专辑名称'],['count','歌曲数量']]:[['title','歌曲名称'],['artist','歌手姓名'],['album','专辑名称'],['sourceAdded','添加时间'],['added','更新时间']]).map(([value,label])=><ActionButton className="mv-option" key={value} onClick={()=>patch(key,{sort:value}).catch(report)}>{label}<span>{(page.sort||'title')===value?'✓':''}</span></ActionButton>)}<hr/>{[[false,'正序'],[true,'降序']].map(([value,label])=><ActionButton className="mv-option" key={label} aria-pressed={Boolean(page.descending)===value} onClick={()=>patch(key,{descending:value}).catch(report)}>{label}<span>{Boolean(page.descending)===value?'✓':''}</span></ActionButton>)}</>}</div>}

   {modal==='queue'&&<div className="mv-queue-list"><SongList key="queue" items={(snapshot.queue||[]).map(id=>songIndex.get(id)).filter(Boolean)} current={snapshot.current} page={workspace.pages?.queue||{}} onAnchor={anchor=>patch('queue',anchor).catch(report)} onSelect={song=>{action('queueSelect',{id:song.id});setModal(null);}} adapter={adapter} favorites={favorites} onFavorite={favorite}/></div>}
   {modal==='sort'&&<>{(listing.grouped?[['title','名称'],['count','歌曲数量']]:[['title','歌曲名称'],['artist','歌手姓名'],['album','专辑名称'],['duration','时长']]).map(([value,label])=><ActionButton className="mv-option" key={value} onClick={()=>patch(key,{sort:value}).catch(report)}>{(page.sort||'title')===value?'✓':'　'}　{label}</ActionButton>)}<hr/>{[[false,'正序'],[true,'降序']].map(([value,label])=><ActionButton className="mv-option" key={label} onClick={()=>patch(key,{descending:value}).catch(report)}>{Boolean(page.descending)===value?'✓':'　'}　{label}</ActionButton>)}</>}
   {modal==='mode'&&['单曲播放','列表播放','随机播放','单曲循环','列表循环'].map((label,value)=><ActionButton className="mv-option" key={value} onClick={()=>{action('mode',{value});setModal(null);}}>{snapshot.mode===value?'✓':'　'}　{label}</ActionButton>)}
   {modal==='createPlaylist'&&<form onSubmit={event=>{event.preventDefault();adapter.action('createPlaylist',{name:playlistName}).then(refresh).then(()=>{setModal(null);setPlaylistName('');}).catch(report);}}><input aria-label="歌单名称" placeholder="输入歌单名称" maxLength={100} value={playlistName} onChange={event=>setPlaylistName(event.target.value)} required/><ActionButton className="mv-confirm" type="submit">创建</ActionButton></form>}
   {modal==='settings'&&<MobileSettings adapter={adapter} snapshot={snapshot} style={style} theme={theme} appearance={{...appearance,...(themeOverride?{theme:themeOverride}:{})}} onAppearance={changeAppearance} onExit={()=>setModal(null)}/>}
  </Modal>}
  {manager&&<CollectionDialogs key={`${manager.type}:${manager.playlist?.id||manager.ids?.join(',')}`} dialog={manager} onSelectMany={style==='wall'?undefined:ids=>{setSelected(ids);setSelecting(true);setManager(null);}} snapshot={snapshot} adapter={adapter} onClose={()=>setManager(null)} onUpdated={refresh} onPlaylistChanged={playlistChanged}/>}
  {error&&<div className="mv-error" role="alert">{error}<ActionButton onClick={()=>setError('')}>关闭</ActionButton></div>}
 {adapter.statusBarBlur&&<div className="mv-statusbar-blur" data-mv-component="statusbar-backdrop" aria-hidden="true"/>}
 </main></FeedbackContext.Provider>;
}
function SongList({items,current,page,onAnchor,onSelect,grouped,adapter,favorites=new Set(),onFavorite,location=0,onLocated,playing=false,selecting=false,selected=[],onContext,sidebar=false,emptyText='暂无歌曲，请在设置中添加音乐文件夹'}){
  const press=useLongPress(grouped||selecting?null:onContext);
  const ref=useRef(null),[top,setTop]=useState(0),renderedTop=useRef(0),[height,setHeight]=useState(600),[width,setWidth]=useState(360),restoring=useRef(true),internalScroll=useRef(null),scrollRevision=useRef(0),pending=useRef(null),viewportVisible=useRef(false),lastAnchor=useRef(null),latest=useRef(onAnchor);latest.current=onAnchor;const columns=grouped?Math.max(2,Math.floor(width/220)):1,rowHeight=grouped?Math.round((width-28)/columns)+64:sidebar?76:72,totalHeight=Math.ceil(items.length/columns)*rowHeight;
  const syncTop=(value,force=false)=>{if(force||value<=0||value+height>=totalHeight-rowHeight||Math.abs(value-renderedTop.current)>=rowHeight*.75){renderedTop.current=value;setTop(value);}};
  useEffect(()=>{const view=ref.current;let cancelled=false,restorePending=true;const restoreRevision=scrollRevision.current;restoring.current=true;view.setAttribute('aria-busy','true');adapter.core({op:'page.restore',items:items.map(item=>item.id),identity:lastAnchor.current?.identity||page.identity||'',index:lastAnchor.current?.index??page.index??0,offset:lastAnchor.current?.offset??page.offset??0}).then(anchor=>{if(cancelled)return;if(scrollRevision.current!==restoreRevision){restorePending=false;restoring.current=false;view.setAttribute('aria-busy','false');return;}internalScroll.current=anchor.index<0?0:Math.floor(anchor.index/columns)*rowHeight-anchor.offset;view.scrollTop=internalScroll.current;internalScroll.current=view.scrollTop;syncTop(view.scrollTop,true);if(items.length){const index=Math.min(items.length-1,Math.floor(view.scrollTop/rowHeight)*columns);lastAnchor.current={identity:items[index].id,index,offset:Math.round(Math.floor(index/columns)*rowHeight-view.scrollTop)};}restorePending=false;requestAnimationFrame(()=>{if(!cancelled){restoring.current=false;view.setAttribute('aria-busy','false');}});});const flush=()=>{if(lastAnchor.current)latest.current(lastAnchor.current);};globalThis.addEventListener('minivoice-flush',flush);const observer=new ResizeObserver(()=>{const visible=view.clientHeight>0&&view.clientWidth>0;if(visible){setHeight(view.clientHeight);setWidth(view.clientWidth);if(!viewportVisible.current&&lastAnchor.current){restoring.current=true;view.setAttribute('aria-busy','true');internalScroll.current=Math.floor(lastAnchor.current.index/columns)*rowHeight-lastAnchor.current.offset;view.scrollTop=internalScroll.current;internalScroll.current=view.scrollTop;syncTop(view.scrollTop,true);requestAnimationFrame(()=>{if(!cancelled&&!restorePending){restoring.current=false;view.setAttribute('aria-busy','false');}});}}viewportVisible.current=visible;});observer.observe(view);return()=>{globalThis.removeEventListener('minivoice-flush',flush);cancelled=true;observer.disconnect();clearTimeout(pending.current);if(lastAnchor.current)latest.current(lastAnchor.current);};},[items,adapter,rowHeight,columns]);
  useEffect(()=>{if(!location)return;const index=items.findIndex(item=>item.id===current);if(index>=0&&ref.current){internalScroll.current=null;scrollRevision.current++;ref.current.scrollTop=Math.floor(index/columns)*rowHeight;scroll(true);onLocated?.(location);}},[location]);
  function scroll(force=false){press.onScroll();const view=ref.current;if(!view.clientHeight||!view.clientWidth)return;syncTop(view.scrollTop,force===true);const internal=internalScroll.current!==null&&Math.abs(view.scrollTop-internalScroll.current)<.5;internalScroll.current=null;if(internal||!items.length)return;scrollRevision.current++;restoring.current=false;const index=Math.min(items.length-1,Math.floor(view.scrollTop/rowHeight)*columns);lastAnchor.current={identity:items[index].id,index,offset:Math.round(Math.floor(index/columns)*rowHeight-view.scrollTop)};clearTimeout(pending.current);pending.current=setTimeout(()=>latest.current(lastAnchor.current),140);}
  const first=Math.max(0,Math.floor(top/rowHeight)-2)*columns,last=Math.min(items.length,first+(Math.ceil(height/rowHeight)+4)*columns);
  return <div className="mv-list-shell"><div className="mv-song-list" ref={ref} onScroll={scroll} aria-label={grouped?'分组列表':'歌曲列表'}><div style={{height:totalHeight,position:'relative'}}>{items.slice(first,last).map((item,index)=><div role="button" tabIndex={0} data-song-id={item.id} key={item.id} className={`mv-song ${grouped?'grouped':''} ${current===item.id?'active':''} ${selected.includes(item.id)?'is-selected':''}`} aria-selected={selecting?selected.includes(item.id):undefined} style={{top:Math.floor((index+first)/columns)*rowHeight,height:rowHeight-8,...(grouped?{left:((index+first)%columns)*(width-28)/columns,width:(width-28)/columns-10}:{} )}} onPointerDown={event=>{event.currentTarget.dataset.focusInput='pointer';press.onPointerDown(event,item);}} onPointerMove={press.onPointerMove} onPointerUp={press.onPointerUp} onPointerCancel={press.onPointerCancel} onContextMenu={event=>{if(selecting){event.preventDefault();return;}press.onContextMenu(event,item);}} onClick={event=>{if(!press.consumeClick())onSelect(item,event);}} onKeyDown={event=>{event.currentTarget.dataset.focusInput='keyboard';if(event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onSelect(item,event);}}}>{selecting&&!grouped&&<span className="mv-selection-check" aria-hidden="true">{selected.includes(item.id)?'✓':'○'}</span>}{item.artwork?<Artwork src={item.artwork} loading="lazy"/>:<span className="mv-small-art">♫</span>}<span className="mv-song-meta"><strong>{item.title}</strong><small>{grouped?`${item.count} 首歌曲`:sidebar?item.artist:`${item.artist} · ${item.album}`}</small></span>{!grouped&&<><small className="mv-song-duration">{ms(item.duration)}</small>{onFavorite&&!sidebar&&!selecting&&<ActionButton className={`mv-favorite ${favorites.has(item.id)?'saved':''}`} aria-label={favorites.has(item.id)?'取消收藏':'收藏歌曲'} onClick={event=>{event.stopPropagation();onFavorite(item.id);}}><Icon name="heart"/></ActionButton>}{current===item.id&&playing&&<span className="mv-equalizer" aria-label="正在播放"><i/><i/><i/><i/></span>}</>}</div>)}</div>{!items.length&&<p className="mv-empty">{emptyText}</p>}</div><ScrollRail target={ref} contentHeight={totalHeight}/></div>;
}
function Lyrics({lines,frame,seek,hasTranslation,showTranslation,onTranslation,position=0,duration=0,playing=false,expanded=false,visible=true,layoutKey=''}){
 const resumeTimer=useRef(null),swept=useRef(null),dragStart=useRef(null),wasVisible=useRef(visible),[resumeTick,setResumeTick]=useState(0),[tapTick,setTapTick]=useState(0);
 const ref=useRef(null),manualUntil=useRef(0),scrollFrame=useRef(0),clock=useRef(null),[contentHeight,setContentHeight]=useState(0),normalized=useMemo(()=>normalizeLyrics(lines),[lines]),display=useMemo(()=>normalized.map((line,index)=>displayLine(line,normalized.slice(index+1).find(next=>next.time>line.time)?.time,duration/1000)),[normalized,duration]);
 clock.current=samplePlaybackClock(clock.current,position/1000,playing,performance.now());
 const centerScrollTop=(view,target)=>Math.max(0,target.offsetTop-view.clientHeight/2+target.offsetHeight/2);
 useEffect(()=>{
  const view=ref.current;if(!view||!visible)return;let pending=0,disposed=false;
  const center=()=>{
   if(disposed||view.clientHeight<=0)return;
   // Geometry changes invalidate the destination of any in-flight scroll.
   cancelAnimationFrame(scrollFrame.current);
   setContentHeight(view.scrollHeight);
   if(performance.now()<manualUntil.current)return;
   const current=view.querySelector('[data-active=true]');
   if(current)view.scrollTop=centerScrollTop(view,current);
  };
  const measure=()=>{
   if(disposed||view.clientHeight<=0||view.clientWidth<=0)return;
   const metrics=regularLyricMetrics(view.clientWidth,view.clientHeight,expanded,hasTranslation&&showTranslation);
   view.dataset.compactLyrics=String(Boolean(metrics.compact));
   view.style.setProperty('--mv-regular-font',`${metrics.font}px`);
   view.style.setProperty('--mv-regular-row',`${metrics.row}px`);
   view.style.setProperty('--mv-lyric-padding',`${view.clientHeight/2}px`);
   cancelAnimationFrame(pending);pending=requestAnimationFrame(center);
  };
  const observer=new ResizeObserver(measure);observer.observe(view);
  // Wrapping, translation and font loading can change row heights without
  // resizing the viewport. Recenter after those layouts settle as well.
  view.querySelectorAll('[data-active]').forEach(row=>observer.observe(row));
  document.fonts?.ready.then(()=>{if(!disposed)measure();});measure();
  return()=>{disposed=true;observer.disconnect();cancelAnimationFrame(pending);};
 },[display,expanded,hasTranslation,showTranslation,visible,layoutKey]);
 useEffect(()=>{
  const becameVisible=visible&&!wasVisible.current;
  wasVisible.current=visible;
  if(!visible)return;
  let resume,snapFrame=0;
  const center=()=>{
   if(performance.now()<manualUntil.current){resume=setTimeout(center,manualUntil.current-performance.now()+16);return;}
   const view=ref.current,target=view?.querySelector('[data-active=true]');
   if(!target||view.clientHeight<=0)return;
   cancelAnimationFrame(scrollFrame.current);
   const to=centerScrollTop(view,target);
   if(becameVisible){
    view.scrollTop=to;
    snapFrame=requestAnimationFrame(()=>{const t=view.querySelector('[data-active=true]');if(t&&view.clientHeight>0&&performance.now()>=manualUntil.current)view.scrollTop=centerScrollTop(view,t);});
    return;
   }
   const from=view.scrollTop,began=performance.now();
   const tick=now=>{const reduced=document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches,p=reduced?1:Math.min(1,(now-began)/400),eased=p<.5?2*p*p:1-(-2*p+2)**2/2;view.scrollTop=from+(to-from)*eased;if(p<1)scrollFrame.current=requestAnimationFrame(tick);};
   scrollFrame.current=requestAnimationFrame(tick);
  };
  center();
  return()=>{clearTimeout(resume);cancelAnimationFrame(snapFrame);cancelAnimationFrame(scrollFrame.current);};
 },[frame.index,display,resumeTick,tapTick,expanded,hasTranslation,showTranslation,visible]);
 useEffect(()=>{let animation,timer;const paint=()=>{const sample=clock.current,reduced=document.documentElement.classList.contains('reduce-motion')||matchMedia('(prefers-reduced-motion:reduce)').matches,time=playbackTime(sample,performance.now());const surface=ref.current?.querySelector('[data-active=true]>.lyric-content');if(swept.current&&swept.current!==surface)clearLyricSweep(swept.current);swept.current=surface;const next=paintLyricSweep(surface,time,{reduced});if(sample.playing){if(reduced)timer=setTimeout(paint,lyricSweepDelay(next));else animation=requestAnimationFrame(paint);}};paint();return()=>{cancelAnimationFrame(animation);clearTimeout(timer);};},[display,frame.index,playing,playing?null:position]);
 useEffect(()=>()=>clearTimeout(resumeTimer.current),[]);
 const manual=()=>{manualUntil.current=performance.now()+2000;cancelAnimationFrame(scrollFrame.current);clearTimeout(resumeTimer.current);resumeTimer.current=setTimeout(()=>setResumeTick(value=>value+1),2016);};
 return <div className="mv-lyric-shell">{hasTranslation&&<ActionButton className="mv-translation-toggle" aria-label={showTranslation?'隐藏译文':'显示译文'} aria-pressed={showTranslation} onClick={onTranslation}>{showTranslation?'译文 · 开':'译文 · 关'}</ActionButton>}<div className="mv-lyric-lines" ref={ref} onWheel={manual} onTouchStart={e=>{const t=e.touches[0];dragStart.current=t?{x:t.clientX,y:t.clientY,touch:true}:null;}} onTouchMove={e=>{const t=e.touches[0],s=dragStart.current;if(t&&s?.touch&&Math.hypot(t.clientX-s.x,t.clientY-s.y)>6)manual();}} onTouchEnd={()=>{dragStart.current=null;}} onPointerDown={e=>{if(e.pointerType==='mouse'&&e.button===0)dragStart.current={x:e.clientX,y:e.clientY,down:true};}} onPointerMove={e=>{const s=dragStart.current;if(s?.down&&Math.hypot(e.clientX-s.x,e.clientY-s.y)>6)manual();}} onPointerUp={()=>{dragStart.current=null;}} onPointerCancel={()=>{dragStart.current=null;}}>{display.length?display.map((line,index)=>{const seekable=line.time!==null&&line.time>=0;return <ActionButton key={`${line.time}:${index}`} feedback={seekable?'lyric':'none'} haptic={seekable} data-active={index===frame.index} data-emphasis={frame.index<0?-1:Math.min(2,Math.abs(index-frame.index))} onClick={()=>{if(!seekable)return;manualUntil.current=0;clearTimeout(resumeTimer.current);setTapTick(value=>value+1);seek(line.time*1000);}}><span className="mv-lyric-original lyric-content">{line.words?.length?line.words.map((word,i)=><span className="lyric-word" key={i} data-word-start={word.start} data-word-end={word.end??line.words[i+1]?.start??display[index+1]?.time??word.start+1}>{word.text}</span>):line.text}</span>{line.translation&&<small>{line.translation}</small>}</ActionButton>;}):<p className="mv-empty">暂无歌词</p>}</div><ScrollRail target={ref} contentHeight={contentHeight}/></div>;
}
