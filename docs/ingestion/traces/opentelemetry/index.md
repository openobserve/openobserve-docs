---
title: OpenTelemetry
metaTitle: "OpenTelemetry Tracing - Distributed Tracing Setup"
description: OpenTelemetry tracing guides for instrumenting applications with OpenTelemetry SDKs and agents on Red Hat Enterprise Linux and Windows Server for distributed tracing and APM.
---

# OpenTelemetry Distributed Tracing

Instrument your applications with OpenTelemetry SDKs for distributed tracing and application performance monitoring (APM).

## Trace ingestion endpoint

Configure your OpenTelemetry SDK or Collector to send traces to:

```
https://<your-openobserve-host>/api/<your-org>/v1/traces
```

For self-hosted instances on the default port, this is `http://localhost:5080/api/<your-org>/v1/traces`. Send the `Authorization: Basic <base64(email:password)>` header on each request.

## Language guides

Step-by-step guides for instrumenting applications on Red Hat Enterprise Linux and Windows Server:

1. [.NET](./dotnet.md)
1. [eBPF (zero-code, any language)](./ebpf.md)
1. [Java](./java.md)
1. [Node.js](./nodejs.md)
1. [PHP](./php.md)
1. [Python](./python.md)

Prefer a quick SDK example? See the [Node.js](../nodejs.md), [TypeScript](../typescript.md), [Python](../python.md), and [Go](../go.md) quick-start pages under Traces.

You can also follow the [OpenTelemetry documentation](https://opentelemetry.io/docs/instrumentation/) for more information.

## Next steps

- [OpenTelemetry Collector / OTLP](../../logs/otlp.md): unified ingestion for logs, metrics, and traces.
- [Profiles ingestion](../../profiles/index.md): send CPU and memory profiles over OTLP.
- [Ingestion overview](../../index.md): all ingestion paths for logs, metrics, traces, and profiles.

**Need help?**

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
