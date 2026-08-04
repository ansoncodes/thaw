/**
 * Pointer arithmetic, kept pure and separate from the components so the awkward
 * cases (dragging a handle past the opposite edge) can be reasoned about without
 * a DOM.
 */

import type { Rect } from '@thaw/engine';

export type HandleDir = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const ALL_HANDLES: readonly HandleDir[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

/** Text height is derived from the type, so text exposes width handles only. */
export const WIDTH_ONLY_HANDLES: readonly HandleDir[] = ['w', 'e'];

export const MIN_SIZE = 8;

export const CURSOR: Record<HandleDir, string> = {
  nw: 'nwse-resize',
  n: 'ns-resize',
  ne: 'nesw-resize',
  e: 'ew-resize',
  se: 'nwse-resize',
  s: 'ns-resize',
  sw: 'nesw-resize',
  w: 'ew-resize',
};

/** Unit offsets of each handle within the node box, 0 = left/top, 1 = right/bottom. */
export const HANDLE_ANCHOR: Record<HandleDir, { fx: number; fy: number }> = {
  nw: { fx: 0, fy: 0 },
  n: { fx: 0.5, fy: 0 },
  ne: { fx: 1, fy: 0 },
  e: { fx: 1, fy: 0.5 },
  se: { fx: 1, fy: 1 },
  s: { fx: 0.5, fy: 1 },
  sw: { fx: 0, fy: 1 },
  w: { fx: 0, fy: 0.5 },
};

export function moveRect(start: Rect, dx: number, dy: number): Rect {
  return { ...start, x: start.x + dx, y: start.y + dy };
}

/**
 * Resize `start` by dragging `dir` a delta of (dx, dy) in artboard units.
 *
 * Dragging an edge past its opposite one pins the rect at MIN_SIZE rather than
 * flipping it: a negative width has no meaning downstream, and flipping mid-drag
 * makes the handle under the cursor change identity.
 */
export function resizeRect(
  start: Rect,
  dir: HandleDir,
  dx: number,
  dy: number,
  opts: { lockHeight?: boolean } = {},
): Rect {
  let { x, y, w, h } = start;

  if (dir.includes('e')) w = start.w + dx;
  if (dir.includes('w')) {
    w = start.w - dx;
    x = start.x + dx;
  }

  if (!opts.lockHeight) {
    if (dir.includes('s')) h = start.h + dy;
    if (dir.includes('n')) {
      h = start.h - dy;
      y = start.y + dy;
    }
  }

  if (w < MIN_SIZE) {
    if (dir.includes('w')) x = start.x + start.w - MIN_SIZE;
    w = MIN_SIZE;
  }
  if (h < MIN_SIZE) {
    if (dir.includes('n')) y = start.y + start.h - MIN_SIZE;
    h = MIN_SIZE;
  }

  return { x, y, w, h };
}

let gestureSeq = 0;

/**
 * Tracks one press-drag-release in artboard units, correcting for canvas zoom.
 * Returns a key that coalesces every update of this gesture into one undo entry.
 */
export function startGesture(
  event: { clientX: number; clientY: number },
  zoom: number,
  onMove: (dx: number, dy: number, key: string) => void,
): void {
  const key = `gesture:${++gestureSeq}`;
  const startX = event.clientX;
  const startY = event.clientY;

  const handleMove = (e: PointerEvent) => {
    onMove((e.clientX - startX) / zoom, (e.clientY - startY) / zoom, key);
  };
  const handleUp = () => {
    window.removeEventListener('pointermove', handleMove);
    window.removeEventListener('pointerup', handleUp);
    window.removeEventListener('pointercancel', handleUp);
  };

  window.addEventListener('pointermove', handleMove);
  window.addEventListener('pointerup', handleUp);
  window.addEventListener('pointercancel', handleUp);
}
