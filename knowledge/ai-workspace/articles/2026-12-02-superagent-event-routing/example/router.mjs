import rulesEngine from 'json-rules-engine'

const { Engine } = rulesEngine
const equal = (fact, value) => ({ fact, operator: 'equal', value })
const rules = [
  {
    conditions: { all: [equal('confirmed', true), equal('matches', 1), equal('needsDecision', false)] },
    event: { type: 'evidence' },
  },
  {
    conditions: { all: [equal('standaloneAck', true), equal('confirmed', false), equal('needsDecision', false)] },
    event: { type: 'quiet' },
  },
]

function textId(value) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('标识必须是非空字符串')
  return value
}

function namespace({ workspace, source, instance }) {
  return [workspace, source, instance].map(textId)
}

function bindingKey(scope, reference) {
  if (!Array.isArray(reference) || reference.length < 2) throw new TypeError('引用需要对象类型和稳定标识')
  return JSON.stringify([...namespace(scope), ...reference.map(textId)])
}

// 单进程教学实现。scope 由接收端在验签或鉴权后指定，不从外部消息正文提取。
export function createRouter({ inspect = () => ({}), suggest } = {}) {
  const adapters = new Map()
  const bindings = new Map()
  const candidatesByScope = new Map()
  const inbox = new Map()

  function register(source, decode) {
    textId(source)
    if (typeof decode !== 'function' || adapters.has(source)) throw new TypeError('适配器无效或已注册')
    adapters.set(source, decode)
  }

  function bind(scope, reference, ticket) {
    textId(ticket)
    const key = bindingKey(scope, reference)
    const scopeKey = JSON.stringify(namespace(scope))
    if (!bindings.has(key)) bindings.set(key, new Set())
    if (!candidatesByScope.has(scopeKey)) candidatesByScope.set(scopeKey, new Set())
    bindings.get(key).add(ticket)
    candidatesByScope.get(scopeKey).add(ticket)
  }

  async function decide(scope, event) {
    const result = { id: event.id, status: 'review', candidates: [] }
    try {
      const facts = await inspect(scope, event)
      // object 表示适配器确认的对象自身状态变更；引用正文中出现的编号应另外核对。
      // 人工可在缺少机器可读引用时确认原话。已有原生父消息时，人工确认必须与之相符。
      if (facts.confirmedReplyTo && facts.confirmedReplyTo[0] !== 'message') {
        throw new TypeError('已核实回复必须指向一条原始消息')
      }
      const references = [event.object, facts.confirmedReplyTo].filter(Boolean)
      const targets = references.map(ref => bindings.get(bindingKey(scope, ref)) ?? new Set())
      const matches = [...new Set(targets.flatMap(group => [...group]))]
      const conflictingParent = event.replyTo && facts.confirmedReplyTo
        && JSON.stringify(facts.confirmedReplyTo) !== JSON.stringify(['message', event.replyTo])
      if (conflictingParent) return { ...result, reason: '人工确认与原生回复目标冲突' }
      const { events } = await new Engine(rules).run({
        confirmed: references.length > 0,
        matches: matches.length,
        needsDecision: facts.needsDecision === true || targets.some(group => group.size === 0),
        standaloneAck: event.text === '收到' && !event.replyTo && facts.awaitingReply === false,
      })
      if (events.some(({ type }) => type === 'evidence')) {
        return { id: event.id, status: 'evidence', ticket: matches[0] }
      }
      if (events.some(({ type }) => type === 'quiet')) return { id: event.id, status: 'quiet' }
      result.candidates = matches
      if (!matches.length && suggest) {
        const visible = candidatesByScope.get(JSON.stringify(namespace(scope))) ?? new Set()
        const proposed = await suggest(scope, event, [...visible])
        result.candidates = [...new Set(proposed)].filter(id => visible.has(id))
      }
    } catch (error) {
      // 上下文或候选服务故障时，原件仍可查，返回待判给调用方。
      result.reason = error.message
    }
    return result
  }

  async function receive(scope, payload) {
    const prefix = namespace(scope)
    const decode = adapters.get(scope.source)
    if (!decode) throw new Error('来源未注册')
    const results = []
    for (const event of await decode(payload)) {
      const key = JSON.stringify([...prefix, textId(event.id)])
      if (!Object.hasOwn(event, 'original')) throw new TypeError('解码结果缺少原件')
      if (inbox.has(key)) {
        await inbox.get(key).decision
        results.push({ id: event.id, status: 'duplicate' })
        continue
      }
      const original = structuredClone(event.original)
      const decision = decide(scope, event)
      inbox.set(key, { original, decision })
      results.push(await decision)
    }
    return results
  }

  function original(scope, id) {
    return structuredClone(inbox.get(JSON.stringify([...namespace(scope), textId(id)]))?.original)
  }

  return { register, bind, receive, original }
}
