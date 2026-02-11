# プロジェクト管理アプリ

少人数チーム向けのプロジェクト管理アプリケーションです。
**Firebase対応版 - 複数端末でリアルタイム同期できます。**

## 機能

- **カンバンボード**: ドラッグ&ドロップでタスク管理
- **ガントチャート**: 視覚的なスケジュール管理
- **タスク管理**: サブタスク、コメント、アクティビティログ
- **備品管理**: 予算管理、承認フロー、CSVエクスポート
- **設定**: メンバー管理、通知設定
- **リアルタイム同期**: Firebaseでデータをクラウド保存

## 技術スタック

- React 18
- Vite
- Tailwind CSS
- Firebase (Authentication, Firestore)
- lucide-react (アイコン)

## Firebase セットアップ

### 1. Firebaseプロジェクト作成

1. [Firebase Console](https://console.firebase.google.com/) にアクセス
2. 「プロジェクトを追加」をクリック
3. プロジェクト名を入力して作成

### 2. Webアプリを追加

1. プロジェクトのダッシュボードで「ウェブ」アイコンをクリック
2. アプリ名を入力して登録
3. 表示された設定情報をコピー

### 3. 認証を有効化

1. 左メニューの「Authentication」→「Sign-in method」
2. 「Google」を有効化

### 4. Firestoreを有効化

1. 左メニューの「Firestore Database」
2. 「データベースを作成」→「テストモードで開始」

### 5. 環境変数を設定

`.env` ファイルを作成:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## 開発

```bash
# 依存関係のインストール
npm install

# 開発サーバー起動
npm run dev

# プロダクションビルド
npm run build

# ビルドプレビュー
npm run preview
```

## デプロイ (Netlify)

1. Netlifyで新規サイト作成
2. リポジトリを選択
3. **Environment variables** でFirebase設定を追加:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
4. 自動設定が適用されます（netlify.toml）

または、手動設定:
- Build command: `npm run build`
- Publish directory: `dist`

## ライセンス

MIT
