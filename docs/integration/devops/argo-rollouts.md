---
title: Argo Rollouts
metaTitle: Argo Rollouts Events and Metrics Integration Guide
description: Send Argo Rollouts completed, aborted, paused and analysis failed events to OpenObserve with a notifications webhook, and scrape the controller metrics.
---

# Integration with Argo Rollouts

This guide sends **Argo Rollouts** events to OpenObserve with a notifications webhook, and optionally scrapes the Rollouts controller metrics.

## Overview

| What | How | Where it lands |
| --- | --- | --- |
| Rollout completed, aborted, paused and analysis run failed events, one JSON object each | Argo Rollouts notifications webhook service posts straight to OpenObserve | Logs stream `argo_rollouts_events` |
| Rollout and analysis run state metrics | The OpenObserve Kubernetes collector scrapes the annotated controller pod | `rollout_*` and `analysis_run_*` metrics streams |

Argo Rollouts sends each event only to the trigger named `on-<event>`, so a trigger of your own would never fire. Instead, this guide restates the four built-in templates with a webhook section added and keeps their other sections as upstream ships them.

## Steps to Integrate

:::accordion[Prerequisites]

- An OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) that your cluster can reach over HTTPS
- Argo Rollouts installed in the `argo-rollouts` namespace
- `kubectl` access to the cluster, and a Bash-compatible shell (the commands use a here-document)
- One organization **ingestion token** for this source. In OpenObserve, open **Data > Data sources > DevOps > Argo Rollouts**, create the token under **Manage tokens**, and pick it in the token selector. Every snippet on the page then carries it. An ingestion token can write data but cannot read it, so you can revoke it without touching other sources.

The commands use the workload and ConfigMap names of the official install manifests. If you installed with Helm, replace them with the names your release created. Replace `<openobserve_host>`, `<org_id>` and `<token>` in the commands below with the values shown on that page. `<token>` is the base64 value that follows `Basic ` in the snippets.
:::

:::accordion[Step 1: Store the token in the notifications secret]

The first command creates `argo-rollouts-notification-secret` if it is missing. The install manifest ships it, but the Helm chart does not create it by default.

```bash
kubectl -n argo-rollouts get secret argo-rollouts-notification-secret >/dev/null 2>&1 \
  || kubectl -n argo-rollouts create secret generic argo-rollouts-notification-secret
kubectl -n argo-rollouts patch secret argo-rollouts-notification-secret --type merge --patch-file /dev/stdin <<'EOF'
stringData:
  openobserve-token: "<token>"
EOF
```
:::

:::accordion[Step 2: Add the webhook service]

The install manifest ships `argo-rollouts-notification-secret` but not `argo-rollouts-notification-configmap`, so the first command creates the ConfigMap if it is missing. The patch adds a webhook service named `openobserve` that posts to the `argo_rollouts_events` stream.

```bash
kubectl -n argo-rollouts get configmap argo-rollouts-notification-configmap >/dev/null 2>&1 \
  || kubectl -n argo-rollouts create configmap argo-rollouts-notification-configmap
kubectl -n argo-rollouts patch configmap argo-rollouts-notification-configmap --type merge --patch-file /dev/stdin <<'EOF'
data:
  service.webhook.openobserve: |
    url: https://<openobserve_host>/api/<org_id>/argo_rollouts_events/_json
    headers:
    - name: Content-Type
      value: application/json
    - name: Authorization
      value: Basic $openobserve-token
EOF
```
:::

:::accordion[Step 3: Add the event templates and triggers]

This restates the built-in templates `rollout-completed`, `rollout-aborted`, `rollout-paused` and `analysis-run-failed` with a `webhook.openobserve` section added. Their message, email and Slack sections are the ones Argo Rollouts ships. It also restates the four built-in triggers (`on-rollout-completed`, `on-rollout-aborted`, `on-rollout-paused`, `on-analysis-run-failed`), because `install.yaml` defines none of them. They come from `notifications-install.yaml`, whose copies are identical.

