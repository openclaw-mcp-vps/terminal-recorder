# Terminal Recorder

Terminal Recorder is a Next.js 15 app + Rust CLI for recording and hosting terminal demos.

## What it does

- Run `tr record` from the CLI.
- Captures a `.cast` asciinema recording.
- Attempts to render `.gif` via `agg` and `.mp4` via `ffmpeg`.
- Uploads all assets to the hosted web app.
- Provides a share URL for each recording.

## Web app features

- Landing page with Stripe hosted checkout link.
- Cookie-based paywall activation using purchase email.
- Dashboard listing hosted recordings.
- Public recording player page (`/r/:id`).
- API routes for health, upload, recording list, assets, and webhook ingestion.

## Local setup

```bash
npm install
npm run dev
```

Configure environment variables from `.env.example`.

## CLI setup

```bash
cd cli
cargo build --release
cargo install --path .
```

Then run:

```bash
TR_API_TOKEN=... tr record --api-url http://localhost:3000 --title "release demo"
```
