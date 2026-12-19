import { afterEach, describe, expect, it, vi } from 'vitest';
import { anthropicAdapter, functionAdapter, openAIAdapter } from '../src/index.ts';
import type { ChatTransport } from '../src/index.ts';
import { strips } from '../site/.vitepress/theme/demo/decks.ts';
import backend from '../site/models/your-backend.md?raw';
import quickStart from '../site/guide/quick-start.md?raw';
import readme from '../README.md?raw';
import aiUsage from '../AI_USAGE.md?raw';

/**
 * People copy these samples, so this runs them: the text is cut out of the docs
 * and executed. They used to leave out the API key, send fields OpenAI rejects,
 * and break letters split between two network chunks.
 */
const blocks = (md: string) =>
  [...md.replace(/\r\n/g, '\n').matchAll(/```(?:js|ts|tsx|html|svelte)\n([\s\S]*?)```/g)].map((m) => m[1]);
const find = (md: string, text: string) => blocks(md).filter((b) => b.includes(text));

/** Runs a `chat.transport = …` sample and returns the transport it sets. */
function transportFrom(code: string): ChatTransport {
  const chat: { transport?: ChatTransport } = {};
  const body = code.replace(/^import .*$/gm, '').replace(/^const chat = .*$/m, '');
  new Function('chat', 'functionAdapter', 'openAIAdapter', 'anthropicAdapter', 'apiKey', body)(
    chat, functionAdapter, openAIAdapter, anthropicAdapter, 'test-key',
  );
  return chat.transport!;
}

const history = [{ id: 'm1', role: 'user' as const, content: 'Hi', createdAt: 1 }];

async function run(transport: ChatTransport) {
  let text = '';
  let error: string | undefined;
  for await (const c of transport.send(history, new AbortController().signal)) {
    if (c.type === 'delta') text += c.delta;
    if (c.type === 'error') error = c.error;
  }
  return { text, error };
}

/** A body cut every 3 bytes, so Arabic letters and emoji are split. */
function inPieces(text: string) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += 3) c.enqueue(bytes.slice(i, i + 3));
      c.close();
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

const answer = 'مرحبا 👋 data: [DONE] is just text here';
const clients: [string, string][] = [
  ['your-backend.md', backend],
  ['quick-start.md', quickStart],
  ['README.md', readme],
  ['AI_USAGE.md', aiUsage],
  ['home page', strips.find((s) => s.id === 'backend')!.answer],
].flatMap(([name, md]) =>
  find(md, "fetch('/api/chat'")
    .filter((b) => b.includes('chat.transport ='))
    .map((code, i): [string, string] => [`${name} #${i + 1}`, code]),
);

describe('the samples people copy really work', () => {
  it('finds a client sample in every doc', () => {
    expect(new Set(clients.map(([n]) => n.split(' #')[0])).size).toBe(5);
  });

  it.each(clients)('%s: streams text without breaking split letters', async (_name, code) => {
    vi.stubGlobal('fetch', async () => new Response(inPieces(answer)));
    expect(await run(transportFrom(code))).toEqual({ text: answer, error: undefined });
  });

  it.each(clients)('%s: a failed request is an error, not an answer', async (_name, code) => {
    vi.stubGlobal('fetch', async () => new Response('<h1>Oops</h1>', { status: 500 }));
    const r = await run(transportFrom(code));
    expect(r.text).toBe('');
    expect(r.error).toContain('500');
  });

  it.each([['your-backend.md', backend], ['README.md', readme], ['AI_USAGE.md', aiUsage]])(
    '%s: the server route talks to OpenAI and returns plain text',
    async (_name, md) => {
      const [code] = find(md, 'export async function POST');
      let sent: any;
      vi.stubGlobal('process', { env: { OPENAI_API_KEY: 'k' } });
      vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
        sent = JSON.parse(init.body as string);
        const events = [...answer].map((ch) => `data: ${JSON.stringify({ choices: [{ delta: { content: ch } }] })}\n\n`);
        return new Response(inPieces(`${events.join('')}data: {"choices":[]}\n\ndata: [DONE]\n\n`));
      });
      const POST = new Function(`${code.replace('export ', '')}; return POST;`)();
      const res = await POST(new Request('http://x.test/api/chat', { method: 'POST', body: JSON.stringify(history) }));
      expect(await res.text()).toBe(answer);
      // OpenAI answers 400 to message fields it doesn't know (id, createdAt).
      expect(sent.messages).toEqual([{ role: 'user', content: 'Hi' }]);
    },
  );

  it.each(strips.filter((s) => s.kind === 'model').map((s) => [s.name, s.answer]))(
    'home page, %s: the code runs and sets a transport',
    (_name, md) => {
      expect(typeof transportFrom(blocks(md)[0]).send).toBe('function');
    },
  );

  it.each(['Anthropic', 'OpenRouter', 'OpenAI'])('home page, %s: the hosted API gets a key', async (name) => {
    let headers = new Headers();
    vi.stubGlobal('fetch', async (_u: string, init: RequestInit) => {
      headers = new Headers(init.headers);
      return new Response('', { status: 401 });
    });
    await run(transportFrom(blocks(strips.find((s) => s.name === name)!.answer)[0]));
    expect((headers.get('authorization') ?? '') + (headers.get('x-api-key') ?? '')).toContain('test-key');
  });

  it('no doc recommends a model that is shut down', () => {
    // gpt-4o / gpt-4.1: 14 January 2027. Groq llama-3.3: 16 August 2026.
    const pages = import.meta.glob('../site/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const all = { ...pages, 'README.md': readme, 'AI_USAGE.md': aiUsage, home: strips.map((s) => s.answer).join('\n') };
    const bad = Object.entries(all).filter(([, t]) => /gpt-4o|gpt-4\.1|llama-3\.3-70b-versatile/.test(t)).map(([f]) => f);
    expect(bad).toEqual([]);
  });
});
