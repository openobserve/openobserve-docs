---
title: Resources
metaTitle: OpenObserve Kubernetes Operator Resources
description: "Every custom resource the OpenObserve Kubernetes operator manages, the opt-in org-wide and identity kinds, adoption, deletion and status conditions."
keywords: openobserve operator crd, openobserve.ai v1alpha1, prometheusrulebinding, kubernetes alerts, gitops dashboards, operator adoption, finalizers
---

# Resources

The operator has 32 kinds. All are in the `openobserve.ai/v1alpha1` API group and are namespaced. Each kind links to its field reference on GitHub; the [examples](https://github.com/openobserve/o2-k8s-operator/tree/main/examples) directory has a working file for every kind.

Every resource other than `Config` names its `Config` in `spec.configRef` (`name`, plus `namespace` when the `Config` is in another namespace and grants it). Kinds marked Enterprise need an OpenObserve Enterprise server or Cloud; on open source they report `Ready=False` with reason `EnterpriseRequired` and write nothing.

## Connection

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`Config`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/config.md) | `o2config` | Connection and credentials for one OpenObserve organization |

## Alerting

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`Alert`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/alert.md) | `o2alert` | Real-time and scheduled alerts (SQL, PromQL, custom conditions) |
| [`AlertTemplate`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/alert_template.md) | `o2alerttemplate` | Notification templates |
| [`Destination`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/destination.md) | `o2dest` | Alert destinations (HTTP, email, SNS) and pipeline destinations |
| [`CompositeAlert`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/composite_alert.md) | `o2composite` | An alert that fires on a boolean expression over other alerts' states |
| [`SLO`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/slo.md) | `o2slo` | Service level objectives: count, time-slice or alert-based indicators |
| [`PrometheusRuleBinding`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/prometheus_rule_binding.md) | `prb` | Syncs Prometheus Operator `PrometheusRule` objects into OpenObserve alerts |
| [`AnomalyAlert`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/anomaly_alert.md) | `o2anomaly` | Enterprise: anomaly detection alerts trained on a stream's history |
| [`Downtime`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/downtime.md) | `o2downtime` | Enterprise: maintenance windows that mute alerts, anomaly detections and synthetics |

## Data

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`Stream`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/stream.md) | `o2stream` | Stream settings: retention, query range, partitioning and indexing |
| [`Function`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/function.md) | `o2function` | VRL functions |
| [`Pipeline`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/pipeline.md) | `o2pipeline` | Real-time and scheduled pipelines |
| [`RegexPattern`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/regex_pattern.md) | `o2regex` | Enterprise: regex patterns for sensitive data redaction |
| [`StreamPatternAssociation`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/stream_pattern_association.md) | `o2patternassoc` | Enterprise: a regex pattern applied to one stream field |

## Dashboards and views

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`Dashboard`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/dashboard.md) | `o2dash` | Dashboards, placed in a folder |
| [`Folder`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/folder.md) | `o2folder` | Folders of dashboards, alerts, reports, synthetics or downtimes |
| [`SavedView`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/saved_view.md) | `o2savedview` | Saved views of the logs, traces or metrics explorer |

## Synthetics

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`Synthetic`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/synthetic.md) | `o2synthetic` | Synthetic checks (HTTP, TCP, TLS, SSH, browser) with credentials from Secrets |

## On-call and incidents

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`OncallTeam`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/oncall_team.md) | `o2oncallteam` | Enterprise: on-call teams with members, schedule, escalation policy and channel |
| [`OncallOwnershipRule`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/oncall_ownership_rule.md) | `o2ownership` | Enterprise: routes pages by identity dimensions to an on-call team |
| [`IncidentIntegration`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/incident_integration.md) | `o2incidentint` | Enterprise: inbound alert sources; the token is written to a Secret |

## Opt-in kinds

Eleven kinds change state that belongs to a whole OpenObserve organization, or mint credentials and permissions. They are off unless two people agree:

1. **A cluster admin turns the kind on** in the operator.
2. **The owner of a `Config`'s credentials consents** with an annotation on that `Config`. The value is a comma list.

```yaml
metadata:
  annotations:
    openobserve.ai/org-wide-kinds: org,identity
```

