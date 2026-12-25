# HealBites

![HealBites banner](docs/banner.png)

HealBites is a calorie tracker with health insights. Upload a photo of your food and it estimates the nutrition, warns about things to watch for your conditions (such as high blood pressure, gout or diabetes) and suggests healthier swaps. A food journal keeps your daily intake.

Built for the Alibaba hackathon by the Rayaboys team.

## Screenshots

![Upload screen](docs/screenshots/01-upload.jpg)

## Status

The Vercel link on this repo now serves the default Next.js starter page, so it is not listed as the homepage. The app screen lives at `/main`, not `/`. AI analysis needs an OpenAI API key, and image uploads use Alibaba Cloud OSS. See `app/main/actions.js`.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000/main.

## Stack

Next.js 15, React 19, Tailwind CSS 4, OpenAI API, Alibaba Cloud OSS, ffmpeg.

## License

MIT
