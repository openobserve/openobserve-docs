---
title: Argo CD
metaTitle: Argo CD Events and Metrics Integration Guide
description: Send Argo CD deploy, sync and health events to OpenObserve with a notifications webhook, and scrape its controller metrics.
---

# Integration with Argo CD

This guide sends **Argo CD** deploy, sync and health events to OpenObserve with a notifications webhook, and optionally scrapes the Argo CD controller metrics.

## Overview

| What | How | Where it lands |
| --- | --- | --- |
| Deploy, sync and health events, one JSON object each | Argo CD notifications webhook service posts straight to OpenObserve | Logs stream `argocd_events` |
| Controller metrics (`argocd_app_info`, `argocd_app_sync_total` and more) | The OpenObserve Kubernetes collector scrapes annotated pods | One metrics stream per metric, `argocd_*` |

Nothing runs between Argo CD and OpenObserve for the events. The notifications controller sends an `Authorization: Basic` header itself, with the token kept in `argocd-notifications-secret`. The Argo CD starter pack in OpenObserve detects the metrics once they land.

## Steps to Integrate

:::accordion[Prerequisites]

- An OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) that your cluster can reach over HTTPS
- Argo CD installed in the `argocd` namespace, with the built-in notifications controller (the default in the official install manifests and Helm chart)
- `kubectl` access to the cluster, and a Bash-compatible shell (the commands use a here-document)
- One organization **ingestion token** for this source. In OpenObserve, open **Data > Data sources > DevOps > Argo CD**, create the token under **Manage tokens**, and pick it in the token selector. Every snippet on the page then carries it. An ingestion token can write data but cannot read it, so you can revoke it without touching other sources.

The commands use the workload and ConfigMap names of the official install manifests. If you installed with Helm, replace them with the names your release created. Replace `<openobserve_host>`, `<org_id>` and `<token>` in the commands below with the values shown on that page. `<token>` is the base64 value that follows `Basic ` in the snippets.
:::

:::accordion[Step 1: Store the token in the notifications secret]

The webhook service reads the token from `argocd-notifications-secret`, so it stays out of the ConfigMap.

```bash
kubectl -n argocd patch secret argocd-notifications-secret --type merge --patch-file /dev/stdin <<'EOF'
stringData:
  openobserve-token: "<token>"
EOF
```
:::

:::accordion[Step 2: Add the webhook service and template]

This adds a webhook service named `openobserve` that posts to the `argocd_events` stream, and one template, `openobserve`. The template sends the application, project, revision, sync status, health status, operation phase and destination as one JSON object.

```bash
kubectl -n argocd patch configmap argocd-notifications-cm --type merge --patch-file /dev/stdin <<'EOF'
data:
  service.webhook.openobserve: |
    url: https://<openobserve_host>/api/<org_id>/argocd_events/_json
    headers:
    - name: Content-Type
      value: application/json
    - name: Authorization
      value: Basic $openobserve-token
  template.openobserve: |
    webhook:
      openobserve:
        method: POST
        body: |
          {
            "application": "{{.app.metadata.name}}",
            "project": "{{.app.spec.project}}",
            "revision": "{{with .app.status.operationState}}{{with .syncResult}}{{.revision}}{{end}}{{end}}",
            "sync_status": "{{.app.status.sync.status}}",
            "health_status": "{{.app.status.health.status}}",
            "operation_phase": "{{with .app.status.operationState}}{{.phase}}{{end}}",
            "destination_server": "{{.app.spec.destination.server}}",
            "destination_namespace": "{{.app.spec.destination.namespace}}"
          }
EOF
```

The header value `Basic $openobserve-token` is replaced by Argo CD with the secret key `openobserve-token`.
:::

:::accordion[Step 3: Add the triggers and subscribe every application]

The catalog triggers send catalog templates, which have no webhook section, so they cannot send to OpenObserve. This step adds four triggers of its own. Their conditions and `oncePer` are copied from the catalog triggers `on-deployed`, `on-sync-succeeded`, `on-sync-failed` and `on-health-degraded`, and each sends the `openobserve` template. A default subscription covers every application, so no per-application annotations are needed.

