/**
 * localStorage persistence and JSON import/export.
 *
 * Everything crossing this boundary goes through `parseDocument`. A stored
 * document written by an older build is untrusted input exactly like a file the
 * user picked, and silently loading a half-valid one produces bugs that look
 * like editor bugs.
 */

import {
  DEFAULT_FIXTURE,
  FIXTURES,
  safeParseDocument,
  type DesignDocument,
} from '@thaw/engine';
import { useEditor } from './editor';

const STORAGE_KEY = 'thaw:document:v1';
const DEBOUNCE_MS = 300;

export function loadInitialDocument(): DesignDocument {
  const fallback = FIXTURES[DEFAULT_FIXTURE]!;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return fallback; // private mode, disabled storage — not worth surfacing
  }
  if (!raw) return fallback;

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    console.warn('[thaw] stored document is not valid JSON; starting from the default fixture');
    return fallback;
  }

  const result = safeParseDocument(json);
  if (!result.ok) {
    console.warn(`[thaw] stored document rejected (${result.error.message}); starting fresh`);
    return fallback;
  }
  return result.document;
}

/** Mirrors the live document into localStorage. Returns an unsubscribe function. */
export function startPersistence(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastDoc = useEditor.getState().doc;

  const unsubscribe = useEditor.subscribe((state) => {
    if (state.doc === lastDoc) return;
    lastDoc = state.doc;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lastDoc));
      } catch (e) {
        console.warn('[thaw] could not persist document', e);
      }
    }, DEBOUNCE_MS);
  });

  return () => {
    if (timer !== undefined) clearTimeout(timer);
    unsubscribe();
  };
}

export function clearPersistedDocument(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing useful to do */
  }
}

export function exportDocument(doc: DesignDocument): void {
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.name || 'design'}.design.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export type ImportResult = { ok: true; document: DesignDocument } | { ok: false; message: string };

export async function importDocumentFromFile(file: File): Promise<ImportResult> {
  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, message: `${file.name} is not valid JSON` };
  }
  const result = safeParseDocument(json);
  return result.ok
    ? { ok: true, document: result.document }
    : { ok: false, message: result.error.message };
}
