"use client";

import Link from "next/link";
import LandingHeader from "@/components/sections/LandingHeader/LandingHeader";
import LandingFooter from "@/components/sections/LandingFooter/LandingFooter";
import RoastReport from "@/components/roast/RoastReport";
import shared from "@/components/roast/RoastSection.module.css";
import type { SanitizedRoastReport } from "@/lib/roast/types";
import { useLanguage } from "@/hooks/useLanguage";
import styles from "@/app/roast-my-api/RoastPage.module.css";

export default function PublicRoastClient({ report }: { report: SanitizedRoastReport | null }) {
  const { t } = useLanguage();

  return (
    <div className={`${styles.pageShell} roastZone`}>
      <LandingHeader t={t} minimal />

      <main className={styles.mainContent}>
        {report ? (
          <RoastReport report={report} isPublic />
        ) : (
          <div className={styles.state}>
            <h1 className={styles.stateTitle}>This roast has gone cold</h1>
            <p className={styles.stateText}>
              The link is incomplete or has expired. Run the spec again to get a fresh report and a new link.
            </p>
            <Link href="/roast-my-api" className={shared.btn}>
              Roast an API
            </Link>
          </div>
        )}
      </main>

      <LandingFooter t={t} />
    </div>
  );
}
