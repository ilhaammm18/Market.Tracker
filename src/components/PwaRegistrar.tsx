"use client";

import { useEffect } from "react";

/**
 * Registers the PWA Service Worker strictly in production builds so Next.js
 * development HMR / hot-reload is never disrupted.
 */
export function PwaRegistrar(): null {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    // In development mode, unregister any previously installed SW to prevent HMR conflicts
    if (process.env.NODE_ENV !== "production") {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const reg of registrations) {
            void reg.unregister();
          }
        })
        .catch(() => undefined);
      return;
    }

    const registerSw = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => {
          // Silently ignore registration failures in restricted browser environments
        });
    };

    if (document.readyState === "complete") {
      registerSw();
    } else {
      window.addEventListener("load", registerSw, { once: true });
      return () => window.removeEventListener("load", registerSw);
    }
  }, []);

  return null;
}
