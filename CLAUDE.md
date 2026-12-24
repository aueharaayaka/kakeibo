# CLAUDE.md — kakeibo(週家計簿)

`aykakeibo` の進化版。月の収入を週ごとの予算に振り分けて「今週あといくら使えるか」を見せる、スマホ向け家計簿。

## 構成
- `index.html` — アプリ全体(HTML + CSS + JS)。依存ライブラリ・ビルドなし。1ファイル構成を保つ
- `fonts/` — LINESeedJP(woff2)
- `icon.png` — ホーム画面用アイコン(180x180)

## 振り分けの計算(`computeMonth()`)
- 生活費 = 収入 − その月の支払い(デフォルト + 予定支出)の合計
- 週の予算 = その週の支払い + 生活費を**日数の比**で分けた額 + 繰り越し
- 週の残り = 週の予算 − その週の支払い − その週に使った支出(支払い済みチェックは残りに影響しない)
- 繰り越し(設定でON/OFF): 終わった週の過不足を今週以降へ日数で配分。終わった月では行わない
- 繰り越し込みでも「今週以降の残りの合計 = 今月あと使えるお金」になる。丸めは `splitByDays()` の累積丸めで1円も余らせない

## データ
- localStorage キーは `weekly_kakeibo_state`。旧アプリの `kakeibo_state` とは**同じドメインで共有される**ので、混ぜない・上書きしない
- `settings.defaults[]`: `{id, day, category, item, amount, since, until?}`。編集・削除は今月から反映し、過去分は `until` 付きの複製として残す(`changeTemplate()`)
- `data['YYYY-MM']`: `{income, expenses[], planned[], overrides{}, paid{}}`。`overrides[id]` はその月だけの変更、`{deleted:true}` はその月だけ除外
- aykakeibo からの取り込み(`parseOldDefaults()`): 旧 `kakeibo_state`(読み取り専用)かバックアップJSONの `settings.defaults` だけを使う。日付なしは取り込み時に選ばせる。「〜使用」カテゴリとマイナス額は対象外
- 日付は月内の日(数値)。31日のデフォルトは短い月では末日に丸める

## 決まりごと
- UI文言は日本語。ユーザーが入力した文字列を innerHTML に入れるときは `esc()` を通す
- カテゴリ名はデータのキーとして保存されるので変更しない
- `.claude/` はコミットしない(旧リポジトリで GitHub Pages のデプロイが失敗した)
