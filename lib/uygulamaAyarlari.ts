export const APP_NAME =
  process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Mahalle Portalı";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || ""
).replace(/\/$/, "");
