import type { DesignNode } from '@thaw/engine';
import type { PointerEvent } from 'react';
import { setNodeRect, useEditor } from '../store/editor';
import {
  ALL_HANDLES,
  CURSOR,
  HANDLE_ANCHOR,
  WIDTH_ONLY_HANDLES,
  resizeRect,
  startGesture,
  type HandleDir,
} from './geometry';

const HANDLE_PX = 9;

export function SelectionOverlay({ node }: { node: DesignNode }) {
  const zoom = useEditor((s) => s.zoom);

  // Chrome and handles are UI, not design: they must stay one size on screen
  // whatever the canvas is scaled to.
  const handleSize = HANDLE_PX / zoom;
  const hairline = 1 / zoom;
  const lockHeight = node.type === 'text' && node.sizing.height === 'hug';
  const handles = lockHeight ? WIDTH_ONLY_HANDLES : ALL_HANDLES;

  const onHandleDown = (e: PointerEvent<HTMLDivElement>, dir: HandleDir) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    const start = { x: node.x, y: node.y, w: node.w, h: node.h };
    startGesture(e, zoom, (dx, dy, key) => {
      setNodeRect(node.id, resizeRect(start, dir, dx, dy, { lockHeight }), key);
    });
  };

  return (
    <div
      className="selection"
      style={{
        left: node.x,
        top: node.y,
        width: node.w,
        height: node.h,
        outlineWidth: hairline * 2,
      }}
    >
      {handles.map((dir) => {
        const { fx, fy } = HANDLE_ANCHOR[dir];
        return (
          <div
            key={dir}
            className="handle"
            style={{
              width: handleSize,
              height: handleSize,
              left: node.w * fx - handleSize / 2,
              top: node.h * fy - handleSize / 2,
              borderWidth: hairline,
              cursor: CURSOR[dir],
            }}
            onPointerDown={(e) => onHandleDown(e, dir)}
          />
        );
      })}
    </div>
  );
}
