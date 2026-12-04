# FlowList：GitHub Pages + Supabase

这是从 ChatGPT Sites 导出的独立部署项目，保留待办、手记、Notion 当日记录、知识流、图片粘贴、日期增删与折叠、账号登录和加密跨设备同步等功能。待办页保留原有步骤拆解，并增加成长支持工具。

## 当前部署信息

- GitHub 仓库：`https://github.com/Zoiiiie/TEST`
- Supabase 项目：新加坡区域 `ap-southeast-1`
- 静态网页由 GitHub Pages 托管；账号和同步数据库由 Supabase 提供。
- 网页代码里只有 Supabase 项目 URL 与 Edge Function URL，没有 API key、service-role key、数据库密码或个人数据。
- 登录请求由 Supabase Edge Function 网关转发；网关从 Supabase 运行环境读取 publishable key。数据库继续依靠 RLS 隔离账号数据。代码不使用 service-role key。

## 首次部署步骤

1. 工作流会尝试自动启用 GitHub Pages 并设为 GitHub Actions。若仓库策略不允许自动启用，再到 **Settings → Pages → Build and deployment** 手动将 Source 设为 **GitHub Actions**。
2. 在 Supabase SQL Editor 中运行 `supabase/migrations/0001_daily_map.sql` 全部内容。
3. 在 Supabase Authentication 设置里关闭 Email confirmations。此项目用用户名映射到虚拟邮箱，不会收到确认邮件。
4. 将 `supabase/functions/gateway/index.ts` 部署为 Supabase Edge Function，函数名设为 `gateway`，关闭该函数的 JWT 网关校验（代码将用户 JWT 转发给 Supabase Auth / RLS，由上游校验）。函数地区不限。
   - Supabase 工具连接可直接部署，或使用 Supabase CLI 从本目录部署。
   - Supabase 运行环境自带 `SUPABASE_URL` 和 publishable keys；函数只读取 publishable key，不需要 service-role key。
5. Edge Function 已允许 `https://zoiiiie.github.io` 以及本地预览地址。若你以后绑定自定义域名，需要把新站点的 Origin 加进 `allowedOrigins` 并重新部署函数。
6. 在 GitHub Actions 运行 `Publish GitHub Pages`（首次推送会触发）。
7. 打开 `https://zoiiiie.github.io/TEST/`，点“同步”注册账号。手机和电脑登录同一账号即可自动同步。

## 每日更新

GitHub Actions 按 `0 22 * * *` UTC 运行，即北京时间次日 06:00 左右；GitHub 计划任务可能稍有延迟。它会更新待办页 Notion 区域当天的提示。知识流页不再重复显示“今日洞见”；手记集每天显示一条“照见”。个人待办、手记和知识流不会被自动覆盖，仍由用户编辑并通过 Supabase 同步。

待办页原有“事实—担心—证据—下一步”拆解练习保持不变。下方成长支持提供六种策略、36 个轮换主题、按日期自动推荐、帮助程度反馈、近期重复冷却，以及连续暂不需要时暂停主动推荐。另有原创的 12 题优势偏好探索（非正式测评）、可自行结束的十分钟“陪我开始”与前后体验记录、突出单项待办的轻量模式、行动经验回看和长期目标 WOOP 计划。成长记录保存在个人反思数据中，随已有加密账号同步；不会自动改写或删除待办。

## 导入旧站账号与历史记录

旧站的数据以客户端 AES-GCM 加密后保存。旧账号的加密同步包已单独导出为私有迁移文件，不在公开仓库中。

1. 先完成上述数据库迁移、Edge Function 部署和 GitHub Pages 发布。
2. 在新网站点“同步”→“注册账号”，输入旧站相同账号名和旧站密码。
3. 展开“导入旧网站的账号与历史数据”，选择单独交付的 `旧站迁移备份.json` 后注册。
4. 浏览器会用旧站密码解锁同步密钥，并把旧加密记录导入你的 Supabase 账号。文件只在本机读取；明文密码不会写入文件或上传。
5. 首次同步完成后，在手机与电脑登录同一新账号。数据确认无误前请保留迁移备份。

迁移文件是私有资料，不要提交到 GitHub 或转发他人。备份本身不含密码，但包含加密历史数据和账号标识，仍需妥善保存。

## 本地预览

```bash
python3 -m http.server 8000 --directory site
```

打开 `http://localhost:8000`。登录和同步需要部署 Edge Function 并完成 SQL 迁移。

## 项目目录

- `site/`：网页 HTML、CSS 和浏览器端 JavaScript
- `supabase/migrations/`：账号数据表、RLS 与同步 RPC
- `supabase/functions/gateway/`：不向网页暴露 API key 的请求网关
- `.github/workflows/pages.yml`：Pages 部署和每天 06:00 的提示更新
- `data/daily-prompts.json`：提示素材
- `scripts/update-daily-content.mjs`：构建当天提示

## 账号与隐私

账号名映射到 Supabase Auth 虚拟邮箱；当前没有真实邮箱密码找回功能。忘记密码后，如果没有仍登录的设备和可用备份，无法解锁已有同步数据。密码至少 6 位以兼容原站，建议使用独立且更长的密码。

个人同步包在浏览器端用 AES-GCM 加密后保存。RLS 只允许登录用户读写自己的一行数据。旧个人同步口令接口通过 256 位随机口令的 SHA-256 标识访问加密包。不要在公开仓库保存迁移备份、GitHub 密码、数据库密码、publishable key 或 service-role key。
