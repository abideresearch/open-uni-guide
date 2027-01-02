# 开放课典 · OpenCanon

**[正式学习网站](https://open-uni-guide.pages.dev/) · [English](https://open-uni-guide.pages.dev/#lang=en) · [30 天思辨微冲刺](https://open-uni-guide.pages.dev/#sprint=sprint-thinking) · [反馈访问状态](https://github.com/abideresearch/open-uni-guide/issues/new)**

> 那些曾经只有少数人能够走进的课堂，今天，你也可以坐下来听一听。  
> Fifty world-class university courses, verified for independent self-learners.

OpenCanon v2.0.0 将原目录收窄提纯为 **50 门核验的世界名校免费公开课与开源教材**（涵盖计算机科学、人工智能与数据、数学、自然科学、经济心理社会、人文哲学艺术、逻辑与学术写作 7 大赛道），零付费墙、零登录、零外部静态资源依赖，内置双轨学法、15 分钟最小启动任务、防幻觉 AI 伴学包与前端 Canvas 竖版分享卡。

## 目录结构

```text
├── index.html               # 根目录发布入口（与 dist/index.html 同步）
├── config/site.json         # 品牌名与双域名唯一配置源
├── data/
│   ├── canon.json           # 50 门核心课典（双轨学法、诚实劝退、AI 伴学包、术语词包）
│   ├── tracks.json          # 7 大学科赛道 + 4 套 30 天微冲刺课单
│   ├── toolkit.json         # 现代名校自学工具箱（国内/海外分流指引）
│   └── archive_pool.json    # V1 归档备查条目（不发布至首页）
├── src/
│   ├── template.html        # 页面模板（纸感视觉与内联 SVG）
│   ├── styles.css
│   └── app.js               # 独立课程抽屉、状态持久化、Markdown 导出、Canvas 分享卡
├── scripts/
│   ├── build.mjs            # 一键编译 index.html / dist/index.html / dist/global.html
│   └── check.mjs            # 零依赖数据、语法、外链与品牌隔离校验器
└── dist/
    ├── index.html           # 国内主力站单文件（默认中文）
    └── global.html          # 海外 / Google AI Studio 品牌版单文件（默认英文）
```

## 构建与校验

需 Node.js 20+，无需安装任何 npm 依赖：

```bash
node scripts/build.mjs
node scripts/check.mjs
```

## 双轨域名部署

- **正式学习网站**：通过 Cloudflare Pages 发布 `dist/index.html` 至 `opencanon.pages.dev`（并同步兼容 `open-uni-guide.pages.dev`；后续绑定独立自定义域名只需修改 `config/site.json` 重编）。
- **Google 品牌首页 / 海外入口**：可将 `dist/global.html` 直接发布至 Google AI Studio（`opencanon.ai.studio`）。
