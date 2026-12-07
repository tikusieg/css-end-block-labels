import selectorParser from 'postcss-selector-parser';

const MAX_COMBINATIONS = 256;
const MAX_RESOLVED_LENGTH = 4096;
export function splitSelectors(value: string): string[] {
  return selectorParser().astSync(value).nodes.map(node => node.toString().trim());
}
export function resolveSelector(local: string, parent: string | undefined, language: string): string {
  // Bound inputs before parsing and expansion; oversized selectors remain local.
  if (local.length > MAX_RESOLVED_LENGTH || (parent?.length ?? 0) > MAX_RESOLVED_LENGTH) return local;
  // Runtime interpolation and Less variables cannot be resolved without compiling.
  if (/[#@]\{|\$[\w-]|@[\w-]/.test(local + (parent ?? ''))) return local;
  try {
    const children = splitSelectors(local);
    if (language === 'css') {
      let invalidSuffix = false;
      selectorParser().astSync(local).walkNesting(node => {
        if (node.next()?.type === 'tag') invalidSuffix = true;
      });
      if (invalidSuffix) return local;
    }
    if (!parent) return children.join(', ');
    const parents = splitSelectors(parent);
    let unresolvedParent = false;
    selectorParser().astSync(parent).walkNesting(() => { unresolvedParent = true; });
    if (unresolvedParent) return local;
    if (children.length * parents.length > MAX_COMBINATIONS) return local;
    const result: string[] = [];
    // CSS nesting represents a selector list as :is(), preserving its specificity.
    const contexts = language === 'css' && parents.length > 1 ? [`:is(${parents.join(', ')})`] : parents;
    const maxContextLength = Math.max(...contexts.map(context => context.length));
    let estimatedLength = 0;
    for (const child of children) {
      const ast = selectorParser().astSync(child);
      let count = 0;
      ast.walkNesting(() => { count++; });
      // Use a conservative upper bound before cloning ASTs, including list separators.
      const combinations = count ? contexts.length ** count : contexts.length;
      estimatedLength += combinations * (child.length + Math.max(1, count) * (maxContextLength + 1) + 2);
      if (estimatedLength > MAX_RESOLVED_LENGTH) return local;
      if (!count) {
        for (const context of contexts) result.push(`${context} ${child}`);
        continue;
      }
      if (contexts.length ** count + result.length > MAX_COMBINATIONS) return local;
      function expand(tree: typeof ast): void {
        let first: selectorParser.Nesting | undefined;
        tree.walkNesting(node => { first ??= node; });
        if (!first) { result.push(tree.toString()); return; }
        for (const context of contexts) {
          const copy = tree.clone();
          let replaced = false;
          copy.walkNesting(node => {
            if (replaced) return;
            replaced = true;
            node.replaceWith(...selectorParser().astSync(context).nodes[0].nodes.map(n => n.clone()));
          });
          expand(copy);
        }
      }
      expand(ast);
    }
    return result.join(', ');
  } catch { return local; }
}
