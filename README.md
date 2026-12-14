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
