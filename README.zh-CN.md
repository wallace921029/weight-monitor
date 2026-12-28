<p align="center">
  <img src="public/logo.png" width="128" alt="轻屿 LOGO">
</p>

<h1 align="center">轻屿</h1>

<p align="center">一个清新可爱、可自行部署的多人体重记录应用，还能让 AI Agent 通过 MCP 帮你记体重。</p>

<p align="center"><a href="README.md">English</a> | 简体中文</p>

## 界面预览

<table>
  <tr>
    <th width="25%">体重记录</th>
    <th width="25%">BMI 与热量</th>
    <th width="25%">广场</th>
    <th width="25%">BMI 分布（深色）</th>
  </tr>
  <tr>
    <td><img src="docs/screenshots/zh/log.webp" alt="体重记录"></td>
    <td><img src="docs/screenshots/zh/bmi.webp" alt="BMI 与热量"></td>
    <td><img src="docs/screenshots/zh/plaza.webp" alt="广场"></td>
    <td><img src="docs/screenshots/zh/distribution-dark.webp" alt="BMI 分布（深色）"></td>
  </tr>
</table>

<p align="center"><sub>图中昵称和数据均为虚构的演示数据。</sub></p>

## 功能

- **体重记录**：每天一条，查看趋势曲线、近 7 天、近 30 天和累计变化，全部历史记录单独一页。
- **BMI**：按中国成人标准 WS/T 428-2013 分级（偏瘦 <18.5、正常 18.5–23.9、超重 24–27.9、肥胖 ≥28，男女相同），提示距离下一个目标还差多少，最终目标是健康区间中值 BMI 21.2。比上次更接近目标时有撒花庆祝。
- **热量参考**：根据性别、年龄、身高和最新体重，按 Mifflin-St Jeor 公式估算基础代谢；选择活动量后显示每日总消耗，并按 BMI 给出摄入建议范围：超重时为总消耗的 70–80%，参照《成人肥胖食养指南（2024 年版）》，下限为男 1500、女 1200 kcal（基础代谢更低时以基础代谢为准）；偏瘦时为 110–120%；正常范围内向 BMI 21.2 小幅调整，不低于基础代谢。减重时会显示理论上每周可减的重量。仅适用于成年人，且只有自己可见。
- **广场**：成员之间按累计、比例、近 30 天或 BMI 排名，只展示昵称、当前体重、BMI 和变化量，不展示历史记录。BMI 标签页展示大家在四个分级中的分布：20 人以内每人一个头像，超过 20 人改为柱状图。各排名只列出前 20 名和自己；BMI 排名中离 21.2 越近越靠前。
- **多用户**：邮箱注册，管理员通过邀请码和邀请链接控制谁能加入。
- **AI 接入**：内置 MCP 服务端。
- **界面**：移动端优先，液态玻璃导航，深浅色默认跟随系统、也可手动固定，三套配色（青柠、活力绿、能量橙）。
- **多语言**：中文和英文，默认跟随系统，可在「我的」→「设置」或登录页切换。错误提示和 MCP 工具说明按请求的 `Accept-Language` 返回。

## 添加到手机桌面

部署后用手机打开网站，即可像应用一样全屏使用：

- **iPhone / iPad**：在 Safari 里点“分享”→“添加到主屏幕”。
- **Android**：在 Chrome 菜单里点“安装应用”或“添加到主屏幕”。需要通过 HTTPS 访问，否则只能生成浏览器快捷方式。

桌面图标下的名称跟随添加时的界面语言。应用需要联网访问服务器，不支持离线使用。

## Docker 部署

需要 Docker 和 Compose。在项目目录执行：

```bash
docker compose up -d
```

打开 `http://服务器地址:8080`，**立即注册第一个账号**：它是管理员，且不需要邀请码。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `WEB_PORT` | `8080` | 对外端口 |
| `TZ` | `Asia/Shanghai` | 时区，决定哪一天是「今天」 |

变量可以写在项目目录的 `.env` 文件里，或临时指定：`WEB_PORT=80 docker compose up -d`。

- **更新**：拉取新代码后执行 `docker compose up -d --build`。
- **停止**：`docker compose down`。数据保存在 `qingyu_data` 卷里，会保留；加 `-v` 会**删除数据**。
- **备份**：`docker compose stop api && docker compose cp api:/data/weight.db ./weight-backup.db && docker compose start api`
- **HTTPS**：公网部署请在前面放一层 HTTPS 反向代理（需传递 `X-Forwarded-Proto`）。纯 HTTP 下密码是明文传输的，浏览器也不允许「复制」按钮写剪贴板。经过这层代理后，登录限流按代理的 IP 计算（全站共享）。

### 迁移开发环境的数据

想把本地开发时的数据带到容器里，先停掉开发服务器和 `api` 容器，再执行下面的命令。它会**覆盖**容器里现有的数据。

```bash
docker compose build
docker compose run --rm --no-deps --user root -v "$PWD/backend/data:/from:ro" api \
  sh -c "cp /from/weight.db /data/ && chown node:node /data/weight.db"
docker compose up -d
```

## 本地开发

需要 Node.js 24 或更高版本，脚本还依赖 `lsof`。

```bash
./scripts/dev.sh
```

脚本会按需安装依赖并启动前后端。端口被占用时会先结束占用进程，`Ctrl+C` 停止。

| 服务 | 地址 |
| --- | --- |
| 前端 | http://localhost:23092 |
| 后端 | http://127.0.0.1:30806 |

