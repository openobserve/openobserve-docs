---
title: Flux CD
metaTitle: Flux CD Integration Guide
description: Send Flux CD reconcile events to OpenObserve with a generic Provider and Alert, and scrape the Flux controller metrics.
---

# Integration with Flux CD

This guide sends **Flux CD reconcile events** to OpenObserve and shows how to collect the **Flux controller metrics**. Events land in the `flux_events` logs stream, one record per event. Metrics land in one stream per metric, with names such as `gotk_reconcile_duration_seconds_bucket` and `controller_runtime_reconcile_errors_total`.

## Overview

- **Events.** The Flux notification controller posts each event to OpenObserve through a `Provider` of type `generic`. One `Alert` selects the events to send. Nothing runs between Flux and OpenObserve.
- **Metrics.** The Flux controllers serve Prometheus metrics on port 8080, and the upstream manifests already annotate them for scraping. The OpenObserve Kubernetes collector scrapes them with no change.
- **Rate limit.** Flux rate-limits events: it drops a repeat of the same event (same object, message and metadata) for five minutes by default.

## Steps to Integrate

:::accordion[Prerequisites]

* OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
* A cluster that runs Flux, and `kubectl` access to it. Flux 2.10 or later, the first release that serves `notification.toolkit.fluxcd.io/v1` for the Provider and Alert.
* For metrics: the [OpenObserve Kubernetes collector](../system/k8s.md)
:::

:::accordion[Step 1: Create an ingestion token]

In OpenObserve, open **Data Sources**, then **Manage tokens**, and create one organization ingestion token for Flux CD. Pick it in the token selector on the Flux CD card, which fills it into every snippet on the card. An ingestion token can write data but cannot read it, so a leaked Secret cannot read your data.

The snippets below use placeholders. Replace `<openobserve-url>`, `<org>` and `<token>` with the values from the card; `<token>` is the Basic token, the base64 of `email:token`.
:::

:::accordion[Step 2: Store the OpenObserve address and token in a Secret]

The Secret holds the stream address and an `Authorization` header line. Use an HTTPS address that the notification controller can reach. In a `generic` Provider secret, the `address` key overrides `spec.address` and the `headers` key adds HTTP headers, one `Name: value` per line.

```bash
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: Secret
metadata:
  name: openobserve
  namespace: flux-system
stringData:
  address: <openobserve-url>/api/<org>/flux_events/_json
  headers: |
    Authorization: Basic <token>
EOF
```
:::

:::accordion[Step 3: Create the Provider and the Alert]

```bash
kubectl apply -f - <<'EOF'
apiVersion: notification.toolkit.fluxcd.io/v1
kind: Provider
metadata:
  name: openobserve
  namespace: flux-system
spec:
  type: generic
  secretRef:
    name: openobserve
---
apiVersion: notification.toolkit.fluxcd.io/v1
kind: Alert
metadata:
  name: openobserve
  namespace: flux-system
spec:
  providerRef:
    name: openobserve
  eventSeverity: info
  eventSources:
    - kind: GitRepository
      name: '*'
    - kind: OCIRepository
      name: '*'
    - kind: HelmRepository
      name: '*'
    - kind: HelmChart
      name: '*'
    - kind: Bucket
      name: '*'
    - kind: ExternalArtifact
      name: '*'
    - kind: ArtifactGenerator
      name: '*'
    - kind: Kustomization
      name: '*'
    - kind: HelmRelease
      name: '*'
    - kind: ImageRepository
      name: '*'
    - kind: ImagePolicy
      name: '*'
    - kind: ImageUpdateAutomation
      name: '*'
EOF
```

`eventSeverity: info` sends every event, success and failure. Set it to `error` to send failures only.

An Alert matches objects in **its own namespace** only, and `name: '*'` means every object of that kind in that namespace. To send events for objects in other namespaces, add an entry with `namespace`. If Flux runs with `--no-cross-namespace-refs`, each namespace needs its own Alert, Provider and Secret instead.

```yaml
    - kind: HelmRelease
      name: '*'
      namespace: apps
```
:::

:::accordion[Step 4: Check the controller metrics]

The upstream Flux manifests put `prometheus.io/scrape: "true"` and `prometheus.io/port: "8080"` on the controller pod templates, so the OpenObserve Kubernetes collector scrapes them already. Confirm the annotations are still there:

```bash
kubectl -n flux-system get deployment source-controller -o jsonpath='{.spec.template.metadata.annotations}'
kubectl -n flux-system get deployment kustomize-controller -o jsonpath='{.spec.template.metadata.annotations}'
kubectl -n flux-system get deployment helm-controller -o jsonpath='{.spec.template.metadata.annotations}'
kubectl -n flux-system get deployment notification-controller -o jsonpath='{.spec.template.metadata.annotations}'
```

If you removed the annotations from your manifests, add them back. If a GitOps tool manages the Flux manifests (for example a Flux bootstrap repository), put them in that source, or the next sync removes them.

`gotk_resource_info`, the metric that reports the state of each Flux object, is not exported by the controllers. It needs kube-state-metrics. See the [Flux monitoring guide](https://fluxcd.io/flux/monitoring/metrics/) to set it up.
:::

:::accordion[Step 5: Verify data in OpenObserve]

1. Make Flux reconcile something, for example `flux reconcile source git flux-system`, or push to a repository Flux watches.
2. In OpenObserve, go to **Logs**, select the `flux_events` stream, set the time range and click **Run Query**.

The Data Sources card checks the `flux_events` logs stream only. It does not check the controller metrics.
:::

## Troubleshooting

:::accordion[No `flux_events` stream appears]

* Flux sends an event only when an object reconciles, and only for objects the Alert selects (its own namespace unless you set `namespace`). Trigger a reconcile and wait a few seconds.
* Check that the Provider and Alert exist, and read the notification controller log:

    ```bash
    kubectl -n flux-system get provider,alert
    kubectl -n flux-system logs deploy/notification-controller --tail=50
    ```

    A line with `failed to send notification` carries OpenObserve's answer for that delivery.
:::

:::accordion[The log shows `status code 401`]

The `headers` key of the Secret carries a wrong or revoked token. Re-apply the Secret with the token picked in the token selector.
:::

:::accordion[`kubectl apply` says no matches for kind `Provider` or `Alert` in version `v1`]

Your Flux release is older than 2.10, the first to serve `notification.toolkit.fluxcd.io/v1` for Provider and Alert. Upgrade Flux.
:::

:::accordion[`kubectl apply` rejects a `kind` under `eventSources`]

Your Flux release does not know that kind yet. `ExternalArtifact` and `ArtifactGenerator` are the newest. Delete the entries your Flux version does not list and apply again.
:::

:::accordion[Events for my application are missing]

Events from objects outside `flux-system` need their own entry with `namespace` in the Alert, as shown in Step 3.
:::
