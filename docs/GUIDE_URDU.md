# PPT.ai — Roman Urdu Guide

Yeh guide is liye hai ke tum poora project aasani se samajh sako.

## 1. Yeh project kya karta hai?
Tum ek topic ya text likhte ho (jaise "Startup pitch for a food delivery app"), slides ki ginti, style, tone aur layout chunte ho. AI (Gemini) slides bana deta hai. Tum unhe dekh sakte ho, dobara generate kar sakte ho, aur PowerPoint file download kar sakte ho.

## 2. Pehli baar chalane ke steps
1. `npm install`
2. `cp .env.example .env.local` — phir file kholo aur values bharo.
3. `npm run dev`
4. Naye terminal mein: `npx inngest-cli@latest dev` (iske baghair slides generate nahi hongi — AI ka kaam isi background service mein hota hai).
5. Browser mein `http://localhost:3000`.

## 3. Mujhe kaunsi keys chahiye? (kahan se milengi)
- **MONGODB_URI** — mongodb.com Atlas par free cluster banao → Connect → Drivers.
- **GOOGLE_GENERATIVE_AI_API_KEY** — aistudio.google.com → "Get API key".
- **GITHUB_CLIENT_ID/SECRET** — GitHub → Settings → Developer settings → OAuth Apps. Callback: `http://localhost:3000/api/auth/callback/github`.
- **GOOGLE_CLIENT_ID/SECRET** — Google Cloud Console → Credentials → OAuth client. Callback: `http://localhost:3000/api/auth/callback/google`.
- **BETTER_AUTH_SECRET** — terminal mein `openssl rand -base64 32`.
- **IMAGEKIT_BASE_URL** — imagekit.io account se (optional; na ho to slides bina image).
- **INNGEST keys** — sirf deploy ke waqt inngest.com se.

## 4. Folder ka matlab
- `app/` — pages aur API routes.
- `components/` — screen ke hisse (navbar, cards, slideshow).
- `hooks/` — data lane wale React Query hooks.
- `lib/actions/` — server par chalne wale functions (create, delete, regenerate).
- `lib/inngest/functions.ts` — **sab se important**: AI slides yahan banti hain.
- `lib/models/` — database ke tables (Presentation, Slide).
- `lib/export-pptx.ts` — PowerPoint download.

## 5. Ek presentation banne ka safar
1. Tum "Generate" dabate ho.
2. Server Action input check karta hai aur database mein presentation save karta hai (status = GENERATING).
3. Inngest ko event jata hai. Wo Gemini se slides mangta hai, database mein save karta hai, status = COMPLETED.
4. Agar kuch fail ho jaye to 2 dafa dobara koshish hoti hai; phir bhi fail ho to status = FAILED (ab yeh fix kar diya gaya hai — pehle "Generating" mein atak jata tha).
5. Page har dafa data dobara le kar slides dikhata hai.

## 6. Maine kya complete/theek kiya
- **Failure handling**: generation fail hone par status `FAILED` ho jata hai (pehle kabhi nahi hota tha).
- **`.env.example`** add ki aur `.gitignore` mein allow kiya — ab pata hai kaunsi keys chahiye.
- **Security**: `BETTER_AUTH_SECRET` ka weak default production mein ab error deta hai.
- **Cleanup**: `functions.ts` se purana commented mock code hata diya.
- **Documentation**: README aur yeh guide.

## 7. Aam masail
| Masla | Hal |
|---|---|
| Slides generate nahi hoti, "Generating" rehta hai | Inngest dev server chal raha hai? Gemini key sahi hai? Quota khatam to nahi? |
| Login ke baad error | OAuth callback URL aur `trustedOrigins` (`lib/auth.ts`) check karo |
| Build par `MONGODB_URI` error | `.env.local` mein set karo |
| Slides par image nahi | `IMAGEKIT_BASE_URL` set karo |

## 8. Aage kya ho sakta hai (suggestions)
- Slide ko directly edit karne ki facility.
- Tests (Zod schemas aur server actions ke).
- Deploy ke baad `trustedOrigins` ko env var se lena.
