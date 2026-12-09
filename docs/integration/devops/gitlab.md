---
title: GitLab CI
metaTitle: GitLab CI Integration Guide
description: Send GitLab job, deployment and merge request events to OpenObserve with a webhook, and pipeline traces with the OpenTelemetry Collector.
---

# Integration with GitLab CI

This guide explains how to send **GitLab CI events and pipeline traces** to OpenObserve. A GitLab webhook sends job, deployment and merge request events straight to OpenObserve, with nothing to install. An optional OpenTelemetry Collector turns finished pipelines into traces.

## Overview

| What | How it gets to OpenObserve | Where it lands |
| --- | --- | --- |
| Job, deployment and merge request events | GitLab webhook to the `_json` endpoint | Logs stream `gitlab_events` |
| Pipeline traces (optional) | GitLab webhook to a collector with the GitLab receiver | Traces stream `gitlab` |

## Steps to Integrate

:::accordion[Prerequisites]

* OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation))
* A GitLab project or group where you are a Maintainer (project) or Owner (group)
* GitLab 17.0 or later, which supports custom webhook headers
* For pipeline traces only: a host where you can run the collector, reachable from GitLab over HTTPS
:::

:::accordion[Step 1: Create an ingestion token]

Create one organization ingestion token for GitLab, so you can revoke it without affecting other sources. In OpenObserve, open **Data Sources**, choose **Manage tokens**, create the token and pick it in the token selector. An ingestion token can write data but cannot read it.

The **Data Sources > DevOps > GitLab CI** page then fills every snippet below with your URL, organization and token. To build the header value yourself, base64-encode `<EMAIL>:<INGESTION_TOKEN>`:

```bash
echo -n 'you@example.com:<INGESTION_TOKEN>' | base64
```
:::

:::accordion[Step 2: Send job, deployment and merge request events]

1. In GitLab, open your project or group, then **Settings > Webhooks > Add new webhook**.
2. In **URL**, enter:

    ```text
    https://<OPENOBSERVE_HOST>/api/<ORG>/gitlab_events/_json
    ```

3. Under **Custom headers**, add this header:

    ```text
    Authorization: Basic <BASE64_TOKEN>
    ```

4. Leave **Secret token** empty.
5. In **Trigger**, tick **Job events**, **Deployment events** and **Merge request events**.
6. Select **Add webhook**.

GitLab sends one JSON object per request, which the `_json` endpoint accepts. Each event becomes one log in the `gitlab_events` stream, with GitLab's own field names.
:::

:::accordion[Step 3 (optional): Run a collector for pipeline traces]

Pipeline traces use the `gitlab` receiver of the OpenTelemetry Collector Contrib build, version 0.166.0 or later. The receiver is **alpha**.

1. Install the collector:

    ```bash
    curl --proto '=https' --tlsv1.2 -fOL https://github.com/open-telemetry/opentelemetry-collector-releases/releases/download/v0.166.0/otelcol-contrib_0.166.0_linux_amd64.tar.gz
    tar -xvf otelcol-contrib_0.166.0_linux_amd64.tar.gz
    sudo mv otelcol-contrib /usr/local/bin/
    ```

    For other platforms, use the matching asset from the [collector releases](https://github.com/open-telemetry/opentelemetry-collector-releases/releases/tag/v0.166.0).

2. Create `config.yaml`. The file holds your credentials, so make it readable by you only before you save anything into it:

    ```bash
    touch config.yaml && chmod 600 config.yaml
    ```

    Then save this into it. Replace `<WEBHOOK_SECRET>` with a random string and keep it for Step 4:

    ```yaml
    receivers:
      gitlab:
        webhook:
          endpoint: 0.0.0.0:19418
          path: /events
          health_path: /health
          secret: <WEBHOOK_SECRET>

    exporters:
      otlphttp/openobserve:
        endpoint: https://<OPENOBSERVE_HOST>/api/<ORG>
        headers:
          Authorization: Basic <BASE64_TOKEN>
          stream-name: gitlab

    service:
      pipelines:
        traces:
          receivers: [gitlab]
          exporters: [otlphttp/openobserve]
    ```

3. Run the collector:

    ```bash
    otelcol-contrib --config ./config.yaml
    ```

    Or with Docker. `--user` makes the container read the owner-only `config.yaml` as you:

    ```bash
    docker run --rm --user "$(id -u):$(id -g)" -p 19418:19418 -v "$PWD/config.yaml:/etc/otelcol-contrib/config.yaml:ro" otel/opentelemetry-collector-contrib:0.166.0
    ```

4. Make port `19418` reachable from GitLab over HTTPS, for example behind a reverse proxy or load balancer that terminates TLS. Opening `https://<COLLECTOR_HOST>/health` should answer `200`.
:::

:::accordion[Step 4 (optional): Send pipeline events to the collector]

Add a second webhook, in the same project or group as Step 2:

1. In **URL**, enter `https://<COLLECTOR_HOST>/events`.
2. Set **Secret token** to the random string from Step 3. Leave **Signing token** unset.
3. In **Trigger**, tick only **Pipeline events**.
4. Select **Add webhook**.

Use the plain Secret token. The receiver checks only the `X-Gitlab-Token` header, so it ignores the signing token added in GitLab 19.0. GitLab sends the secret as plain text, so keep the collector behind HTTPS.

Things to know:

* A trace lands when its pipeline finishes. The receiver skips pipelines that are still running.
* Child pipelines are not linked to their parent: each pipeline becomes its own trace.
* Each pipeline becomes one trace in the `gitlab` stream, with a span per stage and per job.
:::

:::accordion[Step 5: Verify data in OpenObserve]

1. Run a job or open a merge request in the project.
2. In OpenObserve, go to **Logs**, select the `gitlab_events` stream, set the time range and select **Run Query**.
3. For pipeline traces, go to **Traces**, select the `gitlab` stream and look for a trace after a pipeline finishes.

The **Data Sources > DevOps > GitLab CI** page runs the same check on `gitlab_events`. It does not check the `gitlab` traces stream.
:::

## Troubleshooting

:::accordion[No events in gitlab_events]

* In GitLab, open the webhook and check **Recent events**. A `401` means the header or token is wrong.
* GitLab pauses a webhook after repeated failures (`4xx`, `5xx` or a timeout) and can disable it for good. Fix the cause, then send a test request: a `2xx` response re-enables it.
* Custom headers need GitLab 17.0 or later.
* On a self-managed GitLab, webhooks to a private network address are blocked unless an admin allows requests to the local network (**Admin area > Settings > Network > Outbound requests**).
:::

:::accordion[No traces in gitlab]

* Open `https://<COLLECTOR_HOST>/health` from outside your network. If it does not answer `200`, GitLab cannot reach the collector.
* Check that the webhook's **Secret token** matches `secret` in `config.yaml`, and that **Pipeline events** is ticked.
* A trace appears only after its pipeline finishes.
* Check the collector's output for `401` errors from OpenObserve: they mean the exporter token is wrong.
:::
