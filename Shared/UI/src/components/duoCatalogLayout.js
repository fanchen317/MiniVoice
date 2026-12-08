import {duoLandscapeWallBottom} from './duoChromeGeometry.js';

// Compute proportional left-column & square-cover dimensions for iOS landscape
// 2-column Now Playing so cover top & transport bottom align flush with lyrics.
export function landscapePlayerMetrics(usableWidth, bodyHeight, { bookLeftWidth = 0 } = {}) {
 const h = Math.max(180, bodyHeight || 0);
 const w = Math.max(320, usableWidth || 0);
 const chromeHeight = h < 340 ? 124 : h < 420 ? 132 : 148;
 const idealCover = Math.max(140, h - chromeHeight);
 if (bookLeftWidth > 0) {
  const maxBookCol = Math.max(212, bookLeftWidth - 8);
  const leftWidth = Math.round(Math.max(212, Math.min(maxBookCol, idealCover + 8)));
  const coverSize = Math.round(Math.min(leftWidth, idealCover));
  return { leftWidth, coverSize, columnGap: 20 };
 }
 const columnGap = w >= 780 ? 26 : 20;
 const maxLeft = Math.floor((w - columnGap) * 0.49);
 const leftWidth = Math.round(Math.max(220, Math.min(idealCover, maxLeft)));
 const coverSize = Math.round(Math.min(leftWidth, idealCover));
 return { leftWidth, coverSize, columnGap };
}

