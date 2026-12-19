---
description: "The production-safe setup: your server holds the API key and streams text back, and functionAdapter turns that stream into a transport for the chat."
---

# Your own backend

The production-safe setup: **your server holds the API key**, calls the model,
and streams text back. The browser never sees the key. `functionAdapter` turns
that stream into a transport.

## In the browser

```js
import { functionAdapter } from 'ai-chat-element';

chat.transport = functionAdapter(async function* (messages, signal) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(messages),
    signal,
  });
  if (!res.ok) throw new Error(`Chat failed (${res.status})`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    yield decoder.decode(value, { stream: true }); // each chunk of text you yield is appended
  }
});
```

Your function gets the whole conversation (`messages`, each with `role` and
`content`) and an `AbortSignal` that fires when the user presses Stop. Pass the
signal to `fetch` so Stop really cancels the request.

## On the server

Your route calls the provider with the key from its own environment and
forwards the text. This is a complete Next.js route; the same code works in any
server that uses the standard `Request` and `Response`.

```js
// app/api/chat/route.js: runs on your server only. The key never leaves it.
export async function POST(req) {
  const messages = await req.json();

  const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-6-luna',
      stream: true,
      // Only these two fields: the API rejects ones it doesn't know.
      messages: messages.map(({ role, content }) => ({ role, content })),
    }),
    signal: req.signal, // Stop in the chat stops the model too
  });
  if (!upstream.ok) return new Response('The AI service failed', { status: 502 });

  // OpenAI streams lines of "data: {json}". Pass on only the text.
  let rest = '';
  const text = upstream.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(new TransformStream({
      transform(chunk, out) {
        const lines = (rest + chunk).split('\n');
        rest = lines.pop();
        for (const line of lines) {
          const data = line.startsWith('data: ') ? line.slice(6).trim() : '';
          if (!data || data === '[DONE]') continue;
          const delta = JSON.parse(data).choices[0]?.delta?.content;
          if (delta) out.enqueue(delta);
        }
      },
    }))
    .pipeThrough(new TextEncoderStream());

  return new Response(text, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
```

## Reasoning and tool calls

Yield plain strings for the answer, and chunk objects for anything richer:

```js
chat.transport = functionAdapter(async function* (messages, signal) {
  yield { type: 'reasoning', delta: 'The user wants the weather…' };
  yield { type: 'tool', id: 't1', name: 'weather', args: { city: 'Beirut' } };
  yield { type: 'tool', id: 't1', output: { tempC: 24 } };
  yield 'It is 24°C in Beirut.';
  yield { type: 'done', finishReason: 'stop', usage: { inputTokens: 12, outputTokens: 9 } };
});
```

| Chunk | What it does |
| --- | --- |
| a string | Appends answer text. |
| `{ type: 'reasoning', delta }` | Appends to the reasoning panel. |
| `{ type: 'tool', id, … }` | Adds a tool row, or updates the one with the same `id`. Fields: `name`, `title`, `args`, `argsDelta`, `state`, `output`, `error`, all optional. |
| `{ type: 'done' }` | Ends the reply. Add `finishReason` and `usage` to report them; see [finish reason and usage](./finish-and-usage). |
| `{ type: 'error', error }` | Ends the reply as failed, showing your message and Retry. |

If your function just returns, the reply ends normally. If it throws, the
reply fails with the error's message.

## Writing a transport by hand

A transport is any object with a `send(messages, signal)` method that returns
an async iterable of chunks. `functionAdapter` is a thin wrapper around that:

```ts
import type { ChatTransport } from 'ai-chat-element';

const transport: ChatTransport = {
  async *send(messages, signal) {
    yield { type: 'delta', delta: 'Hello' };
    yield { type: 'done' };
  },
};
```
