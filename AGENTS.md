# 无限回廊 · INFINITY 2.0 维护

这是 GitHub Pages 正式站。由 main 根目录发布。仅在用户授权时发布，改版前保留备份，提交后核对 Pages 部署和线上交互。公开仓库任何路径均不得放入个人库存、账单或私人笔记。

## 增量维护

1. 核对最新版本，阅读 README.md 与 _source/works.json，按 ID、模型名称和图片摘要查重。保持原始 ID、编号、关联字段、数组与照片顺序。不要把同件模型的场景照分成另一件作品。
2. 只纳入已完成模型，保留主图、地台和原构图。新图放在 assets/images/gallery/，每张图片增加匹配的 views 记录。区分 studio 实拍、scene 场景和 detail 真实特写。禁止公开购买、库存、私人笔记和定位数据。
3. 编号按确认的完工顺序分配。新增作品用当前最大编号加一，之后不随排序变化。完成时间支持 YYYY 或 YYYY-MM-DD。近似日期设置 approximate。无依据就留到年份，不根据提交日期猜测。
4. 基础信息只显示中英文名称与一行品牌、系列。编号保留。日期只上年表。不要恢复未涂模型、馆藏图鉴、品牌筛选或访客添加图片入口。首页精选独立编辑 _source/curation.json。
5. 修改源数据后运行 node scripts/maintain.mjs build 生成公开 JSON 和 WebP 缩略图。不要直接手改 data/works.json。提交前运行 node scripts/maintain.mjs check 和 node --test scripts/test-viewer.mjs。脚本保持原生 JavaScript、双引号、两空格缩进与相对路径。
6. 检查手机与电脑首页、作品长廊、年表、相邻作品链接、所有照片与触控操作。新增脚本、样式或字体时一并验证 scripts/offline.mjs 打包结果和再次保存。禁止把内嵌图片的离线版放入项目或部署目录。
7. 发布时只提交被授权的目标。预览与公开链接分别验收，不将预览成功当成正式上线。
修改脚本或样式时更新 index.html 的资源版本号，避免旧站缓存。数据结构变化时同步更新 js/app.js 的作品数据版本。
