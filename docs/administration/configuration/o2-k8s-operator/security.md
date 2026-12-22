---
title: Security
metaTitle: OpenObserve Kubernetes Operator Security
description: "Secure the OpenObserve Kubernetes operator: endpoint allowlist, TLS, namespace grants, RBAC and Secret access, and production hardening values."
keywords: openobserve operator security, O2_ALLOWED_ENDPOINTS, allowedNamespaces, operator rbac, secret access, production hardening, values-production.yaml
---

# Operator security

A `Config` decides where the credentials Secret in its namespace is sent. The operator's defaults are built around that: credentials go only to endpoints an administrator approved, over TLS, from the `Config`'s own namespace.

Object names on this page follow the Helm chart with release `o2-k8s-operator`. The manifest install uses `openobserve-operator` and the ConfigMap `openobserve-operator-config`.

## Endpoint allowlist

The allowlist is required. Set the OpenObserve URLs your cluster may use:

| Install | Setting |
|---------|---------|
| Helm | `--set 'config.allowedEndpoints={https://openobserve.example.com,https://openobserve.openobserve.svc:5080}'` |
| Manifests | `O2_ALLOWED_ENDPOINTS: "https://openobserve.example.com,https://openobserve.openobserve.svc:5080"` in the ConfigMap, or `deploy.sh --allowed-endpoints` |

Each entry is a URL prefix: scheme, host and port must match exactly, and the path is a prefix. Any other endpoint is rejected by the webhook and refused by the controller (`Ready=False`, reason `EndpointRefused`) before the Secret is read. While the list is empty, which is the default, every `Config` is refused.

`config.allowAnyEndpoint=true` (`O2_ALLOW_ANY_ENDPOINT=true`) accepts any endpoint instead. Anyone who can write a `Config` can then send their namespace's credentials anywhere, so avoid it on shared clusters.

## No credentials in the endpoint

From operator v2.1.0, a `Config` endpoint cannot hold a user name or password. The `Config` CRD (`spec.endpoint` pattern) and the webhook refuse a URL such as `https://user:pass@openobserve.example.com`, because the endpoint is stored in every resource's `status.endpoint` and shown in conditions, events and logs. Put the credentials in the Secret named by `credentialsSecretRef`.

A `Config` created before the upgrade with such an endpoint reports `Ready=False` with reason `EndpointRefused`, and nothing that uses it syncs until the credentials move to `credentialsSecretRef`. Every endpoint the operator stores or prints drops the user name and password, and refusals do not repeat the endpoint as given.

## TLS and insecure endpoints

`http://` endpoints and `tlsVerify: false` are refused unless the operator runs with `config.allowInsecureEndpoints=true` (`O2_ALLOW_INSECURE_ENDPOINTS=true`). Keep that off in production.

For an OpenObserve behind a private or self-signed CA, put the PEM bundle in a Secret next to the `Config` and reference it:

```yaml
spec:
  endpoint: https://openobserve.internal.example.com
  caBundleSecretRef:
    name: openobserve-ca
    key: ca.crt        # optional, default ca.crt
```

Redirects are not followed: a 3xx answer from OpenObserve fails the request instead of forwarding the credentials. Set the endpoint to the final URL. Response bodies are capped at `O2_MAX_RESPONSE_BYTES` (64 MiB by default).

## Who may write a Config

Anyone who can create or edit `Config`s in a namespace can use that namespace's OpenObserve credentials against any allowed endpoint. Grant `create` and `update` on `configs.openobserve.ai` only to the people who may use those credentials.

## Namespaces

A resource may use only a `Config` in its own namespace. To share one, its owner lists the other namespaces in `spec.allowedNamespaces` (`"*"` for every namespace):

```yaml
apiVersion: openobserve.ai/v1alpha1
kind: Config
metadata:
  name: openobserve-account
  namespace: platform
spec:
  endpoint: https://openobserve.example.com
  organization: default
  credentialsSecretRef:
    name: o2-service-account
    key: token
  allowedNamespaces:
    - team-a
    - team-b
```

