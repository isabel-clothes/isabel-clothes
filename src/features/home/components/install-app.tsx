"use client";

import { useEffect, useState } from "react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** "Install the app": native prompt where the browser offers it, a hint on iPhone. */
export function InstallApp() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (event) {
    return (
      <button
        type="button"
        onClick={async () => {
          await event.prompt();
          await event.userChoice;
          setEvent(null);
        }}
        className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-6 font-bold text-white hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Instalar la app en mi celular
      </button>
    );
  }
  if (ios) {
    return (
      <p className="text-muted">
        Para instalarla en tu iPhone, pulsa el botón Compartir de Safari y elige «Añadir a
        pantalla de inicio».
      </p>
    );
  }
  return null;
}
