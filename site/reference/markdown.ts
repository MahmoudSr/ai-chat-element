/**
 * Turns one docs page into plain Markdown for AI assistants: every page is also
 * served with `.md` at the end of its address, and "Copy for AI" copies that.
 *
 * The pages hold a few things only the site can draw (live demos, tables built
 * from the source, tabs). Each becomes ordinary Markdown here. Pure, so the
 * site build and test/ai-docs.test.ts run the same code.
 */
import type { ApiData } from './extract.ts';
import {
  attributeDescriptions,
  cssVarDescriptions,
  eventDescriptions,
  methodDescriptions,
  propertyDescriptions,
  slotDescriptions,
} from './descriptions.ts';
import { attributeGroups, cssVarGroups, labelGroups, partGroups } from './groups.ts';

export interface PageInput {
  /** The page's file, relative to site/: 'guide/install.md'. */
  path: string;
  source: string;
  api: ApiData;
  /** src/types.ts, for the page that shows it. */
  types: string;
  /** The site's address, ending in a slash. */
  site: string;
}

const cell = (text: string) => text.replace(/[\\|]/g, '\\$&').replace(/\s*\n\s*/g, ' ');
const code = (text: string) => '`' + text + '`';
function table(head: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.map(cell).join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
}

function varTable(api: ApiData, group: string) {
  const values = new Map(api.cssVars.map((v) => [v.name, v.value]));
  return table(
    ['Variable', 'Default', 'What it changes'],
    cssVarGroups[group].map((short) => {
      const name = `--ai-chat-${short}`;
      return [code(name), code(values.get(name)!), cssVarDescriptions[name]];
    }),
  );
}

function refGroup(api: ApiData, kind: string, group: string) {
  if (kind === 'parts') return partGroups[group].map(code).join(', ');
  if (kind === 'labels') {
    return table(
      ['Key', 'Default'],
      labelGroups[group].map((key) => [code(key), api.labels.find((l) => l.key === key)!.text]),
    );
  }
  return table(
    ['Attribute', 'Property', 'Type', 'Default', 'What it does'],
    attributeGroups[group].map((name) => {
      const a = api.attributes.find((x) => x.name === name)!;
      return [code(name), code(a.property), code(a.type), a.default ? code(a.default) : '', attributeDescriptions[name]];
    }),
  );
}

/** A hand-written <table> that loops over one of the generated lists. */
function loopTable(api: ApiData, html: string): string {
  if (html.includes('data.events')) {
    return table(
      ['Event', 'e.detail', 'When it fires'],
      api.events.map((e) => [code(e), code(eventDescriptions[e].detail), eventDescriptions[e].text]),
    );
  }
  if (html.includes('data.properties')) {
    return table(
      ['Property', 'Type', 'What it does'],
      api.properties.map((p) => [code(p.name), code(p.type), propertyDescriptions[p.name]]),
    );
  }
  if (html.includes('data.methods')) {
    return table(['Method', 'What it does'], api.methods.map((m) => [code(m.signature), methodDescriptions[m.name]]));
  }
  if (html.includes('data.slots')) {
    return table(['Slot', 'What goes there'], [...api.slots].sort().map((s) => [code(s), slotDescriptions[s]]));
  }
  return html; // unknown: left in place, so the check below reports it
}

/** '/guide/' -> 'guide/index.md', '/guide/install' -> 'guide/install.md'. */
export const markdownPath = (pathname: string) => {
  const p = pathname.replace(/^\//, '').replace(/\.html$/, '');
  return p === '' || p.endsWith('/') ? `${p}index.md` : `${p}.md`;
};

export function pageToMarkdown({ path, source, api, types, site }: PageInput): string {
  const pageUrl = site + path.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '');

  const prose = (text: string) =>
    text
      .replace(/<script setup>[\s\S]*?<\/script>\n*/g, '')
      .replace(/<label class="fd-filter">[\s\S]*?<\/label>\n*/g, '')
      .replace(/<(?:LiveDemo|ThemeLab)\b[^>]*\/>\n*/g, '')
      .replace(/<VarTable group="(\w+)" \/>/g, (_m, g) => varTable(api, g))
      .replace(/<RefGroup kind="(\w+)" group="(\w+)" \/>/g, (_m, k, g) => refGroup(api, k, g))
      .replace(/<table class="fd-ref">[\s\S]*?<\/table>/g, (html) => loopTable(api, html))
      .replace(/\{\{ data\.(\w+)\.length \}\}/g, (_m, list) => String(api[list as keyof ApiData].length))
      .replace(/^(#+ .*?) \{#[\w-]+\}$/gm, '$1')
      .replace(/^::: code-group\n+/gm, '')
      .replace(/^::: (tip|warning|danger|info) (.+)$/gm, '**$2**\n')
      .replace(/^:::\n*/gm, '')
      .replace(/^<<< .*src\/types\.ts$/gm, () => '```ts\n' + types.trim() + '\n```')
      // Links: full addresses, to the Markdown copy of the page they point at.
      .replace(/\]\((?!https?:|mailto:)([^)\s]+)\)/g, (_m, href) => {
        const to = new URL(href, pageUrl);
        return `](${site}${markdownPath(to.pathname)}${to.hash})`;
      });

  const body = source.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n+/, '');
  const description = source.match(/^description: (".*")\r?$/m);

  // Code samples pass through untouched; a tab's name becomes a line above it.
  const out = body
    .split(/(^```[\s\S]*?^```$)/m)
    .map((part) =>
      part.startsWith('```') ? part.replace(/^```(\w+) \[([^\]]+)\]/, '**$2**\n\n```$1') : prose(part),
    );

  const leftover = out
    .filter((part) => !/^(?:\*\*[^\n]*\*\*\n\n)?```/.test(part))
    .join('')
    .replace(/```[\s\S]*?```|`[^`\n]*`/g, '')
    .match(/\{\{|<\/?[A-Z]\w+|<(?:script|table|label)\b|^:::|^<<</m);
  if (leftover) throw new Error(`${path}: "${leftover[0]}" has no Markdown form. Add one in site/reference/markdown.ts.`);

  const [title, ...rest] = out.join('').trim().split('\n');
  const summary = description ? `\n\n> ${JSON.parse(description[1])}` : '';
  return `${title}${summary}\n\nPage: ${pageUrl}\n${rest.join('\n')}\n`.replace(/\n{3,}/g, '\n\n');
}
