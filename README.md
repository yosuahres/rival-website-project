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

The donation campaign lives under `/crowdfunding`.

| Path | What it is |
| --- | --- |
| `/crowdfunding` | Campaign landing: heading, "Support Us" button, photo carousel. |
| `/crowdfunding/support` | Package or custom-amount donation form that opens the Midtrans Snap popup, with the static QRIS code as a fallback. |
| `/crowdfunding/terms` | Terms & Refund Policy. Linked from the section footer (contact details) and next to the Donate button. |
| `src/app/api/donate/route.ts` | Creates the Snap transaction. |
| `src/data/donation-packages.json` | Package names, prices and perks, plus the custom-amount limits. Read by both the form and the route, which prices every donation itself. |

### Donations (Midtrans)

The page posts the donor's choice and details to `/api/donate/`. The route
works out the amount, asks Midtrans for a Snap token with the **server key**,
and returns the token with the **client key** and the Snap.js URL; the page then
opens the Snap popup (QRIS, e-wallets, bank transfer). The site stores nothing:
every transaction — donor name, email, phone, the package (`custom_field1`) and
shipping address (`custom_field2`) — is in the Midtrans dashboard.

Keys are environment variables — in Vercel under **Settings → Environment
Variables**, locally in `.env.local`:

| Variable | Value |
| --- | --- |
| `MIDTRANS_SERVER_KEY` | `SB-Mid-server-…` (sandbox) / `Mid-server-…` (production). Secret. |
| `MIDTRANS_CLIENT_KEY` | `SB-Mid-client-…` / `Mid-client-…` |
| `MIDTRANS_IS_PRODUCTION` | `true` with production keys; unset or anything else means sandbox. |

Until the keys are set the route answers 503 and the form says online payment is
not set up yet. Switching sandbox to production is only these variables (and a
redeploy): the page takes the client key and Snap.js URL from each response.

Before going live, set the Finish/Unfinish/Error redirect URLs in the Midtrans
dashboard to `https://rivalits.com/crowdfunding/support/` — e-wallet apps on
phones return there instead of to the popup.

## Deployment

The site is hosted on **Vercel**, which builds every push to `main`; the
`rivalits.com` domain is registered at Hostinger and points to Vercel.

Every canonical URL, the sitemap, robots.txt and the JSON-LD use
`https://rivalits.com` on Vercel builds (`src/lib/site.ts`). Keep the apex as
the primary domain in Vercel → **Settings → Domains**, with `www.rivalits.com`
redirecting to it, so the redirect and the canonicals agree.
