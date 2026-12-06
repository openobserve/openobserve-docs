---
title: ServiceNow toolset setup
description: "Create a ServiceNow MCP server and an OAuth inbound integration so the OpenObserve AI agent can read and update incidents and changes."
---

# Set up the ServiceNow toolset

The ServiceNow prebuilt toolset connects the OpenObserve AI agent to the MCP server on your ServiceNow instance. You create the server and an OAuth integration in ServiceNow, then connect from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

## Requirements

ServiceNow Zurich or later, with Now Assist activated (the `sn_mcp_server` plugin).

## Create the server and integration

ServiceNow has no CLI for this, so it is a console procedure.

1. Open **All > MCP Server Console > Configuration > Servers > Create server**. This needs the `sn_mcp_server.admin` role.
    - Enter a **Name**. It becomes part of the URL.
    - Select the tools to expose: the read tools, plus incident and change create and update and work notes. Do not expose delete tools.
    - Click **Create**, and confirm the server is **Active** (activate it if it is not). You can also use the default server, `sn_mcp_server_default`.
2. Open **All > Machine Identity Console > Inbound integrations > New integration > OAuth - Authorization code grant**.
    - Set the **Redirect URL** to the redirect URI shown in the OpenObserve form.
    - Leave **Allow access only to APIs in selected scope** cleared. ServiceNow's MCP setup requires this.
    - Under **Advanced options**, set **Token Format** to **JWT**.
    - Click **Save**, then **Skip for now** on the scope prompt, and copy the client ID and client secret.
3. In the OpenObserve form, enter your instance, the server name, the client ID, and the client secret. Use these values:
    - Authorization URL: `https://<instance>.service-now.com/oauth_auth.do`
    - Token URL: `https://<instance>.service-now.com/oauth_token.do`
    - Scope: `mcp_server`
4. Click **Connect**, signing in as a dedicated user that has the roles and ACLs the exposed tools need.

:::warning
With **Allow access only to APIs in selected scope** cleared, the token can reach any REST API that the connecting user's roles allow. Give the dedicated user only the roles the MCP tools need.
:::

## Verify

Save the toolset on the **AI Toolsets** page and click **Test** on its row. It is the only check, because only OpenObserve holds the OAuth token. A 403 on a tool call means the connected user lacks that tool's role or ACL.
