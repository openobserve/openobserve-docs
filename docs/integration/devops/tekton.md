---
title: Tekton
metaTitle: Tekton Integration Guide
description: Send Tekton Pipelines controller metrics, such as PipelineRun and TaskRun durations and counts, to OpenObserve with the Kubernetes collector.
---

# Integration with Tekton

This guide explains how to send **Tekton Pipelines** controller metrics to OpenObserve. The OpenObserve Kubernetes collector scrapes the `tekton-pipelines-controller` pod, and each metric lands in its own stream whose name starts with `tekton_pipelines_controller_`.

## Overview

The controller reports PipelineRun and TaskRun durations and counts, running runs and pod start latency. Metrics come from the Prometheus scrape only. Controller traces describe reconciler internals, not pipeline steps, and CloudEvents are not covered either.

## Steps to Integrate

:::accordion[Prerequisites]

- Tekton Pipelines installed in the `tekton-pipelines` namespace (the namespace of the upstream release manifest)
- The OpenObserve Kubernetes collector running in the cluster. If you do not have it yet, set it up first from **Data Sources → Recommended → Kubernetes**
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
:::

:::accordion[Step 1: Annotate the controller pods]

The controller serves Prometheus metrics on port `9090` at `/metrics` by default (`metrics-protocol: prometheus` in `config-observability`). The upstream manifests carry no scrape annotations, and the collector scrapes every pod annotated `prometheus.io/scrape: "true"`, so patch the Deployment. The pod restarts once.

```bash
kubectl -n tekton-pipelines patch deployment tekton-pipelines-controller --type merge -p '{"spec":{"template":{"metadata":{"annotations":{"prometheus.io/scrape":"true","prometheus.io/port":"9090"}}}}}'
```

If a GitOps tool manages Tekton, put the annotations in its source, or the next sync removes them.
:::

:::accordion[Step 2: Verify the data]

Run any PipelineRun or TaskRun, then open **Metrics** in OpenObserve and look for streams containing `tekton_pipelines_controller_`:

- `pipelinerun_total`, `pipelinerun_duration_seconds`, `pipelinerun_taskrun_duration_seconds`
- `taskrun_total`, `taskrun_duration_seconds`
- `running_pipelineruns`, `running_taskruns`
- `taskruns_pod_latency_milliseconds`

From Tekton v1.10.0, the work queue and Go runtime metrics are named `kn_workqueue_*` and `go_*`, so they are not under this prefix.

In **Data Sources → DevOps → Tekton**, the check passes on any metric stream whose name contains `tekton_pipelines_controller_`. Histograms add `_bucket`, `_sum` and `_count`.
:::

## Troubleshooting

:::accordion[No `tekton_pipelines_controller_` streams?]

- From a pod in the cluster, `curl "http://<controller-pod-ip>:9090/metrics"` must return metrics.
- Check the pod template carries both annotations: `kubectl -n tekton-pipelines get deployment tekton-pipelines-controller -o jsonpath='{.spec.template.metadata.annotations}'`
- Check that `metrics-protocol` in the `config-observability` ConfigMap is `prometheus` (the default).
- Confirm the OpenObserve Kubernetes collector is running and its scrape job is `prometheus-autodiscovery`.
- Run metrics appear after the first run. A PipelineRun's tasks report under `pipelinerun_taskrun_duration_seconds`; `taskrun_duration_seconds` was reported for standalone TaskRuns on Tekton v1.19.0.
:::