While a kind is off, its webhook refuses creates and spec changes, and existing objects report `Ready=False` with reason `KindDisabled` and send nothing to OpenObserve. Without the annotation, the webhook refuses the object and the controller reports `OrgWideNotAllowed`.

### Organization and fleet kinds

Turn on with `O2_ENABLE_ORG_KINDS` (Helm `config.orgKinds`, `[all]` or kind names). The `Config` needs `openobserve.ai/org-wide-kinds: org`.

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`OrgSettings`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/org_settings.md) | `o2orgsettings` | One organization's settings; only the fields set are managed |
| [`AlertCalibrationConfig`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/alert_calibration_config.md) | `o2alertcalibration` | Enterprise: the organization's alert calibration config |
| [`FleetSettings`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/fleet_settings.md) | `o2fleetsettings` | Enterprise: the organization's fleet management settings |
| [`OncallRoutingConfig`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/oncall_routing_config.md) | `o2oncallrouting` | Enterprise: the organization's default on-call team |
| [`FleetConfig`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/fleet_config.md) | `o2fleetconfig` | Enterprise: a collector configuration; each yaml change is a new version |
| [`Fleet`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/fleet.md) | `o2fleet` | Enterprise: a fleet of collectors and the configuration version it runs |
| [`FleetToken`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/fleet_token.md) | `o2fleettoken` | Enterprise: an enrollment token, written to a Secret, revoked on delete |

`OrgSettings`, `AlertCalibrationConfig`, `FleetSettings` and `OncallRoutingConfig` are singletons: one per organization. The webhook refuses a second one for the same endpoint and organization in any namespace.

**Observe management policy.** The singletons take `spec.managementPolicy: Enforce` (the default, writes) or `Observe` (only reads). In Observe mode the operator sends only GET and HEAD requests, writes the server's values to `status.observed`, and reports a `Drifted` condition listing the fields that differ from the spec. `O2_ORG_KINDS_OBSERVE_ONLY=true` (Helm `config.orgKindsObserveOnly`) forces Observe mode on every singleton; the fleet kinds have no Observe mode and under it report `ObserveOnly` and write nothing.

See the operator's [Organization and fleet kinds guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/org-kinds.md).

### Identity kinds

Turn on with `O2_ENABLE_IDENTITY_KINDS` (Helm `config.identityKinds`, `[all]` or kind names). The `Config` needs `openobserve.ai/org-wide-kinds: identity`. Anyone who can create these resources can mint credentials with the rights of the `Config`'s account, so grant create access only to people you would give those credentials to.

| Kind | Short name | What it manages |
|------|------------|-----------------|
| [`IngestionToken`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/ingestion_token.md) | `o2ingesttoken` | Org-level ingestion token, written to a Secret; disabled on delete, never deleted |
| [`OpenObserveServiceAccount`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/service_account.md) | `o2sa` | Service account; its token is written to a Secret usable as `Config` credentials |
| [`OpenObserveRole`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/role.md) | `o2role` | Enterprise with OpenFGA: a custom role and its permissions |
| [`OpenObserveGroup`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/group.md) | `o2group` | Enterprise with OpenFGA: a user group with members and roles |

