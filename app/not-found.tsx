import Link from "next/link";

import { GO, MAIN, PageHead } from "@/components/ui";

export default function NotFound() {
  return (
    <main className={MAIN}>
      <PageHead title="Unexplained" help="Nothing at this address." />
      <Link href="/" className={GO}>
        Back to the start
      </Link>
    </main>
  );
}
