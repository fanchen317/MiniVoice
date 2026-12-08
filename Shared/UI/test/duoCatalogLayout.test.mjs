import test from 'node:test';
import assert from 'node:assert/strict';
import { duoCatalogLayout, landscapePlayerMetrics } from '../src/components/duoCatalogLayout.js';

test('closed portrait (466x678) centers scene, balances vertical drawer pad, and shifts top-right chrome', () => {
 const g = duoCatalogLayout(466, 678, { top: 0, bottom: 34, left: 0, right: 84 }, [
  { x: 399.67, y: 29.33, width: 37, height: 37 },
  { x: 382, y: 0, width: 84, height: 174 },
 ]);
 assert.equal(g.paddingLeft, 16);
 assert.equal(g.paddingRight, 16);
 assert.equal(g.paddingTop, 22);
 assert.equal(g.paddingBottom, 34);
 assert.equal(g.toolbarLeft, 0);
 assert.equal(g.toolbarRight, 80);
 assert.equal(g.bodyTopRight, 80);
 assert.equal(g.drawerPadY, 34);
 assert.equal(g.modalSafeTop, 174);
});

test('closed landscape (678x466) shifts only leading toolbar past top-left camera and uses full 18px-inset width below y=84', () => {
 const g = duoCatalogLayout(678, 466, { top: 0, bottom: 34, left: 84, right: 0 }, [
  { x: 29.33, y: 29.33, width: 37, height: 37 },
  { x: 0, y: 0, width: 84, height: 82 },
 ]);
 assert.equal(g.paddingLeft, 18);
 assert.equal(g.paddingRight, 18);
 assert.equal(g.paddingBottom, 16);
 assert.equal(g.toolbarLeft, 76);
 assert.equal(g.toolbarRight, 0);
 assert.ok(g.paddingTop + 48 + g.toolbarGap >= 84);
 assert.equal(g.drawerSafeLeft, 84);
 assert.equal(g.drawerPadY, 34);
 assert.equal(g.modalSafeTop, 82);
 assert.ok(g.lpCover >= 220);
});

test('half portrait table mode (669x951) fills lower half tightly and sizes cover flush with lyrics', () => {
 const g = duoCatalogLayout(669, 951, { top: 82, bottom: 34, left: 0, right: 0 }, [
  { x: 525, y: 0, width: 144, height: 82 },
 ], { tableMode: true, foldMid: 475.5, foldGap: 20 });
 assert.equal(g.paddingLeft, 18);
 assert.equal(g.paddingRight, 18);
 assert.equal(g.paddingBottom, 14);
 assert.equal(g.toolbarGap, 10);
 assert.equal(g.drawerPadY, 34);
 assert.ok(g.lpCover >= 240 && g.lpLeft >= 240);
});

test('open portrait (669x951) removes 82px full-width top void and centers drawer vertically', () => {
 const g = duoCatalogLayout(669, 951, { top: 82, bottom: 34, left: 0, right: 0 }, [
  { x: 525, y: 0, width: 144, height: 82 },
 ]);
 assert.equal(g.paddingTop, 22);
 assert.equal(g.paddingLeft, 16);
 assert.equal(g.paddingRight, 16);
 assert.equal(g.toolbarLeft, 0);
 assert.equal(g.toolbarRight, 140);
 assert.ok(g.paddingTop + 64 + g.toolbarGap >= 82);
 assert.equal(g.bodyTopRight, 0);
 assert.equal(g.drawerPadY, 34);
});

test('open and book landscape (951x669) utilize full 20px-inset width and locally shift only top-right controls past the 84px status cluster', () => {
 const open = duoCatalogLayout(951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [
  { x: 867, y: 0, width: 84, height: 124 },
 ]);
 assert.equal(open.paddingLeft, 20);
 assert.equal(open.paddingRight, 20);
 assert.equal(open.paddingBottom, 16);
 assert.equal(open.toolbarLeft, 0);
 assert.equal(open.toolbarRight, 76);
 assert.equal(open.bodyTopRight, 76);
 assert.ok(open.lyricRailTop >= 56);
 assert.ok(open.lpCover >= 390 && open.lpLeft >= 390);

 const book = duoCatalogLayout(951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [
  { x: 867, y: 0, width: 84, height: 124 },
 ], { foldLeft: 455.5 });
 assert.equal(book.paddingLeft, 20);
 assert.equal(book.paddingRight, 20);
 assert.equal(book.toolbarRight, 76);
 assert.equal(book.bodyTopRight, 76);
 assert.ok(book.lpCover >= 415 && book.lpLeft <= 435.5);
});

test('landscapePlayerMetrics preserves 220px minimum transport width on short bar iPhone landscape (852x393)', () => {
 const lp = landscapePlayerMetrics(702, 311);
 assert.equal(lp.leftWidth, 220);
 assert.ok(lp.coverSize >= 180 && lp.coverSize <= 200);
});

test('falls back to global safe insets when no localized occlusions are reported in portrait', () => {
 const g = duoCatalogLayout(800, 1100, { top: 59, bottom: 34, left: 0, right: 0 }, []);
 assert.equal(g.paddingTop, 73);
 assert.equal(g.paddingLeft, 16);
 assert.equal(g.paddingRight, 16);
 assert.equal(g.drawerSafeTop, 59);
 assert.equal(g.drawerPadY, 71);
});

import { duoChromeGeometry } from '../src/components/duoChromeGeometry.js';
import { duoWallFocusRegion } from '../src/components/duoCatalogLayout.js';
import { mobileWallViewport } from '../src/wallLayout.js';
import { mobileWallScale } from '../src/mobileWallZoom.js';

