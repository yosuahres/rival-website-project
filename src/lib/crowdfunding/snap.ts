/**
 * Loads Midtrans Snap.js on demand and types the bit of it we use.
 *
 * The script URL and client key come back from /api/donate/ with each
 * token, so sandbox vs production is decided in one place — the server's
 * Midtrans environment variables — rather than baked into the bundle.
 */

export type SnapResult = {
  order_id: string;
  transaction_status?: string;
  status_message?: string;
};

type SnapCallbacks = {
  onSuccess?: (result: SnapResult) => void;
  onPending?: (result: SnapResult) => void;
  onError?: (result: SnapResult) => void;
  onClose?: () => void;
};

export type Snap = {
  pay: (token: string, callbacks?: SnapCallbacks) => void;
};

declare global {
  interface Window {
    snap?: Snap;
  }
}

let loading: Promise<Snap> | null = null;

export function loadSnap(scriptUrl: string, clientKey: string): Promise<Snap> {
  if (window.snap) return Promise.resolve(window.snap);

  loading ??= new Promise<Snap>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptUrl;
    script.setAttribute("data-client-key", clientKey);
    script.async = true;
    script.onload = () =>
      window.snap
        ? resolve(window.snap)
        : reject(new Error("Snap.js loaded without window.snap"));
    script.onerror = () => {
      script.remove();
      loading = null; // let the next attempt try again
      reject(new Error("Could not load Snap.js"));
    };
    document.head.appendChild(script);
  });

  return loading;
}
