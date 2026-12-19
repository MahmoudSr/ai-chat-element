import { describe, expect, it } from 'vitest';
import html from '../examples/playground.html?raw';
// @ts-expect-error plain JavaScript, no types
import { CONTROLS, buildPanel } from '../examples/controls.js';

/**
 * The playground's own colours must stay readable. Its helper text was pale
 * grey at 10.5px and the edges of its inputs all but disappeared.
 */
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const tokens = (selector: string) => {
  const at = css.indexOf(selector);
  const block = css.slice(css.indexOf('{', at), css.indexOf('}', at));
  return Object.fromEntries([...block.matchAll(/--pg-([a-z]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
};
const luminance = (hex: string) =>
  [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe.each([['light', ':root {'], ['dark', '[data-pg="dark"] {']])('playground colours, %s', (_name, selector) => {
  const t = tokens(selector);
  const on = [t.bg, t.panel];

  it.each(['ink', 'soft', 'brand', 'ok', 'err'])('%s text is easy to read', (name) => {
    for (const bg of on) expect(ratio(t[name], bg)).toBeGreaterThanOrEqual(name === 'brand' ? 4.5 : 7);
  });

  it('the edge of a control is at least 3:1', () => {
    for (const bg of on) expect(ratio(t.edge, bg)).toBeGreaterThanOrEqual(3);
  });
});

it('no playground text is smaller than 12px', () => {
  const own = css.slice(0, css.indexOf('slot demo content'));
  // 9px is the size of the ▸ arrows.
  const small = [...own.matchAll(/font-size: ([\d.]+)px/g)].map((m) => +m[1]).filter((n) => n < 12 && n !== 9);
  expect(small).toEqual([]);
});

describe('playground labels', () => {
  it('every control has a plain name of its own, not a name from the code', () => {
    const names = CONTROLS.map((c: any) => `${c.g} | ${c.label}`);
    expect(new Set(names).size).toBe(names.length);
    const jargon = CONTROLS.filter((c: any) => !c.label || c.label === c.key || c.key.endsWith(`--ai-chat-${c.label}`));
    expect(jargon.map((c: any) => c.key)).toEqual([]);
  });

  it('each name is tied to its control', () => {
    const root = document.createElement('div');
    document.body.append(root);
    const values = Object.fromEntries(CONTROLS.map((c: any) => [c.key, c.type === 'bool' ? true : c.def]));
    buildPanel(root, { get: (k: string) => values[k], set() {}, isSet: () => false, state: {}, DEFAULTS: {}, installedModels: [] } as any);
    const labels = [...root.querySelectorAll<HTMLLabelElement>('.row > label')];
    expect(labels.length).toBeGreaterThan(150);
    expect(labels.filter((l) => !l.control).map((l) => l.textContent)).toEqual([]);
    root.remove();
  });
});
