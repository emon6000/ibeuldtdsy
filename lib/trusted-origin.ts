export function isTrustedOrigin(
  origin: string | null,
  configured: string | undefined,
): origin is string {
  if (!origin || !configured || !URL.canParse(origin)) return false;
  const url = new URL(origin);
  if (
    url.origin !== origin ||
    url.hostname.includes("*") ||
    !(url.protocol === "https:" ||
      (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))
  ) return false;

  return configured.split(",").some((entry) => entry.trim() === origin);
}
