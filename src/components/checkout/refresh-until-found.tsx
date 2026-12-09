"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * The Stripe webhook usually creates the order within a second or two of the redirect.
 * Until then, refresh the server component a few times, then show `slowText`.
 */
export function RefreshUntilFound({ text, slowText }: { text: string; slowText: string }) {
  const router = useRouter();
  const [attempt, setAttempt] = useState(0);
  const maxAttempts = 10;

  useEffect(() => {
    if (attempt >= maxAttempts) return;
    const timer = setTimeout(() => {
      router.refresh();
      setAttempt((a) => a + 1);
    }, 2000);
    return () => clearTimeout(timer);
  }, [attempt, router]);

  return (
    <p role="status" className="text-lg text-night/80">
      {attempt >= maxAttempts ? slowText : text}
    </p>
  );
}
