import type { BlockLabel, LabelSettings } from './types';
export function labelText(block: BlockLabel, config: LabelSettings): string | undefined {
  const lines = block.endLine - block.startLine + 1;
  if (block.depth < config.minDepth || (block.atRule && !config.showAtRules)) return;
  if (lines === 1 ? !config.showSingleLine : lines < config.minLines) return;
  const text = `${config.labelPrefix}${block[config.selectorMode]}${config.labelSuffix}`.replace(/[\r\n\t]+/g, ' ');
  const chars = Array.from(text);
  return config.maxLabelLength > 0 && chars.length > config.maxLabelLength
    ? chars.slice(0, config.maxLabelLength - 1).join('') + '…' : text;
}
