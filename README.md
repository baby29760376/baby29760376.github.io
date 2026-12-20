# 數位評價回饋機制（前端）

版本：**v1.0.0**（變更歷程見 [CHANGELOG.md](CHANGELOG.md)）
授權：[MIT](LICENSE)　著作權人：新北市政府青年局

讓家長對居家托育人員給予正向評價與回饋的網站。本系統源自新北市三重區居家托育服務中心的「托育人員鼓勵機制試辦計畫」（2026 年試辦），試辦結束後整理為公開程式，供其他單位取用。

本 repository 是前端，為純靜態網頁，可直接部署於 GitHub Pages。資料與權限由 Supabase 處理，後端（資料表、權限設定、本機測試帳號）請見 [childcare-supabase](https://github.com/baby29760376/childcare-supabase)。

---

## 系統功能

除了首頁的最新消息，所有功能都要登入後才能使用。登入後依帳號身分（管理員、托育人員、家長）顯示不同頁面，實際能讀寫的資料由資料庫的 RLS 權限控管。

| 身分 | 功能 |
|------|------|
| 未登入 | 瀏覽首頁與最新消息；登入；查看忘記密碼／首次登入的聯絡方式 |
| 家長 | 查看自己被分配的托育人員；對每位托育人員做一次評價（4 個面向、共 20 項）；給管理員留一則留言 |
| 托育人員 | 查看自己的個人資料與評價統計（只看得到彙總數字，看不到是哪位家長給的） |
| 管理員 | 查看所有托育人員的評價統計、家長填寫進度；查看單一托育人員收到的評價明細與家長留言 |

評價項目定義在 `js/config.js` 的 `EVALUATION_ITEMS`，分為保親溝通、托育活動安排、作息安排與生活習慣、保親關係四個面向。

### 操作流程

**家長**
1. 用管理員建立的帳號登入。第一次登入會被要求先設定新密碼。
2. 在「評價托育人員」頁選擇托育人員。
3. 勾選符合的評價項目並送出。評價送出後無法修改。
4. 可另外寫一則留言給管理員，同樣送出後無法修改。

**托育人員**
1. 登入（第一次登入同樣要先設定新密碼）。
2. 在「個人資料」頁查看自己的資料與各面向的評價統計。

**管理員**
1. 登入後進入總覽頁，查看所有托育人員的統計與家長填寫進度。
2. 點選托育人員，查看該托育人員收到的每一筆評價與留言。
3. 帳號、家長與托育人員的對應關係、最新消息，目前都在 Supabase Dashboard 維護（見後端 README）。

**忘記密碼**：頁面上顯示服務中心的聯絡方式，由管理員協助重設。

---

## 技術說明

- 純 HTML、原生 JavaScript，沒有建置步驟，也沒有 npm 相依套件。
- 樣式使用 [Tailwind CSS](https://tailwindcss.com/) Play CDN（`index.html` 載入）。
- 公告富文字以 [DOMPurify](https://github.com/cure53/DOMPurify) 過濾，從 cdnjs 載入，固定版本並設定 SRI。
- 後端為 [Supabase](https://supabase.com/)：前端直接呼叫 Supabase Auth 與 REST API，權限由資料庫的 Row Level Security 控管。
- 瀏覽器只在 sessionStorage 保存登入權杖（access token），不保存個人資料。

### 目錄結構

```
├── index.html              # 入口頁，依序載入下列 script
├── css/styles.css          # 自訂樣式
├── images/                 # 預設頭像
├── js/
│   ├── config.js           # Supabase 連線設定、評價項目、單位聯絡資訊（部署前必填）
│   ├── utils.js            # 共用工具（HTML 跳脫、富文字過濾等）
│   ├── state.js            # 全域狀態
│   ├── api.js              # 呼叫 Supabase REST API
│   ├── auth.js             # 登入、登出、登入狀態還原與逾時處理
│   ├── render.js           # 主渲染函數與頁面切換
│   ├── main.js             # 程式進入點
│   └── pages/              # 各頁面
│       ├── home.js           # 首頁、最新消息列表
│       ├── news-detail.js    # 最新消息內容
│       ├── login.js          # 登入
│       ├── login-help.js     # 忘記密碼／首次登入的聯絡方式
│       ├── account-update.js # 設定新密碼（首次登入、重設密碼）
│       ├── parent.js         # 家長：選擇托育人員、評價、留言
│       ├── provider.js       # 托育人員：個人資料與評價統計
│       └── admin.js          # 管理員：總覽與評價明細
├── CHANGELOG.md
└── LICENSE
```

---

## 部署

### 1. 建立後端

依[後端 README](https://github.com/baby29760376/childcare-supabase#readme) 建立 Supabase 專案、執行 schema，並完成「部署安全檢查清單」的各項設定。

### 2. 填寫 `js/config.js`

公開版的 `js/config.js` 只放佔位值。未設定時，頁面頂端會顯示「系統尚未設定」。

1. **Supabase 連線**：把 `SUPABASE_URL` 與 `SUPABASE_ANON_KEY` 換成自己專案的值（Supabase Dashboard > Project Settings > API）。
   - 只能填 **anon (public) key**。`service_role` key 能略過所有權限，絕對不可放進前端或提交到 repository。
   - anon key 本來就會出現在瀏覽器端，資料安全靠資料庫的 RLS 與權限設定，請依後端 README 的「部署安全檢查清單」逐項設定。
2. **單位聯絡資訊**：把 `CENTER_INFO` 改成自己單位的名稱、簡稱、地址、電話、Email。`fax`、`website`、`facebook` 留空字串即不顯示。

### 3. 部署到 GitHub Pages

1. Fork 或複製本 repository 到自己的 GitHub 帳號／組織，並提交第 2 步修改後的 `js/config.js`。
2. 到 repository 的 **Settings > Pages**。
3. **Build and deployment** 的 **Source** 選 **Deploy from a branch**，Branch 選 `main`、資料夾選 `/ (root)`，按 **Save**。
4. 等待約 1～2 分鐘，頁面上方會出現網站網址（例如 `https://<帳號>.github.io/<repository>/`）。
5. 回到 Supabase Dashboard > Authentication > URL Configuration，把 **Site URL** 與 **Redirect URLs** 設成這個網址。
6. 用管理員帳號登入，確認首頁沒有「系統尚未設定」提示，且能看到資料。

使用自訂網域時，依 GitHub 文件在同一頁設定 **Custom domain**，並把 Supabase 的網址設定一併改成自訂網域。

部署其他靜態主機（Netlify、Cloudflare Pages、自架 Nginx 等）也可以：直接上傳整個 repository 的檔案即可，不需要建置。

---

## 本機開發

連本機 Supabase 時不必修改 `js/config.js`，改為自行建立 `js/config.local.js`（已被 gitignore，不進版控）。repository 不附任何 key，請從自己的本機 Supabase 取得：

1. 在後端 repository 啟動本機 Supabase，並查看本機的 API URL 與 anon key：

   ```bash
   npx supabase start
   npx supabase status
   ```

   輸出中的 `API URL`（通常是 `http://127.0.0.1:54321`）與 `anon key` 就是下一步要填的值。只填 anon key，不要填 `service_role key`。

2. 回到本 repository，建立 `js/config.local.js`：

   ```js
   window.SUPABASE_OVERRIDE = {
     url: 'http://127.0.0.1:54321',     // 上一步的 API URL
     anonKey: '貼上上一步的 anon key'
   };
   ```

3. 啟動靜態伺服器，開啟 http://localhost:3000：

   ```bash
   python3 -m http.server 3000
   ```

`js/config.local.js` 只在 `localhost` / `127.0.0.1` 載入，其他網域不會讀取；刪除或改名即改用 `js/config.js` 的設定。本機 Supabase 的測試帳號見後端 README。

---

## 維護

- **維護單位**：新北市政府青年局
- **技術維護**：蔡瑋恩 (nelidatsai@gmail.com)
- **問題回報**：請在本 repository 的 [GitHub Issues](https://github.com/baby29760376/baby29760376.github.io/issues) 開 issue；涉及資安的問題請勿公開張貼細節，改以 Email 聯絡維護單位。

### 版本與變更紀錄

- 版本號採 [語意化版本](https://semver.org/lang/zh-TW/)（`主版號.次版號.修訂號`）。
- 每次發布在 [CHANGELOG.md](CHANGELOG.md) 記錄變更，並在 git 打上對應的 tag（例如 `v1.0.0`）。
- 前端與後端（childcare-supabase）版本號同步。

### 外部套件更新

本專案沒有 npm 相依套件，外部資源都在 `index.html` 以 CDN 載入：

| 套件 | 目前版本 | 更新方式 |
|------|----------|----------|
| DOMPurify | 3.5.1 | 留意 [DOMPurify releases](https://github.com/cure53/DOMPurify/releases) 與安全公告。更新時修改 `index.html` 的 cdnjs 網址版本號，並將 `integrity` 換成 cdnjs 公布的新 SRI 值 |
| Tailwind CSS | Play CDN | 由 `cdn.tailwindcss.com` 提供；若要固定版本，可改用 Tailwind CLI 產生靜態 CSS |
| Noto Sans TC | Google Fonts | `css/styles.css` 載入，通常不需維護 |

更新任何套件後，請在本機（見上方「本機開發」）用三種身分各登入一次，確認頁面正常。

---

## 授權

本專案以 [MIT License](LICENSE) 授權，著作權人為新北市政府青年局。
