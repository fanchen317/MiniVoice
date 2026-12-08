// Real WKWebView and system posture only; exclusively synthetic simulator library.
const delay=ms=>new Promise(r=>setTimeout(r,ms)),rows=[],failures=[];
const wait=async(fn,label)=>{for(let i=0;i<120;i++){if(fn())return;await delay(100);}throw Error(label);};
let serial=800000;
const send=request=>new Promise((resolve,reject)=>{const previous=MiniVoiceTransport.receive,id=String(++serial);MiniVoiceTransport.receive=(key,result)=>{if(key===id){MiniVoiceTransport.receive=previous;result.ok?resolve(result.value):reject(Error(result.error));}else previous(key,result);};MiniVoiceHost.request(id,JSON.stringify({version:1,...request}));});
const button=label=>[...document.querySelectorAll('button')].find(e=>e.getAttribute('aria-label')===label&&!e.closest('[hidden],[inert]')&&e.getClientRects().length);
const text=value=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim().replace('✓','')===value);
const click=async(e,label)=>{if(!e)throw Error('missing '+label);e.click();await delay(350);};
const close=async()=>{for(let i=0;i<4;i++){const e=button('关闭弹窗')||button('关闭侧边栏');if(!e)break;await click(e,'close');}};
const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom};};
const record=async(style,theme,page)=>{
 const main=document.querySelector('main'),fold=window.miniVoiceFold||{},lower=main.dataset.tableMode==='true'?(fold.top+fold.bottom)/2:0;
 const selectors={scene:'.mv-scene',toolbar:'.mv-toolbar',drawer:'.mv-drawer-shade[data-open=true] .mv-drawer',modal:'.mv-modal',dock:'.mv-dock',hero:'.mv-hero',lyrics:'.mv-lyrics',table:'.mv-table-player'};
 const boxes=Object.fromEntries(Object.entries(selectors).flatMap(([key,selector])=>{const e=document.querySelector(selector);return e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0?[[key,rect(e)]]:[]}));
 const scale=window.visualViewport?.scale??1,scrollW=document.documentElement.scrollWidth;
 const row={style,theme,page,width:innerWidth,height:innerHeight,scale,scrollW,fold,table:main.dataset.tableMode,boxes};rows.push(row);
 if(Math.abs(scale-1)>.001||scrollW>innerWidth+1)failures.push({...row,reason:'unexpected global page scale or document overflow'});
 for(const key of ['drawer','modal','dock','toolbar']){const r=boxes[key];if(!r)continue;if(r.x<-.6||r.y<lower-.6||r.right>innerWidth+.6||r.bottom>innerHeight+.6)failures.push({...row,reason:key+' outside active region'});}
 if (sidebarAudit && fold.left) {
  if (boxes.modal && boxes.modal.right > fold.left + 0.5) failures.push({...row, reason:'sheet crosses the fold'});
  if (page === 'lyrics' && (boxes.lyrics?.x < fold.right || boxes.dock?.right > fold.left + 0.5)) {
   failures.push({...row, reason:'expanded lyrics or transport crosses the fold'});
  }
  if (page === 'search' && rect(document.querySelector('.mv-search-control')).x < fold.right) {
   failures.push({...row, reason:'search crosses the fold'});
  }
 }
 const active=[...document.querySelectorAll('.mv-scene button,.mv-modal button,.mv-drawer-shade[data-open=true] button')].filter(e=>!e.closest('[hidden]')&&!e.disabled&&getComputedStyle(e).visibility!=='hidden'&&e.getBoundingClientRect().height>0);
 row.clippedActions=active.filter(e=>{const r=e.getBoundingClientRect(),p=e.closest('.mv-modal-content,.mv-drawer nav,.mv-song-list,.mv-lyric-lines,.mv-cover-wall');return !p&&(r.x<-.6||r.right>innerWidth+.6||r.y<lower-.6||r.bottom>innerHeight+.6);}).map(e=>({label:e.getAttribute('aria-label')||e.textContent.slice(0,32),...rect(e)}));
 if(row.clippedActions.length)failures.push({...row,reason:'clipped actions'});
 if (!sidebarAudit || page === 'main' || page === 'drawer') await send({kind:'uiTestSnapshot',name:`matrix-${style}-${theme}-${page}`});
};
async function auditSidebar(style, theme) {
 await click(button('打开侧边栏'), 'drawer');
 const drawer = document.querySelector('.mv-drawer');
 const panel = rect(drawer);
 const fold = window.miniVoiceFold;
 const safe = getComputedStyle(document.documentElement);
 const inset = side => parseFloat(safe.getPropertyValue('--mv-safe-' + side)) || 0;
 const check = (condition, reason) => {
  if (!condition) failures.push({style, theme, fold, panel, reason});
 };
 check(document.querySelector('main').dataset.theme === theme, 'theme');
 check(panel.x >= (window.miniVoiceOcclusions?.some(o=>o.x<16&&o.y<16&&o.width<innerWidth*.5)?Math.max(...window.miniVoiceOcclusions.filter(o=>o.x<16&&o.y<16&&o.width<innerWidth*.5).map(o=>o.x+o.width)):inset('left')) && panel.right <= (fold.left || innerWidth), 'drawer crosses horizontal boundary');
 check(panel.width <= 336.5 && panel.right + 44 <= (fold.left || innerWidth), 'drawer leaves no full dismiss target');
 const shadeBox = rect(drawer.parentElement), shadeCS = getComputedStyle(drawer.parentElement);
 const availDrawerH = shadeBox.height - (parseFloat(shadeCS.paddingTop)||0) - (parseFloat(shadeCS.paddingBottom)||0);
 check(Math.abs(panel.height - availDrawerH) <= 2, 'drawer must fill vertical pane height: ' + panel.height + ' vs ' + availDrawerH);
 check(Math.abs((panel.y - shadeBox.y) - (shadeBox.bottom - panel.bottom)) <= 2, 'drawer must be vertically centered in pane: ' + (panel.y - shadeBox.y) + ' vs ' + (shadeBox.bottom - panel.bottom));
 check(panel.y >= (fold.bottom || 0) && panel.bottom <= innerHeight - inset('bottom') + 0.5, 'drawer crosses vertical boundary');
 const topRegions = (window.miniVoiceOcclusions || []).filter(region => region.y === 0);
 if (!fold.top && inset('top') && topRegions.length && topRegions.every(region => region.x >= panel.right)) {
  check(panel.y < inset('top'), 'trailing obstruction reserved the full header');
 }
 for (const obstruction of window.miniVoiceOcclusions || []) {
  check(panel.right <= obstruction.x || panel.x >= obstruction.x + obstruction.width ||
        panel.bottom <= obstruction.y || panel.y >= obstruction.y + obstruction.height, 'drawer intersects system UI');
 }
 const brand = drawer.querySelector('header strong'), tagline = drawer.querySelector('header small');
 check(brand.scrollWidth <= brand.clientWidth + 1, 'truncated brand title');
 check(tagline?.textContent?.trim() === '音乐让生活更美好', 'unexpected brand tagline: ' + tagline?.textContent);
 const reachable = element => {
  const box = rect(element);
  const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
  return box.width >= 44 && box.height >= 44 && element.contains(hit);
 };
 for (const action of drawer.querySelectorAll('header button, .mv-sidebar-title button')) {
  check(reachable(action), 'unreachable ' + action.getAttribute('aria-label'));
 }
 if (style === 'simple') {
  const songs = drawer.querySelector('.mv-song-list');
  check(songs.clientHeight >= 152, 'song viewport below two rows: ' + songs.clientHeight);
  const tabs = [...drawer.querySelectorAll('nav button')];
  check(tabs.every(reachable) && Math.abs(rect(tabs[0]).y - rect(tabs[1]).y) < 1, 'directory tabs');
  await click(tabs[0], 'library tab');
  check(reachable(drawer.querySelector('.mv-song')), 'first song unreachable');
  const tools = drawer.querySelector('.mv-catalog-actions');
  const actionRow = [...tools.querySelectorAll('button')];
  check(actionRow.map(action => action.textContent).join('/') === '多选/定位/排序', 'unclear song actions');
  check(rect(tools).y >= rect(songs).bottom - 1 && actionRow.every(action => action.disabled || reachable(action)), 'song toolbar overlaps list');
  await click(button('选择歌曲'), 'select songs');
  await click(drawer.querySelector('.mv-song'), 'select first row');
  check(drawer.querySelector('.mv-song').getAttribute('aria-selected') === 'true', 'selection played the song');
  await click([...tools.querySelectorAll('button')].find(action => action.textContent === '完成'), 'finish selection');
  await click(button('排序方式'), 'sidebar sort');
  check(drawer.closest('.mv-drawer-shade').inert && !!document.querySelector('.mv-modal'), 'sort did not isolate the dialog');
  await click(button('关闭弹窗'), 'return from sort');
  check(reachable(button('排序方式')), 'sort did not return to the drawer');
  await click(tabs[1], 'recent tab');
  check(!tools.querySelector('[aria-label="排序方式"]'), 'recent chronology offers inactive sorting');
  await click(tabs[0], 'restore library tab');
 } else {
  const nav = drawer.querySelector('nav');
  nav.scrollTop = nav.scrollHeight;
  check(reachable(nav.lastElementChild), 'last navigation action unreachable');
  nav.scrollTop = 0;
 }
 await record(style,theme,'drawer');
 const row = rows[rows.length - 1];
 row.occlusions = window.miniVoiceOcclusions || [];
 row.songViewport = drawer.querySelector('.mv-song-list')?.clientHeight;
 row.columns = getComputedStyle(drawer).gridTemplateColumns;
 button('关闭侧边栏').click();
 await delay(80);
 button('打开侧边栏').click();
 await delay(360);
 check(reachable(button('关闭侧边栏')), 'interrupted drawer did not reopen');
 window.dispatchEvent(new Event('minivoice-back'));
 await delay(360);
 check(document.querySelector('.mv-drawer-shade').inert, 'drawer remained interactive');
}
try{
 await wait(()=>document.querySelector('main[data-ready=true]'),'ready');
 const styles = [['simple','简易'],['library','音乐库']];
 if (!sidebarAudit) styles.push(['wall','音乐墙']);
 for(const [style,label] of styles)for(const [theme,themeLabel] of [['light','浅色模式'],['dark','深色模式']]){
  await close();await click(button('打开侧边栏'),'drawer');await click(button('设置'),'settings');await click([...document.querySelectorAll('.mv-style-picker button')].find(e=>e.textContent.trim()===label),label);await wait(()=>document.querySelector('main').dataset.style===style,'style switch '+style);await click(text(themeLabel),themeLabel);await close();await delay(500);
  if(style==='library'&&text('返回'))await click(text('返回'),'library catalog');
  await record(style,theme,'main');
  if (sidebarAudit) await auditSidebar(style, theme);
  await click(button('打开侧边栏'),'drawer');if (!sidebarAudit) await record(style,theme,'drawer');await click(button('设置'),'settings');await record(style,theme,'settings');await close();
  await click(button('搜索音乐'),'search');await record(style,theme,'search');document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));await delay(300);
  if(style!=='wall'){
   const now=button('展开正在播放');if(now)await click(now,'player');await record(style,theme,'player');
   if(button('展开歌词')){await click(button('展开歌词'),'lyrics');await record(style,theme,'lyrics');await click(button('收起歌词'),'collapse lyrics');}
  }else{await click(document.querySelector('.wp-dock-meter'),'dock');const locate=document.querySelector('.wp-dock-content .mv-now');await click(locate,'locate');await record(style,theme,'focus');}
  await click(button('播放队列'),'queue');await record(style,theme,'queue');await close();
  for(const [i,label] of (style==='simple'?['音乐库','最近播放']:['音乐库','最近播放','收藏','歌手','专辑']).entries()){if (!document.querySelector('.mv-drawer-shade[data-open=true]')) await click(button('打开侧边栏'),'navigation');const nav=[...document.querySelectorAll('.mv-drawer nav button')].find(e=>e.textContent.trim()===label);await click(nav,label);await record(style,theme,'section-'+i);}
  if(style!=='simple'){await click(button('打开侧边栏'),'create playlist');await click(text('新建歌单'),'create playlist');await record(style,theme,'create-playlist');await close();}
 }
 return {ok:!failures.length,rows,failures};
}catch(error){return {ok:false,error:error.message,rows,failures};}
