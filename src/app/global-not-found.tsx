import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "404 — Page not found | Wasmify",
  description: "This page does not exist. Esta página no existe.",
};

/** 404 for URLs that match no route (the root layout lives under [lang]). */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="antialiased">
        <main className="container flex min-h-screen max-w-2xl flex-col items-center justify-center text-center">
          <p className="font-mono text-sm text-muted-foreground">404</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            Page not found · <span lang="es">Página no encontrada</span>
          </h1>
          <div className="mt-8 flex gap-3">
            <Link className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href="/en">
              Go to the converter
            </Link>
            <Link lang="es" className="rounded-md border px-4 py-2 text-sm font-medium" href="/es">
              Ir al conversor
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
