---
title: Shared OAuth apps
description: "Register a vendor OAuth app once for a self-hosted installation, so org admins connect Slack, PagerDuty, GitHub, GitLab, and Linear in one click."
---

# Shared OAuth apps

Without a shared app, each organization that connects an OAuth toolset registers its own app with the vendor and pastes the client ID and secret into the **AI Toolsets** form. On a self-hosted installation, an administrator of the `_meta` organization can register the app once instead. For these toolsets at their default address, the form starts on the installation's app: org admins choose **OAuth** and click **Connect**. Registering an app of their own is an explicit choice (**Use our own app**), where the installation allows it.

Only the app registration is shared. Each org still connects on its own, signs in to its own vendor account or workspace, and keeps its tokens in its own org. No org can reach another org's data through the shared app. On OpenObserve Cloud, OpenObserve registers these apps, so this page applies to self-hosted installations only.

## Which toolsets can share an app

A toolset can share an app when its vendor has one fixed sign-in URL for every customer.

| Toolset | Shared app | Notes |
|---|---|---|
| Slack | Yes | Slack only lets Marketplace-listed or workspace-internal apps use its MCP server. See [Slack](#slack). |
| PagerDuty | Yes | EU accounts (EU MCP host) use their own app. A shared app also needs PagerDuty to allow it in other PagerDuty accounts. |
| GitHub | Yes | Only for the OAuth method. A personal access token is always per org. |
| GitLab | Yes, for gitlab.com | Self-managed GitLab always needs the org's own app. |
| Linear | Yes | Only for the OAuth method. An API key is always per org. |
| ServiceNow | Never | Each customer has its own instance URL, so the app lives on that instance. |

A toolset uses the shared app only while its MCP URL is the preset's default. An org that points the toolset at a custom URL, such as a self-managed GitLab host or the PagerDuty EU host, must use its own app; saving a shared-app toolset there fails with "use your own app for a custom URL". Atlassian, Argo CD and custom toolsets use static or client-credentials secrets that belong to the org, so they have nothing to share.

## Before you start

You need to be root or an admin of the `_meta` organization.

Shared apps are stored per region and never replicated. If your installation runs several regions, register the callback URL of each region that will use the toolset on the vendor app, and repeat the **Save** step in each region.

## Register the vendor app

Open **Settings > AI Toolsets**, switch the organization selector to `_meta`, and open the second tab, **Shared OAuth apps**. The page shows the callback URL of the region you are in. Copy it rather than typing it, because it includes any base path your installation uses. Register the callback URL of every region on the vendor app, using the vendor steps below, and select only the scopes listed. The page pre-fills the authorize URL, token URL, and scope for each toolset; change them only if the vendor tells you to.

### Slack

For a single workspace, skip the shared app and let that workspace use its own internal app. Slack requires a Marketplace listing before an app can serve other workspaces through its MCP server, and the listing process has prerequisites of its own (see Slack's Marketplace documentation), so set up the shared app only once the app is listed.

1. Create the app at [api.slack.com/apps](https://api.slack.com/apps) from the manifest in the [Slack guide](slack.md), with every region's callback URL under `redirect_urls` (Slack allows several).
2. Turn on **Agents > Slack Model Context Protocol (MCP) Server**.
3. Copy the **Client ID** and **Client Secret** from **Basic Information**.

Slack states that unlisted apps are prohibited from using its MCP server: only Marketplace-published apps and apps internal to one workspace can. A shared app is used from many customers' workspaces, so it works only once the app is distributed and listed in the Slack Marketplace. An internal app only works for the workspace that owns it; in that case, keep Slack per org.

### PagerDuty

1. In PagerDuty, open **Integrations > Developer Tools > App Registration > New App**. This needs the Manager, Global Admin, or Account Owner role.
2. Under **Functionality > OAuth > Add**, choose **Scoped OAuth**, keep **Confidential client** selected, and select exactly the scopes in the [PagerDuty guide](pagerduty.md).
3. Add every region's callback URL as a redirect URL (PagerDuty accepts several `https://` URLs) and click **Save**.
4. Copy the client ID and secret.

EU accounts use their own app, because choosing the EU MCP host changes the toolset's URL away from the default. A scoped app registered in one PagerDuty account is not usable from other accounts until PagerDuty approves and publishes it and an admin in each target account installs it. Before telling orgs to use it, follow PagerDuty's [publishing documentation](https://docs.pagerduty.com/developer/publish-an-app) and test with an account other than the owner.

### GitHub

1. In the organization that will own the app, open **Settings > Developer settings > GitHub Apps > New GitHub App**.
2. Enter a **GitHub App name** and **Homepage URL**. Add every region's callback URL under **Callback URL** (GitHub allows up to 10), keep **Expire user authorization tokens** on, and turn **Webhook > Active** off.
3. Grant the repository permissions listed in the [GitHub guide](github.md) (OpenObserve requests the `repo` scope, which a GitHub App ignores in favour of these permissions), and, under **Where can this GitHub App be installed?**, keep **Only on this account** if every org connects to your own GitHub organization. Choose **Any account** only if orgs on other GitHub accounts must install it; if that is outside your policy, those orgs use their own app. Click **Create GitHub App**.
4. Generate a client secret, and copy it with the **Client ID**.

Each org then has a GitHub admin install it on their own organization with **Only select repositories** before clicking **Connect** as a dedicated machine user.

### GitLab

1. On gitlab.com, use a user-owned or a group-owned application (ownership decides who manages it; each person still authorizes with their own account). Before offering it, test a connection from an account that does not own the app. Open **Avatar > Edit profile > Access > Applications > Add new application**, or use a group's **Settings > Applications**.
2. Enter a name, add every region's callback URL on its own line as the **Redirect URI**, and select only the `mcp` scope. Keep **Confidential** selected, because OpenObserve authenticates with the application secret.
3. Click **Save application**, then copy the **Application ID** and **Secret**.

### Linear

1. Open **Settings > Administration > API > OAuth applications > New** in a workspace used only for managing the app (Linear recommends one, as every admin there can see the app).
2. Add every region's callback URL, and create the app. Linear's documentation does not state how many callback URLs it accepts, so confirm that all are saved.
3. Copy the **Client ID** and **Client secret**.

OpenObserve requests the `read,write` scopes from Linear. For other workspaces to install the app, keep it private if every org connects to that one workspace. Make it public only if orgs on other Linear workspaces must install it; if that is outside your policy, those orgs use their own app.

## Save the app in `_meta`

1. Open **Settings > AI Toolsets**, switch the organization selector to `_meta`, and open the **Shared OAuth apps** tab. Only `_meta` admins see it.
2. On the vendor's row, click **Set up** (or **Edit**), enter the **Client ID** and **Client secret**, and save. **Delete** is on the same row.
3. Repeat in every region.

The secret is encrypted at rest and shown afterwards only as `***`. Saving with `***` keeps the stored secret. Orgs see the toolset as available as soon as the app is saved; with no shared app saved, the org form says "An administrator must set up the <Vendor> app for this installation." **Delete** removes the app, and every org connected through it then shows **Reconnect required**.

## Let orgs use their own app

The **Allow orgs to use their own app** switch on the **Shared OAuth apps** tab is on by default. Orgs can then click **Use our own app** and register an app of their own, for example to sign in with a different vendor tenant; **Use this installation's app** switches back.

Turn it off and an org cannot save a toolset with its own app for any vendor on the list above at its default address. This holds whether or not that vendor's shared app is set up yet; the org sees "This installation does not allow its own <Vendor> app at the default URL, so saving is refused. Use this installation's app." and the API returns `override_disabled`. A custom address (a self-managed GitLab host, the PagerDuty EU host) may still use its own app, and toolsets that are already connected keep working.

## Rotate the client secret

Every org reads the same app, so order matters. First check how the vendor retires the old secret:

- **Overlap (the old secret keeps working for a while, as Slack's does unless you revoke it manually):** generate the new secret, save it in **Shared OAuth apps** in every region, check that **Test** passes on one org per region, then revoke the old secret. A passing **Test** can use a cached access token, so it does not prove the new secret works; confirm after the next token refresh.
- **Immediate cutover (GitLab invalidates the old secret when you renew it; Linear keeps existing grants but needs the current secret to refresh them):** line up the operator of every region first. Until each region saves the new secret, exchanges and refreshes fail for every org in that region.
- **New client (PagerDuty's recovery path for a compromised secret is to recreate the app's OAuth functionality; any change of client ID):** every org's connection shows **Reconnect required**, and each org admin must open the toolset and click **Reconnect**. Revoke outstanding tokens at the vendor first where the vendor requires it, and schedule the reconnects.

Regions that use the same vendor app share its fate even though each stores its own copy. Deleting the app in **Shared OAuth apps** has the same effect as a new client. Rotate in a quiet period.

One leaked shared secret affects every org on the installation. Orgs may also share the app's vendor rate limits, depending on how the vendor keys them. Treat the secret like any other installation secret.
