# pstack-quickref

[中英命令速查](https://georgejzzz.github.io/pstack-quickref/) 支持 Claude Code 和 Cursor。切换环境会改变命令写法和复制内容。两种格式的命令名及整条示例均可搜索。

## 本地验证

使用 Node.js 22.12 或更新版本，在本仓库运行 `npm ci`。用 `npm run dev` 预览，用 `npm run verify` 按 GitHub Pages 的子路径构建并检查站点。发布工作流同样会执行 [站点检查](scripts/check-site.mjs)，无需下载上游仓库。

## 核对内容

[版本基线](docs/data/baseline.json) 指定 pstack 版本、中英文提交和核对日期。网站据此生成来源链接。用 `npm run check:upstream` 对比本地原文、译文、翻译清单和[核对记录](scripts/reviewed.json)，查看新增、移除和变更的文件。脚本只读本地副本，默认读取同级的 `../plugins` 和 `../pstack-zh`，可用 `PSTACK_UPSTREAM` 和 `PSTACK_ZH` 指定仓库根目录。

1. 对照报告检查 [命令](docs/data/commands.json) 和 [流程](docs/data/playbooks.json)。按英文步骤核对适用条件、示例和摘要。直接或按条件执行的技能放入 `calls`，参考规则和后续建议放入 `related`。`line` 指向该命令英文 SKILL.md 的行号。Playbook 只列自身步骤使用的技能。
2. 若升级版本，更新基线，确认中文仓库的翻译清单与英文提交一致。检查环境差异说明和受影响的引用行。同步维护[更新日志](docs/data/changelog.json)。
3. 人工核对完所有变动后运行 `npm run review:record`，检查核对记录的差异。该命令会重写全部指纹。指纹用于提示内容发生过变化，无法判断语义是否正确。
4. 再运行 `npm run check:upstream` 和 `npm run verify`。测试环境切换与复制、粘贴完整示例搜索，以及筛选后通过浏览器后退返回先前流程。

## 交互速查

首页可在卡片与列表之间切换。桌面端的卡片会更新右侧详情，窄屏在卡片内展开。可直接分享命令锚点，例如 `/#sharpen`。选中流程后重新筛选并选另一条，后退一次可恢复上一条流程及当时的筛选。输入和筛选只在当前标签页内存中保留，刷新后只恢复地址里的选择和已保存的命令环境。

- [主流程图解](docs/.vitepress/theme/components/GuidePage.vue) 用滚动漂移说明四个教学阶段。它们是本例的讲解顺序，其他任务按各自流程执行。
- [场景试算](docs/.vitepress/theme/components/ScenarioPage.vue) 在本地匹配任务描述。识别到只读、暂不修复或禁止合并等要求时，排除冲突的候选。手动选择冲突流程时仍可阅读步骤，页面提示冲突并隐藏复制区。匹配依赖中英文规则，发送前请核对提示词。直接访问 `/scenarios.html#bug-fix` 可以打开示例。
- [工程原则](docs/.vitepress/theme/components/PrinciplesPage.vue) 支持分类浏览。纠偏句可原样发给代理，切换环境只改变斜杠命令格式。

### 更新内容

| 文件 | 核对要点 |
| --- | --- |
| [工具详情](docs/data/tools.json) | 对照各技能的 SKILL.md 核实输入与约束。相似技能用 compare 关联，区别属于选用建议。 |
| [原则详情](docs/data/principles.json) | 以 poteto-mode 的 Principles 分组和各原则正文为准。scenario 是站内建议，action 是可复制的纠偏措辞。 |
| [场景](docs/data/scenarios.json) | 按剧本核对 steps 摘要。sample、check、related 是示例、验收建议和相关场景。 |
| [关系与标签](docs/data/guide.mjs) | 直接或有条件引用沿用 playbooks.json 的 skills 反向查询。让实际调用与建议保持分开。 |
| [意图规则](docs/data/match.mjs) | 增减剧本时同步更新主要信号、约束条件和[中英文回归样本](scripts/match-cases.json)。在[匹配检查](scripts/check-match.mjs)中同时验证首选和禁止出现的候选。 |
| [命令搜索](docs/data/command-format.mjs) | 维护“探索”“编写代码”“调试失败问题”等常见说法对应的技能，保留命令名和完整示例的精确查找。 |

详情数据与对应的命令或剧本一同计算核对指纹。先阅读 `npm run check:upstream` 的差异并核实内容，再按上文记录。切换上游版本时还要检查图解中的条件、锚点和快速试算按钮。

### 验证与截图

运行 `npm run verify` 检查部署子路径、站内数据、引用关系与意图匹配。安装一次 Chromium（`npx playwright install chromium`），随后运行 `npm run test:browser`。浏览器脚本基于刚生成的站点启动临时预览，结束时关闭，截图保存在未纳入版本控制的 `.theme-review/screens/`。

[验证记录](interactive-review.md) 包括原型选择、样本结果和限制。
