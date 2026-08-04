import type { DesignNode, TextNode } from '@thaw/engine';
import { useLayoutEffect, useRef, type CSSProperties, type PointerEvent } from 'react';
import { setNodeRect, useEditor } from '../store/editor';
import { moveRect, startGesture } from './geometry';

/**
 * Text boxes report their own height.
 *
 * The authored height is only ever a cache of what the type actually needs; if
 * the content or the font changes the box has to follow, or the engine inherits
 * a bounding box that does not match what a browser will render.
 */
function TextBody({ node }: { node: TextNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const setMeasuredHeight = useEditor((s) => s.setMeasuredHeight);
  const hug = node.sizing.height === 'hug';

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !hug) return;
    // offsetHeight is layout px, so the canvas scale transform does not skew it.
    const measure = () => setMeasuredHeight(node.id, el.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [node.id, hug, setMeasuredHeight]);

  const style: CSSProperties = {
    color: node.style.color,
    fontSize: node.style.fontSize,
    fontWeight: node.style.fontWeight,
    lineHeight: node.style.lineHeight,
    textAlign: node.style.align,
  };

  return (
    <div ref={ref} className="node-text" style={style}>
      {node.content === '' ? ' ' : node.content}
    </div>
  );
}

function NodeBody({ node }: { node: DesignNode }) {
  switch (node.type) {
    case 'rect':
      return (
        <div
          className="node-rect"
          style={{ background: node.style.fill, borderRadius: node.style.radius }}
        />
      );
    case 'text':
      return <TextBody node={node} />;
    case 'image':
      return node.src === '' ? (
        <div className="node-image-empty" style={{ borderRadius: node.style.radius }}>
          <span>image</span>
        </div>
      ) : (
        <img
          className="node-image"
          src={node.src}
          alt=""
          draggable={false}
          style={{ borderRadius: node.style.radius, objectFit: node.style.fit }}
        />
      );
  }
}

interface Props {
  node: DesignNode;
  selected: boolean;
}

export function NodeView({ node, selected }: Props) {
  const zoom = useEditor((s) => s.zoom);
  const selectNode = useEditor((s) => s.selectNode);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    selectNode(node.id);
    const start = { x: node.x, y: node.y, w: node.w, h: node.h };
    startGesture(e, zoom, (dx, dy, key) => {
      setNodeRect(node.id, moveRect(start, dx, dy), key);
    });
  };

  return (
    <div
      // The engine emits the same attribute, so week 4's pixel diff can pair an
      // artboard region with the element that claims to reproduce it.
      data-thaw-id={node.id}
      className={`node${selected ? ' is-selected' : ''}`}
      style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
      onPointerDown={handlePointerDown}
    >
      <NodeBody node={node} />
    </div>
  );
}
