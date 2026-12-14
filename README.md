# 无限回廊 · INFINITY 2.0

Echo 的微缩涂装作品集。使用静态 HTML、CSS、原生 JavaScript，不依赖外部图片服务。GitHub Pages 从 main 根目录发布。

## 正式站结构

- _source/works.json 保存维护用记录，延续 v1 的 ID、主图、附图、缩放参数与关联字段。首页按完工时间倒序每 8 秒轮换，手动切换后暂停。_source/curation.json 单独配置下方的精选作品。
- data/works.json 由脚本生成，使用字段白名单。访客端没有馆藏列表、购买记录或编辑器。
- js/app.js 管理导航、瀑布流、年表与照片切换。js/viewer.js 集中处理大图、键盘与手势。
- css/main.css 与 css/work.css 分开维护站点和展厅样式。字体使用 Noto Serif CJK 与 Cormorant Garamond 的子集，许可随文件提供。
- 首页 #home，作品 #works，年表 #timeline。作品链接示例为 #work/w-death-rider。照片序号从 1 开始，#work/w-death-rider/3 打开第三张图。
- 缩略图在 assets/images/thumbs/。通过图片内容摘要命名。原图仍按原路径打开。更换图片时先核对脚本报告的旧资源，明确无引用后再移出发布目录。

## 维护与验证

Node.js 20+，维护图片时使用 ImageMagick 7。运行网站无需安装依赖。

    node scripts/maintain.mjs build
    node scripts/maintain.mjs check
    node --test scripts/test-viewer.mjs
    node scripts/serve.mjs

普通本地预览地址为 http://127.0.0.1:8000/ 。在托管预览环境中使用环境提供的预览服务。生成便携 HTML 可运行 node scripts/offline.mjs ../infinity-offline.html 。导出文件可在浏览器内再次保存，包含作品照片和字体。不要上传到仓库。

## 新增作品

复制最接近的作品记录并使用新 ID。设置唯一正整数 number、完成时间 completed、展厅 room（fantasy 或 science）、brand、series 和作品中英文名。主图 image 必须为实拍，additionalImages 用来追加不同角度、场景和特写。views 依次对应主图及每张附图，写入 kind 和简短 label。图片引用从 assets/images/gallery/ 开始。避免用数组下标推算作品编号。

## 上线与回退

正式站从 main 根目录发布。改动前检查远端最新提交，保留回退版本。发布后检查工作流和线上首页、长廊、年表、详情与全部照片。需要回退时使用新提交恢复备份树，避免重写历史。2.0 发布前的备份分支为 backup/pre-infinity-2-20261214。
