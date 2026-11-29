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

test('open and book landscape (951x669) align left at 20px, clear 84px right status strip at 96px, and size large square cover', () => {
 const open = duoCatalogLayout(951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [
  { x: 867, y: 0, width: 84, height: 124 },
 ]);
 assert.equal(open.paddingLeft, 20);
 assert.equal(open.paddingRight, 96);
 assert.equal(open.paddingBottom, 16);
 assert.equal(open.toolbarLeft, 0);
 assert.equal(open.toolbarRight, 0);
 assert.equal(open.bodyTopRight, 0);
 assert.ok(open.lpCover >= 390 && open.lpLeft >= 390);

 const book = duoCatalogLayout(951, 669, { top: 0, bottom: 34, left: 0, right: 84 }, [
  { x: 867, y: 0, width: 84, height: 124 },
 ], { foldLeft: 455.5 });
 assert.equal(book.paddingLeft, 20);
 assert.equal(book.paddingRight, 96);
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
