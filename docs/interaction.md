# 商机看板 · 交互说明

页面：员工工作台 / 商机流转 / 商机看板（`WB-OPP-BOARD`，路由 `/opportunities`）
适用版本：本仓库 `src/` 全部实现，`docs/screenshots/` 为同版本实跑截图。
交付物：`site/index.html` 单文件静态产物（`file://` 直接打开、免安装）；真实录屏 `docs/recordings/close-reason-flow.mp4`（及 webm）；金额守卫在 `src/lib/money.ts`。

## 1. 页面结构

```
演示条（仅原型）      模拟保存失败 / 加载 / 报错 / 空看板 / 重置
顶栏                  品牌、面包屑、搜索、通知、当前员工
页头                  标题、统计（20 张 / 6 张超期 / 今日）、导出看板、新建商机
工具栏                负责员工 ▾   需求类型 ▾   [只看我的]   清除筛选   显示 n/20   看板|列表
看板                  6 列，列头 = 圆点 + 阶段名 + 数量徽标 + 提示（已关闭列显示「禁止拖出」锁标）
卡片                  编号 / 价值等级 / 标题 / 需求方 → 供给方（待匹配）/ 类型标签 / 状态标签 / 头像 + 负责人 / 停留天数
```

列头数量、工具栏 `显示 n / 20`、卡片停留天数都来自同一份 `cards` 状态，任何一次流转会同时刷新三处。

## 2. 拖拽流转规则

| 起点 ↓ / 落点 → | 需求登记 | 匹配中 | 已引荐 | 洽谈中 | 撮合成功 | 已关闭 |
| --- | --- | --- | --- | --- | --- | --- |
| 需求登记 / 匹配中 / 已引荐 / 洽谈中 / 撮合成功 | 允许 | 允许 | 允许 | 允许 | 允许（弹结果框） | 允许（弹原因框） |
| 已关闭 | 禁止 | 禁止 | 禁止 | 禁止 | 禁止 | 禁止 |

- **允许**：`drop` 直接落库，卡片换列、两列计数各自 ±1，右下角出现成功 toast「已移动到「XX」」，卡片有一次高亮闪烁。
- **同列拖放**：忽略，不产生任何状态变化。
- **已关闭**：唯一终态。卡片带锁标「不可拖出」，以 `data-draggable=false` 标记为不可拖出；DOM 仍保留 `draggable`
  属性是为了能收到 `dragstart` 并及时给出提示，处理函数第一行 `preventDefault()`，卡片不会离开原列；光标为
  `not-allowed`，拖动时立即弹出警告 toast「已关闭的商机不能拖回其他阶段」，根节点 `data-last-drop` 记为
  `blocked`。见 `docs/screenshots/11-closed-drag-forbidden.png`。
- 拖拽经过列时列背景高亮；指针在列内子元素之间移动不会闪烁（`dragleave` 用矩形包含判断，而非冒泡事件）。

拖拽实现为原生 HTML5 drag&drop（`draggable` + `dragstart/dragover/drop`），`dataTransfer` 写入卡片 id。
自动化测试用真实鼠标轨迹（`page.mouse`）复现，而不是合成事件。

## 3. 关闭商机（进入「已关闭」）

1. 卡片拖到「已关闭」列松手 → 弹出「关闭商机 · 请选择原因」，副标题写明「关闭后不可拖回其他阶段」。
2. 四个原因（单选）：**需求取消**（会员主动撤回需求）、**无合适资源**（池内无可匹配供给方）、
   **对方拒绝**（供给方明确表示不接）、**其他**（重复登记、无效线索等）。
3. 未选原因点「确认关闭」→ 不落库，弹框保留，底部提示变红「请先选择关闭原因」；选中后提示变「已选：XX」。
4. 确认后：卡片进入已关闭列，卡片上出现「关闭：XX」标签，已关闭列计数 +1，原列计数 -1，toast 提示已移动。
5. 「取消」或右上角 × 关闭弹框，卡片留在原列，不产生任何变更。

截图：`05-close-dialog.png`（4 个原因）、`06-close-dialog-required.png`（必填提示）、`07-close-dialog-selected.png`、`08-close-result.png`。

真实录屏 `docs/recordings/close-reason-flow.mp4`（30.32 s，同内容 webm）完整走完本流程：把 `OPP-2411` 从「需求登记」拖到
「已关闭」→ 弹框与 4 个原因可见 → 不选原因点确认被红字拦下且弹框仍在 → 选「无合适资源」→ 确认后卡片进入已关闭列
并带「关闭：无合适资源」标签，列头计数由 2 变 3。可先看 `docs/recordings/frames/` 的 6 张回看帧。

## 4. 撮合成功（进入「撮合成功」）

1. 拖到「撮合成功」松手 → 弹出「记录撮合结果」。
2. 成功形式 5 选 1：股权融资、采购签约、合作签约、人才入职、场地租赁。
3. 日期为原生 `date` 输入，默认演示当天 `2026-12-11`，格式 `YYYY-MM-DD`。
4. 两项缺一不可：缺任一项点确认 → 提示「请填写成功形式与日期」，不落库。
5. 确认后卡片带结果标签「合作签约 · 2026-12-11」，列计数与工具栏同步更新。

截图：`09-match-dialog.png`、`10-match-result.png`。

## 5. 保存失败回弹

- 打开演示条「模拟保存失败」后，顶部出现红色横幅说明，下一次拖拽不落库：
  卡片先跟随鼠标，松手后回弹到原列（`ROLLBACK_MS = 620ms` 的回弹动画），
  同时弹出错误 toast「保存失败，卡片已回到原阶段」，根节点 `data-last-drop=failed`。
