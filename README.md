## Web Scraping Agent

This project exposes a browser-ready web scraping agent built with Next.js 14 (App Router) and Tailwind CSS. The UI lets you define a target URL, stack multiple extraction steps, and retrieve structured data with a real-time agent log.

### Features
- Dynamic extraction blueprint: add/remove instructions with CSS selectors and attribute targets (text, HTML, href, src, custom attributes).
- Server-side scraping API powered by `cheerio` with a desktop user-agent and redirect support.
- Agent activity stream highlighting each operation the scraper performs.
- Structured result viewer with metadata (duration, bytes received, timestamp).

### Local Development

```bash
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) to open the agent workspace.

### Production Build

```bash
npm run build
npm start
```

### Deployment

Ready for one-command deployment to Vercel:

```bash
vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-22f957f3
```

After the deployment finishes, verify the production instance:

```bash
curl https://agentic-22f957f3.vercel.app
```

Both commands expect `VERCEL_TOKEN` to be defined in your environment.
