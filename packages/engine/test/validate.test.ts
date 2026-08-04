import { createRect, createText, emptyDocument, makeIdFactory } from '../src/factory';
import { ThawParseError, parseDocument, safeParseDocument } from '../src/validate';

/** A minimal valid document, built through the factories, as the mutation base. */
function baseDoc() {
  const doc = emptyDocument('fixture');
  const rect = createRect('n1', { x: 10, y: 20, w: 100, h: 50 });
  const text = createText('n2', { x: 10, y: 90, w: 200, h: 24, content: 'hi' });
  doc.nodes['n1'] = rect;
  doc.nodes['n2'] = text;
  doc.order = ['n1', 'n2'];
  return JSON.parse(JSON.stringify(doc)) as Record<string, unknown>;
}

describe('parseDocument', () => {
  it('accepts a document built by the factories', () => {
    expect(() => parseDocument(baseDoc())).not.toThrow();
  });

  it('rejects an unknown version', () => {
    const doc = { ...baseDoc(), version: 2 };
    expect(() => parseDocument(doc)).toThrow(/document\.version.*unsupported version 2/);
  });

  it('rejects a node whose id disagrees with its key', () => {
    const doc = baseDoc();
    (doc['nodes'] as Record<string, Record<string, unknown>>)['n1']!['id'] = 'nope';
    expect(() => parseDocument(doc)).toThrow(/does not match its key/);
  });

  it('rejects a node missing from the z-order', () => {
    const doc = { ...baseDoc(), order: ['n1'] };
    expect(() => parseDocument(doc)).toThrow(/node "n2" is missing from the z-order/);
  });

  it('rejects a duplicated z-order entry', () => {
    const doc = { ...baseDoc(), order: ['n1', 'n2', 'n1'] };
    expect(() => parseDocument(doc)).toThrow(/duplicate entry "n1"/);
  });

  it('rejects a z-order entry with no node', () => {
    const doc = { ...baseDoc(), order: ['n1', 'n2', 'ghost'] };
    expect(() => parseDocument(doc)).toThrow(/references unknown node "ghost"/);
  });

  it('rejects a zero or negative dimension', () => {
    const doc = baseDoc();
    (doc['nodes'] as Record<string, Record<string, unknown>>)['n1']!['w'] = 0;
    expect(() => parseDocument(doc)).toThrow(/document\.nodes\.n1\.w.*positive/);
  });

  it('rejects an out-of-range font weight', () => {
    const doc = baseDoc();
    const n2 = (doc['nodes'] as Record<string, Record<string, unknown>>)['n2']!;
    (n2['style'] as Record<string, unknown>)['fontWeight'] = 350;
    expect(() => parseDocument(doc)).toThrow(/fontWeight.*expected one of 400 \| 500 \| 600 \| 700/);
  });

  it('names the offending path on the error', () => {
    const doc = baseDoc();
    (doc['nodes'] as Record<string, Record<string, unknown>>)['n1']!['x'] = 'left';
    const result = safeParseDocument(doc);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBeInstanceOf(ThawParseError);
      expect(result.error.path).toBe('document.nodes.n1.x');
    }
  });
});

describe('makeIdFactory', () => {
  it('starts at n1 for an empty document', () => {
    const next = makeIdFactory([]);
    expect(next()).toBe('n1');
    expect(next()).toBe('n2');
  });

  it('never collides with existing ids', () => {
    const next = makeIdFactory(['n1', 'n7', 'imported-node']);
    expect(next()).toBe('n8');
  });
});