- 回弹期间卡片带红边，计数不变；关掉开关后同一次拖拽即可成功，说明回弹不是死路。
- 截图：`12-save-failure-rollback.png`。

## 6. 筛选与视图

- **负责员工**：全部员工 / 我的商机 / 四名员工；**需求类型**：全部类型 / 融资 / 采购 / 合作 / 人才 / 场地。
- **只看我的**：与负责员工筛选叠加，只保留当前登录员工（陈可欣）名下商机。
- 有任一筛选生效时出现「筛选中 · 清除」按钮，一次清空全部条件。
- 筛选后列头数量、`显示 n / 20`、空列引导都按筛选结果重新计算：某列没有卡片时显示
  「该阶段暂无商机 / 把卡片拖到这里即可流转」的空态引导块（如「只看我的」时已关闭列为空）。
- **看板 / 列表**分段控件切换视图：列表以表格展示同样的 20 条数据（阶段、需求方、供给方、类型、价值、
  负责人、停留天数），超期行标注「n 天 · 超期」并标红。

截图：`13-filter-owner.png`、`14-filter-type.png`、`15-only-mine-empty-column.png`、`16-list-view.png`。

## 7. 状态画板

| 状态 | 触发 | 表现 |
| --- | --- | --- |
| 加载 | 演示条「加载」/ `?state=loading` | 六列骨架屏 + shimmer，容器 `aria-busy=true` |
| 报错 | 演示条「报错」/ `?state=error` | 错误码 `WB-OPP-BOARD-503`、重试与反馈按钮；重试回到加载再回看板 |
| 整板空态 | 演示条「空看板」/ `?state=empty` | 空看板插画 + 「新建商机」「从会员需求导入」 |
| 空列 | 筛选后该列无卡片 | 列内空态引导块，不影响其他列 |

截图：`17-loading.png`、`18-error.png`、`19-empty-board.png`。

## 8. 演示条与 URL 参数

演示条只用于评审与截图，不属于正式功能：`模拟保存失败`、`加载`、`报错`、`空看板`、`重置`
（重置恢复 20 张初始数据与默认筛选）。URL 参数 `?state=loading|error|empty`、`?view=list`、`?fail=1`
可在刷新后直接复现对应画板，便于截图与自动化。

## 9. 可访问性与已知边界

- 卡片是 `role="article"`、可 Tab 聚焦，`aria-label` 含标题与阶段；列 `aria-label` 含阶段名与数量；
  弹框为 `role="dialog" aria-modal="true"`。
- 颜色不是唯一信息载体：超期卡除红色数字外还有红点与红色左边框，列表视图另有「超期」文字。
- 已知边界：换列只支持鼠标拖拽，未实现键盘换列；数据存内存，刷新即重置；无后端、无登录、无真实保存请求。

## 10. 静态交付物：`site/index.html`

- `npm run build` 执行 `tsc -b && vite build`；`vite.config.ts` 设 `base: './'`、`build.outDir: 'site'`，并由
  `vite-plugin-singlefile` 把 JS 与 CSS 全部内联；产物只有一个 `site/index.html`（197,263 字节，SHA-256 `132F9938…EA2E9`）。
- 直接双击该文件即可在 Chrome / Edge 通过 `file://` 使用；无需安装依赖，无需启动服务器，无任何外部请求、字体或图片。
- `e2e/static-html.spec.ts` 用 `file://` 打开它，校验无 `/src/main.tsx`、无外部 `script src` / `link href`，真实拖拽
  `OPP-2411` 到已关闭并完成「未选被拦 → 选无合适资源 → 确认 → 标签与计数更新」，最后切到列表视图再切回；
  全程 `httpRequests=[]`、`pageErrors=[]`。日志见 `docs/evidence/e2e.log` 的 `[static-html]` 行（`bytes=197263 scriptTags=2 styleTags=1`）。
- 仓库直接提交 `site/`；`dist/`、`node_modules/`、`test-results/` 等不提交。

## 11. 本轮返修（r2）验证点

- **金额守卫（返修 #3）**：`src/data/seed.ts` 中 `OPP-2408` 改为「A 轮融资进行中，寻产业资本领投」、`OPP-2381` 改为
  「新材料产线扩产，寻长期资本支持」；`src/lib/money.ts` 的 `MONEY_PATTERN` 覆盖货币符号、数字 + 元 / 万 / 亿（含小数、
  千分位、空格）及中文数字 + 万 / 亿，不裸匹配单字「元」。「启元新材」「20 台」「1 名」「3 个月」「120 间」等不误报。
  卡片价值徽标只显示「价值 高 / 中 / 低」。单测新增 5 条；`e2e/ac-states.spec.ts` 扫描运行中全部 20 张卡片，
  机器行实测 `cards=20,titles=20,hits=0,byCardHasMoney=false`。
- **真实验证**：`npx tsc -b --pretty false` EXIT=0；`npx vitest run` 39 passed；`npm run build` EXIT=0（40 modules，built in 1.21s）；
  `npx playwright test --reporter=list` 11 passed (42.7s)，含 `file://` 直开用例；`npm run negative` 两个变异都被抓住，还原后 39 passed。
- **录屏证据（返修 #1）**：`docs/recordings/close-reason-flow.mp4` / `.webm` 由 `scripts/record-demo.mjs` 在 `file:// site/index.html`
  上录制；ffprobe 实测均 1440×1100、25 fps、758 帧、30.320000 s；webm 8,663,521 字节、mp4 1,538,033 字节。
  详情与 SHA-256 见 `docs/evidence/recording.log`，逐段字幕时间线见 `docs/evidence/recording-meta.json`。
