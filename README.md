This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Crowdfunding

The donation campaign lives under `/crowdfunding` and is reachable from the
site navbar. Both pages are static; nothing is stored or fetched at runtime.

| Path | What it is |
| --- | --- |
| `/crowdfunding` | Campaign landing: heading, "Support Us" button, photo carousel. |
| `/crowdfunding/support` | The campaign intro and the QRIS code to donate with. Donations are not recorded by the site. |

### Deployment

`dist/` is what cPanel serves. CI (`.github/workflows/deploy.yml`) runs
`pnpm build:static` on every push to `main` and commits the result back. To
reproduce it locally:

```bash
NEXT_PUBLIC_SITE_URL=https://arek.its.ac.id/rival \
NEXT_PUBLIC_BASE_PATH=/rival \
pnpm build:static
```

**`/crowdfunding` is not in that export.** `scripts/build-static.mjs` stages
`src/app/crowdfunding` out of the tree for the build and sets
`NEXT_PUBLIC_CROWDFUNDING_ENABLED=false`, which compiles the navbar tab out and
drops the crowdfunding URLs from the sitemap. That was required while the
section had route handlers and a per-request page; both pages are static now,
so publishing it on cPanel only takes removing it from `SERVER_ONLY` and that
env override in the script.
