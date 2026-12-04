import { test } from 'node:test';
import assert from 'node:assert/strict';
import type * as VSCode from 'vscode';

test('editor lifecycle: split editors, commands, config, debounce and disposal', async () => {
  // Load the real extension against a small VS Code API double. No editor mutation APIs exist.
  const Module = require('node:module');
  const originalLoad = Module._load;
  const listeners = new Map<string, (...args: any[]) => void>();
  const commands = new Map<string, () => void>();
  const types: Array<{ disposed: boolean; dispose(): void }> = [];
  const subscriptions: Array<{dispose(): void}> = [];
  const settings: Record<string, unknown> = { debounceDelay: 5 };
  let source = '.a {\n color: red;\n}'; let reads = 0;
  const document = {
    uri: {toString: () => 'file:///sample.scss'}, version: 1, languageId: 'scss',
    getText: () => { reads++; return source; },
    positionAt: (offset: number) => ({offset})
  };
  const editor = () => ({ document, options: [] as any[], updates: 0, setDecorations(_type: unknown, options: any[]) { this.updates++; this.options = options; } });
  const first = editor(), second = editor();
  function event(name: string) {
    return (callback: (...args: any[]) => void) => {
      listeners.set(name, callback);
      return {dispose: () => { listeners.delete(name); }};
    };
  }
  const api = {
    ThemeColor: class { constructor(public id: string) {} },
    Range: class { constructor(public start: unknown, public end: unknown) {} },
    DecorationRangeBehavior: {ClosedClosed: 1},
    window: {
      activeTextEditor: first, visibleTextEditors: [first, second],
      onDidChangeVisibleTextEditors: event('visible'), onDidChangeActiveTextEditor: event('active'),
      createTextEditorDecorationType() {
        const type = {disposed:false,dispose() { this.disposed = true; }};
        types.push(type); return type;
      }
    },
    workspace: {
      getConfiguration: () => ({get: (key: string, fallback: unknown) => settings[key] ?? fallback}),
      onDidOpenTextDocument: event('open'), onDidChangeConfiguration: event('config'),
      onDidChangeTextDocument: event('edit'), onDidCloseTextDocument: event('close')
    },
    commands: { registerCommand(name: string, callback: () => void) {
      commands.set(name, callback); return {dispose: () => { commands.delete(name); }};
    }}
  };
  Module._load = function(id: string, ...args: unknown[]) {
    return id === 'vscode' ? api : originalLoad.call(this, id, ...args);
  };
  try {
    const {activate} = require('../src/extension') as typeof import('../src/extension');
    activate({subscriptions} as VSCode.ExtensionContext);
  } finally { Module._load = originalLoad; }
  try {
    assert.equal(first.options.length, 1); assert.equal(second.options.length, 1);
    assert.equal(reads, 1, 'split editors share the parsed AST');
    assert.equal(first.options[0].renderOptions.after.contentText, '.a');
    commands.get('cssEndBlockLabels.disable')!();
    assert.equal(types[0].disposed, true); assert.equal(types[1].disposed, false);
    commands.get('cssEndBlockLabels.enable')!();
    commands.get('cssEndBlockLabels.refresh')!(); assert.equal(reads, 2);
    const firstOptions = first.options, secondOptions = second.options;
    const firstUpdates = first.updates, secondUpdates = second.updates;
    source = '.b {\n color: blue;\n}'; document.version++;
    listeners.get('edit')!({document}); listeners.get('edit')!({document});
    assert.strictEqual(first.options, firstOptions, 'labels remain visible while typing');
    assert.strictEqual(second.options, secondOptions, 'split editor labels also remain visible');
    assert.equal(first.updates, firstUpdates, 'edits do not clear decorations before parsing');
    assert.equal(second.updates, secondUpdates);
    const typeCount = types.length;
    await new Promise(resolve => setTimeout(resolve, 25));
    assert.equal(reads, 3, 'burst of edits parses once');
    assert.equal(first.updates, firstUpdates + 1, 'replace labels once after debounce');
    assert.equal(second.updates, secondUpdates + 1);
    assert.equal(types.length, typeCount, 'edits reuse decoration types');
    assert.equal(first.options[0].renderOptions.after.contentText, '.b');
    assert.equal(second.options[0].renderOptions.after.contentText, '.b');
    settings.selectorMode = 'local'; settings.labelPrefix = '// ';
    listeners.get('config')!({affectsConfiguration: () => true});
    assert.equal(first.options[0].renderOptions.after.contentText, '// .b');
    api.window.visibleTextEditors = [first]; listeners.get('visible')!();
    assert.equal(types[1].disposed, true, 'hidden editor decorations are disposed');
    document.languageId = 'plaintext'; listeners.get('open')!(document);
    assert.ok(types.every(t => t.disposed), 'unsupported language clears labels');
    document.languageId = 'scss'; listeners.get('open')!(document);
    listeners.get('close')!(document); listeners.get('open')!(document);
    assert.equal(reads, 4, 'closing a document evicts its cache');
    assert.equal(source, '.b {\n color: blue;\n}', 'source remains unchanged');
  } finally { subscriptions.forEach(subscription => subscription.dispose()); }
  assert.ok(types.every(t => t.disposed));
  assert.equal(listeners.size, 0); assert.equal(commands.size, 0);
});
