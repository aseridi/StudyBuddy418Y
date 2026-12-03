import OpenAI from 'openai';
import { DEEPSEEK_MODELS as MODELS } from './models';

export function createDeepSeekClient() {
    const apiKey = process.env.DEEPSEEK_API_KEY
    if(!apiKey){
        throw new Error('DEEPSEEK_API_KEY is not set in environment variables')
    }

    return new OpenAI({
        apiKey,
        baseURL: 'https://api.deepseek.com',
    })
}


const MAX_CHARS = 40_000
const MAX_CHAT_CHARS = 100_000
const MAX_DOC_CHARS = 20_000

export type SummaryInput = { title: string; materialType: string; text: string }
export type SummaryResult = { summary: string; topics: string[] }

export type ChatMaterial = { id: string; title: string; text: string }
export type ChatInput = {
  course: { name: string; code: string | null }
  materials: ChatMaterial[]
  upcomingAssignments: { title: string; dueDate: string; status: string | null}[]
  history: { role: 'user' | 'assistant'; content: string }[]
  question: string
}
export type ChatResult = { answer: string; materialIds: string[] }

export type DraftCheckInput = {title: string; description: string | null; document?: string | null; draft: string}
export type DraftCheckResult = {score: number; feedback: string; suggestions: string[]; met: string[]; missing: string[]}


export async function summarizeMaterial(input: SummaryInput): Promise<SummaryResult> {
  const client = createDeepSeekClient()
  const text = input.text.slice(0, MAX_CHARS)

  const completion = await client.chat.completions.create({
    model: MODELS.fast, 
    response_format: { type: 'json_object' },
    // @ts-expect-error DeepSeek-only param, not in the openai SDK types
    thinking: {type: 'disabled'},
    messages: [
      {
        role: 'system',
        content:
          'You summarize course materials for a student. ' +
          'Reply with JSON only: {"summary": string, "topics": string[]}. ' +
          'summary: 1-2 short paragraphs. topics: 3 to 8 key concepts, each a few words.',
      },
      {
        role: 'user',
        content: `Title: ${input.title}\nType: ${input.materialType}\n\n${text}`,
      },
    ],
  })

  const content = completion.choices[0]?.message.content
  if (!content) throw new Error('Empty response from DeepSeek')

  let parsed
  try {
    parsed = JSON.parse(content)
  } catch {
    console.error('DeepSeek returned invald JSON', {
      finishReson: completion.choices[0]?.finish_reason,
      content,
    })
    throw new Error('DeepSeek returned invalid JSON')
  }

  return { summary: parsed.summary, topics: parsed.topics.map(String) }
}

export async function answerStudyQuestion(input: ChatInput): Promise<ChatResult> {
  const client = createDeepSeekClient()
  const perMaterial = Math.floor(MAX_CHAT_CHARS / input.materials.length)

  const materialsText = input.materials
    .map((m) => `[id: ${m.id}] ${m.title}\n${m.text.slice(0, perMaterial)}`)
    .join('\n\n')

  const assignmentText = input.upcomingAssignments
    .map((a) => `- ${a.title} (due ${a.dueDate}, status: ${a.status})`)
    .join('\n')

  const system = `You are a study assistant for the course ${input.course.name} ${input.course.code ?? ''}.
      Rules:
      - Answer the student's question using the course materials below. Keep the answers concise, at most about 300 words unless asked for more detail.
      - If the materials do not cover the question, say so, then give a general answer and label it clearly as general knowledge.
      - Reply with JSON only: {"answer": string, "materialIds": string[]}
      - materialIds are the ids of the materials your answer used, or [] if none.
      Upcoming assignments:
      ${assignmentText || '(none)'}
      Course materials:
      ${materialsText || '(no materials uploaded)'}`

  const completion = await client.chat.completions.create({
    model: MODELS.fast,
    response_format: { type: 'json_object' },
    max_tokens: 3000,
    // @ts-expect-error DeepSeek-only param, not in the openai SDK types
    thinking: { type: 'disabled' },
    messages: [
      { role: 'system', content: system },
      ...input.history,
      { role: 'user', content: input.question },
    ],
  })

  const content = completion.choices[0]?.message.content
  if (!content) throw new Error('Empty response from DeepSeek')

  const parsed = JSON.parse(content)
  if (typeof parsed.answer !== 'string' || !Array.isArray(parsed.materialIds)) {
    throw new Error('Unexpected response shape from DeepSeek')
  }

  const knownIds = input.materials.map((m) => m.id)
  const materialIds = parsed.materialIds
    .map(String)
    .filter((id: string) => knownIds.includes(id))

  return { answer: parsed.answer, materialIds }
}


export async function checkDraft(input: DraftCheckInput): Promise<DraftCheckResult> {
  const client = createDeepSeekClient()
  const text = input.draft
  const doc = input.document ? `\n\nAssignment document:\n${input.document.slice(0, MAX_DOC_CHARS)}` : ''
  const completion = await client.chat.completions.create({
  model: MODELS.fast,
  response_format: { type: 'json_object' },
  // @ts-expect-error DeepSeek-only param, not in the openai SDK types
  thinking: {type: 'disabled' },
  messages: [
    {
      role: 'system',
      content:
      'you check the assignment draft against the assignment requirements. ' +
      'reply with JSON only: {"score": number, "feedback": string, "suggestions": string[], "met": string[], "missing": string[]} ' +
      'met: each requirement the draft satisfies. missing: each requirement that is missing or weak, saying which. ' +
      'if an assignment document is given treat it as the requirements. ' +
      'keep the score between 0 and 1, and the feedback between 2-4 sentences, and 2-5 suggestions ' +
      'Do not rewrite or complete the work for the student; point out what to improve. ' + 
      'score: how well the draft meets the requirements (1= fully meets them).'
    },
    {
      role: 'user',
      content: `Title: ${input.title}\nDescription: ${input.description ?? '(none)'}\n${doc}\n\nDraft: ${text}`,
    },
  ],
})

  const content = completion.choices[0]?.message.content
  if(!content) throw new Error('Empty response from DeepSeek')
  
    let parsed 
    try {
      parsed = JSON.parse(content)
    } catch {
      console.error('DeepSeek returned invalid JSON', {
        finishReason: completion.choices[0]?.finish_reason,
        content,
      })
      throw new Error('DeepSeek returned invalid JSON')
    }

    if(typeof parsed.score !== 'number' || typeof parsed.feedback !== 'string') {
      throw new Error('Unexpected response shape from DeepSeek')
    }
    const score = Math.min(1, Math.max(0, parsed.score))
    const suggestions = Array.isArray(parsed.suggestions) ? parsed.suggestions.map(String) : []
    const met = Array.isArray(parsed.met) ? parsed.met.map(String) : []
    const missing = Array.isArray(parsed.missing) ? parsed.missing.map(String) : []

    return { score, feedback: parsed.feedback, suggestions, met, missing}
}