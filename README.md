# 无限回廊 · Infinity Gallery

个人微缩模型馆藏与涂装作品网站。网页、样式、脚本、数据和图片由 GitHub Pages 从仓库根目录静态提供。

## 本地预览与部署

使用 Node.js 20 或更高版本。无需安装 npm 依赖。

```sh
node scripts/serve.mjs
node scripts/maintain.mjs check
```

在浏览器打开 [本地预览](http://127.0.0.1:8000/)。可在服务命令末尾指定其他端口。站点的 JSON 数据通过 HTTP 读取，直接双击仓库里的 `index.html` 会触发浏览器的文件访问限制。编辑器下载的独立 HTML 可以双击打开并在离线状态下使用。

部署时保持 GitHub Pages 的发布来源为正式分支根目录。所有资源路径都以页面或样式表为基准，支持项目站点子路径。提交数据更新前先运行检查，并在预览里打开相关卡片、详情和涂装照片。

## 目录

| 路径 | 用途 |
| --- | --- |
| `index.html` | 页面、导航和对话框结构 |
| `css/main.css` | 原有样式、动效和响应式规则 |
| `js/app.js` | 数据加载、导航、馆藏筛选、画廊与详情 |
| `js/editor.js`、`js/export.js` | 作品编辑、照片转换和独立 HTML 导出 |
| `data/collection.json` | 馆藏记录和检索词 |
| `data/works.json` | 涂装记录及馆藏关联 |
| `data/categories.json` | 展厅分类及筛选标签 |
| `assets/images/collection/` | 馆藏主图及可选的 `thumbs/` 缩略图 |
| `assets/images/gallery/` | 涂装主图与其他角度照片 |
| `assets/images/ui/`、`assets/fonts/` | 界面图片和字体 |
| `scripts/` | 本地预览、数据检查及旧版或导出作品导入 |

## 新增馆藏

将图片放到 `assets/images/collection/`，在 `data/collection.json` 的数组中加入记录。数组顺序就是馆藏展示顺序。`room` 使用 `data/categories.json` 中的实际展厅键。`searchText` 用小写，加入模型别名、系列及中英文关键词，英文标点使用普通单引号和连字符。

```json
{
  "id": "M037",
  "room": "fantasy",
  "series": "西格玛时代",
  "name": "示例模型",
  "english": "Example Miniature",
  "searchText": "示例模型 example miniature 西格玛时代 warhammer",
  "image": "assets/images/collection/m037-example-miniature.webp",
  "progress": "部分已涂"
}
```

`english`、`progress` 与 `thumbnail` 可省略。为较大的主图提供 `thumbnail` 时，使用同名 WebP 放在 `assets/images/collection/thumbs/`，保持原比例，仅在文件明显更小时使用。馆藏详情始终打开原图。

## 新增涂装作品

把主图和可选的其他角度照片放到 `assets/images/gallery/`，在 `data/works.json` 的数组中添加记录。有照片的作品优先，并保持各组的原有顺序。`status` 使用 `涂装中` 或 `已完成`。`collectionId` 可省略，填写时须与对应的馆藏 `id` 完全一致。`photoNotes` 可省略，第一项对应主图，其后与附图顺序一致，空字符串可跳过单张照片的备注。暂未拍摄的作品可省略 `image` 与附图。

```json
{
  "id": "w-example-miniature",
  "name": "示例模型",
  "status": "已完成",
  "collectionId": "M037",
  "image": "assets/images/gallery/w-example-miniature.webp",
  "additionalImages": ["assets/images/gallery/w-example-miniature-angle-2.webp"],
  "photoNotes": ["正面", "背面"]
}
```

有 Games Workshop 官方中文名的作品可用中文填写 `name`，并用可选的 `english` 保存英文原名。涂装卡片用主图和同一照片的柔化背景构成横幅，点击详情可浏览未裁切的照片。主体留白过多时可用可选的 `coverZoom`（1 至 1.25）微调列表封面，并检查模型和底座是否完整。替换主图会重置之前的封面缩放。

也可以使用网页的「添加作品照片」编辑或新增作品。编辑器会按原比例把上传照片缩小到最长边不超过 1500 像素，并生成 WebP（按浏览器实际编码输出）。点击「下载更新版」后，当前页面和下载的独立 HTML 会包含此次修改。要将它发布到仓库，先从旧版单文件或编辑器的下载文件中列出作品，再按 ID 预览和导入。

```sh
node scripts/maintain.mjs list-works "路径/无限回廊.html"
node scripts/maintain.mjs import-work "路径/无限回廊.html" w-example-miniature
node scripts/maintain.mjs import-work "路径/无限回廊.html" w-example-miniature --write
node scripts/maintain.mjs check
```

导入按 ID 新增或更新一件作品，提取内嵌照片并复用字节相同的已有资源。检查会验证新记录的馆藏关联。需要补上关联时，可在导入后编辑 `collectionId`；若来源已包含关联，须先确认对应馆藏已存在。之后一并提交数据文件与相关图片。

## 图片与保存约定

文件名使用小写 ASCII、数字和连字符。馆藏采用 `m037-example-miniature.webp`，涂装采用 `w-example-miniature.webp`，其他角度追加 `-angle-2` 等。优先使用 WebP，必要时保留 PNG、JPEG 或 AVIF。内容相同的图片直接复用已有相对路径。仅替换为不同内容且需要保留旧链接时，可以使用含内容摘要的新文件名。

网站依靠下载的独立 HTML 保存浏览器编辑结果。原站历史提交没有 Web Storage 或 IndexedDB 记录格式。已有独立 HTML 仍可离线打开，其中的作品也可用上述命令迁回数据文件。独立 HTML 内含全尺寸图片、字体、样式、脚本和数据，适合作离线副本，请保存在站点源码之外。
