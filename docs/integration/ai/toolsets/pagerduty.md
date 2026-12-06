---
title: PagerDuty toolset setup
description: "Register a scoped OAuth app in PagerDuty so the OpenObserve AI agent can read incidents, services, and on-call schedules and update incidents."
---

# Set up the PagerDuty toolset

The PagerDuty prebuilt toolset connects the OpenObserve AI agent to PagerDuty's hosted MCP server at `https://mcp.pagerduty.com/mcp`. It uses an OAuth app that you register in PagerDuty and connect from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

There are two ways to get that app:

- **Shared app:** PagerDuty has no token method, so the form goes straight to OAuth. If an administrator has set up this installation's PagerDuty app, the form says the toolset connects through it and there is nothing to register: save the toolset, open it again and click **Connect** as a dedicated user whose role allows acknowledging and resolving incidents. If the form says "An administrator must set up the PagerDuty app for this installation.", no shared app exists yet. Click **Use our own app** and register one below, unless the administrator has turned off own apps, which blocks them only at the vendor's default address, so EU accounts can still use their own app (see [Shared OAuth apps](shared-oauth-apps.md)). The agent acts as that user for the whole org. Your PagerDuty admin must first install the shared app in your PagerDuty account. Skip the registration below. EU accounts use their own app: choosing the EU MCP host changes the preset's default URL, and a shared app works only at the default address.
- **Your own app:** for an EU account, first select the EU MCP host (`mcp.eu.pagerduty.com`); at that address your own app is allowed even when the administrator has turned off own apps at the default address. Then click **Use our own app** and register it in your PagerDuty account, as below. OpenObserve requests the nine scopes listed in step 2 when it connects.

## Register your own OAuth app

Creating an app needs the Manager, Global Admin, or Account Owner role. PagerDuty has no CLI for creating apps, so this is a console procedure.

1. Open **Integrations > Developer Tools > App Registration > New App**.
2. Under **Functionality > OAuth > Add**, choose **Scoped OAuth**. Select exactly these scopes: `incidents.read`, `incidents.write`, `services.read`, `schedules.read`, `oncalls.read`, `users.read`, `teams.read`, `escalation_policies.read`, and `change_events.read`.
3. Set the redirect URL to the redirect URI shown in the OpenObserve form. Keep **Confidential client** selected and click **Save**.
4. Copy the client ID and client secret into the OpenObserve form and save the toolset. Then open it again and click **Connect**, signing in as a dedicated user whose role allows acknowledging and resolving incidents. The form uses PagerDuty's authorization and token endpoints, `https://app.pagerduty.com/global/oauth/authorize` and `https://app.pagerduty.com/global/oauth/token`, for both the US and EU service regions.

:::warning
The incident write tool (`manage_incidents`) can also create incidents, add responders, and start incident workflows, not just acknowledge, resolve, and add notes. Each call waits for approval in OpenObserve.
:::

## Keeping the connection alive

OpenObserve renews the token only when the toolset is used. As PagerDuty documents, a refresh token expires after about 30 idle days, and an authorization also has an overall lifetime of about a year even with regular use (see PagerDuty's token lifetimes page). A connection that has expired is marked **Reconnect required**: open the toolset and click **Reconnect**. Click **Test** to confirm the connection before incident duty and after any long quiet period.

## CLI

PagerDuty has no command-line way to create OAuth apps. Use the console steps above.

## Verify

Save the toolset on the **AI Toolsets** page and click **Test** on its row. It is the only check, because only OpenObserve holds the OAuth token.

For an EU account, choose `mcp.eu.pagerduty.com` as the **Region (MCP host)** in the form instead of `mcp.pagerduty.com`.
