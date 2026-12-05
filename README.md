# 学习地图（mindmap-app）

导入 JSON，把每个学习主题变成可展开、可拖动的知识脑图。纯前端、本地优先，可安装为 PWA、离线使用。

```bash
npm install
npm run dev        # 开发：http://localhost:5173
npm test           # 单元测试（导入校验、布局、换边规则、Markdown 导出）
npm run build      # 类型检查 + 打包到 dist/
npm run preview    # 预览打包结果（含 Service Worker）
```

`dist/` 是纯静态文件，资源使用相对路径，可以直接放到任意静态托管（GitHub Pages、Netlify、Vercel、Cloudflare Pages、自己的 Nginx），放在域名根目录或子目录都可以。PWA 需要 HTTPS（`localhost` 除外）。

## 目录

| 路径 | 作用 |
| --- | --- |
| `src/types.ts` | 数据类型：`MindNode`、`Topic`、`TopicDocument` |
| `src/data/sample.ts`、`sample.en.ts` | 内置示例主题（网络安全学习地图，中 / 英两个版本，节点 id 一致） |
| `src/i18n.ts`、`src/locales/` | 多语言（中文 / English）：`t(key)`、静态 HTML 的 `data-i18n`、语言切换 |
| `src/graph/fonts.ts` | 字体栈与加载（Inter、JetBrains Mono 自托管；思源黑体从 jsDelivr 异步加载，不挡首屏，失败时退回系统字体） |
| `src/graph/exportImage.ts` | 右键「导出为图片」：以所选节点为根画成 PNG |
| `test-data/` | 手工导入测试文件：`*-ok-*.json` 应成功，`bad-*.json` 应被拒绝 |
| `src/model/topic.ts` | JSON 校验与规范化、限制、JSON 模板 |
| `src/model/jsonTree.ts` | 任意 JSON → 脑图树的转换（导入入口 `importDocument`） |
| `src/model/library.ts` | 主题库的 `localStorage` 读写 |
| `src/model/markdown.ts` | Markdown 导出 |
| `src/graph/layout.ts` | 纯函数布局、连线、重叠检测、换边规则 |
| `src/graph/graph.ts` | 画布：渲染、平移缩放、展开收起、拖动换边 |
| `src/ui/*.ts` | 菜单栏、侧边栏、提示条 |
| `src/app.ts` | 把主题库、画布、侧边栏和菜单连起来 |

## JSON 格式

```json
{
  "title": "Docker 入门",
  "intro": "容器基础",
  "sources": [{ "title": "Docs", "url": "https://docs.docker.com" }],
  "tree": {
    "title": "Docker",
    "children": [{ "title": "镜像", "children": [{ "title": "分层" }] }]
  }
}
```

**任意 JSON 也能导入**：不含 `tree` / `children` 的文件会被当作通用 JSON，像 JSON Crack 一样转成脑图：
- 对象的键 → 节点；嵌套的对象 / 数组 → 子节点；
- 字符串、数字、布尔、`null` 等普通属性 → 叶子节点：键作标题，值显示在节点下方；
- 数组元素 → 子节点，对象元素用 `title` / `name` / `label` 等字段（或名字里带 `name`、`code`、`id`、`event` 的字符串属性）当标题，没有则用 `[序号]`；
- 根节点标题取 `title` / `name` 字段，没有就用文件名；超出层级上限的部分以 JSON 文本保存在节点详情里。

节点数（2000）、文件大小（5MB）等限制照常生效。

节点字段：`title`（必填）、`detail`、`kicker`、`facts`、`color`、`children`；一级分支还可写 `side`（`left` / `right`）。菜单「文件 → 下载 JSON 模板」可以拿到完整样例。

## 复习（默写模式与周复习）

菜单「复习」把「先记忆、持续推进、每周复习、用空白纸主动回忆」的学习方法落到脑图上：

1. **学的时候**：在节点详情里给节点标「✓ 已掌握 / ✗ 薄弱」，节点右下角出现绿 / 红点。
2. **复习的时候**：「默写模式」遮住所有节点文字，你先在 A4 空白纸上默写，再点节点揭晓、对照、判定。想不起来的标红，补完后重默一遍标回绿。
3. **每周一次**：「本周复习」列出本周该复习的节点（薄弱的 + 距上次满一周的已掌握节点），一键进入只遮住这些节点的默写模式；连续 4 周后节点记为「已巩固」。

逻辑集中在 `src/model/review.ts`（纯函数，有单元测试），界面在 `src/ui/review.ts`，遮盖逻辑在 `src/graph/graph.ts` 的 recall 状态里。

## 数据存放

所有主题和一级分支的左右位置保存在浏览器的 `localStorage`（键 `mindmap.topics.v1`），展开状态、缩放位置和语言选择也在这里；复习记录在 `mindmap.review.v1`（不包含在导出的 JSON 里）。不同域名、不同浏览器之间互不相通，重要主题请用「导出为 JSON」备份。
