# 无限回廊维护说明

保持现有页面、交互和视觉风格。站点是 GitHub Pages 根目录发布的静态网页，使用原生 HTML、CSS、JavaScript 和 JSON。

## 从最小范围开始

- 更新馆藏时先读 `data/collection.json` 的相关记录；需要分类键时读 `data/categories.json`。
- 更新涂装时先读 `data/works.json`。只有验证关联 ID 时才查对应馆藏记录。
- 新增记录的示例和导入命令在 `README.md`。添加数据和图片通常只涉及对应 JSON 和图片文件。
- 旧提交和离线导出可能包含数 MB 的内嵌图片。通过本地脚本解析，不在日志中展开资源内容。

## 数据与资源

- 保留现有 ID、字段、数组顺序和关联。馆藏 ID 使用 `M` 加三位数字，涂装建议采用 `w-描述`，同时兼容旧编辑器生成的数字 ID。
- 馆藏使用 `id`、`room`、`series`、`name`、`searchText`、`image`，可另有 `english`、`progress`、`thumbnail`、`additionalImages`、`photoNotes`。作品使用 `id`、`name`、`status`，按需要添加照片字段及 `collectionId`。分类 JSON 顶层键是路由使用的展厅 ID，`all` 用于馆藏总览。
- 图片路径相对于网站根页面。馆藏与作品分别使用 `assets/images/collection/` 和 `assets/images/gallery/`。文件名使用小写 ASCII、连字符和稳定 ID，附图用 `-angle-N`。重复照片复用同一路径。
- 源文件引用二进制资源。Base64 只用于在浏览器内生成离线文件；勿将导出的 HTML 提交到仓库。

## 代码与验证

- `js/app.js` 负责数据、路由、筛选、作品列表和详情。编辑器事件放在 `js/editor.js`，离线打包放在 `js/export.js`。
- 使用双引号、两空格缩进及相对路径。站点脚本也会内联到离线文件，保持脚本可在 `file:` 下使用；增加 CSS 或脚本入口时验证独立 HTML 从离线状态打开和再次导出。
- 运行 `node scripts/maintain.mjs check` 并用 `node scripts/serve.mjs` 预览相关页面。涉及交互时检查桌面和移动端；涉及图片或数据结构时核对数量、ID、关联及照片顺序。
