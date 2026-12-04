import * as vscode from 'vscode';
import type { LabelSettings } from './types';
export function readSettings(document: vscode.TextDocument): LabelSettings {
  const c = vscode.workspace.getConfiguration('cssEndBlockLabels', document);
  return {
    enabled: c.get('enabled', true), languages: c.get('languages', ['css', 'scss', 'less']),
    selectorMode: c.get('selectorMode', 'local'), minLines: c.get('minLines', 3),
    minDepth: c.get('minDepth', 0), showAtRules: c.get('showAtRules', true),
    showSingleLine: c.get('showSingleLine', false), labelPrefix: c.get('labelPrefix', ''),
    labelSuffix: c.get('labelSuffix', ''), labelMargin: c.get('labelMargin', '1em'),
    opacity: c.get('opacity', 1), maxLabelLength: c.get('maxLabelLength', 120),
    debounceDelay: c.get('debounceDelay', 500)
  };
}
