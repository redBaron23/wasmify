import Link from "next/link";
import { Button } from "@/components/ui/button";

// Rendered inside the [lang] layout; the URL's locale isn't available here,
// so the copy is bilingual.
export default function NotFound() {
  return (
    <section className="container max-w-2xl py-24 text-center">
      <p className="font-mono text-sm text-muted-foreground">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Page not found · Página no encontrada
      </h1>
      <p className="mt-3 text-muted-foreground">
        This page doesn&apos;t exist. · Esta página no existe.
      </p>
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild>
          <Link href="/en">Go to the converter</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/es" lang="es">Ir al conversor</Link>
        </Button>
      </div>
    </section>
  );
}
