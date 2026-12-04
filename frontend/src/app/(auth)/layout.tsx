import type { ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";

/** Minimal shell for login and registration: logo, one centred card, no site navigation. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="flex flex-1 flex-col items-center px-4 py-10 sm:py-16">
      <div className="flex w-full max-w-md flex-col gap-8">
        <div className="flex justify-center">
          <Logo />
        </div>
        {children}
      </div>
    </main>
  );
}
