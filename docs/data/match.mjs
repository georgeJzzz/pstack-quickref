import playbooks from './playbooks.json' with { type: 'json' }

// Strong signals are task phrases. A secondary match is useful for breaking ties.
const signals = {
  feature: [/新增|添加|加入.{0,16}功能|增加|支持.{1,12}功能|实现|开发功能|加个|加一个|新功能|\b(add|implement|build|introduce|enable|support)\b/i, /功能|按钮|页面|导出|feature|export|button/i],
  'bug-fix': [/复现|修复|修好|修一下|报错|崩溃|漂移|自动滚动|回归缺陷|闪退|出错|失效|\b(bugs?|fix|broken|crash\w*|repro\w*|drifts?|regression)\b/i, /错误|异常|失败|回归|错误码|error|fails?/i],
  refactoring: [/重构|行为不变|保持行为|整理代码|拆分模块|合并重复|抽取|零行为变化|zero behavio[u]?r change|preserve behavio[u]?r|\brefactor\w*|without changing behavio[u]?r|simplify|clean up (?:the )?code/i, /结构|等价|拆分|模块|重复|preserve|behavio[u]?r/i],
  'perf-issue': [/卡顿|掉帧|takes? [0-9]+\s*(?:ms|seconds?|s)\b|慢了|变卡|变得很慢|变慢|太慢|性能|耗时|提速|延迟|加载慢|加速|\b(perf|performance|slow\w*|speed up|latency|jank|lag\w*|stutter\w*)\b/i, /列表|加载|基线|变慢|回退|首屏|baseline|list|startup/i],
  hillclimb: [/反复优化|多轮|逐轮优化|持续优化|迭代优化|爬坡|hill.?climb\w*|keep optimiz\w*|iterat\w* (?:on|to|until)|maximize|minimize/i, /指标|目标|吞吐|提升|每秒|p9[59]|throughput|metric|target|benchmark/i],
  prototype: [/原型|可交互样|试做|做.{0,4}版.{0,5}比较|prototype\w*|mock.?ups?|try out|throwaway/i, /方案|布局|取舍|比较|对比|layout|compare|options/i],
  'visual-parity': [/像素|视觉对齐|视觉一致|截图.{0,6}(对齐|差异|还原|一致|比对)|还原.{0,5}(设计|UI)|pixel\w*|visual (parity|diff|regression)|match.{0,16}screenshot/i, /基线|样式|截图|对齐|迁移|screenshot|baseline|css/i],
  investigation: [/只读|调查|解释|弄清|讲清|工作原理|为什么|如何工作|不改代码|怎么实现|怎么工作|investigat\w*|explain|how (does|do|is)|why\b|read.only|no code changes/i, /设计|原理|路径|模块|调用|机制|运作|flow|works?|code/i],
  'runtime-forensics': [/进程|现场采样|实时采集|运行时取证|活体|空闲.{0,6}cpu|在线采样|实时进程|内存泄漏|正在运行|live (app|process|profil\w*)|running (app|process)|sample (the )?(cpu|process)|attach to|memory leak|idle cpu/i, /采样|空闲|实时|现场|正在|卡死|live|running|idle|采集/i],
  'trace-forensics': [/堆快照|追踪记录|跟踪记录|trace\b|cpu[ .-]?profile|heap[ .-]?(snapshot|dump)|spindump|火焰图|cpuprofile|flame ?graph|采样文件/i, /已有|现有|这份|这里有|这里是|有一份|分析|附件|文件|已采集|here.s|saved|existing|recorded|file|analy[sz]e|attached/i],
  'authoring-a-skill': [/skill\.md|(?:写|改|创建|开发|生成|更新|做).{0,10}(?:技能|skill)|(?:write|create|author|edit|update|make|build).{0,24}\bskill\b/i, /编写|触发|说明|引用|frontmatter|description/i],
  eval: [/盲测|盲评|评测|评估.{0,8}(效果|技能|skill|提示词)|对照实验|\beval(uat\w*)?\b|blind (test|review|compar\w*)|a\/b test/i, /对照|效果|提示词|技能|prompt|skill|variant|baseline/i],
  'opening-a-pr': [/(?:创建|新建|开|提|发起|提交|准备).{0,5}(pr\b|合并请求|拉取请求)|(?:open|create|raise|submit|prepare|make|file).{0,12}(pr\b|pull request)/i, /当前|分支|评审|branch|review/i],
  babysit: [/巡检|看护|跟进.{0,6}pr|托管|评审讨论|处理.{0,6}(评论|冲突|ci)|检查.{0,6}ci|babysit|watch.{0,12}(pr\b|ci)|review (thread|comment)|check (?:on |the )?(?:ci|pr)\b|ci (failure|red)|merge.ready/i, /ci|评论|冲突|状态|threads|checks|conflict/i],
  shipping: [/合入|合并.{0,5}(pr|栈|改动)|栈底|从底|依次合并|\b(ship|land|merge)\b/i, /通过|底部|底层|堆叠|依次|绿色|green|bottom|stack|verified/i],
  'autonomous-run': [/通宵|过夜|无人值守|自主运行|一直.{0,6}到|直到|持续推进|全自动运行|睡觉|overnight|unattended|autonomous|keep (working|going)|run until|going to bed/i, /条件|通过|达标|检查点|直至|until|done|pass/i],
  'autopilot-full': [/自动合并|自动合入|并行推进|独立.{0,5}pr|自动合栈|automatically (merge|land)|auto.?merge|independent prs|autopilot.full|full autopilot/i, /授权|独立|并行|队列|合入|合并|parallel|merge|land/i],
  'autopilot-stack': [/构建.{0,6}栈|搭建.{0,6}栈|交给我合并|停在合并前|只堆叠|自动堆叠|stack (the |these )?prs|(?:build|create).{0,12}(?:pr )?stack|stop before (?:merge|merging)|autopilot.stack|autopilot.{0,42}(?:don.t merge|hand off|no merge)/i, /依赖|不合并|交接|堆叠|我合并|depend|hand off|no merge/i],
  'session-pickup': [/接手|接续|接着|恢复.{0,6}(会话|进度|工作)|继续.{0,6}(上次|昨天|之前)|上次.{0,8}继续|pick up|take over|resume|continue (from|where|the previous)/i, /上次|会话|进度|上回|session|left off|branch/i],
  'pause-safely': [/暂停|停下来|停下工作|先停|保存进度|保存检查点|pause|stop (now|safely|here)|save (our |the )?(progress|checkpoint)/i, /安全|恢复|检查点|交接|checkpoint|resume|handoff/i],
  'multi-phase-plan': [/多阶段|分阶段|制定计划|拆分.{0,4}pr|只做计划|规划|写.{0,5}计划|multi.?(phase|pr)|\bplan\b|break.{0,12}into prs/i, /计划|依赖|先不|顺序|只|phase|depend|only|no code/i],
  'worktree-cleanup': [/清理.{0,10}(工作|磁盘|worktree|模拟器)|回收.{0,8}空间|worktrees?.{0,10}(清理|cleanup)|(?:clean|prune|remove|audit).{0,20}(worktree|simulator)|free (up )?disk/i, /空间|闲置|磁盘|占用|disk|stale|unused/i]
}

