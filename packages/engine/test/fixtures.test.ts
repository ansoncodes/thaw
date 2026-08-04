import { FIXTURES, FIXTURE_NAMES } from '../src/fixtures';
import { bottom, right } from '../src/types';
import { parseDocument } from '../src/validate';

describe('baseline fixtures', () => {
  it('has all four baselines from the plan (§6)', () => {
    expect(FIXTURE_NAMES.sort()).toEqual([
      'nav-hero-footer',
      'sidebar-content',
      'simple-stack',
      'three-column',
    ]);
  });

  describe.each(FIXTURE_NAMES)('%s', (name) => {
    const doc = FIXTURES[name]!;

    it('round-trips through JSON unchanged', () => {
      // The editor's export → import path is exactly this. If it is not
      // identity, "load a fixture, save it, reload it" silently mutates work.
      const again = parseDocument(JSON.parse(JSON.stringify(doc)));
      expect(again).toEqual(doc);
    });

    it('names itself after its file', () => {
      expect(doc.name).toBe(name);
    });

    it('keeps every node inside the artboard', () => {
      for (const node of Object.values(doc.nodes)) {
        expect(node.x, `${node.id}.x`).toBeGreaterThanOrEqual(0);
        expect(node.y, `${node.id}.y`).toBeGreaterThanOrEqual(0);
        expect(right(node), `${node.id} right edge`).toBeLessThanOrEqual(doc.artboard.width);
        expect(bottom(node), `${node.id} bottom edge`).toBeLessThanOrEqual(doc.artboard.height);
      }
    });

    it('never authors a fixed height on text', () => {
      // A text box's height follows its type at whatever width it ends up. The
      // engine has to derive it; authoring it fixed bakes in the design width.
      for (const node of Object.values(doc.nodes)) {
        if (node.type === 'text') {
          expect(node.sizing.height, `${node.id}.sizing.height`).toBe('hug');
        }
      }
    });
  });
});
