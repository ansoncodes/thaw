import { createRect, emptyDocument, type DesignDocument } from '@thaw/engine';
import {
  HISTORY_LIMIT,
  applySide,
  commit,
  redo,
  undo,
  type Command,
  type HistoryState,
} from '../src/store/history';

function baseState(): HistoryState {
  const doc: DesignDocument = emptyDocument('test');
  doc.nodes['n1'] = createRect('n1', { x: 0, y: 0, w: 100, h: 100 });
  doc.order = ['n1'];
  return { doc, past: [], future: [] };
}

/** A move of n1 to (x, 0), expressed as a patch pair. */
function moveTo(state: HistoryState, x: number, coalesceKey?: string): Command {
  const node = state.doc.nodes['n1']!;
  return {
    label: 'Move',
    before: { nodes: { n1: node } },
    after: { nodes: { n1: { ...node, x } } },
    ...(coalesceKey === undefined ? {} : { coalesceKey }),
  };
}

describe('applySide', () => {
  it('deletes a node when the patch value is null', () => {
    const state = baseState();
    const next = applySide(state.doc, { nodes: { n1: null }, order: [] });
    expect(next.nodes['n1']).toBeUndefined();
    expect(next.order).toEqual([]);
  });

  it('leaves z-order alone when the side omits it', () => {
    const state = baseState();
    const node = state.doc.nodes['n1']!;
    const next = applySide(state.doc, { nodes: { n1: { ...node, x: 5 } } });
    expect(next.order).toEqual(['n1']);
  });
});

describe('undo / redo', () => {
  it('restores the previous value and then reapplies it', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 50));
    expect(state.doc.nodes['n1']!.x).toBe(50);

    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(0);
    expect(state.future).toHaveLength(1);

    state = redo(state);
    expect(state.doc.nodes['n1']!.x).toBe(50);
    expect(state.past).toHaveLength(1);
  });

  it('is a no-op at either end of the stack', () => {
    const state = baseState();
    expect(undo(state)).toBe(state);
    expect(redo(state)).toBe(state);
  });

  it('walks back through several distinct commands in order', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 10));
    state = commit(state, moveTo(state, 20));
    state = commit(state, moveTo(state, 30));

    expect(state.past).toHaveLength(3);
    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(20);
    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(10);
    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(0);
  });

  it('drops the redo branch once a new edit lands', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 50));
    state = undo(state);
    expect(state.future).toHaveLength(1);

    state = commit(state, moveTo(state, 90));
    expect(state.future).toHaveLength(0);
    expect(state.doc.nodes['n1']!.x).toBe(90);
  });

  it('restores a deleted node together with its z-order slot', () => {
    let state = baseState();
    const node = state.doc.nodes['n1']!;
    state = commit(state, {
      label: 'Delete',
      before: { nodes: { n1: node }, order: ['n1'] },
      after: { nodes: { n1: null }, order: [] },
    });
    expect(state.doc.nodes['n1']).toBeUndefined();

    state = undo(state);
    expect(state.doc.nodes['n1']).toEqual(node);
    expect(state.doc.order).toEqual(['n1']);
  });
});

describe('coalescing', () => {
  it('folds one gesture into a single history entry', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 10, 'gesture:1'));
    state = commit(state, moveTo(state, 20, 'gesture:1'));
    state = commit(state, moveTo(state, 30, 'gesture:1'));

    expect(state.past).toHaveLength(1);
    expect(state.doc.nodes['n1']!.x).toBe(30);

    // One undo must return to where the gesture started, not to its last frame.
    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(0);
  });

  it('keeps separate gestures separate', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 10, 'gesture:1'));
    state = commit(state, moveTo(state, 20, 'gesture:2'));
    expect(state.past).toHaveLength(2);

    state = undo(state);
    expect(state.doc.nodes['n1']!.x).toBe(10);
  });

  it('does not merge a gesture into an unrelated command below it', () => {
    let state = baseState();
    state = commit(state, moveTo(state, 10));
    state = commit(state, moveTo(state, 20, 'gesture:1'));
    expect(state.past).toHaveLength(2);
  });
});

describe('history limit', () => {
  it('discards the oldest entries past the cap', () => {
    let state = baseState();
    for (let i = 1; i <= HISTORY_LIMIT + 10; i++) {
      state = commit(state, moveTo(state, i));
    }
    expect(state.past).toHaveLength(HISTORY_LIMIT);
    expect(state.doc.nodes['n1']!.x).toBe(HISTORY_LIMIT + 10);
  });
});
