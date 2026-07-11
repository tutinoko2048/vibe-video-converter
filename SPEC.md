# ローカル動画変換アプリ 実装仕様書

## 1. 概要

ブラウザだけで完結する動画変換・軽量化ツール。サーバーにファイルを送信せず、[mediabunny](https://mediabunny.dev/)（WebCodecs APIベースのTypeScriptライブラリ）を使ってクライアントサイドのみで変換処理を行う。

**コンセプト**: 「ファイルは一切サーバーに送信されません。すべてこの端末内で処理されます」を前面に打ち出す。

**用途の優先順位**: ① コンテナ/コーデック変換　② 圧縮・軽量化。トリミングや音声抽出などの編集機能はスコープ外（将来検討）。

**利用形態**: まずは通常のWebサイトとして実装する（PWA化は将来検討、今回はスコープ外だが、後から追加しやすい構成にしておく）。

**同時処理数**: 1回につき1ファイルのみ。複数ファイル一括処理は非対応（将来検討）。

---

## 2. 技術スタック

- **PM**: pnpm
- **フレームワーク**: React + TypeScript + Vite
- **スタイリング**: Tailwind CSS
- **変換ライブラリ**: `mediabunny`（npm経由でインストール）
- **状態管理**: `useReducer` によるシンプルなステートマシン（外部ライブラリ不要）
- **重い処理**: 将来的にWeb Workerへ移す前提で、変換ロジックは `src/lib/conversion.ts` に分離し、UIコンポーネントから疎結合にしておく（MVPではメインスレッドで実行してよい）

```bash
pnpm create vite@latest . -- --template react-ts
pnpm add mediabunny
pnpm add -D tailwindcss postcss autoprefixer
```

---

## 3. 画面フロー（ステートマシン）

```
idle → fileLoaded → configuring → converting → done
                                        ↓
                                      error（各状態から遷移しうる）
```

| 状態 | 画面 | 説明 |
|---|---|---|
| `idle` | アップロード画面 | ファイル未選択 |
| `fileLoaded` | （中間状態）| メタ情報取得中。取得後すぐ `configuring` へ |
| `configuring` | 設定画面 | 出力形式・プリセット選択 |
| `converting` | 変換中画面 | プログレス表示 |
| `done` | 完了画面 | ダウンロード可能 |
| `error` | エラー表示（モーダル or インラインバナー） | 各状態から遷移可能、`idle` に戻れる |

状態は `src/App.tsx` あるいは `src/state/appReducer.ts` に集約し、以下のような型を想定：

```ts
type AppState =
  | { status: 'idle' }
  | { status: 'loading'; file: File }
  | { status: 'configuring'; file: File; meta: FileMeta }
  | { status: 'converting'; file: File; meta: FileMeta; config: ConversionConfig; progress: number }
  | { status: 'done'; file: File; meta: FileMeta; config: ConversionConfig; result: ConversionResult }
  | { status: 'error'; message: string; previousStatus: AppState['status'] };
```

---

## 4. 画面ごとの仕様

### 4.1 アップロード画面（`idle`）

- 大きめのドロップゾーン（ドラッグ&ドロップ + クリックでファイル選択）
- 対応形式の明記: `mp4 / mov / webm / mkv / mp3 / wav` など（mediabunnyの `ALL_FORMATS` に準拠）
- 訴求コピーを目立つ位置に表示: 「ファイルはサーバーに送信されません。すべてこの端末内で処理されます」
- ブラウザ互換性チェック:
  - `window.VideoDecoder` / `window.VideoEncoder` の存在確認（WebCodecs対応チェック）
  - 非対応の場合はアップロード前にバナーで警告（Safari旧バージョン等）

### 4.2 設定画面（`configuring`）

ファイル読み込み後、`Input` からメタ情報を取得して表示する。

**表示するメタ情報**:
- ファイル名、ファイルサイズ
- 解像度（幅×高さ）
- 長さ（秒 → mm:ss表示）
- コーデック（映像・音声）
- コンテナ形式

**プリセット（ワンクリック選択、ラジオボタンかカード型UI）**:

| プリセット名 | 挙動 |
|---|---|
| 軽量化（推奨） | 解像度は維持、ビットレートを `QUALITY_MEDIUM` 相当に自動設定 |
| 大幅圧縮 | 解像度を720pに縮小、ビットレートを `QUALITY_LOW` に設定 |
| 形式だけ変換 | 解像度・ビットレートは変更せず、コンテナ形式のみ変更 |
| カスタム | 下記の詳細設定をすべて手動指定可能にする |

**詳細設定（アコーディオンで開閉、カスタム選択時に編集可能）**:
- 出力コンテナ形式: `mp4 / webm / mov / mkv`（ドロップダウン）
- 解像度: `元のまま / 1080p / 720p / 480p`
- ビットレート: `自動 / 高 / 中 / 低`（mediabunnyの `QUALITY_HIGH` / `QUALITY_MEDIUM` / `QUALITY_LOW` にマッピング）
- 音声を含めるか（チェックボックス）

**推定ファイルサイズ表示**（努力目標。必須ではない）:
- `ビットレート(bps) × 長さ(s) / 8` で概算し「変換後の推定サイズ: 約 ◯◯MB」と表示

- 「変換開始」ボタン → `converting` へ遷移

### 4.3 変換中画面（`converting`）

- プログレスバー（`conversion.onProgress` のコールバックで 0〜1 を受け取り表示）
- 「動画を変換中...」のシンプルな文言（詳細な内部処理は表示しない）
- キャンセルボタン → `conversion.cancel()` を呼び、`idle` に戻す
- 「処理中はこのタブを閉じないでください」の注意書き

### 4.4 完了画面（`done`）

- Before / After 比較（表形式でOK）:
  - ファイルサイズ（元 → 変換後、削減率 % を強調表示。例:「-68%」）
  - 解像度、コンテナ形式
- ダウンロードボタン: ファイル名は `${元のファイル名（拡張子除く）}_converted.${出力拡張子}` を自動生成
- 簡易プレビュー: `<video controls>` タグで変換後ファイルを再生確認できるようにする（`URL.createObjectURL` を使用）
- 「別のファイルを変換する」ボタン → 状態を `idle` にリセット
- 変換後の方がサイズが大きくなった場合は警告バッジを表示（「圧縮の効果はありませんでした」等）

### 4.5 エラー処理

以下のケースを検知し、ユーザー向けにわかりやすいメッセージへ変換して表示する:

| 内部エラー | ユーザー向けメッセージ例 |
|---|---|
| WebCodecs非対応ブラウザ | 「お使いのブラウザは非対応です。最新のChromeまたはEdgeでお試しください」 |
| `conversion.isValid === false` | `discardedTracks` の理由を元に「この形式には対応していません」等に変換 |
| 変換中の例外 | 「変換中にエラーが発生しました。もう一度お試しください」 |
| ファイル読み込み失敗（壊れたファイル等） | 「ファイルを読み込めませんでした」 |

エラー画面には必ず「最初からやり直す」ボタンを設置。

---

## 5. mediabunny 実装詳細

### 5.1 基本フロー

```ts
import {
  Input, Output, Conversion, ALL_FORMATS, BlobSource, BufferTarget,
  Mp4OutputFormat, WebMOutputFormat, MovOutputFormat, MkvOutputFormat,
  QUALITY_LOW, QUALITY_MEDIUM, QUALITY_HIGH,
} from 'mediabunny';

// 1. 入力ファイルを読み込む
const input = new Input({
  source: new BlobSource(file),
  formats: ALL_FORMATS,
});

// 2. メタ情報取得（configuring画面用）
const canRead = await input.canRead();
// 解像度・長さ・コーデック等は Input のAPIから取得（getVideoTracks(), duration等。
// 実装時に最新のAPIリファレンス https://mediabunny.dev/api/Input を確認すること）

// 3. 出力先を作成
const outputFormat = formatMap[selectedFormat]; // 'mp4' → new Mp4OutputFormat() など
const output = new Output({
  format: outputFormat,
  target: new BufferTarget(),
});

// 4. 変換設定
const conversion = await Conversion.init({
  input,
  output,
  video: {
    width: resolutionMap[selectedResolution], // undefinedなら元解像度維持
    bitrate: bitrateMap[selectedBitrate],
  },
  audio: includeAudio ? {
    bitrate: bitrateMap[selectedBitrate],
  } : undefined,
});

if (!conversion.isValid) {
  // conversion.discardedTracks を見てエラーメッセージ生成
  throw new ConversionInvalidError(conversion.discardedTracks);
}

conversion.onProgress = (progress) => {
  // progress: 0〜1 → state更新
};

await conversion.execute();

const resultBuffer = output.target.buffer; // ArrayBuffer
const blob = new Blob([resultBuffer], { type: mimeTypeMap[selectedFormat] });
const downloadUrl = URL.createObjectURL(blob);
```

### 5.2 出力フォーマットのマッピング

```ts
const formatMap = {
  mp4: () => new Mp4OutputFormat(),
  webm: () => new WebMOutputFormat(),
  mov: () => new MovOutputFormat(),
  mkv: () => new MkvOutputFormat(),
};
```

### 5.3 ビットレートのマッピング

```ts
const bitrateMap = {
  high: QUALITY_HIGH,
  medium: QUALITY_MEDIUM,
  low: QUALITY_LOW,
};
```

### 5.4 注意事項

- **APIの正確な名称・シグネチャは実装時に必ず公式ドキュメント（https://mediabunny.dev/api/ 、https://mediabunny.dev/guide/converting-media-files ）を確認すること。** 本仕様書のコード例は概念設計であり、細部（メソッド名・型名）が最新のAPIと異なる可能性がある。
- 大きいファイル（数GB級）を想定する場合、`BufferTarget` はメモリを消費するため、将来的に `StreamTarget` + File System Access API（`showSaveFilePicker`）への切り替えを検討する。MVPでは `BufferTarget` で問題ない。
- `conversion.cancel()` は `ConversionCanceledError` をthrowするため、`execute()` の呼び出し元で必ずcatchしてキャンセル時は静かに `idle` へ戻す。

---

## 6. ディレクトリ構成（提案）

```
src/
  components/
    UploadScreen.tsx
    ConfigScreen.tsx
    ConvertingScreen.tsx
    DoneScreen.tsx
    ErrorBanner.tsx
  lib/
    conversion.ts        # mediabunnyを使った変換ロジック（UIから分離）
    formatMeta.ts         # ファイルメタ情報の取得・整形
    presets.ts            # プリセット定義（軽量化・大幅圧縮・形式だけ変換）
    browserSupport.ts     # WebCodecs対応チェック
  state/
    appReducer.ts          # ステートマシン定義
    types.ts
  App.tsx
  main.tsx
```

---

## 7. 開発フェーズ

### Phase 1（MVP・今回の実装対象）
- 4画面（アップロード→設定→変換中→完了）の基本フロー
- プリセット3種（軽量化・大幅圧縮・形式だけ変換）+ カスタム
- 対応形式: mp4 ⇔ webm（最低限、可能なら mov / mkv も）
- エラーハンドリング（WebCodecs非対応、変換失敗）

### Phase 2（次イテレーション、今回はスコープ外）
- カスタム設定の拡充（解像度・ビットレートの細かい指定）
- 音声のみ抽出（mp3/wav出力）
- 対応形式の拡張

### Phase 3（将来、今回はスコープ外）
- PWA化
- 複数ファイル一括処理
- Web Worker化によるUIブロッキング回避

---

## 8. 完成の受け入れ基準（Phase 1）

- [ ] mp4ファイルをアップロードし、webmに変換してダウンロードできる
- [ ] webmファイルをアップロードし、mp4に変換してダウンロードできる
- [ ] 3種のプリセットそれぞれで変換結果（ファイルサイズ）に差が出ることを確認できる
- [ ] 変換中にプログレスバーが0→100%まで滑らかに動く
- [ ] 変換中にキャンセルボタンを押すと処理が中断され、アップロード画面に戻る
- [ ] 完了画面でBefore/Afterのファイルサイズ・削減率が正しく表示される
- [ ] 完了画面の `<video>` プレビューで変換後ファイルが再生できる
- [ ] WebCodecs非対応ブラウザで警告が表示される
- [ ] 非対応コーデックのファイルを入れた際にエラーメッセージが表示される（サーバーエラーやクラッシュにならない）
- [ ] ファイルが一切外部に送信されないこと（Networkタブで確認。fetch/XHRが発生していないこと）
