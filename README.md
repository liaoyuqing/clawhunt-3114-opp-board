# WB-OPP-BOARD · 商机看板可点击原型

员工工作台「商机看板」页（`/opportunities`）的高保真可点击原型：六阶段列、商机卡片、HTML5 拖拽流转、
关闭原因/撮合结果弹框、禁止拖回、保存失败回弹，以及加载/报错/空看板等状态画板。

全部数据为虚构样例（20 张商机、4 名员工、11 家虚构企业），不含任何真实企业名、金额或个人信息；
不引用外部 CDN、字体与图片，头像用姓名首字色块生成，离线可直接打开构建产物。

## 技术栈

| 层 | 选型 |
| --- | --- |
| 视图 | React 18.3.1 + TypeScript 5.6（strict） |
| 构建 | Vite 7.1.12 |
| 单测 | Vitest 3.2.4 + jsdom + @testing-library/react |
| 端到端 | Playwright 1.65.2（Chromium，1440×900，deviceScaleFactor 1.5） |
| 样式 | 手写 CSS（`src/index.css`，无 UI 库） |

## 运行

```bash
npm ci          # 安装依赖
npm run dev     # 开发服务器 http://127.0.0.1:4414
npm run build   # 类型检查 + 生产构建到 dist/
npm run preview # 预览构建产物 http://127.0.0.1:4415
```

## 测试

```bash
npm run typecheck   # tsc -b
npm test            # 34 条单测（停留天数、列计数、筛选、视图、关闭必选、禁止拖回、失败回弹）
npm run test:e2e    # 10 条 Playwright 用例（真实鼠标拖拽 + 截图 + 生成 ac-states.log）
npm run negative    # 失败长相：故意改错两条规则，确认单测会红
```

端到端用例跑的是 `vite preview` 的生产构建产物（端口 4416，由 `playwright.config.ts` 的 `webServer` 自动
构建并拉起），避免 Windows 上 Vite 文件监听的 EBUSY 干扰，同时保证证据对应真正交付的 dist。

## 目录

```
src/
  App.tsx                 看板状态机：卡片、筛选、视图、弹框、toast、演示开关
  components/Board.tsx    六列看板与拖放目标（dragover 高亮、drop 派发）
  components/OppCard.tsx  商机卡片（draggable、停留天数、已关闭锁标）
  components/Dialogs.tsx  关闭原因弹框 / 撮合结果弹框
  components/Toolbar.tsx  负责员工、需求类型、只看我的、清除筛选、看板/列表切换
  components/ListView.tsx 列表视图（20 行，超期标注）
  components/DemoBar.tsx  顶部演示条：模拟保存失败、加载、报错、空看板、重置
  components/StateScreens.tsx 骨架屏 / 错误态 / 空看板
  lib/board.ts            纯函数：停留天数、列计数、筛选、关闭/撮合校验、拖拽判定
  lib/flow.ts             planDrop：一次拖拽的完整决策（含保存失败回弹）
  data/seed.ts            20 张虚构商机 + 4 名员工
tests/                    34 条 Vitest 单测
e2e/                      Playwright 用例、拖拽 helper、AC 状态测量
docs/screenshots/         19 张验收截图（01-… 顺序）
docs/evidence/            typecheck / unit / build / e2e / negative / ac-states 日志
docs/interaction.md       交互说明与规则矩阵
```

## 数据与演示时钟

- 六阶段：需求登记 → 匹配中 → 已引荐 → 洽谈中 → 撮合成功 / 已关闭（唯一终态）。
- 需求类型：融资、采购、合作、人才、场地；价值等级：高/中/低（不展示金额）。
- 停留天数 = 演示当天 `2026-12-11` 与卡片进入当前阶段日期的自然日差；**> 14 天**才标红，14 天整不标红。
- 初始分布：需求登记 5、匹配中 4、已引荐 4、洽谈中 3、撮合成功 2、已关闭 2（共 20 张，其中 6 张超期）。
- 边界样例：`OPP-2384` 停留 14 天（不红）、`OPP-2394` 停留 13 天（不红）。

## 演示条与 URL 参数

顶部深色演示条（仅原型使用）提供 5 个开关：`模拟保存失败`、`加载`、`报错`、`空看板`、`重置`。
也可用 URL 直接进入某个状态：`/?state=loading`、`/?state=error`、`/?state=empty`、`/?view=list`、`/?fail=1`。

根节点 `data-last-drop` 会记录最近一次拖拽结果（`ok` / `failed` / `blocked` / `none`），便于自动化断言。

## 截图

| 文件 | 内容 |
| --- | --- |
| `docs/screenshots/01-board-overview.png` | 看板总览（六列、列头计数、20 张卡） |
| `docs/screenshots/02-column-counts.png` | 列头数量统计特写 |
| `docs/screenshots/03-stale-red-days.png` | 匹配中列：红色停留天数 |
| `docs/screenshots/04-card-anatomy.png` | 单卡字段特写（17 天标红） |
| `docs/screenshots/05-close-dialog.png` | 关闭原因弹框（4 个原因） |
| `docs/screenshots/06-close-dialog-required.png` | 未选原因点确认的必填提示 |
| `docs/screenshots/07-close-dialog-selected.png` | 选中「无合适资源」 |
| `docs/screenshots/08-close-result.png` | 关闭后卡片落入已关闭列 |
| `docs/screenshots/09-match-dialog.png` | 撮合结果弹框（5 种成功形式 + 日期） |
| `docs/screenshots/10-match-result.png` | 撮合成功后的结果标签 |
| `docs/screenshots/11-closed-drag-forbidden.png` | 已关闭拖回：禁止提示 toast |
| `docs/screenshots/12-save-failure-rollback.png` | 保存失败：卡片回弹 + 错误提示 |
| `docs/screenshots/13-filter-owner.png` | 按负责员工筛选 |
| `docs/screenshots/14-filter-type.png` | 按需求类型筛选 |
| `docs/screenshots/15-only-mine-empty-column.png` | 只看我的 + 已关闭列空占位 |
| `docs/screenshots/16-list-view.png` | 列表视图（20 行，超期标注） |
| `docs/screenshots/17-loading.png` | 加载骨架屏 |
| `docs/screenshots/18-error.png` | 报错态 |
| `docs/screenshots/19-empty-board.png` | 空看板 |

## 证据日志

`docs/evidence/` 下每份日志首行是实际命令，末行是 `EXIT=0`：

- `typecheck.log`：`npx tsc -b --pretty false`
- `unit.log`：`npx vitest run --reporter=verbose`（34 passed）
- `build.log`：`npm run build`
- `e2e.log`：`npx playwright test --reporter=list`（10 passed）
- `negative.log`：`node scripts/negative-check.mjs`（2 个变异均被测试抓住）
- `ac-states.log`：验收状态机器行（AC 编号 / 状态项 / 期望 / 实测 / 证据文件）

## 已知边界

- 纯前端原型：拖拽结果只存在内存，刷新或点「重置」即回到 20 张初始样例；没有后端与登录。
- 保存失败由演示开关模拟（`simulateFail`），不涉及真实网络请求。
- 键盘可 Tab 聚焦卡片，但换列仍依赖鼠标拖拽（HTML5 drag&drop 的键盘替代未实现）。
- 单页原型仅覆盖「商机看板」一页，左侧导航其余入口为静态占位。
