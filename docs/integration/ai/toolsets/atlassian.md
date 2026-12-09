---
title: Jira and Confluence toolset setup
description: "Create an Atlassian service account and API token or OAuth credential so the OpenObserve AI agent can use Jira and Confluence through Atlassian's MCP server."
---

# Set up the Jira and Confluence toolsets

The Jira and Confluence prebuilt toolsets connect the OpenObserve AI agent to Atlassian's MCP server at `https://mcp.atlassian.com/v2/mcp`. One service account can serve both. This page shows how to create it before you open the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

## Create the service account

Atlassian has no CLI for creating service accounts, so this is a console procedure.

1. If you will use an API token, an organization admin turns on API token authentication under **Atlassian Administration > Connectors > Atlassian MCP server > Authentication > API token**. On older tenants this is under **Rovo > Rovo MCP server**. The OAuth option does not need this step.
2. Open **Directory > Service accounts > Create a service account**. Assign the Jira and Confluence app roles with read and write permission groups only. Separately, make sure your organization's Atlassian MCP server permission settings allow Read, Write, and Search for the products you use.
3. Open the account and choose **Create credentials**, then pick one of the two credential types below.

### API token

Choose an expiry of 1 to 365 days and select these scopes (filter the list by "Rovo MCP"):

- `read:jira:agent-interface`, `write:jira:agent-interface`, `search:jira:agent-interface`
- `read:confluence:agent-interface`, `write:confluence:agent-interface`, `search:confluence:agent-interface`
- `read:me`, `read:account`

:::warning
Never select `delete:*` or `manage:*` scopes. Scopes cannot be changed after the token is created, so create a new token to change them.
:::

Paste the token into the toolset's `Authorization: Bearer` header.

### OAuth 2.0 (client credentials)

Select the same scopes. Paste the client ID and client secret into the toolset's client-credentials option. The token URL is pre-filled with `https://auth.atlassian.com/oauth/token`.

A Jira-only toolset drops the Confluence scopes, and the reverse.

## CLI

Atlassian has no command-line way to create service accounts or their credentials. Use the console steps above.

## Verify

```bash
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

# With an API token:
read -rs -p "API token: " TOKEN; echo   # zsh: read -s "TOKEN?API token: "
export TOKEN

printf 'Authorization: %s\n' "Bearer $TOKEN" \
  | curl -sS --max-time 15 -X POST "https://mcp.atlassian.com/v2/mcp?tools=all" -H @- "${H[@]}" -d "$INIT"
```

If you created an OAuth credential instead, exchange it for a token first and use that as `TOKEN`:

```bash
read -rs -p "Client secret: " CLIENT_SECRET; echo   # zsh: read -s "CLIENT_SECRET?Client secret: "
export CLIENT_ID="<your client ID>"
TOKEN=$(curl -fsS -X POST https://auth.atlassian.com/oauth/token \
  -d grant_type=client_credentials -d client_id="$CLIENT_ID" \
  --data-urlencode client_secret@<(printf %s "$CLIENT_SECRET") | jq -r .access_token)
```

HTTP 200 with a JSON-RPC `result` means the credential works. A 401 means the token is wrong; a 403 means a scope is missing. The server needs `read:account` alongside `read:me` to find the account's sites.

Then save the toolset on the **AI Toolsets** page and click **Test** on its row.
