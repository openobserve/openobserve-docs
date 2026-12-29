---
title: Migrating Logs
metaTitle: "Migrate Logs from Datadog to OpenObserve - Agent & Vector"
description: "Migrate logs from Datadog to OpenObserve: paths for the Datadog Agent, Fluent Bit, Vector, OTel Collector, Kubernetes, CloudWatch, and Azure Monitor."
---

# Migrating Logs from Datadog

## Overview

This section walks you through migrating logs from Datadog to OpenObserve. You will:

1. Assess how logs currently reach Datadog
2. Identify the migration path for each source type
3. Update configs so logs flow into OpenObserve
4. Validate that logs are flowing correctly

OpenObserve accepts logs from the Datadog Agent, via OTLP, the Loki Push API, Fluent Bit's HTTP output, Vector's HTTP sink, or plain JSON over HTTP. You can keep your existing log shipper. Only the destination changes.

## Step 1: Assess Your Current Log Sources

Common ways logs reach Datadog:

- **Datadog Agent log collection** tailing files declared in `logs:` blocks (Kubernetes integrations, host files, container stdout/stderr)
- **Fluent Bit** with the `datadog` output plugin
- **Vector** with the `datadog_logs` sink
- **OpenTelemetry Collector** with the `datadog` exporter
- **Cloud integrations** (AWS CloudWatch Logs, Azure Diagnostic Settings, GCP Logging)
- **Direct API ingest**, where applications POST to `https://http-intake.logs.datadoghq.com/api/v2/logs`

## Step 2: Categorize Your Sources

