---
title: PagerDuty toolset setup
description: "Register a scoped OAuth app in PagerDuty so the OpenObserve AI agent can read incidents, services, and on-call schedules and update incidents."
---

# Set up the PagerDuty toolset

The PagerDuty prebuilt toolset connects the OpenObserve AI agent to PagerDuty's hosted MCP server at `https://mcp.pagerduty.com/mcp`. It uses an OAuth app that you register in PagerDuty and connect from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

:::note
Connecting requires the OAuth connection method, which is available once it ships in OpenObserve.
:::

## Register the OAuth app

Creating an app needs the Manager, Global Admin, or Account Owner role. PagerDuty has no CLI for creating apps, so this is a console procedure.

1. Open **Integrations > Developer Tools > App Registration > New App**.
2. Under **Functionality > OAuth > Add**, choose **Scoped OAuth**. Select the read scopes for incidents, services, schedules, and on-call, plus write access for incidents.
3. Set the redirect URL to the redirect URI shown in the OpenObserve form. Keep **Confidential client** selected and click **Save**.
4. Copy the client ID and client secret into the OpenObserve form and click **Connect**, signing in as a dedicated user whose role allows acknowledging and resolving incidents and adding notes.

## CLI

PagerDuty has no command-line way to create OAuth apps. Use the console steps above.

## Verify

Click **Test** in the form after you connect. To check by hand with an OAuth access token:

```bash
export TOKEN="<access token>"
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $TOKEN" \
  | curl -sS -X POST "https://mcp.pagerduty.com/mcp?tool_groups=full-tools" -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the token works. A 401 means the token is wrong; a 403 means a scope or role is missing.
