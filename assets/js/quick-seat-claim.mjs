export function createQuickSeatClaim({ acquire, release, pending, ready, failed }) {
  let generation = 0, busy = false;
  return {
    cancel() { generation++; },
    async open(selection) {
      if (busy) return false;
      busy = true;
      const request = ++generation;
      pending(selection);
      try {
        await acquire(selection);
        if (request !== generation) { await release(selection); return false; }
        ready(selection);
        return true;
      } catch (error) {
        await release(selection).catch(() => {});
        if (request === generation) failed(error);
        return false;
      } finally { busy = false; }
    }
  };
}
