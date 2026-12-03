import * as esbuild from 'esbuild';
const options = { entryPoints: ['src/extension.ts'], bundle: true, platform: 'node', target: 'node20', format: 'cjs', outfile: 'dist/extension.js', external: ['vscode'], sourcemap: false };
if (process.argv.includes('--watch')) { const context = await esbuild.context(options); await context.watch(); } else { await esbuild.build(options); }
