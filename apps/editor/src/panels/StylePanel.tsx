import type {
  DesignNode,
  FontWeight,
  ImageNode,
  ObjectFit,
  RectNode,
  SizingMode,
  TextAlign,
  TextNode,
} from '@thaw/engine';
import { setNodeRect, useEditor } from '../store/editor';
import { ColorField, NumberField, SelectField, TextAreaField, TextField } from './fields';

const SIZING: readonly SizingMode[] = ['fixed', 'fill', 'hug'];
const WEIGHTS: readonly FontWeight[] = [400, 500, 600, 700];
const ALIGNS: readonly TextAlign[] = ['left', 'center', 'right'];
const FITS: readonly ObjectFit[] = ['cover', 'contain'];

/** One coalesce key per node+field, so continuous typing is a single undo entry. */
const key = (node: DesignNode, field: string) => `field:${node.id}:${field}`;

function RectFields({ node }: { node: RectNode }) {
  const mutate = useEditor((s) => s.mutate);
  return (
    <>
      <ColorField
        label="Fill"
        value={node.style.fill}
        onChange={(fill) =>
          mutate(node.id, 'Fill', (n) => (n.type === 'rect' ? { ...n, style: { ...n.style, fill } } : n), key(node, 'fill'))
        }
      />
      <NumberField
        label="Radius"
        min={0}
        value={node.style.radius}
        onChange={(radius) =>
          mutate(node.id, 'Radius', (n) => (n.type === 'rect' ? { ...n, style: { ...n.style, radius } } : n), key(node, 'radius'))
        }
      />
    </>
  );
}

function TextFields({ node }: { node: TextNode }) {
  const mutate = useEditor((s) => s.mutate);
  const patch = (field: string, label: string, fn: (n: TextNode) => TextNode) =>
    mutate(node.id, label, (n) => (n.type === 'text' ? fn(n) : n), key(node, field));

  return (
    <>
      <TextAreaField
        label="Content"
        value={node.content}
        onChange={(content) => patch('content', 'Text', (n) => ({ ...n, content }))}
      />
      <ColorField
        label="Color"
        value={node.style.color}
        onChange={(color) => patch('color', 'Color', (n) => ({ ...n, style: { ...n.style, color } }))}
      />
      <NumberField
        label="Size"
        min={1}
        value={node.style.fontSize}
        onChange={(fontSize) => patch('fontSize', 'Font size', (n) => ({ ...n, style: { ...n.style, fontSize } }))}
      />
      <SelectField
        label="Weight"
        value={node.style.fontWeight}
        options={WEIGHTS}
        onChange={(fontWeight) => patch('fontWeight', 'Font weight', (n) => ({ ...n, style: { ...n.style, fontWeight } }))}
      />
      <NumberField
        label="Line height"
        min={0.8}
        step={0.05}
        value={node.style.lineHeight}
        onChange={(lineHeight) => patch('lineHeight', 'Line height', (n) => ({ ...n, style: { ...n.style, lineHeight } }))}
      />
      <SelectField
        label="Align"
        value={node.style.align}
        options={ALIGNS}
        onChange={(align) => patch('align', 'Align', (n) => ({ ...n, style: { ...n.style, align } }))}
      />
    </>
  );
}

function ImageFields({ node }: { node: ImageNode }) {
  const mutate = useEditor((s) => s.mutate);
  const patch = (field: string, label: string, fn: (n: ImageNode) => ImageNode) =>
    mutate(node.id, label, (n) => (n.type === 'image' ? fn(n) : n), key(node, field));

  return (
    <>
      <TextField
        label="URL"
        value={node.src}
        placeholder="https://…"
        onChange={(src) => patch('src', 'Image URL', (n) => ({ ...n, src }))}
      />
      <NumberField
        label="Radius"
        min={0}
        value={node.style.radius}
        onChange={(radius) => patch('radius', 'Radius', (n) => ({ ...n, style: { ...n.style, radius } }))}
      />
      <SelectField
        label="Fit"
        value={node.style.fit}
        options={FITS}
        onChange={(fit) => patch('fit', 'Fit', (n) => ({ ...n, style: { ...n.style, fit } }))}
      />
    </>
  );
}

export function StylePanel() {
  const doc = useEditor((s) => s.doc);
  const selectedId = useEditor((s) => s.selectedId);
  const mutate = useEditor((s) => s.mutate);
  const node = selectedId ? doc.nodes[selectedId] : undefined;

  if (!node) {
    return (
      <aside className="panel">
        <h2 className="panel-title">Artboard</h2>
        <div className="panel-empty">
          <p>
            {doc.artboard.width} × {doc.artboard.height}
          </p>
          <p>{doc.order.length} nodes</p>
          <p className="hint">Select a node to edit it.</p>
        </div>
      </aside>
    );
  }

  const hugHeight = node.type === 'text' && node.sizing.height === 'hug';

  return (
    <aside className="panel">
      <h2 className="panel-title">
        {node.type}
        <span className="panel-id">{node.name ?? node.id}</span>
      </h2>

      <section className="panel-section">
        <div className="field-row">
          <NumberField label="X" value={node.x} onChange={(x) => setNodeRect(node.id, { ...node, x })} />
          <NumberField label="Y" value={node.y} onChange={(y) => setNodeRect(node.id, { ...node, y })} />
        </div>
        <div className="field-row">
          <NumberField label="W" min={8} value={node.w} onChange={(w) => setNodeRect(node.id, { ...node, w })} />
          <NumberField
            label="H"
            min={8}
            value={node.h}
            onChange={(h) => setNodeRect(node.id, { ...node, h })}
          />
        </div>
        {hugHeight && <p className="hint">Height follows the text.</p>}
      </section>

      <section className="panel-section">
        <div className="field-row">
          <SelectField
            label="Width"
            value={node.sizing.width}
            options={SIZING}
            onChange={(width) =>
              mutate(node.id, 'Width sizing', (n) => ({ ...n, sizing: { ...n.sizing, width } }))
            }
          />
          <SelectField
            label="Height"
            value={node.sizing.height}
            options={SIZING}
            disabled={node.type === 'text'}
            onChange={(height) =>
              mutate(node.id, 'Height sizing', (n) => ({ ...n, sizing: { ...n.sizing, height } }))
            }
          />
        </div>
      </section>

      <section className="panel-section">
        {node.type === 'rect' && <RectFields node={node} />}
        {node.type === 'text' && <TextFields node={node} />}
        {node.type === 'image' && <ImageFields node={node} />}
      </section>
    </aside>
  );
}