```bash
kubectl -n argo-rollouts patch configmap argo-rollouts-notification-configmap --type merge --patch-file /dev/stdin <<'EOF'
data:
  trigger.on-rollout-completed: |
    - send: [rollout-completed]
  template.rollout-completed: |
    message: Rollout {{.rollout.metadata.name}} has been completed.
    email:
      subject: Rollout {{.rollout.metadata.name}} has been completed.
    slack:
      attachments: |
          [{
            "title": "{{ .rollout.metadata.name}}",
            "color": "#18be52",
            "fields": [
            {
              "title": "Strategy",
              "value": "{{if .rollout.spec.strategy.blueGreen}}BlueGreen{{end}}{{if .rollout.spec.strategy.canary}}Canary{{end}}",
              "short": true
            }
            {{range $index, $c := .rollout.spec.template.spec.containers}}
              {{if not $index}},{{end}}
              {{if $index}},{{end}}
              {
                "title": "{{$c.name}}",
                "value": "{{$c.image}}",
                "short": true
              }
            {{end}}
            ]
          }]
    webhook:
      openobserve:
        method: POST
        body: |
          {
            "event": "rollout-completed",
            "rollout": "{{.rollout.metadata.name}}",
            "namespace": "{{.rollout.metadata.namespace}}",
            "strategy": "{{if .rollout.spec.strategy.blueGreen}}blueGreen{{end}}{{if .rollout.spec.strategy.canary}}canary{{end}}",
            "phase": "{{.rollout.status.phase}}"
          }
  trigger.on-rollout-aborted: |
    - send: [rollout-aborted]
  template.rollout-aborted: |
    message: Rollout {{.rollout.metadata.name}} has been aborted.
    email:
      subject: Rollout {{.rollout.metadata.name}} has been aborted.
    slack:
      attachments: |
          [{
            "title": "{{ .rollout.metadata.name}}",
            "color": "#E01E5A",
            "fields": [
            {
              "title": "Strategy",
              "value": "{{if .rollout.spec.strategy.blueGreen}}BlueGreen{{end}}{{if .rollout.spec.strategy.canary}}Canary{{end}}",
              "short": true
            }
            {{range $index, $c := .rollout.spec.template.spec.containers}}
              {{if not $index}},{{end}}
              {{if $index}},{{end}}
              {
                "title": "{{$c.name}}",
                "value": "{{$c.image}}",
                "short": true
              }
            {{end}}
            ]
          }]
    webhook:
      openobserve:
        method: POST
        body: |
          {
            "event": "rollout-aborted",
            "rollout": "{{.rollout.metadata.name}}",
            "namespace": "{{.rollout.metadata.namespace}}",
            "strategy": "{{if .rollout.spec.strategy.blueGreen}}blueGreen{{end}}{{if .rollout.spec.strategy.canary}}canary{{end}}",
            "phase": "{{.rollout.status.phase}}"
          }
  trigger.on-rollout-paused: |
    - send: [rollout-paused]
  template.rollout-paused: |
    message: Rollout {{.rollout.metadata.name}} has been paused.
    email:
      subject: Rollout {{.rollout.metadata.name}} has been paused.
    slack:
      attachments: |
          [{
            "title": "{{ .rollout.metadata.name}}",
            "color": "#18be52",
            "fields": [
            {
              "title": "Strategy",
              "value": "{{if .rollout.spec.strategy.blueGreen}}BlueGreen{{end}}{{if .rollout.spec.strategy.canary}}Canary{{end}}",
              "short": true
            }
            {{range $index, $c := .rollout.spec.template.spec.containers}}
              {{if not $index}},{{end}}
              {{if $index}},{{end}}
              {
                "title": "{{$c.name}}",
                "value": "{{$c.image}}",
                "short": true
              }
            {{end}}
            ]
          }]
    webhook:
      openobserve:
        method: POST
        body: |
          {
            "event": "rollout-paused",
            "rollout": "{{.rollout.metadata.name}}",
            "namespace": "{{.rollout.metadata.namespace}}",
            "strategy": "{{if .rollout.spec.strategy.blueGreen}}blueGreen{{end}}{{if .rollout.spec.strategy.canary}}canary{{end}}",
            "phase": "{{.rollout.status.phase}}"
          }
  trigger.on-analysis-run-failed: |
    - send: [analysis-run-failed]
  template.analysis-run-failed: |
    message: Rollout {{.rollout.metadata.name}}'s analysis run failed.
    email:
      subject: Rollout {{.rollout.metadata.name}}'s analysis run failed.
    slack:
      attachments: |
          [{
            "title": "{{ .rollout.metadata.name}}",
            "color": "#E01E5A",
            "fields": [
            {
              "title": "Strategy",
              "value": "{{if .rollout.spec.strategy.blueGreen}}BlueGreen{{end}}{{if .rollout.spec.strategy.canary}}Canary{{end}}",
              "short": true
            }
            {{range $index, $c := .rollout.spec.template.spec.containers}}
              {{if not $index}},{{end}}
              {{if $index}},{{end}}
              {
                "title": "{{$c.name}}",
                "value": "{{$c.image}}",
                "short": true
              }
            {{end}}
            ]
          }]
    webhook:
      openobserve:
        method: POST
        body: |
          {
            "event": "analysis-run-failed",
            "rollout": "{{.rollout.metadata.name}}",
            "namespace": "{{.rollout.metadata.namespace}}",
            "strategy": "{{if .rollout.spec.strategy.blueGreen}}blueGreen{{end}}{{if .rollout.spec.strategy.canary}}canary{{end}}",
            "phase": "{{.rollout.status.phase}}"
          }
EOF
```

