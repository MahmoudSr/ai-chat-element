# ai-chat-element — AI assistant integration guide

> **For AI coding assistants (Claude, Copilot, Cursor, etc.):** this file covers
> the whole public API of `ai-chat-element`. Use only names that appear here. It
> ships in the package, so `node_modules/ai-chat-element/AI_USAGE.md` always
> matches the installed version.

- Docs: https://ai-chat-element.dev (add `.md` to a page's address for Markdown;
  every page is listed in https://ai-chat-element.dev/llms.txt)
- Playground: https://ai-chat-element.dev/playground/ (every option live, with a
  code export to paste)

---

## What this package is

`ai-chat-element` is a **framework-agnostic Web Component** (`<ai-chat>`) that
renders a streaming AI chat UI. It works in React, Angular, Vue, Svelte, and
plain HTML because it is a standard custom element. It ships its own styles
(Shadow DOM) and has zero peer dependencies.

- Package name: `ai-chat-element`
- Main import: `import 'ai-chat-element'` (registers `<ai-chat>`)
- Named exports: `openAIAdapter`, `anthropicAdapter`, `functionAdapter`, `AiChat`
- Types: `ChatMessage`, `ChatTransport`, `StreamChunk`, `Role`, `FinishReason`,
  `TokenUsage`, `Attachment`, `MessageAction`, `MessageStep`, `ReasoningStep`,
  `ToolStep`, `ToolState`, `ChatLabels`, `OpenAIAdapterOptions`,
  `AnthropicAdapterOptions`

## The two-step mental model (do NOT skip step 2)

1. `import 'ai-chat-element'` to register the `<ai-chat>` element.
2. Set the `.transport` **property** in JavaScript — this tells the component
   which backend to stream from. Without a transport, the component renders but
   cannot chat.

```js
import 'ai-chat-element';
import { functionAdapter } from 'ai-chat-element';

const chat = document.querySelector('ai-chat');
// Production-safe: talk to your own server, which holds the API key (see below).
// A raw-apiKey adapter is dev/local-only — see CRITICAL rule 4.
chat.transport = functionAdapter(async function* (messages, signal) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(messages),
    signal,
  });
  if (!res.ok) throw new Error(`Chat failed (${res.status})`);
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    yield dec.decode(value, { stream: true });
  }
});
```

## CRITICAL rules for AI assistants

1. **`.transport`, `.messages`, `.labels`, `.messageActions` and `.renderTool`
   are PROPERTIES, not attributes.** Set them with JS (`el.transport = …`), never
   as HTML attributes. They hold objects/functions that don't serialize to strings.
2. **Every other option is an attribute** (full list under API surface), and also
   a camelCase property: `show-header` is `.showHeader`.
3. **Boolean attributes turn off with `="false"`**, e.g. `show-timestamps="false"`.
4. **Never put a raw API key in browser-shipped code** for production, including
   build-time variables like `VITE_*` or `NEXT_PUBLIC_*`. Point an adapter's
   `baseURL` at your own server (which holds the key), or use `functionAdapter`
   to call your `/api/chat` endpoint.
5. **Load it in the browser only.** Importing the package calls
   `customElements.define`, which throws during server rendering. Next.js:
   `dynamic(() => import('./Chat').then((m) => m.Chat), { ssr: false })` from a
   `'use client'` file (`'use client'` alone is not enough). Nuxt:
   `<ClientOnly>` plus a client-only plugin. SvelteKit: `await import(...)`
   inside `onMount`. On a server that only needs the adapters, import from
   `ai-chat-element/adapters`.
6. **Give the element a height** (`style="display:block; height:600px"`, or a
   sized parent it fills). It scrolls its own messages inside that box.
7. **In React**, set `.transport` in a `useEffect` via a `ref`, and listen to
   events with `addEventListener`. Add the JSX types below for TypeScript.
8. **Model IDs:** OpenAI e.g. `gpt-6-luna`; Anthropic e.g. `claude-sonnet-5-5`,
   `claude-opus-5-5`, `claude-haiku-5-5` (no date suffixes). For a local Ollama
   server, set `baseURL: 'http://localhost:11434/v1/chat/completions'` and any
   model you've pulled (e.g. `llama3.2`), with no `apiKey`.

## Transports

