import Image from "next/image";
import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-8">
      <Link href="/" aria-label="Ir al inicio de Isabel Clothes" className="self-center">
        <Image
          src="/brand/logo-isabel-clothes.png"
          alt="Isabel Clothes"
          width={180}
          height={120}
          priority
          className="h-auto w-44"
        />
      </Link>
      {children}
    </main>
  );
}