These replace the built-in templates and triggers of the same names for every subscriber, with the same Slack and email content. If you use `notifications-install.yaml`, apply it first: applying it later removes the webhook section.
:::

:::accordion[Step 4: Subscribe to the four events by default]

A default subscription sends the four triggers to `openobserve`, so no Rollout needs an annotation.

```bash
kubectl -n argo-rollouts patch configmap argo-rollouts-notification-configmap --type merge --patch-file /dev/stdin <<'EOF'
data:
  subscriptions: |
    - recipients:
      - openobserve
      triggers:
      - on-rollout-completed
      - on-rollout-aborted
      - on-rollout-paused
      - on-analysis-run-failed
EOF
```

This sets the `subscriptions` key: if your ConfigMap already has one, merge the entries by hand. Argo Rollouts documents only per-Rollout subscription annotations. The default subscription was tested on Argo Rollouts v1.10.2. If your version sends nothing, annotate each Rollout instead, for example:

```yaml
metadata:
  annotations:
    notifications.argoproj.io/subscribe.on-rollout-completed.openobserve: ""
```
:::

:::accordion[Step 5: Scrape the controller metrics (optional)]

The official install manifest carries no scrape annotations. The OpenObserve Kubernetes collector scrapes every pod annotated `prometheus.io/scrape: "true"`, so this adds them to the controller (port 8090). The pod restarts once.

```bash
kubectl -n argo-rollouts patch deployment argo-rollouts --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"8090"}}}}}'
```

This needs the OpenObserve Kubernetes collector. If you do not have it yet, set it up first from **Data > Data sources > Recommended > Kubernetes**. If a GitOps tool manages Argo Rollouts, put the annotations in its source too, or the next sync removes them.
:::

:::accordion[Step 6: Verify]

Start a rollout update. When a rollout pauses, completes, aborts or fails an analysis, an event lands. In OpenObserve, open **Logs**, pick the `argo_rollouts_events` stream and run a search. Each record has these fields:

| Field | Meaning |
| --- | --- |
| `event` | `rollout-completed`, `rollout-aborted`, `rollout-paused` or `analysis-run-failed` |
| `rollout` | Rollout name |
| `namespace` | Namespace of the rollout |
| `strategy` | `canary` or `blueGreen` |
| `phase` | Rollout phase when the event was sent |

An analysis run that fails inside a Rollout can be sent twice: once for the Rollout, and once for the analysis run itself, whose name arrives in `rollout` with an empty `strategy`.

The Data Sources page checks only the `argo_rollouts_events` stream. It does not check the metrics from step 5: look for the `rollout_info` stream under **Metrics**.
:::

## Troubleshooting

:::accordion[No events in `argo_rollouts_events`?]

- Check the controller log: `kubectl -n argo-rollouts logs deploy/argo-rollouts`. With step 4 applied but not step 3, the log shows `Failed to evaluate condition of trigger on-rollout-completed: trigger 'on-rollout-completed' is not configured`.
- A `401` in the log means the token is wrong or revoked. Check the `openobserve-token` key in `argo-rollouts-notification-secret`.
- Confirm the URL in `service.webhook.openobserve` ends in `/api/<org_id>/argo_rollouts_events/_json` and that the cluster can reach `<openobserve_host>` over HTTPS.
- Only these four events are sent. Other events, such as a step completing, have no OpenObserve template.
:::

:::accordion[Slack or email notifications changed?]

They should not for stock installs: step 3 keeps the sections as upstream ships them. If you customised a built-in template or trigger before, the command replaced your version: merge your changes back in.
:::

:::accordion[No `rollout_info` metric?]

- Check the annotations are on the pod template: `kubectl -n argo-rollouts get deployment argo-rollouts -o jsonpath='{.spec.template.metadata.annotations}'`
- Confirm the OpenObserve Kubernetes collector is running in the cluster. `rollout_*` metrics appear once a Rollout exists, and `analysis_run_*` once an analysis has run.
:::
