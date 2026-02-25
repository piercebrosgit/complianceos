import { generateContent } from './models'
import { retryWithBackoff } from './retry-handler'
import { debugLog } from '@/lib/utils/debug-logger'

const SRC = 'ai/generate-training'

interface GenerateTrainingInput {
  courseTitle: string
  policyDomain: string
  policyContent?: string
}

interface GeneratedModule {
  title: string
  content_html: string
  quiz_questions: Array<{
    question: string
    options: string[]
    correct_index: number
    explanation: string
  }>
}

interface GeneratedTraining {
  modules: GeneratedModule[]
}

export async function generateTrainingContent(
  input: GenerateTrainingInput
): Promise<GeneratedTraining> {
  const { courseTitle, policyDomain, policyContent } = input

  const domainLabel = policyDomain
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())

  debugLog.info(SRC, 'generateTrainingContent called', {
    courseTitle,
    policyDomain,
    hasPolicyContent: !!policyContent,
    contentLength: policyContent?.length ?? 0,
  })

  const policyBlock = policyContent
    ? `\n## SOURCE POLICY CONTENT\nUse the following policy content as the basis for training material:\n\n${policyContent.slice(0, 12000)}\n`
    : ''

  const prompt = `You are a compliance training content specialist. Generate training course modules for "${courseTitle}" covering the ${domainLabel} policy domain.

${policyBlock}

Create 3-5 training modules. Each module should be a self-contained lesson that takes approximately 5-10 minutes to complete.

For each module, generate:
1. A clear lesson title
2. HTML content for the lesson (use <h3>, <p>, <ul>, <li>, <strong>, <em>, <blockquote> tags)
3. 3-5 quiz questions to test comprehension

FORMATTING RULES for lesson content:
- Start each module with a brief overview paragraph
- Use bullet lists for key points and requirements
- Use numbered lists for procedures and steps
- Use <blockquote> for important notes or warnings
- Use <strong> for key terms
- Include practical examples relevant to the policy domain
- Keep language accessible — training is for all employees, not just GRC specialists
- Each module should be 300-500 words of HTML content

OUTPUT FORMAT — respond with valid JSON only:
{
  "modules": [
    {
      "title": "Module title",
      "content_html": "<h3>Lesson Overview</h3><p>...</p>",
      "quiz_questions": [
        {
          "question": "What is the primary purpose of...",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correct_index": 0,
          "explanation": "Option A is correct because..."
        }
      ]
    }
  ]
}

Generate the training content now.`

  const startTime = Date.now()
  try {
    const result = await retryWithBackoff(async () => {
      debugLog.info(SRC, 'Calling generateContent (policy_generation)')
      return generateContent('policy_generation', prompt)
    })

    const duration = Date.now() - startTime
    debugLog.info(SRC, 'generateTrainingContent complete', {
      resultLength: result.length,
      durationMs: duration,
    })

    // Parse JSON from the response
    const jsonMatch = result.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('AI response did not contain valid JSON')
    }

    const parsed = JSON.parse(jsonMatch[0]) as GeneratedTraining

    if (!parsed.modules || !Array.isArray(parsed.modules)) {
      throw new Error('AI response missing modules array')
    }

    return parsed
  } catch (err) {
    const duration = Date.now() - startTime
    debugLog.error(SRC, 'generateTrainingContent FAILED', {
      error: err instanceof Error ? err.message : String(err),
      durationMs: duration,
    })
    throw err
  }
}
