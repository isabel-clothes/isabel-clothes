import Link from "next/link";

/** Bell with the number of pending notices; it links to the notices page. */
export function NotificationBell({ count }: { count: number }) {
  return (
    <Link
      href="/cuenta/avisos"
      aria-label={
        count > 0 ? `Notificaciones: ${count} sin resolver` : "Notificaciones: sin avisos"
      }
      className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-brand-dark"
    >
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9Z" />
        <path d="M10 19a2 2 0 0 0 4 0" />
      </svg>
      {count > 0 ? (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[11px] font-bold text-white"
        >
          {count}
        </span>
      ) : null}
    </Link>
  );
}
