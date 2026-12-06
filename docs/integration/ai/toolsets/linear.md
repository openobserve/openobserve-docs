---
title: Linear toolset setup
description: "Create a Linear API key or OAuth application so the OpenObserve AI agent can read and update Linear issues through Linear's hosted MCP server."
---

# Set up the Linear toolset

The Linear prebuilt toolset connects the OpenObserve AI agent to Linear's hosted MCP server at `https://mcp.linear.app/mcp`. This page shows how to create the credential it needs before you open the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

## Option 1: API key

Linear has no CLI or API for creating keys, so this is a console procedure.

1. If members cannot create keys, an admin enables them under **Settings > Administration > API > Member API keys**.
2. Sign in as a dedicated Linear user and open **Settings > Account > Security & access > API keys**, then create a key.
3. Grant **Read** and **Write** permissions, not **Admin**, and restrict the key to the teams the agent should touch.

If you use a read-only key for investigation and a separate key for changes, put the Read key in the toolset's `headers` and the Read and Write key in `write_headers`.

## Option 2: OAuth application

:::note
This option is available once the OAuth connection method ships in OpenObserve. Until then, use an API key.
:::

1. Open **Settings > Administration > API > OAuth applications > New**.
2. Set the callback URL to the redirect URI shown in the OpenObserve toolset form, and the scopes to `read,write`.
3. Paste the client ID and client secret into the OpenObserve form and click **Connect**, signing in as the dedicated user.

## CLI

Linear has no command-line way to create either credential. Use the console steps above.

## Verify

```bash
export LINEAR_API_KEY="<your key>"
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $LINEAR_API_KEY" \
  | curl -sS -X POST https://mcp.linear.app/mcp -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the key works. A 401 means the key is wrong.

Then save the toolset on the **AI Toolsets** page and click **Test**. For OAuth connections, **Test** is the only check.
