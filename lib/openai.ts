import OpenAI from 'openai'
import { z } from 'zod'
import crypto from 'crypto'

// Lazy initialization to avoid errors at build time
let openaiClient: OpenAI | null = null

function getOpenAI(): OpenAI {
  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  }
  return openaiClient
}

// Fixed model for all generations
const GENERATION_MODEL = 'gpt-4o-mini'
const EVALUATION_MODEL = 'gpt-4o-mini'
const MAX_OUTPUT_TOKENS = 1024

export interface GenerationResult {
  text: string
  model: string
  params: Record<string, unknown>
  hash: string
}

export interface DrillConstraints {
  maxWords?: number
  minWords?: number
  requiredElements?: string[]
  forbiddenWords?: string[]
  tone?: string
  genre?: string
}

export async function generateText(
  drillPrompt: string,
  drillConstraints: DrillConstraints,
  userContext?: string,
  instruction?: string
): Promise<GenerationResult> {
  const constraintText = formatConstraints(drillConstraints)

  const systemPrompt = `You are a creative writing assistant participating in a writing drill.

DRILL PROMPT:
${drillPrompt}

CONSTRAINTS:
${constraintText}

Generate creative, high-quality writing that follows the drill prompt and constraints. Be original and engaging.`

  const userPrompt = instruction
    ? `${instruction}${userContext ? `\n\nCurrent context:\n${userContext}` : ''}`
    : userContext
      ? `Continue or improve this text:\n${userContext}`
      : 'Generate a compelling piece of writing based on the drill prompt.'

  const params = {
    model: GENERATION_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    temperature: 0.8,
  }

  const response = await getOpenAI().chat.completions.create({
    ...params,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  })

  const text = response.choices[0]?.message?.content || ''
  const hash = crypto.createHash('sha256').update(text).digest('hex')

  return {
    text,
    model: GENERATION_MODEL,
    params,
    hash,
  }
}

function formatConstraints(constraints: DrillConstraints): string {
  const parts: string[] = []

  if (constraints.maxWords) {
    parts.push(`- Maximum ${constraints.maxWords} words`)
  }
  if (constraints.minWords) {
    parts.push(`- Minimum ${constraints.minWords} words`)
  }
  if (constraints.requiredElements?.length) {
    parts.push(`- Must include: ${constraints.requiredElements.join(', ')}`)
  }
  if (constraints.forbiddenWords?.length) {
    parts.push(`- Cannot use: ${constraints.forbiddenWords.join(', ')}`)
  }
  if (constraints.tone) {
    parts.push(`- Tone: ${constraints.tone}`)
  }
  if (constraints.genre) {
    parts.push(`- Genre: ${constraints.genre}`)
  }

  return parts.length > 0 ? parts.join('\n') : 'No specific constraints.'
}

// Zod schema for evaluation scores
export const EvaluationScoreSchema = z.object({
  clarity: z.number().min(0).max(10),
  voice_consistency: z.number().min(0).max(10),
  constraint_adherence: z.number().min(0).max(10),
  originality: z.number().min(0).max(10),
  edit_quality: z.number().min(0).max(10),
})

export const EvaluationResultSchema = z.object({
  scores: EvaluationScoreSchema,
  feedback: z.object({
    clarity: z.string(),
    voice_consistency: z.string(),
    constraint_adherence: z.string(),
    originality: z.string(),
    edit_quality: z.string(),
  }),
  overall_summary: z.string(),
})

export type EvaluationResult = z.infer<typeof EvaluationResultSchema>

export async function evaluateSubmission(
  drillPrompt: string,
  drillConstraints: DrillConstraints,
  drillRubric: Record<string, string>,
  finalText: string,
  beforeText?: string
): Promise<EvaluationResult> {
  const constraintText = formatConstraints(drillConstraints)

  const systemPrompt = `You are an expert writing evaluator. Score submissions on a rubric of 0-10 for each dimension.

DRILL PROMPT:
${drillPrompt}

CONSTRAINTS:
${constraintText}

RUBRIC GUIDELINES:
${Object.entries(drillRubric).map(([k, v]) => `- ${k}: ${v}`).join('\n')}

You MUST respond with valid JSON matching this exact structure:
{
  "scores": {
    "clarity": <0-10>,
    "voice_consistency": <0-10>,
    "constraint_adherence": <0-10>,
    "originality": <0-10>,
    "edit_quality": <0-10>
  },
  "feedback": {
    "clarity": "<1-2 sentence feedback>",
    "voice_consistency": "<1-2 sentence feedback>",
    "constraint_adherence": "<1-2 sentence feedback>",
    "originality": "<1-2 sentence feedback>",
    "edit_quality": "<1-2 sentence feedback>"
  },
  "overall_summary": "<2-3 sentence overall assessment>"
}`

  const userPrompt = beforeText
    ? `ORIGINAL TEXT (before editing):
${beforeText}

FINAL SUBMISSION:
${finalText}

Evaluate the final submission, considering the quality of edits made from the original.`
    : `SUBMISSION:
${finalText}

Evaluate this submission.`

  const response = await getOpenAI().chat.completions.create({
    model: EVALUATION_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    temperature: 0.3,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ],
  })

  const content = response.choices[0]?.message?.content || '{}'

  try {
    const parsed = JSON.parse(content)
    return EvaluationResultSchema.parse(parsed)
  } catch {
    // Fallback to heuristic scoring if JSON parsing fails
    return createFallbackEvaluation(finalText, drillConstraints)
  }
}

function createFallbackEvaluation(text: string, constraints: DrillConstraints): EvaluationResult {
  const wordCount = text.split(/\s+/).length

  // Simple heuristic scoring
  let constraintScore = 7
  if (constraints.maxWords && wordCount > constraints.maxWords) {
    constraintScore -= 2
  }
  if (constraints.minWords && wordCount < constraints.minWords) {
    constraintScore -= 2
  }

  return {
    scores: {
      clarity: 6,
      voice_consistency: 6,
      constraint_adherence: constraintScore,
      originality: 6,
      edit_quality: 6,
    },
    feedback: {
      clarity: 'The writing is reasonably clear.',
      voice_consistency: 'The voice is consistent throughout.',
      constraint_adherence: constraintScore >= 7
        ? 'Constraints were generally followed.'
        : 'Some constraints may not have been fully met.',
      originality: 'The piece shows some creative elements.',
      edit_quality: 'Editing quality appears adequate.',
    },
    overall_summary: 'This submission demonstrates competent writing skills. The evaluation was performed using fallback heuristics due to technical issues. Please consider this a preliminary assessment.',
  }
}
