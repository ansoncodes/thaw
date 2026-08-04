import { FIXTURES, FIXTURE_NAMES } from '@thaw/engine';
import { useRef, useState, type ChangeEvent } from 'react';
import { useEditor } from '../store/editor';
import { clearPersistedDocument, exportDocument, importDocumentFromFile } from '../store/persist';

const ZOOMS = [0.25, 0.5, 0.65, 0.75, 1] as const;

export function Toolbar() {
  const doc = useEditor((s) => s.doc);
  const zoom = useEditor((s) => s.zoom);
  const selectedId = useEditor((s) => s.selectedId);
  const canUndo = useEditor((s) => s.past.length > 0);
  const canRedo = useEditor((s) => s.future.length > 0);
  const { addNode, deleteNode, moveZOrder, setZoom, loadDocument, undo, redo } = useEditor.getState();

  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const onImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked twice in a row
    if (!file) return;
    const result = await importDocumentFromFile(file);
    if (result.ok) {
      setError(null);
      loadDocument(result.document);
    } else {
      setError(result.message);
    }
  };

  const onLoadFixture = (e: ChangeEvent<HTMLSelectElement>) => {
    const fixture = FIXTURES[e.target.value];
    if (fixture) {
      setError(null);
      loadDocument(fixture);
    }
  };

  return (
    <header className="toolbar">
      <div className="toolbar-group toolbar-brand">
        <strong>Thaw</strong>
        <span className="toolbar-sub">{doc.name}</span>
      </div>

      <div className="toolbar-group">
        <button onClick={() => addNode('rect')}>Rect</button>
        <button onClick={() => addNode('text')}>Text</button>
        <button onClick={() => addNode('image')}>Image</button>
      </div>

      <div className="toolbar-group">
        <button disabled={!canUndo} onClick={undo} title="Ctrl+Z">
          Undo
        </button>
        <button disabled={!canRedo} onClick={redo} title="Ctrl+Shift+Z">
          Redo
        </button>
      </div>

      <div className="toolbar-group">
        <button disabled={!selectedId} onClick={() => selectedId && moveZOrder(selectedId, 'backward')} title="[">
          Back
        </button>
        <button disabled={!selectedId} onClick={() => selectedId && moveZOrder(selectedId, 'forward')} title="]">
          Forward
        </button>
        <button disabled={!selectedId} onClick={() => selectedId && deleteNode(selectedId)} title="Delete">
          Delete
        </button>
      </div>

      <div className="toolbar-group">
        <label className="toolbar-label">
          Zoom
          <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))}>
            {ZOOMS.map((z) => (
              <option key={z} value={z}>
                {Math.round(z * 100)}%
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="toolbar-group toolbar-right">
        <label className="toolbar-label">
          Fixture
          <select value="" onChange={onLoadFixture}>
            <option value="" disabled>
              load…
            </option>
            {FIXTURE_NAMES.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <button onClick={() => fileInput.current?.click()}>Import</button>
        <button onClick={() => exportDocument(doc)}>Export</button>
        <button
          onClick={() => {
            clearPersistedDocument();
            location.reload();
          }}
          title="Clear saved work and reload"
        >
          Reset
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={onImport}
        />
      </div>

      {error && (
        <div className="toolbar-error" role="alert">
          Import failed — {error}
        </div>
      )}
    </header>
  );
}
