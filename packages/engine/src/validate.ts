/**
 * Runtime validation for documents arriving from outside the program —
 * imported JSON, localStorage, fixture files.
 *
 * Hand-written rather than schema-library-driven because the engine ships with
 * zero dependencies, and because the error messages are part of the UX: an
 * import that fails should say which node and which field.
 */

import {
  DOC_VERSION,
  type DesignDocument,
  type DesignNode,
  type FontWeight,
  type ObjectFit,
  type Sizing,
  type SizingMode,
  type TextAlign,
} from './types';

export class ThawParseError extends Error {
  constructor(
    message: string,
    readonly path: string,
  ) {
    super(`${path}: ${message}`);
    this.name = 'ThawParseError';
  }
}

const fail = (path: string, message: string): never => {
  throw new ThawParseError(message, path);
};

function obj(v: unknown, path: string): Record<string, unknown> {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) {
    fail(path, `expected an object, got ${Array.isArray(v) ? 'array' : typeof v}`);
  }
  return v as Record<string, unknown>;
}

function str(v: unknown, path: string): string {
  if (typeof v !== 'string') fail(path, `expected a string, got ${typeof v}`);
  return v as string;
}

function finite(v: unknown, path: string): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    fail(path, `expected a finite number, got ${JSON.stringify(v)}`);
  }
  return v as number;
}

function positive(v: unknown, path: string): number {
  const n = finite(v, path);
  if (n <= 0) fail(path, `expected a positive number, got ${n}`);
  return n;
}

function oneOf<T extends string | number>(
  v: unknown,
  allowed: readonly T[],
  path: string,
): T {
  if (!allowed.includes(v as T)) {
    fail(path, `expected one of ${allowed.join(' | ')}, got ${JSON.stringify(v)}`);
  }
  return v as T;
}

const SIZING_MODES = ['fixed', 'fill', 'hug'] as const satisfies readonly SizingMode[];
const WEIGHTS = [400, 500, 600, 700] as const satisfies readonly FontWeight[];
const ALIGNS = ['left', 'center', 'right'] as const satisfies readonly TextAlign[];
const FITS = ['cover', 'contain'] as const satisfies readonly ObjectFit[];

function parseSizing(v: unknown, path: string): Sizing {
  const o = obj(v, path);
  return {
    width: oneOf(o['width'], SIZING_MODES, `${path}.width`),
    height: oneOf(o['height'], SIZING_MODES, `${path}.height`),
  };
}

function parseNode(v: unknown, path: string): DesignNode {
  const o = obj(v, path);
  const id = str(o['id'], `${path}.id`);
  if (id === '') fail(`${path}.id`, 'must not be empty');

  const base = {
    id,
    x: finite(o['x'], `${path}.x`),
    y: finite(o['y'], `${path}.y`),
    w: positive(o['w'], `${path}.w`),
    h: positive(o['h'], `${path}.h`),
    sizing: parseSizing(o['sizing'], `${path}.sizing`),
    ...(o['name'] === undefined ? {} : { name: str(o['name'], `${path}.name`) }),
  };

  const type = oneOf(o['type'], ['rect', 'text', 'image'] as const, `${path}.type`);
  const sp = `${path}.style`;
  const style = obj(o['style'], sp);

  switch (type) {
    case 'rect':
      return {
        ...base,
        type,
        style: {
          fill: str(style['fill'], `${sp}.fill`),
          radius: finite(style['radius'], `${sp}.radius`),
        },
      };
    case 'text':
      return {
        ...base,
        type,
        content: str(o['content'], `${path}.content`),
        style: {
          color: str(style['color'], `${sp}.color`),
          fontSize: positive(style['fontSize'], `${sp}.fontSize`),
          fontWeight: oneOf(style['fontWeight'], WEIGHTS, `${sp}.fontWeight`),
          lineHeight: positive(style['lineHeight'], `${sp}.lineHeight`),
          align: oneOf(style['align'], ALIGNS, `${sp}.align`),
        },
      };
    case 'image':
      return {
        ...base,
        type,
        src: str(o['src'], `${path}.src`),
        style: {
          radius: finite(style['radius'], `${sp}.radius`),
          fit: oneOf(style['fit'], FITS, `${sp}.fit`),
        },
      };
  }
}

export function parseDocument(input: unknown): DesignDocument {
  const root = obj(input, 'document');

  const version = root['version'];
  if (version !== DOC_VERSION) {
    fail('document.version', `unsupported version ${JSON.stringify(version)}, expected ${DOC_VERSION}`);
  }

  const ab = obj(root['artboard'], 'document.artboard');
  const artboard = {
    width: positive(ab['width'], 'document.artboard.width'),
    height: positive(ab['height'], 'document.artboard.height'),
    background: str(ab['background'], 'document.artboard.background'),
  };

  const rawNodes = obj(root['nodes'], 'document.nodes');
  const nodes: Record<string, DesignNode> = {};
  for (const key of Object.keys(rawNodes)) {
    const node = parseNode(rawNodes[key], `document.nodes.${key}`);
    if (node.id !== key) {
      fail(`document.nodes.${key}.id`, `id "${node.id}" does not match its key "${key}"`);
    }
    nodes[key] = node;
  }

  const rawOrder = root['order'];
  if (!Array.isArray(rawOrder)) fail('document.order', 'expected an array');
  const order = (rawOrder as unknown[]).map((id, i) => str(id, `document.order[${i}]`));

  // `order` is the z-order AND the artboard's child list, so it must be an exact
  // permutation of the node keys. A node missing from it would be invisible and
  // un-selectable — a silent data loss bug that is much cheaper to catch here.
  const seen = new Set<string>();
  order.forEach((id, i) => {
    if (!(id in nodes)) fail(`document.order[${i}]`, `references unknown node "${id}"`);
    if (seen.has(id)) fail(`document.order[${i}]`, `duplicate entry "${id}"`);
    seen.add(id);
  });
  for (const id of Object.keys(nodes)) {
    if (!seen.has(id)) fail('document.order', `node "${id}" is missing from the z-order`);
  }

  return {
    version: DOC_VERSION,
    name: str(root['name'], 'document.name'),
    artboard,
    nodes,
    order,
  };
}

export type ParseResult =
  | { ok: true; document: DesignDocument }
  | { ok: false; error: ThawParseError };

/** Non-throwing variant, for import paths that want to show the error in the UI. */
export function safeParseDocument(input: unknown): ParseResult {
  try {
    return { ok: true, document: parseDocument(input) };
  } catch (e) {
    if (e instanceof ThawParseError) return { ok: false, error: e };
    throw e;
  }
}