// Localize corner system occlusions on iPhone Duo for library & simple styles
// so main content, buttons, modals, and drawers utilize display area cleanly.
export function duoCatalogLayout(
 width,
 height,
 safe = {},
 occlusions = [],
 { tableMode = false, foldMid = 0, foldGap = 0, foldLeft = 0 } = {},
) {
 const paneTop = tableMode ? foldMid : 0;
 const paneWidth = Math.max(1, width || 0);
 const paneHeight = Math.max(1, (height || 0) - paneTop);
 const isLandscape = paneWidth > paneHeight;
 const safeTop = tableMode ? 0 : Math.max(0, safe.top || 0);
 const safeBottom = Math.max(0, safe.bottom || 0);
 const safeLeft = Math.max(0, safe.left || 0);
 const safeRight = Math.max(0, safe.right || 0);
 const active = (occlusions || [])
  .map(o => ({
   x: o.x,
   y: Math.max(0, o.y - paneTop),
   width: o.width,
   height: Math.min(paneHeight, o.y + o.height - paneTop) - Math.max(0, o.y - paneTop),
  }))
  .filter(o => o.width > 0 && o.height > 0 && o.y < paneHeight - 1);

 let topLeftWidth = 0, topLeftBottom = 0;
 let topRightWidth = 0, topRightBottom = 0;
 let otherLeft = false, otherRight = false, otherTop = false;

 for (const o of active) {
  const right = o.x + o.width;
  const bottom = o.y + o.height;
  const localized = o.width < paneWidth * 0.5 && o.height < paneHeight * 0.5;
  const touchesTop = o.y < 16;
  const touchesLeft = o.x < 16;
  const touchesRight = right > paneWidth - 16;

  if (localized && touchesTop && touchesLeft && !touchesRight) {
   topLeftWidth = Math.max(topLeftWidth, right);
   topLeftBottom = Math.max(topLeftBottom, bottom);
  } else if (localized && touchesTop && touchesRight && !touchesLeft) {
   topRightWidth = Math.max(topRightWidth, paneWidth - o.x);
   topRightBottom = Math.max(topRightBottom, bottom);
  } else {
   if (touchesLeft) otherLeft = true;
   if (touchesRight) otherRight = true;
   if (touchesTop) otherTop = true;
  }
 }

 const localizeLeft = topLeftWidth > 0 && !otherLeft;
 const localizeRight = topRightWidth > 0 && !otherRight;
 const localizeTop = (topLeftWidth > 0 || topRightWidth > 0) && !otherTop;

 // 1. Half-folded portrait (tableMode): lower half has no occlusions; minimize top/bottom waste.
 if (tableMode) {
  const paddingLeft = 18;
  const paddingRight = 18;
  const paddingBottom = 14;
  const toolbarHeight = 48;
  const toolbarGap = 10;
  const sceneTopOffset = foldGap + 6;
  const usableWidth = Math.max(1, paneWidth - paddingLeft - paddingRight);
  const bodyHeight = Math.max(1, paneHeight - sceneTopOffset - toolbarHeight - toolbarGap - paddingBottom);
  const lp = landscapePlayerMetrics(usableWidth, bodyHeight);
  const drawerPadY = Math.max(foldGap + 12, safeBottom, 16);
  return {
   paddingTop: 0,
   paddingBottom,
   paddingLeft,
   paddingRight,
   toolbarLeft: 0,
   toolbarRight: 0,
   toolbarGap,
   bodyTopLeft: 0,
   bodyTopRight: 0,
   lyricRailTop: 48,
   drawerSafeTop: 0,
   drawerSafeLeft: 0,
   drawerSafeRight: 0,
   drawerPadY,
   drawerRecessX: 10,
   modalSafeTop: 0,
   lpLeft: lp.leftWidth,
   lpCover: lp.coverSize,
   lpGap: lp.columnGap,
  };
 }

 // 2. Compact outer display in landscape (e.g. 678x466): camera punch-hole is strictly
 // in the top-left 84x82 corner. Shift only the leading toolbar button and let the
 // body below y=84 use the full screen width from left=18 to right=18.
 if (isLandscape && paneWidth < 760) {
  const paddingTop = 18;
  const paddingBottom = 16;
  const paddingLeft = localizeLeft && topLeftBottom <= 96 ? 18 : safeLeft + 16;
  const paddingRight = localizeRight && topRightBottom <= 96 ? 18 : (safeRight > 0 ? safeRight + 14 : 18);
  const toolbarHeight = 48;
  const toolbarBottom = paddingTop + toolbarHeight;
  const clearTop = Math.max(
   localizeLeft && topLeftBottom <= 104 ? topLeftBottom : 0,
   localizeRight && topRightBottom <= 104 ? topRightBottom : 0,
  );
  const toolbarGap = Math.max(12, clearTop > 0 ? clearTop - toolbarBottom + 2 : 12);
  const toolbarLeft = localizeLeft && topLeftBottom <= 96 ? Math.max(0, topLeftWidth - paddingLeft + 10) : 0;
  const toolbarRight = localizeRight && topRightBottom <= 96 ? Math.max(0, topRightWidth - paddingRight + 10) : 0;
  const usableWidth = Math.max(1, paneWidth - paddingLeft - paddingRight);
  const bodyHeight = Math.max(1, paneHeight - (toolbarBottom + toolbarGap) - paddingBottom);
  const lp = landscapePlayerMetrics(usableWidth, bodyHeight);
  const drawerSafeLeft = localizeLeft ? topLeftWidth : safeLeft;
  const drawerSafeRight = localizeRight ? 0 : safeRight;
  const drawerPadY = Math.max(16, safeBottom);
  const drawerRecessX = Math.max(10, Math.ceil(drawerSafeLeft + 12 - paddingLeft + 4));
  const modalSafeTop = Math.max(localizeTop ? 0 : safeTop, topLeftBottom, topRightBottom);
  return {
   paddingTop,
   paddingBottom,
   paddingLeft,
   paddingRight,
   toolbarLeft,
   toolbarRight,
   toolbarGap,
   bodyTopLeft: 0,
   bodyTopRight: 0,
   lyricRailTop: 48,
   drawerSafeTop: 0,
   drawerSafeLeft,
   drawerSafeRight,
   drawerPadY,
   drawerRecessX,
   modalSafeTop,
   lpLeft: lp.leftWidth,
   lpCover: lp.coverSize,
   lpGap: lp.columnGap,
  };
 }

 // 3. Wide inner display in landscape (open-landscape & book-landscape, e.g. 951x669):
 // utilize the full display width below the local top-right/top-left status cluster
 // (same local avoidance pattern as outer-portrait), shifting only the top-corner
 // toolbar button and top-row trailing controls clear of the status cluster.
 if (isLandscape) {
  const paddingTop = 16;
  const paddingBottom = 16;
  const paddingLeft = localizeLeft ? 20 : (safeLeft > 0 ? safeLeft + 12 : 20);
  const paddingRight = localizeRight ? 20 : (safeRight > 0 ? safeRight + 12 : 20);
  const toolbarHeight = 48;
  const toolbarBottom = paddingTop + toolbarHeight;
  const toolbarLeft = localizeLeft ? Math.max(0, topLeftWidth - paddingLeft + 12) : 0;
  const toolbarRight = localizeRight ? Math.max(0, topRightWidth - paddingRight + 12) : 0;
  const toolbarGap = 12;
  const bodyTop = toolbarBottom + toolbarGap;
  const bodyTopLeft = localizeLeft && topLeftBottom > bodyTop ? Math.max(0, topLeftWidth - paddingLeft + 12) : 0;
  const bodyTopRight = localizeRight && topRightBottom > bodyTop ? Math.max(0, topRightWidth - paddingRight + 12) : 0;
  const lyricRailTop = Math.max(48, localizeRight && topRightBottom > bodyTop ? Math.ceil(topRightBottom - bodyTop + 8) : 0);
  const usableWidth = Math.max(1, paneWidth - paddingLeft - paddingRight);
  const bodyHeight = Math.max(1, paneHeight - bodyTop - paddingBottom);
  const bookLeftWidth = foldLeft > 0 ? Math.max(1, foldLeft - paddingLeft) : 0;
  const lp = landscapePlayerMetrics(usableWidth, bodyHeight, { bookLeftWidth });
  const drawerSafeLeft = localizeLeft ? topLeftWidth : safeLeft;
  const drawerSafeRight = localizeRight ? 0 : safeRight;
  const drawerPadY = Math.max(16, safeBottom);
  const drawerRecessX = Math.max(10, Math.ceil(drawerSafeLeft + 12 - paddingLeft));
  const modalSafeTop = Math.max(localizeTop ? 0 : safeTop, topLeftBottom, topRightBottom);
  return {
   paddingTop,
   paddingBottom,
   paddingLeft,
   paddingRight,
   toolbarLeft,
   toolbarRight,
   toolbarGap,
   bodyTopLeft,
   bodyTopRight,
   lyricRailTop,
   drawerSafeTop: 0,
   drawerSafeLeft,
   drawerSafeRight,
   drawerPadY,
   drawerRecessX,
   modalSafeTop,
   lpLeft: lp.leftWidth,
   lpCover: lp.coverSize,
   lpGap: lp.columnGap,
  };
 }

 // 4. Portrait postures (outer-portrait 466x678 & open-portrait 669x951)
 const paddingBottom = Math.max(16, safeBottom);
 const balancedTop = Math.max(16, safeBottom > 0 ? safeBottom - 12 : 16);
 const paddingTop = localizeTop ? balancedTop : safeTop + 14;
 const paddingLeft = localizeLeft ? 16 : safeLeft + 16;
 const paddingRight = localizeRight ? 16 : safeRight + 16;

 const toolbarLeft = localizeLeft ? Math.max(0, topLeftWidth - paddingLeft + 12) : 0;
 const toolbarRight = localizeRight ? Math.max(0, topRightWidth - paddingRight + 12) : 0;

 const toolbarHeight = 64;
 const toolbarBottom = paddingTop + toolbarHeight;
 const maxClearableBottom = Math.max(
  topLeftBottom <= 104 ? topLeftBottom : 0,
  topRightBottom <= 104 ? topRightBottom : 0,
 );
 const toolbarGap = Math.max(12, maxClearableBottom - toolbarBottom);
 const bodyTop = toolbarBottom + toolbarGap;

 const bodyTopLeft = localizeLeft && topLeftBottom > bodyTop ? Math.max(0, topLeftWidth - paddingLeft + 12) : 0;
 const bodyTopRight = localizeRight && topRightBottom > bodyTop ? Math.max(0, topRightWidth - paddingRight + 12) : 0;
 const lyricRailTop = Math.max(52, localizeRight && topRightBottom > bodyTop ? Math.ceil(topRightBottom - bodyTop + 8) : 0);

 const drawerSafeTop = localizeTop ? 0 : safeTop;
 const drawerSafeLeft = localizeLeft ? topLeftWidth : safeLeft;
 const drawerSafeRight = localizeRight ? 0 : safeRight;
 const drawerPadY = Math.max(16, drawerSafeTop + 12, paddingBottom);
 const drawerRecessX = Math.max(10, Math.ceil(drawerSafeLeft + 12 - paddingLeft));
 const modalSafeTop = Math.max(localizeTop ? 0 : safeTop, topLeftBottom, topRightBottom);

 return {
  paddingTop,
  paddingBottom,
  paddingLeft,
  paddingRight,
  toolbarLeft,
  toolbarRight,
  toolbarGap,
  bodyTopLeft,
  bodyTopRight,
  lyricRailTop,
  drawerSafeTop,
  drawerSafeLeft,
  drawerSafeRight,
  drawerPadY,
  drawerRecessX,
  modalSafeTop,
  lpLeft: 260,
  lpCover: 240,
  lpGap: 22,
 };
}

