---
title: PagerDuty toolset setup
description: "Register a scoped OAuth app in PagerDuty so the OpenObserve AI agent can read incidents, services, and on-call schedules and update incidents."
---

# Set up the PagerDuty toolset

The PagerDuty prebuilt toolset connects the OpenObserve AI agent to PagerDuty's hosted MCP server at `https://mcp.pagerduty.com/mcp`. It uses an OAuth app that you register in PagerDuty and connect from the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

## Register the OAuth app

Creating an app needs the Manager, Global Admin, or Account Owner role. PagerDuty has no CLI for creating apps, so this is a console procedure.

1. Open **Integrations > Developer Tools > App Registration > New App**.
2. Under **Functionality > OAuth > Add**, choose **Scoped OAuth**. Select the read scopes for incidents, services, schedules, and on-call, plus write access for incidents.
3. Set the redirect URL to the redirect URI shown in the OpenObserve form. Keep **Confidential client** selected and click **Save**.
4. Copy the client ID and client secret into the OpenObserve form and click **Connect**, signing in as a dedicated user whose role allows acknowledging and resolving incidents and adding notes.

## CLI

PagerDuty has no command-line way to create OAuth apps. Use the console steps above.

## Verify

Save the toolset on the **AI Toolsets** page and click **Test** on its row. It is the only check, because only OpenObserve holds the OAuth token.

Accounts on the EU service region use `https://mcp.eu.pagerduty.com/mcp` instead of the URL above.
