"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

const LiveVideoPopup = dynamic(
    () => import("@/components/common/LiveVideoPopup").then((m) => m.LiveVideoPopup),
    { ssr: false }
);

export function GlobalFloatingWidgets() {
    const pathname = usePathname();

    const isExcluded =
        pathname?.startsWith("/admin") ||
        pathname?.startsWith("/candidate/dashboard") ||
        pathname?.startsWith("/jobs/employer") ||
        pathname?.startsWith("/admissions/college");

    if (isExcluded) {
        return null;
    }

    return <LiveVideoPopup />;
}
