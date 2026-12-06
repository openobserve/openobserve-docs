---
title: GitHub toolset setup
description: "Create a fine-grained personal access token or GitHub App so the OpenObserve AI agent can read repositories, issues, pull requests, and deployments."
---

# Set up the GitHub toolset

The GitHub prebuilt toolset connects the OpenObserve AI agent to GitHub's hosted MCP server at `https://api.githubcopilot.com/mcp/`. This page shows how to create the credential it needs before you open the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

:::note
Create the credential as a dedicated machine user, not as a person, and grant it only the repositories the agent should touch.
:::

## Option 1: fine-grained personal access token

GitHub has no CLI or API for creating personal access tokens, so this is a console procedure.

1. Sign in as the machine user and open **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Set **Resource owner** to your organization and **Repository access** to **Only select repositories**.
3. Under **Permissions**, grant:
    - **Contents**: Read
    - **Deployments**: Read
    - **Actions**: Read
    - **Issues**: Read and write
    - **Pull requests**: Read and write

    **Metadata: Read** is added automatically.
4. Click **Generate token** and copy it.

An organization owner may need to approve the token under the organization's **Settings > Personal access tokens > Pending requests**. Until it is approved, the token reads only public repositories. If your organization uses Copilot Business or Enterprise, also enable the **MCP servers in Copilot** policy.

## Option 2: OAuth

With OAuth, OpenObserve signs in as the machine user and renews the access token on its own, so no personal access token is stored. OpenObserve keeps the refresh token (encrypted) to renew the short-lived access token.

In the toolset form, choose the **OAuth (sign in with GitHub)** method instead of **Token**. If an administrator has set up this installation's GitHub app, the form says the toolset connects through it and there is nothing to register: save the toolset, open it again and click **Connect** as the machine user. If the form says "An administrator must set up the GitHub app for this installation.", no shared app exists yet. Click **Use our own app** and register one below, unless the administrator has turned off own apps, which blocks them only at the vendor's default address (see [Shared OAuth apps](shared-oauth-apps.md)). On a shared app, a GitHub admin must also install the app on your organization with **Only select repositories** and the same repositories as in Option 1, before you connect.

To use your own app, click **Use our own app** and register it in the machine user's organization:

1. Open **Settings > Developer settings > GitHub Apps > New GitHub App**.
2. Enter a **GitHub App name** and a **Homepage URL**.
3. Under **Callback URL**, add the redirect URI shown in the OpenObserve toolset form. Each OpenObserve region has its own redirect URI; add one for every region that will connect (GitHub allows up to 10).
4. Keep **Expire user authorization tokens** on and turn **Webhook > Active** off.
5. Under **Permissions > Repository permissions**, grant the same permissions as in Option 1: **Contents**, **Deployments** and **Actions** as Read, **Issues** and **Pull requests** as Read and write.
6. Under **Where can this GitHub App be installed?**, choose **Only on this account**, then click **Create GitHub App**.
7. Under **Client secrets**, click **Generate a new client secret** and copy it with the **Client ID**.
8. Open **Install App**, install it on your organization, choose **Only select repositories** and pick the same repositories as in Option 1.
9. Paste the client ID and client secret into the OpenObserve form and save the toolset. Then open it again and click **Connect**, signing in as the machine user.

OpenObserve requests the `repo` scope when it connects. A GitHub App ignores scopes and uses the permissions you granted above, which are narrower than `repo`; this is why the guide recommends a GitHub App. If you register an OAuth App instead, the connection gets the full `repo` access.

### Refresh and reconnecting

A GitHub user access token lasts 8 hours and its refresh token 6 months; each refresh issues a new refresh token and extends the window. If the refresh token expires or is revoked, the toolset is marked **Reconnect required**. Open the toolset, click **Reconnect** and sign in again; nothing else changes. If you regenerate the app's client secret, update it in the OpenObserve form before deleting the old one. Connect and Disconnect act on the current region only.

## CLI

GitHub has no command-line way to create either credential. Use the console steps above.

## Verify

Set the variables, then send an MCP `initialize` request with the token. The `printf` pipe keeps the token out of the process list; run it with shell tracing off.

```bash
read -rs -p "Token: " TOKEN; echo; export TOKEN   # zsh: read -s "TOKEN?Token: "
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $TOKEN" \
  | curl -sS --max-time 15 -X POST https://api.githubcopilot.com/mcp/ -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the token works. A 401 means the token is wrong; a 403 means a permission is missing.

Then save the toolset on the **AI Toolsets** page and click **Test** on its row. For OAuth connections, **Test** is the only check, because only OpenObserve holds the token.