| Source Type | Migration Path |
|---|---|
| **Datadog Agent log collection** | [Repoint the Agent at OpenObserve](#from-datadog-agent) |
| **Fluent Bit with `datadog` output** | [Switch output to `http` (or `loki`)](#from-fluent-bit) |
| **Vector with `datadog_logs` sink** | [Switch sink to `http` (or `loki`)](#from-vector) |
| **OTel Collector with `datadog` exporter** | [Swap exporter to `otlphttp`](#from-otel-collector) |
| **Direct API ingest** | [Repoint apps at OpenObserve `_json` endpoint](#from-direct-api-ingest) |
| **Kubernetes container logs** | [Use OpenObserve Collector Helm chart](#from-kubernetes-container-logs) |
| **AWS CloudWatch logs** | [See dedicated guide](#from-aws-cloudwatch-logs) |
| **Azure Monitor logs** | [See dedicated guide](#from-azure-monitor-logs) |

## Step 3: Migrate Each Source

### From Datadog Agent

You can keep the Datadog Agent (7.70.0 or later) and its `logs:` configs. Only the destination changes. OpenObserve accepts the Agent's logs, metrics, and traces at `https://<your-openobserve-host>/datadog/<org_id>`.

1. Create an [ingestion token](../../user-guide/account-administration/identity-and-access-management/ingestion-tokens.md) under **IAM > Ingestion Tokens**, or use the default one. The Agent's API key must be this token, which starts with `o2oi_`. Any other key gets a `403`.
2. Set these environment variables on the Agent and restart it. To get them filled in with your URL and token, open **Data > Data sources > Custom > Logs > Datadog Agent**.

```bash
DD_API_KEY=<o2oi_token>
DD_DD_URL=https://<your-openobserve-host>/datadog/<org_id>
DD_APM_DD_URL=https://<your-openobserve-host>/datadog/<org_id>
DD_LOGS_CONFIG_LOGS_DD_URL=https://<your-openobserve-host>/datadog/<org_id>
DD_INVENTORIES_DIAGNOSTICS_ENABLED=false
DD_REMOTE_CONFIGURATION_ENABLED=false
DD_DISCOVERY_ENABLED=false
DD_PROCESS_CONFIG_CONTAINER_COLLECTION_ENABLED=false
DD_PROCESS_CONFIG_PROCESS_DISCOVERY_ENABLED=false
DD_CONTAINER_LIFECYCLE_ENABLED=false
DD_CONTAINER_IMAGE_ENABLED=false
DD_ORCHESTRATOR_EXPLORER_ENABLED=false
DD_AGENT_TELEMETRY_ENABLED=false
DD_APM_TELEMETRY_ENABLED=false
DD_DATA_PLANE_ENABLED=false
```

The lines after the URLs turn off Agent features that send to Datadog's own servers with the same key.

3. Log collection is off by default in the Agent. Set `DD_LOGS_ENABLED=true` and configure your log sources.

To send to OpenObserve and Datadog at the same time, keep your current URLs and key, and add this to `datadog.yaml`. Logs need `force_use_http: true`, because additional log endpoints use TCP otherwise.

```yaml
logs_config:
  force_use_http: true
  additional_endpoints:
    - host: "<your-openobserve-host>"
      port: 443
      use_ssl: true
      path_prefix: /datadog/<org_id>
      api_key: <o2oi_token>
```

The Agent's logs land in the `default` stream. The same URL carries metrics and traces, described in the [metrics](metrics.md) and [traces](traces.md) sections.


### From Fluent Bit

**Current config:**

```ini
[OUTPUT]
    Name datadog
    Match *
    Host http-intake.logs.datadoghq.com
    TLS on
    apikey <DD_API_KEY>
```

**Updated config.** Switch to the `http` output and point it at OpenObserve:

```ini
[OUTPUT]
    Name http
    Match *
    URI /api/default/default/_json
    Host <your-openobserve-host>
    Port 443
    tls on
    Format json
    Json_date_key _timestamp
    Json_date_format iso8601
    HTTP_User admin@example.com
    HTTP_Passwd <YOUR_PASSWORD>
    Header Content-Type application/json
```

Copy the exact Fluent Bit configuration from **Data > Data sources > Custom > Logs > FluentBit** in OpenObserve.


### From Vector

**Current config:**

```toml
[sinks.datadog]
  type = "datadog_logs"
  inputs = ["logs"]
  default_api_key = "${DD_API_KEY}"
```

**Updated config.** Switch to the `http` sink:

```toml
[sinks.openobserve]
  type = "http"
  inputs = ["logs"]
  uri = "https://<your-openobserve-host>/api/default/default/_json"
  encoding.codec = "json"
  auth.strategy = "basic"
  auth.user = "admin@example.com"
  auth.password = "<YOUR_PASSWORD>"
  request.headers.Content-Type = "application/json"
```

Copy the exact Vector configuration from **Data > Data sources > Custom > Logs > Vector** in OpenObserve.


### From OTel Collector

If logs already flow through an OTel Collector with the `datadog` exporter, the swap is the same as for metrics and traces.

**Current config:**

```yaml
exporters:
  datadog:
    api:
      key: ${env:DD_API_KEY}
      site: datadoghq.com
```

**Updated config:**

```yaml
exporters:
  otlphttp/openobserve:
    endpoint: https://<your-openobserve-host>/api/<org_id>
    headers:
      Authorization: Basic <base64-creds>
```

Update the `logs` pipeline's `exporters` list and restart.


### From Direct API Ingest

If applications POST JSON logs directly to `https://http-intake.logs.datadoghq.com/api/v2/logs`, repoint them at OpenObserve's `_json` ingest endpoint:

```
POST https://<your-openobserve-host>/api/{org}/{stream}/_json
Authorization: Basic <base64-creds>
Content-Type: application/json

[
  { "_timestamp": "2026-05-26T12:00:00Z", "level": "info", "message": "hello", "service": "api" }
]
```

The endpoint accepts a JSON array of records and auto-creates the stream on first write.


### From Kubernetes Container Logs

If the Datadog Agent DaemonSet is tailing container logs in your cluster, the simplest replacement is the OpenObserve Collector Helm chart:

```bash
helm repo add openobserve https://charts.openobserve.ai
helm repo update
kubectl create ns openobserve-collector
helm --namespace openobserve-collector \
  upgrade --install o2c openobserve/openobserve-collector \
  --set k8sCluster=<cluster-name> \
  --set exporters.'otlphttp/openobserve'.endpoint=https://<your-openobserve-host>/api/<org_id> \
  --set exporters.'otlphttp/openobserve'.headers.Authorization='Basic <base64-creds>' \
  --set exporters.'otlphttp/openobserve_k8s_events'.endpoint=https://<your-openobserve-host>/api/<org_id> \
  --set exporters.'otlphttp/openobserve_k8s_events'.headers.Authorization='Basic <base64-creds>'
```

The chart needs cert-manager, the Prometheus Operator CRDs, and the OpenTelemetry Operator installed first. Copy the full install steps, with your endpoint and token filled in, from **Data > Data sources > Recommended > Kubernetes** in OpenObserve. Once logs are flowing and dashboards look right, scale the Datadog Agent DaemonSet down.


### From AWS CloudWatch Logs

> **Dedicated guide:** [AWS CloudWatch Logs → OpenObserve](https://openobserve.ai/blog/how-to-send-aws-cloudwatch-logs-to-s3-using-kinesis-data-firehose/)


### From Azure Monitor Logs

> **Dedicated guide:** [Azure Monitor → OpenObserve](https://openobserve.ai/blog/azure-monitor-metrics/)


## Step 4: How to Verify

### Check in the UI

1. Open the OpenObserve UI → **Logs** in the left sidebar.
2. Confirm each log stream from your Datadog inventory appears in the stream list.
3. Run a test query against a known stream: `SELECT * FROM "default"`.
4. Verify field names look correct, especially that structured fields (`level`, `service`, `trace_id`) are parsed as columns, not buried in a raw string.

### Field parsing

If your apps log JSON, OpenObserve auto-parses them into columns. Check that expected fields appear as filterable columns in the Logs explorer. If a field is missing, check whether the raw log line is actually valid JSON.

### Datadog reserved attributes → OpenObserve fields

| Datadog attribute | OpenObserve field |
|---|---|
| `@timestamp` / `timestamp` | `_timestamp` |
| `service` | `service` |
| `host` | `host` |
| `status` (Datadog log status) | `level` (conventional) |
| `dd.trace_id` | `trace_id` |
| `dd.span_id` | `span_id` |
| `ddtags` (comma-separated) | individual columns (after parsing) |

You can normalize these with an OpenObserve **Pipeline** (VRL) at ingest time so existing log queries don't need to change.

### Troubleshooting

- **No streams visible:** Check the shipper's output logs for HTTP errors. Confirm the URI path matches your org (`/api/default/<stream>/_json` for the default org).
- **Fields not parsed:** If logs aren't JSON, add a parser before the exporter (Fluent Bit `parsers.conf`, Vector `remap` transform, OTel `logstransform` processor).
- **`_timestamp` is wrong:** Map your timestamp field to `_timestamp` explicitly (`Json_date_key _timestamp` in Fluent Bit; or a Pipeline `vrl` step in OpenObserve).
- **Auth errors:** Regenerate the Base64 credential string; whitespace in the original input will break it.
- **Datadog Agent gets `403`:** The API key must be an `o2oi_` ingestion token that is enabled, for the org in the URL.

## Next Steps

- [OpenObserve Logs User Guide](../../user-guide/data-exploration/logs/index.md): exploring streams, running queries, and configuring stream settings in the UI
- [OpenObserve Full-Text Search Functions](https://openobserve.ai/docs/reference/sql-functions/full-text-search/): reference for `match_all()`, `str_match()`, `re_match()`, and more
- [OpenObserve Pipelines](https://openobserve.ai/docs/user-guide/data-processing/pipelines/): parse, enrich, route, and transform logs at ingest


## Need Help?

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
