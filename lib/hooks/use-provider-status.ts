"use client";

import { useEffect, useState } from "react";
import { configService } from "../services/api";
import type { ProviderStatus } from "../types";

let cached: ProviderStatus | null = null;
let inflight: Promise<ProviderStatus> | null = null;

export function useProviderStatus() {
  const [status, setStatus] = useState<ProviderStatus | null>(cached);
  useEffect(() => {
    if (cached) return;
    inflight ??= configService.status();
    inflight
      .then((s) => {
        cached = s;
        setStatus(s);
      })
      .catch(() => {
        inflight = null;
      });
  }, []);
  return status;
}
