import Link from "next/link";
import { EmptyState } from "@/components/shared/EmptyState";
import { SiteShell } from "@/components/site/SiteShell";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SiteShell>
      <div className="mx-auto w-full max-w-3xl space-y-6 px-6 py-16 text-center">
        <EmptyState title="Page not found" description="It may have moved or sold out." />
        <Link href="/shop" className={buttonClasses("primary", "md")}>
          Shop equipment
        </Link>
      </div>
    </SiteShell>
  );
}
