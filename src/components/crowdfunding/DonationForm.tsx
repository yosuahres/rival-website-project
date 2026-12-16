"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import catalog from "@/data/donation-packages.json";
import { withBasePath } from "@/lib/base-path";
import { loadSnap } from "@/lib/crowdfunding/snap";

const CUSTOM = "custom";
// Trailing slash: trailingSlash is on, so /api/donate would 308 first.
const DONATE_URL = withBasePath("/api/donate/");

const rupiah = (value: number) => `Rp${value.toLocaleString("id-ID")}`;

const INPUT_CLASS =
  "rounded-lg border border-white/20 bg-transparent px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#8eac7a] focus:ring-1 focus:ring-[#8eac7a]";

type Outcome = { kind: "paid" | "pending"; orderId: string };

type DonateResponse = {
  token?: string;
  client_key?: string;
  snap_js_url?: string;
  error?: string;
};

export default function DonationForm() {
  const [choice, setChoice] = useState<string>(catalog.packages[0].id);
  const [amount, setAmount] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const isPackage = choice !== CUSTOM;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(DONATE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package: choice,
          amount: isPackage ? undefined : Number(amount),
          name,
          email,
          phone,
          address: isPackage ? address : "",
        }),
      });
      const data: DonateResponse | null = await res.json().catch(() => null);

      if (!res.ok || !data?.token || !data.snap_js_url || !data.client_key) {
        setError(
          data?.error ?? "Could not start the payment. Please try again.",
        );
        return;
      }

      const snap = await loadSnap(data.snap_js_url, data.client_key);
      snap.pay(data.token, {
        onSuccess: (result) =>
          setOutcome({ kind: "paid", orderId: result.order_id }),
        onPending: (result) =>
          setOutcome({ kind: "pending", orderId: result.order_id }),
        onError: () =>
          setError(
            "The payment did not go through. Please try again or pick another method.",
          ),
        onClose: () =>
          setError(
            "The payment window was closed before paying. Your donation has not been made yet.",
          ),
      });
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (outcome) {
    return (
      <DonationOutcome
        outcome={outcome}
        onReset={() => {
          setOutcome(null);
          setError("");
        }}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-col gap-8">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-bold text-white">
          Choose your support
        </legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {catalog.packages.map((pkg) => (
            <ChoiceCard
              key={pkg.id}
              selected={choice === pkg.id}
              onSelect={() => setChoice(pkg.id)}
              label={pkg.name}
            >
              <span className="text-lg font-bold text-white">
                {rupiah(pkg.price)}
              </span>
              <span className="text-xs font-semibold text-[#8eac7a]">
                You Will Get
              </span>
              <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-white/60">
                {pkg.perks.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
              </ul>
            </ChoiceCard>
          ))}

          <ChoiceCard
            selected={!isPackage}
            onSelect={() => setChoice(CUSTOM)}
            label="Custom amount"
          >
            <span className="text-lg font-bold text-white">Any amount</span>
            <span className="text-xs leading-relaxed text-white/60">
              From {rupiah(catalog.customMinimum)}. Every rupiah goes into the
              rover.
            </span>
          </ChoiceCard>
        </div>

        {!isPackage && (
          <div className="mt-2 flex flex-col gap-2">
            <label htmlFor="amount" className="text-sm font-bold text-white">
              Donation Amount (IDR)
            </label>
            <input
              id="amount"
              type="number"
              inputMode="numeric"
              min={catalog.customMinimum}
              max={catalog.customMaximum}
              step={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Minimum ${catalog.customMinimum.toLocaleString("id-ID")}`}
              className={INPUT_CLASS}
            />
          </div>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-3 text-sm font-bold text-white">
          Your details
        </legend>
        <Field label="Name" htmlFor="name">
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
            className={INPUT_CLASS}
          />
        </Field>
        <Field
          label="Email"
          htmlFor="email"
          hint="We contact you here about your donation."
        >
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="example@gmail.com"
            className={INPUT_CLASS}
          />
        </Field>
        <Field
          label="Phone Number"
          htmlFor="phone"
          hint="Use +62 or 08 format. Ex: 081234567890"
        >
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="081234567890"
            className={INPUT_CLASS}
          />
        </Field>
        {isPackage && (
          <Field
            label="Shipping Address"
            htmlFor="address"
            hint="Where we send your package merchandise."
          >
            <textarea
              id="address"
              autoComplete="street-address"
              required
              maxLength={255}
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, RT/RW, district, city, postal code"
              className={INPUT_CLASS}
            />
          </Field>
        )}
      </fieldset>

      <div className="flex flex-col items-center gap-3">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex cursor-pointer items-center justify-center rounded-full bg-[#bdb88e] px-8 py-3 text-lg font-semibold text-[#231f20] shadow-lg transition-all hover:bg-[#8eac7a] disabled:cursor-wait disabled:opacity-60"
        >
          {submitting ? "Opening payment…" : "Donate"}
        </button>
        <p className="text-center text-xs text-white/50">
          Pay with QRIS, e-wallet or bank transfer through Midtrans. By donating
          you agree to our{" "}
          <Link
            href="/crowdfunding/terms"
            className="underline hover:text-white"
          >
            Terms &amp; Refund Policy
          </Link>
          .
        </p>
        {error && (
          <p
            role="alert"
            className="text-center text-sm font-medium text-red-400"
          >
            {error}
          </p>
        )}
      </div>
    </form>
  );
}

type ChoiceCardProps = {
  selected: boolean;
  onSelect: () => void;
  label: string;
  children: React.ReactNode;
};

function ChoiceCard({ selected, onSelect, label, children }: ChoiceCardProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={`flex flex-col gap-2 rounded-xl border p-5 text-left transition-all ${
        selected ? "border-[#8eac7a]" : "border-white/20 hover:border-white/40"
      }`}
    >
      <span className="flex items-center justify-between">
        <span className="text-sm text-white/60">{label}</span>
        <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white">
          {selected && <span className="h-3 w-3 rounded-full bg-[#8eac7a]" />}
        </span>
      </span>
      {children}
    </button>
  );
}

type FieldProps = {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
};

function Field({ label, htmlFor, hint, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-sm font-bold text-white">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-white/50">{hint}</p>}
    </div>
  );
}

function DonationOutcome({
  outcome,
  onReset,
}: {
  outcome: Outcome;
  onReset: () => void;
}) {
  const paid = outcome.kind === "paid";
  return (
    <div className="flex w-full flex-col items-center gap-5 rounded-2xl border border-[#8eac7a]/30 bg-[#145127]/40 p-10 text-center">
      <h2 className="text-2xl font-bold text-white">
        {paid ? "Terima Kasih!" : "Almost there"}
      </h2>
      <p className="text-sm leading-relaxed text-white/80">
        {paid
          ? "Your donation went through. Thank you for helping us build the rover."
          : "Finish the payment with the instructions Midtrans showed you. Your donation counts once it is paid."}
      </p>
      <p className="text-xs text-white/50">
        Order ID: <span className="font-mono">{outcome.orderId}</span>
      </p>
      <button
        type="button"
        onClick={onReset}
        className="rounded-full border border-white/30 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-white/10"
      >
        Make another donation
      </button>
    </div>
  );
}
