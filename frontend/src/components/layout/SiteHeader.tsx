"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import icon from "@/app/icon.svg";

const LINKS = [
  { href: "/scan", label: "Scan" },
  { href: "/performance", label: "Performance" },
  { href: "/about", label: "About" },
] as const;

function NavLinks({ current }: { current: string | null }) {
  return LINKS.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      aria-current={current === href ? "page" : undefined}
      className="rounded px-2 py-2 text-ink-soft hover:text-ink aria-[current=page]:font-semibold aria-[current=page]:text-teal sm:px-3"
    >
      {label}
    </Link>
  ));
}

function ActiveNavLinks() {
  return <NavLinks current={usePathname()} />;
}

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded text-xl font-bold">
          <Image src={icon} alt="" width={30} height={30} unoptimized />
          NeuroLens
        </Link>
        <nav aria-label="Main" className="-mx-2 flex">
          <Suspense fallback={<NavLinks current={null} />}>
            <ActiveNavLinks />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
