---
title: Troubleshooting
metaTitle: Troubleshoot the OpenObserve Kubernetes Operator
description: "Read operator resource status and reasons, fix webhook rejections and x509 errors, clear stuck finalizers, and find operator logs and metrics."
keywords: openobserve operator troubleshooting, kubectl finalizers, webhook x509, EndpointRefused, ConfigNotPermitted, operator logs
---

# Troubleshoot the operator

Commands assume the operator runs in namespace `o2operator`. Object names depend on the install method:

| | Helm (release `o2-k8s-operator`) | Manifests and `deploy.sh` |
|---|---|---|
| Deployment | `o2-k8s-operator` | `openobserve-operator` |
| ConfigMap | `o2-k8s-operator-config` | `openobserve-operator-config` |
| Webhook configuration | `o2-k8s-operator-validating-webhook` | `openobserve-validating-webhook` |
| Webhook certificate Secret | `o2-k8s-operator-webhook-cert` | `openobserve-webhook-server-cert` |
| Pod label | `app.kubernetes.io/name=o2-k8s-operator` | `app=openobserve-operator` |

The examples use the Helm names. Use full resource names such as `alerts.openobserve.ai`: other operators may also define a resource called `alerts`. To list every kind the operator defines:

```bash
kubectl api-resources --api-group=openobserve.ai
```

## Read the status

Every resource reports a `Ready` condition. When a sync fails, its reason names the cause and its message is the error from OpenObserve.

```bash
kubectl -n o2operator get configs.openobserve.ai,alerts.openobserve.ai,functions.openobserve.ai
kubectl -n o2operator describe alerts.openobserve.ai my-alert
kubectl -n o2operator get alerts.openobserve.ai my-alert \
  -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}'
```

Every resource that is not Ready, across all kinds and namespaces:

```bash
for kind in $(kubectl api-resources --api-group=openobserve.ai -o name); do
  kubectl get "$kind" -A -o json | jq -r --arg k "$kind" \
    '.items[] | select(any(.status.conditions[]?; .type=="Ready" and .status=="False"))
     | "\($k) \(.metadata.namespace)/\(.metadata.name)"'
done
```

If `metadata.generation` is ahead of `status.observedGeneration`, the latest spec has not been synced yet; the `Ready` message says why.

## Common reasons

