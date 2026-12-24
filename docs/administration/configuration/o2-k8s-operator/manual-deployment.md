---
title: Manual Deployment
metaTitle: Install the OpenObserve Operator from Manifests
description: "Install the OpenObserve Kubernetes operator with kubectl from the release install.yaml or the numbered manifests, with or without cert-manager."
---

# Install from manifests

:::warning[To be deprecated]
The plain-manifest install keeps working in v2 and will be deprecated in a future release. [Helm](installation.md#helm) is the recommended install, and [Installation](installation.md#moving-from-the-manifests-to-helm) explains how to move an existing install to it.
:::

There are two ways to install with `kubectl` alone:

- **The release `install.yaml`** (simplest). It needs cert-manager for the webhook certificate.
- **The numbered files in `manifests/`**, applied one by one. Use this to change a file before applying it, or to supply your own webhook certificate without cert-manager.

To install without cert-manager and without generating the certificate yourself, use [`deploy.sh`](deploy-script.md).

## Release install.yaml

Each operator release attaches `install.yaml` (everything except the optional Secret-write binding) and `crds.yaml` (CRDs only), with the operator image set to that release's tag. Install [cert-manager](https://cert-manager.io) first, then:

```bash
kubectl apply -f https://github.com/openobserve/o2-k8s-operator/releases/download/v2.2.0/install.yaml
kubectl -n o2operator patch configmap openobserve-operator-config --type merge \
  -p '{"data":{"O2_ALLOWED_ENDPOINTS":"https://openobserve.example.com"}}'
kubectl -n o2operator rollout restart deployment/openobserve-operator
```

The patch sets the [endpoint allowlist](security.md#endpoint-allowlist); without it every `Config` is refused. Re-applying `install.yaml`, for example to upgrade, resets the ConfigMap, so run the patch again afterwards.

cert-manager issues the serving certificate into the Secret `openobserve-webhook-server-cert`, and its CA injector fills the webhook's `caBundle`.

## Numbered manifests

Clone the repository at the release you want (`git clone https://github.com/openobserve/o2-k8s-operator`, then `git checkout v2.2.0`). The files in `manifests/` are the sources; `crds.yaml` and `install.yaml` there are generated from them.

| File | Contents |
|------|----------|
| `00-namespace.yaml` | Namespace `o2operator` |
| `01-o2*.crd.yaml`, or `crds.yaml` | One CRD per kind, or all of them in one file |
| `02-rbac.yaml` | ServiceAccount, ClusterRole and ClusterRoleBinding `openobserve-operator`; the Secret-read ClusterRole, bound cluster-wide; the Secret-write ClusterRole, unbound |
| `02-configmap.yaml` | ConfigMap `openobserve-operator-config` with the operator's settings |
| `03-deployment.yaml` | Deployment (2 replicas, leader election), PodDisruptionBudget, metrics Service and webhook Service |
| `04-webhook.yaml` | `ValidatingWebhookConfiguration` `openobserve-validating-webhook` |
| `05-cert-manager.yaml` | cert-manager `Issuer` and `Certificate` for the webhook serving certificate |
| `06-secrets-write.yaml` | Optional: binds the Secret-write ClusterRole for the token kinds |

Set `O2_ALLOWED_ENDPOINTS` in `02-configmap.yaml`, then apply in this order:

```bash
kubectl apply -f manifests/00-namespace.yaml
kubectl apply -f manifests/crds.yaml
kubectl apply -f manifests/02-rbac.yaml
kubectl apply -f manifests/02-configmap.yaml
kubectl apply -f manifests/05-cert-manager.yaml   # with cert-manager; see below otherwise
kubectl apply -f manifests/03-deployment.yaml
kubectl apply -f manifests/04-webhook.yaml
```

`manifests/03-deployment.yaml` uses `ghcr.io/openobserve/o2-k8s-operator:latest`. Change the `image:` line to pin a release, for example `ghcr.io/openobserve/o2-k8s-operator:v2.2.0`.

### Without cert-manager

The pods need the TLS Secret `openobserve-webhook-server-cert`, and every `caBundle` in `04-webhook.yaml` needs the CA that signed it. Instead of `05-cert-manager.yaml`:

```bash
dir=$(mktemp -d)
openssl genrsa -out "$dir/ca.key" 2048
openssl req -new -x509 -key "$dir/ca.key" -out "$dir/ca.crt" -days 3650 -subj "/CN=openobserve-webhook-ca"
openssl genrsa -out "$dir/tls.key" 2048
cat > "$dir/csr.conf" <<EOF
[req]
distinguished_name = dn
req_extensions = v3_req
[dn]
[v3_req]
subjectAltName = DNS:openobserve-webhook-service.o2operator.svc,DNS:openobserve-webhook-service.o2operator.svc.cluster.local
EOF
openssl req -new -key "$dir/tls.key" -out "$dir/server.csr" \
  -subj "/CN=openobserve-webhook-service.o2operator.svc" -config "$dir/csr.conf"
openssl x509 -req -in "$dir/server.csr" -CA "$dir/ca.crt" -CAkey "$dir/ca.key" -CAcreateserial \
  -out "$dir/tls.crt" -days 3650 -extensions v3_req -extfile "$dir/csr.conf"

kubectl -n o2operator create secret tls openobserve-webhook-server-cert \
  --cert="$dir/tls.crt" --key="$dir/tls.key"

# Put this value in every caBundle field of 04-webhook.yaml before applying it
base64 < "$dir/ca.crt" | tr -d '\n'
```

## Verify

```bash
kubectl -n o2operator rollout status deployment/openobserve-operator
kubectl get crds | grep openobserve.ai
kubectl get validatingwebhookconfiguration openobserve-validating-webhook
kubectl -n o2operator logs deployment/openobserve-operator
```

## Upgrade

- **Release `install.yaml`**: apply the new release's `install.yaml`, then set `O2_ALLOWED_ENDPOINTS` again.
- **Numbered manifests**: apply `manifests/crds.yaml` from the new version first, then the rest.

Both re-create the ClusterRoleBinding `openobserve-operator-secrets`. If you narrowed Secret access with per-namespace RoleBindings, delete it again; see [Security](security.md#reading-secrets).

## Uninstall

Delete the custom resources first, while the operator is still running, as in [Uninstalling](installation.md#uninstalling). Then:

```bash
# release install.yaml
kubectl delete -f https://github.com/openobserve/o2-k8s-operator/releases/download/v2.2.0/install.yaml

# numbered manifests
kubectl delete -f manifests/04-webhook.yaml -f manifests/03-deployment.yaml \
  -f manifests/02-configmap.yaml -f manifests/02-rbac.yaml
kubectl delete -f manifests/05-cert-manager.yaml --ignore-not-found
kubectl delete -f manifests/crds.yaml
kubectl delete -f manifests/00-namespace.yaml
```

Deleting the CRDs deletes every remaining custom resource. To move to Helm instead, keep the CRDs and follow [Moving from the manifests to Helm](installation.md#moving-from-the-manifests-to-helm).
