import * as vscode from 'vscode';
import { ParseCache } from './cache';
import { readSettings } from './config';
import { createDecoration, decorationOptions } from './decorations';

export function activate(context: vscode.ExtensionContext): void {
  const cache = new ParseCache();
  const overrides = new Map<vscode.TextEditor, boolean>();
  const decorations = new Map<vscode.TextEditor, {key: string; type: vscode.TextEditorDecorationType}>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  function clear(editor: vscode.TextEditor): void {
    decorations.get(editor)?.type.dispose();
    decorations.delete(editor);
  }
  function update(editor: vscode.TextEditor): void {
    const document = editor.document;
    const config = readSettings(document);
    if (!(overrides.get(editor) ?? config.enabled) || !config.languages.includes(document.languageId)
      || !['css', 'scss', 'less'].includes(document.languageId)) { clear(editor); return; }
    const key = JSON.stringify([config.labelMargin, config.opacity]);
    let decoration = decorations.get(editor);
    if (decoration?.key !== key) {
      clear(editor);
      decoration = {key, type: createDecoration(config)};
      decorations.set(editor, decoration);
    }
    const version = document.version;
    const blocks = cache.get(document.uri.toString(), version, document.languageId, () => document.getText());
    if (document.version === version && decoration) editor.setDecorations(decoration.type, decorationOptions(document, blocks, config));
  }
  function updateVisible(): void {
    const visible = vscode.window.visibleTextEditors;
    for (const editor of decorations.keys()) if (!visible.includes(editor)) clear(editor);
    for (const editor of overrides.keys()) if (!visible.includes(editor)) overrides.delete(editor);
    visible.forEach(update);
  }
  context.subscriptions.push(
    vscode.window.onDidChangeVisibleTextEditors(updateVisible),
    vscode.window.onDidChangeActiveTextEditor(updateVisible),
    vscode.workspace.onDidOpenTextDocument(() => updateVisible()),
    vscode.workspace.onDidChangeConfiguration(event => {
      if (event.affectsConfiguration('cssEndBlockLabels')) { overrides.clear(); updateVisible(); }
    }),
    vscode.workspace.onDidChangeTextDocument(event => {
      const uri = event.document.uri.toString();
      const config = readSettings(event.document);
      if (!config.languages.includes(event.document.languageId)) return;
      const previous = timers.get(uri);
      if (previous) clearTimeout(previous);
      // Remove stale attachments immediately; parsing remains debounced.
      for (const editor of vscode.window.visibleTextEditors) {
        if (editor.document === event.document) {
          const decoration = decorations.get(editor);
          if (decoration) editor.setDecorations(decoration.type, []);
        }
      }
      timers.set(uri, setTimeout(() => {
        timers.delete(uri);
        for (const editor of vscode.window.visibleTextEditors) if (editor.document === event.document) update(editor);
      }, config.debounceDelay));
    }),
    vscode.workspace.onDidCloseTextDocument(document => {
      const uri = document.uri.toString(); cache.delete(uri);
      const timer = timers.get(uri); if (timer) clearTimeout(timer); timers.delete(uri);
    }),
    {dispose: () => { timers.forEach(clearTimeout); timers.clear(); decorations.forEach(d => d.type.dispose()); decorations.clear(); overrides.clear(); cache.clear(); }}
  );
  for (const action of ['enable', 'disable', 'toggle', 'refresh'] as const) {
    context.subscriptions.push(vscode.commands.registerCommand(`cssEndBlockLabels.${action}`, () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      if (action === 'refresh') cache.delete(editor.document.uri.toString());
      else overrides.set(editor, action === 'toggle' ? !(overrides.get(editor) ?? readSettings(editor.document).enabled) : action === 'enable');
      update(editor);
    }));
  }
  updateVisible();
}
