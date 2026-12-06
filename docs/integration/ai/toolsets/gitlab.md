---
title: GitLab toolset setup
description: "Create a fine-grained GitLab personal access token so the OpenObserve AI agent can use GitLab's MCP server for issues, merge requests, and pipelines."
---

# Set up the GitLab toolset

The GitLab prebuilt toolset connects the OpenObserve AI agent to the MCP server built into GitLab at `https://<gitlab-host>/api/v4/mcp`. This page shows how to create the credential it needs before you open the **AI Toolsets** form. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

## Requirements

- GitLab 19.5 or later, where the MCP server is generally available.
- Fine-grained personal access tokens, generally available in GitLab 19.2. Legacy personal access tokens and project or group access tokens are rejected with `403 insufficient_scope`.
- MCP client access enabled. It is on by default. If it was turned off, re-enable it in group **Settings > General > Permissions and group features > MCP client access** (GitLab.com), or **Admin > Settings > General > Visibility and access controls > MCP client access** (self-managed).

## Option 1: fine-grained personal access token

1. Create a dedicated machine user that is a member only of the groups or projects the agent should use, at the **Developer** role (**Reporter** if it never touches merge requests).
2. Sign in as that user and open **Avatar > Edit profile > Access > Personal access tokens > Generate token > Fine-grained token**.
3. On the **User** tab, grant **MCP tool > Execute**.
4. On the **Group and project** tab, select the groups or projects, then grant Read on Work Item (issues are work items), Merge Request, Repository, Deployment, Pipeline, and Job, plus Create and Update on Work Item and Merge Request.
5. Click **Generate token** and copy it.

:::warning
Keep the machine user's group and project memberships narrow: they bound what the agent can reach.
:::

### CLI

GitLab's REST API can create the token (this API may not be available on every GitLab offering; use the console steps if the request is rejected). The request below creates a token for the caller, so `BOOTSTRAP_TOKEN` must belong to the machine user and be allowed to create personal access tokens. Set `RESOURCE_SCOPES` to the `granular_scopes` entries for your groups or projects, as described in the [GitLab personal access tokens API](https://docs.gitlab.com/api/personal_access_tokens/).

```bash
export GITLAB_HOST="gitlab.example.com"
EXPIRES=$(date -u -v+90d +%F)   # on Linux: date -u -d '+90 days' +%F
RESOURCE_SCOPES='<granular_scopes entries for your groups or projects>'

TOKEN=$(printf 'PRIVATE-TOKEN: %s\n' "$BOOTSTRAP_TOKEN" | \
  curl -fsS -X POST "https://$GITLAB_HOST/api/v4/user/personal_access_tokens" \
  -H @- -H 'Content-Type: application/json' \
  -d '{"name":"openobserve-autobot","expires_at":"'"$EXPIRES"'",
       "granular_scopes":[
         {"access":"user","permissions":["execute_mcp_tool"]},
         '"$RESOURCE_SCOPES"']}' \
  | jq -r .token)
[ -n "$TOKEN" ] && [ "$TOKEN" != null ] || { echo "token creation failed" >&2; false; }
```

Copy the token to your clipboard with `printf %s "$TOKEN" | pbcopy` (Linux: `xclip -selection clipboard`) and paste it into OpenObserve.

## Option 2: OAuth

OpenObserve signs in as the connecting user and renews the access token on its own.

**GitLab.com:** in the toolset form, choose the **OAuth (sign in with GitLab)** method instead of **Token**. If an administrator has set up this installation's GitLab app, the form says the toolset connects through it and there is nothing to register: save the toolset, open it again and click **Connect** as the dedicated machine user. If the form says "An administrator must set up the GitLab app for this installation.", no shared app exists yet. Click **Use our own app** and register one below, unless the administrator has turned off own apps, which blocks them only at the vendor's default address (see [Shared OAuth apps](shared-oauth-apps.md)). **Self-managed GitLab always needs its own app**, because every installation has its own GitLab host and an app is registered on that host. The same applies when you point the preset at a self-managed host: also set the form's authorize and token URLs to `https://<gitlab-host>/oauth/authorize` and `https://<gitlab-host>/oauth/token`, so the app's client ID is not sent to gitlab.com.

To register your own app (click **Use our own app** in the form first):

1. Open **Settings > Applications** in the group (or **Avatar > Edit profile > Access > Applications** for a user-owned app, or **Admin > Applications > New application** for an instance-wide app on self-managed GitLab) and add a new application.
2. Enter a **Name** and set the **Redirect URI** to the redirect URI shown in the OpenObserve toolset form. List one URI per line for each OpenObserve region that will connect; the redirect URI must match exactly.
3. Select the `mcp` scope and nothing else (it is the only scope OpenObserve requests), and keep **Confidential** selected, because OpenObserve authenticates with the application secret. (GitLab's MCP page describes a non-confidential setup for clients that have no secret; OpenObserve is not one.) Click **Save application**.
4. Copy the **Application ID** and **Secret** into the OpenObserve form and save the toolset. Then open it again and click **Connect**.

Connect as the dedicated machine user. The fine-grained limits above apply to personal access tokens; for an OAuth connection, the machine user's role in each project is the limit, so give it the lowest role that covers what the agent should do (**Reporter** if it never creates merge requests, otherwise **Developer**), and keep branch protections in place. If you register a group-owned or instance-wide application with fine-grained permissions, declare **MCP tool > Execute** on the application itself; access is then the intersection of the application's permissions and the user's role. Without it, a user can authorize and still be denied. The `mcp` scope allows access to the MCP server, which exposes the same issue, merge request and pipeline tools as Option 1.

### Refresh and reconnecting

GitLab issues a refresh token with every access token, and each refresh replaces both. GitLab's documentation does not state a refresh-token lifetime. If GitLab rejects the refresh token, the toolset is marked **Reconnect required**. Open it, click **Reconnect** and sign in again. Renewing the application's secret in GitLab breaks existing clients until the new secret is saved in OpenObserve. Connect and Disconnect act on the current region only.

## Verify

```bash
export GITLAB_HOST="gitlab.example.com"
read -rs -p "Token: " TOKEN; echo; export TOKEN   # zsh: read -s "TOKEN?Token: "
INIT='{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'
H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: %s\n' "Bearer $TOKEN" \
  | curl -sS --max-time 15 -X POST "https://$GITLAB_HOST/api/v4/mcp" -H @- "${H[@]}" -d "$INIT"
```

HTTP 200 with a JSON-RPC `result` means the token works. A 401 means the token is wrong; a 403 means a scope or permission is missing, or MCP access is disabled for the group.

Then save the toolset on the **AI Toolsets** page and click **Test** on its row. For OAuth connections, **Test** is the only check.
