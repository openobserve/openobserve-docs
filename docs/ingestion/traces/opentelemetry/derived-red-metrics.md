---
title: Derive RED metrics and service-graph edges before tail sampling
metaTitle: "RED Metrics & Service Graph Before Tail Sampling"
description: Use span_metrics and service_graph connectors on the unsampled collector pipeline so request, error, and latency numbers stay accurate when traces are tail-sampled.
---

# Deriving RED metrics and service-graph edges before tail sampling

Tail sampling keeps your traces storage lean, but any RED numbers
(requests, errors, latency percentiles) computed from the *stored, sampled*
traces are wrong by construction: the sampler keeps every error and every
slow trace, so error rate and latency tails are over-represented. The
Service Catalog issue
[#17315](https://github.com/openobserve/openobserve/issues/17315) shows the
effect end to end.

The fix is to derive metrics at the collector, on the **unsampled**
pipeline, and let only the storage branch pass through the sampler. Both
are standard OpenTelemetry Collector connectors, and OpenObserve ingests
their output as ordinary metrics streams.

## Collector shape

```yaml
connectors:
  span_metrics:                      # RED per service/operation
    namespace: traces.span.metrics   # -> traces_span_metrics_* streams
    histogram:
      explicit:
        buckets: [2ms, 4ms, 6ms, 8ms, 10ms, 50ms, 100ms, 200ms, 400ms,
                   800ms, 1s, 1400ms, 2s, 5s, 10s, 15s]
    dimensions:
      - name: peer_service
      - name: db_system
      - name: db_name
      - name: net_peer_name
      - name: service_version
      - name: k8s_namespace_name
    resource_metrics_key_attributes:
      - service.name

  service_graph:                     # caller -> callee edges
    store: { ttl: 5s, max_items: 10000 }
    latency_histogram_buckets: [2ms, 4ms, 6ms, 8ms, 10ms, 50ms, 100ms, 200ms,
                                400ms, 800ms, 1s, 1400ms, 2s, 5s, 10s, 15s]

  forward/tostorage: {}              # fan-out to the sampled branch

processors:
  tail_sampling:                     # your usual policy
    decision_wait: 10s
    num_traces: 50000
    policies:
      - name: errors-always
        type: status_code
        status_code: { status_codes: [ERROR] }
      - name: slow-requests
        type: latency
        latency: { threshold_ms: 1000 }
      - name: baseline-sample
        type: probabilistic
        probabilistic: { sampling_percentage: 5 }

exporters:
  otlphttp/openobserve:
    endpoint: "https://<your-domain>/api/<org>"
    headers:
      Authorization: "<ingestion credential>"

service:
  pipelines:
    traces:                          # 100% of spans
      receivers: [otlp]
      processors: [batch]
      exporters: [span_metrics, service_graph, forward/tostorage]
    traces/sampled:                  # what gets stored
      receivers: [forward/tostorage]
      processors: [tail_sampling, batch]
      exporters: [otlphttp/openobserve]
    metrics:                         # the derived RED/edge streams
      receivers: [span_metrics, service_graph]
      processors: [batch]
      exporters: [otlphttp/openobserve]
```

The `forward` connector is the trick: the `traces` pipeline feeds the two
metric connectors AND the forward, and the `traces/sampled` pipeline
receives from the forward and applies `tail_sampling`. Connector input
stays 100% while stored traces stay lean.

## Operational notes

- **One collector instance for the traces path.** The connectors and
  `tail_sampling` group work by trace ID in memory; a second replica
  behind one Service sees only a slice of each trace, which splits edge
  pairing and makes sampling decide on partial traces. Deploy it as a
  single replica with a `Recreate` strategy (a rolling update briefly runs
  two). If throughput demands more, use the OTel load-balancing exporter
  (trace-ID-aware routing) in front instead of replicas.
- **Mesh spans:** an Istio tracing provider (or the `zipkin` receiver) can
  feed the same `otlp` receiver, so SDK spans and envoy spans land in one
  tree. Envoy spans arrive with no SDK identity — add `k8sattributes`
  (connection-based) and a guarded transform that promotes
  `k8s.deployment.name` to `service.name` only when `service.name` is nil.
  Two Istio gotchas from production: MeshConfig has no `otlp`
  extensionProvider *type* — the valid OpenTelemetry provider type is
  `opentelemetry` (set `service` and `port`); and Istio only builds an
  HTTP/2 upstream cluster when the target Service's port name starts with
  `grpc-`, which Envoy's `envoy_grpc` client needs — an HTTP/1 cluster
  fails every `Export()` silently.
- **Metric keep-lists:** if you filter scraped metrics, note that
  connector-derived metrics enter through the `metrics` pipeline, not the
  prometheus receiver — a keep-list does not apply to them (usually the
  desired outcome for the derived RED streams).
- **Metric names:** with `namespace: traces.span.metrics`, the connector
  emits `traces_span_metrics_calls`, `traces_span_metrics_duration_*` (ms
  buckets), and the service_graph family
  `traces_service_graph_request_total` / `request_failed_total` /
  `request_server_bucket` / `request_client_bucket` (seconds) /
  `unpaired_spans_total` / `dropped_spans_total`. Verify against your
  deployed collector version by listing the org's metric streams.
- **Double counting with the enterprise service graph:** if your
  OpenObserve edition also computes a server-side service graph, prefer
  one source per query — either the server's series or your connector's,
  never both in one aggregation.

## Queries that make it a catalogue

```promql
# requests / sec, per service
sum by (service_name) (rate(traces_span_metrics_calls[5m]))

# error rate %, all services
100 * sum(rate(traces_span_metrics_calls{status_code="STATUS_CODE_ERROR"}[5m]))
  / sum(rate(traces_span_metrics_calls[5m]))

# p95 latency, ms
histogram_quantile(0.95,
  sum by (le) (rate(traces_span_metrics_duration_bucket[5m])))

# top edges by request rate (virtual nodes appear as client or server)
topk(20, sum by (client, server) (rate(traces_service_graph_request_total[5m])))
```

A dashboard over these four families gives you a sampling-proof service
catalogue — the counts, the error rate, the percentiles, and the edges —
while the sampled traces stream remains what you drill into.

**Need help?**

- Join our [Community Slack](https://short.openobserve.ai/community)
- Or [Contact support](https://openobserve.ai/contact-us/)
