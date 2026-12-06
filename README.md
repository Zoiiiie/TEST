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

## V2 使用方法

- 在「计划中心 → 长期计划」新建计划，添加里程碑和任务。在看板为任务安排执行日期后，打开对应日期的待办即可执行。看板和每日待办使用同一个任务对象。
- 在「模板库」预览一个 SOP，确认复制后调整步骤与重复规则。在每日待办打开适用日期时生成实例。改动模板只影响后续实例；无需网页在后台常驻。
- 在「内在花园 → 认识自己」完成或暂停探索，在结果矩阵中确认符合自己体验的特质。可把有用的方法加入个人使用说明书，也可直接浏览心理支持、思维探索与成长实验室。
- 在「知识流」选择类目，点「编辑笔记」显示工具栏。正文按 Tab 缩进四格，表格中按 Tab 换格。工具栏可插入图片、链接及表格，阅读模式沿用相同排版。粘贴时会筛选允许的格式；无需手写 HTML。页面分别提示本机保存与账号同步状态。

## 源码、数据与维护

页面采用原生 HTML、CSS、JavaScript。知识流仍将 HTML 保存在原有 IndexedDB 数据库，经过白名单处理后显示。登录账号沿用原有 Supabase 网关和加密同步。新增心理记录按当前身份保存在浏览器，可在花园隐私设置导出或删除。本次无需执行数据库迁移。

| 修改位置 | 用途和维护入口 |
|---|---|
| site/knowledge.html、knowledge.js、knowledge-sanitize.js | 阅读与编辑工具栏、键盘/粘贴/图片/表格、允许的标签与样式 |
| site/index.html、journal.html、garden.html、garden.css、garden.js | 日期待办、导航、花园栏目和每日推荐 |
| site/plans.html、plans.css、plans.js、plans-model.js、plans-templates.js | 计划/看板/SOP 页面与数据，按现有字段增加计划或 SOP 预设，保持已有模板 ID |
| site/garden-profile.js、garden-manual.js | 题库版本、四领域及特质报告、用户确认的方法。修改题意时增加版本并保留旧答案解释 |
| site/garden-content.js、garden-support-data.js、garden-thinking-data.js | 短篇与分类、专题及出处、思维模式与例子。按现有示例填写，检查工具 ID、来源链接和主题引用 |
| site/garden-support.js、garden-thinking.js | 专题阅读、反馈、练习和主动保存 |
| site/garden-action.js、garden-lab.js | 真实计时与体验记录、实验与复盘。按既有预设结构扩充实验，维持已有条目的身份 |
| site/sync.js | 加密、冲突重试和知识流版本保留 |

计划数据保存在已有任务文档的保留键 @plans-v2；已安排任务保存在相应日期，SOP 实例保存步骤快照。未使用新功能的旧记录可以继续读取。版本回滚使用 GitHub 的 revert 再运行原 Pages 工作流，保留浏览器站点数据。回退到旧界面后，旧代码可能无法展示新版字段；先从花园导出成长记录，避免用旧设备改写新版计划。

## 验证范围与内容边界

已检查静态资源、五个页面的内联脚本、全部 JavaScript 语法；模型测试覆盖任务排期与双向完成、SOP 去重和月末、探索计分、暂停恢复、行动计时和实验生命周期。桌面 Chrome 已验证知识流阅读/编辑切换、标题快捷输入、缩进、表格及富文本粘贴、刷新后恢复。两份离线笔记冲突、独立计划合并、含大图的笔记加解密往返经过本地测试。

真实手机及两个真实账号之间的云端隔离、跨设备同步尚待端到端验收。请勿将本地加解密测试视作真实云端验收。心理支持内容为原创科普与虚构示例，题库未经心理测量验证及独立专业审校。更大的内容库、完整看板日历与甘特图属于后续扩展。
