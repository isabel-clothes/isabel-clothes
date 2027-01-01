"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

export type Slide = {
  id: string;
  href: string;
  title: string;
  price: string;
  /** Price before the offer, when there is one. */
  was?: string;
  src: string;
};

const arrow =
  "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-xl font-bold text-brand-dark shadow hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** 4:5 carousel of featured pieces: swipe, arrows, dots and keyboard. No autoplay. */
export function FeaturedCarousel({ slides }: { slides: Slide[] }) {
  const scroller = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);

  const goTo = (i: number) => {
    const el = scroller.current;
    if (!el) return;
    const next = (i + slides.length) % slides.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: next * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  const onScroll = () => {
    const el = scroller.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Prendas destacadas"
      className="mx-auto flex w-full max-w-sm flex-col gap-2"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") goTo(index - 1);
        if (e.key === "ArrowRight") goTo(index + 1);
      }}
    >
      <div className="relative">
        <ul
          ref={scroller}
          onScroll={onScroll}
          className="flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((s, i) => (
            <li
              key={s.id}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${slides.length}`}
              className="relative h-full w-full shrink-0 snap-center"
            >
              <Link
                href={s.href}
                tabIndex={i === index ? 0 : -1}
                className="absolute inset-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-brand"
              >
                <Image
                  src={s.src}
                  alt={s.title}
                  fill
                  priority={i === 0}
                  sizes="(min-width: 768px) 384px, 90vw"
                  className="object-cover"
                />
                <span className="absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-3 bg-foreground/75 px-4 py-3 text-white">
                  <span className="truncate font-semibold">{s.title}</span>
                  <span className="shrink-0 font-bold">
                    {s.was ? <span className="sr-only">Precio con oferta: </span> : null}
                    {s.price}
                    {s.was ? (
                      <s className="ml-2 text-sm font-normal opacity-80">
                        <span className="sr-only">Precio antes: </span>
                        {s.was}
                      </s>
                    ) : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Pieza anterior"
              onClick={() => goTo(index - 1)}
              className={`${arrow} left-2`}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              type="button"
              aria-label="Pieza siguiente"
              onClick={() => goTo(index + 1)}
              className={`${arrow} right-2`}
            >
              <span aria-hidden="true">›</span>
            </button>
          </>
        ) : null}
      </div>
      {slides.length > 1 ? (
        <div className="flex justify-center">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Ir a la pieza ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => goTo(i)}
              className="flex size-8 items-center justify-center focus-visible:outline-2 focus-visible:outline-brand"
            >
              <span
                className={`block size-2.5 rounded-full ${i === index ? "bg-brand" : "bg-line"}`}
              />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
