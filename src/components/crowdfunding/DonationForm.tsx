"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useState } from "react";
import catalog from "@/data/donation-packages.json";
import { withBasePath } from "@/lib/base-path";
import { loadSnap } from "@/lib/crowdfunding/snap";

// Trailing slash: trailingSlash is on, so /api/donate would 308 first.
const DONATE_URL = withBasePath("/api/donate/");

// Same rule as /api/donate, checked here so a typo is caught on step 1
// rather than after the review step.
const PHONE_PATTERN = /^(?:\+62|62|0)8\d{7,12}$/;

const formatRupiah = (val: number) => `Rp${val.toLocaleString("id-ID")}`;

const INPUT_CLASS =
  "rounded-lg border border-white/20 bg-transparent px-4 py-3 text-sm text-white placeholder-white/40 outline-none transition focus:border-[#8eac7a] focus:ring-1 focus:ring-[#8eac7a]";

type Outcome =
  | { kind: "paid"; orderId: string }
  | { kind: "pending"; orderId: string }
  | { kind: "failed" };

type DonateResponse = {
  token?: string;
  client_key?: string;
  snap_js_url?: string;
  error?: string;
};

type DonationFormProps = {
  /** Banner and welcome text, hidden once the donor has a result. */
  intro: ReactNode;
  /** Shown under the form only, e.g. the static QRIS. */
  fallback?: ReactNode;
};

