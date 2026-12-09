---
title: Buildkite
metaTitle: Buildkite Integration Guide
description: Send Buildkite agent job traces, job logs and queue metrics to OpenObserve with the agent's OpenTelemetry export and buildkite-agent-metrics.
---

# Integration with Buildkite

This guide explains how to send **Buildkite** job traces, job logs and queue metrics to OpenObserve. The agent and `buildkite-agent-metrics` export OTLP straight to OpenObserve, so you do not need a collector, unless you want to keep the token out of your jobs (see below).

## Overview

| Signal | Source | Where it lands in OpenObserve |
| --- | --- | --- |
| Job traces: a span per job with `checkout`, `command` and `artifacts` child spans | Buildkite agent | traces stream `buildkite` |
| Job logs, one record per output line | Buildkite agent v3.135.0 and later, or v4 | logs stream `buildkite` |
| Queue and agent metrics | `buildkite-agent-metrics` | `buildkite_*` metrics |

Buildkite webhooks cannot send an `Authorization` header, so they cannot send to OpenObserve directly and this guide does not use them.

## Steps to Integrate

:::accordion[Prerequisites]

- A self-hosted Buildkite agent, v3.135.0 or later for job logs
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) reachable from the agent
- An organization ingestion token for this source. In OpenObserve, open **Data Sources**, create it under **Manage tokens** and pick it in the token selector. The snippets then carry its Basic-auth value, which is the `<OpenObserveToken>` below. An ingestion token can write data but cannot read it.
:::

:::accordion[Step 1: Set the OTLP environment of the agent]

Set these variables, as `KEY=value` lines in a systemd `EnvironmentFile` for example, in the environment of every `buildkite-agent` process or the container environment. Do not put them in a systemd `Environment=` line, which reads `%20` as a specifier:

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=https://<openobserve_host>/api/<org_id>
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
OTEL_EXPORTER_OTLP_TRACES_HEADERS=Authorization=Basic%20<OpenObserveToken>,stream-name=buildkite
OTEL_EXPORTER_OTLP_LOGS_HEADERS=Authorization=Basic%20<OpenObserveToken>,stream-name=buildkite
```

- `OTEL_EXPORTER_OTLP_PROTOCOL` must be `http/protobuf`, because the agent defaults to gRPC.
- The agent appends `/v1/traces` and `/v1/logs` to the endpoint.
- A signal-specific header variable replaces the generic `OTEL_EXPORTER_OTLP_HEADERS`, so each one repeats `Authorization` and carries its own `stream-name`.

> **The token is visible to your jobs.** The agent passes its own environment to every job it runs, including builds of pull requests from forks, so any job script can read these variables. Buildkite's own documentation says the same about exporter credentials it delivers to agents. To keep the token out of jobs, use the collector setup in the next section.

> Sources: [Tracing in the Buildkite agent](https://buildkite.com/docs/agent/self-hosted/monitoring-and-observability/tracing), [OpenTelemetry on Buildkite](https://buildkite.com/docs/pipelines/integrations/observability/opentelemetry).
:::

:::accordion[Step 2: Turn on tracing and job log export]

Add these flags to the agent's start command. For a systemd service, change its `ExecStart` or the config file and restart it. Use only the flag you want, and note that job log export needs agent v3.135.0 or later.

Agent v4:

```bash
buildkite-agent start --opentelemetry-tracing --job-logs-otlp
```

Agent v3:

```bash
buildkite-agent start --tracing-backend=opentelemetry --job-logs-otlp
```

| Setting | Flag | Config key in `buildkite-agent.cfg` | Environment variable |
| --- | --- | --- | --- |
| Tracing, v4 | `--opentelemetry-tracing` | `opentelemetry-tracing=true` | `BUILDKITE_OPENTELEMETRY_TRACING=true` |
| Tracing, v3 | `--tracing-backend=opentelemetry` | `tracing-backend="opentelemetry"` | `BUILDKITE_TRACING_BACKEND=opentelemetry` |
| Job logs, v3.135.0 and later and v4 | `--job-logs-otlp` | `job-logs-otlp=true` | `BUILDKITE_JOB_LOGS_OTLP=true` |

Job output is exported in full. Buildkite masks only the values it knows are secrets, so anything else a build prints reaches OpenObserve.
:::

:::accordion[Step 3 (optional): Send queue and agent metrics]

Run [`buildkite-agent-metrics`](https://github.com/buildkite/buildkite-agent-metrics) v5.10.0 or later with its OpenTelemetry backend, on a host that is not a build agent:

```bash
export OTEL_EXPORTER_OTLP_ENDPOINT="https://<openobserve_host>/api/<org_id>"
export OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
export OTEL_EXPORTER_OTLP_HEADERS="Authorization=Basic%20<OpenObserveToken>"
buildkite-agent-metrics --backend opentelemetry --token "<BUILDKITE_AGENT_TOKEN>" --interval 30s
```

Use a Buildkite agent registration token for `--token`. The tool also sends its own traces to the same endpoint. Without a `stream-name` header they land in the `default` traces stream.
:::

:::accordion[Step 4: Verify in OpenObserve]

1. Run a build on an agent started with tracing.
2. In OpenObserve, open **Traces** and select the `buildkite` stream. Each job is a trace named `organization/pipeline/step-key`. Use `buildkite.job_id` to find a job.
3. For job logs, open **Logs** and select the `buildkite` stream.
:::

## Keep the token out of job environments

Run an OpenTelemetry Collector Contrib next to your agents. It holds the token, and the agents get no credentials. The file holds the token, so make it readable by you only first with `touch config.yaml && chmod 600 config.yaml`, then save this into it:

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 0.0.0.0:4318

exporters:
  otlphttp/openobserve:
    endpoint: https://<openobserve_host>/api/<org_id>
    headers:
      Authorization: Basic <OpenObserveToken>
      stream-name: buildkite

service:
  pipelines:
    traces:
      receivers: [otlp]
      exporters: [otlphttp/openobserve]
    logs:
      receivers: [otlp]
      exporters: [otlphttp/openobserve]
```

Start it with `otelcol-contrib --config ./config.yaml`. Then give the agents only these two variables and no header variables:

```bash
OTEL_EXPORTER_OTLP_ENDPOINT=http://<collector_host>:4318
OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf
```

The collector accepts data without authentication, so any job that can reach it can write telemetry. Keep it on a private network, on a separate host from the jobs, because a config file next to the jobs is readable by them. Jobs can still see its address, but not the token. `buildkite-agent-metrics` does not run inside jobs, so it can keep sending directly.

## Troubleshooting

:::accordion[No traces appear?]

* Check that the agent was started with the tracing flag for its major version.
* Check that the variables are in the agent process's own environment, not only in your shell.
* Check that `OTEL_EXPORTER_OTLP_PROTOCOL` is `http/protobuf`.
:::

:::accordion[Traces arrive but job logs do not?]

Job log export is a separate flag, `--job-logs-otlp`, and needs agent v3.135.0 or later. The records go to the `buildkite` logs stream.
:::

:::accordion[The agent logs a 401?]

Each of the traces and logs header variables must hold `Authorization=Basic%20` followed by the token, and its own `stream-name`. Check the token is an ingestion token of the same organization as `<org_id>`.
:::
