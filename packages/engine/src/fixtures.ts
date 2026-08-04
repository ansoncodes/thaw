/**
 * The baseline fixtures, parsed at import time.
 *
 * Running them through `parseDocument` rather than casting means a malformed
 * fixture fails loudly the moment anything imports it, in the editor as well as
 * in the tests. JSON imports widen to `string`/`number` anyway, so a cast would
 * be a lie.
 */

import navHeroFooter from '../fixtures/nav-hero-footer.design.json';
import sidebarContent from '../fixtures/sidebar-content.design.json';
import simpleStack from '../fixtures/simple-stack.design.json';
import threeColumn from '../fixtures/three-column.design.json';
import type { DesignDocument } from './types';
import { parseDocument } from './validate';

export const FIXTURES: Record<string, DesignDocument> = {
  'simple-stack': parseDocument(simpleStack),
  'three-column': parseDocument(threeColumn),
  'nav-hero-footer': parseDocument(navHeroFooter),
  'sidebar-content': parseDocument(sidebarContent),
};

export const FIXTURE_NAMES = Object.keys(FIXTURES);

/** The document a fresh editor session starts on. */
export const DEFAULT_FIXTURE = 'nav-hero-footer';
