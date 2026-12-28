---
title: Resources
metaTitle: OpenObserve Kubernetes Operator Resources
description: "Every custom resource the OpenObserve Kubernetes operator manages: status pages, opt-in org-wide and identity kinds, adoption, deletion and conditions."
keywords: openobserve operator crd, openobserve.ai v1alpha1, prometheusrulebinding, statuspage, statuspagedomain, pipeline destination, kubernetes alerts, gitops dashboards, operator adoption, finalizers
---

# Resources

The operator has 34 kinds. All are in the `openobserve.ai/v1alpha1` API group and are namespaced. Each kind links to its field reference on GitHub; the [examples](https://github.com/openobserve/o2-k8s-operator/tree/main/examples) directory has a working file for every kind.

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
| [`StatusPage`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/status_page.md) | `o2statuspage` | A status page showing the state of synthetic checks, as draft, public or password-protected |
| [`StatusPageDomain`](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/status_page_domain.md) | `o2statuspagedomain` | Enterprise: a custom hostname for a status page, with the DNS record to publish |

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

## Status pages

`StatusPage` and `StatusPageDomain` need operator v2.1.0 or later, and OpenObserve v1.1.0 or later with synthetics switched on (`ZO_SYNTHETICS_ENABLED`, on by default). Otherwise a page reports `Ready=False` with reason `SyntheticsDisabled`.

### StatusPage

A `StatusPage` manages one status page: its title, visibility, branding, display options and components. Each component is a row that shows one or more synthetic checks, named by `Synthetic` resource in the same namespace (`syntheticRefs`) or by check ID (`syntheticIds`) for checks the operator does not manage.

```yaml
apiVersion: openobserve.ai/v1alpha1
kind: StatusPage
metadata:
  name: example-status
  namespace: o2operator
spec:
  configRef:
    name: openobserve-account
  name: Example status
  visibility: draft              # draft, public, or password with passwordSecretRef
  components:
    - name: Homepage
      syntheticRefs: [example-homepage]
```

- **Visibility.** `draft` (the default) publishes nothing, `public` publishes the page, and `password` publishes it behind the password in `passwordSecretRef`. `status.publicURL` is set only while the page is public or password.
- **Components.** A `syntheticRefs` entry is used once its `Synthetic` has synced, and its `Config` must name the page's server and organization; until then the page reports `ChildNotReady` and nothing is written. Components are matched by name, so renaming one starts its history again, and a component left out of the list is deleted.
- **Logo and favicon** need OpenObserve Enterprise. An open source server ignores them and the page reports `EnterpriseRequired` while the rest stays synced.

:::warning[A published page goes offline for a few seconds while it changes]
The operator never edits a published page in place. When anything differs from the spec (settings, components, visibility, password or its Secret), it sets the page to `draft` and confirms that, writes the settings, password and components, reads the whole page back, and only then sets the target visibility. Any failure leaves the page `draft` with `Ready=False`, never more open than intended. A page whose server state already matches the spec is not written at all.
:::

**Password Secret.** A password page reads its password from a Secret in its own namespace, and that Secret must carry the label `openobserve.ai/status-page-password: "true"`. Any other Secret, such as a `Config`'s credentials, is refused with `SecretError`.

```bash
kubectl -n o2operator create secret generic partner-status-password --from-literal=password="$(openssl rand -base64 24)"
kubectl -n o2operator label secret partner-status-password openobserve.ai/status-page-password=true
```

```yaml
spec:
  visibility: password
  passwordSecretRef:
    name: partner-status-password
    key: password
```

- The operator rereads the Secret every 2 minutes, so a rotation reaches OpenObserve within about 2 minutes. The status records only the Secret's `uid`, `resourceVersion` and key, never the password.
- Any update to the Secret object, a label or annotation included, changes its `resourceVersion` and runs the offline edit above on a published page. Do not manage the Secret with tooling that rewrites it periodically.
- A password changed in the OpenObserve UI is not detected, because OpenObserve never returns it.
- When a change cannot be applied (a component that does not resolve, or a Secret that is missing, unlabelled or still holds an export placeholder), the page is set to `draft` at once with a `Warning` event `Restricted`.

### StatusPageDomain

A `StatusPageDomain` claims a custom hostname for a status page. It needs **OpenObserve Enterprise or Cloud** with custom domains switched on (`ZO_STATUS_PAGE_DOMAIN_TLS`); an open source server reports `EnterpriseRequired`, and a server without the feature reports `FeatureDisabled`.

```yaml
apiVersion: openobserve.ai/v1alpha1
kind: StatusPageDomain
metadata:
  name: status-example-com
  namespace: o2operator
spec:
  configRef:
    name: openobserve-enterprise
  statusPageRef: enterprise-status   # or statusPageId for a page the operator does not manage
  domain: status.example.com         # cannot be changed; create a new resource to move it
```

- **Publish the DNS record in `status.dnsRecord`**: a TXT record `_o2-verify.<domain>` in proxy TLS mode, or a CNAME to the target OpenObserve gives with built-in TLS. The verification token appears only there; conditions and events point at it.

  ```bash
  kubectl -n o2operator get statuspagedomain status-example-com -o jsonpath='{.status.dnsRecord}'
  ```

- Conditions: `Synced` once the claim exists, `Verified` once OpenObserve found the record and this organization holds the hostname, and `Ready` when both hold. Until then `Ready` is `False` with reason `AwaitingDNS`.
- While the claim is pending or failed, the operator asks OpenObserve to verify it every 15 minutes, which also keeps the claim from expiring after 7 days.
- A claim that is gone (expired, released in the UI, or its page deleted) is claimed again with a `Warning` event `DomainReclaimed`. A new claim has a new record, so publish the one now in `status.dnsRecord`.
- `domain`, `statusPageRef` and `statusPageId` cannot change. An existing claim on the hostname is taken over only with `spec.adopt: true`.

## Header values from Secrets

Since operator v2.3.0 a `Destination` can read header values from Secrets with `spec.headersFrom`, so tokens stay out of the manifest and Git:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: webhook
  labels:
    openobserve.ai/destination-headers: "true"
stringData:
  authorization: "Bearer replace-with-your-token"
---
apiVersion: openobserve.ai/v1alpha1
kind: Destination
metadata:
  name: webhook-alert
spec:
  configRef:
    name: openobserve-account
  name: webhook-alert
  type: http
  url: https://hooks.example.com/alerts
  method: post
  headers:
    Content-Type: application/json
  headersFrom:
    - name: Authorization
      valueFrom:
        name: webhook
        key: authorization
  template: prebuilt_slack
```

- **Which Secrets.** Only a Secret in the Destination's own namespace that carries the label `openobserve.ai/destination-headers: "true"`. Label only Secrets made for destination headers; the label is the only check of a Secret's purpose.
- **Values.** Valid UTF-8, 8 bytes to 8 KiB, with no control characters. A missing, unlabelled or unusable Secret gives `Ready=False` with reason `SecretError`, naming the Secret and key, never the value, and nothing is sent.
- **Rules.** A name may not repeat, or appear in both `headers` and `headersFrom`, in any letter case. `headersFrom` works on `type: http` destinations only, not email or SNS. A pipeline destination's required header may come from `headersFrom`.
- **Rotation.** After a successful sync the operator rereads the Secrets within 5 minutes and writes the destination only when a value changed. It records only Secret names and keys, never values.
- **Errors.** For a `Destination` with `headersFrom`, nothing the server returns reaches the status, events or logs; errors carry only the HTTP status and a fixed message.
- **The CLI.** `o2 apply` and `o2 diff` resolve `headersFrom` from a labelled `Secret` document in the same files; `o2 destination create` and `update` refuse such a file.

## Pipeline destinations

A `Destination` with `type: http` and a `destinationTypeName` is a pipeline destination: a `Pipeline` sends data to it from a `remote_stream` node whose `destination_name` names it. There is no separate kind.

- **Enterprise or Cloud only.** An open source server refuses it, and the resource reports `Ready=False`.
- The webhook requires `outputFormat` for every service: `json` for `openobserve`, `datadog`, `dynatrace` and `newrelic`, `nestedevent` for `splunk`, `{esbulk: {index: ...}}` for `elasticsearch`, and `json` or `nestedevent` for `custom`.
- The webhook refuses to delete a pipeline destination while a `Pipeline` on the same server and organization uses it. A pipeline the operator does not manage is caught by OpenObserve instead: the resource reports `DestinationInUse` and keeps its finalizer.

See the operator's [Destination reference](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/resources/destination.md#pipeline-destinations).

## How changes are applied

- A resource is pushed when it is created, whenever its spec changes, and again every `RESYNC_INTERVAL_SECONDS` (600 seconds by default, `0` turns it off) to undo changes made outside Kubernetes. Label and annotation changes do not push it.
- Optional settings a spec leaves unset keep the value stored on the server, so a value set in the UI survives.
- Updating an `Alert` or `Dashboard` keeps its OpenObserve ID. Changing an alert's or dashboard's folder moves it; it is not recreated.
- `spec.name` cannot be changed on `Pipeline`, `Function`, `AlertTemplate` and `Destination`. Create a new resource and delete the old one.

## Preview changes with DryRun

Since operator v2.4.0 every kind takes `spec.managementPolicy`. `Enforce` (the default when unset) syncs as before. `DryRun` computes what Enforce would change and writes nothing to OpenObserve:

```yaml
apiVersion: openobserve.ai/v1alpha1
kind: Alert
metadata:
  name: high-error-rate
spec:
  managementPolicy: DryRun
  configRef:
    name: openobserve-account
  # ... the rest of the alert
```

- **What you see.** `status.plannedChanges` holds the action (`Create`, `Update`, `NoChange` or `Unknown`) and the fields that would change, with the server value and the desired value. Values that come from Secrets (Config credentials, `headersFrom`, synthetic credentials, on-call emails, tokens) are shown only as `secret: true`. A plan lists at most 100 changes and cuts values to 256 characters. `Ready` is `False` with reason `DryRun`, and a short summary such as "would update 3 fields; nothing was written". A `Config` in DryRun keeps its normal `Ready`.
- **What it guarantees.** Nothing is written: the reconcile uses a client that refuses anything but GET and HEAD, no folder is created, and reads with a side effect are skipped. Deleting a DryRun resource never deletes anything in OpenObserve; if an earlier Enforce created the object, it is left there with a `LeftInOpenObserve` warning.
- **The plan is best-effort.** It covers the common cases: creates, field updates, folder moves, organization moves, `spec.adopt` refusals and unresolved references. Where it cannot tell, it says `Unknown` and names the reason Enforce would report. Rare cases, such as a server list that lags behind a recent change, are listed in the repository's [AI agents guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/ai-agents.md).
- **Applying the plan.** Change `managementPolicy` to `Enforce`; the spec change syncs at once and `status.plannedChanges` is cleared.
- **The webhook** validates a DryRun resource exactly as an Enforce one, including the checks against the live server.
- **Org singletons** (`OrgSettings`, `AlertCalibrationConfig`, `FleetSettings`, `OncallRoutingConfig`) also keep `Observe`, which reports drift; DryRun adds the plan.
- **The CLI.** `o2 apply` prints the plan of a DryRun document and writes nothing for it.

A typical review flow for changes written by people or AI agents: open the pull request with `managementPolicy: DryRun`, read `status.plannedChanges` once it syncs, then switch to `Enforce`. The [AI agents guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/ai-agents.md) also covers installing the operator's skill (`openobserve-k8s-operator-skill.zip`, a release asset) and a least-privilege RBAC example for an agent.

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
| `Destination` | Blocked while an alert or a pipeline uses it |
| `StatusPage` | Deletes the page, which also releases its custom domains. The finalizer stays until the page list confirms it gone |
| `StatusPageDomain` | Releases the claim and frees the hostname, once the page's claim list shows the recorded claim |
| `Function` | Blocked while OpenObserve reports pipelines using it |
| `IngestionToken` | Disables the token; OpenObserve has no delete API |
| `FleetToken` | Revokes the token |
| `OrgSettings` | Changes nothing |
| `AlertCalibrationConfig`, `FleetSettings` | Change nothing, unless `resetOnDelete: true`, which writes the defaults |
| `OncallRoutingConfig` | Clears the default team |
| `FleetConfig` | Deletes the configuration; while a fleet uses it the server refuses (`ConfigInUse`) and the delete is retried |
| `Fleet` | Deletes the fleet; while it has collectors or unrevoked tokens the server refuses (`FleetInUse`) and the delete is retried |

An object in Observe mode, or one that never wrote, changes nothing on delete. To leave an object in OpenObserve, remove the resource's finalizer instead of letting the operator delete it; see [Troubleshooting](o2-operator-troubleshoot.md#a-deletion-is-stuck).

## Live status and query validation

Since operator v2.5.0, `Alert`, `SLO` and `Stream` read their live state from OpenObserve into `status` after each successful sync, and the webhook checks queries before they are stored.

| Kind | Live fields | `Healthy=False` when |
|------|-------------|----------------------|
| `Alert` | `state` (`firing`, `ok`, `error`, `disabled`, `silenced`), `lastTriggeredAt` and `lastSatisfiedAt` (µs, as OpenObserve reports them), and `lastTriggeredTime` and `lastSatisfiedTime` (dates) | it fires (`Firing`) or its evaluation fails (`EvaluationFailed`) |
| `SLO` | `attainment`, `errorBudgetRemaining`, `burnRate`, `measuredAt` | the error budget is spent (`BudgetExhausted`) |
| `Stream` | `docCount`, `storageSizeBytes`, `compressedSizeBytes`, `lastIngestedTime` | no data in the last 24 hours (`NoRecentData`) |

- **`Ready` and `Healthy` are independent.** `Ready` says the spec was written to OpenObserve. `Healthy` says what OpenObserve reports now, and it is `Unknown` when the server cannot say yet, for example an alert that has not run or an SLO not measured yet.
- **The read-back only reads.** It never writes to OpenObserve and never changes `Ready`. It lists each kind once per organization and pass, at most every `STATUS_READBACK_INTERVAL_SECONDS` (default 300). It writes status only when something changed.
- **Turning it off.** Set the Helm value `config.statusReadback.enabled: false` for the whole operator, or annotate one resource with `openobserve.ai/status-readback: "false"`. A `DryRun` resource has no live fields.
- **Printer columns.** `kubectl get` shows `State` and `Last Triggered` for alerts, `Attainment` and `Budget Left` for SLOs, and `Docs` and `Size` for streams.
- **Query validation.** When an `Alert` or `SLO` query is created or changed, the webhook asks OpenObserve to parse it (`result_schema` for SQL, `parse_tree` for PromQL). No search runs.
  - A query OpenObserve reports invalid is refused, quoting its message under the field path.
  - If the check cannot get an answer (an outage, a 5xx, a 403 or 404, or a stream with no data yet), the query is admitted with a warning.
  - While OpenObserve is down, an `Alert` is still refused by the webhook's earlier organization and destination checks; an `SLO` is admitted with a warning.
  - Turn it off with the Helm value `webhook.validateQueries: false`.

The repository's [live status guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/live-status.md) has the details, including an Argo CD health check that shows a firing `Alert` as `Degraded`.

## Status and conditions

Every resource reports a `Ready` condition. When a sync fails, `Ready=False` and its message is the error from OpenObserve; the reason names the cause, for example `EndpointRefused`, `ConfigNotPermitted`, `EnterpriseRequired`, `KindDisabled` or `StreamExists`. Some kinds report more:

| Condition | Kinds | Meaning |
|-----------|-------|---------|
| `FieldsDropped` | `Alert` | A setting the spec sets was not kept by the server (an older server drops fields it does not know) |
| `Validated` | `CompositeAlert` | The expression was checked by OpenObserve |
| `Drifted` | Org singletons in Observe mode | Fields where the server differs from the spec |
| `Healthy` | `Alert`, `SLO`, `Stream` | What OpenObserve reports now: not firing, budget left, data received recently. See [Live status and query validation](#live-status-and-query-validation) |
| `Synced`, `Verified` | `StatusPageDomain` | The hostname is claimed; its DNS record was found and this organization holds the hostname |

If `metadata.generation` is ahead of `status.observedGeneration`, the latest spec has not been synced yet. [Troubleshooting](o2-operator-troubleshoot.md) lists the common reasons and their fixes. Since v2.4.0 every reason is a stable, exported constant; the full list, with whether each is retried and how to fix it, is in the repository's [condition reasons](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/condition-reasons.md) page.

Tokens the operator issues (ingestion, service account, fleet enrollment and incident integration tokens) are written only to Secrets, never to status, events or logs. A credential error names the field, Secret and key, never the value.