A resource whose `configRef` is not granted is rejected by the webhook, and the controller reports `Ready=False` with reason `ConfigNotPermitted` without calling OpenObserve. If a grant is removed after a resource was synced, deleting that resource waits on its finalizer until the grant returns, so the OpenObserve object is not orphaned.

The credentials Secret and the CA Secret are always read from the `Config`'s own namespace.

`PrometheusRuleBinding`s read rules only from their own namespace unless their namespace is listed in `config.promruleCrossNamespaceBindings` (`O2_PROMRULE_CROSS_NAMESPACE_BINDINGS`, `*` for all). A binding outside the list that selects other namespaces stops syncing with `CrossNamespaceNotAllowed`; the alerts it already created are kept.

## RBAC

The operator's ClusterRole grants only what it calls:

- `get`, `list`, `watch`, `update` on the `openobserve.ai` kinds, and `update` on their `status` and `finalizers`
- `get` on the `kube-system` namespace (cluster identity) and `list` on namespaces (`PrometheusRuleBinding` namespace selectors)
- `get`, `list`, `watch` on `PrometheusRule`s, which are never written
- `create`, `patch` on events

Leader election uses a Role limited to `leases` in the operator's namespace.

## Secret access

### Reading Secrets

Secrets are read by name (`get` only; never listed, watched or cached) through their own role, so the grant can be narrowed. By default the operator may read Secrets in every namespace. To limit it:

```bash
helm upgrade o2-k8s-operator openobserve/o2-k8s-operator -n o2operator --reuse-values \
  --set rbac.secretsClusterWide=false --set 'rbac.secretNamespaces={team-a,team-b}'
```

With `rbac.secretsClusterWide=false`, each namespace in `rbac.secretNamespaces` gets a Role and RoleBinding `<fullname>-secrets` with `get` on Secrets, and nothing is granted cluster-wide. List every namespace whose Secrets the operator reads:

- each namespace that holds a `Config` (credentials and `caBundleSecretRef` Secrets)
- each namespace whose resources name a Secret of their own, including namespaces that use a `Config` shared through `allowedNamespaces`: `Synthetic` `auth.secretRef` (and its cookie and variable Secrets), `OncallTeam` `emailFrom`, `StatusPage` `passwordSecretRef`, and the `tokenSecretRef` of `IngestionToken`, `OpenObserveServiceAccount`, `IncidentIntegration` and `FleetToken`

A resource in a namespace without access goes `Ready=False` with a `forbidden` error until the namespace is added.

For the manifest install, delete the ClusterRoleBinding `openobserve-operator-secrets` and bind the ClusterRole `openobserve-operator-secrets` with a RoleBinding in each namespace instead. Re-applying `install.yaml` or running `deploy.sh` creates the ClusterRoleBinding again, so delete it after each upgrade. The YAML is in the operator's [Security guide](https://github.com/openobserve/o2-k8s-operator/blob/main/docs/guides/security.md#hardened-secret-access).

### Writing Secrets

The operator writes no Secrets unless you opt in. Only the kinds that store a token they receive need it:

| Kind | Needs Secret writes |
|------|---------------------|
| `FleetToken` | Always; the Secret is the only copy of the token |
| `IngestionToken`, `OpenObserveServiceAccount`, `IncidentIntegration` | When `tokenSecretRef` is set |

- **Helm:** `rbac.secretsWrite=true`. The grant is cluster-wide with `rbac.secretsClusterWide=true`, otherwise a Role and RoleBinding in each namespace of `rbac.secretNamespaces`.
- **Manifests:** `deploy.sh --enable-secret-write`, or apply `manifests/06-secrets-write.yaml` (it is not part of `install.yaml`).