Token Secrets are written only to Secrets the operator creates and owns, which needs the Secret-write grant (Helm `rbac.secretsWrite=true`). See [Security](security.md#secret-access) and the operator's [Identity kinds guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/identity-kinds.md).

## PrometheusRuleBinding

A `PrometheusRuleBinding` turns existing Prometheus Operator `PrometheusRule` objects into OpenObserve alerts. The rules are only read: the operator never adds a finalizer, status or annotation to them, so they keep working in Prometheus. The binding supplies what a stock rule does not carry: the `Config`, the folder, the destinations and defaults.

- The `PrometheusRule` CRD must be installed (by prometheus-operator or kube-prometheus-stack), and the destinations the binding names must exist.
- A binding reads rules only from its own namespace unless that namespace is listed in `O2_PROMRULE_CROSS_NAMESPACE_BINDINGS` (Helm `config.promruleCrossNamespaceBindings`).
- `kubectl get prometheusrulebindings.openobserve.ai` shows `status.managedAlerts`, `failedRules` and `failures`.

The [o2 CLI](../o2-cli/o2-cli.md) can preview the alerts a binding would create, offline, with `o2 promrule render`. See the operator's [Prometheus rules guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/prometheus-rules.md).

## How changes are applied

- A resource is pushed when it is created, whenever its spec changes, and again every `RESYNC_INTERVAL_SECONDS` (600 seconds by default, `0` turns it off) to undo changes made outside Kubernetes. Label and annotation changes do not push it.
- Optional settings a spec leaves unset keep the value stored on the server, so a value set in the UI survives.
- Updating an `Alert` or `Dashboard` keeps its OpenObserve ID. Changing an alert's or dashboard's folder moves it; it is not recreated.
- `spec.name` cannot be changed on `Pipeline`, `Function`, `AlertTemplate` and `Destination`. Create a new resource and delete the old one.

## Adoption

- `Alert`, `Dashboard`, `Function` and `Pipeline` adopt an existing object with the same name (for alerts and dashboards, in the target folder) on create instead of duplicating it. Several same-name pipelines are refused with `AmbiguousName`.
- Most other kinds, including `Stream`, `Folder`, `SavedView`, `CompositeAlert`, `SLO`, `Synthetic` and the Enterprise kinds, report a `...Exists` reason (for example `StreamExists`) when the object already exists, and take it over only with `spec.adopt: true`.
- An adopted object belongs to the resource from then on: deleting the resource deletes it, with the exceptions below.

## Deletion

Deleting a resource deletes the object it created or adopted in OpenObserve. A finalizer holds the resource until that succeeds; a delete OpenObserve refuses is retried. Exceptions and blockers:

| Kind | On delete |
|------|-----------|
| `Stream` | `spec.deletionPolicy: Retain` (default) keeps the stream, its settings and its data; `Delete` deletes the stream and all its data |
| `Folder` | Waits while the folder still holds objects (`FolderNotEmpty`) |
| `Alert` | Waits while a composite alert uses it or an SLO measures it (`AlertInUse`) |
| `Config` | Blocked while alerts or pipelines reference it |
| `AlertTemplate` | Blocked while a destination uses it |
| `Destination` | Blocked while an alert uses it |
| `Function` | Blocked while OpenObserve reports pipelines using it |
| `IngestionToken` | Disables the token; OpenObserve has no delete API |
| `FleetToken` | Revokes the token |
| `OrgSettings` | Changes nothing |
| `AlertCalibrationConfig`, `FleetSettings` | Change nothing, unless `resetOnDelete: true`, which writes the defaults |
| `OncallRoutingConfig` | Clears the default team |
| `FleetConfig` | Deletes the configuration; while a fleet uses it the server refuses (`ConfigInUse`) and the delete is retried |
| `Fleet` | Deletes the fleet; while it has collectors or unrevoked tokens the server refuses (`FleetInUse`) and the delete is retried |

An object in Observe mode, or one that never wrote, changes nothing on delete. To leave an object in OpenObserve, remove the resource's finalizer instead of letting the operator delete it; see [Troubleshooting](o2-operator-troubleshoot.md#a-deletion-is-stuck).

## Status and conditions

Every resource reports a `Ready` condition. When a sync fails, `Ready=False` and its message is the error from OpenObserve; the reason names the cause, for example `EndpointRefused`, `ConfigNotPermitted`, `EnterpriseRequired`, `KindDisabled` or `StreamExists`. Some kinds report more:

| Condition | Kinds | Meaning |
|-----------|-------|---------|
| `FieldsDropped` | `Alert` | A setting the spec sets was not kept by the server (an older server drops fields it does not know) |
| `Validated` | `CompositeAlert` | The expression was checked by OpenObserve |
| `Drifted` | Org singletons in Observe mode | Fields where the server differs from the spec |

If `metadata.generation` is ahead of `status.observedGeneration`, the latest spec has not been synced yet. [Troubleshooting](o2-operator-troubleshoot.md) lists the common reasons and their fixes.

Tokens the operator issues (ingestion, service account, fleet enrollment and incident integration tokens) are written only to Secrets, never to status, events or logs. A credential error names the field, Secret and key, never the value.
