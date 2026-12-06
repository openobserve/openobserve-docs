---
title: Slack toolset setup
description: "Create a Slack app from a manifest and enable its MCP server so the OpenObserve AI agent can search channels and post messages as a connected user."
---

# Set up the Slack toolset

The Slack prebuilt toolset connects the OpenObserve AI agent to Slack's hosted MCP server at `https://mcp.slack.com/mcp`. It uses OAuth only: you create a Slack app, then connect it from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

:::note
Connecting requires the OAuth connection method, which is available once it ships in OpenObserve.
:::

The app must be internal to your workspace (or listed in the Slack Marketplace). All scopes are user scopes, so the agent acts as the user who connects.

## Create the app

1. Open [api.slack.com/apps](https://api.slack.com/apps), choose **Create New App > From a manifest**, pick your workspace, and paste:

    ```yaml
    display_information:
      name: OpenObserve Autobot
    oauth_config:
      redirect_urls:
        - https://o2.example.com/web/ai/toolsets/oauth/callback   # the redirect URI shown in the OpenObserve form
      scopes:
        user:
          - search:read.public
          - channels:history
          - channels:read
          - users:read
          - chat:write
    settings:
      token_rotation_enabled: false
    ```

    Add `search:read.private` and `groups:history` for private channels, or the `im` and `mpim` scopes for direct messages, only if the agent should read those.
2. In the app settings, open **Agents > Slack Model Context Protocol (MCP) Server** and turn it **On**. This step is only available in the Slack UI.
3. Click **Install to Workspace**. A workspace admin approves the installation.
4. Under **Basic Information**, copy the **Client ID** and **Client Secret** into the OpenObserve form, then click **Connect** as the user the agent should act as.

If the app has an IP allowlist, add OpenObserve's egress IP addresses.

## CLI

The Slack API's `apps.manifest.create` method creates the app from the same manifest, using an app configuration token. Turning on the MCP server (step 2) stays in the UI.

## Verify

Click **Test** in the form after you connect. To check by hand, use a user token (`xoxp-…`):

```bash
export SLACK_USER_TOKEN="<xoxp token>"
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $SLACK_USER_TOKEN" \
  | curl -sS -X POST https://mcp.slack.com/mcp -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the token works. A 401 means the token is wrong; a 403 means a scope is missing.
