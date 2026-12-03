import { parseLabels } from './parser';
import type { BlockLabel } from './types';
export class ParseCache {
  private entries = new Map<string, {version: number; language: string; labels: BlockLabel[]}>();
  get(uri: string, version: number, language: string, text: () => string): BlockLabel[] {
    const cached = this.entries.get(uri);
    if (cached?.version === version && cached.language === language) return cached.labels;
    const labels = parseLabels(text(), language);
    this.entries.set(uri, { version, language, labels });
    return labels;
  }
  delete(uri: string): void { this.entries.delete(uri); }
  clear(): void { this.entries.clear(); }
}
