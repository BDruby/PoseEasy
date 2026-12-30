# PoseEasy Atelier

下一代 AI 姿势与角色参考工坊，整合 `ai-pose-gallery-zh` 公开索引（7,162+ 条参考资产）并带来全套交互式升级：

## 核心亮点

- **零遮挡杂志级双主题界面**：`Atelier Paper`（暖纸浅色）与 `Studio Darkroom`（暗房深色），采用 `Instrument Serif` + `Noto Serif SC` + `DM Sans` + `JetBrains Mono` 字体体系。
- **素体白模 ⇄ Depth 实时滑块对比**：姿势卡片与全屏灯箱内置原生无障碍擦除对比滑块（白模 / 深度图 / 并排对比 4 种视图），并支持鼠标横向扫过卡片瞬切 5 视角。
- **Three.js 3D 交互式素体人偶工坊**：内置 10 组预设动作、5 种体型比例、24mm–135mm 镜头焦段、主光方位角、FK 骨骼微调与左右镜像；支持实时切换 **Clay 白模 / Depth 深度 / Normal 法线 / OpenPose 骨骼** 四通道并一键拍入配方槽或导出 PNG。
- **五套模板可视化拼板 & 四格式 Prompt 编译器**：内置经典三联 / 杂志竖版 / 电影横幅 / ControlNet 四格 / 极简无字拼板（同源代理防 Canvas 跨域污染）；同步编译 **中文自然语言 / English / Danbooru Tags / JSON Spec**。
- **智能 51 款发型分组与色调筛选**：人像库默认按发型家族去重聚合；服装库与角色卡支持按 10 种主色调一键筛选。
- **在线 Remote MCP 实时调试台**：浏览器内直接调用 `https://ai-pose-gallery.anhao.app/mcp` 实测 8 个只读工具并预览返回缩略图，附 Codex / Claude Code / Antigravity / Cursor / WorkBuddy / cURL 一键配置。
- **全局 `⌘K` 检索、收藏夹、命名配方 & 分享链接**：所有收藏、配方与可选生图历史（IndexedDB）保存在浏览器本地，支持 `#recipe=` URL 分享。

## 本地运行

```bash
npm install
npm run dev
```

默认运行在 `http://localhost:5173`。

## 数据来源与声明

本应用通过公开只读接口与外链实时索引参考资产，不重新分发原始图包，版权归各自原作者所有：
- **ギア (`@giaaibusi`)**：素体白模、Depth 深度图、写实与动漫服装、CC0 1.0 人像
- **たき AI (`@taki_auto` · CharaDB)**：二次元服装元数据与外链
- **Shisei (`wquguru`)**：中国历代服装 CC0 参考
- **Anhao (`@anhao_ai` · `ai-pose-gallery-zh`)**：中文索引、1,000 张原创角色设定卡与公开 Remote MCP 服务

仅供个人学习、人体结构研究与合法艺术创作使用。默认开启 SFW 安全模式，未满 18 周岁请勿解锁。
