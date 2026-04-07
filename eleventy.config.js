import dotenv from "dotenv";
import CleanCSS from "clean-css";
import pluginRss from "@11ty/eleventy-plugin-rss";
import GhostContentAPI from "@tryghost/content-api";
import { DateTime } from "luxon";

dotenv.config();

const ghostApiUrl = process.env.GHOST_API_URL ?? "https://eleventy.ghost.io";
const ghostContentApiKey = process.env.GHOST_CONTENT_API_KEY ?? "";
const ghostApiVersion = process.env.GHOST_API_VERSION ?? "v5.0";

const api = new GhostContentAPI({
  url: ghostApiUrl,
  key: ghostContentApiKey,
  version: ghostApiVersion
});
const loggedGhostWarnings = new Set();

function stripDomain(url = "") {
  return url.replace(ghostApiUrl, "");
}

function toDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIsoDate(value) {
  const date = toDate(value);
  if (!date) return "";
  return DateTime.fromJSDate(date, { zone: "utc" }).toISODate();
}

function normalizePost(post) {
  const normalized = {
    ...post,
    url: stripDomain(post.url),
    published_at: toDate(post.published_at),
    updated_at: toDate(post.updated_at)
  };

  if (post.primary_author?.url) {
    normalized.primary_author = {
      ...post.primary_author,
      url: stripDomain(post.primary_author.url)
    };
  }

  if (Array.isArray(post.tags)) {
    normalized.tags = post.tags.map((tag) => ({
      ...tag,
      url: tag.url ? stripDomain(tag.url) : tag.url
    }));
  }

  return normalized;
}

async function safeBrowse(request, fallback = []) {
  try {
    const result = await request();
    return result ?? fallback;
  } catch (error) {
    const code = error?.code ? ` (${error.code})` : "";
    const message = error?.message ?? "Unknown Ghost API error";
    const warning = `[ghost-api] Falling back to local data${code}: ${message}`;
    if (!loggedGhostWarnings.has(warning)) {
      console.warn(warning);
      loggedGhostWarnings.add(warning);
    }
    return fallback;
  }
}

async function fetchPosts() {
  const posts = await safeBrowse(() =>
    api.posts.browse({
      include: "tags,authors",
      limit: "all"
    })
  );

  return posts.map(normalizePost);
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);

  eleventyConfig.addFilter("cssmin", (code = "") => {
    return new CleanCSS({}).minify(code).styles;
  });

  eleventyConfig.addFilter("getReadingTime", (text = "") => {
    const wordsPerMinute = 200;
    const plain = String(text).replace(/<[^>]*>/g, " ");
    const numberOfWords = plain.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(numberOfWords / wordsPerMinute));
  });

  eleventyConfig.addFilter("htmlDateString", (value) => toIsoDate(value));

  eleventyConfig.addFilter("readableDate", (value, format = "DDD") => {
    const date = toDate(value);
    if (!date) return "";
    return DateTime.fromJSDate(date).toFormat(format);
  });

  eleventyConfig.addFilter("isoDateTime", (value) => {
    const date = toDate(value);
    if (!date) return "";
    return DateTime.fromJSDate(date).toISO();
  });

  eleventyConfig.setUseGitIgnore(false);

  eleventyConfig.addCollection("docs", async () => {
    const docs = await safeBrowse(() =>
      api.pages.browse({
        include: "authors",
        limit: "all"
      })
    );

    return docs.map((doc) => {
      const normalized = {
        ...doc,
        url: stripDomain(doc.url),
        published_at: toDate(doc.published_at),
        updated_at: toDate(doc.updated_at)
      };

      if (doc.primary_author?.url) {
        normalized.primary_author = {
          ...doc.primary_author,
          url: stripDomain(doc.primary_author.url)
        };
      }

      return normalized;
    });
  });

  eleventyConfig.addCollection("posts", async () => {
    const posts = await fetchPosts();

    posts.sort((a, b) => {
      if (a.featured !== b.featured) return Number(b.featured) - Number(a.featured);
      return (b.published_at?.getTime() ?? 0) - (a.published_at?.getTime() ?? 0);
    });

    return posts;
  });

  eleventyConfig.addCollection("authors", async () => {
    const authors = await safeBrowse(() =>
      api.authors.browse({
        limit: "all"
      })
    );
    const posts = await fetchPosts();

    return authors.map((author) => ({
      ...author,
      url: stripDomain(author.url),
      posts: posts.filter((post) => post.primary_author?.id === author.id)
    }));
  });

  eleventyConfig.addCollection("tags", async () => {
    const tags = await safeBrowse(() =>
      api.tags.browse({
        include: "count.posts",
        limit: "all"
      })
    );
    const posts = await fetchPosts();

    return tags.map((tag) => ({
      ...tag,
      url: stripDomain(tag.url),
      posts: posts.filter((post) => post.primary_tag?.slug === tag.slug)
    }));
  });

  return {
    dir: {
      input: "src",
      output: "dist"
    },
    templateFormats: ["css", "njk", "md", "txt"],
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk"
  };
}
