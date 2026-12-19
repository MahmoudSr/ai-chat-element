---
description: "Use the ai-chat Web Component in React and Next.js: set the transport in an effect, listen with addEventListener, and load it on the client only."
---

# React and Next.js

Three things matter in React:

- **Properties** like `transport` are objects, so set them on the element in an
  effect, not as JSX attributes.
- **Events** have a colon in their name (`ai-chat:message`), so subscribe with
  `addEventListener`.
- **On a server-rendering framework** (Next.js), load the package on the client
  only.

```tsx
'use client'; // Next.js app router: this component runs on the client
import 'ai-chat-element';
import { functionAdapter } from 'ai-chat-element';
import type { AiChat } from 'ai-chat-element';
import { useEffect, useRef } from 'react';

export function Chat() {
  const ref = useRef<AiChat>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Talk to your own /api/chat route so the API key stays on the server.
    el.transport = functionAdapter(async function* (messages, signal) {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(messages),
        signal,
      });
      if (!res.ok) throw new Error(`Chat failed (${res.status})`);
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        yield decoder.decode(value, { stream: true });
      }
    });

    const onMessage = (e: Event) => console.log((e as CustomEvent).detail.message);
    el.addEventListener('ai-chat:message', onMessage);
    return () => el.removeEventListener('ai-chat:message', onMessage);
  }, []);

  return <ai-chat ref={ref} theme="dark" />;
}
```

## Next.js

`'use client'` alone isn't enough: Next.js also renders client components on the
server, where importing the package throws. Load your `Chat` with server
rendering off:

```tsx
'use client'; // ssr: false is only allowed in a client component
import dynamic from 'next/dynamic';

const Chat = dynamic(() => import('./Chat').then((m) => m.Chat), { ssr: false });

export default function Page() {
  return <Chat />;
}
```

## TypeScript

For `<ai-chat>` to typecheck in JSX, augment `React.JSX` once:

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

Add the attributes you use. Unlisted ones still work at runtime; they just
aren't typed.
