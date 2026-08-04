import type { PointerEvent } from 'react';
import { useEditor } from '../store/editor';
import { NodeView } from './NodeView';
import { SelectionOverlay } from './SelectionOverlay';

export function Artboard() {
  const doc = useEditor((s) => s.doc);
  const zoom = useEditor((s) => s.zoom);
  const selectedId = useEditor((s) => s.selectedId);
  const selectNode = useEditor((s) => s.selectNode);

  const { width, height, background } = doc.artboard;
  const selected = selectedId ? doc.nodes[selectedId] : undefined;

  // Only a press that lands on the backdrop itself clears the selection; presses
  // on a node stop propagation before they get here.
  const clearSelection = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) selectNode(null);
  };

  return (
    <div className="canvas" onPointerDown={clearSelection}>
      <div className="canvas-pad" onPointerDown={clearSelection}>
        <div
          className="artboard-frame"
          style={{ width: width * zoom, height: height * zoom }}
          onPointerDown={clearSelection}
        >
          <div
            className="artboard"
            style={{
              width,
              height,
              background,
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
            }}
            onPointerDown={clearSelection}
          >
            {doc.order.map((id) => {
              const node = doc.nodes[id];
              if (!node) return null;
              return <NodeView key={id} node={node} selected={id === selectedId} />;
            })}
            {selected && <SelectionOverlay node={selected} />}
          </div>
        </div>
      </div>
    </div>
  );
}
