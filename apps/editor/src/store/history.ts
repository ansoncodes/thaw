/**
 * A hand-written command stack.
 *
 * Commands carry the before and after value of every node they touch, rather
 * than a semantic inverse ("move by -dx"). Patches compose, survive coalescing,
 * and cannot drift out of sync with the forward operation — which is the failure
 * mode that makes hand-rolled undo untrustworthy.
 */

import type { DesignDocument, DesignNode, NodeId } from '@thaw/engine';

/** `null` means "this node does not exist on this side of the command". */
export type NodePatch = Record<NodeId, DesignNode | null>;

export interface Side {
  nodes: NodePatch;
  /** Present only when the command reorders; `undefined` leaves z-order alone. */
  order?: NodeId[];
}

export interface Command {
  label: string;
  /**
   * Commands sharing a key merge into one history entry. Only safe for a single
   * continuous gesture — the key must be unique per gesture, not per node, or a
   * later drag would fold into an earlier one.
   */
  coalesceKey?: string;
  before: Side;
  after: Side;
}

export const HISTORY_LIMIT = 200;

export function applySide(doc: DesignDocument, side: Side): DesignDocument {
  const nodes = { ...doc.nodes };
  for (const [id, node] of Object.entries(side.nodes)) {
    if (node === null) delete nodes[id];
    else nodes[id] = node;
  }
  return { ...doc, nodes, order: side.order ?? doc.order };
}

/** Earlier values win, so a merged command still restores the oldest state. */
function mergeBefore(top: Side, next: Side): Side {
  const merged: Side = { nodes: { ...next.nodes, ...top.nodes } };
  const order = top.order ?? next.order;
  if (order) merged.order = order;
  return merged;
}

/** Later values win, so a merged command lands on the newest state. */
function mergeAfter(top: Side, next: Side): Side {
  const merged: Side = { nodes: { ...top.nodes, ...next.nodes } };
  const order = next.order ?? top.order;
  if (order) merged.order = order;
  return merged;
}

export interface HistoryState {
  doc: DesignDocument;
  past: Command[];
  future: Command[];
}

export function commit(state: HistoryState, command: Command): HistoryState {
  const doc = applySide(state.doc, command.after);
  const past = state.past.slice();
  const top = past[past.length - 1];

  if (command.coalesceKey !== undefined && top?.coalesceKey === command.coalesceKey) {
    past[past.length - 1] = {
      ...top,
      before: mergeBefore(top.before, command.before),
      after: mergeAfter(top.after, command.after),
    };
  } else {
    past.push(command);
    if (past.length > HISTORY_LIMIT) past.shift();
  }

  // Any new edit invalidates the redo branch.
  return { doc, past, future: [] };
}

export function undo(state: HistoryState): HistoryState {
  const command = state.past[state.past.length - 1];
  if (!command) return state;
  return {
    doc: applySide(state.doc, command.before),
    past: state.past.slice(0, -1),
    future: [...state.future, command],
  };
}

export function redo(state: HistoryState): HistoryState {
  const command = state.future[state.future.length - 1];
  if (!command) return state;
  return {
    doc: applySide(state.doc, command.after),
    past: [...state.past, command],
    future: state.future.slice(0, -1),
  };
}