前端开发服务器会把 `/api` 代理到后端。也可以分别用 `npm run dev:server` 和 `npm run dev` 启动。

检查与构建：

```bash
npm run lint
npm run build

npm run typecheck --prefix backend
npm test --prefix backend
```

## 使用规则

### 记录

网页和 MCP 一致，由后端执行：

- 只能记录、修改、删除**今天、昨天、前天**的数据，更早的数据已锁定，也不能补录。
- 不能记录未来日期。
- 「今天」按服务器时区计算。浏览器时区比服务器早时，跨日前后可能被提示为未来日期。

### 账号

- **第一个注册的账号是管理员**。单用户版本遗留的体重和身高会归到这个账号。
- 管理员在「我的」页面管理邀请码：可重复使用、可重新生成，也可以关闭邀请码要求或整个关闭注册。
- 「复制邀请链接」得到 `<当前访问地址>/?invite=<邀请码>`，打开后直接进入注册页并填好邀请码。
- 邮箱仅用作登录名，不做邮件验证，也不会展示给其他人；昵称全站唯一。
- 暂不支持修改或找回密码。

## AI 助手接入（MCP）

端点为 `/api/mcp`（Streamable HTTP，无状态，兼容 2025 与 2026-07-28 两版协议）。

在「我的」页面生成访问令牌，把页面给出的配置填进 Agent。通用格式如下，不同客户端的字段名可能略有差异：

```json
{
  "mcpServers": {
    "qingyu": {
      "type": "http",
      "url": "http://localhost:23092/api/mcp",
      "headers": {
        "Authorization": "Bearer wm_...",
        "Accept-Language": "zh"
      }
    }
  }
}
```

| 工具 | 参数 | 说明 |
| --- | --- | --- |
| `get_weights` | `days`（默认 30） | 体重记录、身高、当前 BMI、估算的热量消耗和摄入建议 |
| `save_weight` | `weight`，`date`（默认今天） | 记录或覆盖体重，限最近 3 天 |
| `get_plaza` | 无 | 广场数据 |

- Agent 不能删除记录。
- 每人一个令牌，只显示一次；重新生成或停用后旧令牌立即失效。退出登录不影响令牌。
- 令牌只能访问 `/api/mcp`，不能调用其他接口。服务端只保存它的哈希。
- 开发环境只监听本机。其他机器上的 Agent 要访问，需要先部署到服务器。

## 技术栈

- **前端**：React 19、TypeScript、Vite、Tailwind CSS v4、shadcn/ui、Recharts、Motion
- **后端**：Fastify、TypeScript、SQLite（Node 内置的 `node:sqlite`）
- **部署**：Docker Compose、Nginx

```text
src/              前端
backend/src/      后端与 MCP 服务
src/lib/i18n/     界面文案（zh.ts、en.ts）
backend/test/     后端测试
docs/screenshots/ README 里的截图
scripts/dev.sh    本地开发启动脚本
docker-compose.yml、Dockerfile、nginx.conf    部署
```

## 数据与安全

本地开发的数据保存在 `backend/data/weight.db`，备份时请先停止后端，再复制该文件。该目录不会提交到 Git，也不会打进镜像。

后端环境变量：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `30806` | 修改后需同步 `vite.config.ts` 和 `scripts/dev.sh` |
| `HOST` | `127.0.0.1` | 监听地址 |
| `DB_PATH` | `backend/data/weight.db` | 数据库文件 |
| `TRUST_PROXY` | 关闭 | 在反向代理之后时设为 `true` |

会话保存在 HttpOnly Cookie 中，有效期 30 天；密码经 scrypt 加盐哈希后存储。登录和注册接口每分钟限 30 次（经 Vite 代理时为全站共享）。公网部署请务必使用 HTTPS。

## 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/auth/config` | 是否需要初始化、是否开放注册、是否需要邀请码 |
| `POST` | `/api/auth/register` | `{ "email", "password", "inviteCode" }` |
| `POST` | `/api/auth/login` | `{ "email", "password" }` |
| `POST` | `/api/auth/logout` | 退出登录 |
| `GET` | `/api/auth/me` | 当前用户 |
| `PUT` | `/api/account` | `{ "nickname", "gender": "male" \| "female", "birthday": "YYYY-MM-DD" }`，完善资料前其他数据接口返回 403 |
| `GET` `PATCH` | `/api/admin/settings` | 管理员：注册设置 |
| `POST` | `/api/admin/invite-code` | 管理员：重新生成邀请码 |
| `GET` | `/api/plaza?today=YYYY-MM-DD` | 广场数据 |
| `GET` | `/api/profile` | 返回 `{ "height": 170, "activity": "light" }`，未填写的项为 `null` |
| `PUT` | `/api/profile` | 保存 `height`（cm，范围 50–250）和（或）`activity`（`sedentary`、`light`、`moderate`、`high`） |
| `GET` | `/api/weights` | 按日期升序返回当前用户的记录 |
| `PUT` | `/api/weights/:date` | 新增或覆盖某天的记录 `{ "weight": 65.5 }`，超出记录规则返回 403 |
| `DELETE` | `/api/weights/:date` | 删除某天的记录，超出记录规则返回 403 |
| `GET` `POST` `DELETE` | `/api/mcp-token` | 查询是否已启用、生成、停用 MCP 访问令牌 |
| `POST` | `/api/mcp` | MCP 端点，使用 `Authorization: Bearer <令牌>` |

除 `/api/auth/*` 和 `/api/mcp` 外都需要登录。日期格式为 `YYYY-MM-DD`，体重单位为 kg，范围 20–500。
