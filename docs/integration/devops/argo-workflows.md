---
title: Argo Workflows
metaTitle: Argo Workflows Integration Guide
description: Send Argo Workflows controller metrics, such as workflow counts by phase, durations and queue depth, to OpenObserve with the Kubernetes collector.
---

# Integration with Argo Workflows

This guide explains how to send **Argo Workflows** controller metrics to OpenObserve. The OpenObserve Kubernetes collector scrapes the `workflow-controller` pod, and each metric lands in its own stream whose name starts with `argo_workflows_`.

## Overview

The controller reports workflow counts by phase, operation duration, queue depth, pod counts and any custom metrics defined in your workflow specs. Metrics come from the Prometheus scrape only. Workflow traces and the controller's OTLP push are not covered.

## Steps to Integrate

:::accordion[Prerequisites]

- Argo Workflows installed in the `argo` namespace (the namespace of the upstream install manifest)
- The OpenObserve Kubernetes collector running in the cluster. If you do not have it yet, set it up first from **Data Sources → Recommended → Kubernetes**
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
:::

:::accordion[Step 1: Serve the controller metrics over plain HTTP]

The controller serves metrics over TLS by default, and the collector's scrape does not accept its self-signed certificate. Turn metrics on at port `9090` with `secure: false`. The kubectl command replaces any `metricsConfig` you already set, so merge your own values into it first. If the ConfigMap already has a `config` key, as Helm installs do, add `metricsConfig` inside that key (or use the Helm values): the controller rejects a ConfigMap that mixes `config` with other keys.

> Metrics then travel unencrypted inside the cluster.

With kubectl:

```bash
kubectl -n argo patch configmap workflow-controller-configmap --type merge -p '{"data":{"metricsConfig":"enabled: true\nport: 9090\nsecure: false\n"}}'
```

With Helm, put this in your values file and run `helm upgrade` with your usual flags. The values include the scrape annotations, so skip Step 2's command:

```yaml
controller:
  podAnnotations:
    prometheus.io/scrape: "true"
    prometheus.io/port: "9090"
  metricsConfig:
    enabled: true
    port: 9090
    secure: false
```
:::

:::accordion[Step 2: Annotate the controller pods]

The upstream install manifest and the Helm chart do not add scrape annotations. The collector scrapes every pod annotated `prometheus.io/scrape: "true"`, so patch the Deployment. The pods restart once.

```bash
kubectl -n argo patch deployment workflow-controller --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"9090"}}}}}'
```

If a GitOps tool manages the controller, put the annotations in its source, or the next sync removes them. The Helm chart names the Deployment after the release, which is why the Helm values above carry the annotations.
:::

:::accordion[Step 3: Verify the data]

Submit any workflow, then open **Metrics** in OpenObserve and look for streams containing `argo_workflows_`, such as `argo_workflows_total_count` (workflows by phase) and `argo_workflows_queue_depth_gauge`. Custom metrics defined in workflow specs land the same way, under their own names.

In **Data Sources → DevOps → Argo Workflows**, the check passes on any metric stream whose name contains `argo_workflows_`.
:::

## Troubleshooting

:::accordion[No `argo_workflows_` streams?]

- Check that the controller serves plain HTTP: from a pod in the cluster, `curl "http://<controller-pod-ip>:9090/metrics"` against the leader pod must return metrics; standby pods return none. With TLS still on, it returns `400`.
- Check the pod template carries both annotations: `kubectl -n argo get deployment workflow-controller -o jsonpath='{.spec.template.metadata.annotations}'`
- Confirm the OpenObserve Kubernetes collector is running and its scrape job is `prometheus-autodiscovery`.
- A GitOps sync or `helm upgrade` may have removed the annotations or the `metricsConfig` change.
:::
