import {
  DEFAULT_FIXTURE,
  FIXTURES,
  createImage,
  createRect,
  createText,
  makeIdFactory,
  type DesignDocument,
  type DesignNode,
  type NodeId,
  type NodeType,
  type Rect,
} from '@thaw/engine';
import { create } from 'zustand';
import { applySide, commit, redo, undo, type Command, type Side } from './history';

export type ZOrderMove = 'front' | 'back' | 'forward' | 'backward';

interface EditorState {
  doc: DesignDocument;
  selectedId: NodeId | null;
  zoom: number;
  past: Command[];
  future: Command[];

  selectNode: (id: NodeId | null) => void;
  setZoom: (zoom: number) => void;

  addNode: (type: NodeType) => void;
  deleteNode: (id: NodeId) => void;
  moveZOrder: (id: NodeId, move: ZOrderMove) => void;

  /**
   * The single mutation entry point. Callers narrow the union themselves and
   * return a new node; returning the same reference is a no-op.
   */
  mutate: (
    id: NodeId,
    label: string,
    fn: (node: DesignNode) => DesignNode,
    coalesceKey?: string,
  ) => void;

  /**
   * Height measured from the rendered text, applied WITHOUT a history entry.
   * Measurement is a consequence of an edit, not an edit — putting it on the
   * stack would make one undo press bounce between two measured heights.
   */
  setMeasuredHeight: (id: NodeId, h: number) => void;

  loadDocument: (doc: DesignDocument) => void;
  undo: () => void;
  redo: () => void;
}

const MIN_SIZE = 8;

/** Ids are allocated by scanning the document, so there is no counter to reset on load. */
const allocateId = (doc: DesignDocument): NodeId => makeIdFactory(doc.order)();

/**
 * Geometry is integer-only and stays inside the artboard. Sub-pixel coordinates
 * would give the engine's edge clustering fake precision to reason about, and a
 * node dragged off the artboard has no meaning in a design that IS the artboard.
 */
function clampToArtboard(doc: DesignDocument, rect: Rect): Rect {
  const { width, height } = doc.artboard;
  const w = Math.max(MIN_SIZE, Math.min(Math.round(rect.w), width));
  const h = Math.max(MIN_SIZE, Math.min(Math.round(rect.h), height));
  return {
    x: Math.min(Math.max(0, Math.round(rect.x)), width - w),
    y: Math.min(Math.max(0, Math.round(rect.y)), height - h),
    w,
    h,
  };
}

function makeNode(type: NodeType, id: NodeId, doc: DesignDocument): DesignNode {
  // Drop new nodes near the middle of the artboard so they are never off-screen.
  const x = Math.round(doc.artboard.width / 2 - 160);
  const y = Math.round(doc.artboard.height / 3);
  switch (type) {
    case 'rect':
      return createRect(id, { x, y });
    case 'text':
      return createText(id, { x, y, content: 'Text' });
    case 'image':
      return createImage(id, { x, y });
  }
}

function reorder(order: readonly NodeId[], id: NodeId, move: ZOrderMove): NodeId[] {
  const from = order.indexOf(id);
  if (from === -1) return order.slice();
  const next = order.slice();
  next.splice(from, 1);
  const to =
    move === 'front' ? next.length
    : move === 'back' ? 0
    : move === 'forward' ? Math.min(next.length, from + 1)
    : Math.max(0, from - 1);
  next.splice(to, 0, id);
  return next;
}

const initialDocument = (): DesignDocument => FIXTURES[DEFAULT_FIXTURE]!;

export const useEditor = create<EditorState>()((set) => ({
  doc: initialDocument(),
  selectedId: null,
  zoom: 0.65,
  past: [],
  future: [],

  selectNode: (id) => set({ selectedId: id }),
  setZoom: (zoom) => set({ zoom: Math.min(2, Math.max(0.1, zoom)) }),

  addNode: (type) =>
    set((state) => {
      const id = allocateId(state.doc);
      const node = makeNode(type, id, state.doc);
      const before: Side = { nodes: { [id]: null }, order: state.doc.order };
      const after: Side = { nodes: { [id]: node }, order: [...state.doc.order, id] };
      const next = commit(state, { label: `Add ${type}`, before, after });
      return { ...next, selectedId: id };
    }),

  deleteNode: (id) =>
    set((state) => {
      const node = state.doc.nodes[id];
      if (!node) return {};
      const before: Side = { nodes: { [id]: node }, order: state.doc.order };
      const after: Side = {
        nodes: { [id]: null },
        order: state.doc.order.filter((n) => n !== id),
      };
      const next = commit(state, { label: 'Delete', before, after });
      return { ...next, selectedId: null };
    }),

  moveZOrder: (id, move) =>
    set((state) => {
      const next = reorder(state.doc.order, id, move);
      if (next.join() === state.doc.order.join()) return {};
      return commit(state, {
        label: `Move ${move}`,
        before: { nodes: {}, order: state.doc.order },
        after: { nodes: {}, order: next },
      });
    }),

  mutate: (id, label, fn, coalesceKey) =>
    set((state) => {
      const node = state.doc.nodes[id];
      if (!node) return {};
      const updated = fn(node);
      if (updated === node) return {};
      const command: Command = {
        label,
        before: { nodes: { [id]: node } },
        after: { nodes: { [id]: updated } },
        ...(coalesceKey === undefined ? {} : { coalesceKey }),
      };
      return commit(state, command);
    }),

  setMeasuredHeight: (id, h) =>
    set((state) => {
      const node = state.doc.nodes[id];
      if (!node || Math.abs(node.h - h) < 0.5) return {};
      return { doc: applySide(state.doc, { nodes: { [id]: { ...node, h } } }) };
    }),

  loadDocument: (doc) => set({ doc, selectedId: null, past: [], future: [] }),

  undo: () =>
    set((state) => {
      const next = undo(state);
      if (next === state) return {};
      const selectedId =
        state.selectedId && next.doc.nodes[state.selectedId] ? state.selectedId : null;
      return { ...next, selectedId };
    }),

  redo: () =>
    set((state) => {
      const next = redo(state);
      if (next === state) return {};
      const selectedId =
        state.selectedId && next.doc.nodes[state.selectedId] ? state.selectedId : null;
      return { ...next, selectedId };
    }),
}));

/** Geometry updates from the canvas share one path so clamping cannot be skipped. */
export function setNodeRect(id: NodeId, rect: Rect, coalesceKey?: string): void {
  const { doc, mutate } = useEditor.getState();
  const clamped = clampToArtboard(doc, rect);
  mutate(
    id,
    'Move',
    (node) =>
      node.x === clamped.x && node.y === clamped.y && node.w === clamped.w && node.h === clamped.h
        ? node
        : { ...node, ...clamped },
    coalesceKey,
  );
}

export const selectedNode = (state: EditorState): DesignNode | null =>
  state.selectedId ? (state.doc.nodes[state.selectedId] ?? null) : null;
