# 待办思维导图：GitHub Pages + Supabase

这是从 ChatGPT Sites 导出的静态网页项目。网页仍保留待办、手记、Notion 当日记录、知识流、图片粘贴、日期增删与折叠、账号登录和加密跨设备同步等功能。

## 先了解

- GitHub Pages 托管网页文件；Supabase 提供账号和同步数据库。
- Supabase 浏览器端必须使用 **publishable key**。它是公开客户端标识，不是秘密；数据库依靠 Auth 和 RLS 隔离数据。绝不能把 Supabase secret/service-role key、GitHub 密码或个人数据放进仓库。
- GitHub Actions 每日北京时间 06:00（UTC 前一日 22:00）重新生成当天的提示/洞见并发布页面。它不替你编造或覆盖个人待办；个人待办、手记和知识流由你编辑后经 Supabase 同步。
- 旧站迁移备份单独交付，不在此公开仓库中。备份内的内容仍是加密数据；旧账号密码只用于在浏览器中解锁，不会写入备份或发送给 GitHub。
- 账号注册使用 Supabase Auth 的虚拟邮箱标识（没有真实邮箱），因此需要关闭邮箱确认；此方案没有邮件找回密码功能。忘记密码会导致无法解锁已有加密同步数据。

## 部署

1. 在 Supabase 新建项目。选择靠近主要使用地点的数据区域。
2. 在 Supabase SQL Editor 中运行 `supabase/migrations/0001_daily_map.sql` 全部内容。
3. 在 Supabase Authentication 设置里关闭 Email confirmations。否则虚拟邮箱账号无法完成确认。
4. 在 Project Settings → API 中复制 **Project URL** 和 **publishable key**。
5. 在 GitHub 仓库 Settings → Secrets and variables → Actions 添加两个 Repository secrets：
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
6. 在 GitHub 仓库 Settings → Pages → Build and deployment，将 Source 设为 **GitHub Actions**。
7. 推送到 `main` 或在 Actions 手动运行 `Publish GitHub Pages`。每日任务也会在北京时间 06:00 左右运行；GitHub 计划任务可能延迟。
8. 首次打开网页，注册 2–32 位账号名与至少 6 位密码。手机与电脑登录相同账号后自动同步。

## 导入旧站账号和历史记录

旧站的数据以客户端 AES-GCM 加密后保存。使用单独交付的 `旧站迁移备份.json`：

1. 先完成 GitHub Pages 与 Supabase 部署。
2. 在新网站点“同步”→“注册账号”，输入旧站相同账号名与旧站密码。
3. 展开“导入旧网站的账号与历史数据”，选择迁移备份 JSON，再点注册。
4. 网页在本机用旧站密码解锁旧加密密钥，并把原加密记录写进你自己的 Supabase 账号。明文密码不会写入文件。
5. 同步成功后，在手机与电脑登录同一个新账号。保留迁移备份到确认数据无误为止。

迁移备份是私有文件，不要提交到 GitHub，也不要发送给他人。它不含密码，但包含加密数据和账号标识；仍须妥善保存。

## 本地预览

直接在浏览器打开 `site/index.html` 可查看界面；Supabase 登录和跨设备同步需要完成上述配置。更稳定的本地预览方式是在项目目录运行：

```bash
python3 -m http.server 8000 --directory site
```

再打开 `http://localhost:8000`。

## 项目目录

- `site/`：静态网页与前端代码
- `supabase/migrations/`：账号私有数据表、RLS 策略与同步 RPC
- `.github/workflows/pages.yml`：GitHub Pages 发布及每日 06:00 内容刷新
- `data/daily-prompts.json`：每日提示素材
- `scripts/`：Actions 所用的每日内容与运行配置生成脚本

## 账号和数据说明

当前账号登录用用户名映射到不可收件的虚拟邮箱，Supabase Auth 仍负责密码哈希验证。密码至少 6 位以兼容原站；建议使用独立且较长的密码。由于没有真实邮箱，当前实现不提供密码重置。

每个同步包在浏览器中使用 AES-GCM 加密后保存。`daily_map_sync` 的 RLS 仅允许登录用户读写自己的行。旧同步口令接口只接收 256 位随机口令的 SHA-256 标识，并通过限制后的 RPC 读写加密数据。Actions 只使用 publishable key，不使用 service-role key，也不访问用户私有记录。
