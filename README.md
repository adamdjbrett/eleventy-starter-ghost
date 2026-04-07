# Eleventy Starter Ghost (Simplified)

A simplified and upgraded fork of `TryGhost/eleventy-starter-ghost` using:

- Eleventy `3.1.2`
- ESM config (`eleventy.config.js`)
- Nunjucks templates
- Luxon date filters
- Ghost Content API (headless)

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Output directory: `dist/`

## Environment

Edit `.env`:

```env
GHOST_API_URL=https://your-ghost-site
GHOST_CONTENT_API_KEY=your-content-api-key
GHOST_API_VERSION=v5.0
SITE_URL=http://localhost:8080
```

## Notes

- This version removes older image-processing plugins and BrowserSync middleware to keep the build simpler.
- Data fetches are resilient: if Ghost is unreachable, collections fall back to empty data so builds do not crash.
- RSS and sitemap templates are included.

## License

MIT
