#!/usr/bin/env node
/**
 * Mentioned in Podcasts — Read-only MCP Server (stdio JSON-RPC 2.0)
 * Published by Voitto Virta LLC (https://mentionedinpodcasts.com)
 * Zero external dependencies; requires Node.js >= 18.
 */
import readline from "node:readline";

const BASE = (process.env.MIP_BASE_URL || "https://mentionedinpodcasts.com").replace(/\/$/, "");
const CACHE_TTL_MS = 10 * 60 * 1000;
const cache = new Map();

async function fetchJson(path) {
  const url = `${BASE}${path}`;
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.data;
  const res = await fetch(url, {
    headers: { "User-Agent": "mentionedinpodcasts-mcp/1.0 (+https://mentionedinpodcasts.com)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  const data = await res.json();
  cache.set(url, { at: Date.now(), data });
  return data;
}

const TOOLS = [
  {
    name: "list_podcasts",
    description: "List tracked podcasts on Mentioned in Podcasts with book counts, episode coverage, and canonical feed URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional substring filter on podcast name, host, or slug." },
        limit: { type: "integer", description: "Max podcasts to return (default 25, max 150)." },
      },
    },
  },
  {
    name: "get_podcast_books",
    description: "Get recent episode-by-episode book recommendations, verbatim spoken quotes, named speakers, and verified audio timestamps for a specific podcast slug.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Podcast slug from list_podcasts (e.g. 'the-tim-ferriss-show', 'huberman-lab')." },
        limit_episodes: { type: "integer", description: "Max episodes to return (default 15, max 50)." },
      },
      required: ["slug"],
    },
  },
  {
    name: "get_top_books",
    description: "Return the most widely recommended books across tracked podcasts, including podcast counts, lead verbatim quotes, speakers, and canonical Mentioned in Podcasts URLs.",
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", description: "Optional topic slug filter (e.g. 'history', 'investing', 'psychology')." },
        limit: { type: "integer", description: "Max books to return (default 20, max 100)." },
      },
    },
  },
  {
    name: "search_books",
    description: "Search top podcast-recommended books by title, author, topic, or quote text.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search keywords (book title, author name, or subject)." },
        limit: { type: "integer", description: "Max matches to return (default 15, max 50)." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_top_people",
    description: "List podcast hosts and guests with the most verified book recommendations and links to their full reading lists.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Optional substring filter on person name." },
        limit: { type: "integer", description: "Max people to return (default 20, max 100)." },
      },
    },
  },
  {
    name: "list_topics",
    description: "List curated podcast-book subject hubs (e.g. History, Investing, Stoicism, Biography, AI & Tech) with top picks.",
    inputSchema: {
      type: "object",
      properties: {
        group: { type: "string", description: "Optional group filter." },
      },
    },
  },
];

async function runTool(name, args = {}) {
  if (name === "list_podcasts") {
    const data = await fetchJson("/api/v1/podcasts.json");
    const q = String(args.query || "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 25, 1), 150);
    let rows = data.podcasts || [];
    if (q) {
      rows = rows.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.host && p.host.toLowerCase().includes(q)),
      );
    }
    return { total_matching: rows.length, podcasts: rows.slice(0, limit) };
  }

  if (name === "get_podcast_books") {
    const slug = String(args.slug || "").trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("Invalid podcast slug.");
    const limit = Math.min(Math.max(Number(args.limit_episodes) || 15, 1), 50);
    const data = await fetchJson(`/feeds/podcast/${slug}.json`);
    return {
      podcast: data.podcast,
      episodes_returned: Math.min((data.episodes || []).length, limit),
      episodes: (data.episodes || []).slice(0, limit),
    };
  }

  if (name === "get_top_books") {
    const data = await fetchJson("/api/v1/books-top.json");
    const topic = String(args.topic || "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
    let rows = data.books || [];
    if (topic) rows = rows.filter((b) => (b.topics || []).includes(topic));
    return { total_matching: rows.length, books: rows.slice(0, limit) };
  }

  if (name === "search_books") {
    const data = await fetchJson("/api/v1/books-top.json");
    const q = String(args.query || "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 15, 1), 50);
    const terms = q.split(/\s+/).filter(Boolean);
    const rows = (data.books || []).filter((b) => {
      const hay = `${b.title} ${b.authors} ${(b.topics || []).join(" ")} ${b.lead_quote?.quote || ""} ${b.lead_quote?.podcast || ""}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
    return { query: q, total_matching: rows.length, books: rows.slice(0, limit) };
  }

  if (name === "get_top_people") {
    const data = await fetchJson("/api/v1/people-top.json");
    const q = String(args.query || "").trim().toLowerCase();
    const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 100);
    let rows = data.people || [];
    if (q) rows = rows.filter((p) => p.name.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q));
    return { total_matching: rows.length, people: rows.slice(0, limit) };
  }

  if (name === "list_topics") {
    const data = await fetchJson("/api/v1/topics.json");
    const g = String(args.group || "").trim().toLowerCase();
    let rows = data.topics || [];
    if (g) rows = rows.filter((t) => (t.group || "").toLowerCase().includes(g));
    return { count: rows.length, topics: rows };
  }

  throw new Error(`Unknown tool: ${name}`);
}

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function handle(msg) {
  if (!msg || typeof msg !== "object") return;
  const { id, method, params } = msg;
  if (method === "notifications/initialized") return;

  try {
    if (method === "initialize") {
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "mentioned-in-podcasts", version: "1.0.0" },
        },
      });
    }
    if (method === "ping") {
      return send({ jsonrpc: "2.0", id, result: {} });
    }
    if (method === "tools/list") {
      return send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    }
    if (method === "tools/call") {
      const payload = await runTool(params?.name, params?.arguments || {});
      return send({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        },
      });
    }
    if (id !== undefined) {
      send({ jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } });
    }
  } catch (err) {
    if (id !== undefined) {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text: String(err?.message || err) }],
        },
      });
    }
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    handle(JSON.parse(trimmed));
  } catch (err) {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
  }
});