export function rankPlaybooks(query) {
  const text = query.normalize('NFKC').toLowerCase().trim().replace(/^\/(?:pstack:)?poteto-mode\s*/, '')
  if (!text) return []
  const results = []
  for (const row of playbooks) {
    if (text === row.id || text === row.title || text === row.id.replaceAll('-', ' ')) {
      return [{ row, score: 10, reason: '流程名称完全匹配' }]
    }
    const [primary, secondary] = signals[row.id]
    const hit = text.match(primary)
    if (!hit) continue
    let score = 2 + Number(secondary.test(text))
    if (['autopilot-full', 'autopilot-stack', 'hillclimb', 'visual-parity', 'authoring-a-skill', 'eval', 'multi-phase-plan'].includes(row.id)) score++
    if (row.id === 'trace-forensics' && /已有|文件|这份|snapshot|\.trace|cpuprofile|recorded|existing|saved/i.test(text)) score++
    if (row.id === 'perf-issue' && /优化|慢|变卡|took|takes?|slower|speed up/i.test(text)) score++
    if (row.id === 'bug-fix' && /先不修|不修复|no fix|don.t fix|do not fix/.test(text)) continue
    if (row.id === 'autopilot-full' && /不合并|不要.{0,4}合并|别合并|不自动合并|no merge|do not merge|don't merge|before merg/.test(text)) continue
    if (row.id === 'shipping' && /不合并|合并前|不自动合并|我合并|不要合并|别合并|不可合并|不允许合并|no merge|do not merge|don't merge|before merg/i.test(text)) continue
    if (row.id === 'investigation' && /只读|read.only/i.test(text)) score++
    results.push({ row, score, reason: '匹配「' + hit[0] + '」' })
  }
  return results.sort((a, b) => b.score - a.score)
}
