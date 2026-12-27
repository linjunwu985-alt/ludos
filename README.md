<p align="center">
  <a href="https://linjunwu985-alt.github.io/ludos/">
    <img src="online.svg" alt="在线访问网站" height="56">
  </a>
</p>

# LUDOS · 玩法机制视觉图谱

**64 个玩法机制，64 张来自真实游戏的高清主视觉，一屏只讲一个。**

把 LUDOS 的 64 个玩法机制，做成 64 帧可以按层浏览的画面。首页只留 12 帧精选，一屏一个机制；想看全部，再打开索引按层级筛选；想深读，再点进任意一帧的完整拆解。正文仍是 AI 起草的初稿，每张画面来自对应游戏的官方商店素材。

- 在线网站：<https://linjunwu985-alt.github.io/ludos/>（进入 `/lexicon/`）
- 全部 64 个机制：<https://linjunwu985-alt.github.io/ludos/lexicon/browse/>
- 原始时间线：<https://linjunwu985-alt.github.io/ludos/timeline/>
- 源码仓库：<https://github.com/linjunwu985-alt/ludos>
- 设计语言参考：[LINJUN Blog](https://wulinjun007.github.io/linjun-blog/)（钴蓝极简、深空点阵地平线、编辑式大标题、胶囊按钮、描边字标）

![LUDOS 玩法机制视觉图谱首页](preview.jpg)

## 一屏一个机制

- **封面**：深空星场 + 点阵地平线主视觉（Canvas 2D 代码绘制），关键词轮换，两个行动入口。桌面端左侧有 14 格进度刻度，随滚动高亮当前帧。
- **精选 12 帧**：六个层级各选 2 个机制，共 12 屏。每屏只放编号、层级、标题、一句说明、出处游戏和一张 16:10 画面；卡片以 sticky 方式逐张叠放。
- **全部 64 帧**：`/lexicon/browse/` 按 L0–L5 六个层级排成画面索引，只保留画面、名字和出处游戏，支持中英文 / 游戏 / 类别搜索与层级筛选。
- **机制阅读页**：`/lexicon/<id>/` 首屏是机制名、一句问题与大幅画面，下面才是运作、参数、关系、榜单、演变、失效、验收、出处、代码。每页只讲一个机制。
- **时间线与知识页**：原 LUDOS 的 `/timeline/`、`/graph/`、`/charts/`、`/reactor/`、`/labs/`、`/resources/`、`/method/`、`/api/` 全部保留，可从导航和页脚进入。
- **搜索**：`⌘K` 或 `/` 打开命令面板，按名称、英文名、层级、类别、游戏和说明检索全部 64 个机制。
- **主题**：默认深色，可一键切换浅色，选择写入 `localStorage`；移动端提供抽屉菜单，390 / 820 / 1440 宽度均已实测无横向溢出。
- **键盘与可访问性**：搜索支持 `↑` `↓` `Enter` `Esc`，跳转链接、焦点样式、`prefers-reduced-motion` 均已处理。

## 画面与字体

- **64 张主视觉**：存放在 `src/static/img/lexicon/<id>.webp`，全部是真实游戏的 Steam 官方商店主视觉或胶囊图（63 张 1920×620、1 张 616×353 转 WebP），不使用 AI 生成图，也不使用手绘 SVG 冒充游戏画面。
- **画面与商标版权**：归各游戏发行商所有，仅用于机制说明与评论引用；每个词条页、索引页与页脚都标注游戏名并链接到 Steam 商店。对应表在 `src/lib/curated.mjs`，更换画面时替换同名 WebP 并更新对应表即可。
- **自绘图形**：封面星场与点阵地平线由 Canvas 2D 一次绘制（不跑持续动画，待机与滚动都不占帧）；词条页的状态流转图、资源流图、星图与时间线由构建脚本生成 SVG。它们只解释结构，不冒充游戏截图。
- **字体**：自托管 Roboto Variable（Latin，`src/static/fonts/`），中文回退到 PingFang SC / Hiragino Sans GB / Microsoft YaHei。没有第三方脚本、外部字体请求、追踪脚本或 Cookie。

## 当前状态（请先读这一段）

- **正文内容是 AI 起草的初稿，没有经过人工评审。** 每个词条页顶部都标注「AI 起草 · 未评审」。
- 每条陈述旁边有一个状态标签：已核验、已更正、部分核实、有误、未找到出处、无法核验、未核验。没有核验记录的一律显示「未核验」。
- 词条里的参考数值、年份和出处，在核验之前请当作假设，不要当作事实来源。
- 可运行的部分（两个实验室、组合反应堆）有单元测试；事实性内容的可靠程度取决于核验进度。
- 六层结构和八条冲突规则是本站自己的编辑框架，不是业界标准。

## 本地预览

在 Node.js v22.12.0 上开发和测试，没有第三方依赖。

```sh
node build.mjs          # 生成到 docs/
node scripts/serve.mjs  # 打开 http://127.0.0.1:4317/
```

## 构建与测试

```sh
node build.mjs      # 83 个页面 + 218 个文件，约 0.2 秒
node --test         # 35 项测试
```

测试覆盖：设计令牌的对比度、规则的条件组是否互不重叠、内部链接是否都能解析、页面是否含禁用的空话和吹捧词、随机模型的数学性质、接口数据的结构，以及 64 个机制是否各有唯一游戏、本地 WebP 画面、模糊占位图、精选 / 索引 / 词条页结构。

## 目录

```
data/                 机制数据、规则、思维模型、核验结果、演讲、资料库
schema/               接口数据的 JSON Schema
src/lib/              数据加载、规则引擎、概率模型、图形生成、设计令牌、策展对应表
src/pages/            页面（visual.mjs 为视觉图谱，tools.mjs / charts.mjs / info.mjs 为工具与知识页）
src/static/           样式、浏览器脚本、字体与 64 张机制画面
scripts/              本地预览、资源核验、核验结果合并
test/                 测试
docs/                 构建产物（GitHub Pages 从这里发布）
```

## 接口

- `docs/api/v1/mechanics.json`：全部机制的 JSON，每条都带 `review: "ai-draft"` 和逐项状态。
- `docs/lexicon/<id>.json`、`docs/lexicon/<id>.md`：单个机制。
- `docs/rules.json`：八条冲突规则的定义，可以在任何环境里重新实现。
- `docs/llms.txt`：给 AI 读的使用约定。
- `schema/mechanic.schema.json`：接口数据的结构定义。

## 核验怎么做

1. 导出待核验的陈述清单。
2. 逐条打开来源页核对；「已核验」必须附一个实际打开过的链接。
3. `node scripts/merge-verification.mjs` 合并结果，重新构建。

合并脚本会拒绝没有链接的「已核验」，也会拒绝数据里已经不存在的条目。

## 许可证

暂未声明许可证。在声明之前，代码和数据保留所有权利；可以浏览、引用并注明出处，转载或用于商业用途请先联系。
