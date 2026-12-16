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
| `deploy/api/donate.php` | Creates the Snap transaction. Copied to `dist/api/` by the static build. |
| `src/data/donation-packages.json` | Package names, prices and perks, plus the custom-amount limits. Read by both the form and `donate.php`, which prices every donation itself. |

### Donations (Midtrans)

The page posts the donor's choice and details to `/api/donate.php`. The PHP
works out the amount, asks Midtrans for a Snap token with the **server key**,
and returns the token with the **client key** and the Snap.js URL; the page then
opens the Snap popup (QRIS, e-wallets, bank transfer). The site stores nothing:
every transaction — donor name, email, phone, the package (`custom_field1`) and
shipping address (`custom_field2`) — is in the Midtrans dashboard.

**Keys on Hostinger** go in a file **next to `public_html`, never inside it**:
`<the folder that contains public_html>/rival-secrets/midtrans.php`, e.g.
`/home/u123456789/domains/rivalits.com/rival-secrets/midtrans.php` (hPanel's
File Manager shows the exact path). Set `RIVAL_MIDTRANS_CONFIG` to use another
path.

```php
<?php return [
    'server_key'    => 'SB-Mid-server-…', // Mid-server-… in production
    'client_key'    => 'SB-Mid-client-…',
    'is_production' => false,              // true with production keys
];
```

Until that file exists the endpoint answers 503 and the form says online payment
is not set up yet. Switching sandbox to production is only that file: the page
takes the client key and Snap.js URL from each response. The host needs PHP 7.4+
with the `curl` and `mbstring` extensions.

**Locally**, put sandbox keys in `.env.local` as `MIDTRANS_SERVER_KEY` and
`MIDTRANS_CLIENT_KEY`, then run `pnpm dev:php` (PHP on `127.0.0.1:8000`)
alongside `pnpm dev`; `next dev` proxies `/api/*` to it.

Before going live, set the Finish/Unfinish/Error redirect URLs in the Midtrans
dashboard to `https://rivalits.com/crowdfunding/support/` — e-wallet apps
on phones return there instead of to the popup.

### Deployment (Hostinger)

rivalits.com is on Hostinger shared hosting (LiteSpeed + PHP, no Node). CI
(`.github/workflows/deploy.yml`) runs on every push to `main`:

1. `pnpm build:static` exports the site into `dist/`, with
   `deploy/.htaccess`, the per-folder cache rules from
   `deploy/immutable.htaccess`, and `deploy/api/` (PHP) copied in.
2. `dist/` is committed back to `main` (`deploy: build … [skip ci]`).
3. `dist/` is uploaded over FTPS to the web root, sending only changed files.

The upload needs repository **secrets** `FTP_SERVER`, `FTP_USERNAME` and
`FTP_PASSWORD` (hPanel → Files → FTP Accounts); without them the step is
skipped. Optional repository **variables**: `FTP_SERVER_DIR`, the web root
relative to the FTP login (default `./public_html/`; use `./` if the FTP account
already opens inside `public_html`), and `FTP_PROTOCOL` (default `ftps`).

`deploy/.htaccess` 301-redirects `www.` and `http://` to `https://rivalits.com`,
so turn on SSL for the domain in hPanel before the first upload. To reproduce
the build locally:

```bash
NEXT_PUBLIC_SITE_URL=https://rivalits.com pnpm build:static
```
