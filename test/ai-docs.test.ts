import { describe, expect, it } from 'vitest';
import styles from '../src/styles.ts?raw';
import chatSource from '../src/ai-chat.ts?raw';
import iconsSource from '../src/icons.ts?raw';
import types from '../src/types.ts?raw';
import { DEFAULT_LABELS } from '../src/labels.ts';
import { extractApi } from '../site/reference/extract.ts';
import { markdownPath, pageToMarkdown } from '../site/reference/markdown.ts';
import aiUsage from '../AI_USAGE.md?raw';

/**
 * What AI assistants read: AI_USAGE.md (also served as llms-full.txt) and the
 * Markdown copy of every docs page. They write code from it without checking,
 * so anything missing or garbled here ends up in somebody's app.
 */
const api = extractApi({
  styles,
  chat: chatSource,
  icons: iconsSource,
  labels: DEFAULT_LABELS as unknown as Record<string, string>,
});

describe('AI_USAGE.md covers the whole API', () => {
  const text = aiUsage.replace(/\r\n/g, '\n');
  const section = (from: string, to: string) => {
    const start = text.indexOf(from);
    const end = text.indexOf(to, start);
    expect(start, `section "${from}"`).toBeGreaterThan(-1);
    expect(end, `section end "${to}"`).toBeGreaterThan(start);
    return text.slice(start, end);
  };
  const missing = (names: string[], where: string, form = (n: string) => `\`${n}\``) =>
    names.filter((n) => !where.includes(form(n)));

  it('attributes', () => {
    expect(missing(api.attributes.map((a) => a.name), section('**Attributes:**', '**Properties'))).toEqual([]);
  });
  it('properties', () => {
    const where = section('**Properties', '**Methods:**');
    expect(missing(api.properties.map((p) => p.name), where, (n) => `\`.${n}\``)).toEqual([]);
  });
  it('methods', () => {
    expect(missing(api.methods.map((m) => m.name), section('**Methods:**', '**Events**'), (n) => `\`${n}(`)).toEqual([]);
  });
  it('events', () => {
    expect(missing(api.events, section('**Events**', '## Background streaming'))).toEqual([]);
  });
  it('slots, and no slot that does not exist', () => {
    const where = section('## All slots', '## Minimal working examples');
    expect(missing(api.slots, where)).toEqual([]);
    const known = new Set([...api.slots, ...api.attributes.map((a) => a.name)]);
    const named = [...where.matchAll(/`([a-z][a-z-]+)`/g)].map((m) => m[1]);
    expect(named.filter((n) => !known.has(n) && n !== 'slot')).toEqual([]);
  });

  it('never shows an API key in an example for the browser', () => {
    const bad = [...text.matchAll(/```[\w-]*\n([\s\S]*?)```/g)].map((m) => m[1]).filter((c) => /apiKey\s*:|VITE_/.test(c));
    expect(bad).toEqual([]);
  });
});

const pages = import.meta.glob('../site/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const site = 'https://ai-chat-element.dev/';
const markdown = new Map(
  Object.entries(pages)
    .map(([file, source]) => [file.replace('../site/', ''), source] as const)
    .filter(([path]) => path !== 'index.md')
    .map(([path, source]) => [path, () => pageToMarkdown({ path, source, api, types, site })] as const),
);

describe('every docs page has a Markdown copy', () => {
  it.each([...markdown])('%s converts, with nothing only the site can draw left in it', (_path, make) => {
    const md = make();
    expect(md).toMatch(/^# .+\n\n> .+\n\nPage: https:/);
    expect(md).not.toMatch(/\| undefined \||v-for|fd-ref|api\.data/);
  });

  it('keeps every code sample exactly as it is on the page', () => {
    const fences = (s: string) =>
      [...s.replace(/\r\n/g, '\n').matchAll(/^```[^\n]*\n([\s\S]*?)^```$/gm)].map((m) => m[1]);
    for (const [path, make] of markdown) {
      const got = fences(make());
      expect(fences(pages[`../site/${path}`]).filter((c) => !got.includes(c)), path).toEqual([]);
    }
  });

  it('the generated lists are all there', () => {
    const has = (path: string, names: string[]) => {
      const md = markdown.get(path)!();
      expect(names.filter((n) => !md.includes(`\`${n}`)), path).toEqual([]);
    };
    has('reference/css-variables.md', api.cssVars.map((v) => v.name));
    has('reference/attributes.md', api.attributes.map((a) => a.name));
    has('reference/events.md', api.events);
    has('reference/properties-methods.md', [...api.properties, ...api.methods].map((x) => x.name));
    has('customize/parts.md', api.parts);
    has('customize/slots.md', api.slots);
    has('customize/labels.md', api.labels.map((l) => l.key));
    expect(markdown.get('reference/types.md')!()).toContain('export interface ChatTransport');
  });

  it('every link goes to a Markdown page that exists', () => {
    for (const [path, make] of markdown) {
      const prose = make().replace(/^```[\s\S]*?^```$/gm, '');
      for (const [, href] of prose.matchAll(/\]\(([^)]+)\)/g)) {
        expect(href, path).toMatch(/^https?:/);
        if (!href.startsWith(site) || /\.txt$/.test(href)) continue;
        expect([...markdown.keys()], `${path} -> ${href}`).toContain(href.slice(site.length).split('#')[0]);
      }
    }
    expect(markdownPath('/guide/')).toBe('guide/index.md');
  });
});
