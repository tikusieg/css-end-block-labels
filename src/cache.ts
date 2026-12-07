import { parseLabels } from './parser';
import type { BlockLabel } from './types';
export class ParseCache {
  private entries = new Map<string, {version: number; language: string; selectorMode: 'local' | 'resolved'; labels: BlockLabel[]}>();
  get(uri: string, version: number, language: string, text: () => string, selectorMode: 'local' | 'resolved' = 'resolved'): BlockLabel[] {
    const cached = this.entries.get(uri);
    if (cached?.version === version && cached.language === language && cached.selectorMode === selectorMode) return cached.labels;
    const labels = parseLabels(text(), language, selectorMode);
    this.entries.set(uri, { version, language, selectorMode, labels });
    return labels;
  }
  delete(uri: string): void { this.entries.delete(uri); }
  clear(): void { this.entries.clear(); }
}
