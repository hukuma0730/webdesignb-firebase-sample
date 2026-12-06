# 俺たちのゲームルーム

ゲームの話題を投稿したり、一緒にプレイするメンバーを募集したりできるFirebase連携SNSです。

## 開発環境の起動

1. `npm install`
2. `.env.local` にFirebase Webアプリの設定値を設定する（`answer/6_env/env.local.example` 参照）
3. FirebaseコンソールのAuthenticationでメール/パスワード認証を有効にする
4. Firestore Databaseを作成し、[firestore.rules](./firestore.rules) のルールを適用する
5. `npm start` で開発サーバーを起動する

## 主な機能

- メールアドレスでの新規登録・ログインとプロフィール編集
- Firestoreを使った投稿、いいね、コメント、投稿削除
- ゲーム募集の作成・参加・参加取消・終了・削除
- ゲームタイトルによる絞り込みとキーワード検索
- デスクトップ3カラム、モバイル対応のダークテーマ

## Firestoreデータ

- `users/{uid}`: 表示名と自己紹介（本人のみ読み書き可能）
- `posts/{postId}`: 公開投稿といいね数。`likes/{uid}` と `comments/{commentId}` をサブコレクションとして保持
- `recruitments/{recruitmentId}`: 公開募集と参加人数。参加状態は `participants/{uid}` に保存し、本人のみ読み取り可能

募集参加といいね数の更新はFirestoreトランザクションで行い、ルール側でもカウントの差分、重複、定員超過を検証します。参加者・いいねユーザーのID一覧は公開ドキュメントに保存しません。

## Firebase側で必要な設定

Firebaseコンソールでメール/パスワード認証を有効化してFirestoreを作成してください。Firestoreの「ルール」画面にリポジトリの `firestore.rules` を適用します。Authenticationの承認済みドメインに、公開先ドメインも登録してください。

FirebaseのWeb APIキー等はクライアントアプリ用の識別情報として既存の `.env.local` 設定をそのまま利用します。`.env.local` を公開・コミットしないでください。Firestoreルールを変更した場合はFirebaseコンソールへ再デプロイが必要です。

既存データがある場合、ルールを公開する前に募集ドキュメントの `participantIds` を `participantCount` に置き換え、各参加者を `participants/{uid}`（`{ createdAt }`）へ移行してください。投稿ドキュメントには `likesCount: 0`（既存いいねがある場合は正しい件数）を追加し、既存 `likes/{uid}` から `uid` フィールドを削除してください。新しいルールでは旧形式のデータ更新を許可しません。
