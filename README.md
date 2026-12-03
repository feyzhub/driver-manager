# Driver Manager

Mobile-friendly React + Vite application for Driver Manager.

## Local development

Requires Node.js 22.12+.

```bash
npm ci
npm run dev
```

## Production build

```bash
npm run build
```

The production site is generated in `dist/`.

## Deploy with Cloudflare Pages

Connect this GitHub repository to Cloudflare Pages and use:

- Framework preset: **Vite**
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js version: `22.16.0` (set `NODE_VERSION` environment variable)

The `public/_redirects` file provides SPA fallback routing.

## Important data note

The frontend currently uses the existing Driver Manager API endpoint. Do not change the Apps Script deployment, Cloudflare Worker, gateway secret, or Google Sheet configuration as part of a frontend deployment.

Any ride, invoice, payment, quotation, or assignment submitted through this site may write to the connected live database. Use it for Hussain's normal work only after confirming the deployment and access controls.

## Publishing updates

Make changes in a separate development branch, test them, then merge to the production branch when approved. Cloudflare Pages will build and publish the connected branch automatically.
