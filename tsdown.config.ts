import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    index: './src/index.ts',
    zod: './src/zod.ts',
    utils: './src/utils-entry.ts',
  },
  outDir: 'dist',
  format: 'esm',
  dts: true,
  sourcemap: true,
  deps: {
    neverBundle: true,
  },
})
