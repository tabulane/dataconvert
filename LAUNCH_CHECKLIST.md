# 公開前チェックリスト（販売者用・このファイルは .vsix に含まれません）

公開前に「本名・自宅住所・個人メール・個人電話番号」が
Marketplace掲載ページや購入画面に出ないことを必ず確認してください。
決済事業者・Microsoftへの**提出**（非公開）は必要ですが、**公開**はされません。

## 1. ブランド名（Publisher）を決める

- [x] `package.json` の `publisher` をブランドIDに設定済み：`tabulane`
  - 一度決めるとMarketplace上で変更できません
- [x] ドメインは取得しない（初期費用ゼロ方針）。Verified Publisherバッジは取得しない
- [x] ブランド用Gmailを作成済み：`tabulane.support@gmail.com`（表示名「Tabulane Support」）。個人の既存Gmailは使わない
- [ ] GitHubアカウントもブランド名で作り、個人アカウントとは分ける（公開リポジトリを作る場合）

## 2. Gumroadで商品を作る

- [x] Gumroadアカウントのプロフィール名をブランド名にする（ユーザー名：`tabulane`）
- [x] デジタル商品を作成済み：DataConvert Pro（買い切り $29、ステータス：公開中）
- [x] コンテンツに **License key** ブロックを追加してライセンスキーを有効化
- [x] 商品ページのURL `https://tabulane.gumroad.com/l/dataconvert-pro` を
      `dataconvert.purchaseUrl` の **default** に設定済み
- [x] ライセンスキーブロックの `product_id` を
      `dataconvert.gumroadProductId` の **default** に設定済み
- [x] 入金方法（payout method）を接続済み（銀行・税務情報は非公開）
- [ ] Gumroadからのメールアドレス確認を完了する（公開の前提条件・本人操作）
- [ ] 自分のテストカードで購入し、届いたライセンスキーで
      「DataConvert: Activate License Key」が成功するか確認
- [x] PayPal Connect は接続していない（有効にするとPayPal画面で名前・メールが見えることがあります）
- [x] 入金方法（payout method）を接続済み（本人操作）
- [x] メールアドレス確認済み
- [x] **Publish済み**（公開URL：https://tabulane.gumroad.com/l/dataconvert-pro 、価格 $29 ※2026-12-27に $99 から変更）

## 3. VS Code Marketplace発行者アカウント

- [x] Microsoftアカウントで [Publisher管理ページ](https://marketplace.visualstudio.com/manage/publishers/) を開く
- [x] `package.json` の `publisher` と同じID（`tabulane`）で発行者を作成済み
- [x] 表示名（Name）は `Tabulane`。本名は入れていない
- [x] 連絡先メールはブランド用サポートメール `tabulane.support@gmail.com`
- [x] PATの代わりに Trusted Publishing ポリシーを作成済み
      （GitHub tabulane/dataconvert、workflow `publish.yml`、PAT不要）
  - Verified Publisher バッジはドメイン登録から6ヶ月等が条件のため、当初は未取得で公開可

## 4. 公開前の最終確認

- [ ] `package.json` に本名・個人メール・自宅住所を含む項目がないか検索
      （`author` / `repository` / `bugs` / `homepage` を入れる場合はブランドのURLのみ）
- [ ] `README.md` の「seller replaces this line」の箇所を実際のGumroad URLに置き換えた
- [ ] `images/icon.png` が128×128のPNGである
- [x] `npm test` が全て通る（CIでも確認済み）
- [x] `npm run package` で `.vsix` が生成される（CIでも確認済み）
- [ ] 生成された `.vsix` をVS Codeにインストールし、以下を確認
  - [ ] 無料で変換プレビューができる（200レコード超で制限表示）
  - [ ] Pro未有効時はファイル書き出しで購入導線が出る
  - [ ] テスト用ライセンスで有効化できる
  - [ ] ライセンスキーが設定JSONに平文で保存されていない（SecretStorage使用）
- [ ] 自分のMarketplace掲載予定ページをプレビューし、本名・住所・電話番号が出ていないか目視確認

## 5. リポジトリ（任意だが推奨）

ローカルGitリポジトリと初回コミットは作成済みです。

- [x] ブランド名義のGitHubアカウントでリポジトリを作成済み：
      https://github.com/tabulane/dataconvert （Public）
- [x] Gitのコミット者名義をTabulaneに設定し、初回コミットをamend済み
      （コミット名義は `Tabulane <tabulane.support@gmail.com>` にamend済み）
- [x] `git remote add origin` と `git push -u origin main` を実施済み
- [x] push後、GitHub Actions（CI）がテストとVSIX作成に成功
- [x] GitHub Release `v1.0.0` を公開済み（VSIX添付）：
      https://github.com/tabulane/dataconvert/releases/tag/v1.0.0

## 6. 公開と集客

- [x] GitHub Actions（Trusted Publishing / OIDC）でMarketplaceへ公開済み
      （`tabulane.dataconvert v1.0.0`、管理画面では Verifying 状態で登録）
- [ ] 掲載ページのスクリーンショット・READMEのキーワード（json csv yaml convert export）を整える
- [ ] Reddit `r/vscode`、dev.to、X等で「困りごと→変換デモ動画」を投稿
- [ ] 不具合報告用のissueテンプレートを用意し、サポートメールへの返信を習慣化

## 著者情報の扱い

`package.json` の `author` フィールドは任意です。入れない場合は書きません。
リポジトリ・バグレポートURLを入れる場合は、ブランド名義のアカウントのURLにしてください。
