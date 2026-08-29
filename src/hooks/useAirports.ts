import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type { Airport } from '@/lib/api';

let cache: Airport[] | null = null;
let inflight: Promise<Airport[]> | null = null;

export function useAirports() {
  const [airports, setAirports] = useState<Airport[]>(cache || []);
  const [loading, setLoading] = useState(!cache);

  useEffect(() => {
    if (cache) return;
    if (!inflight) inflight = api.get('/airports').then((d) => { cache = d.airports; return d.airports as Airport[]; });
    inflight.then((a) => { setAirports(a); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  return { airports, loading };
}