// Compute Music Wall focused-card & expanded-dock bounds on iPhone Duo from the
// aligned toolbar buttons (duoCatalogLayout) and bottom dock (duoChromeGeometry).
// The outer landscape pane fits 278px between the toolbar and expanded dock.
// Use the same zoom basis on the outer portrait and lower half-fold pane.
const COMPACT_WALL_MAX_SIDE = 278;

export function duoWallFocusRegion(
 chromeWidth,
 chromeHeight,
 catalogLayout,
 chrome,
 { tableMode = false, foldGap = 0, occlusions = [] } = {},
) {
 const wallLandscape = chromeWidth > chromeHeight;
 const compactWall = tableMode || Math.min(chromeWidth, chromeHeight) < 540;
 const wallBtn = tableMode || wallLandscape ? 48 : 58;
 const menuLeft = catalogLayout.paddingLeft + catalogLayout.toolbarLeft;
 const menuTop = tableMode ? foldGap + 6 : catalogLayout.paddingTop + ((wallLandscape ? 48 : 64) - wallBtn) / 2;
 const searchRight = catalogLayout.paddingRight + catalogLayout.toolbarRight;
 const contentLeft = catalogLayout.paddingLeft;
 const contentRight = Math.max(contentLeft + 120, chromeWidth - catalogLayout.paddingRight);
 const contentTop = Math.round(menuTop + wallBtn + 12);
 const centerX = (contentLeft + contentRight) / 2;
 const contentWidth = Math.max(1, contentRight - contentLeft);
 let settingsRight = Math.max(14, catalogLayout.paddingRight);
 const bottom = compactWall && wallLandscape && !tableMode
  ? duoLandscapeWallBottom(chromeWidth, chromeHeight, centerX, contentWidth, settingsRight, occlusions)
  : null;
 const dock = bottom?.dock ?? chrome.dock;
 const settings = bottom?.settings ?? chrome.settings;
 const dockBottomGap = chromeHeight - dock.y - dock.height;
 const expandedBottomGap = bottom ? chromeHeight - bottom.expanded.y - bottom.expanded.height : dockBottomGap;
 const dockTop = chromeHeight - expandedBottomGap - 84;
 const settingsBottomGap = chromeHeight - settings.y - settings.height;
 const overlapOcc = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
 const restBox = { ...settings, x: chromeWidth - settingsRight - settings.width };
 if (bottom) {
  settingsRight = chromeWidth - settings.x - settings.width;
 } else if (occlusions.some(o => o.width > 0 && o.height > 0 && overlapOcc(restBox, o))) {
  settingsRight = Math.max(settingsRight, Math.round(chromeWidth - settings.x - settings.width));
 }
 const dockWidth = bottom?.dockWidth ?? contentWidth;
 const expandedDockRight = centerX + Math.min(440, dockWidth) / 2;
 const settingsLeft = chromeWidth - settingsRight - 56;
 const settingsLifted = !tableMode && expandedDockRight + 12 > settingsLeft
  && dockTop + 84 + 12 > settings.y && dockTop < settings.y + settings.height + 12;
 const settingsLiftedTop = chromeHeight - (settingsBottomGap + 98) - 56;
 let contentBottom = Math.max(contentTop + 120, Math.round(dockTop - 12));
 const maxSide = compactWall ? COMPACT_WALL_MAX_SIDE : !wallLandscape ? Math.min(480, Math.round(chromeWidth * 0.72)) : 0;
 const side = Math.min(contentRight - contentLeft, contentBottom - contentTop, maxSide > 0 ? maxSide : Infinity);
 const cardLeft = centerX - side / 2;
 const cardRight = centerX + side / 2;
 let minCardTop = 0;
 for (const o of occlusions || []) {
  if (o.width <= 0 || o.height <= 0 || o.y >= 16) continue;
  const oBottom = o.y + o.height;
  if (oBottom > contentTop && cardRight > o.x && cardLeft < o.x + o.width) {
   minCardTop = Math.max(minCardTop, Math.ceil(oBottom + 6));
  }
 }
 if (settingsLifted && cardRight > settingsLeft) {
  contentBottom = Math.max(contentTop + 120, Math.min(contentBottom, Math.round(settingsLiftedTop - 8)));
 }
 return {
  wallBtn,
  menuLeft,
  menuTop,
  searchRight,
  settingsRight,
  settingsBottomGap,
  dockLeft: dock.x,
  dockBottomGap,
  expandedBottomGap,
  contentLeft,
  contentRight,
  contentTop: Math.max(contentTop, minCardTop),
  contentBottom,
  minCardTop,
  maxSide,
  dockCenter: centerX,
  dockWidth,
 };
}
