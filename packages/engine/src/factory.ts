/**
 * Node constructors and their defaults.
 *
 * Ids are passed in rather than generated here: the engine stays deterministic,
 * which matters once fixtures are compared as snapshots. The editor owns id
 * allocation (see `makeIdFactory`).
 */

import {
  DOC_VERSION,
  type Artboard,
  type DesignDocument,
  type ImageNode,
  type NodeId,
  type Rect,
  type RectNode,
  type TextNode,
} from './types';

export const DEFAULT_ARTBOARD: Artboard = {
  width: 1440,
  height: 900,
  background: '#ffffff',
};

export function createRect(id: NodeId, patch: Partial<Rect> = {}): RectNode {
  return {
    id,
    type: 'rect',
    x: patch.x ?? 0,
    y: patch.y ?? 0,
    w: patch.w ?? 240,
    h: patch.h ?? 160,
    sizing: { width: 'fixed', height: 'fixed' },
    style: { fill: '#e2e8f0', radius: 8 },
  };
}

export function createText(
  id: NodeId,
  patch: Partial<Rect> & { content?: string } = {},
): TextNode {
  return {
    id,
    type: 'text',
    x: patch.x ?? 0,
    y: patch.y ?? 0,
    w: patch.w ?? 320,
    h: patch.h ?? 24,
    content: patch.content ?? 'Text',
    // Text height is never authored as fixed: the box has to follow the type.
    sizing: { width: 'fixed', height: 'hug' },
    style: {
      color: '#0f172a',
      fontSize: 16,
      fontWeight: 400,
      lineHeight: 1.5,
      align: 'left',
    },
  };
}

export function createImage(
  id: NodeId,
  patch: Partial<Rect> & { src?: string } = {},
): ImageNode {
  return {
    id,
    type: 'image',
    x: patch.x ?? 0,
    y: patch.y ?? 0,
    w: patch.w ?? 320,
    h: patch.h ?? 200,
    src: patch.src ?? '',
    sizing: { width: 'fixed', height: 'fixed' },
    style: { radius: 8, fit: 'cover' },
  };
}

export function emptyDocument(name = 'Untitled'): DesignDocument {
  return {
    version: DOC_VERSION,
    name,
    artboard: { ...DEFAULT_ARTBOARD },
    nodes: {},
    order: [],
  };
}

/**
 * Monotonic id source. Ids only need to be unique within one document, and
 * readable ids (`n7`) beat uuids when you are reading a fixture by hand.
 */
export function makeIdFactory(existing: readonly NodeId[] = []): () => NodeId {
  let seq = 0;
  for (const id of existing) {
    const m = /^n(\d+)$/.exec(id);
    if (m?.[1]) seq = Math.max(seq, Number(m[1]));
  }
  return () => `n${++seq}`;
}
