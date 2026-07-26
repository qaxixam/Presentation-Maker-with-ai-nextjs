import { Output, generateText } from 'ai'
import { google } from '@ai-sdk/google'
import { z } from 'zod'
import dbConnect from '@/lib/db'
import { Presentation } from '@/lib/models/Presentation'
import { Slide } from '@/lib/models/Slide'
import { inngest } from './client'

// ---------------------------------------------------------------------------
// Image Generation Utility (ImageKit)
// ---------------------------------------------------------------------------

function buildImageKitUrl(prompt: string, filename: string): string {
  const baseUrl = process.env.IMAGEKIT_BASE_URL
  if (!baseUrl) return ""

  const sanitizedPrompt = prompt
    .replace(/[^\w\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)

  return `${baseUrl}/ik-genimg-prompt-${encodeURIComponent(sanitizedPrompt)}/${filename}.jpg?tr=w-1280,h-720`
}

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

const slideSchema = z.object({
  title: z.string().describe('Slide title'),
  content: z.string().describe('Main content / bullet points for the slide'),
  notes: z.string().optional().describe('Speaker notes'),
  imagePrompt: z
    .string()
    .describe(
      'A concise prompt to generate an illustration for this slide (professional, clean style, no text in image)',
    ),
})

const slidesResponseSchema = z.object({
  slides: z.array(slideSchema),
})

// ---------------------------------------------------------------------------
// Inngest Function
// ---------------------------------------------------------------------------

export const generatePresentation = inngest.createFunction(
  {
    id: 'generate-presentation',
    triggers: [{ event: 'presentation/generate' }],
    retries: 2,
  },
  async ({ event, step }) => {
    const { presentationId } = event.data as { presentationId: string }

    await dbConnect();

    const presentation = await step.run('fetch-presentation', async () => {
      const p = await Presentation.findById(presentationId);
      if (!p) throw new Error('Presentation not found')
      return JSON.parse(JSON.stringify(p))
    })

    await step.run('mark-generating', async () => {
      await Presentation.findByIdAndUpdate(presentationId, { status: 'GENERATING' })
    })

    const { slides } = await step.run('generate-slides-content', async () => {
      const systemPrompt = `You are an expert presentation designer. Given a user's content/prompt, create a compelling presentation.

        Style: ${presentation.style}
        Tone: ${presentation.tone}
        Layout preference: ${presentation.layout}
        Number of slides requested: ${presentation.slideCount}

        Guidelines:
        - Create exactly ${presentation.slideCount} slides
        - First slide should be a title slide
        - Last slide should be a summary or call-to-action
        - Keep content concise and impactful
        - For imagePrompt, describe a professional illustration that complements the slide (no text in images)
        `

      const result = await generateText({
           model: google('gemini-2.0-flash'),
        output: Output.object({ schema: slidesResponseSchema }),
        system: systemPrompt,
        prompt: presentation.prompt,
      })

      return result.output
    })
    //     const { slides } = await step.run('generate-slides-content', async () => {
    //   // 🟢 We use hardcoded mock data to completely bypass the Gemini API Quota wall
    //   return {
    //     slides: [
    //       {
    //         title: `Welcome to ${presentation.prompt || "Your Presentation"}`,
    //         content: "This presentation was generated automatically using local system environments.",
    //         notes: "Introduce the main theme of the presentation and welcome the target audience.",
    //         imagePrompt: "A sleek modern office workspace with minimalist furniture and vibrant ambient lighting"
    //       },
    //       {
    //         title: "Core Objectives and Strategy",
    //         content: "Maximize operational workflows while minimizing production and development overhead bottlenecks.",
    //         notes: "Elaborate heavily on execution timelines and project requirements.",
    //         imagePrompt: "Abstract interconnected digital gears glowing on a dark minimalist background"
    //       },
    //       {
    //         title: "Future Milestones and Next Steps",
    //         content: "Iterate on functional features based on rapid user testing, interface redesigns, and continuous feedback loop patterns.",
    //         notes: "Summarise the action plan and prompt user questions.",
    //         imagePrompt: "A clean upward trending financial bar chart under bright corporate illumination"
    //       }
    //     ]
    //   }
    // })


    await step.run('delete-old-slides', async () => {
      await Slide.deleteMany({ presentationId })
    })

    await step.run('create-slides', async () => {
      const slideData = slides.map((s, i) => ({
        presentationId,
        order: i,
        title: s.title,
        content: s.content,
        notes: s.notes || null,
        imagePrompt: s.imagePrompt,
        imageUrl: buildImageKitUrl(s.imagePrompt, `slide-${presentationId}-${i}`),
      }))

      await Slide.insertMany(slideData)
    })

    await step.run('mark-completed', async () => {
      await Presentation.findByIdAndUpdate(presentationId, { status: 'COMPLETED' })
    })

    return { success: true, slideCount: slides.length }
  },
)
