/**
 * The playground's control definitions.
 *
 * One entry per knob, describing it declaratively — the panel UI, the applying
 * of values to the element, and the generated code snippet are ALL derived from
 * this list. Adding a CSS variable to the component means adding one line here
 * and it shows up everywhere, in sync.
 *
 * kind: 'attr'  -> an HTML attribute on <ai-chat>
 *       'var'   -> a CSS custom property
 *       'label' -> a key on the .labels object
 *       'frame' -> styles the playground's own wrapper (not the component)
 *       'slot'  -> toggles demo content in a named slot
 */

const px = (v) => `${v}px`;

export const CONTROLS = [
  // ---------- Transport ----------
  { g: 'AI model', kind: 'meta', key: 'transport', type: 'select', label: 'Connect to', def: 'mock',
    options: [['mock', 'Demo (fake AI)'], ['ollama', 'Ollama (real AI on your computer)']],
    hint: 'The demo works right away. Ollama is a free app that runs a real AI.' },
  { g: 'AI model', kind: 'meta', key: 'ollamaModel', type: 'select', def: 'llama3.2', label: 'Ollama model',
    showIf: (get) => get('transport') === 'ollama',
    // Options come from the models actually installed (fetched from /api/tags by
    // probeOllama). Falls back to the current value until the list loads.
    options: (ctx) => {
      const installed = ctx.installedModels || [];
      const cur = ctx.get('ollamaModel');
      const names = installed.length ? installed : (cur ? [cur] : ['llama3.2']);
      // Keep the current value selectable even if it's not (yet) in the list.
      if (cur && !names.includes(cur)) names.unshift(cur);
      return names.map((n) => [n, n]);
    },
    hint: 'The models installed on your computer. To send images, pick one that can see, like llava.' },
  { g: 'AI model', kind: 'meta', key: 'scenario', type: 'select', label: 'Demo reply', def: 'normal',
    options: [
      ['normal', 'Normal (markdown + code)'],
      ['long', 'Long answer (scroll test)'],
      ['slow', 'Slow first token (2.6s)'],
      ['empty', 'Empty reply'],
      ['markdown', 'Every kind of formatting'],
      ['xss', 'Unsafe HTML (gets cleaned)'],
      ['reasoning', 'Reasoning (thinking, then answer)'],
      ['agent', 'Agent (tools between text)'],
      ['toolError', 'Tool call that fails'],
      ['toolChart', 'Tool with a custom chart (renderTool)'],
    ],
    showIf: (get) => get('transport') === 'mock',
    hint: 'Pick what the fake AI answers.' },

  // ---------- Behaviour ----------
  { g: 'Basics', kind: 'attr', key: 'theme', type: 'select', label: 'Light or dark', def: 'light',
    options: [['auto', 'same as the computer'], ['light', 'light'], ['dark', 'dark']] },
  { g: 'Basics', kind: 'attr', key: 'placeholder', type: 'text', def: 'Ask me anything…', label: 'Hint in the empty input' },
  { g: 'Basics', kind: 'attr', key: 'reasoning', type: 'select', label: 'AI thinking', def: 'collapsed',
    hint: 'Pick the demo reply "Reasoning" to see it.',
    options: [['collapsed', 'closed'], ['expanded', 'open'], ['hidden', 'hidden']] },
  { g: 'Basics', kind: 'attr', key: 'tools', type: 'select', label: 'Tools the AI uses', def: 'collapsed',
    hint: 'Pick the demo reply "Agent" to see it.',
    options: [['collapsed', 'closed'], ['expanded', 'open'], ['hidden', 'hidden']] },
  { g: 'Basics', kind: 'attr', key: 'system-prompt', type: 'textarea', def: '', label: 'Instructions for the AI',
    hint: 'Sent with every message. The reader never sees it.' },
  { g: 'Basics', kind: 'attr', key: 'disabled', type: 'bool', def: false, label: 'Turn the chat off' },

  // ---------- Chrome ----------
  { g: 'Show or hide', kind: 'attr', key: 'show-header', type: 'bool', def: false, label: 'Top bar' },
  { g: 'Show or hide', kind: 'attr', key: 'show-clear', type: 'bool', def: false, label: 'New chat button' },
  { g: 'Show or hide', kind: 'attr', key: 'show-retry', type: 'bool', def: true, label: 'Retry button after an error' },
  { g: 'Show or hide', kind: 'attr', key: 'show-copy', type: 'bool', def: true, label: 'Copy button on messages',
    hint: 'Point at a message to see it.' },
  { g: 'Show or hide', kind: 'attr', key: 'show-edit', type: 'bool', def: false, label: 'Edit button on your messages',
    hint: 'Point at one of your own messages to see it.' },
  { g: 'Show or hide', kind: 'attr', key: 'show-names', type: 'bool', def: true, label: 'Names' },
  { g: 'Show or hide', kind: 'attr', key: 'show-timestamps', type: 'bool', def: true, label: 'Times' },
  { g: 'Show or hide', kind: 'attr', key: 'assistant-bubble', type: 'bool', def: false, label: 'Bubble around AI replies',
    hint: 'Off looks like ChatGPT and Claude: plain text.' },
  { g: 'Show or hide', kind: 'attr', key: 'show-aside', type: 'bool', def: false, label: 'Sidebar with past chats',
    hint: 'Your app keeps the list of chats.' },
  { g: 'Show or hide', kind: 'attr', key: 'aside-side', type: 'select', def: 'left', label: 'Sidebar side',
    options: [['left', 'left'], ['right', 'right']], showIf: (get) => get('show-aside') },
  { g: 'Show or hide', kind: 'attr', key: 'empty-heading', type: 'text', def: '', label: 'Title when the chat is empty' },
  { g: 'Show or hide', kind: 'attr', key: 'empty-body', type: 'text', def: '', label: 'Text when the chat is empty' },

  // ---------- Attachments ----------
  { g: 'Files and images', kind: 'attr', key: 'allow-attachments', type: 'bool', def: false, label: 'Allow files and images',
    hint: 'Then press the paperclip, drop a file on the input, or paste a screenshot.' },
  { g: 'Files and images', kind: 'attr', key: 'hide-attach-button', type: 'bool', def: false, label: 'Hide the attach button',
    showIf: (get) => get('allow-attachments'),
    hint: 'Dropping and pasting still work.' },
  { g: 'Files and images', kind: 'attr', key: 'accept', type: 'text', def: 'image/*', label: 'Allowed file types',
    showIf: (get) => get('allow-attachments'),
    hint: 'For example image/*, .pdf or * for anything. Only images are sent to the AI.' },
  { g: 'Files and images', kind: 'attr', key: 'max-attachments', type: 'range', def: 5, min: 1, max: 10, label: 'Most files per message',
    showIf: (get) => get('allow-attachments') },
  { g: 'Files and images', kind: 'attr', key: 'max-attachment-size', type: 'text', def: '', label: 'Largest file, in bytes',
    showIf: (get) => get('allow-attachments'),
    hint: 'Empty means no limit. 1048576 is 1 MB.' },

  // ---------- Slots ----------
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:assistant-avatar', type: 'bool', def: false, label: 'AI picture' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:user-avatar', type: 'bool', def: false, label: 'Your picture' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:header', type: 'bool', def: false, label: 'Your own top bar',
    hint: 'Turn on the top bar first.' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:composer-actions-start', type: 'bool', def: false, label: 'Button on the left of the input' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:composer-actions-end', type: 'bool', def: false, label: 'Button on the right of the input' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:copy-icon', type: 'bool', def: false, label: 'Your own copy icon',
    showIf: (get) => get('show-copy') },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:edit-icon', type: 'bool', def: false, label: 'Your own edit icon',
    showIf: (get) => get('show-edit') },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:send-icon', type: 'bool', def: false, label: 'Your own send icon' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:empty-icon', type: 'bool', def: false, label: 'Icon when the chat is empty' },
  { g: 'Your own icons and content', kind: 'slot', key: 'slot:attach-icon', type: 'bool', def: false, label: 'Your own attach icon',
    hint: 'Turn on files and images first.' },

  // ---------- Colors ----------
  { g: 'Colors', kind: 'var', key: '--ai-chat-accent', type: 'color', def: '#4f46e5', label: 'Main color',
    hint: 'Changes the buttons, your bubble and the links together.' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-accent-fg', type: 'color', def: '#ffffff', label: 'Text on the main color' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-bg', type: 'color', def: '#ffffff', label: 'Background' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-fg', type: 'color', def: '#1a1a1a', label: 'Text' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-muted', type: 'color', def: '#6b7280', label: 'Quiet text' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-border', type: 'color', def: '#e5e7eb', label: 'Lines' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-user-bg', type: 'color', def: '#4f46e5', label: 'Your bubble' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-user-fg', type: 'color', def: '#ffffff', label: 'Text in your bubble' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-assistant-bg', type: 'color', def: '#f3f4f6', label: 'AI bubble' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-assistant-fg', type: 'color', def: '#1a1a1a', label: 'Text in the AI bubble' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-code-bg', type: 'color', def: '#0d1117', label: 'Code background' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-code-fg', type: 'color', def: '#e6edf3', label: 'Code text' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-error', type: 'color', def: '#dc2626', label: 'Errors' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-aside-bg', type: 'color', def: '#ffffff', label: 'Sidebar' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-action-color', type: 'text', def: 'var(--ai-chat-muted)', label: 'Copy and edit buttons' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-action-hover-color', type: 'text', def: 'var(--ai-chat-fg)', label: 'Copy and edit, mouse over' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-action-hover-bg', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-fg) 8%, transparent)', label: 'Behind copy and edit, mouse over' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-preview-backdrop', type: 'text', def: 'color-mix(in srgb, #000 35%, transparent)', label: 'Behind a full-size image',
    hint: 'Click an image in the chat to see it.' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-image-border-color', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-fg) 14%, transparent)', label: 'Line around images',
    hint: 'So a white screenshot still shows on a white chat.' },

  // ---------- Radius ----------
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-radius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'All corners',
    hint: 'The rest follow this one unless you change them.' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-outer-radius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'The whole chat' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-bubble-radius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'Message bubbles' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-input-radius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'Input box' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-code-radius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'Code blocks' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-radius-sm', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'Small parts' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-button-radius', type: 'text', def: '8px', label: 'Buttons',
    hint: '50% makes round buttons.' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-send-radius', type: 'text', def: '8px', label: 'Send button' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-new-chat-radius', type: 'text', def: '8px', label: 'New chat button' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-jump-radius', type: 'text', def: '50%', label: 'Jump to latest button' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-avatar-radius', type: 'text', def: '8px', label: 'Pictures' },
  { g: 'Rounded corners', kind: 'var', key: '--ai-chat-action-radius', type: 'text', def: '8px', label: 'Copy and edit buttons',
    hint: '50% makes round buttons.' },

  // ---------- Borders ----------
  { g: 'Border lines', kind: 'var', key: '--ai-chat-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'All lines' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-input-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'Around the input' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-composer-border-width', type: 'range', def: 0, min: 0, max: 4, fmt: px, label: 'Above the input area' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-header-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'Under the top bar' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-code-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'Around code' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-header-bg', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-fg) 5%, transparent)', label: 'Table header background' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-header-fg', type: 'color', def: '#6b7280', label: 'Table header text' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-row-divider', type: 'color', def: '#e5e7eb', label: 'Lines between table rows' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-stripe-bg', type: 'text', def: 'transparent', label: 'Every second table row' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-cell-padding', type: 'text', def: '6px 12px', label: 'Space inside table cells' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-link-color', type: 'color', def: '#4f46e5', label: 'Links' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-link-hover-color', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-accent) 75%, var(--ai-chat-fg))', label: 'Links, mouse over' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-strong-fg', type: 'text', def: 'inherit', label: 'Bold text' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-heading-fg', type: 'text', def: 'inherit', label: 'Headings' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-marker-color', type: 'color', def: '#6b7280', label: 'List bullets and numbers' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-blockquote-border', type: 'color', def: '#e5e7eb', label: 'Line beside quotes' },
  { g: 'AI thinking', kind: 'var', key: '--ai-chat-reasoning-color', type: 'color', def: '#6b7280', label: 'Text color' },
  { g: 'AI thinking', kind: 'var', key: '--ai-chat-reasoning-font-size', type: 'text', def: '0.92em', label: 'Text size' },
  { g: 'AI thinking', kind: 'var', key: '--ai-chat-reasoning-border-color', type: 'color', def: '#e5e7eb', label: 'Line color' },
  { g: 'AI thinking', kind: 'var', key: '--ai-chat-reasoning-max-height', type: 'range', def: 320, min: 80, max: 800, fmt: px, label: 'Height before it scrolls' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-bg', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-fg) 3%, transparent)', label: 'Background' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-border-color', type: 'color', def: '#e5e7eb', label: 'Line color' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-radius', type: 'range', def: 8, min: 0, max: 20, fmt: px, label: 'Corners' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-font-size', type: 'text', def: '0.9em', label: 'Text size' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-running-color', type: 'color', def: '#4f46e5', label: 'While it runs' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-success-color', type: 'color', def: '#16a34a', label: 'When it worked' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-error-color', type: 'color', def: '#dc2626', label: 'When it failed' },
  { g: 'AI tools', kind: 'var', key: '--ai-chat-tool-output-max-height', type: 'range', def: 320, min: 80, max: 800, fmt: px, label: 'Height before the result scrolls' },
  { g: 'Tables, links and headings', kind: 'var', key: '--ai-chat-table-radius', type: 'range', def: 8, min: 0, max: 20, fmt: px, label: 'Table corners' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-table-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'Around tables' },
  { g: 'Border lines', kind: 'var', key: '--ai-chat-image-border-width', type: 'range', def: 1, min: 0, max: 4, fmt: px, label: 'Around images' },

  // ---------- Focus ring ----------
  { g: 'Keyboard outline', kind: 'var', key: '--ai-chat-focus-color', type: 'text', def: 'color-mix(in srgb, var(--ai-chat-accent) 55%, transparent)', label: 'Color' },
  { g: 'Keyboard outline', kind: 'var', key: '--ai-chat-focus-width', type: 'range', def: 2, min: 0, max: 6, fmt: px, label: 'Thickness',
    hint: 'Keep at least 1, so keyboard users can see where they are.' },
  { g: 'Keyboard outline', kind: 'var', key: '--ai-chat-focus-offset', type: 'range', def: 2, min: 0, max: 6, fmt: px, label: 'Distance from the button' },

  // ---------- Type & size ----------
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-font', type: 'text', def: '', label: 'Font',
    hint: 'For example Georgia, serif. Empty uses the computer\'s own font.' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-font-mono', type: 'text', def: '', label: 'Font for code' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-font-size', type: 'range', def: 15, min: 11, max: 22, fmt: px, label: 'Text size' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-line-height', type: 'range', def: 1.55, min: 1.1, max: 2.2, step: 0.05, label: 'Space between lines' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-max-width', type: 'range', def: 760, min: 320, max: 1200, fmt: px, label: 'Widest the chat gets' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-gap', type: 'range', def: 16, min: 0, max: 44, fmt: px, label: 'Space between messages' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-avatar-bg', type: 'color', def: '#f3f4f6', label: 'Behind the pictures' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-avatar-size', type: 'range', def: 32, min: 18, max: 56, fmt: px, label: 'Pictures' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-button-size', type: 'range', def: 42, min: 24, max: 60, fmt: px, label: 'Buttons' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-send-size', type: 'range', def: 34, min: 20, max: 52, fmt: px, label: 'Send button' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-clear-size', type: 'range', def: 32, min: 20, max: 52, fmt: px, label: 'New chat button' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-jump-size', type: 'range', def: 36, min: 20, max: 56, fmt: px, label: 'Jump to latest button' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-action-size', type: 'range', def: 28, min: 18, max: 44, fmt: px, label: 'Copy and edit buttons' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-input-max-height', type: 'range', def: 200, min: 60, max: 420, fmt: px, label: 'Tallest the input gets' },
  { g: 'Fonts and sizes', kind: 'var', key: '--ai-chat-show-avatars', type: 'select', def: 'grid', label: 'Show pictures',
    options: [['grid', 'yes'], ['none', 'no']],
    hint: 'Only matters if you add pictures.' },

  // ---------- Spacing ----------
  { g: 'Spacing', kind: 'var', key: '--ai-chat-bubble-padding', type: 'text', def: '4px 14px', label: 'Inside message bubbles' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-input-padding', type: 'text', def: '8px 14px 2px', label: 'Inside the input' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-messages-padding', type: 'text', def: '20px 16px 12px', label: 'Around the messages' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-messages-scrollbar-gutter', type: 'text', def: 'stable', label: 'Room for the scrollbar' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-composer-padding', type: 'text', def: '12px 16px 16px', label: 'Around the input' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-header-padding', type: 'text', def: '10px 16px', label: 'Inside the top bar' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-aside-width', type: 'range', def: 260, min: 150, max: 400, fmt: px, label: 'Sidebar width' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-aside-padding', type: 'text', def: '12px', label: 'Inside the sidebar' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-aside-drawer-bg', type: 'color', def: '#ffffff', label: 'Sidebar on small screens' },
  { g: 'Colors', kind: 'var', key: '--ai-chat-aside-scrim', type: 'text', def: 'rgb(0 0 0 / 0.3)', label: 'Shade behind that sidebar' },
  { g: 'Spacing', kind: 'var', key: '--ai-chat-aside-scrollbar-gutter', type: 'text', def: 'auto', label: 'Room for the sidebar scrollbar' },

  // ---------- Labels ----------
  { g: 'Text and translation', kind: 'label', key: 'userName', label: 'Your name', type: 'text', def: 'You' },
  { g: 'Text and translation', kind: 'label', key: 'assistantName', label: 'AI name', type: 'text', def: 'AI bot' },
  { g: 'Text and translation', kind: 'label', key: 'headerTitle', label: 'Title in the top bar', type: 'text', def: 'Chat' },
  { g: 'Text and translation', kind: 'label', key: 'clearChat', label: 'New chat button', type: 'text', def: 'New chat' },
  { g: 'Text and translation', kind: 'label', key: 'retry', label: 'Retry button', type: 'text', def: 'Retry' },
  { g: 'Text and translation', kind: 'label', key: 'emptyHeading', label: 'Title when empty', type: 'text', def: 'Start a conversation' },
  { g: 'Text and translation', kind: 'label', key: 'emptyBody', label: 'Text when empty', type: 'text', def: 'Ask anything to get started.' },
  { g: 'Text and translation', kind: 'label', key: 'emptyResponse', label: 'When the AI says nothing', type: 'text', def: 'No response.' },
  { g: 'Text and translation', kind: 'label', key: 'typing', label: 'While the AI is typing', type: 'text', def: 'Assistant is typing' },
  { g: 'Text and translation', kind: 'label', key: 'copy', label: 'Copy code button', type: 'text', def: 'Copy' },
  { g: 'Text and translation', kind: 'label', key: 'copied', label: 'After copying', type: 'text', def: 'Copied!' },
  { g: 'Text and translation', kind: 'label', key: 'copyMessage', label: 'Copy message button', type: 'text', def: 'Copy message' },
  { g: 'Text and translation', kind: 'label', key: 'edit', label: 'Edit button', type: 'text', def: 'Edit' },
  { g: 'Text and translation', kind: 'label', key: 'saveEdit', label: 'Save an edit', type: 'text', def: 'Save' },
  { g: 'Text and translation', kind: 'label', key: 'cancelEdit', label: 'Cancel an edit', type: 'text', def: 'Cancel' },
  { g: 'Text and translation', kind: 'label', key: 'send', label: 'Send button', type: 'text', def: 'Send message' },
  { g: 'Text and translation', kind: 'label', key: 'stop', label: 'Stop button', type: 'text', def: 'Stop' },
  { g: 'Text and translation', kind: 'label', key: 'jumpToLatest', label: 'Jump to latest button', type: 'text', def: 'Jump to latest' },
  { g: 'Text and translation', kind: 'label', key: 'inputLabel', label: 'Input, for screen readers', type: 'text', def: 'Message' },
  { g: 'Text and translation', kind: 'label', key: 'messagesRegion', label: 'Message list, for screen readers', type: 'text', def: 'Chat messages' },
  { g: 'Text and translation', kind: 'label', key: 'thinking', label: 'While the AI thinks', type: 'text', def: 'Thinking…' },
  { g: 'Text and translation', kind: 'label', key: 'thoughtFor', label: 'After thinking, with the time', type: 'text', def: 'Thought for {duration}' },
  { g: 'Text and translation', kind: 'label', key: 'thoughtProcess', label: 'After thinking, without the time', type: 'text', def: 'Thought process' },
  { g: 'Text and translation', kind: 'label', key: 'toolPending', label: 'Tool is getting ready', type: 'text', def: 'Preparing…' },
  { g: 'Text and translation', kind: 'label', key: 'toolRunning', label: 'Tool is running', type: 'text', def: 'Running…' },
  { g: 'Text and translation', kind: 'label', key: 'toolSuccess', label: 'Tool worked', type: 'text', def: 'Done' },
  { g: 'Text and translation', kind: 'label', key: 'toolError', label: 'Tool failed', type: 'text', def: 'Failed' },
  { g: 'Text and translation', kind: 'label', key: 'toolIncomplete', label: 'Tool was cut off', type: 'text', def: "Didn't finish" },
  { g: 'Text and translation', kind: 'label', key: 'toolNotRun', label: 'Tool was never run', type: 'text', def: 'Not run' },
  { g: 'Text and translation', kind: 'label', key: 'toolInput', label: 'What the tool got', type: 'text', def: 'Input' },
  { g: 'Text and translation', kind: 'label', key: 'toolOutput', label: 'What the tool gave back', type: 'text', def: 'Result' },
  { g: 'Text and translation', kind: 'label', key: 'moreCharacters', label: 'When a tool result is very long', type: 'text', def: '… and {count} more characters. Copy has all of it.' },

  // ---------- Host page (not the component) ----------
  { g: 'Box around the chat', kind: 'frame', key: 'frameRadius', css: 'borderRadius', type: 'range', def: 8, min: 0, max: 28, fmt: px, label: 'Corners',
    hint: 'This box belongs to the playground, not to the chat.' },
  { g: 'Box around the chat', kind: 'frame', key: 'frameShadow', css: 'boxShadow', type: 'select', def: 'none', label: 'Shadow',
    options: [['none', 'none'], ['0 1px 3px rgba(0,0,0,.1)', 'subtle'], ['0 12px 32px rgba(0,0,0,.18)', 'strong']] },
];

/** One-click looks. Values are exactly what `state` holds. */
export const PRESETS = [
  { name: 'Default', desc: 'How it comes', swatches: ['#4f46e5', '#fff', '#f3f4f6'], values: {} },
  {
    name: 'ChatGPT-ish', desc: 'Plain, roomy', swatches: ['#10a37f', '#fff', '#f7f7f8'],
    values: {
      '--ai-chat-accent': '#10a37f', '--ai-chat-assistant-bg': '#f7f7f8',
      '--ai-chat-radius': 12, '--ai-chat-button-radius': '50%',
      '--ai-chat-new-chat-radius': '10px', '--ai-chat-avatar-radius': '50%',
      '--ai-chat-max-width': 720, '--ai-chat-gap': 24,
      'show-aside': true, 'show-clear': true, 'show-header': true,
      'slot:assistant-avatar': true, 'slot:user-avatar': true,
    },
  },
  {
    name: 'Terminal', desc: 'Sharp, mono', swatches: ['#22c55e', '#0b0f0c', '#111a13'],
    values: {
      theme: 'dark', '--ai-chat-accent': '#22c55e', '--ai-chat-accent-fg': '#04120a',
      '--ai-chat-bg': '#0b0f0c', '--ai-chat-fg': '#c8f5d8', '--ai-chat-assistant-bg': '#111a13',
      '--ai-chat-border': '#1d2f22', '--ai-chat-muted': '#6f8f7c',
      '--ai-chat-radius': 0, '--ai-chat-outer-radius': 0, '--ai-chat-button-radius': '0px',
      '--ai-chat-send-radius': '0px', '--ai-chat-new-chat-radius': '0px', '--ai-chat-jump-radius': '0px',
      '--ai-chat-avatar-radius': '0px',
      '--ai-chat-font': 'ui-monospace, Menlo, Consolas, monospace',
      '--ai-chat-font-size': 13, 'assistant-bubble': true, 'frameRadius': 0,
    },
  },
  {
    name: 'Soft / pastel', desc: 'Round, airy', swatches: ['#e0669b', '#fffafc', '#fdeef4'],
    values: {
      '--ai-chat-accent': '#e0669b', '--ai-chat-bg': '#fffafc',
      '--ai-chat-assistant-bg': '#fdeef4', '--ai-chat-border': '#f6dbe6',
      '--ai-chat-radius': 20, '--ai-chat-outer-radius': 20, '--ai-chat-button-radius': '50%',
      '--ai-chat-new-chat-radius': '16px', '--ai-chat-avatar-radius': '50%',
      '--ai-chat-gap': 22, 'assistant-bubble': true, 'frameRadius': 20,
      'frameShadow': '0 12px 32px rgba(0,0,0,.18)',
    },
  },
];

/* ===========================================================================
   Panel builder — renders CONTROLS into the sidebar.
   =========================================================================== */

/** One plain sentence under each group's name. */
const GROUP_HINTS = {
  'Show or hide': 'Turn parts of the chat on or off.',
  'Files and images': 'Let people send files with a message.',
  'Your own icons and content': 'Put your own pictures, icons or buttons in the chat. These are examples.',
  'Colors': 'Start with the main color.',
  'Rounded corners': '0 is square.',
  'Border lines': 'How thick the lines are. 0 hides them.',
  'Tables, links and headings': 'How formatted replies look.',
  'AI thinking': 'The panel that shows how the AI thought. Pick the demo reply "Reasoning" to see it.',
  'AI tools': 'The rows that show a tool the AI used, like a search. Pick the demo reply "Agent" to see them.',
  'Keyboard outline': 'The outline around a button when you press Tab.',
  'Spacing': 'Empty space around and inside things.',
  'Text and translation': 'Every word the chat shows. Change them or translate them.',
  'Box around the chat': 'Part of this page, not of the chat.',
};

const GROUPS_OPEN = new Set(['AI model', 'Basics']);

// Toggling one of these reveals/hides other controls (via their `showIf`), so a
// change must rebuild the panel. `showIf` is a function we can't introspect, so
// these gate keys are listed explicitly — keep in sync when adding a showIf.
const GATE_KEYS = new Set(['allow-attachments', 'show-aside', 'transport', 'show-copy', 'show-edit']);

export function buildPanel(root, ctx) {
  const { get, set, isSet, onAction, onPreset, onScenario, onTransport } = ctx;
  const openState = new Map(
    [...root.querySelectorAll('details.group')].map((d) => [d.dataset.g, d.open]),
  );
  root.innerHTML = '';

  // ---- Presets ----
  root.appendChild(group('Ready-made looks', true, (body) => {
    const grid = el('div', 'preset-grid');
    for (const p of PRESETS) {
      const b = el('button', 'preset');
      b.type = 'button';
      b.innerHTML = `<b>${p.name}</b><span>${p.desc}</span>`;
      const sw = el('div', 'swatches');
      for (const c of p.swatches) { const i = document.createElement('i'); i.style.background = c; sw.appendChild(i); }
      b.appendChild(sw);
      b.onclick = () => onPreset(p);
      grid.appendChild(b);
    }
    body.appendChild(grid);
  }, openState));

  // ---- Scenarios / actions ----
  root.appendChild(group('Try it', true, (body) => {
    const g1 = el('div', 'btn-grid');
    g1.append(
      action('Show an example chat', () => onAction('seed')),
      action('Show a long chat', () => onAction('long')),
      action('Make a reply fail', () => onAction('failNext')),
      action('Stop the reply', () => onAction('stop')),
      action('Empty the chat', () => onAction('clear')),
      action('Undo all changes', () => onAction('reset')),
    );
    body.appendChild(g1);
    const hint = el('p', 'hint');
    hint.textContent = 'Keys: Enter sends, Shift+Enter starts a new line, Esc stops the reply.';
    body.appendChild(hint);
  }, openState));

  // ---- Everything from CONTROLS, grouped ----
  const groups = [];
  for (const c of CONTROLS) if (!groups.includes(c.g)) groups.push(c.g);

  for (const gname of groups) {
    const items = CONTROLS.filter((c) => c.g === gname);
    root.appendChild(group(gname, GROUPS_OPEN.has(gname), (body) => {
      if (GROUP_HINTS[gname]) {
        const about = el('p', 'hint');
        about.textContent = GROUP_HINTS[gname];
        body.appendChild(about);
      }
      for (const c of items) {
        if (c.showIf && !c.showIf(get)) continue;
        body.appendChild(widget(c, ctx));
      }
      if (gname === 'AI model') {
        const st = el('p', 'status');
        st.id = 'transportStatus';
        // Re-render the current status: this panel gets rebuilt when the
        // transport changes, and a fresh empty <p> would silently swallow a
        // message that was already set (or one from an in-flight probe).
        const s = ctx.getStatus?.();
        if (s?.text) { st.textContent = s.text; st.className = 'status ' + (s.kind || ''); }
        body.appendChild(st);
      }
    }, openState));
  }

  // ---- Event log ----
  root.appendChild(group('Messages to your app', false, (body) => {
    const p = el('p', 'hint');
    p.textContent = 'What the chat tells your app while you use it.';
    const pre = document.createElement('pre');
    pre.id = 'eventLog';
    pre.className = 'mono';
    pre.style.cssText = 'margin:0;max-height:150px;overflow:auto;white-space:pre-wrap;line-height:1.5';
    pre.textContent = 'Nothing yet. Send a message.';
    body.append(p, pre);
  }, openState));

  function widget(c, { get, set }) {
    // A checkbox stays on the right, in line with the others, hint or not.
    const row = el('div', c.type === 'textarea' || (c.hint && c.type !== 'bool') ? 'row row--stack' : 'row');
    const lab = document.createElement('label');
    lab.textContent = c.label ?? c.key;
    // The plain name is what you read; the name you type in code is the tooltip.
    if (c.kind !== 'meta' && c.kind !== 'frame') lab.title = `In code: ${c.key.replace('slot:', 'slot=')}`;

    let input;
    if (c.type === 'bool') {
      input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!get(c.key);
      input.onchange = () => {
        set(c.key, input.checked);
        // If other controls are gated on this toggle (via showIf), the panel must
        // re-render so those rows appear/disappear. Without this, e.g. toggling
        // allow-attachments would never reveal hide-attach-button / accept / etc.
        if (GATE_KEYS.has(c.key)) rebuild();
      };
    } else if (c.type === 'color') {
      input = document.createElement('input');
      input.type = 'color';
      input.value = get(c.key);
      input.oninput = () => set(c.key, input.value);
    } else if (c.type === 'range') {
      const wrap = el('div', 'num');
      // Own binding: `input` gets reassigned to `wrap` below, and the oninput
      // closure would otherwise read wrap.value (undefined on a div).
      const range = document.createElement('input');
      range.type = 'range';
      range.min = c.min; range.max = c.max; range.step = c.step ?? 1;
      range.value = get(c.key);
      const out = el('span', 'val');
      const show = (v) => (c.fmt ? c.fmt(v) : String(v));
      out.textContent = show(get(c.key));
      range.oninput = () => { out.textContent = show(range.value); set(c.key, Number(range.value)); };
      wrap.append(range, out);
      input = wrap;
    } else if (c.type === 'select') {
      input = document.createElement('select');
      // Options may be a static array or a function (resolved at render time, e.g.
      // the Ollama model list fetched from the running server).
      const opts = typeof c.options === 'function' ? c.options(ctx) : c.options;
      for (const [v, t] of opts) {
        const o = document.createElement('option');
        o.value = v; o.textContent = t;
        o.selected = String(get(c.key)) === String(v);
        input.appendChild(o);
      }
      input.onchange = () => {
        if (c.key === 'scenario') { onScenario(input.value); set(c.key, input.value); return; }
        set(c.key, input.value);
        if (c.key === 'transport') { onTransport(); rebuild(); }
        // Picking a different model rebuilds the transport so requests go to it.
        else if (c.key === 'ollamaModel') onTransport();
        // Other select gates (if any) rebuild via GATE_KEYS.
        else if (GATE_KEYS.has(c.key)) rebuild();
      };
    } else if (c.type === 'textarea') {
      input = document.createElement('textarea');
      input.value = get(c.key);
      input.placeholder = 'e.g. You are a terse support agent for Acme.';
      input.oninput = () => set(c.key, input.value);
    } else {
      input = document.createElement('input');
      input.type = 'text';
      input.value = get(c.key) ?? '';
      input.placeholder = String(c.def ?? '');
      input.oninput = () => set(c.key, input.value);
    }

    row.append(lab, input);
    // Tie the name and the hint to the control: clicking the name works, and a
    // screen reader says both.
    const field = input.matches('input, select, textarea') ? input : input.querySelector('input');
    field.id = `ctl-${c.key.replace(/[^\w-]/g, '-')}`;
    lab.htmlFor = field.id;
    if (c.hint) {
      const h = el('p', 'hint');
      h.id = `${field.id}-hint`;
      h.textContent = c.hint;
      field.setAttribute('aria-describedby', h.id);
      if (c.type === 'bool') row.append(h);
      else row.insertBefore(h, input);
    }
    return row;
  }

  function rebuild() { buildPanel(root, ctx); }
}

/* --- tiny DOM helpers --- */
function el(tag, cls) { const n = document.createElement(tag); if (cls) n.className = cls; return n; }
function action(text, fn) { const b = el('button', 'act'); b.type = 'button'; b.textContent = text; b.onclick = fn; return b; }
function group(name, defOpen, fill, openState) {
  const d = document.createElement('details');
  d.className = 'group';
  d.dataset.g = name;
  d.open = openState?.has(name) ? openState.get(name) : defOpen;
  const s = document.createElement('summary');
  s.textContent = name;
  const body = el('div', 'group__body');
  fill(body);
  d.append(s, body);
  return d;
}
