// Per-warm-instance guard. The remote proxy must also limit aggregate traffic.
export function createProviderBudget({maxCalls=90, windowMs=60000, maxConcurrent=8, now=Date.now} = {}) {
  let start=now(), calls=0, active=0;
  return () => {
    if (now()-start >= windowMs) {start=now(); calls=0;}
    if (active >= maxConcurrent || calls >= maxCalls) return null;
    active++; calls++;
    return () => {active--;};
  };
}
