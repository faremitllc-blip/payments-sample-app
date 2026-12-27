import type { AgentBlock, AgentMessage } from './agentRules'

/**
 * Talks to Google Gemini (generateContent). Pure conversion helpers live here
 * too, so they can be tested without the network.
 */

type Part = Record<string, any>
interface GeminiContent {
  role: 'user' | 'model'
  parts: Part[]
}

/** Our conversation, in the shape Gemini expects. */
export function toGeminiContents(messages: AgentMessage[]): GeminiContent[] {
  // For each tool call, what Gemini called it, so the answer can say so too.
  const calls = new Map<string, { name: string; id?: string }>()
  const contents: GeminiContent[] = []

  for (const message of messages) {
    if (message.role === 'assistant') {
      if (message.raw) {
        const call = message.raw.parts.find((p) => p.functionCall)
        const block = message.content.find((b) => b.type === 'tool_use')
        if (call && block && block.id) {
          calls.set(block.id, { name: call.functionCall.name, id: call.functionCall.id })
        }
        contents.push({ role: 'model', parts: message.raw.parts })
        continue
      }
      const parts: Part[] = []
      for (const block of message.content) {
        if (block.type === 'text' && block.text) {
          parts.push({ text: block.text })
        } else if (block.type === 'tool_use' && block.id && block.name) {
          calls.set(block.id, { name: block.name })
          parts.push({ functionCall: { name: block.name, args: block.input || {} } })
        }
      }
      contents.push({ role: 'model', parts })
      continue
    }

    const parts: Part[] = []
    for (const block of message.content) {
      if (block.type === 'tool_result' && block.tool_use_id) {
        const call = calls.get(block.tool_use_id)
        parts.push({
          functionResponse: {
            ...(call?.id ? { id: call.id } : {}),
            name: call?.name || 'unknown',
            response: block.is_error ? { error: block.content } : { output: block.content },
          },
        })
      } else if (block.type === 'text' && block.text) {
        parts.push({ text: block.text })
      }
    }
    contents.push({ role: 'user', parts })
  }
  return contents
}

export interface GeminiTurn {
  blocks: AgentBlock[]
  raw: { role: 'model'; parts: Part[] } | null
}

/**
 * Reads Gemini's reply. Only the first tool call is kept (any extra ones are
 * dropped before the turn is stored), so each approval stands on its own.
 */
export function parseGeminiReply(reply: any, newId: () => string): GeminiTurn {
  const parts: Part[] = reply?.candidates?.[0]?.content?.parts || []
  const kept: Part[] = []
  const blocks: AgentBlock[] = []
  let called = false

  for (const part of parts) {
    if (called || !part || typeof part !== 'object') {
      continue
    }
    if (part.functionCall && typeof part.functionCall.name === 'string') {
      called = true
      kept.push(part)
      const args = part.functionCall.args && typeof part.functionCall.args === 'object' ? part.functionCall.args : {}
      blocks.push({
        type: 'tool_use',
        id: String(part.functionCall.id || newId()).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80),
        name: part.functionCall.name,
        input: args,
      })
    } else {
      kept.push(part)
      if (typeof part.text === 'string' && part.text.trim() && !part.thought) {
        blocks.push({ type: 'text', text: part.text })
      }
    }
  }

  return { blocks, raw: kept.length > 0 ? { role: 'model', parts: kept } : null }
}

// If the configured model has been shut down or is overloaded ("high demand"),
// these current ones are tried next, so the assistant keeps working.
// The light model is listed second: it is the fastest and usually the least busy.
const FALLBACK_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash']
// Used when GEMINI_MODEL is not set: the light model answers fastest.
export const DEFAULT_MODEL = 'gemini-3.1-flash-lite'

export async function callGemini(options: {
  apiKey: string
  model: string
  system: string
  messages: AgentMessage[]
  tools: unknown
}): Promise<any> {
  const first = options.model.replace(/^models\//, '')
  const candidates = [first, ...FALLBACK_MODELS.filter((m) => m !== first)]
  let lastDetail = ''
  let lastStatus = 0
  // The whole call must finish well inside the server's time limit, so each
  // attempt gets only what is left of this budget.
  const deadline = Date.now() + 32_000

  for (const model of candidates) {
    const left = deadline - Date.now()
    if (left < 3_000) {
      if (!lastStatus) lastStatus = 503
      break
    }
    try {
      const call = (thinking: boolean) =>
        $fetch<any>(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: { 'x-goog-api-key': options.apiKey, 'content-type': 'application/json' },
            body: {
              systemInstruction: { parts: [{ text: options.system }] },
              contents: toGeminiContents(options.messages),
              tools: options.tools,
              toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
              generationConfig: {
                maxOutputTokens: 700,
                temperature: 0.4,
                // Little hidden "thinking" keeps answers quick. Chat does not need more.
                ...(thinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
              },
            },
            timeout: Math.min(11_000, deadline - Date.now()),
          },
        )
      try {
        return await call(true)
      } catch (err: any) {
        // A model that does not know this setting says so with a 400. Ask again without it.
        const said = String(err?.data?.error?.message || '').toLowerCase()
        if (Number(err?.statusCode) === 400 && said.includes('think')) return await call(false)
        throw err
      }
    } catch (err: any) {
      lastStatus = Number(err?.statusCode) || 0
      lastDetail = String(err?.data?.error?.message || err?.message || '').slice(0, 160)
      console.error('Gemini request failed', model, lastStatus, lastDetail)
      // A missing or overloaded model is worth trying another model for.
      // Anything else (bad key, bad request) would fail the same way everywhere.
      // A timeout has no status (0): the model was too slow, so try the next one.
      if (![0, 404, 429, 500, 502, 503, 504].includes(lastStatus)) break
      // Another model is not busy just because this one is, so move straight on to it.
    }
  }

  const status = lastStatus
  const base =
    status === 401 || status === 403
      ? 'The assistant key was not accepted. Check GEMINI_API_KEY'
      : status === 404
        ? 'None of the assistant models were found. Set GEMINI_MODEL to a current model such as gemini-3.8-flash'
        : status === 0 || status === 429 || status === 503
          ? 'The assistant is busy right now. Please try again in a moment'
          : status === 400
            ? 'The assistant could not read the conversation. Start a new chat'
            : 'The assistant could not answer right now'
  throw createError({
    statusCode: 502,
    statusMessage: lastDetail ? `${base} (Google said: ${lastDetail})` : base,
  })
}
