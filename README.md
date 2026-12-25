# 《SJTU今天的饭》 · 舌尖上的交大：算力归零自救指南

上海交通大学《计算与智能导论》短剧彩蛋网页平台（在线部署版）。输入你的口味需求、预算、时段或地标，五维可解释推荐算法会匹配闵行校区 **9 大就餐点、34 个真实口碑窗口**，并在 **交大闵行校区真实在线地图** 上直接显示完整路线。

## 核心功能

- **自然语言 + 多维筛选混合匹配**：支持否定词（如「不要辣」「不吃面」）、预算提取（「10块以内」）、地标识别（「包图」「电院」「李图」）、时段识别（「早八」「夜宵」）与校外支付识别（「微信/支付宝」）。
- **透明五维算法拆解**：每张推荐卡片可展开查看「语义菜品 / 口味辣度 / 时段场景 / 预算匹配 / 位置距离」五维得分与权重，方便课堂汇报演示。
- **交大闵行校区真实图寻（全地图视角不放大）**：
  - 默认加载 **高德实景图**（内置 `WGS-84 → GCJ-02` 坐标纠偏，图钉精准落在对应食堂大楼），支持一键切换 **OSM 地图** 和 **手绘校园图**（断网/CDN 不可用时自动降级到内置手绘 SVG）。
  - 锁定食堂后始终保持 **交大闵行校区全地图视角**，直接绘制出发地到目标食堂的动态虚线路线与步行/骑车时间估算。
  - 支持 **6 个预设地标** 与 **浏览器实时 GPS 定位**（仅在交大闵行校区范围内启用）。
- **短剧联动彩蛋**：内置短剧 3 道主角同款（二餐蛋堡、二餐咖喱蛋包饭、一餐烤鱼）、「大肥鱼」盲盒拍板弹窗、流动奶蛙立牌彩蛋，以及 **手机演示视图**。
- **一键分享链接**：支持 `?q=...&canteen=...&pick=...` URL 参数，复制链接发给同学打开即可直达当前推荐。

## 本地运行与测试

```bash
# 直接用浏览器打开 index.html，或用任意静态服务器预览：
npx serve .

# 运行核心算法与在线地图坐标单元测试（零依赖，仅需 Node.js）：
node recommender.test.js
```

## 上传到 GitHub 并开启 GitHub Pages（3 分钟上线）

1. 在 GitHub 上新建一个空仓库（例如 `sjtu-todays-menu`，建议选 Public）。
2. 在本项目目录下执行：

```bash
git init
git add .
git commit -m "feat: SJTU今天的饭 online version"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
git push -u origin main
```

3. 打开仓库的 **Settings → Pages**：
   - **Build and deployment → Source** 选择 **GitHub Actions**。
4. 等待约 30 秒，Actions 自动部署完成后即可访问：
   `https://<你的用户名>.github.io/<你的仓库名>/`

> 提示：项目所有资源均使用相对路径 `./`，完美兼容 GitHub Pages 子路径部署。

## 目录结构

- `index.html` — 主页面入口
- `styles.css` — 暖调米纸粉彩治愈风样式与 Leaflet 标记样式
- `data.js` — 闵行校区 9 大就餐点共 34 个口碑窗口数据
- `recommender.js` — 中文自然语言解析与五维加权推荐引擎
- `campus-map.js` — 内置手绘 SVG 交大校园地图（兜底图层）
- `online-map.js` — 真实 OSM WGS-84 坐标、GCJ-02 纠偏与 Leaflet 在线地图控制器
- `app.js` — 页面交互、GPS 定位与分享链接逻辑
- `recommender.test.js` — 20 项 Node.js 内置断言单元测试
- `.github/workflows/deploy-pages.yml` — GitHub Pages 自动部署工作流
- `assets/` — 大肥鱼与流动立牌本地素材
