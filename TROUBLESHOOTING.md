# 🔧 トラブルシューティングガイド

## 備品管理ページが表示されない問題の解決方法

### 問題の原因

Firestoreの`workspaces/shared-workspace/config/budget`ドキュメントが削除または空になったため、アプリケーションがbudgetデータを読み込めません。

### 解決方法

以下の**方法1（推奨）**または**方法2**のいずれかを実行してください。

---

## 方法1: 復元ツールを使用（推奨）

### 手順

1. **プロジェクトをビルド**
   ```bash
   npm run build
   ```

2. **Firebaseにデプロイ**
   ```bash
   npx firebase login  # 初回のみ
   npx firebase deploy
   ```

3. **復元ページにアクセス**
   - ブラウザで以下のURLを開く:
   ```
   https://umayado-space-notificati-80998.web.app/restore-budget.html
   ```

4. **データを復元**
   - 「Budget データを復元」ボタンをクリック

5. **完了確認**
   - 「✅ Budget データの復元が完了しました！」メッセージを確認
   - 備品管理ページをリロード（F5キー）

---

## 方法2: Firebaseコンソールから直接復元

### 手順

1. **Firebase Consoleにアクセス**
   - [https://console.firebase.google.com/](https://console.firebase.google.com/) を開く

2. **プロジェクトを選択**
   - `umayado-space-notificati-80998` プロジェクトをクリック

3. **Firestoreを開く**
   - 左メニューから「Firestore Database」をクリック

4. **budgetドキュメントに移動**
   - コレクション: `workspaces`
   - ドキュメント: `shared-workspace`
   - コレクション: `config`
   - ドキュメント: `budget`

5. **フィールドを追加**

   以下のフィールドを入力してください：

   | フィールド名 | 型 | 値 |
   |------------|----|----|
   | `total` | number | `1000000` |
   | `alertThreshold` | number | `80` |
   | `categories` | map | （以下参照） |

   **categories（マップ型）の中に以下を追加:**

   | キー | 型 | 値 |
   |-----|----|----|
   | `equipment` | number | `500000` |
   | `software` | number | `200000` |
   | `office_supplies` | number | `100000` |
   | `consumables` | number | `100000` |
   | `other` | number | `100000` |

6. **保存して確認**
   - 「保存」をクリック
   - 備品管理ページをリロード（F5キー）

---

## コード修正内容（v2024-02-11）

今回のアップデートで以下の改善を実施しました：

### 1. エラーハンドリングの追加

- **Optional Chaining（?.）の使用**
  - `budget.categories` → `budget?.categories`
  - `budget.total` → `budget?.total`
  - `budget.alertThreshold` → `budget?.alertThreshold`

### 2. デフォルト値の設定

- budgetデータが存在しない場合のフォールバック値:
  ```javascript
  const effectiveBudgetTotal = ... || budget?.total || 0;
  ```

### 3. BudgetModalの改善

- フォーム初期化時にデフォルト値を設定:
  ```javascript
  const [form, setForm] = useState({ 
    total: budget?.total || 0, 
    categories: budget?.categories || {}, 
    alertThreshold: budget?.alertThreshold || 80 
  });
  ```

---

## 今後の注意事項

### ⚠️ データ削除時の影響

Firestoreのドキュメント内のフィールドを**すべて削除**すると、アプリケーションがデータを正常に読み込めなくなります。

### ✅ 安全な編集方法

1. **値をゼロにする**: フィールドを削除せず、値を `0` に変更
2. **バックアップを取る**: Firestoreのエクスポート機能を使用
3. **テスト環境で確認**: 本番環境で試す前に、別のworkspaceでテスト

---

## さらにサポートが必要な場合

問題が解決しない場合は、以下を確認してください：

1. **ブラウザのコンソールエラー**
   - F12キー → Consoleタブ
   - エラーメッセージをコピー

2. **Firestoreのセキュリティルール**
   - 読み書き権限が正しく設定されているか確認

3. **Firebase設定**
   - `.env`ファイルのFirebase設定が正しいか確認
