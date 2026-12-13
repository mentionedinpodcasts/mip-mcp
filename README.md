# Mentioned in Podcasts MCP Server



[![Mentioned in Podcasts MCP server](https://glama.ai/mcp/servers/mentionedinpodcasts/mip-mcp/badge)](https://glama.ai/mcp/servers/mentionedinpodcasts/mip-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-mentionedinpodcasts-mip-mcp-847a9022/badge.svg)](https://www.tensorblock.co/mcp/servers/github-mentionedinpodcasts-mip-mcp-847a9022)


Read-only [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server for **[Mentioned in Podcasts](https://mentionedinpodcasts.com)** — search 28,900+ books recommended across 140+ podcasts with verbatim spoken quotes, speaker attribution, and verified episode audio timestamps.

Published by **Voitto Virta LLC** (`team@voittovirta.com`). Zero API key required. Zero external npm dependencies (Node.js >= 18).

## Tools

| Tool | Description |
|---|---|
| `list_podcasts` | List tracked podcasts with book counts, episode coverage, and canonical feed URLs. |
| `get_podcast_books` | Fetch episode-by-episode books, verbatim quotes, speakers, and timestamps for a show slug. |
| `get_top_books` | Return the most widely recommended books across podcasts (optionally filtered by topic). |
| `search_books` | Search top podcast books by title, author, topic, or quote text. |
| `get_top_people` | List hosts and guests with the most verified book recommendations. |
| `list_topics` | Browse curated subject hubs and their top recommended books. |

## Quick Start

### Claude Desktop / Cursor / Antigravity MCP Config

```json
{
  "mcpServers": {
    "mentioned-in-podcasts": {
      "command": "npx",
      "args": ["-y", "@mentionedinpodcasts/mcp-server"]
    }
  }
}
```

Or run directly from source:

```bash
node index.mjs
```

## Public Endpoints Used

- Discovery card: `https://mentionedinpodcasts.com/.well-known/mcp/server-card.json`
- OpenAPI 3.1 spec: `https://mentionedinpodcasts.com/openapi.yaml`
- LLMs index: `https://mentionedinpodcasts.com/llms.txt`
- Public JSON API: `/api/v1/podcasts.json`, `/api/v1/books-top.json`, `/api/v1/people-top.json`, `/api/v1/topics.json`, `/feeds/podcast/{slug}.json`

## License

MIT — Copyright 2026 Voitto Virta LLC. Please link directly to the canonical `mip_url` when citing book recommendations or quotes.