export default function DonationForm({ intro, fallback }: DonationFormProps) {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [gender, setGender] = useState("male");

  const [donationType, setDonationType] = useState<"package" | "custom">(
    "package",
  );
  const [selectedPackage, setSelectedPackage] = useState(
    catalog.packages[0].id,
  );
  const [amount, setAmount] = useState("");

  const currentPkg =
    donationType === "package"
      ? catalog.packages.find((p) => p.id === selectedPackage)
      : undefined;
  const finalAmount =
    donationType === "package" ? (currentPkg?.price ?? 0) : Number(amount);

  const startPayment = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(DONATE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          package: donationType === "package" ? selectedPackage : "custom",
          amount: donationType === "custom" ? Number(amount) : undefined,
          name,
          email,
          phone,
          address,
          gender,
        }),
      });
      const data: DonateResponse | null = await res.json().catch(() => null);

      if (!res.ok || !data?.token || !data.snap_js_url || !data.client_key) {
        setErrorMsg(data?.error ?? "Something went wrong. Please try again.");
        return;
      }

      const snap = await loadSnap(data.snap_js_url, data.client_key);
      snap.pay(data.token, {
        onSuccess: (result) =>
          setOutcome({ kind: "paid", orderId: result.order_id }),
        onPending: (result) =>
          setOutcome({ kind: "pending", orderId: result.order_id }),
        onError: () => setOutcome({ kind: "failed" }),
        onClose: () =>
          setErrorMsg(
            "The payment window was closed before paying. Your donation has not been made yet.",
          ),
      });
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    if (step === 1) {
      if (!PHONE_PATTERN.test(phone.replace(/[\s().-]/g, ""))) {
        setErrorMsg(
          "Please enter a valid Indonesian mobile number, e.g. 081234567890.",
        );
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (donationType === "custom") {
        const parsed = Number(amount);
        if (
          !Number.isInteger(parsed) ||
          parsed < catalog.customMinimum ||
          parsed > catalog.customMaximum
        ) {
          setErrorMsg(
            `Please enter a whole amount between ${formatRupiah(catalog.customMinimum)} and ${formatRupiah(catalog.customMaximum)}.`,
          );
          return;
        }
      }
      setStep(3);
      return;
    }

    void startPayment();
  };

  return (
    <>
      {!outcome && intro}

      <div className="flex w-full items-start gap-0">
        <div className="flex flex-1 flex-col gap-2">
          <span
            className={`text-sm font-semibold ${step >= 1 ? "text-white" : "text-white/40"}`}
          >
            1. Personal Data
          </span>
          <div className="h-1.5 w-full rounded-full bg-white/20">
            <div
              className={`h-full rounded-full transition-all duration-500 ${step >= 1 ? "w-full bg-[#8eac7a]" : "w-0"}`}
            />
          </div>
        </div>

        {/* Step 2 */}
        <div className="flex flex-1 flex-col gap-2">
          <span
            className={`text-sm font-semibold ${step >= 2 ? "text-white" : "text-white/40"}`}
          >
            2. Payment
          </span>
          <div className="h-1.5 w-full rounded-full bg-white/20">
            <div
              className={`h-full rounded-full transition-all duration-500 ${step >= 2 ? "w-full bg-[#8eac7a]" : "w-0"}`}
            />
          </div>
        </div>
      </div>

      {outcome?.kind === "failed" && (
        <div className="flex w-full flex-col items-center gap-4 rounded-2xl border border-red-400/30 bg-red-900/20 p-8 text-center">
          <svg
            aria-hidden="true"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#f87171"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          <h3 className="text-xl font-bold text-white">
            Payment Failed or Expired
          </h3>
          <p className="text-sm text-white/70">
            Your payment could not be completed. Please try again.
          </p>
          <button
            type="button"
            onClick={() => {
              setOutcome(null);
              setStep(3);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#145127] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#1a6b34]"
          >
            Try Again
          </button>
        </div>
      )}

      {outcome?.kind === "pending" && (
        <div className="flex w-full flex-col items-center gap-4 rounded-2xl border border-[#bdb88e]/40 bg-[#bdb88e]/10 p-8 text-center">
          <svg
            aria-hidden="true"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#bdb88e"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
          <h3 className="text-xl font-bold text-white">Waiting for Payment</h3>
          <p className="text-sm text-white/70">
            Finish the payment with the instructions shown in the payment
            window. Your donation counts once it is paid.
          </p>
          <p className="text-sm text-white/70">Reference ID:</p>
          <p className="font-mono text-sm font-bold text-[#bdb88e]">
            {outcome.orderId}
          </p>
        </div>
      )}

      {outcome?.kind === "paid" && (
        <div className="flex w-full flex-col items-center gap-4 rounded-2xl border border-[#8eac7a]/30 bg-[#145127]/40 p-8 text-center">
          <svg
            aria-hidden="true"
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#8eac7a"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <h3 className="text-xl font-bold text-white">Payment Successful!</h3>
          <p className="text-sm text-white/70">
            Thank you for your support! Your donation has been confirmed.
          </p>
          <p className="text-sm text-white/70">Reference ID:</p>
          <p className="font-mono text-sm font-bold text-[#8eac7a]">
            {outcome.orderId}
          </p>
        </div>
      )}

      {!outcome && (
        <form className="flex w-full flex-col gap-8" onSubmit={handleSubmit}>
          {step === 1 && (
            <>
              <div className="flex flex-col gap-2">
                <label htmlFor="name" className="text-sm font-bold text-white">
                  Name
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="phone" className="text-sm font-bold text-white">
                  Phone Number
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Input your phone number"
                  className={INPUT_CLASS}
                />
                <p className="text-xs text-white/50">
                  Use +62 or 08 format. Ex: +6281234567890
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="email" className="text-sm font-bold text-white">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className={INPUT_CLASS}
                />
                <p className="text-xs text-white/50">Ex: example@gmail.com</p>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="address"
                  className="text-sm font-bold text-white"
                >
                  Address
                </label>
                <input
                  id="address"
                  name="address"
                  type="text"
                  autoComplete="street-address"
                  required
                  maxLength={255}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Enter your address"
                  className={INPUT_CLASS}
                />
                <p className="text-xs text-white/50">
                  Use full address format. Ex: Jl. Raya Kebayoran Baru No. 123,
                  RT.1/RW.1, Kebayoran Baru, Kec. Kebayoran Baru, Kota Jakarta
                  Selatan, Daerah Khusus Ibukota Jakarta 12110
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <span className="text-sm font-bold text-white">Gender</span>
                <RadioOption
                  name="gender"
                  label="Male"
                  checked={gender === "male"}
                  onChange={() => setGender("male")}
                />
                <RadioOption
                  name="gender"
                  label="Female"
                  checked={gender === "female"}
                  onChange={() => setGender("female")}
                />
              </div>

              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled
                  className="inline-flex cursor-not-allowed items-center gap-2 rounded-full border border-white/20 px-6 py-2.5 text-sm font-medium text-white/40"
                >
                  <ChevronLeft />
                  Previous
                </button>
                <NextButton />
              </div>

              <ErrorMessage message={errorMsg} />
            </>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-3">
                <span className="text-sm font-bold text-white">Type</span>
                <RadioOption
                  name="donationType"
                  label="Package"
                  checked={donationType === "package"}
                  onChange={() => setDonationType("package")}
                />
                <RadioOption
                  name="donationType"
                  label="Custom"
                  checked={donationType === "custom"}
                  onChange={() => setDonationType("custom")}
                />
              </div>

              {donationType === "package" && (
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-bold text-white">Package</span>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {catalog.packages.map((pkg) => (
                      <button
                        key={pkg.id}
                        type="button"
                        aria-pressed={selectedPackage === pkg.id}
                        onClick={() => setSelectedPackage(pkg.id)}
                        className={`relative flex flex-col gap-2 rounded-xl border p-5 text-left transition-all ${
                          selectedPackage === pkg.id
                            ? "border-[#8eac7a]"
                            : "border-white/20 hover:border-white/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-white/60">
                            {pkg.name}
                          </span>
                          <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white">
                            {selectedPackage === pkg.id && (
                              <span className="h-3 w-3 rounded-full bg-[#8eac7a]" />
                            )}
                          </span>
                        </div>
                        <span className="text-lg font-bold text-white">
                          {formatRupiah(pkg.price)}
                        </span>
                        <span className="text-xs font-semibold text-[#8eac7a]">
                          You Will Get
                        </span>
                        <ul className="flex list-disc flex-col gap-1 pl-4 text-xs leading-relaxed text-white/60">
                          {pkg.perks.map((perk) => (
                            <li key={perk}>{perk}</li>
                          ))}
                        </ul>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {donationType === "custom" && (
                <div className="flex flex-col gap-2">
                  <label
                    htmlFor="amount"
                    className="text-sm font-bold text-white"
                  >
                    Donation Amount (IDR)
                  </label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    inputMode="numeric"
                    min={catalog.customMinimum}
                    max={catalog.customMaximum}
                    step={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder={`Minimum ${catalog.customMinimum.toLocaleString("en-US")}`}
                    className={INPUT_CLASS}
                  />
                  <p className="text-xs text-white/50">
                    Minimum donation: IDR{" "}
                    {catalog.customMinimum.toLocaleString("en-US")}
                  </p>
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setStep(1);
                  }}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/30 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-white/10"
                >
                  <ChevronLeft />
                  Previous
                </button>
                <NextButton />
              </div>

              <ErrorMessage message={errorMsg} />
            </>
          )}

          {step === 3 && (
            <>
              <div className="flex w-full flex-col items-center gap-6">
                <h2 className="text-2xl font-bold text-white sm:text-3xl">
                  Fund Information
                </h2>
                <p className="-mt-4 text-sm text-white/60">
                  Please review your details before proceeding to payment
                </p>

                <div className="w-full rounded-xl border border-[#bdb88e]/40 bg-[#bdb88e]/10 px-6 py-4 text-center">
                  <p className="text-sm text-[#bdb88e]">
                    Please double-check your information. Once you proceed to
                    payment, you cannot edit these details.
                  </p>
                </div>

                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-4 rounded-xl border border-white/20 bg-black/20 p-6">
                    <h3 className="text-lg font-bold text-white">
                      Personal Information
                    </h3>
                    <ReviewRow
                      icon={<PersonIcon />}
                      label="Name"
                      value={name}
                    />
                    <ReviewRow
                      icon={
                        <>
                          <rect x="2" y="4" width="20" height="16" rx="2" />
                          <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                        </>
                      }
                      label="Email"
                      value={email}
                    />
                    <ReviewRow
                      icon={
                        <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z" />
                      }
                      label="Phone Number"
                      value={phone}
                    />
                    <ReviewRow
                      icon={
                        <>
                          <circle cx="12" cy="10" r="3" />
                          <path d="M12 21.7C17.3 17 20 13 20 10a8 8 0 1 0-16 0c0 3 2.7 7 8 11.7z" />
                        </>
                      }
                      label="Address"
                      value={address}
                    />
                    <ReviewRow
                      icon={<PersonIcon />}
                      label="Gender"
                      value={gender.charAt(0).toUpperCase() + gender.slice(1)}
                    />
                  </div>

                  <div className="flex flex-col gap-4 rounded-xl border border-white/20 bg-black/20 p-6">
                    <h3 className="text-lg font-bold text-white">
                      {donationType === "package"
                        ? "Package Details"
                        : "Donation Details"}
                    </h3>

                    {currentPkg && (
                      <div className="flex items-start gap-3">
                        <Icon>
                          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                          <path d="m3.3 7 8.7 5 8.7-5" />
                          <path d="M12 22V12" />
                        </Icon>
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {currentPkg.name}
                          </p>
                          <ul className="mt-1 flex list-disc flex-col gap-1 pl-4 text-xs text-white/50">
                            {currentPkg.perks.map((perk) => (
                              <li key={perk}>{perk}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#8eac7a]/40 bg-[#8eac7a]/5 px-5 py-4">
                      <p className="text-xs text-white/50">
                        {donationType === "package"
                          ? "Package Amount"
                          : "Donation Amount"}
                      </p>
                      <p className="mt-1 text-2xl font-bold text-[#8eac7a]">
                        {formatRupiah(finalAmount)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/20 px-5 py-4">
                      <p className="text-xs text-white/50">Payment Type</p>
                      <p className="mt-1 text-sm font-semibold text-white">
                        {donationType === "package" ? "Package" : "Custom"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg("");
                    setStep(2);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-full border border-[#8eac7a] px-6 py-2.5 text-sm font-medium text-[#8eac7a] transition-colors hover:bg-[#8eac7a]/10"
                >
                  Edit Information
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-w-[13rem] items-center justify-center gap-2 rounded-full bg-[#145127] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1a6b34] disabled:opacity-50"
                >
                  <svg
                    aria-hidden="true"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                    <line x1="1" y1="10" x2="23" y2="10" />
                  </svg>
                  {submitting ? "Processing..." : "Proceed to Payment"}
                </button>
              </div>

              <p className="-mt-4 text-center text-xs text-white/50">
                By proceeding you agree to our{" "}
                <Link
                  href="/crowdfunding/terms"
                  className="underline hover:text-white"
                >
                  Terms &amp; Refund Policy
                </Link>
                .
              </p>

              <ErrorMessage message={errorMsg} />
            </>
          )}
        </form>
      )}

      {!outcome && fallback}
    </>
  );
}

function RadioOption({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm text-white">
      <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white">
        {checked && <span className="h-3 w-3 rounded-full bg-[#8eac7a]" />}
      </span>
      <input
        type="radio"
        name={name}
        value={label.toLowerCase()}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {label}
    </label>
  );
}

function NextButton() {
  return (
    <button
      type="submit"
      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#145127] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#1a6b34]"
    >
      Next
      <svg
        aria-hidden="true"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="9 18 15 12 9 6" />
      </svg>
    </button>
  );
}

function ChevronLeft() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ErrorMessage({ message }: { message: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-center text-sm font-medium text-red-400">
      {message}
    </p>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      className="mt-0.5 shrink-0 text-[#8eac7a]"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function PersonIcon() {
  return (
    <>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </>
  );
}

function ReviewRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <Icon>{icon}</Icon>
      <div>
        <p className="text-xs text-white/50">{label}</p>
        <p className="text-sm font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}
