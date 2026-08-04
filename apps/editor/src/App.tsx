import { useEffect } from 'react';
import { Artboard } from './canvas/Artboard';
import { StylePanel } from './panels/StylePanel';
import { Toolbar } from './panels/Toolbar';
import { setNodeRect, useEditor } from './store/editor';

const NUDGE: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

export function App() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Shortcuts must never steal keystrokes from the style panel's inputs.
      if (isTypingTarget(e.target)) return;

      const { selectedId, undo, redo, deleteNode, moveZOrder, selectNode, doc } =
        useEditor.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      if (e.key === 'Escape') {
        selectNode(null);
        return;
      }
      if (!selectedId) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteNode(selectedId);
        return;
      }
      if (e.key === '[' || e.key === ']') {
        moveZOrder(selectedId, e.key === '[' ? 'backward' : 'forward');
        return;
      }

      const delta = NUDGE[e.key];
      if (delta) {
        e.preventDefault();
        const node = doc.nodes[selectedId];
        if (!node) return;
        const step = e.shiftKey ? 10 : 1;
        setNodeRect(
          selectedId,
          { ...node, x: node.x + delta[0] * step, y: node.y + delta[1] * step },
          // Coalesced so holding an arrow key is one undo entry, not forty.
          `nudge:${selectedId}`,
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="app">
      <Toolbar />
      <main className="workspace">
        <Artboard />
        <StylePanel />
      </main>
    </div>
  );
}