| Adapter            | Use for                                                        |
| ------------------ | -------------------------------------------------------------- |
| `openAIAdapter`    | OpenAI + any OpenAI-compatible server (Ollama, Groq, vLLM, …). |
| `anthropicAdapter` | Anthropic Messages API.                                        |
| `functionAdapter`  | Any custom backend — wrap an async generator of text chunks.   |

**Adapter options.** `openAIAdapter({ model, apiKey?, baseURL?, headers?, params?, thinkTags? })`
and `anthropicAdapter({ model, apiKey?, baseURL?, headers?, maxTokens?, params?,
browserAccess? })`. `model` is the only required one. Notes:

- Both adapters show the model's reasoning and tool calls as steps on their own
  (OpenAI-compatible: `reasoning_content` / `reasoning` fields and `tool_calls`;
  Anthropic: thinking blocks, `tool_use`, and server tools like web search).
- `thinkTags` (OpenAI-compatible only, default `true`) shows a reply that STARTS
  with `<think>…</think>` as reasoning (models that emit thinking inline). A
  `<think>` later in a reply stays text. Set `false` to keep it all as text.
- `params` is merged into the request body — sampling options go here. Current
  Claude models reject `temperature`/`top_p`/`top_k`, so leave those out for Anthropic.
  Claude thinking: `params: { thinking: { type: 'adaptive', display: 'summarized' } }`
  with a higher `maxTokens` (e.g. 16000). Without `display` the panel stays empty.
- `headers` adds request headers, e.g. for a proxy that injects auth server-side.
- `maxTokens` (Anthropic only) defaults to 1024; the API requires it.
- `browserAccess` (Anthropic only, default `true`) opts in to the CORS header
  needed to call Anthropic straight from a browser. Ignored behind your own proxy.

```js
chat.transport = openAIAdapter({
  model: 'llama3.2',
  baseURL: 'http://localhost:11434/v1/chat/completions',  // keyless local server
  params: { temperature: 0.4, top_p: 0.9 },
});
```

```js
// Custom backend (recommended for production — key stays on the server)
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
  const dec = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    yield dec.decode(value, { stream: true });   // yield each text chunk
  }
});
```

The matching server route (Next.js `app/api/chat/route.js`; works in any server
with the standard `Request`/`Response`):

