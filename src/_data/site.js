import dotenv from "dotenv";
import GhostContentAPI from "@tryghost/content-api";

dotenv.config();

const api = new GhostContentAPI({
  url: process.env.GHOST_API_URL ?? "https://eleventy.ghost.io",
  key: process.env.GHOST_CONTENT_API_KEY ?? "",
  version: process.env.GHOST_API_VERSION ?? "v5.0"
});
const loggedSiteWarnings = new Set();

const fallbackSiteData = {
  title: "Eleventy Starter Ghost",
  description: "A simplified Ghost + Eleventy starter.",
  lang: "en",
  url: process.env.SITE_URL ?? "http://localhost:8080",
  icon: "",
  cover_image: "",
  twitter: "",
  codeinjection_head: "",
  codeinjection_foot: ""
};

export default async function () {
  try {
    const siteData = await api.settings.browse({ include: "icon,url" });
    return {
      ...fallbackSiteData,
      ...siteData,
      url: process.env.SITE_URL ?? siteData.url ?? fallbackSiteData.url
    };
  } catch (error) {
    const code = error?.code ? ` (${error.code})` : "";
    const message = error?.message ?? "Unknown Ghost API error";
    const warning = `[ghost-api] Falling back to local site data${code}: ${message}`;
    if (!loggedSiteWarnings.has(warning)) {
      console.warn(warning);
      loggedSiteWarnings.add(warning);
    }
    return fallbackSiteData;
  }
}
