---
title: Deployment Script
metaTitle: Install the OpenObserve Operator with deploy.sh
description: "Install, upgrade and uninstall the OpenObserve Kubernetes operator with deploy.sh, which generates the webhook certificate without cert-manager."
---

# Install with deploy.sh

:::warning[To be deprecated]
`deploy.sh` is part of the plain-manifest install, which keeps working in v2 and will be deprecated in a future release. [Helm](installation.md#helm) is the recommended install, and [Installation](installation.md#moving-from-the-manifests-to-helm) explains how to move an existing install to it. `deploy.sh` prints a notice when it runs.
:::

`deploy.sh` installs the operator from the numbered files in `manifests/` without cert-manager: it generates a self-signed CA and webhook certificate itself. It copies the manifests to a temporary directory and edits only that copy, so your checkout is never changed.

Run it from the repository root, with `kubectl` pointing at the cluster and `openssl` installed:

```bash
git clone https://github.com/openobserve/o2-k8s-operator
cd o2-k8s-operator
./deploy.sh --allowed-endpoints https://openobserve.example.com
```

## Options

| Option | Default | Effect |
|--------|---------|--------|
| `--allowed-endpoints "<url>,<url>"` | The value already in the cluster, else empty | Writes `O2_ALLOWED_ENDPOINTS`. Required on a first install: with no allowlist every `Config` is refused |
| `--allow-insecure-endpoints` | The value already in the cluster, else off | Writes `O2_ALLOW_INSECURE_ENDPOINTS=true`, which allows `http://` endpoints and `tlsVerify: false` |
| `--enable-secret-write` | Off | Applies `manifests/06-secrets-write.yaml`, which binds `create` and `update` on Secrets. Needed by the kinds that store a token in a Secret, such as `IncidentIntegration` |
| `--image <repo>` | The image in `manifests/03-deployment.yaml` (`ghcr.io/openobserve/o2-k8s-operator:latest`) | Sets the operator image to `<repo>:<tag>` |
| `--tag <tag>` | `latest` | Image tag; used only together with `--image` |
| `--image-pull-policy <policy>` | From the manifest | `Always`, `IfNotPresent` or `Never` |
| `--namespace <name>` | `o2operator` | Namespace for the operator and its resources |
| `--skip-certs` | Off | Do not generate the certificate or its Secret; see below |
| `--dry-run` | Off | Runs every `kubectl apply` with `--dry-run=client`; no certificates are generated. Refused together with `--uninstall` |
| `--uninstall` | Off | Removes the operator; see [Uninstall](#uninstall) |
| `-h`, `--help` | | Prints usage |

To pin a release image, for example: `./deploy.sh --image ghcr.io/openobserve/o2-k8s-operator --tag v2.3.0 --allowed-endpoints https://openobserve.example.com`.

## What it does

1. Applies the namespace and the CRDs, and waits for the CRDs to be established.
2. Applies RBAC and the `openobserve-operator-config` ConfigMap with the endpoint options above. Without them the values already in the cluster are kept, so a re-deploy does not reset the allowlist. When the ConfigMap changes, the operator is restarted to pick it up.
3. Unless `--skip-certs` or `--dry-run` is given, generates a CA and a serving certificate (valid for 10 years) for `openobserve-webhook-service.<namespace>.svc`, stores it in the Secret `openobserve-webhook-server-cert`, and writes the CA into every `caBundle`.
4. Applies the webhook configuration and the Deployment, then waits up to 120 seconds for the rollout.

`--skip-certs` still applies `04-webhook.yaml`, whose `caBundle` is a placeholder. Use it only when cert-manager manages the certificate: apply `manifests/05-cert-manager.yaml` yourself, and cert-manager's CA injector fills `caBundle`. That file names the `o2operator` namespace, so this combination works only in the default namespace.

## Upgrade

Running the script again regenerates the certificate and re-applies every manifest, so it also upgrades. Check out the new version first, and pass `--image` and `--tag` if you pin the image:

```bash
git fetch --tags && git checkout v2.3.0
./deploy.sh --image ghcr.io/openobserve/o2-k8s-operator --tag v2.3.0
```

Re-running `deploy.sh` also re-creates the cluster-wide ClusterRoleBinding `openobserve-operator-secrets`. If you replaced it with per-namespace RoleBindings, delete it again; see [Security](security.md#reading-secrets).

## Uninstall

```bash
./deploy.sh --uninstall                       # add --namespace <name> if you used one
```

Uninstall deletes the webhook configuration, scales the operator to zero, clears finalizers on resources being deleted, and deletes the Deployment, ConfigMap and RBAC, every custom resource, the CRDs and the namespace. With `--namespace`, every manifest it deletes is rewritten for that namespace.

:::warning
Because the operator is stopped first, the objects the custom resources created stay in OpenObserve. To remove those too, delete the custom resources while the operator is still running, as in [Uninstalling](installation.md#uninstalling), and run `--uninstall` afterwards.
:::

Uninstall has no preview mode: every step deletes or patches, so `--uninstall --dry-run` is refused.

To move to Helm, do **not** use `--uninstall`: it deletes the CRDs and every custom resource. Follow [Moving from the manifests to Helm](installation.md#moving-from-the-manifests-to-helm) instead.