| Reason | Cause | Fix |
|--------|-------|-----|
| `EndpointRefused` | The `Config` endpoint is not in the allowlist, uses `http://` or `tlsVerify: false` without insecure endpoints allowed, or holds a user name or password | Add it to `config.allowedEndpoints` (`O2_ALLOWED_ENDPOINTS`), use `https://`, or move the credentials to `credentialsSecretRef`. See [Security](security.md#endpoint-allowlist) |
| `ConfigNotPermitted` | `configRef` points at a `Config` in another namespace that does not list this namespace in `spec.allowedNamespaces` | Add the namespace to the `Config`'s `allowedNamespaces` |
| `forbidden` (in the message) | The operator may not read Secrets in this namespace | Add the namespace to `rbac.secretNamespaces` |
| `SecretWriteForbidden` | A token kind needs to write its Secret and Secret writes are off | Set `rbac.secretsWrite=true` (or `deploy.sh --enable-secret-write`) |
| `EnterpriseRequired` | An Enterprise kind against an open source server | Use an Enterprise server or Cloud |
| `FeatureDisabled` | The feature is switched off on the Enterprise server | Turn the feature on in OpenObserve |
| `KindDisabled` | An opt-in kind is not turned on in the operator | `config.orgKinds` or `config.identityKinds`. See [Resources](o2-operator-features.md#opt-in-kinds) |
| `OrgWideNotAllowed` | The `Config` lacks the consent annotation | Add `openobserve.ai/org-wide-kinds: org` or `identity` to the `Config` |
| `UnresolvedCredentials` | The spec or a Secret still holds `REDACTED_BY_O2_EXPORT` from an `o2 export` | Put the real value in the spec or Secret |
| `StreamExists`, `FolderExists`, `SavedViewExists`, other `...Exists` | The object already exists in OpenObserve | Set `spec.adopt: true` to take it over, or choose another name |
| `AmbiguousName` | Several pipelines have the name and none is recorded | Remove the duplicates in OpenObserve |
| `LookupFailed` | Looking up an existing object failed (for example HTTP 503) | Retried automatically; check OpenObserve's health |
| `DuplicateSingleton` | A second org singleton for the same organization | Delete one; the older object wins |
| `AlertInUse`, `FolderNotEmpty` | A delete OpenObserve refuses while something still uses the object | Delete the dependants; retried every minute |
| `CrossNamespaceNotAllowed` | A `PrometheusRuleBinding` selects rules in other namespaces | Add its namespace to `config.promruleCrossNamespaceBindings` |

## The Config is not Ready

```bash
kubectl -n o2operator describe configs.openobserve.ai openobserve-account
```

- **`EndpointRefused`**: see the table above.
- **Secret problems**: the Secret must be in the `Config`'s namespace. With `key: token` it needs `username` and `token`; otherwise `username` and `password`. None of them may be empty. `key` must be `token`, `username`, `password` or empty.
- **`authentication failed: invalid credentials`**: OpenObserve answered 401 or 403 to `GET /api/organizations`. Check the credentials and, on OpenObserve Cloud, that the service account has a role.
- **Connection errors**: check the endpoint is reachable from the operator pod. For a private or self-signed CA, set `caBundleSecretRef`.

A failed `Config` is re-checked every 5 minutes. Editing it triggers a check sooner, at most once a minute.

## The webhook rejects a resource

The message names the problem. Common causes:

- **A dependency is missing.** Templates must exist before the destinations that use them, and destinations and functions before alerts and pipelines. Apply in that order, or apply again once the dependency is Ready.
- **`OpenObserveConfig ... is not ready`**: fix the `Config` first.
- **`Failed to connect to OpenObserve`**: alert, template and destination requests are validated against the live server and are rejected while it is unreachable.
- **`spec.name is the object's name in OpenObserve and cannot be changed`**: create a new resource with the new name and delete the old one.
- **`Stream '...' is already in use by pipeline '...'`**: OpenObserve allows one real-time pipeline per source stream.
- **`FUNCTION TEST FAILED`**: with `spec.test.enabled: true`, OpenObserve runs the function on `spec.test.events` and it must succeed.
- **`Alert template '...' does not exist in organization '...'`**: create the template first.
- **The alert's stream does not exist**: send the stream some data first, or change `streamName`.

Warnings (not rejections) printed by `kubectl apply` point at deprecated fields.

### Every request fails with `failed calling webhook`

- **`connect: connection refused` or `no endpoints available`**: the operator pods are not running or not yet behind the webhook Service. Right after an install this lasts a few seconds.
- **A TLS or `x509` error**: the webhook's `caBundle` does not match its certificate.
  - Helm: delete the certificate Secret and run `helm upgrade` to issue a new pair.
  - cert-manager: check that the `Certificate` is Ready.
  - `deploy.sh`: run it again without `--skip-certs`.

Right after upgrading the chart from 0.1.0, the certificate is replaced once and admission can fail for about a minute; retry. See [Installation](installation.md#upgrade-with-helm).

## A resource does not update in OpenObserve

- The operator pushes a resource when its spec changes and again every `RESYNC_INTERVAL_SECONDS` (10 minutes by default). Changing a label or annotation does not push it sooner.
- An alert or dashboard deleted from OpenObserve by hand is recreated at the next spec change or resync.
- A setting the spec leaves unset is never pushed: the server's value is kept.

## Rate limiting

`rate_limit_exceeded` responses (HTTP 429) are retried up to 5 times with backoff. If syncs still fail with 429, lower `config.rateLimit.rps` or the controller concurrency (`config.concurrency.*`) rather than raising them. See the operator's [Configuration guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/configuration.md#rate-limits-and-retries).

## A deletion is stuck

Deletion waits on a finalizer while the operator removes the object from OpenObserve. Some deletions are blocked on purpose:

| Deleting | Blocked while |
|----------|---------------|
| `Config` | alerts or pipelines reference it |
| `AlertTemplate` | a destination uses it |
| `Destination` | an alert or a pipeline uses it |
| `Function` | OpenObserve reports pipelines using it |
| `Folder` | the folder still holds objects (`FolderNotEmpty`, retried every minute) |
| `Stream` with `deletionPolicy: Delete` | OpenObserve refuses the delete (`DeleteFailed`, retried every minute) |
| `Alert` | a composite alert uses it, or an SLO measures it (`AlertInUse`, retried every minute) |
| Any resource whose `Config` is not Ready or no longer grants its namespace | the `Config` is fixed or the grant returns |
| An opt-in kind that was turned off (`KindDisabled`) | the kind is turned on again |

Delete the dependants first. If a resource stays in `Terminating`:

```bash
kubectl -n o2operator describe alerts.openobserve.ai my-alert
kubectl -n o2operator get alerts.openobserve.ai my-alert -o jsonpath='{.status.deletionRetryCount}'
kubectl -n o2operator logs deployment/o2-k8s-operator --tail=200 | grep my-alert
```

As a last resort, remove the finalizer. The object is then left in OpenObserve and must be deleted there by hand.

```bash
kubectl -n o2operator patch alerts.openobserve.ai my-alert \
  -p '{"metadata":{"finalizers":[]}}' --type=merge
```

### When the operator is gone

If the operator was removed but custom resources remain with finalizers, or the webhook blocks every change, remove the webhook configuration and then the finalizers on every kind. Objects in OpenObserve are not deleted.

```bash
kubectl delete validatingwebhookconfiguration o2-k8s-operator-validating-webhook

for kind in $(kubectl api-resources --api-group=openobserve.ai -o name); do
  kubectl get "$kind" -A -o custom-columns=NS:.metadata.namespace,NAME:.metadata.name --no-headers |
  while read -r ns name; do
    kubectl patch "$kind" "$name" -n "$ns" -p '{"metadata":{"finalizers":[]}}' --type=merge
  done
done
```

`./deploy.sh --uninstall` does this cleanup as part of removing a manifest install.

## The operator is not running

```bash
kubectl -n o2operator get pods -l app.kubernetes.io/name=o2-k8s-operator
kubectl -n o2operator describe pods -l app.kubernetes.io/name=o2-k8s-operator
kubectl -n o2operator logs deployment/o2-k8s-operator --previous
```

- **Pods stay in `ContainerCreating`**: the webhook certificate Secret does not exist. With cert-manager, check the `Certificate`; with the manifests, install cert-manager and `manifests/05-cert-manager.yaml`, or run `deploy.sh`.
- **`cannot read the kube-system namespace`**: the operator reads the `kube-system` namespace UID at start to identify the cluster. Grant that, or set `config.clusterName` (`CLUSTER_NAME`).
- **The operator stops at start naming `O2_ENABLE_ORG_KINDS` or `O2_ENABLE_IDENTITY_KINDS`**: the value lists a kind it does not know.
- **Image pull errors**: check `image.repository`, `image.tag` and `imagePullSecrets`.
- **`helm install` fails on a values error**: the chart's schema rejects unknown keys and wrong types; the message names the key.

## Logs

```bash
kubectl -n o2operator logs deployment/o2-k8s-operator -f
kubectl -n o2operator logs -l app.kubernetes.io/name=o2-k8s-operator --prefix --tail=200
```

Only the leader replica reconciles, so reconcile messages appear in one pod; webhook requests are served by any pod. At start the operator logs its version, git commit and build date.

Set the log level with `config.logLevel` (`O2OPERATOR_LOG_LEVEL`): `error`, `info` (default), `debug` (adds rate-limit retries) or `debug2` (adds every HTTP request the client sends).

## Metrics

Prometheus metrics are served on port 8080 at `/metrics` through the metrics Service (`o2-k8s-operator-metrics`, or `openobserve-operator-metrics` for the manifests). Besides the controller-runtime metrics such as `controller_runtime_reconcile_total` and `controller_runtime_reconcile_errors_total`, the operator exports `o2_operator_promrule_alerts`, `o2_operator_promrule_rule_failures`, `o2_operator_promrule_ready` and `o2_operator_promrule_sync_total`.

```bash
kubectl -n o2operator port-forward svc/o2-k8s-operator-metrics 8080:8080
curl -s localhost:8080/metrics | grep o2_operator
```

No `ServiceMonitor` is shipped; create one for the metrics Service, port `metrics`, if you use the Prometheus Operator.

## Report a problem

Open an issue at [openobserve/o2-k8s-operator](https://github.com/openobserve/o2-k8s-operator/issues) with the operator version (logged at start), the chart version if you used Helm, the OpenObserve version, the resource YAML with secrets removed, its status, and operator logs at `config.logLevel=debug`.
