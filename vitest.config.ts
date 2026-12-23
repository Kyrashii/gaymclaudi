import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const kit = fileURLToPath(new URL('./src/kit', import.meta.url));
export default defineConfig({
  resolve: { alias: [{ find: /^@kit$/, replacement: `${kit}/index.ts` }, { find: /^@kit\//, replacement: `${kit}/` }] },
  test: { include: ['tests/**/*.test.ts', 'src/**/*.test.ts'] },
});
