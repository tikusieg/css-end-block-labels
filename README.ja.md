# CSS End Block Labels

CSS・SCSS・Lessの閉じ括弧の直後に、対応するセレクタを薄く表示するVS Code拡張機能です。Decoration APIによる表示で、ソースコードを書き換えません。

## ローカルで試す

Node.js 24 LTS以降のサポート対象バージョンを使用してください。

```sh
npm ci
npm run check
npm test
npm run build
```

VS Codeでこのフォルダを開いてF5を押し、起動したExtension Development HostでCSS・SCSS・Lessファイルを開きます。初期設定では3行以上のブロックが対象です。

VSIXでインストールする場合:

```sh
npm run package
code --install-extension css-end-block-labels-0.1.0.vsix
```

## 設定

すべて `cssEndBlockLabels.` が接頭辞です。VS Codeの設定画面の説明も日本語に対応しています。

| 設定 | 初期値 | 内容 |
| --- | --- | --- |
| `enabled` | `true` | 有効化 |
| `languages` | `["css", "scss", "less"]` | 対象の言語ID（対応パーサーのみ） |
| `selectorMode` | `"local"` | そのブロックのセレクタのみ表示。`resolved` は親を展開 |
| `minLines` | `3` | 開き括弧から閉じ括弧まで両端を含む行数 |
| `minDepth` | `0` | 最小ネスト階層（最上位は0） |
| `showAtRules` | `true` | At-ruleにも表示 |
| `showSingleLine` | `false` | 1行ブロックを表示（minLinesを無視） |
| `labelPrefix` / `labelSuffix` | `""` | 接頭辞・接尾辞 |
| `labelMargin` | `"1em"` | 括弧からの余白 |
| `opacity` | `1` | 不透明度（0〜1） |
| `maxLabelLength` | `120` | 接頭辞・接尾辞・省略記号を含む最大文字数。0は無制限 |
| `debounceDelay` | `500` | 編集後の更新待機時間（ms） |

色は `workbench.colorCustomizations` の `cssEndBlockLabels.labelColor` で指定できます。One Dark Proの推奨値は `#545b69` です。

## コマンド

コマンドパレットから `CSS End Block Labels: Enable / Disable / Toggle / Refresh` を実行できます。Enable・Disable・Toggleは現在の表示中エディタに適用し、Refreshは現在の文書を再解析します。エディタが非表示になるか設定が変更されると一時的な切り替えはリセットされます。常時無効にする場合は `enabled` を変更してください。

## 対応範囲・制限

- ネスト、`&-suffix`、`.active &`、複数セレクタ、At-ruleに対応します。
- CSSの複数親セレクタはネイティブの詳細度に合わせて`:is()`を使い、SCSS・Lessは組み合わせ展開します。
- 変数・補間はコンパイルせず元のセレクタを表示します。組み合わせは256通りで制限します。
- CSSの構文エラーは補助パーサーで回復し、SCSS・Lessでは正常な先頭部分の解析を最大4回試みます。位置が確定しないラベルは非表示です。SCSS・Lessの外側ブロックが未完の場合、正常な内側ブロックも一時的に非表示になることがあります。
- コンパイラ固有の高度な構文やLessミックスイン名の展開は完全対応ではありません。HTML内のstyle、Vue、Svelte、CSS-in-JS、インデント構文Sassは対象外です。
- デバウンス後の解析は同期処理です。非常に大きなファイルでは一時停止する可能性があります。
- 外部API・テレメトリ・ソースコード送信はありません。

テスト範囲と手動確認項目は[英語README](README.md#validation)に記載しています。VS Code実画面の表示・画面分割・Undoの確認は手動確認項目です。

## Marketplaceへの公開

publisher IDは `tikusieg` です。初回公開前にMITライセンスの権利者名を確認してください。

Marketplaceのpublisher管理画面でTrusted Publishingを設定します。ownerは `tikusieg`、repositoryは `css-end-block-labels`、workflowは `ci.yml`、environmentは空欄です。認証にはOIDCを使用し、PATのSecret登録は不要です。

`v*` タグをpushすると、`ci.yml` のテスト・ビルド成功後に自動公開します。タグと `package.json` のバージョンは完全一致が必要です（例: `v0.1.0` と `0.1.0`）。ブランチのpush、PR、手動実行では検証とVSIX作成のみ行います。

変更をコミット・pushした後、初回は次を実行します。

```sh
git tag v0.1.0
git push origin v0.1.0
```

次回以降は変更をコミットした状態で `npm version patch`、`git push origin HEAD --follow-tags` を実行します。公開前にCHANGELOGも更新してください。同じバージョンの再公開はできないため、リリースごとに新しいバージョンを使用します。
