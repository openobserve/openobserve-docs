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

## Option 2: OAuth

OpenObserve signs in as the dedicated user and renews the access token on its own.

In the toolset form, choose the **OAuth (sign in with Linear)** method instead of **Token**. If an administrator has set up this installation's Linear app, the form says the toolset connects through it and there is nothing to register: save the toolset, open it again and click **Connect** as the dedicated user. If the form says "An administrator must set up the Linear app for this installation.", no shared app exists yet. Click **Use our own app** and register one below, unless the administrator has turned off own apps, which blocks them only at the vendor's default address (see [Shared OAuth apps](shared-oauth-apps.md)). See [Shared OAuth apps](shared-oauth-apps.md).

To register your own app (click **Use our own app** in the form first):

1. Open **Settings > Administration > API > OAuth applications > New** (or go to `linear.app/settings/api/applications/new`). Register it in the workspace that will connect: a new app is private to the workspace that created it. Every admin in that workspace can see it.
2. Enter a name, then add the redirect URI shown in the OpenObserve toolset form as a callback URL. Each OpenObserve region has its own redirect URI; Linear's documentation does not state how many callback URLs an app may have, so add one for every region that will connect and check that the form saves them.
3. Create the app and copy the **Client ID** and **Client secret**.
4. Paste them into the OpenObserve form and save the toolset. Then open it again and click **Connect**, signing in as the dedicated user.

OpenObserve requests the `read,write` scopes when it connects. `write` covers creating and updating issues and comments; do not add `admin`. A token that carries only `read` is read-only.

### Refresh and reconnecting

A Linear access token lasts 24 hours. Its refresh token expires 30 days after it is issued, and every refresh issues a new one, so, because OpenObserve refreshes only when the toolset is used, the connection stays active only while a refresh succeeds before the current refresh token expires. If the refresh token expires or is revoked, the toolset is marked **Reconnect required**. Open it, click **Reconnect** and sign in again. Connect and Disconnect act on the current region only.

## CLI

Linear has no command-line way to create either credential. Use the console steps above.

## Verify

```bash
read -rs -p "API key: " LINEAR_API_KEY; echo; export LINEAR_API_KEY   # zsh: read -s "LINEAR_API_KEY?API key: "
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $LINEAR_API_KEY" \
  | curl -sS --max-time 15 -X POST https://mcp.linear.app/mcp -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the key works. A 401 means the key is wrong.

Then save the toolset on the **AI Toolsets** page and click **Test** on its row. For OAuth connections, **Test** is the only check.
