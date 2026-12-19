---
description: "Help Claude, Cursor, Copilot or ChatGPT write correct ai-chat-element code: one rule for your project, prompts to copy, and every docs page as Markdown."
---

# Use with AI

AI assistants often guess the names of attributes and events, and guess wrong.
Give yours the real list and it gets them right.

## Tell your assistant once

The npm package includes a guide written for AI assistants. It lists
everything the chat can do, and it always matches the version you installed.

Add this to your project's `AGENTS.md`:

```md
## ai-chat-element

Before you write or change code that uses `<ai-chat>`, read
`node_modules/ai-chat-element/AI_USAGE.md`. It lists every attribute, property,
method, event, slot, part, label and CSS variable.
Do not use a name that is not in that file.
```

Some tools use a different file name:

| Tool | File |
| --- | --- |
| Cursor, Codex, GitHub Copilot, Windsurf, Junie | `AGENTS.md` |
| Claude Code | `CLAUDE.md` |
| Gemini CLI | `GEMINI.md` |

## Ask for what you want

Copy one of these and change the details to fit your app.

**Add a chat**

```text
Add an AI chat to this app with ai-chat-element.
Read node_modules/ai-chat-element/AI_USAGE.md first.
Create a server route at /api/chat that calls OpenAI with the key from
OPENAI_API_KEY and streams the text back. The key must never reach the browser.
Connect the chat to that route with functionAdapter.
```

**Match your design**

```text
Style <ai-chat> to match this app, in light and dark mode.
Read node_modules/ai-chat-element/AI_USAGE.md first.
Use its CSS variables. Use ::part() only when no variable does the job.
```

**Add a history sidebar**

```text
Add a list of past conversations to our <ai-chat>.
Read node_modules/ai-chat-element/AI_USAGE.md first.
Use show-aside, the aside slot and the ai-chat:new-chat event.
Set conversationId every time you change messages. Save the conversations in
our database.
```

## In ChatGPT or Claude on the web

These can't see your project, so give them the docs yourself:

- **One topic:** open its page here, press **Copy for AI** at the top, and paste
  it into the conversation.
- **Everything:** paste the
  [full guide](https://ai-chat-element.dev/llms-full.txt), or give the assistant
  its link.

## Check the code you get

These are the mistakes worth looking for:

- **The API key is on the server.** If you see `apiKey` in browser code, ask for
  a server route instead. See [Your own backend](../models/your-backend).
- **`transport` is set from JavaScript**, not written as an HTML attribute.
- **The chat has a height.** It fills the box you put it in.
- **Next.js, Nuxt and SvelteKit load it in the browser only.** See
  [Server-side rendering](./install#server-side-rendering).

## All the files

| File | What's in it |
| --- | --- |
| [llms.txt](https://ai-chat-element.dev/llms.txt) | A list of every docs page, with one line about each. |
| [llms-full.txt](https://ai-chat-element.dev/llms-full.txt) | The full guide in one file. The same text as `AI_USAGE.md`. |
| Any page, as Markdown | Add `.md` to its address, like [/guide/install.md](https://ai-chat-element.dev/guide/install.md). |
