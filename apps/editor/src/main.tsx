import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { useEditor } from './store/editor';
import { loadInitialDocument, startPersistence } from './store/persist';
import './styles.css';

// Restore before the first render so the canvas never flashes the default fixture.
useEditor.getState().loadDocument(loadInitialDocument());
startPersistence();

const root = document.getElementById('root');
if (!root) throw new Error('#root is missing from index.html');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
