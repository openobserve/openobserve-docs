---
title: Jenkins
metaTitle: Jenkins Integration Guide
description: Send Jenkins build traces, metrics and logs to OpenObserve with the Jenkins OpenTelemetry plugin, over OTLP with no collector.
---

# Integration with Jenkins

This guide explains how to send **Jenkins** build traces, metrics and logs to OpenObserve. The [OpenTelemetry plugin for Jenkins](https://plugins.jenkins.io/opentelemetry/) exports OTLP over HTTP straight to OpenObserve, so you do not need a collector.

## Overview

| Signal | Where it lands in OpenObserve |
| --- | --- |
| Build traces: a trace per build whose root span is `BUILD <job name>`, with `Phase:`, `Stage:`, `Agent` and step spans below it and `ci.pipeline.*` attributes | traces stream `jenkins` |
| Jenkins' own logs, and optionally pipeline console logs | logs stream `jenkins` |
| Build and Jenkins metrics, one stream per metric | metrics streams such as `ci_pipeline_run_completed`, `jenkins_queue_count` and `jvm_memory_used` |

## Steps to Integrate

:::accordion[Prerequisites]

- Jenkins 2.516.3 or later, with the OpenTelemetry plugin 3.1605.v37c3e29857e5, the version this guide was tested with
- For the Configuration as Code route, the Configuration as Code plugin
- OpenObserve account ([Cloud](https://cloud.openobserve.ai/web/) or [Self-Hosted](../../getting-started.md#self-hosted-installation)) reachable from Jenkins
- An organization ingestion token for this source. In OpenObserve, open **Data Sources** and create it under **Manage tokens**. An ingestion token can write data but cannot read it.
:::

:::accordion[Step 1: Install the OpenTelemetry plugin]

In Jenkins, open **Manage Jenkins > Plugins > Available plugins**, search for `OpenTelemetry`, install it and restart Jenkins if asked.
:::

:::accordion[Step 2: Point the plugin at OpenObserve]

First build `<ENCODED>`, the percent-encoded `Basic` header value of your credential. The plugin's Java SDK URL-decodes header values, so the value is percent-encoded. Run this, paste `<OpenObserve email>:<ingestion token>` and press Enter. Reading it from standard input keeps the token out of your shell history and process list:

```bash
python3 -c 'import sys, base64, urllib.parse; print(urllib.parse.quote("Basic " + base64.b64encode(sys.stdin.readline().strip().encode()).decode(), safe=""))'
```

If you use the setup card in OpenObserve, it prints the properties already encoded: copy them as printed and skip this.

Then configure the plugin in either way.

**In the Jenkins UI.** Open **Manage Jenkins > System**, find the **OpenTelemetry** section and set:

```text
OTLP Endpoint: https://<openobserve_host>/api/<org_id>
Authentication: No Authentication

Advanced > Service name: jenkins
Advanced > Configuration properties:
otel.exporter.otlp.protocol=http/protobuf
otel.exporter.otlp.traces.headers=Authorization=<ENCODED>,stream-name=jenkins
otel.exporter.otlp.logs.headers=Authorization=<ENCODED>,stream-name=jenkins
otel.exporter.otlp.metrics.headers=Authorization=<ENCODED>
otel.instrumentation.jenkins.web.enabled=false
```

**With Configuration as Code.** Merge this into the `unclassified` section of your JCasC file, and do not commit the real token to source control:

```yaml
unclassified:
  openTelemetry:
    endpoint: "https://<openobserve_host>/api/<org_id>"
    authentication: "noAuthentication"
    serviceName: "jenkins"
    configurationProperties: |-
      otel.exporter.otlp.protocol=http/protobuf
      otel.exporter.otlp.traces.headers=Authorization=<ENCODED>,stream-name=jenkins
      otel.exporter.otlp.logs.headers=Authorization=<ENCODED>,stream-name=jenkins
      otel.exporter.otlp.metrics.headers=Authorization=<ENCODED>
      otel.instrumentation.jenkins.web.enabled=false
```

- The plugin appends `/v1/traces`, `/v1/logs` and `/v1/metrics` to the endpoint over `http/protobuf`.
- Keep **Authentication** on **No Authentication**. The plugin's Header Authentication sets the generic `otel.exporter.otlp.headers`, which the per-signal headers above replace, so it adds nothing here.
- Each signal sets its own headers, because a per-signal header replaces the generic one. Only the traces and logs headers carry `stream-name`, so metrics land in one stream per metric.
- `otel.instrumentation.jenkins.web.enabled=false` keeps spans for Jenkins' own web requests out of the traces, so the `jenkins` traces stream holds build traces rather than every Jenkins request.
- The plugin also forwards Jenkins' own logs, so they reach the `jenkins` logs stream even without pipeline console logs.

> **The token is stored in plain text** in Jenkins' global configuration, where every Jenkins administrator can read it. The plugin also sends this configuration, token included, to every build agent. Use a dedicated ingestion token for this source.

> Sources: [OpenTelemetry plugin configuration](https://github.com/jenkinsci/opentelemetry-plugin/blob/main/docs/setup-and-configuration.md), [OTLP exporter in the OpenTelemetry Java SDK](https://opentelemetry.io/docs/languages/java/configuration/#properties-exporters).
:::

:::accordion[Step 3 (optional): Send pipeline console logs]

Add these two lines to the **Configuration properties** from step 2 and save:

```text
otel.logs.exporter=otlp
otel.logs.mirror_to_disk=true
```

A build's console output becomes records in the `jenkins` logs stream, linked to its trace. Without `otel.logs.mirror_to_disk`, Jenkins keeps no local copy of the build log, so the console has nothing to show.

Agents send these logs themselves, so every agent must be able to reach OpenObserve. Everyone who can read the `jenkins` logs stream can read this output, including secrets that Jenkins does not mask.

> Source: [Pipeline logs in the plugin docs](https://github.com/jenkinsci/opentelemetry-plugin/blob/main/docs/build-logs.md).
:::

:::accordion[Step 4: Verify in OpenObserve]

1. Run any pipeline job.
2. In OpenObserve, open **Traces** and select the `jenkins` stream. A build is a trace named `BUILD <job name>`, with `Phase:`, `Stage:`, `Agent` and step spans below it.
3. Open **Logs** and select `jenkins` for Jenkins' own logs, and the console output if you did step 3. Metrics appear as separate streams such as `ci_pipeline_run_completed`.
:::

## Troubleshooting

:::accordion[No traces appear?]

- Run a build and let it finish: the `BUILD` span is sent when the build ends.
- Check that the **OTLP Endpoint** ends in `/api/<org_id>` and that Jenkins can reach OpenObserve.
- Check that you saved the **Configuration properties**.
- Under **Manage Jenkins > System Log**, look for `Failed to export` warnings.
:::

:::accordion[Jenkins logs a 401?]

The `Authorization` header does not match a token of this organization. Check the encoded value, including `%20`, `%2F` and `%3D`, and keep **Authentication** on **No Authentication**.
:::

:::accordion[The Jenkins console shows no build output?]

Add `otel.logs.mirror_to_disk=true` to the Configuration properties, or remove `otel.logs.exporter=otlp`. Without the mirror Jenkins keeps no local copy of the build log, so the console has nothing to show.
:::
