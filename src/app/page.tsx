import Image from "next/image";
import Link from "next/link";
import { STORE } from "@/config/store";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-6 px-5 py-10 text-center">
      <Image
        src="/brand/logo-isabel-clothes.png"
        alt="Isabel Clothes"
        width={260}
        height={173}
        priority
        className="h-auto w-64"
      />
      <h1 className="font-serif text-3xl leading-tight">
        Moda para toda la familia, a buen precio
      </h1>
      <p className="text-muted">
        Ropa y calzado, nuevo y de segunda mano, desde Sabaneta del Caño, Nagua. Compra en
        línea y recoge en la tienda o recibe en tu casa.
      </p>
      <div className="flex w-full flex-col gap-3">
        <Link
          href="/tienda"
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand font-bold text-white hover:bg-brand-dark"
        >
          Ver el catálogo
        </Link>
        <Link
          href="/registro"
          className="inline-flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-brand font-bold text-brand"
        >
          Crear cuenta
        </Link>
        <Link
          href="/ingresar"
          className="inline-flex min-h-11 items-center justify-center font-bold text-brand underline"
        >
          Ya tengo cuenta: Ingresar
        </Link>
      </div>
      <a
        href={STORE.whatsappUrl}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline"
      >
        Escríbenos por WhatsApp: {STORE.whatsappDisplay}
      </a>
    </main>
  );
}