The operator writes only Secrets it created and owns (`SecretNotOwned` otherwise). Without the grant, these resources report `Ready=False` with reason `SecretWriteForbidden` and create nothing in OpenObserve: the operator checks the write with a dry run first, so no token is issued that could not be stored.

## Credentials

- Use a service account (`key: token`) with the narrowest role that covers the objects you manage, rather than a user password.
- The Secret can come from any tool that writes Kubernetes Secrets, such as External Secrets Operator or Sealed Secrets. Rotate a credential by updating the Secret.
- A credentials Secret with an empty `username`, `password` or `token` is refused at admission, and an existing `Config` that uses one reports `Ready=False` naming the Secret and key. The resources that use it send nothing.
- Tokens the operator issues are written only to Secrets, never to status, events or logs.
- A `StatusPage` password is read only from a Secret labelled `openobserve.ai/status-page-password: "true"`, so a page cannot publish another Secret, such as a `Config`'s credentials, as its password; any other Secret is refused with `SecretError`. The status records only the Secret's `uid`, `resourceVersion` and key, and status page errors keep only the HTTP status and fixed text, never the reply. See [Resources: Status pages](o2-operator-features.md#status-pages).

### Exported placeholders are refused

`o2 export` from the [o2 CLI](../o2-cli/working-with-files.md) replaces credentials it recognises with `REDACTED_BY_O2_EXPORT`. `o2 apply` fills them in from the server, but the operator cannot. So:

- The webhook refuses a spec that still holds `REDACTED_BY_O2_EXPORT`, naming each field, and the controller reports `Ready=False` with reason `UnresolvedCredentials` without calling OpenObserve.
- A Secret that holds the placeholder is never sent either. `Synthetic` and `OncallTeam` credentials, and a `Config` whose credentials Secret holds it, report `UnresolvedCredentials` naming the field, Secret and key, never the value.

Replace every placeholder with the real value, or a Secret reference, before you apply an exported file with `kubectl`.

## Production hardening

| Setting | Helm value | Manifests |
|---------|------------|-----------|
| Secret read only where it is needed | `rbac.secretsClusterWide=false`, `rbac.secretNamespaces=[team-a, team-b]` | RoleBinding per namespace in place of the ClusterRoleBinding `openobserve-operator-secrets` |
| No Secret writes | `rbac.secretsWrite=false` (default) | Do not apply `06-secrets-write.yaml` |
| Endpoint allowlist | `config.allowedEndpoints=[https://openobserve.example.com]` | `O2_ALLOWED_ENDPOINTS` |
| No endpoint outside it | `config.allowAnyEndpoint=false` (default) | `O2_ALLOW_ANY_ENDPOINT: "false"` |
| TLS with verification | `config.allowInsecureEndpoints=false` (default) | `O2_ALLOW_INSECURE_ENDPOINTS: "false"` |
| Org-wide kinds off | `config.identityKinds=[]`, `config.orgKinds=[]` (default) | `O2_ENABLE_IDENTITY_KINDS: ""`, `O2_ENABLE_ORG_KINDS: ""` |
| Bounded resources | `resources` requests and limits (default) | `resources` in `03-deployment.yaml` |

The chart ships these settings as `values-production.yaml`. Copy it, replace the example endpoints and namespaces, and install with `-f`:

```bash
helm pull openobserve/o2-k8s-operator --untar
cp o2-k8s-operator/values-production.yaml my-values.yaml   # edit endpoints and namespaces
helm install o2-k8s-operator openobserve/o2-k8s-operator \
  --namespace o2operator --create-namespace -f my-values.yaml
```

You can also pin the image by digest (`image.digest`) once you have verified it.

## Verifying releases

The operator's [SECURITY.md](https://github.com/openobserve/o2-k8s-operator/blob/main/SECURITY.md) shows how to verify the operator image and the release `install.yaml` and `crds.yaml` against their GitHub build provenance (`gh attestation verify`), how to pin the chart version and the image digest, and how to report a vulnerability.
