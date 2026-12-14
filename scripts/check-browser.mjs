import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { serve } from 'vitepress'
import commands from '../docs/data/commands.json' with { type: 'json' }
import playbooks from '../docs/data/playbooks.json' with { type: 'json' }
import principles from '../docs/data/principles.json' with { type: 'json' }
import { correction, groups } from '../docs/data/guide.mjs'
import { formatCommand } from '../docs/data/command-format.mjs'

const base = '/pstack-quickref/'
const output = '.theme-review/screens'
await mkdir(output, { recursive: true })
const browser = await chromium.launch()
const { server } = await serve({ root: 'docs', port: 0, base })
const errors = []
try {
  const url = 'http://127.0.0.1:' + server.address().port + base
  for (const width of [1440, 390]) {
    const mobile = width === 390
    const context = await browser.newContext({
      viewport: { width, height: mobile ? 844 : 1080 },
      permissions: ['clipboard-read', 'clipboard-write'], isMobile: mobile, hasTouch: mobile
    })
    const page = await context.newPage()
    page.setDefaultTimeout(4500)
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    page.on('response', res => { if (res.status() >= 400) errors.push(res.url()) })
    const visible = selector => page.locator(selector).first().waitFor({ state: 'visible' })
    const go = async path => {
      await page.goto(url + path, { waitUntil: 'networkidle' })
      await visible('.sheet h1')
    }
    const button = name => page.getByRole('button', { name, exact: true })
    const layout = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), page.url())
    }
    async function checkPrincipleLinks(host) {
      const links = page.locator('a.link[href*="principles.html#"]')
      const entries = await links.evaluateAll(nodes => nodes.map(node => [node.hash.slice(1), node.textContent.trim()]))
      assert.ok(entries.length, '缺少工程原则链接')
      for (const [id, label] of entries) {
        assert.ok(principles[id], id)
        assert.equal(label, formatCommand('/pstack:' + id, host))
      }
      await layout()
    }
    const capture = async name => {
      await layout()
      await page.evaluate(() => document.fonts.ready)
      await page.screenshot({ path: output + '/' + name + '-' + width + '.png', animations: 'disabled' })
    }
    async function checkNavigation() {
      const nav = page.locator(mobile ? '.VPNavScreenMenu' : '.VPNavBarMenu')
      const press = target => mobile ? target.tap() : target.click()
      const link = name => nav.getByRole('link', { name, exact: true })
      const toggle = name => nav.getByRole('button', { name: name + '菜单' })
      const showNav = async () => {
        if (mobile) await press(page.locator('.VPNavBarHamburger'))
        await nav.waitFor()
      }
      async function expand(name, labels, selected) {
        const before = page.url()
        await press(toggle(name))
        assert.equal(page.url(), before)
        assert.equal(await toggle(name).getAttribute('aria-expanded'), 'true')
        assert.deepEqual(await nav.locator('.options:visible a').allInnerTexts(), labels)
        assert.equal(await nav.locator('.active [aria-current="page"]:visible').innerText(), selected)
      }
      async function follow(name, path, title = name) {
        await press(link(name))
        await page.waitForURL(url + path)
        await page.getByRole('heading', { name: title, level: 1, exact: true }).waitFor()
        if (mobile) await nav.waitFor({ state: 'detached' })
        assert.equal(await nav.locator('.options:visible').count(), 0)
        await showNav()
      }
      await showNav()
      assert.deepEqual(await nav.getByRole('link').allTextContents(), ['命令速查', '流程图解', '更新日志'])
      const commands = ['pstack 命令速查', 'playbook 速查', 'principle 速查']
      const flows = ['场景试算', '主流程图解']
      await expand('命令速查', commands, commands[0])
      await capture('nav-commands')
      await follow('playbook 速查', 'playbooks.html')
      await expand('命令速查', commands, commands[1])
      await follow('principle 速查', 'principles.html')
      await expand('命令速查', commands, commands[2])
      await press(toggle('流程图解'))
      assert.equal(await toggle('命令速查').getAttribute('aria-expanded'), 'false')
      await follow('主流程图解', 'guide.html')
      await expand('流程图解', flows, flows[1])
      await press(toggle('流程图解'))
      await follow('流程图解', 'scenarios.html', '场景试算')
      await expand('流程图解', flows, flows[0])
      await capture('nav-flows')
      await follow('命令速查', '', 'pstack 命令速查')
      if (!mobile) {
        await toggle('命令速查').press('Enter')
        await page.keyboard.press('Tab')
        assert.ok(await link(commands[0]).evaluate(el => el === document.activeElement))
        await page.keyboard.press('Escape')
        assert.ok(await toggle('命令速查').evaluate(el => el === document.activeElement))
        assert.equal(await toggle('命令速查').getAttribute('aria-expanded'), 'false')
        await press(toggle('流程图解'))
        await page.locator('.sheet h1').click()
        assert.equal(await toggle('流程图解').getAttribute('aria-expanded'), 'false')
      }
    }
    async function copy(locator, value) {
      await locator.click()
      await page.waitForFunction(() => document.body.innerText.includes('已复制'))
      const clipboard = await page.evaluate(() => navigator.clipboard.readText())
      assert.equal(clipboard.replaceAll('\r\n', '\n'), value)
    }

    await go('')
    await checkNavigation()
    await go('')
    const search = page.locator('input[type=search]')
    const active = mobile ? '.chosen .detail' : 'aside .detail'
    await search.fill('审查')
    await page.locator('.entry[aria-labelledby="interrogate"] h2 a').click()
    await search.fill('探索')
    await page.locator('.entry[aria-labelledby="how"] h2 a').click()
    await page.goBack()
    await visible('.chosen[aria-labelledby="interrogate"]')
    assert.equal(await search.inputValue(), '审查')
    await page.goForward()
    await visible('.chosen[aria-labelledby="how"]')
    assert.equal(await search.inputValue(), '探索')
    await button('清除筛选').click()
    await button('查看详情 sharpen').click()
    await visible(active)
    assert.match(await page.locator(active).innerText(), /不执行任务/)
    if (mobile) await page.locator('.chosen h2').evaluate(node => node.scrollIntoView({ block:'start' }))
    await capture('commands')
    await button('Cursor').click()
    await copy(button('复制命令 sharpen'), '/sharpen')
    const sample = commands.find(c => c.id === 'sharpen').example
    await copy(button('复制 sharpen 完整示例'), formatCommand(sample, 'cursor'))
    await search.fill(sample)
    assert.equal(await page.locator('.entry').count(), 1)
    await search.fill('/sharpen')
    await button('列表').click()
    await visible('.list .detail')
    await button('卡片').click()
    await button('清除筛选').click()
    await page.locator('.controls select').last().selectOption('auto')
    assert.equal(await page.locator('.entry').count(), 1)
    await button('清除筛选').click()
    await page.locator('.tag-filter summary').click()
    await page.locator('.chip input').first().check()
    assert.ok(await page.locator('.entry').count() < commands.length)
    await button('清除筛选').click()
    await button('查看详情 sharpen').focus()
    await page.keyboard.press('Enter')
    await page.locator(active + ' a[href="#poteto-mode"]').first().click()
    await visible(active + ' a[href$="guide.html"]')
    await page.goBack()
    await visible('.chosen[aria-labelledby="sharpen"]')
    await page.goForward()
    await visible('.chosen[aria-labelledby="poteto-mode"]')
    if (!mobile) {
      for (const row of commands) {
        await page.locator('[aria-labelledby="' + row.id + '"] .more').click()
        assert.equal(await page.locator('aside .prompt code').innerText(), formatCommand(row.example, 'cursor'), row.id)
      }
    }
    await go('guide.html')
    for (let i = 0; i < 4; i++) {
      await page.locator('.stages button').nth(i).click()
      assert.equal(await page.locator('.flow').count(), i + 1)
      if (i === 1 || i === 3) {
        await checkPrincipleLinks('cursor')
        await button('Claude Code').click()
        await checkPrincipleLinks('claude')
        if (i === 1) {
          assert.deepEqual(await page.locator('.notes a.link').allTextContents(), [
            '/pstack:why', '/pstack:principle-fix-root-causes', '/pstack:principle-guard-the-context-window'
          ])
        }
        await button('Cursor').click()
      }
      if (i === 2) await capture('guide')
    }
    await copy(button('复制完整指令'), await page.locator('.prompt code').innerText())
    await page.locator('a[href$="scenarios.html#bug-fix"]').click()
    await visible('article .prompt')
    assert.match(await page.locator('article .prompt code').innerText(), /^\/poteto-mode /)
    await search.fill('页面每隔 750ms 自动滚动，帮我复现并修复')
    await visible('article .prompt')
    assert.equal(await page.locator('article h2').innerText(), '修复缺陷')
    await button('滚动漂移').click()
    await page.evaluate(() => window.scrollTo(0,0))
    await capture('scenarios')
    await checkPrincipleLinks('cursor')
    await button('Claude Code').click()
    await checkPrincipleLinks('claude')
    const text = await page.locator('article .prompt code').innerText()
    assert.match(text, /^\/pstack:poteto-mode /)
    await copy(button('复制提示词'), text)
    await page.locator('a[href$="#principle-fix-root-causes"]').click()
    await visible('article.active#principle-fix-root-causes')
    await page.goBack()
    await visible('article .prompt')
    assert.match(await search.inputValue(), /750ms/)
    for (const [query, expected, check] of [
      ['只读解释这个功能是怎么实现的，不改代码', 'investigation', '保持代码不变'],
      ['不要修复，只解释为什么报错', 'investigation', '保持代码不变'],
      ['只看 PR 为什么失败，别自动合并', 'investigation', '保持代码不变'],
      ['只看 CI 失败原因，不要自动合并 PR', 'babysit', '报告检查状态']
    ]) {
      await search.fill(query)
      assert.equal(await page.locator('article .mono').first().innerText(), expected)
      const result = await page.locator('.prompt code').innerText()
      assert.ok(result.includes(query) && result.includes(check))
      assert.doesNotMatch(result, /演示新行为|最小改动|实际合入/)
    }
    await page.locator('.search select').selectOption('shipping')
    assert.equal(await page.locator('article .prompt').count(), 0)
    assert.match(await page.locator('.status').innerText(), /冲突/)
    await search.fill('请修复保存失败的 bug')
    await page.locator('.search select').selectOption('bug-fix')
    assert.match(await page.locator('.prompt code').innerText(), /最小改动/)
    await page.goBack()
    await visible('article .outcome')
    assert.equal(await search.inputValue(), '只看 CI 失败原因，不要自动合并 PR')
    assert.equal(await page.locator('article .prompt').count(), 0)
    assert.ok(!JSON.stringify(await page.evaluate(() => [location.href, history.state])).includes('失败原因'))
    await search.fill('修复滚动卡顿的 bug')
    assert.ok(await page.locator('.options .pill').count() >= 2)
    await search.fill('???')
    assert.equal(await page.locator('article').count(), 0)
    for (const row of playbooks) {
      await page.locator('.search select').selectOption(row.id)
      assert.equal(await page.locator('article h2').innerText(), row.title)
      await layout()
    }
    await button('重置').click()
    assert.equal(await page.locator('.catalog button').count(), playbooks.length)
    await go('principles.html')
    await capture('principles')
    for (const [group, name] of Object.entries(groups)) {
      await page.locator('.tabs button').filter({ hasText: name }).click()
      assert.equal(await page.locator('article').count(), Object.values(principles).filter(p => p.group === group).length)
    }
    await page.locator('.tabs button').first().click()
    await copy(page.locator('#principle-fix-root-causes .copy'), correction('principle-fix-root-causes'))
    await go('playbooks.html')
    await capture('playbooks-after')
    const cards = page.locator('.directory article')
    const group = page.getByRole('combobox', { name: '任务分组' })
    assert.equal(await cards.count(), playbooks.length)
    async function expectFlow(id, query, category = '') {
      assert.equal(new URL(page.url()).hash, '#' + id)
      await visible('#' + id + '[aria-current="location"]:focus')
      assert.equal(await search.inputValue(), query)
      assert.equal(await group.inputValue(), category)
    }
    await page.locator('#shipping .identifier').click()
    await expectFlow('shipping', '')
    await search.fill('feature')
    await page.locator('#feature .identifier').click()
    await expectFlow('feature', 'feature')
    await page.goBack()
    await expectFlow('shipping', '')
    assert.equal(await cards.count(), playbooks.length)
    await page.goForward()
    await expectFlow('feature', 'feature')
    await page.reload({ waitUntil: 'networkidle' })
    await expectFlow('feature', '')
    await go('playbooks.html')
    for (const [screenWidth, columns] of (mobile ? [[390, 1]] : [[320, 1], [768, 2], [1024, 3], [1280, 4], [1440, 4]])) {
      if (!mobile) await page.setViewportSize({ width: screenWidth, height: 1080 })
      await layout()
      const boxes = await cards.evaluateAll(nodes => nodes.map(node => {
        const { top, width } = node.getBoundingClientRect()
        return { top, width: Math.round(width) }
      }))
      assert.equal(boxes.filter(box => box.top === boxes[0].top).length, columns, screenWidth)
      assert.ok(boxes.every(box => Math.abs(box.width - boxes[0].width) <= 1), screenWidth)
    }
    await page.locator('.filters summary').click()
    await visible('.filters details[open] p')
    await page.locator('.filters summary').click()
    await button('Cursor').click()
    assert.equal(await page.locator('.intro code').innerText(), '/poteto-mode')
    await button('Claude Code').click()
    assert.equal(await page.locator('.intro code').innerText(), '/pstack:poteto-mode')
    const flow = playbooks.find(row => row.id === 'refactoring')
    await page.locator('#refactoring summary').click()
    assert.deepEqual(await page.locator('#refactoring .links a').allInnerTexts(), flow.skills)
    await layout()
    await page.locator('#refactoring summary').click()
    await group.selectOption(flow.group)
    assert.equal(await cards.count(), playbooks.filter(row => row.group === flow.group).length)
    await search.fill(flow.id)
    assert.equal(await cards.count(), 1)
    await page.locator('#refactoring .identifier').click()
    await page.waitForURL(url + 'playbooks.html#refactoring')
    await visible('#refactoring[aria-current="location"]')
    await page.locator('#refactoring summary').click()
    await page.locator('#refactoring .links a').first().click()
    await visible('.chosen[aria-labelledby="' + flow.skills[0] + '"]')
    await page.goBack()
    await visible('#refactoring[aria-current="location"]')
    assert.equal(await group.inputValue(), flow.group)
    assert.equal(await search.inputValue(), flow.id)
    await search.fill('feature')
    await page.locator('#feature .identifier').click()
    await group.selectOption('')
    await search.fill('refact')
    await page.locator('#refactoring .identifier').click()
    await page.goBack()
    await expectFlow('feature', 'feature', flow.group)
    await page.goBack()
    await expectFlow('refactoring', flow.id, flow.group)
    await page.goForward()
    await page.goForward()
    await expectFlow('refactoring', 'refact')
    await search.fill('???')
    assert.equal(await cards.count(), 0)
    await button('清除筛选').click()
    assert.equal(await group.inputValue(), '')
    assert.equal(await cards.count(), playbooks.length)
    await go('playbooks.html#bug-fix')
    await visible('#bug-fix[aria-current="location"]')
    await search.fill('bug')
    assert.equal(await page.locator('article[aria-current]').count(), 0)
    await search.fill('清理')
    await page.locator('article .try').first().click()
    await visible('article .prompt')
    await page.goBack()
    await visible('.directory')
    assert.equal(await search.inputValue(), '清理')
    await page.emulateMedia({ colorScheme:'dark' })
    await go('playbooks.html')
    await capture('playbooks-dark')
    if (!mobile) {
      const legacy = await context.newPage()
      legacy.setDefaultTimeout(4500)
      await legacy.addInitScript(() => Object.defineProperty(window, 'navigation', { value: undefined }))
      await legacy.goto(url + 'playbooks.html', { waitUntil: 'networkidle' })
      const filter = legacy.locator('input[type=search]')
      for (const [query, id] of [['ship', 'shipping'], ['feat', 'feature'], ['shipping', 'shipping']]) {
        await filter.fill(query)
        await legacy.locator('#' + id + ' .identifier').click()
      }
      await legacy.goBack()
      await legacy.goBack()
      await legacy.locator('#shipping[aria-current="location"]:focus').waitFor()
      assert.equal(await filter.inputValue(), 'ship')
      await legacy.close()
    }
    await go('#sharpen')
    await visible('.chosen[aria-labelledby="sharpen"]')
    assert.ok(await page.locator('html.dark').count())
    await capture('dark')
    if (!mobile) {
      for (const testWidth of [320, 768, 912, 1170]) {
        await page.setViewportSize({ width: testWidth, height: 860 })
        for (const path of ['#sharpen', 'scenarios.html#refactoring', 'principles.html#principle-prove-it-works', 'guide.html#stage-4']) {
          await page.goto(url + path)
          await visible('.quick')
          await layout()
        }
      }
      await page.setViewportSize({ width, height: 1080 })
      await go('#sharpen')
    }
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined }) })
    await button('复制命令 sharpen').click()
    await visible('.chosen .copy:has-text("请手动复制")')
    console.log('通过浏览器交互', width)
    await context.close()
  }
  assert.deepEqual(errors, [])
} finally {
  server.close()
  await browser.close()
}
