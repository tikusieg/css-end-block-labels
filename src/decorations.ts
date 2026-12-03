import * as vscode from 'vscode';
import { labelText } from './labels';
import type { BlockLabel, LabelSettings } from './types';
export function createDecoration(config: LabelSettings): vscode.TextEditorDecorationType {
  return vscode.window.createTextEditorDecorationType({
    rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
    after: { color: new vscode.ThemeColor('cssEndBlockLabels.labelColor'),
      margin: `0 0 0 ${config.labelMargin}`, textDecoration: `none; opacity: ${config.opacity};` }
  });
}
export function decorationOptions(document: vscode.TextDocument, blocks: BlockLabel[], config: LabelSettings): vscode.DecorationOptions[] {
  return blocks.flatMap(block => {
    const contentText = labelText(block, config);
    if (!contentText) return [];
    // Anchor each attachment to its own brace, including several braces on one line.
    return [{ range: new vscode.Range(document.positionAt(block.close), document.positionAt(block.close + 1)),
      renderOptions: { after: { contentText } } }];
  });
}
