---
title: Argo CD toolset setup
description: "Create an Argo CD project role and token, and run the Argo CD MCP server, so the OpenObserve AI agent can inspect applications and restart workloads."
---

# Set up the Argo CD toolset

Argo CD has no hosted MCP server, so you run one in your own cluster and point the OpenObserve AI agent at it. This page covers the Argo CD credential, the MCP server deployment, and verification. See [Custom AI Toolsets](../custom-toolsets.md) for how toolsets work.

The server is [`argoproj-labs/mcp-for-argocd`](https://github.com/argoproj-labs/mcp-for-argocd). Use the image `quay.io/argoprojlabs/mcp-for-argocd:0.9.0` or `ghcr.io/argoproj-labs/mcp-for-argocd:0.9.0`. That release is built on a Node 20 base image, which is end of life; move to the next release once it is published.

## Create the Argo CD credential

Use a project role with a JWT token, so the agent's access is limited to one AppProject.

### Console

1. In Argo CD, open **Settings > Projects > `<project>` > Roles > Add Role** and name it `openobserve-agent`.
2. Add these policies, all with the **allow** action: `get`, `action/apps/Deployment/restart`, and `action/apps/StatefulSet/restart`. The `get` policy on the `logs` resource may not be settable in the UI; add it with the CLI line below.
3. Open **JWT Tokens > Create** and copy the token.

### CLI

```bash
export ARGOCD_HOST=argocd.example.com PROJ=team-a   # your AppProject
argocd login "$ARGOCD_HOST" --sso
argocd proj role create "$PROJ" openobserve-agent
for a in get 'action/apps/Deployment/restart' 'action/apps/StatefulSet/restart'; do
  argocd proj role add-policy "$PROJ" openobserve-agent -a "$a" -p allow -o '*'
done
argocd proj role add-policy "$PROJ" openobserve-agent -a get -p allow -o '*' -r logs
export ARGOCD_API_TOKEN=$(argocd proj role create-token "$PROJ" openobserve-agent -e 8760h -t)
```

The token also inherits `policy.default` from the `argocd-rbac-cm` ConfigMap. A default such as `role:readonly` is granted to every authenticated token, so it would give this token read access to all projects. The verification below checks this; if it does, ask your Argo CD administrator to change the default rather than doing it for this integration alone.

:::warning
**Sync is opt-in.** The sync tool takes a caller-chosen `revision`, sync options, and `prune`, so a sync can deploy any commit in the application's repository or delete resources, under Argo CD's own identity. Grant `sync` only for applications whose repository you trust that much:
`argocd proj role add-policy "$PROJ" openobserve-agent -a sync -p allow -o '<app>'`.
Every sync still needs approval in OpenObserve, and the approval shows those arguments.
:::

## Run the MCP server

```bash
export ARGOCD_HOST=argocd.example.com   # your Argo CD host
export MCP_HOST=argocd-mcp.example.com
export MCP_AUTH_TOKEN=$(openssl rand -hex 32)
kubectl create namespace argocd-mcp
kubectl -n argocd-mcp create secret generic argocd-mcp --from-env-file=<(printf 'MCP_AUTH_TOKEN=%s\n' "$MCP_AUTH_TOKEN")
kubectl -n argocd-mcp apply -f - <<EOF
apiVersion: apps/v1
kind: Deployment
metadata: { name: argocd-mcp }
spec:
  replicas: 1
  selector: { matchLabels: { app: argocd-mcp } }
  template:
    metadata: { labels: { app: argocd-mcp } }
    spec:
      automountServiceAccountToken: false
      containers:
      - name: argocd-mcp
        image: quay.io/argoprojlabs/mcp-for-argocd:0.9.0
        args: ["http", "--stateless", "--bind-address", "0.0.0.0", "--allowed-host-header", "$MCP_HOST"]
        env: [ { name: ARGOCD_BASE_URL, value: "https://$ARGOCD_HOST" } ]
        envFrom: [ { secretRef: { name: argocd-mcp } } ]
        ports: [ { containerPort: 3000, name: http } ]
---
apiVersion: v1
kind: Service
metadata: { name: argocd-mcp }
spec: { selector: { app: argocd-mcp }, ports: [ { port: 3000, targetPort: http } ] }
EOF
```

Expose `https://$MCP_HOST` through your Ingress with TLS, and turn proxy buffering off.

In the OpenObserve form, set the URL to `https://$MCP_HOST/mcp`. The preset sends the Argo CD token as the `x-argocd-api-token` header and `Authorization: Bearer $MCP_AUTH_TOKEN` for the listener. The Argo CD token stays in OpenObserve only.

## Verify

```bash
# If you used the console, set PROJ and ARGOCD_API_TOKEN (the JWT token) first.
# As an admin, check the role's policies: get, restart, logs (+ sync if opted in).
argocd proj role get "$PROJ" openobserve-agent

H=(-H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream')

printf 'Authorization: Bearer %s\nx-argocd-api-token: %s\n' "$MCP_AUTH_TOKEN" "$ARGOCD_API_TOKEN" \
  | curl -sS --max-time 15 -X POST "https://$MCP_HOST/mcp" -H @- "${H[@]}" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"o2-verify","version":"0"}}}'

# The CLI reads these variables, which keeps the token out of argv.
export ARGOCD_AUTH_TOKEN="$ARGOCD_API_TOKEN" ARGOCD_SERVER="$ARGOCD_HOST"
# Use one real application; add its namespace first (<project>/<namespace>/<app>) if it is outside the Argo CD namespace.
argocd account can-i get applications "$PROJ/<app>"     # expect: yes
argocd account can-i get applications "<other-project>/<app>"  # expect: no; yes means policy.default is too broad
argocd account can-i delete applications "$PROJ/<app>"  # expect: no
argocd account can-i sync applications "$PROJ/<app>"    # expect: no, unless you opted in for <app>
```

The first request only proves the listener token and the server are reachable; it does not call Argo CD, so a wrong Argo CD token still returns 200. The `argocd` commands and **Test** are what check the Argo CD token.

If the cross-project check returns `yes`, stop: do not save the toolset until your Argo CD administrator has narrowed `policy.default`, because the agent could then read other teams' applications. Otherwise, save the toolset on the **AI Toolsets** page and click **Test** on its row.
