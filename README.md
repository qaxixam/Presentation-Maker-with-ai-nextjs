# PPT.ai — AI Presentation Maker

Text/prompt do, AI (Google Gemini) slides bana deta hai, aur tum unhe browser mein dekh sakte ho, edit/regenerate kar sakte ho, aur `.pptx` download kar sakte ho.

> Roman Urdu mein step-by-step samajhne ke liye dekho: [`docs/GUIDE_URDU.md`](docs/GUIDE_URDU.md)

## Features

- GitHub / Google login (better-auth)
- Prompt + slide count + style / tone / layout se presentation generate
- Background generation (Inngest) — UI status dikhata hai: Draft / Generating / Ready / Failed
- Har slide ke liye AI image (ImageKit)
- Slideshow modal, regenerate, edit settings, delete
- PowerPoint (`.pptx`) export (pptxgenjs)
- Templates: Business Proposal, Educational Lesson, Startup Pitch

## Tech stack

| Cheez | Use |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Radix/Base UI, lucide-react |
| Data fetching | TanStack Query + axios, Next.js Server Actions |
| Auth | better-auth (MongoDB adapter, Google + GitHub) |
| DB | MongoDB (mongoose models + native client for auth) |
| AI | Vercel AI SDK + `@ai-sdk/google` (`gemini-2.0-flash`) |
| Jobs | Inngest |
| Images | ImageKit AI image generation URLs |
| Export | pptxgenjs |

## Setup

1. Dependencies:
   ```bash
   npm install
   ```
2. Env file banao:
   ```bash
   cp .env.example .env.local
   ```
   Phir values bharo (neeche table dekho).
3. Dev server:
   ```bash
   npm run dev
   ```
4. Doosre terminal mein Inngest dev server (generation ke liye **zaroori**):
   ```bash
   npx inngest-cli@latest dev
   ```
   Phir http://localhost:8288 par function `generate-presentation` register hona chahiye (app `/api/inngest` expose karti hai).
5. http://localhost:3000 kholo.

### Environment variables

| Variable | Zaroori? | Kya hai |
|---|---|---|
| `MONGODB_URI` | Haan | MongoDB connection string |
| `BETTER_AUTH_SECRET` | Production mein haan | Session signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` | Haan | App ka base URL |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Google login ke liye | OAuth app credentials |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub login ke liye | OAuth app credentials |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Haan | Gemini API key |
| `INNGEST_EVENT_KEY` / `INNGEST_SIGNING_KEY` | Production mein | Inngest Cloud keys (local dev mein khali) |
| `IMAGEKIT_BASE_URL` | Optional | Na ho to slides bina image ke banengi |

OAuth callback URL: `<BETTER_AUTH_URL>/api/auth/callback/google` aur `.../github`.
Naye domain par deploy karo to `lib/auth.ts` ki `trustedOrigins` list mein add karo.

## Project structure

```
app/
  page.tsx                      Home (login check -> HomePageClient)
  login/page.tsx                Login page
  presentations/[id]/page.tsx   Presentation detail
  api/auth/[...all]/            better-auth handler
  api/presentations/            GET list (current user)
  api/presentations/[id]/       GET detail + slides
  api/inngest/                  Inngest webhook endpoint
components/                     UI (home, detail, slideshow, cards, navbar ...)
hooks/use-presentations.ts      React Query hooks (list, detail, create/update/delete/regenerate)
lib/
  actions/presentations.ts      Server Actions (create, update, delete, regenerate)
  inngest/functions.ts          AI generation pipeline
  models/                       Mongoose: Presentation, Slide
  schemas.ts                    Zod validation
  constants.ts                  Styles, tones, layouts, templates
  export-pptx.ts                .pptx export
  auth.ts / auth-client.ts      better-auth server/client
  db.ts / mongodb.ts            Mongoose connection / native MongoClient
```

## Kaise kaam karta hai (flow)

1. User form submit karta hai → `createPresentationAction` (Server Action) input ko Zod se validate karta hai.
2. `Presentation` document `status: GENERATING` ke saath save hota hai, aur Inngest event `presentation/generate` bheja jata hai.
3. Inngest function `generate-presentation` (steps): fetch → Gemini se structured slides (title, content, notes, imagePrompt) → purani slides delete → nayi slides insert (ImageKit URL ke saath) → status `COMPLETED`.
4. Agar 2 retries ke baad bhi fail ho to `onFailure` status `FAILED` kar deta hai (UI "Generation failed" dikhata hai; Regenerate se dobara try karo).
5. Frontend React Query se detail poll/refetch karke slides dikhata hai.

Security: har query/mutation `userId` se scoped hai — user sirf apni presentations dekh/badal sakta hai.

## Scripts

```bash
npm run dev     # development
npm run build   # production build
npm run start   # production server
npm run lint    # eslint
```

## Deploy (Vercel)

1. Repo Vercel se connect karo, saare env vars daalo.
2. Inngest Cloud mein app sync karo: `https://<your-domain>/api/inngest`.
3. Google/GitHub OAuth callback URLs aur `trustedOrigins` update karo.

## Known limitations

- Image generation ImageKit URL par depend karti hai (lazy generate hoti hai pehli request par).
- Gemini free quota khatam ho to generation fail hoke `FAILED` ho jati hai.
- Slides ka inline edit abhi nahi — sirf settings badal kar regenerate hota hai.
- Automated tests nahi hain.
