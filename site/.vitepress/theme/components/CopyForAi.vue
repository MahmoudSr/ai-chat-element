<script setup lang="ts">
/* "Copy for AI" at the top of a docs page: puts the page's Markdown copy
   (the .md file next to it) on the clipboard. */
import { ref, watch } from 'vue';
import { useData, useRoute, withBase } from 'vitepress';

const { page } = useData();
const route = useRoute();
const state = ref<'idle' | 'copied' | 'failed'>('idle');
let timer = 0;

async function copy() {
  // The accept header is what the dev server looks for (see config.ts).
  const text = fetch(withBase(`/${page.value.relativePath}`), { headers: { accept: 'text/markdown' } }).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.text();
  });
  try {
    // Safari only allows a copy that starts inside the click, so the clipboard
    // is handed the text while it is still loading.
    if (typeof ClipboardItem !== 'undefined' && navigator.clipboard.write) {
      const blob = text.then((t) => new Blob([t], { type: 'text/plain' }));
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })]);
    } else {
      await navigator.clipboard.writeText(await text);
    }
    state.value = 'copied';
  } catch {
    state.value = 'failed';
  }
  clearTimeout(timer);
  timer = window.setTimeout(() => (state.value = 'idle'), 2500);
}

watch(() => route.path, () => (state.value = 'idle'));
</script>

<template>
  <div v-if="!page.isNotFound" class="cfa">
    <button type="button" @click="copy">
      {{ state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : 'Copy for AI' }}
    </button>
    <span class="cfa-status" role="status">{{ state === 'copied' ? 'Page copied' : state === 'failed' ? "Couldn't copy the page" : '' }}</span>
  </div>
</template>

<style scoped>
/* Floats beside the page title, which wraps around it. The title is positioned,
   so without the z-index it covers the button and takes its clicks. */
.cfa {
  position: relative;
  z-index: 1;
  float: right;
  margin: 4px 0 8px 16px;
}
.cfa button {
  /* Wide enough for every state, so the title never re-wraps on a click. */
  min-width: 104px;
  height: 36px;
  padding: 0 12px;
  border: 1px solid var(--fd-rule-strong);
  border-radius: 6px;
  background: var(--fd-card);
  color: var(--fd-ink);
  font: 600 13px var(--fd-font);
  white-space: nowrap;
  cursor: pointer;
}
.cfa button:hover {
  border-color: var(--fd-ink-3);
}
/* A phone has no room beside a long title. */
@media (max-width: 640px) {
  .cfa {
    float: none;
    margin: 0 0 16px;
  }
}
.cfa-status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
</style>
