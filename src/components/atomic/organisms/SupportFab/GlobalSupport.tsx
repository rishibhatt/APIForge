"use client";

import dynamic from "next/dynamic";
import SupportFab from "./SupportFab";

const SupportModal = dynamic(() => import("@/components/atomic/organisms/SupportModal/SupportModal"));

/** The one site-wide support entry point: floating button + the support modal it opens. */
export default function GlobalSupport() {
  return (
    <>
      <SupportFab />
      <SupportModal />
    </>
  );
}
