---
title: Kubernetes Operator
metaTitle: OpenObserve Kubernetes Operator
description: "Manage OpenObserve alerts, dashboards, pipelines, functions and more as Kubernetes resources for GitOps. Works with open source, Enterprise and Cloud."
keywords: openobserve, kubernetes operator, observability as code, gitops, argo cd, flux, openobserve crd, helm
---

# OpenObserve Kubernetes Operator

The OpenObserve Kubernetes operator manages OpenObserve configuration as Kubernetes custom resources. You declare alerts, alert templates, destinations, functions, pipelines, dashboards, folders, streams and other objects in YAML, and the operator creates them in OpenObserve and keeps them in sync. It also turns Prometheus Operator `PrometheusRule` objects into OpenObserve alerts. Use it for GitOps with Argo CD or Flux.

The operator manages configuration only. It does not install OpenObserve.

- Source and reference docs: [openobserve/o2-k8s-operator](https://github.com/openobserve/o2-k8s-operator) (Apache License 2.0)
- Helm chart: [o2-k8s-operator chart](https://github.com/openobserve/openobserve-helm-chart/blob/main/charts/o2-k8s-operator/README.md) in openobserve/openobserve-helm-chart
- To manage the same objects from a terminal or a CI job, use the [o2 CLI](../o2-cli/o2-cli.md). It reads the same YAML.

## Editions

The operator works with OpenObserve open source, OpenObserve Enterprise and OpenObserve Cloud.

Most kinds work on every edition. These need an Enterprise server (or Cloud): `AnomalyAlert`, `Downtime`, `RegexPattern`, `StreamPatternAssociation`, `OncallTeam`, `OncallOwnershipRule`, `IncidentIntegration`, `StatusPageDomain`, and the org-wide kinds `AlertCalibrationConfig`, `FleetSettings`, `OncallRoutingConfig`, `FleetConfig`, `Fleet` and `FleetToken`. `OpenObserveRole` and `OpenObserveGroup` need Enterprise with OpenFGA. `StatusPage` and `StatusPageDomain` need operator v2.1.0 or later and OpenObserve v1.1.0 or later with synthetics switched on; pipeline destinations (a `Destination` with `destinationTypeName`) need Enterprise or Cloud.

Against an open source server, an Enterprise kind reports `Ready=False` with reason `EnterpriseRequired` and writes nothing. On an Enterprise server with the feature switched off, the reason is `FeatureDisabled`. See [Resources](o2-operator-features.md) for every kind.

## Requirements

| Tool | Version |
|------|---------|
| Kubernetes | 1.28 or later |
| Helm | 3.8 or later |
| OpenObserve | 0.14 or later |
| cert-manager | Only with `webhook.certManager.enabled=true` or the release `install.yaml` |
| Prometheus Operator `PrometheusRule` CRD | Only for `PrometheusRuleBinding` |

## How it works

1. **A `Config` connects to OpenObserve.** It names the endpoint, the organization and a Secret in its own namespace that holds the credentials. Every other resource points at a `Config` with `spec.configRef`.
2. **An admission webhook validates resources** before Kubernetes stores them. For many kinds it also checks against the live server, for example that a referenced template exists.
3. **The operator reconciles.** It pushes a resource to OpenObserve when it is created and whenever its spec changes. Each resource reports a `Ready` condition; when a sync fails, its message is the error from OpenObserve.
4. **Drift is corrected.** Every synced object is written again every `RESYNC_INTERVAL_SECONDS` (10 minutes by default), which undoes changes made in the UI or the API to the fields the spec sets. Settings the spec leaves unset keep the server's value.
5. **Existing objects can be adopted.** An alert or dashboard with the same name in the target folder is adopted on create instead of duplicated. Several other kinds take over an existing object only when you set `spec.adopt: true`.
6. **Finalizers clean up.** Deleting a resource deletes the object it created in OpenObserve. A finalizer holds the Kubernetes resource while the operator does this. Some kinds behave differently on delete; for example, a `Stream` keeps its data unless `spec.deletionPolicy` is `Delete`.

Credentials are sent only to endpoints a cluster admin allowed. See [Security](security.md).

## Quick start

### 1. Install the operator

```bash
helm repo add openobserve https://charts.openobserve.ai
helm install o2-k8s-operator openobserve/o2-k8s-operator \
  --namespace o2operator --create-namespace \
  --set 'config.allowedEndpoints={https://openobserve.example.com}'
kubectl -n o2operator rollout status deployment/o2-k8s-operator
```

`config.allowedEndpoints` lists the OpenObserve URLs a `Config` may point at. It is required: until a `Config`'s endpoint matches it, the `Config` is refused with reason `EndpointRefused` and no credentials are read or sent. An in-cluster OpenObserve over plain HTTP also needs `--set config.allowInsecureEndpoints=true`.

See [Installation](installation.md) for the other values and install methods.

### 2. Connect a Config

Create a Secret with the credentials and a `Config` that uses it. A service account uses `key: token` and a Secret with `username` and `token`. A user account uses `key: password` and a Secret with `username` and `password`.

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: o2-service-account
  namespace: o2operator
type: Opaque
stringData:
  username: operator-bot@example.com
  token: <service-account-token>
---
apiVersion: openobserve.ai/v1alpha1
kind: Config
metadata:
  name: openobserve-account
  namespace: o2operator
spec:
  endpoint: https://openobserve.example.com
  organization: default
  credentialsSecretRef:
    name: o2-service-account
    key: token
  tlsVerify: true
```

```bash
kubectl apply -f config.yaml
kubectl -n o2operator get configs.openobserve.ai
```

Wait until `READY` is `True`. If it is not, `kubectl describe` shows why; see [Troubleshooting](o2-operator-troubleshoot.md#the-config-is-not-ready).

:::note[OpenObserve Cloud]
Cloud uses single sign-on, so use a service account: endpoint `https://api.openobserve.ai`, the organization identifier, the service account email as `username` and its token with `key: token`. The service account needs a role that grants access to the objects you manage; without one every call returns HTTP 403.
:::

### 3. Create a resource

A VRL function is a small first resource:

```yaml
apiVersion: openobserve.ai/v1alpha1
kind: Function
metadata:
  name: basic-transformation
  namespace: o2operator
spec:
  configRef:
    name: openobserve-account
  name: basic_transformation
  function: |
    .processed_at = now()
    .environment = "production"
    .
```

```bash
kubectl apply -f function.yaml
kubectl -n o2operator get functions.openobserve.ai
kubectl -n o2operator describe functions.openobserve.ai basic-transformation
```

Use full resource names such as `functions.openobserve.ai` and `alerts.openobserve.ai`: other operators may define resources with the same plural names.

The [examples](https://github.com/openobserve/o2-k8s-operator/tree/main/examples) directory has a file for every kind and variant, and the operator's end-to-end tests apply them against a live OpenObserve.

### Apply order

Resources are checked against OpenObserve when they are created or updated, so apply what an object refers to first: the `Config` and its Secret, then alert templates, then destinations and functions, then alerts and pipelines. A resource whose dependency does not exist yet is rejected; apply it again once the dependency is `Ready`.

## Next steps

- [Installation](installation.md): Helm values, the release `install.yaml`, `deploy.sh`, upgrading and uninstalling
- [Resources](o2-operator-features.md): every kind, opt-in kinds, adoption and deletion
- [Security](security.md): endpoint allowlist, namespaces, Secret access and production hardening
- [Troubleshooting](o2-operator-troubleshoot.md): conditions, webhook errors and stuck deletions
- [Support matrix](../support-matrix.md): what the Terraform provider, this operator and the o2 CLI each manage
- Operator guides on GitHub: [Getting started](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/getting-started.md), [Alerts](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/alerts.md), [Dashboards](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/dashboards.md), [Pipelines](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/pipelines.md), [Prometheus rules](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/prometheus-rules.md) and [Configuration](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/configuration.md)