test('duoWallFocusRegion centers focused card cleanly without overlapping toolbar, expanded dock, or occlusions in all 6 Duo postures', () => {
 const cases = [
  ['outer-portrait', 466, 678, { top: 0, bottom: 34, left: 0, right: 84 }, [{ x: 382, y: 0, width: 84, height: 174 }], {}, 233],
  ['outer-landscape', 678, 466, { top: 0, bottom: 34, left: 84, right: 0 }, [{ x: 0, y: 0, width: 84, height: 82 }], {}, 339],
  ['table-portrait', 669, 951, { top: 82, bottom: 34, left: 0, right: 0 }, [{ x: 525, y: 0, width: 144, height: 82 }], { tableMode: true, foldMid: 475.5, foldGap: 20 }, 334.5],
  ['book-landscape', 951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [{ x: 867, y: 0, width: 84, height: 124 }], { foldLeft: 455.5 }, 237.75],
  ['open-portrait', 669, 951, { top: 82, bottom: 34, left: 0, right: 0 }, [{ x: 525, y: 0, width: 144, height: 82 }], {}, 334.5],
  ['open-landscape', 951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [{ x: 867, y: 0, width: 84, height: 124 }], {}, 475.5],
 ];
 const compactWidths = [];
 for (const [name, w, h, safe, occ, opts, expectedCenterX] of cases) {
  const foldMid = opts.tableMode ? opts.foldMid : 0;
  const paneH = h - foldMid;
  const paneOcc = occ.map(o => ({ ...o, y: o.y - foldMid })).filter(o => o.y + o.height > 0);
  const cat = duoCatalogLayout(w, h, safe, occ, opts);
  const chr = duoChromeGeometry(w, paneH, paneOcc, opts.foldGap || 0);
  const wf = duoWallFocusRegion(w, paneH, cat, chr, { tableMode: !!opts.tableMode, foldGap: opts.foldGap || 0, occlusions: paneOcc });
  const vp = mobileWallViewport(w, paneH, {}, {
   centered: true,
   maxSide: wf.maxSide,
   regionLeft: wf.contentLeft,
   regionRight: opts.foldLeft ? Math.min(opts.foldLeft, wf.contentRight) : wf.contentRight,
   regionTop: wf.contentTop,
   regionBottom: wf.contentBottom,
   minCardTop: wf.minCardTop,
  });
  const cardTop = vp.y - vp.side / 2, cardBottom = vp.y + vp.side / 2;
  const cardLeft = vp.x - vp.side / 2, cardRight = vp.x + vp.side / 2;
  const dockTop = paneH - wf.expandedBottomGap - 84;
  if (name.startsWith('outer-') || name === 'table-portrait') compactWidths.push(vp.side * mobileWallScale(100));
  assert.ok(Math.abs(vp.x - expectedCenterX) <= 1, `${name} centerX=${vp.x} expected=${expectedCenterX}`);
  assert.ok(cardTop >= wf.menuTop + wf.wallBtn + 10, `${name} cardTop=${cardTop} collides toolbar bottom=${wf.menuTop + wf.wallBtn}`);
  assert.ok(cardBottom <= dockTop - 10, `${name} cardBottom=${cardBottom} collides expanded dockTop=${dockTop}`);
  if (name === 'outer-portrait') {
   assert.equal(wf.settingsRight, 16, 'outer-portrait settings button sinks to bottom-right corner');
   const settingsLeft = w - wf.settingsRight - 56;
   const settingsLiftedTop = paneH - ((paneH - chr.settings.y - 56) + 98) - 56;
   assert.ok(cardBottom <= settingsLiftedTop - 6 || cardRight <= settingsLeft, `outer-portrait focused card overlaps lifted settings button: card=(${cardRight},${cardBottom}) settings=(${settingsLeft},${settingsLiftedTop})`);
  }
  for (const o of paneOcc) {
   const overlaps = cardLeft < o.x + o.width && cardRight > o.x && cardTop < o.y + o.height && cardBottom > o.y;
   assert.equal(overlaps, false, `${name} focused card overlaps occlusion ${JSON.stringify(o)}`);
  }
 }
 assert.equal(new Set(compactWidths).size, 1, `100% card sizes differ: ${compactWidths}`);
 assert.ok(compactWidths[0] >= 230, 'compact focus remains readable');
});

test('Duo outer landscape keeps expanded and compact controls at the bottom around either corner', () => {
 const width = 678, height = 466;
 for (const x of [0, width - 84]) {
  const occlusions = [{ x, y: height - 80, width: 84, height: 80 }];
  const safe = { [x === 0 ? 'left' : 'right']: 84, bottom: 34 };
  const catalog = duoCatalogLayout(width, height, safe, occlusions);
  const chrome = duoChromeGeometry(width, height, occlusions);
  const wall = duoWallFocusRegion(width, height, catalog, chrome, { occlusions });
  assert.equal(wall.dockBottomGap, 14);
  assert.equal(wall.expandedBottomGap, 14);
  assert.equal(wall.settingsBottomGap, 14);
  const settingsLeft = width - wall.settingsRight - 56;
  const dockLeft = wall.dockCenter - wall.dockWidth / 2;
  const dockRight = wall.dockCenter + wall.dockWidth / 2;
  assert.ok(dockRight + 12 <= settingsLeft);
  for (const [left, right] of [[wall.dockLeft, wall.dockLeft + 56], [dockLeft, dockRight], [settingsLeft, settingsLeft + 56]]) {
   assert.ok(right <= x || left >= x + 84, `control overlaps the reserved corner at ${x}: [${left}, ${right}]`);
  }
 }
});
