import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import catalog from "@/data/donation-packages.json";

/**
 * POST /api/donate — starts a Midtrans Snap payment for a donation.
 *
 * The browser sends what the donor picked and who they are; this works out the
 * price itself (packages come from donation-packages.json, never from the
 * request), asks Midtrans for a Snap token with the server key, and returns the
 * token plus what the page needs to open the Snap popup.
 *
 * Every payment is recorded in the Midtrans dashboard, donor details included,
 * so the site keeps no database of its own.
 *
 * Keys come from the environment (Vercel → Settings → Environment Variables):
 *   MIDTRANS_SERVER_KEY     secret, never sent to the browser
 *   MIDTRANS_CLIENT_KEY     public, returned to the page for Snap.js
 *   MIDTRANS_IS_PRODUCTION  "true" with production keys, anything else = sandbox
 */

const SNAP_SANDBOX = "https://app.sandbox.midtrans.com";
const SNAP_PRODUCTION = "https://app.midtrans.com";
const MAX_BODY_BYTES = 8192;
const SNAP_TIMEOUT_MS = 15_000;

type Donation = {
  name: string;
  email: string;
  phone: string;
  address: string;
  gender: string;
  item: { id: string; name: string; price: number };
};

class InputError extends Error {}

const fail = (status: number, error: string) =>
  NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );

const cleanText = (value: unknown, maxLength: number): string =>
  typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, maxLength)
    : "";

/** Normalises an Indonesian mobile number to +62…, or returns "" if it is not one. */
function cleanPhone(value: unknown): string {
  if (typeof value !== "string") return "";
  const match = value
    .replace(/[\s().-]/g, "")
    .match(/^(?:\+62|62|0)(8\d{7,12})$/);
  return match ? `+62${match[1]}` : "";
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

/** Turns the request into a validated donation, or throws an InputError. */
function readDonation(input: Record<string, unknown>): Donation {
  const name = cleanText(input.name, 100);
  const email = cleanText(input.email, 254);
  const phone = cleanPhone(input.phone);
  const address = cleanText(input.address, 255);
  const gender =
    input.gender === "male" || input.gender === "female" ? input.gender : "";
  const choice = input.package;

  if (!name) throw new InputError("Please enter your name.");
  if (!EMAIL_PATTERN.test(email)) {
    throw new InputError("Please enter a valid email address.");
  }
  if (!phone) {
    throw new InputError(
      "Please enter a valid Indonesian mobile number, e.g. 081234567890.",
    );
  }

  if (choice === "custom") {
    const amount = input.amount;
    if (
      typeof amount !== "number" ||
      !Number.isInteger(amount) ||
      amount < catalog.customMinimum ||
      amount > catalog.customMaximum
    ) {
      throw new InputError(
        `Please enter an amount between ${rupiah(catalog.customMinimum)} and ${rupiah(catalog.customMaximum)}.`,
      );
    }
    return {
      name,
      email,
      phone,
      address,
      gender,
      item: { id: "custom", name: "RIVAL ITS donation", price: amount },
    };
  }

  const pkg = catalog.packages.find((p) => p.id === choice);
  if (!pkg) throw new InputError("Please choose a package or enter an amount.");
  if (!address) {
    throw new InputError(
      "Please enter your address so we can send your package.",
    );
  }
  return {
    name,
    email,
    phone,
    address,
    gender,
    item: {
      id: pkg.id,
      name: `RIVAL ITS donation - ${pkg.name}`,
      price: pkg.price,
    },
  };
}

function snapPayload(donation: Donation, orderId: string) {
  const { item } = donation;
  return {
    transaction_details: { order_id: orderId, gross_amount: item.price },
    item_details: [
      {
        id: item.id,
        name: item.name.slice(0, 50),
        price: item.price,
        quantity: 1,
      },
    ],
    customer_details: {
      first_name: donation.name,
      email: donation.email,
      phone: donation.phone,
      ...(donation.address && {
        shipping_address: {
          first_name: donation.name,
          phone: donation.phone,
          address: donation.address,
        },
      }),
    },
    // Shown on the transaction in the Midtrans dashboard: what was chosen,
    // where to send it, and the donor's gender.
    custom_field1: item.id,
    custom_field2: donation.address,
    ...(donation.gender && { custom_field3: donation.gender }),
  };
}

export async function POST(request: Request) {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  const clientKey = process.env.MIDTRANS_CLIENT_KEY;
  if (!serverKey || !clientKey) {
    console.error("donate: MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY not set");
    return fail(
      503,
      "Online payment is not set up yet. Please try again later.",
    );
  }

  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return fail(413, "Request too large.");

  let input: unknown;
  try {
    input = JSON.parse(body);
  } catch {
    return fail(400, "Invalid request.");
  }
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return fail(400, "Invalid request.");
  }

  let donation: Donation;
  try {
    donation = readDonation(input as Record<string, unknown>);
  } catch (error) {
    if (error instanceof InputError) return fail(422, error.message);
    throw error;
  }

  // Unique per attempt; Midtrans allows letters, digits, -, _, ~ and . up to 50 chars.
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const orderId = `RIVAL-${date}-${randomBytes(5).toString("hex")}`;
  const base =
    process.env.MIDTRANS_IS_PRODUCTION === "true"
      ? SNAP_PRODUCTION
      : SNAP_SANDBOX;

  try {
    const res = await fetch(`${base}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${Buffer.from(`${serverKey}:`).toString("base64")}`,
      },
      body: JSON.stringify(snapPayload(donation, orderId)),
      signal: AbortSignal.timeout(SNAP_TIMEOUT_MS),
    });
    const data: { token?: string; redirect_url?: string } | null = await res
      .json()
      .catch(() => null);

    if (res.status !== 201 || !data?.token) {
      console.error(
        `donate: Snap request failed (HTTP ${res.status})`,
        JSON.stringify(data)?.slice(0, 500),
      );
      return fail(
        502,
        "The payment service is not responding. Please try again in a moment.",
      );
    }

    return NextResponse.json(
      {
        order_id: orderId,
        token: data.token,
        redirect_url: data.redirect_url ?? null,
        client_key: clientKey,
        snap_js_url: `${base}/snap/snap.js`,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("donate: Snap request errored", error);
    return fail(
      502,
      "The payment service is not responding. Please try again in a moment.",
    );
  }
}
