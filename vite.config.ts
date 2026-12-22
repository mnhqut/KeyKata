import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { parse } from 'yaml';

function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Pre-compiles *.yaml pack imports (without ?raw) to JSON + FNV hash at build time. */
function yamlPackPlugin(): Plugin {
  return {
    name: 'keykata-yaml-pack',
    transform(code, id) {
      if (!id.endsWith('.yaml')) return null;
      const data = parse(code);
      const hash = hashText(code);
      return {
        code: `export default { hash: ${JSON.stringify(hash)}, data: ${JSON.stringify(data)} };`,
        map: null,
      };
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [yamlPackPlugin(), svelte()],
  test: { include: ['src/**/*.test.ts'] },
});
