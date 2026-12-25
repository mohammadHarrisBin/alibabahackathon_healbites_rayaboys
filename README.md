# HealBites

![HealBites banner](docs/banner.png)

HealBites is a food and health app: upload a photo of a meal, pick the health conditions you care about (high blood pressure, gout, diabetes, heart disease, obesity), and get a nutrition breakdown with risk levels and recommendations. Built at the Alibaba Cloud hackathon with Qwen-VL.

## Screenshots

![Upload screen](docs/screenshots/01-upload.jpg)

![Nutrition analysis](docs/screenshots/02-analysis.jpg)

![Recommendations](docs/screenshots/03-recommendations.jpg)

## What was broken and what changed

- **The homepage was the Next.js starter page.** `/` now redirects to `/main`, where the app lives.
- **It crashed without keys.** The OpenAI client was created at module load with `apiKey: undefined`, so every action failed. The client is now created only when `API_KEY` and `BASE_URL` are set.
- **Uploads failed for normal phone photos.** Server actions had the default 1 MB body limit, so any real food photo gave "An error occurred during upload". The limit is now 10 MB, and the error message says so if a file is still too big.
- **No Alibaba OSS account? Uploads still work.** Without OSS settings the image is saved to `.data/uploads/` and served through `/api/uploads/<name>` (Next does not serve files added to `public/` at runtime). With OSS settings it uploads to OSS as before.
- **Demo analysis.** Without an AI key (or if the model call fails) the app returns a fixed sample estimate for six common dishes (chicken rice, nasi lemak, laksa, salad bowl, burger and fries, fish soup). The dish is picked from words in your prompt. Ingredients list starts with "Sample:" so it is clear this is not a real model reply. This is not medical advice.

With `API_KEY`, `BASE_URL` and the OSS variables set, the app calls `qwen2.5-vl-72b-instruct` (override with `VISION_MODEL`) and stores images on OSS, same as the hackathon version.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 (it redirects to `/main`). Upload any food photo and the demo analysis appears.

Production: `npm run build && npm start`.

## Environment (optional)

| Variable | Used for |
| --- | --- |
| `API_KEY`, `BASE_URL` | Alibaba Model Studio OpenAI-compatible endpoint for Qwen-VL |
| `VISION_MODEL` | Model id (default `qwen2.5-vl-72b-instruct`) |
| `OSS_REGION`, `OSS_ACCESS_KEY_ID`, `OSS_ACCESS_SECRET_KEY`, `BUCKET_NAME` | Alibaba OSS image storage |

See `env.example` for the layout.

## Hosting

HealBites is a Next.js server app (server actions and API routes), so it needs a Node host such as Vercel.

## Stack

Next.js 15 App Router, React 19, Tailwind CSS 4, Recharts, Lucide icons, OpenAI SDK, ali-oss.

## License

MIT
