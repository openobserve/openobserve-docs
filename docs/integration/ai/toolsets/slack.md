---
title: Slack toolset setup
description: "Create a Slack app from a manifest and enable its MCP server so the OpenObserve AI agent can search public channels and post messages as a connected user."
---

# Set up the Slack toolset

The Slack prebuilt toolset connects the OpenObserve AI agent to Slack's hosted MCP server at `https://mcp.slack.com/mcp`. It uses OAuth only: you create a Slack app, then connect it from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

The app must be internal to your workspace (or listed in the Slack Marketplace). All scopes are user scopes, so the agent acts as the user who connects.

There are two ways to get that app:

- **Shared app:** Slack has no token method, so the form goes straight to OAuth. If an administrator has set up this installation's Slack app, the form says the toolset connects through it and there is nothing to register: save the toolset, open it again and click **Connect** as a dedicated, least-privileged workspace user, not an admin. If the form says "An administrator must set up the Slack app for this installation.", no shared app exists yet. Click **Use our own app** and register one below, unless the administrator has turned off own apps, which blocks them only at the vendor's default address (see [Shared OAuth apps](shared-oauth-apps.md)). The agent acts as that user for the whole org. A workspace admin may first need to approve the app for your workspace. Skip "Create your own app". This works only when the installation's operator has a Slack app that Slack allows to use its MCP server, which means a Marketplace-listed one; see [Shared OAuth apps](shared-oauth-apps.md).
- **Your own app:** click **Use our own app**, and create an internal app in your workspace, as below. OpenObserve requests the six user scopes in the manifest when it connects.

## Create your own app

1. Open [api.slack.com/apps](https://api.slack.com/apps), choose **Create New App > From a manifest**, pick your workspace, and paste:

    ```yaml
    display_information:
      name: OpenObserve Autobot
    oauth_config:
      redirect_urls:
        - <redirect URI shown in the OpenObserve form>
      scopes:
        user:
          - search:read.public
          - search:read.users
          - channels:history
          - channels:read
          - users:read
          - chat:write
    settings:
      token_rotation_enabled: false
    ```

    These scopes cover public channels only. Searching and reading private channels and direct messages is not available through this toolset, so do not add scopes for them.
2. In the app settings, open **Agents > Slack Model Context Protocol (MCP) Server** and turn it **On**. This step is only available in the Slack UI.
3. Click **Install to Workspace**. A workspace admin approves the installation.
4. Under **Basic Information**, copy the **Client ID** and **Client Secret** into the OpenObserve form and save the toolset. Then open it again and click **Connect** as a dedicated, least-privileged workspace user, not the admin who approved the installation. The agent acts as that user. Posting is the one write action: the agent can send a message to any conversation that user may post in, and every message waits for approval in OpenObserve.

If the app has an IP allowlist, add OpenObserve's egress IP addresses.

## CLI

The Slack API's `apps.manifest.create` method creates the app from the same manifest, which it takes as JSON. It needs an app configuration token (`SLACK_CONFIG_TOKEN`) and the redirect URI from the OpenObserve form (`REDIRECT_URI`).

```bash
cat > manifest.json <<JSON
{
  "display_information": { "name": "OpenObserve Autobot" },
  "oauth_config": {
    "redirect_urls": ["$REDIRECT_URI"],
    "scopes": { "user": ["search:read.public", "search:read.users", "channels:history", "channels:read", "users:read", "chat:write"] }
  },
  "settings": { "token_rotation_enabled": false }
}
JSON
printf 'Authorization: Bearer %s\n' "$SLACK_CONFIG_TOKEN" \
  | curl -fsS https://slack.com/api/apps.manifest.create -H @- --data-urlencode manifest@manifest.json | jq '{ok, app_id, error}'
rm manifest.json
```

The raw response contains the app's client secret and signing secret, so the command prints only the result and app ID. Copy the client secret from **Basic Information** in the Slack UI.

Then turn on the MCP server (step 2) in the Slack UI and continue from step 3.

## Verify

Save the toolset on the **AI Toolsets** page and click **Test** on its row. It is the only check, because only OpenObserve holds the OAuth token.