```bash
kubectl -n argocd patch configmap argocd-notifications-cm --type merge --patch-file /dev/stdin <<'EOF'
data:
  trigger.openobserve-on-deployed: |
    - description: Application is synced and healthy. Triggered once per commit.
      oncePer: app.status.operationState?.syncResult?.revision
      send:
      - openobserve
      when: app.status.operationState != nil and app.status.operationState.phase in ['Succeeded'] and app.status.health.status == 'Healthy' and (!time.Parse(app.status.health.lastTransitionTime).Add(1 * time.Minute).Before(time.Parse(app.status.operationState.finishedAt)) or time.Parse(app.status.health.lastTransitionTime).Before(time.Parse(app.status.operationState.startedAt)))
  trigger.openobserve-on-sync-succeeded: |
    - description: Application syncing has succeeded
      oncePer: app.status.operationState?.syncResult?.revision
      send:
      - openobserve
      when: app.status.operationState != nil and app.status.operationState.phase in ['Succeeded']
  trigger.openobserve-on-sync-failed: |
    - description: Application syncing has failed
      oncePer: app.status.operationState?.syncResult?.revision
      send:
      - openobserve
      when: app.status.operationState != nil and app.status.operationState.phase in ['Error', 'Failed']
  trigger.openobserve-on-health-degraded: |
    - description: Application has degraded
      oncePer: app.status.operationState?.syncResult?.revision
      send:
      - openobserve
      when: app.status.health.status == 'Degraded'
  subscriptions: |
    - recipients:
      - openobserve
      triggers:
      - openobserve-on-deployed
      - openobserve-on-sync-succeeded
      - openobserve-on-sync-failed
      - openobserve-on-health-degraded
EOF
```

This sets the `subscriptions` key of `argocd-notifications-cm`. If your ConfigMap already has one, merge the entries by hand instead of running the command as is.
:::

:::accordion[Step 4: Scrape the controller metrics (optional)]

The official Argo CD install manifests carry no scrape annotations. The OpenObserve Kubernetes collector scrapes every pod annotated `prometheus.io/scrape: "true"`, so this adds them to the application controller (port 8082), the API server (8083) and the repo server (8084). The pods restart once. If your application controller runs as a Deployment (the Helm chart does this with dynamic cluster distribution), change `statefulset` to `deployment` in the first command.

```bash
kubectl -n argocd patch statefulset argocd-application-controller --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"8082"}}}}}'
kubectl -n argocd patch deployment argocd-server --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"8083"}}}}}'
kubectl -n argocd patch deployment argocd-repo-server --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"8084"}}}}}'
```

This needs the OpenObserve Kubernetes collector. If you do not have it yet, set it up first from **Data > Data sources > Recommended > Kubernetes**. If a GitOps tool manages Argo CD itself, put the annotations in its source too, or the next sync removes them.
:::

:::accordion[Step 5: Verify]

Sync an application, or wait for its next sync. Each trigger sends at most once per revision. In OpenObserve, open **Logs**, pick the `argocd_events` stream and run a search. Each record has these fields:

| Field | Meaning |
| --- | --- |
| `application` | Application name |
| `project` | Argo CD project |
| `revision` | Revision of the last sync operation, empty if there was none or the application has several sources |
| `sync_status` | Sync status when the event was sent. It can still read `OutOfSync` on the event for the sync that just finished |
| `health_status` | Health status when the event was sent |
| `operation_phase` | Phase of the last sync operation, empty if there was none |
| `destination_server` | Destination cluster URL, empty if the application targets the cluster by name |
| `destination_namespace` | Destination namespace |

A healthy application can match both `on-deployed` and `on-sync-succeeded` for the same sync, and the record does not say which trigger sent it, so you will see two similar records.

The Data Sources page checks only the `argocd_events` stream. It does not check the metrics from step 4: look for the `argocd_app_info` stream under **Metrics**.
:::

## Troubleshooting

:::accordion[No events in `argocd_events`?]

- Check the notifications controller log: `kubectl -n argocd logs deploy/argocd-notifications-controller`. A line such as `Trigger 'openobserve-on-deployed' TRIGGERED` means the trigger fired. If delivery failed, a `Failed to notify recipient {openobserve }` line follows with the HTTP status OpenObserve answered.
- `error code 401` means the token is wrong or revoked. Check the `openobserve-token` key in `argocd-notifications-secret` and that the header value is `Basic $openobserve-token`. Secret changes apply without a restart.
- Confirm the URL in `service.webhook.openobserve` ends in `/api/<org_id>/argocd_events/_json` and that the cluster can reach `<openobserve_host>` over HTTPS.
- Triggers evaluate the current state of each application. An application whose state matches none of the four conditions sends nothing, and each revision sends at most once.
:::

:::accordion[Not every sync sends an event?]

Each trigger has the catalog's `oncePer` set to the revision of the last sync, so it sends at most once per revision. A re-sync of the same revision is not sent again.
:::

:::accordion[Notifications you already had stopped working?]

Step 3 sets the `subscriptions` key. If the ConfigMap had one, the command replaced it: merge your old entries back in.
:::

:::accordion[No `argocd_app_info` metric?]

- Check the annotations are on the pod template: `kubectl -n argocd get statefulset argocd-application-controller -o jsonpath='{.spec.template.metadata.annotations}'`
- Confirm the OpenObserve Kubernetes collector is running in the cluster.
:::
