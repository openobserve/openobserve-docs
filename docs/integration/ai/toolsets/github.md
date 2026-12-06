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

## Option 2: GitHub App (OAuth)

1. In your organization, open **Settings > Developer settings > GitHub Apps > New GitHub App**.
2. Set the **Callback URL** to the redirect URI shown in the OpenObserve toolset form. Keep **Expire user authorization tokens** on and turn **Webhook > Active** off.
3. Grant the same permissions as in Option 1, choose **Only on this account**, and click **Create GitHub App**.
4. Generate a client secret and install the app on your organization, choosing **Only select repositories** and the same repositories as in Option 1.
5. Paste the client ID and client secret into the OpenObserve form and click **Connect**, signing in as the machine user.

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
