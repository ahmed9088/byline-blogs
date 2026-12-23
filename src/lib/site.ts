const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.bylines.dev";
const parsedSiteUrl = new URL(configuredSiteUrl);

if (parsedSiteUrl.hostname === "bylines.dev") {
  parsedSiteUrl.hostname = "www.bylines.dev";
}

export const SITE_URL = parsedSiteUrl.origin;

export function getPublicApiUrl(path: string): string {
  const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL;
  const baseUrl = configuredApiUrl || `${SITE_URL}/api/backend`;
  const absoluteBaseUrl = baseUrl.startsWith("http://") || baseUrl.startsWith("https://")
    ? baseUrl
    : new URL(baseUrl, SITE_URL).toString();

  return `${absoluteBaseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}
