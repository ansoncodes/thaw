/**
 * The Thaw document format — the contract between the editor and the engine.
 *
 * The document is deliberately FLAT: a design is a bag of absolutely-positioned
 * rectangles plus a z-order. There are no groups, frames, or parent/child links.
 *
 * That flatness is the premise of the whole project. Hierarchy is not something
 * the author supplies — it is what the engine infers (see `partition.ts`). A
 * document that carried nesting would have the interesting problem already
 * solved inside its input format.
 */

/** Bumped only on a breaking change to this file. `validate.ts` rejects others. */
export const DOC_VERSION = 1;

export type NodeId = string;

export type NodeType = 'rect' | 'text' | 'image';

/**
 * Authoring-time intent about how a node should behave once the emitted layout
 * is resized. Consumed by pipeline stage 7 (sizing); ignored on the artboard,
 * where everything is absolutely positioned by definition.
 *
 * - `fixed` — keep the authored dimension
 * - `fill`  — grow to consume free space along that axis
 * - `hug`   — shrink to fit content
 */
export type SizingMode = 'fixed' | 'fill' | 'hug';

export interface Sizing {
  width: SizingMode;
  height: SizingMode;
}

/** Axis-aligned rectangle in artboard coordinates. Origin top-left, y grows down. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type FontWeight = 400 | 500 | 600 | 700;
export type TextAlign = 'left' | 'center' | 'right';
export type ObjectFit = 'cover' | 'contain';

export interface RectStyle {
  /** CSS color. */
  fill: string;
  /** Corner radius in px. */
  radius: number;
}

export interface TextStyle {
  color: string;
  fontSize: number;
  fontWeight: FontWeight;
  /**
   * Unitless multiplier, not px — the engine needs the ratio to subtract
   * half-leading from text bounding boxes (pipeline stage 2). Storing a
   * computed px height here would destroy the information.
   */
  lineHeight: number;
  align: TextAlign;
}

export interface ImageStyle {
  radius: number;
  fit: ObjectFit;
}

interface NodeBase extends Rect {
  id: NodeId;
  /** Author-facing label. Never emitted; used for the layers list and debugging. */
  name?: string;
  sizing: Sizing;
}

export interface RectNode extends NodeBase {
  type: 'rect';
  style: RectStyle;
}

export interface TextNode extends NodeBase {
  type: 'text';
  content: string;
  style: TextStyle;
}

export interface ImageNode extends NodeBase {
  type: 'image';
  src: string;
  style: ImageStyle;
}

/**
 * Named `DesignNode` rather than `Node` (as sketched in the plan) because the
 * editor compiles with `lib.dom`, where a global `Node` already exists. Shadowing
 * it is legal but makes every error message ambiguous.
 */
export type DesignNode = RectNode | TextNode | ImageNode;

export interface Artboard {
  width: number;
  height: number;
  /** CSS color. The emitted page's background; also the pixel-diff backdrop. */
  background: string;
}

export interface DesignDocument {
  version: typeof DOC_VERSION;
  name: string;
  artboard: Artboard;
  /** Normalized: nested objects make undo and reparenting painful. */
  nodes: Record<NodeId, DesignNode>;
  /**
   * Z-order, back to front. With a flat document this doubles as the artboard's
   * child list — the two are the same array.
   */
  order: NodeId[];
}

/** Narrowing helpers — the union is discriminated, these just read better inline. */
export const isText = (n: DesignNode): n is TextNode => n.type === 'text';
export const isRect = (n: DesignNode): n is RectNode => n.type === 'rect';
export const isImage = (n: DesignNode): n is ImageNode => n.type === 'image';

/** Right/bottom edges, used constantly by the partition stages. */
export const right = (r: Rect): number => r.x + r.w;
export const bottom = (r: Rect): number => r.y + r.h;
