// Bundle only Zod Mini and the schemas. The app itself stays native ESM.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const license = readFileSync('node_modules/zod/LICENSE', 'utf8').replaceAll('\r\n', '\n');
const { outputFiles } = await build({
  entryPoints: ['src/validation.js'], bundle: true, format: 'esm', minify: true, write: false,
  banner: { js: `/*! Generated from src/validation.js — npm run build. Includes Zod Mini.\n${license}*/` },
});
const target = 'js/validation.js';
const text = outputFiles[0].text;
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) {
    throw new Error(`${target} ist veraltet. Bitte npm run build ausführen.`);
  }
} else {
  writeFileSync(target, text);
}
