import postcss, { type Root, type Container, type CssSyntaxError } from 'postcss';
import scss from 'postcss-scss';
import less from 'postcss-less';
import safeParse from 'postcss-safe-parser';
import { resolveSelector } from './selector-resolver';
import type { BlockLabel } from '../types';

function parseRoot(text: string, language: string): Root {
  if (language === 'scss') return scss.parse(text);
  if (language === 'less') return less.parse(text);
  return postcss.parse(text);
}
// Find the opening brace in a node header, skipping strings, comments and interpolation.
function openingOffset(text: string, from: number, limit: number): number {
  let quote = ''; let comment = false; let interpolation = 0;
  for (let i = from; i < limit; i++) {
    const c = text[i], next = text[i + 1];
    if (comment) { if (c === '*' && next === '/') { comment = false; i++; } continue; }
    if (c === '\\') { i++; continue; }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '/' && next === '*') { comment = true; i++; continue; }
    if ((c === '#' || c === '@') && next === '{') { interpolation++; i++; continue; }
    if (interpolation) { if (c === '{') interpolation++; if (c === '}') interpolation--; continue; }
    if (c === '{') return i;
  }
  return -1;
}
export function parseLabels(text: string, language: string, selectorMode: 'local' | 'resolved' = 'resolved'): BlockLabel[] {
  let root: Root;
  try { root = parseRoot(text, language); }
  catch (error) {
    if (language === 'css') {
      try { root = safeParse(text) as Root; } catch { return []; }
    } else {
      // Keep only a strictly parseable prefix. Never use a CSS recovery AST for SCSS/Less.
      const line = (error as CssSyntaxError).line;
      if (!line) return [];
      let prefix = text.split('\n').slice(0, line - 1).join('\n');
      let recovered: Root | undefined;
      for (let attempt = 0; attempt < 4 && prefix; attempt++) {
        try { recovered = parseRoot(prefix, language); break; }
        catch (next) {
          const nextLine = (next as CssSyntaxError).line;
          if (!nextLine) break;
          prefix = prefix.split('\n').slice(0, nextLine - 1).join('\n');
        }
      }
      if (!recovered) return [];
      root = recovered;
    }
  }
  const labels: BlockLabel[] = [];
  function walk(container: Container, depth: number, parent?: string, keyframes = false): void {
    for (const node of container.nodes ?? []) {
      if (node.type !== 'rule' && node.type !== 'atrule') continue;
      if (!node.nodes) continue;
      const atRule = node.type === 'atrule';
      const local = atRule ? `@${node.name}${node.params ? ` ${node.params}` : ''}` : node.selector;
      const isKeyframes = atRule && /^(?:-\w+-)?keyframes$/i.test(node.name);
      const resolved = selectorMode === 'local' || atRule || keyframes ? local : resolveSelector(local, parent, language);
      const start = node.source?.start;
      const end = node.source?.end;
      // PostCSS's end offset is exclusive; synthesized/unclosed ends must not decorate text.
      const close = end?.offset === undefined ? -1 : end.offset - 1;
      const from = start?.offset ?? 0;
      const open = openingOffset(text, from, close);
      if (start && end && open >= 0 && text[close] === '}') {
        const startLine = start.line - 1 + (text.slice(from, open).match(/\n/g)?.length ?? 0);
        labels.push({ close, startLine, endLine: end.line - 1,
          depth, local, resolved, atRule });
      }
      walk(node, depth + 1, isKeyframes ? undefined : atRule ? parent : resolved, isKeyframes || keyframes);
    }
  }
  walk(root, 0);
  return labels.sort((a, b) => a.close - b.close);
}
