import assert from 'node:assert/strict'
import { createRouter } from './router.mjs'

const workspace = 'demo'
const wecom = { workspace, source: 'wecom', instance: 'corp-a' }
const github = { workspace, source: 'github', instance: 'github.com' }
const gongfeng = { workspace, source: 'gongfeng', instance: 'git.example' }

// 演练中，接收端已从会话记录确认 m17 没有待答问题，人工已确认 m18 是对 m10 的同题回复。
// 这两项事实均来自可信上下文，发言人自己附带的字段不能充当核验结果。
const router = createRouter({
  inspect(scope, event) {
    if (scope.workspace !== workspace || scope.source !== 'wecom' || scope.instance !== 'corp-a') return {}
    if (event.id === 'm17') return { awaitingReply: false }
    if (event.id === 'm18') return { confirmedReplyTo: ['message', 'm10'] }
    return {}
  },
})

// 企微样例从采集器已解密的一页纯文本原件开始；游标事务见 ../replay.py。
function decodeWecomPage(page) {
  return page.map(original => ({ id: original.msgid, text: original.text?.content, original }))
}
router.register('wecom', decodeWecomPage)

// GitHub 示例只订阅 PR 自身的关闭事件，issue_comment 等其他事件需单独解码。
router.register('github', original => {
  const { headers, body } = original
  if (headers['x-github-event'] !== 'pull_request' || body.action !== 'closed') {
    throw new Error('此样例只处理关闭 PR 的事件')
  }
  if (!Number.isSafeInteger(body.repository.id) || !Number.isSafeInteger(body.number)) {
    throw new Error('GitHub 事件缺少仓库或 PR 编号')
  }
  return [{
    id: headers['x-github-delivery'],
    object: ['change', String(body.repository.id), String(body.number)],
    original,
  }]
})

router.register('feishu', original => {
  if (original.header.event_type !== 'im.message.receive_v1') throw new Error('需要飞书接收消息事件')
  const message = original.event.message
  return [{
    id: message.message_id, replyTo: message.parent_id,
    text: message.message_type === 'text' ? JSON.parse(message.content).text : undefined, original,
  }]
})

// 邮件样例从采集器已解析的 MIME 及服务商消息 ID 开始。
router.register('mail', original => [{
  id: original.providerId, replyTo: original.headers['in-reply-to'], text: original.body, original,
}])

router.bind(wecom, ['message', 'm10'], 'CSV-218')
router.bind(github, ['change', '42', '53'], 'GH-53')

const message = (msgid, content) => ({ action: 'send', msgid, roomid: 'release', msgtype: 'text', text: { content } })
const page = [message('m17', '收到'), message('m18', '按原筛选复测，仍少 17 行'), message('m19', '先别发')]
const decisions = await router.receive(wecom, page)
assert.deepEqual(decisions, [
  { id: 'm17', status: 'quiet' },
  { id: 'm18', status: 'evidence', ticket: 'CSV-218' },
  { id: 'm19', status: 'review', candidates: [] },
])
assert.deepEqual(router.original(wecom, 'm17'), page[0])
assert.deepEqual((await router.receive(wecom, page)).map(row => row.status), Array(3).fill('duplicate'))
console.log('企微一页：m17 原件可查；m18 → CSV-218 只补证；m19「先别发」→ 待判')
console.log('整页重投：3 条重复，新增派工 0')

// 对照组用独立收件箱接收原来那一页。保留 m10 的绑定，唯一改动是移除两条预先核验的事实。
const unverified = createRouter()
unverified.register('wecom', decodeWecomPage)
unverified.bind(wecom, ['message', 'm10'], 'CSV-218')
const withoutFacts = await unverified.receive(wecom, page)
assert.deepEqual(withoutFacts, page.map(({ msgid }) => ({ id: msgid, status: 'review', candidates: [] })))
console.table(page.map((item, index) => ({
  原话: item.text.content,
  有核验记录: decisions[index].ticket ?? decisions[index].status,
  无核验记录: withoutFacts[index].status,
})))

const pr = {
  headers: { 'x-github-event': 'pull_request', 'x-github-delivery': 'delivery-1' },
  body: { action: 'closed', repository: { id: 42 }, number: 53 },
}
const [githubDecision] = await router.receive(github, pr)
assert.equal(githubDecision.ticket, 'GH-53')

// 第五个适配器。输入是工蜂采集器约定的演练格式，字段名不是平台原生 webhook 协议。
router.register('gongfeng', original => {
  if (original.kind !== 'mr.state_changed') throw new Error('需要 MR 状态变更')
  return [{
    id: original.deliveryId, object: ['change', original.projectId, original.mrNumber], original,
  }]
})
router.bind(gongfeng, ['change', '42', '53'], 'CSV-218')
const mr = { kind: 'mr.state_changed', deliveryId: 'delivery-1', projectId: '42', mrNumber: '53', state: 'merged' }
const [gongfengDecision] = await router.receive(gongfeng, mr)
assert.equal(gongfengDecision.ticket, 'CSV-218')
console.log('同一项目号 42、变更号 53：GitHub → GH-53；新注册的工蜂 → CSV-218')

const [otherProject] = await router.receive(gongfeng, { ...mr, deliveryId: 'delivery-2', projectId: '99' })
const [otherInstance] = await router.receive({ ...gongfeng, instance: 'git.other' }, mr)
const [otherWorkspace] = await router.receive({ ...gongfeng, workspace: 'other' }, mr)
assert.ok([otherProject, otherInstance, otherWorkspace].every(row => row.status === 'review' && !row.ticket))
console.log('另一个项目、来源实例或工作区里同号的 MR：均待判')

// 单独检验候选出口和证据冲突。这里直接投递已解码的测试事件。
const review = createRouter({
  inspect: (_scope, event) => event.id === 'unknown' ? {} : { confirmedReplyTo: ['message', 'm10'] },
  suggest: () => ['CSV-218', '隐藏事项'],
})
review.register('wecom', original => [{ ...original, original }])
review.bind(wecom, ['message', 'm10'], 'CSV-218')
review.bind(wecom, ['change', '42', '53'], 'IOS-6')
const [disagree] = await review.receive(wecom, { id: 'disagree', object: ['change', '42', '53'] })
assert.equal(disagree.status, 'review')
assert.deepEqual(disagree.candidates.sort(), ['CSV-218', 'IOS-6'])
const [wrongParent] = await review.receive(wecom, { id: 'wrong-parent', replyTo: 'm99' })
assert.equal(wrongParent.status, 'review')
const [suggestion] = await review.receive(wecom, { id: 'unknown', text: '可以了吗？' })
assert.deepEqual(suggestion, { id: 'unknown', status: 'review', candidates: ['CSV-218'] })