```js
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

A transport is any object with:
`send(messages: ChatMessage[], signal: AbortSignal): AsyncIterable<StreamChunk>`
where `StreamChunk` is
`{type:'delta',delta} | {type:'done', finishReason?, usage?} | {type:'error',error}
| {type:'reasoning', delta, redacted?} | {type:'tool', id, name?, title?, args?,
argsDelta?, state?, output?, error?}`.
The `done` chunk may carry `finishReason` (`FinishReason`) and `usage`
(`TokenUsage`) — both optional; see the events note below.

### Reasoning & tool calls

- The built-in adapters show the model's reasoning ("Thinking… / Thought for
  12s", collapsed) and tool calls (one row each: status, name, state, time; opens
  to input + result JSON) automatically. Nothing to configure.
- From a custom backend, `functionAdapter` accepts `string | StreamChunk` yields:
  strings are the answer; `{type:'reasoning', delta}` adds reasoning;
  `{type:'tool', id, ...}` creates OR UPDATES the call with that `id` (send it
  when it starts, with `argsDelta` fragments, and again with `output` or
  `error`). Without `state`: `error` → `error`, `output` → `success`, a new
  call → `running`. States: `pending | running | success | error`.
- The component never RUNS tools. Your backend runs them and streams the chunks.
- Steps land on `message.steps` (`MessageStep[]`: `ReasoningStep | ToolStep`, in
  order, each with `at` = offset into `content` where it happened). `content`
  stays the full answer text. Persist `steps` to show them again on reload. Not
  sent back to the model.
- `reasoning` / `tools` attributes: `collapsed` (default) | `expanded` | `hidden`.
- `.renderTool = (tool, message) => Node | null` replaces a tool's result with
  your own element (e.g. a chart); `null` = default JSON. Called once per change
  of that call, not per token.

```js
chat.transport = functionAdapter(async function* (messages, signal) {
  yield { type: 'reasoning', delta: 'Need the weather.' };
  yield { type: 'tool', id: 't1', name: 'get_weather', args: { city: 'Beirut' } };
  const w = await getWeather('Beirut');               // your code
  yield { type: 'tool', id: 't1', output: w };        // same id: updates the row
  yield `It's ${w.tempC}°C in Beirut.`;
});
```

## API surface

**Attributes:** `theme` (`auto`|`light`|`dark`), `placeholder`, `empty-heading`,
`empty-body`, `show-names`, `show-timestamps`, `assistant-bubble`, `show-header`,
`show-clear`, `show-retry` (default on), `show-copy` (default on — per-message
copy button), `show-edit` (user messages only; fires `ai-chat:message-edit`),
`show-aside`, `aside-side`
(`left`|`right`), `aside-breakpoint` (px of the CHAT's width, default 560, `0`
never: below it the sidebar is a drawer with a built-in toggle), `aside-open`
(drawer open on a narrow chat; set it from your own button; reflected),
`hide-aside-toggle` (keep the drawer, hide the built-in toggle), `system-prompt`, `disabled`, `allow-attachments`, `hide-attach-button` (keep
paste/drag but hide the built-in button), `accept` (default `image/*`),
`max-attachments` (default 5), `max-attachment-size` (bytes, 0 = no cap),
`conversation-id` (your storage key for the conversation on screen; echoed back on
`ai-chat:background-message`), `abort-on-switch` (cancel an in-flight reply on
conversation switch/clear instead of finishing it in the background),
`assistant-avatar-src` / `user-avatar-src` (avatar image URLs; win over the
slots), `has-earlier` (older messages exist: shows "Load earlier messages" at the top and
fires `ai-chat:load-earlier`; clear it at the first message), `load-earlier`
(`scroll` default — loads as the reader nears the top, button too — or `button`
— only on click), `allow-images` (render images in replies — off by default because a model-written
image URL can leak data; off, images show as alt text; forms and form controls in a
reply are always removed, text kept, so a reply can't collect input), `image-hosts`
(space-separated URL prefixes images may load from with `allow-images`; only
`https:`; array property `.imageHosts`), `reasoning` (`collapsed` default — a
one-line "Thought for 12s" the reader can open — `expanded`, or `hidden`; how a
reply's reasoning steps show), `tools` (same three values for tool-call rows;
a failed call's error shows either way).

**Properties (JS only):** `.transport` (required), `.messages`, `.labels`,
`.messageActions` (`(message) => MessageAction[]` — your own buttons in a
message's actions row, `{ id, label, icon?, disabled? }`; `icon` is SVG markup,
sanitized; pressing one fires `ai-chat:message-action`; assign a new function
when its result depends on changed state), `.renderTool` (`(tool: ToolStep,
message) => Node | null` — your own element for a tool call's result, e.g. a
chart, instead of the JSON; `null` = default; called once per change of that
call, not per token; a call with one starts open), `.imageHosts`.

**Methods:** `send(text, attachments?)` → `Promise<boolean>` (resolves after the
stream settles; `false` = no-op, e.g. empty text AND no attachments, or no
transport), `retry()` →
`Promise<boolean>` (re-sends the last user turn), `addMessage(role, content)` →
`ChatMessage` (appends WITHOUT sending — returns the created message; use to seed
history), `stop()` → `void` (ALWAYS aborts the in-flight stream), `clear()` →
`void` (empties conversation + draft; an in-flight reply keeps generating in the
background unless `abort-on-switch` is set), `prependMessages(older)` →
`Promise<void>` (adds older messages ABOVE, keeping the reader's place — the
answer to `ai-chat:load-earlier`; call with `[]` on failure/no results to
re-enable the control), `isGenerating(conversationId)` →
`boolean` (is a reply still streaming in the background for that conversation?),
`openFilePicker()` → `void` (opens the file picker from your own button; needs
`allow-attachments`).

**Events** (all bubble + composed; read `e.detail`; `ai-chat:message-action`
`{actionId, message, index}` fires when one of your `messageActions` buttons is
pressed; `ai-chat:attachment-click` `{attachment, message, index}` fires when a
file card is pressed — cancelable, cancelling stops a link card's download;
`ai-chat:aside-toggle` `{open}` fires when the reader opens/closes the
sidebar drawer — toggle, backdrop, Esc, or a `conversation-id` change; each ALSO
fires as
`ai-chat-<name>` with a dash — same detail, cancelling either cancels both. In an
Angular template bind the dash form, `(ai-chat-message)="…"`: Angular reads
`(ai-chat:message)` as a global target and fails to compile): `ai-chat:load-earlier`
`{conversationId, oldest}` (reader wants older messages — fires once until
`prependMessages()`; `oldest` is the paging cursor; dropped if the conversation
on screen changes first), `ai-chat:submit`
`{content, attachments}`, `ai-chat:message` `{message}` (fires only for a completed
reply that HAS content or steps — not for empty or failed turns, so persisting on
it won't save blank messages; `message` carries `finishReason`/`usage` when
reported, and `steps` when there were any),
`ai-chat:error` `{error}`, `ai-chat:new-chat` `{messages}` (cancelable — fired by
the New-chat button before clearing; `preventDefault()` keeps the current
conversation, and `messages` is what's about to be cleared), `ai-chat:attach`
`{attachments}` (cancelable — fired after picked/dropped/pasted files pass
validation; `preventDefault()` drops them from the tray; mutate `attachment.url`
to swap in an uploaded URL before send), `ai-chat:attach-rejected`
`{file, reason, message}` (reason = `type`|`size`|`too-many`),
`ai-chat:message-edit` `{index, message, newContent}` (fired when the user
confirms an inline edit with `show-edit`; the component does NOT mutate
`.messages` — the consumer decides. ChatGPT behaviour =
`chat.messages = chat.messages.slice(0, index); chat.send(newContent)`),
`ai-chat:preview` `{attachment}` (cancelable — fired when an image is clicked,
staged or sent; `preventDefault()` suppresses the built-in overlay so you can
open your own lightbox), `ai-chat:background-message`
`{conversationId, message, done}` (a reply still streaming for a conversation the
user switched away from — per token with `done:false`, then once with `done:true`
when it settles; see Background streaming below).

```js
chat.addEventListener('ai-chat:message', (e) => console.log(e.detail.message));
```

**Finish reason & token usage:** the settled `message` carries optional
`finishReason` and `usage` when the transport reports them.
`finishReason: FinishReason` is normalized across providers to one vocabulary —
`'stop'` | `'length'` (truncated at the token limit) | `'content_filter'` |
`'tool_calls'` | `'other'` — so consumers don't branch per-provider.
`usage: TokenUsage` is `{ inputTokens?, outputTokens? }`. Both are `undefined`
when the provider (or a local server like some Ollama builds) doesn't report
them. The OpenAI adapter opts into usage reporting automatically
(`stream_options: { include_usage: true }`); custom transports attach the same
fields to their own `done` chunk.

## Background streaming (conversation switch)

Switching conversations mid-reply does NOT cancel the reply (same as
ChatGPT/Claude), and switching BACK shows it still streaming live. Set
`conversation-id` whenever you swap `.messages` and the component does the rest:

```js
function switchTo(id) {
  chat.conversationId = id;      // ← the one line that makes this work
  chat.messages = load(id);      // a reply in flight for `id` resumes rendering
}
```

To persist a reply that finishes while the user is elsewhere:

```js
chat.addEventListener('ai-chat:background-message', (e) => {
  const { conversationId, message, done } = e.detail;
  if (!done) return;                     // per-token progress; ignore for storage
  save(conversationId, message);         // finished reply (check message.error)
});
```

- `conversationId` is the id that was active when that turn was SENT — use it as
  your storage key.
- `chat.isGenerating(id)` → boolean, for marking a row in your history list.
  Toggle that marker IN PLACE on per-token events — never rebuild the list DOM
  per token (it destroys the row mid-click; clicks then need several presses).
- Fires ONLY for conversations the user left; a visible reply settles normally on
  `ai-chat:message`.
- A failed background stream still fires `done:true` with `message.error` set, but
  does NOT fire `ai-chat:error` (no visible conversation to attach it to).
- `stop()` / the Stop button / Esc ALWAYS abort — only an implicit switch or
  `clear()` detaches. Returning to a generating conversation re-arms Stop.
- `clear()` (New-chat) drops `conversationId` so the fresh chat doesn't adopt the
  outgoing conversation's stream — assign your own id on `ai-chat:new-chat`.
- Removing the element aborts every detached stream (no leaked requests).
- The component still holds ONE visible conversation; it keeps a background reply
  only until it settles. You still own history/storage.
- `abort-on-switch` restores the pre-0.4.0 behaviour (cancel on switch).

## Customization (all optional)

- **Theme:** `theme="dark|light|auto"` (auto follows the OS).
- **One-color rebrand:** CSS `--ai-chat-accent` cascades to buttons, user
  bubble, focus ring, and links.
- **Corner radius:** `--ai-chat-radius` (default 8px) rounds every inner element
  together, including `--ai-chat-outer-radius` (the whole widget frame; set to 0
  for a square frame).
- **Names/timestamps:** on by default; rename via
  `chat.labels = { userName, assistantName }`; toggle with `show-names`,
  `show-timestamps`.
- **Message style:** AI messages are borderless plain text by default; add
  `assistant-bubble` to wrap them in a bubble.
- **Avatars:** opt-in. Simplest: `assistant-avatar-src="/bot.png"` /
  `user-avatar-src="/me.png"` (image URLs; win over the slots). Or slots —
  `<img slot="assistant-avatar">`, `<span slot="user-avatar">ME</span>`. Slotted
  avatars are CLONED into each message inside the shadow DOM, so page CSS can't
  reach them: a framework component styled by page CSS renders blank — use the
  `-src` attributes for those. No emoji by default.
- **Header & new-chat button:** `show-header` renders a title bar; `show-clear`
  adds a New-chat button. Replace the whole bar via the `header` slot.
- **Retry:** on by default (`show-retry`); a failed message shows a Retry button
  that re-sends the last user turn. Also callable as `chat.retry()`.
- **Conversation history:** `show-aside` turns on a sidebar column with a
  full-width New-chat button pinned at its top (ChatGPT/Claude layout; enable via
  `show-clear`). Put your own conversation list in the `aside` slot. The component
  stores only ONE conversation — you own the list/storage. Save the outgoing chat
  on the `ai-chat:new-chat` event, switch by setting `chat.messages = saved`, and
  set `chat.conversationId` alongside it (see Background streaming). Use
  `aside-side="right"` and `--ai-chat-aside-width` to place/size it.
- **Composer / input:** one rounded box with the send button inside on the right
  and a bottom action row. Add your own buttons (attach, mic, TTS) via the
  `composer-actions-start` (left) and `composer-actions-end` (right, before send)
  slots — no layout work needed. `--ai-chat-input-max-height` (default 200px) caps
  how tall it grows before scrolling.
- **Files in a reply:** give an assistant message a `kind: 'file'` attachment
  and it renders as a card BELOW the text (icon, `name`, optional `detail` line
  like "CSV · 23 rows"). With an `https:`/`http:`/`blob:`/`data:` `url` it is a
  download link; without one it is a button — make the file in
  `ai-chat:attachment-click`, with `busy: true` on the attachment meanwhile (the
  card reads `preparingFile` and is disabled). Never needs `allow-attachments`.
- **Attachments:** off by default; `allow-attachments` adds a built-in attach
  button + drag-drop + paste (paste a screenshot straight in). Only IMAGES are
  auto-sent to the built-in OpenAI/Anthropic adapters (their chat APIs take images
  directly; no slot for generic files) — other files still render and reach you
  via `ai-chat:submit` with the raw `File`, so your own backend can handle a PDF.
  Config: `accept` (types), `max-attachments` (default 5), `max-attachment-size`
  (bytes). To upload to storage instead of sending inline data URLs, listen for
  the cancelable `ai-chat:attach` and set `attachment.url` to the uploaded URL.
  Replace the button icon via the `attach-icon` slot. Want paste/drag WITHOUT the
  built-in button? Add `hide-attach-button` and trigger the picker yourself via
  `chat.openFilePicker()`.
- **Keyboard:** Enter sends, Shift+Enter = newline, Esc stops an in-flight
  response (works from anywhere inside the widget).
- **i18n / all strings:** override any subset via the `.labels` object
  (`userName`, `assistantName`, `emptyHeading`, `emptyBody`, `copy`, `copied`,
  `typing`, `send`, `stop`, `jumpToLatest`, `inputLabel`, `messagesRegion`,
  `headerTitle`, `clearChat`, `retry`, `emptyResponse`, `copyMessage`, `edit`,
  `saveEdit`, `cancelEdit`, `previewImage` (uses `{name}`), `closePreview`,
  `openFile` (uses `{name}`), `preparingFile`,
  `loadEarlier`, `loadingEarlier`, `openAside`, `closeAside`, `thinking`,
  `thoughtFor` (uses `{duration}`, e.g. `12s`), `thoughtProcess`, `toolPending`,
  `toolRunning`, `toolSuccess`, `toolError`, `toolIncomplete`, `toolNotRun`, `toolInput`,
  `toolOutput`, `moreCharacters` (uses `{count}`; under a tool value too long to
  show whole — Copy still copies all of it), `attach`,
  `removeAttachment`, `attachTooLarge`, `attachWrongType`, `attachTooMany` — the
  three `attach*` messages use `{name}` as a filename placeholder).
- **Deep styling:** `::part()` hooks — `root`, `layout`, `aside`, `aside-list`,
  `header`, `header-slot`, `header-title`, `clear-button`, `messages`, `message`,
  `message-user`, `message-assistant`, `message-system`, `bubble`, `avatar`,
  `meta`, `name`, `time`, `message-attachments`, `message-attachment`,
  `file-card`, `file-card-name`, `file-card-detail`,
  `message-actions`, `action-button`, `copy-button`, `edit-button`,
  `message-edit`, `edit-input`, `edit-actions`, `edit-save-button`,
  `edit-cancel-button`, `preview`, `preview-image`, `preview-close`, `composer`,
  `composer-box`, `composer-attachments`, `attachment-chip`, `attachment-remove`,
  `composer-actions`, `composer-actions-start`, `composer-actions-end`,
  `attach-button`, `input`, `send-button`, `stop-button`, `jump-button`,
  `retry-button`, `aside-toggle`, `aside-scrim`, `custom-action`, `load-earlier`, `load-earlier-row`, `empty`, `empty-icon`,
  `empty-heading`, `empty-body`, `error`, `empty-response`, `reasoning`,
  `reasoning-trigger`, `reasoning-content`, `tool`, `tool-header`, `tool-status`,
  `tool-name`, `tool-body`, `tool-input`, `tool-output`, `tool-error`.
  (`header` = the built-in bar; `header-slot` = the wrapper that also holds your
  `header` slot content and keeps the bar's padding/divider when you fill it.
  Every message row exposes both `message` and a per-role part —
  `message-user` / `message-assistant` / `message-system` — so you can style one
  side without a `[data-role]` selector.)

## All CSS variables (complete — do not invent names not on this list)

Set on the `ai-chat` element or `:root`. Defaults shown; most inherit a parent
so setting a few is enough (e.g. all radii follow `--ai-chat-radius`).

Colors: `--ai-chat-bg` (#fff), `--ai-chat-fg` (#1a1a1a), `--ai-chat-muted`
(#6b7280), `--ai-chat-border` (#e5e7eb), `--ai-chat-accent` (#4f46e5),
`--ai-chat-accent-fg` (#fff), `--ai-chat-user-bg` (=accent), `--ai-chat-user-fg`
(=accent-fg), `--ai-chat-assistant-bg` (#f3f4f6), `--ai-chat-assistant-fg`
(#1a1a1a), `--ai-chat-code-bg` (#0d1117), `--ai-chat-code-fg` (#e6edf3),
`--ai-chat-error` (#dc2626). Dark mode auto-swaps bg/fg/muted/border/assistant-*.
Per-message action buttons: `--ai-chat-action-color` (= muted),
`--ai-chat-action-hover-color` (= fg), `--ai-chat-action-hover-bg` (fg 8%).
Image preview overlay: `--ai-chat-preview-backdrop` (subtle black 35%; `0` for
none, darker for a classic lightbox). Images carry a hairline edge so a light
screenshot reads on a light chat: `--ai-chat-image-border-width` (1px, `0`
removes) and `--ai-chat-image-border-color` (fg 14%).

Keyboard focus ring (`:focus-visible` only, subtle by default):
`--ai-chat-focus-color` (softened accent), `--ai-chat-focus-width` (2px, 0 removes),
`--ai-chat-focus-offset` (2px).

Borders (0 removes): `--ai-chat-border-width` (1px), `--ai-chat-input-border-width`,
`--ai-chat-composer-border-width` (0), `--ai-chat-header-border-width`,
`--ai-chat-code-border-width`, `--ai-chat-table-border-width`.

Reply content (markdown; defaults derive from the palette, dark mode follows):
`--ai-chat-table-header-bg` (fg 5%), `--ai-chat-table-header-fg` (= muted),
`--ai-chat-table-row-divider` (= border; rules between rows only),
`--ai-chat-table-stripe-bg` (transparent), `--ai-chat-table-cell-padding`
(6px 12px), `--ai-chat-table-radius` (= radius-sm), `--ai-chat-link-color`
(= accent), `--ai-chat-link-hover-color`, `--ai-chat-strong-fg` (inherit),
`--ai-chat-heading-fg` (inherit), `--ai-chat-marker-color` (= muted),
`--ai-chat-blockquote-border` (= border). Tables use tabular numerals and honour
markdown column alignment. Reasoning: `--ai-chat-reasoning-color` (= muted),
`--ai-chat-reasoning-font-size` (0.92em), `--ai-chat-reasoning-border-color`
(= border; rule beside opened reasoning), `--ai-chat-reasoning-max-height`
(320px; opened reasoning scrolls past it). Tool calls: `--ai-chat-tool-bg`
(fg 3%), `--ai-chat-tool-border-color` (= border), `--ai-chat-tool-radius`
(= radius), `--ai-chat-tool-font-size` (0.9em), `--ai-chat-tool-running-color`
(= accent), `--ai-chat-tool-success-color` (#16a34a),
`--ai-chat-tool-error-color` (= error), `--ai-chat-tool-output-max-height`
(320px).

Radius (all = --ai-chat-radius): `--ai-chat-radius` (8px), `--ai-chat-outer-radius`
(= radius; 0 for square), `--ai-chat-bubble-radius`, `--ai-chat-input-radius`, `--ai-chat-button-radius`,
`--ai-chat-send-radius`, `--ai-chat-new-chat-radius` (= button-radius),
`--ai-chat-jump-radius` (50%), `--ai-chat-code-radius`,
`--ai-chat-avatar-radius`, `--ai-chat-attachment-radius`,
`--ai-chat-action-radius` (= button-radius), `--ai-chat-radius-sm`.
Note: `--ai-chat-button-radius: 50%` gives circular icon buttons but turns the
sidebar's full-width New-chat button into a pill — set `--ai-chat-new-chat-radius`
(e.g. to the master radius) to keep that button rectangular.

Fonts/size: `--ai-chat-font`, `--ai-chat-font-mono`, `--ai-chat-font-size` (15px),
`--ai-chat-line-height` (1.55), `--ai-chat-max-width` (760px), `--ai-chat-gap`
(16px), `--ai-chat-avatar-size` (32px), `--ai-chat-avatar-bg` (= assistant-bg; the
avatar tile), `--ai-chat-button-size` (42px),
`--ai-chat-send-size` (34px), `--ai-chat-clear-size` (32px), `--ai-chat-jump-size`
(36px), `--ai-chat-input-max-height` (200px),
`--ai-chat-attachment-thumb-size` (32px),
`--ai-chat-attachment-image-max-width` (320px),
`--ai-chat-action-size` (28px; per-message action buttons),
`--ai-chat-show-avatars` (grid; `none` hides).

Padding: `--ai-chat-bubble-inset-x` (14px; horizontal text inset — the name/time
label aligns to it, and `--ai-chat-bubble-padding` derives its horizontal value
from it), `--ai-chat-bubble-padding`, `--ai-chat-input-padding`,
`--ai-chat-messages-padding`, `--ai-chat-composer-padding`, `--ai-chat-header-padding`,
`--ai-chat-messages-scrollbar-gutter` (stable; `auto` gives the strip back).

Sidebar (with show-aside): `--ai-chat-aside-width` (260px), `--ai-chat-aside-bg`
(transparent), `--ai-chat-aside-padding` (12px), `--ai-chat-aside-scrollbar-gutter`
(auto; `stable` reserves the strip), `--ai-chat-aside-drawer-bg` (= bg; the drawer
on a narrow chat), `--ai-chat-aside-scrim` (rgb(0 0 0 / 0.3); behind the drawer).

## All slots (complete)

Children of `<ai-chat>` with a `slot` attribute: `<div slot="header">…</div>`.

- **Content:** `header` (replaces the top bar; needs `show-header`), `aside`
  (your conversation list; needs `show-aside`), `empty` (replaces the whole empty
  state), `assistant-avatar`, `user-avatar`.
- **Composer buttons:** `composer-actions-start` (left), `composer-actions-end`
  (right, before Send).
- **Icons:** `send-icon`, `stop-icon`, `jump-icon`, `clear-icon`, `retry-icon`,
  `copy-icon`, `copied-icon` (the tick after a copy), `edit-icon`, `error-icon`,
  `empty-icon`, `attach-icon`, `aside-toggle-icon`.

## Minimal working examples

The adapters below talk to a local Ollama, which needs no key. For a hosted
model, use the `functionAdapter` code under Transports instead.

### Plain HTML

```html
<ai-chat theme="auto" style="display:block; height:600px"></ai-chat>
<script type="module">
  // No build step: load from a CDN. With a bundler, import 'ai-chat-element'.
  import { openAIAdapter } from 'https://esm.sh/ai-chat-element@0.7.3';
  document.querySelector('ai-chat').transport = openAIAdapter({
    model: 'llama3.2',
    baseURL: 'http://localhost:11434/v1/chat/completions',
  });
</script>
```

### React

```tsx
'use client'; // Next.js: also load this component with ssr: false (rule 5)
import { openAIAdapter } from 'ai-chat-element';
import type { AiChat } from 'ai-chat-element';
import { useEffect, useRef } from 'react';

export function Chat() {
  const ref = useRef<AiChat>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.transport = openAIAdapter({
      model: 'llama3.2',
      baseURL: 'http://localhost:11434/v1/chat/completions',
    });
    const onMessage = (e: Event) => console.log((e as CustomEvent).detail.message);
    el.addEventListener('ai-chat:message', onMessage);
    return () => el.removeEventListener('ai-chat:message', onMessage);
  }, []);
  return <ai-chat ref={ref} style={{ display: 'block', height: 600 }} />;
}
```

JSX types (put this once in a `.ts` file that has an import, and add the
attributes you use):

```ts
import type { AiChat } from 'ai-chat-element';
import type { DetailedHTMLProps, HTMLAttributes } from 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'ai-chat': DetailedHTMLProps<HTMLAttributes<AiChat>, AiChat> & {
        theme?: 'auto' | 'light' | 'dark';
        placeholder?: string;
        'show-header'?: boolean;
      };
    }
  }
}
```

### Vue

In `vite.config.ts`, pass
`vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === 'ai-chat' } } })`.

```vue
<template>
  <ai-chat ref="chat" style="display:block; height:600px" @ai-chat-message="onMessage" />
</template>

<script setup>
import { openAIAdapter } from 'ai-chat-element';
import { onMounted, ref } from 'vue';

const chat = ref(null);
onMounted(() => {
  chat.value.transport = openAIAdapter({
    model: 'llama3.2',
    baseURL: 'http://localhost:11434/v1/chat/completions',
  });
});
const onMessage = (e) => console.log(e.detail.message);
</script>
```

### Angular

```ts
import { openAIAdapter } from 'ai-chat-element';
import { AfterViewInit, Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, ViewChild } from '@angular/core';

@Component({
  selector: 'app-chat',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `<ai-chat #chat style="display:block; height:600px" (ai-chat-message)="onMessage($event)"></ai-chat>`,
})
export class ChatComponent implements AfterViewInit {
  @ViewChild('chat') chat!: ElementRef;
  ngAfterViewInit() {
    this.chat.nativeElement.transport = openAIAdapter({
      model: 'llama3.2',
      baseURL: 'http://localhost:11434/v1/chat/completions',
    });
  }
  onMessage(e: Event) {
    console.log((e as CustomEvent).detail.message);
  }
}
```

### Svelte

```svelte
<script>
  import { onMount } from 'svelte';
  let chat;
  onMount(async () => {
    // Imported here so it never runs during SvelteKit's server render.
    const { openAIAdapter } = await import('ai-chat-element');
    chat.transport = openAIAdapter({
      model: 'llama3.2',
      baseURL: 'http://localhost:11434/v1/chat/completions',
    });
  });
</script>

<ai-chat bind:this={chat} style="display:block; height:600px"></ai-chat>
```
