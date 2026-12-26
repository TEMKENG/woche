// Bundle Tiptap rich-text editor and Markdown helpers. The rest of the app stays native ESM.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const { outputFiles } = await build({
  entryPoints: ['src/rich-editor.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  banner: { js: '/*! Generated from src/rich-editor.js — npm run build. Includes Tiptap (MIT). */' },
});
const target = 'js/rich-editor.js';
const text = outputFiles[0].text;
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text.replaceAll('\r\n', '\n')) {
    throw new Error(`${target} ist veraltet. Bitte npm run build ausführen.`);
  }
} else {
  writeFileSync(target, text);
}
