export const APP_VERSION = "3.4.0";

export function getUpdateUrl(currentUrl, version, now = Date.now()) {
  const url = new URL(currentUrl);
  url.searchParams.set("_dashboard_release", version);
  url.searchParams.set("_refresh", String(now));
  return url.href;
}

export function isNewerVersion(candidate, current = APP_VERSION) {
  const parse = value => typeof value === "string" && /^\d+\.\d+\.\d+$/.test(value) ? value.split(".").map(Number) : null;
  const next = parse(candidate), previous = parse(current);
  if (!next || !previous) return false;
  for (let index = 0; index < 3; index++) {
    if (next[index] !== previous[index]) return next[index] > previous[index];
  }
  return false;
}

export function createUpdateCheck({ fetchRelease, onUpdate, currentVersion = APP_VERSION }) {
  let checking = false, announced = "";
  return async function check() {
    if (checking) return;
    checking = true;
    try {
      const release = await fetchRelease();
      if (isNewerVersion(release?.version, currentVersion) && release.version !== announced) {
        onUpdate(release.version);
        announced = release.version;
      }
    } catch {
      // Offline or mid-deployment checks must never interrupt timers or alarms.
    } finally {
      checking = false;
    }
  };
}
