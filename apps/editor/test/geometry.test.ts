import type { Rect } from '@thaw/engine';
import { MIN_SIZE, moveRect, resizeRect } from '../src/canvas/geometry';

const START: Rect = { x: 100, y: 100, w: 200, h: 100 };

describe('moveRect', () => {
  it('translates without resizing', () => {
    expect(moveRect(START, 25, -40)).toEqual({ x: 125, y: 60, w: 200, h: 100 });
  });
});

describe('resizeRect', () => {
  it('grows from the south-east corner without moving the origin', () => {
    expect(resizeRect(START, 'se', 50, 20)).toEqual({ x: 100, y: 100, w: 250, h: 120 });
  });

  it('moves the origin when dragging the north-west corner', () => {
    expect(resizeRect(START, 'nw', 30, 10)).toEqual({ x: 130, y: 110, w: 170, h: 90 });
  });

  it('only touches one axis for edge handles', () => {
    expect(resizeRect(START, 'e', 40, 999)).toEqual({ x: 100, y: 100, w: 240, h: 100 });
    expect(resizeRect(START, 's', 999, 40)).toEqual({ x: 100, y: 100, w: 200, h: 140 });
  });

  it('pins at MIN_SIZE instead of flipping when dragged past the far edge', () => {
    // Dragging the east handle 500px left would give a width of -300.
    const flipped = resizeRect(START, 'e', -500, 0);
    expect(flipped.w).toBe(MIN_SIZE);
    expect(flipped.x).toBe(START.x);
  });

  it('keeps the far edge anchored when a west drag is clamped', () => {
    // The right edge (300) must not move, so x lands at 300 - MIN_SIZE.
    const clamped = resizeRect(START, 'w', 500, 0);
    expect(clamped.w).toBe(MIN_SIZE);
    expect(clamped.x).toBe(START.x + START.w - MIN_SIZE);
  });

  it('keeps the bottom edge anchored when a north drag is clamped', () => {
    const clamped = resizeRect(START, 'n', 0, 500);
    expect(clamped.h).toBe(MIN_SIZE);
    expect(clamped.y).toBe(START.y + START.h - MIN_SIZE);
  });

  it('ignores vertical drag entirely when height is locked', () => {
    // Text nodes derive their height, so a corner drag may only change width.
    const resized = resizeRect(START, 'se', 40, 80, { lockHeight: true });
    expect(resized).toEqual({ x: 100, y: 100, w: 240, h: 100 });
  });

  it('does not move the origin vertically when height is locked', () => {
    const resized = resizeRect(START, 'nw', 20, 60, { lockHeight: true });
    expect(resized.y).toBe(START.y);
    expect(resized.h).toBe(START.h);
    expect(resized.x).toBe(120);
  });
});
