---
title: Supercluster Setup
metaTitle: Set Up a Supercluster for Federated Search
description: Connect OpenObserve Enterprise clusters in different regions into a supercluster on Kubernetes, so that federated search can query all of them.
---

# Set up a supercluster for federated search

A supercluster joins two or more OpenObserve Enterprise clusters, usually one per region, so that a search started in any of them can read the data of all of them. This is [federated search](../user-guide/data-exploration/federated-search/index.md).

Each cluster keeps the data it ingests in its own object storage. Organizations, users, stream schemas, dashboards, alerts and other configuration are copied to every cluster, so you manage them once.

This guide connects clusters that run on Kubernetes with the official Helm chart. It uses two clusters as the example: `us1` in region `us-east-1` and `eu1` in region `eu-west-1`. For more clusters, repeat each per-cluster step.

:::note[Availability]
Supercluster and federated search are available in the Enterprise edition only.
:::

## How the clusters connect

Each member is a complete high-availability (HA) cluster with its own object storage, PostgreSQL and NATS. Three network links join them:

| Link | Port | What it carries |
|---|---|---|
| NATS gateway | TCP 7222, between the NATS servers of every pair of clusters | Joins each cluster's NATS into one NATS super cluster. Clusters register there and publish configuration changes. The compactors of each cluster write those changes into their own PostgreSQL. |
| Querier gRPC | TCP 5081, into every cluster | A federated search sends the query to the queriers of each selected cluster. Each cluster searches its own data and returns its results to the cluster where the search started. |
| OpenFGA | TCP 8080, into the one cluster that runs OpenFGA | Role-based access control (RBAC) permissions are not copied between clusters, so every cluster checks them against one shared OpenFGA. |

What stays in each cluster:

- Ingested logs, metrics and traces, and the list of files that holds them.
- The Enterprise license.

One cluster runs the scheduled jobs, such as alerts and reports, for the whole supercluster. The first cluster to start its scheduler with supercluster mode on claims this role. Schedulers in the other clusters do not run these jobs.

## Where OpenFGA and Dex run

OpenObserve copies users, organization memberships and passwords between clusters, so a user can sign in to any cluster. It does not copy RBAC permissions, and it does not copy sign-ins: signing in to the `us1` UI does not sign you in to `eu1`.

**OpenFGA: one for the whole supercluster.** OpenFGA holds the roles, groups and permissions of RBAC, including each user's role in each organization and the owner of each object. Every cluster must use the same OpenFGA server and store. This guide runs it in `us1`.

- If each cluster had its own OpenFGA, a user added or a role granted in one cluster would have no permissions in the others, and only the root user could work there.
- Turn RBAC on in every cluster or in none. A cluster with RBAC off allows every request, and its users can read the data of every cluster through federated search: the cluster where a search starts checks the user's permissions, and the other clusters do not check them again.

**Dex: one shared Dex, or one in every cluster.** If your users sign in with single sign-on (SSO) through Dex, either works:

| | One shared Dex | One Dex in every cluster |
|---|---|---|
| Runs in | One cluster, usually the one that runs OpenFGA | Every cluster |
| Setup | Register the redirect URL of every cluster with the one Dex client. | Give every Dex the same connectors, and set the same `O2_DEX_CONNECTOR_POLICY` in every cluster. |
| When the Dex cluster is down | No cluster accepts SSO sign-ins. Users already signed in with SSO lose access when their Dex token expires, after 10 minutes with the chart's default `expiry.idTokens`. Sign-ins with a password keep working. | The other clusters keep accepting SSO sign-ins. |
| Traffic to the Dex cluster | Sign-ins, token refreshes and a fetch of Dex's signing keys every few minutes. Checking the token of each request stays in the cluster. | None |

We recommend one shared Dex in the cluster that runs OpenFGA. A Dex in every cluster keeps SSO sign-in available when that cluster is down, but the other clusters then already refuse most permission checks, as described in [Before you begin](#before-you-begin). [Set up single sign-on](#set-up-single-sign-on) covers both.

## Before you begin

You need:

- **Two or more Kubernetes clusters**, each ready for an OpenObserve Enterprise HA install as described in [HA deployment](../administration/deployment/ha-deployment.md), [Amazon EKS](amazon-eks.md), [Azure AKS](azure-aks.md) or [Google GKE](google-gke.md). Each cluster needs its own object storage bucket or prefix, its own PostgreSQL and the NATS that the chart installs.
- **A private network between the clusters**, such as VPC peering, a transit gateway, a VPN or a private link. Every cluster must reach every other cluster on TCP 7222 and 5081, and reach the OpenFGA cluster on TCP 8080. OpenObserve does not encrypt the gRPC link and the NATS gateway in this setup. Never expose these ports to the internet.
- **A plan for the OpenFGA cluster.** With RBAC, every permission check in the other clusters crosses the network to the cluster that runs OpenFGA. If that cluster or the link is down, checks that need OpenFGA fail in the other clusters. Only permissions that a user's role grants on its own survive, and only for roles listed in `O2_OPENFGA_OFFLINE_ACCESS_ROLES` (default `admin,editor,root`). A search that reads several streams checks them one after another, so place OpenFGA in the cluster that serves most users with RBAC roles, on reliable links to the others.
- **The same OpenObserve version and Helm chart version** in every cluster.
- **New clusters.** Configuration that exists in a cluster before it joins is not copied to the others. Only changes made after supercluster mode is on are copied. Do not create organizations, users or dashboards until [Step 5](#step-5-turn-on-supercluster-mode) is done in every cluster.
- `kubectl` and `helm`, with a kubeconfig context for each cluster. The commands below use the contexts `us1` and `eu1`, the Helm release `o2` and the namespace `openobserve`. With another release name, the workload names change; for example, `o2-nats-0` becomes `<release>-nats-0`.

Each cluster loads its own license. See [License and pricing](license-and-pricing.md).

Status page custom domains cannot be used in a supercluster: the chart refuses `statusPageDomains.enabled` together with supercluster mode.

## Step 1: Choose names and create the shared secrets

Pick these values for each cluster:

| Setting | `us1` | `eu1` | Rule |
|---|---|---|---|
| Region, `O2_SUPER_CLUSTER_REGION` | `us-east-1` | `eu-west-1` | The label shown in the **Region** selector. Several clusters can share a region. Do not keep the default value, `default`. |
| Cluster name, `ZO_CLUSTER_NAME` | `us1` | `eu1` | Unique in the supercluster. Use letters and digits. |
| NATS prefix, `ZO_NATS_PREFIX` | `us1_` | `eu1_` | Unique. Once the NATS clusters are joined they share one namespace, so two clusters with the same prefix would see each other's nodes. |
| NATS cluster name | `us1-nats` | `eu1-nats` | Unique. The chart's default, `<release>-nats`, repeats in every cluster that uses the same release name. |
| NATS server name prefix | `us1-` | `eu1-` | Unique. The chart names each NATS server after its pod, such as `o2-nats-0`, and NATS refuses to connect clusters whose servers share a name. |

Generate three secrets once. Every cluster uses the same values, so store them in your secret manager:

```bash
export SC_TOKEN=$(openssl rand -hex 24)          # supercluster gRPC token
export EXT_AUTH_SALT=$(openssl rand -hex 24)     # ZO_EXT_AUTH_SALT, 16 to 48 bytes
export NATS_GW_PASSWORD=$(openssl rand -hex 24)  # NATS gateway password
```

- **Supercluster gRPC token.** Each cluster accepts calls from the other clusters that carry this token.
- **`ZO_EXT_AUTH_SALT`.** OpenObserve derives some user credentials from this salt, such as presigned links and token logins. Users are copied between clusters, so every cluster must use the same salt. Set it before a cluster's first start, because changing it later breaks the credentials already derived from the old salt.
- **NATS gateway password.** The NATS servers of one cluster use it to connect to the gateways of the others. It protects only the gateway port. Each cluster's supercluster token is stored in NATS, where any client of the NATS client port 4222 in any member cluster can read it, so allow only OpenObserve pods to reach that port, and only NATS pods to reach the NATS route port 6222, for example with a NetworkPolicy.

Also use the same root user, `ZO_ROOT_USER_EMAIL` and `ZO_ROOT_USER_PASSWORD`, in every cluster. Users are copied between clusters, so different root credentials would overwrite each other.

Create the namespace and a Secret with the token and the salt in each cluster:

```bash
for ctx in us1 eu1; do
  kubectl --context "$ctx" create namespace openobserve
  kubectl --context "$ctx" -n openobserve create secret generic o2-supercluster \
    --from-literal=grpc-token="$SC_TOKEN" \
    --from-literal=ext-auth-salt="$EXT_AUTH_SALT"
done
```

## Step 2: Install each cluster on its own

Prepare a values file for each cluster as for a standalone HA install: `values-us1.yaml` and `values-eu1.yaml`. Each one names that cluster's own bucket or prefix, storage credentials and PostgreSQL. Keep the supercluster settings in a second file for each cluster, so that later steps only change that file.

Create `supercluster-us1.yaml`:

```yaml title="supercluster-us1.yaml"
config:
  ZO_CLUSTER_NAME: "us1"
  ZO_NATS_PREFIX: "us1_"
  ZO_NATS_QUEUE_MAX_SIZE: "256"

extraEnv:
  - name: O2_SUPER_CLUSTER_REGION
    value: "us-east-1"
  - name: O2_SUPER_CLUSTER_GRPC_TOKEN
    valueFrom:
      secretKeyRef:
        name: o2-supercluster
        key: grpc-token
  - name: ZO_EXT_AUTH_SALT
    valueFrom:
      secretKeyRef:
        name: o2-supercluster
        key: ext-auth-salt
  - name: O2_OPENFGA_ENABLED # removed in Step 5
    value: "false"

nats:
  config:
    serverNamePrefix: "us1-"
    cluster:
      merge:
        name: "us1-nats"
```

`us1` runs the OpenFGA server, but its RBAC checks stay off until Step 5. A cluster publishes its OpenFGA store to the others only when it first uses OpenFGA with supercluster mode on. If `us1` used OpenFGA earlier, `eu1` would create a second store and the permissions would split between them.

Create `supercluster-eu1.yaml` with the `eu1` values from Step 1. In `eu1`, turn off the chart's own OpenFGA instead, because `eu1` uses the OpenFGA of `us1` once supercluster mode is on:

```yaml title="supercluster-eu1.yaml"
config:
  ZO_CLUSTER_NAME: "eu1"
  ZO_NATS_PREFIX: "eu1_"
  ZO_NATS_QUEUE_MAX_SIZE: "256"

extraEnv:
  - name: O2_SUPER_CLUSTER_REGION
    value: "eu-west-1"
  - name: O2_SUPER_CLUSTER_GRPC_TOKEN
    valueFrom:
      secretKeyRef:
        name: o2-supercluster
        key: grpc-token
  - name: ZO_EXT_AUTH_SALT
    valueFrom:
      secretKeyRef:
        name: o2-supercluster
        key: ext-auth-salt

nats:
  config:
    serverNamePrefix: "eu1-"
    cluster:
      merge:
        name: "eu1-nats"

enterprise:
  openfga:
    enabled: false
```

If you do not use RBAC, set `enterprise.openfga.enabled: false` in every cluster instead, leave out the `O2_OPENFGA_ENABLED` entry, and skip the OpenFGA parts of the later steps.

:::warning[Helm replaces lists]
When two values files both set `extraEnv`, Helm keeps only the list from the last file. If `values-us1.yaml` or `values-eu1.yaml` already sets `extraEnv`, copy those entries into the supercluster file as well.
:::

:::note[Why ZO_NATS_QUEUE_MAX_SIZE is lowered]
Each OpenObserve queue in NATS reserves `ZO_NATS_QUEUE_MAX_SIZE` megabytes of JetStream storage on every NATS server that keeps a copy of it, before any data arrives. The default is 2048 MB. Supercluster mode adds about 20 queues, so with the default the chart's 20 GiB JetStream volume runs out and OpenObserve pods fail at startup with `insufficient storage`. 256 MB per queue is a starting point. A full queue drops its oldest messages, even ones that a cluster has not received yet, so size the queues to hold the configuration changes made during the longest break between clusters that you want to recover from. Then make `nats.config.jetstream.fileStore.pvc.size` large enough for every queue at that size.
:::

Install each cluster:

```bash
helm repo add openobserve https://charts.openobserve.ai
helm repo update

helm --kube-context us1 -n openobserve install o2 openobserve/openobserve \
  -f values-us1.yaml -f supercluster-us1.yaml
helm --kube-context eu1 -n openobserve install o2 openobserve/openobserve \
  -f values-eu1.yaml -f supercluster-eu1.yaml
```

The later steps restart workloads several times. Define this function in your shell, to wait until NATS and every OpenObserve workload of a cluster has finished rolling out:

```bash
wait_o2() { # usage: wait_o2 <context>
  for w in statefulset/o2-nats statefulset/o2-openobserve-scheduler \
    statefulset/o2-openobserve-querier statefulset/o2-openobserve-ingester \
    deployment/o2-openobserve-compactor deployment/o2-openobserve-router; do
    kubectl --context "$1" -n openobserve rollout status "$w" --timeout=10m || return 1
  done
}
```

Wait for both clusters:

```bash
wait_o2 us1 && wait_o2 eu1
```

## Step 3: Expose the cross-cluster endpoints

The chart's querier and NATS Services are reachable only inside their own cluster. Create internal load balancers for the ports that the other clusters call.

Create `supercluster-endpoints.yaml`:

```yaml title="supercluster-endpoints.yaml"
apiVersion: v1
kind: Service
metadata:
  name: o2-supercluster-nats-gateway
  annotations: {} # replace {} with your cloud's internal load balancer annotations
spec:
  type: LoadBalancer
  loadBalancerSourceRanges: ["<other-cluster-cidrs>"]
  selector:
    app.kubernetes.io/name: nats
    app.kubernetes.io/instance: o2
    app.kubernetes.io/component: nats
  ports:
    - name: gateway
      port: 7222
      targetPort: 7222
---
apiVersion: v1
kind: Service
metadata:
  name: o2-supercluster-querier-grpc
  annotations: {} # replace {} with your cloud's internal load balancer annotations
spec:
  type: LoadBalancer
  loadBalancerSourceRanges: ["<other-cluster-cidrs>"]
  selector:
    app.kubernetes.io/name: openobserve
    app.kubernetes.io/instance: o2
    role: querier
  ports:
    - name: grpc
      port: 5081
      targetPort: 5081
```

A load balancer like this works at the TCP level. Each querier keeps one long-lived connection per remote cluster, so all the searches that one querier sends to another cluster go to the same remote querier, which coordinates them for its cluster. For heavy federated search traffic, put a gRPC-aware load balancer or gateway in front of port 5081 instead, one that balances each request.

Replace `<other-cluster-cidrs>` with the address ranges that traffic from the other clusters comes from, such as their VPC or VNet ranges, so that nothing else can reach these ports. Use the annotations for an internal load balancer on your cloud:

| Cloud | Annotations |
|---|---|
| Amazon EKS with the AWS Load Balancer Controller | `service.beta.kubernetes.io/aws-load-balancer-type: external`<br>`service.beta.kubernetes.io/aws-load-balancer-nlb-target-type: ip`<br>`service.beta.kubernetes.io/aws-load-balancer-scheme: internal` |
| Azure AKS | `service.beta.kubernetes.io/azure-load-balancer-internal: "true"` |
| Google GKE | `networking.gke.io/load-balancer-type: "Internal"`<br>`networking.gke.io/internal-load-balancer-allow-global-access: "true"` (needed when the other clusters are in other regions) |

Apply it in every cluster:

```bash
kubectl --context us1 -n openobserve apply -f supercluster-endpoints.yaml
kubectl --context eu1 -n openobserve apply -f supercluster-endpoints.yaml
```

In `us1`, the cluster that runs OpenFGA, also expose OpenFGA. Add the same annotations and source ranges:

```yaml title="supercluster-openfga.yaml"
apiVersion: v1
kind: Service
metadata:
  name: o2-supercluster-openfga
  annotations: {} # replace {} with your cloud's internal load balancer annotations
spec:
  type: LoadBalancer
  loadBalancerSourceRanges: ["<other-cluster-cidrs>"]
  selector:
    app: openfga
  ports:
    - name: http
      port: 8080
      targetPort: 8080
```

```bash
kubectl --context us1 -n openobserve apply -f supercluster-openfga.yaml
```

OpenFGA holds every permission in the supercluster and, by default, accepts requests without a key, so anyone who can reach it can change permissions. We recommend also requiring a key: turn on OpenFGA's pre-shared key authentication with `OPENFGA_AUTHN_METHOD=preshared` and `OPENFGA_AUTHN_PRESHARED_KEYS`, and set `O2_OPENFGA_AUTH_METHOD=preshared` and `O2_OPENFGA_API_TOKEN` in every cluster. The chart's OpenFGA container reads `OPENFGA_*` variables only from the Secret named in `externalSecret`.

Read the address of each load balancer from the `EXTERNAL-IP` column:

```bash
kubectl --context us1 -n openobserve get svc -o wide | grep o2-supercluster
kubectl --context eu1 -n openobserve get svc -o wide | grep o2-supercluster
```

We recommend private DNS names that point at these addresses, so that a recreated load balancer does not mean reconfiguring every cluster. The rest of this guide calls them:

| Placeholder | Points at |
|---|---|
| `<us1-nats-gateway>`, `<eu1-nats-gateway>` | `o2-supercluster-nats-gateway` in that cluster |
| `<us1-querier-grpc>`, `<eu1-querier-grpc>` | `o2-supercluster-querier-grpc` in that cluster |
| `<us1-openfga>` | `o2-supercluster-openfga` in `us1` |

Check that each cluster reaches the queriers of the other. From `eu1`, also check OpenFGA in `us1`:

```bash
kubectl --context eu1 -n openobserve run nettest --rm -it --restart=Never \
  --image=nicolaka/netshoot -- sh -c \
  'nc -zv -w 5 <us1-querier-grpc> 5081 && nc -zv -w 5 <us1-openfga> 8080'
kubectl --context us1 -n openobserve run nettest --rm -it --restart=Never \
  --image=nicolaka/netshoot -- nc -zv -w 5 <eu1-querier-grpc> 5081
```

Port 7222 does not answer yet. NATS opens it in the next step.

## Step 4: Connect the NATS clusters

Add a `gateway` block under `nats.config` in each cluster's supercluster file. Under `gateways`, list every other cluster. Replace `<NATS_GW_PASSWORD>` with the value you generated in Step 1.

```yaml title="supercluster-us1.yaml"
nats:
  config:
    serverNamePrefix: "us1-"
    cluster:
      merge:
        name: "us1-nats"
    gateway:
      enabled: true
      merge:
        name: "us1-nats" # must equal the NATS cluster name
        advertise: "<us1-nats-gateway>:7222"
        reject_unknown_cluster: true
        authorization:
          user: "gateway"
          password: "<NATS_GW_PASSWORD>"
          timeout: 5
        gateways:
          - name: "eu1-nats"
            url: "nats://gateway:<NATS_GW_PASSWORD>@<eu1-nats-gateway>:7222"
```

```yaml title="supercluster-eu1.yaml"
nats:
  config:
    serverNamePrefix: "eu1-"
    cluster:
      merge:
        name: "eu1-nats"
    gateway:
      enabled: true
      merge:
        name: "eu1-nats"
        advertise: "<eu1-nats-gateway>:7222"
        reject_unknown_cluster: true
        authorization:
          user: "gateway"
          password: "<NATS_GW_PASSWORD>"
          timeout: 5
        gateways:
          - name: "us1-nats"
            url: "nats://gateway:<NATS_GW_PASSWORD>@<us1-nats-gateway>:7222"
```

`reject_unknown_cluster` makes NATS refuse gateways that are not in the `gateways` list. The chart writes the NATS configuration, including the password, into a ConfigMap, so limit who can read ConfigMaps in the namespace, and keep these files out of shared version control.

Apply the change to both clusters. The NATS pods restart one at a time:

```bash
helm --kube-context us1 -n openobserve upgrade o2 openobserve/openobserve \
  -f values-us1.yaml -f supercluster-us1.yaml
helm --kube-context eu1 -n openobserve upgrade o2 openobserve/openobserve \
  -f values-eu1.yaml -f supercluster-eu1.yaml
wait_o2 us1 && wait_o2 eu1
```

Check that every NATS server in `us1` has a gateway connection to `eu1`. This reads the `/gatewayz` monitoring endpoint of each server and needs `jq`:

```bash
for i in 0 1 2; do
  kubectl --context us1 -n openobserve port-forward pod/o2-nats-$i 8222:8222 >/dev/null &
  sleep 2
  echo "o2-nats-$i: $(curl -s http://localhost:8222/gatewayz | jq -c '.outbound_gateways | keys')"
  kill $!
done
```

Each server lists the other cluster:

```text
o2-nats-0: ["eu1-nats"]
o2-nats-1: ["eu1-nats"]
o2-nats-2: ["eu1-nats"]
```

Run the same check in `eu1`, where each server should list `us1-nats`.

When the gateways connect, NATS merges the JetStream data of the clusters into one group. It can drop the queues and key-value stores that OpenObserve already created on one side, and OpenObserve then logs `stream not found`. OpenObserve creates them again when it starts, so restart the OpenObserve workloads in every cluster:

```bash
for ctx in us1 eu1; do
  kubectl --context "$ctx" -n openobserve rollout restart deployment,statefulset \
    -l app.kubernetes.io/name=openobserve
done
wait_o2 us1 && wait_o2 eu1
```

## Step 5: Turn on supercluster mode

Turn it on in one cluster at a time. The first cluster claims the scheduled jobs and publishes the OpenFGA store that the others use. Two clusters that start at the same time can both claim the scheduled jobs.

Add to `supercluster-us1.yaml`:

```yaml title="supercluster-us1.yaml"
enterprise:
  parameters:
    O2_SUPER_CLUSTER_ENABLED: "true"
    O2_SUPER_CLUSTER_PUBLIC_ADDR: "<us1-querier-grpc>"
    O2_SUPER_CLUSTER_PUBLIC_PORT: "5081"
```

`O2_SUPER_CLUSTER_PUBLIC_ADDR` is the address that the other clusters use to reach this cluster's queriers. Give a host name or IP address only, and put the port in `O2_SUPER_CLUSTER_PUBLIC_PORT`.

Also delete the `O2_OPENFGA_ENABLED` entry from the `extraEnv` list of `supercluster-us1.yaml`, so that `us1` turns on RBAC together with supercluster mode.

Upgrade `us1` and wait until every OpenObserve workload has finished rolling out:

```bash
helm --kube-context us1 -n openobserve upgrade o2 openobserve/openobserve \
  -f values-us1.yaml -f supercluster-us1.yaml
wait_o2 us1
```

Before you continue, read two entries that `us1` wrote to the shared NATS key-value store: the owner of the scheduled jobs, and the OpenFGA store it published. The keys are the base64 forms of `/scheduler/cluster_name` and `/model`:

```bash
kubectl --context us1 -n openobserve exec deploy/o2-nats-box -- sh -c '
  nats --server nats://o2-nats:4222 kv get super_cluster_kv_clusters L3NjaGVkdWxlci9jbHVzdGVyX25hbWU= --raw; echo
  nats --server nats://o2-nats:4222 kv get super_cluster_kv_ofga L21vZGVs --raw; echo'
```

The first line is `us1`. With RBAC, the second is a JSON object with the `store_id` of the shared OpenFGA store; without RBAC, NATS reports that the key is not found. If you use RBAC and the OpenFGA entry is missing, do not turn on supercluster mode in `eu1`, because `eu1` would create a store of its own. Look for `OFGA` errors in the `us1` logs and contact OpenObserve support: restarting `us1` does not publish the store again.

Then add the same block to `supercluster-eu1.yaml` with the `eu1` address. Also add two entries to its `extraEnv` list that point `eu1` at the OpenFGA of `us1`:

```yaml title="supercluster-eu1.yaml"
extraEnv:
  # keep the three entries from Step 2, then add:
  - name: O2_OPENFGA_ENABLED
    value: "true"
  - name: O2_OPENFGA_BASE_URL
    value: "http://<us1-openfga>:8080"

enterprise:
  openfga:
    enabled: false
  parameters:
    O2_SUPER_CLUSTER_ENABLED: "true"
    O2_SUPER_CLUSTER_PUBLIC_ADDR: "<eu1-querier-grpc>"
    O2_SUPER_CLUSTER_PUBLIC_PORT: "5081"
```

Upgrade `eu1`:

```bash
helm --kube-context eu1 -n openobserve upgrade o2 openobserve/openobserve \
  -f values-eu1.yaml -f supercluster-eu1.yaml
wait_o2 eu1
```

With RBAC, check that `eu1` took the OpenFGA store of `us1` instead of creating its own:

```bash
kubectl --context eu1 -n openobserve logs -l app.kubernetes.io/name=openobserve \
  --tail=-1 --max-log-requests=50 | grep 'OFGA:SuperCluster'
```

The expected line contains `[OFGA:SuperCluster] local model is empty, got model from super cluster`. One `eu1` pod logs it, the first time `eu1` starts with supercluster mode on.

## Step 6: Verify the supercluster

The `curl` commands below ask for the root password, which keeps it out of your shell history. `<us1-url>` and `<eu1-url>` stand for the address of each cluster's UI and API, such as `https://o2-us1.example.com`. Without an ingress, run `kubectl --context us1 -n openobserve port-forward svc/o2-openobserve-router 5080:5080` and use `http://localhost:5080`.

1. **Each cluster lists every member.** Call the clusters API on each cluster with the root user:

    ```bash
    curl -s -u root@example.com <us1-url>/api/clusters
    ```

    The response maps each region to its clusters. The list refreshes every `ZO_NODE_HEARTBEAT_TTL` seconds (30 by default):

    ```json
    {"us-east-1": ["us1"], "eu-west-1": ["eu1"]}
    ```

2. **Configuration is copied.** The compactors log that they consume the copied changes:

    ```bash
    kubectl --context eu1 -n openobserve logs deployment/o2-openobserve-compactor \
      | grep 'SUPER_CLUSTER:sync'
    ```

    Look for `[SUPER_CLUSTER:sync] Start consume super cluster messages on topic "meta"`. Then create a dashboard in the `us1` UI and check that it appears in `eu1` within a few seconds.

3. **One cluster runs the scheduled jobs.** The schedulers of `eu1` log which cluster runs them:

    ```bash
    kubectl --context eu1 -n openobserve logs statefulset/o2-openobserve-scheduler \
      | grep 'is running in cluster'
    ```

    The expected line is `[SCHEDULER] is running in cluster: us1`.

4. **Federated search returns data from both clusters.** Send a record to the same stream in each cluster:

    ```bash
    curl -s -u root@example.com -X POST \
      <us1-url>/api/default/supercluster_test/_json -d '[{"message":"hello from us1"}]'
    curl -s -u root@example.com -X POST \
      <eu1-url>/api/default/supercluster_test/_json -d '[{"message":"hello from eu1"}]'
    ```

    In either cluster, open **Logs**, select the `supercluster_test` stream and run the query with no region selected. The **Region** selector lists both clusters, and the results include both records.

5. **Nodes of every cluster appear in the UI.** In the `_meta` organization, **Management** > **Nodes** shows the region and cluster of each node. See [Nodes](../user-guide/account-administration/management/nodes.md).

To search, see [How to use federated search](../user-guide/data-exploration/federated-search/how-to-use-federated-search.md). In the search API, the optional `regions` and `clusters` fields of the request body limit a search to some members. `clusters` takes cluster names and wins over `regions`. With neither field, the search covers every cluster.

## Set up single sign-on

Skip this section if your users sign in only with passwords. Set up SSO after Step 6: SSO sign-ins create users, and users created before supercluster mode is on are not copied to the other clusters.

[Single Sign-On (SSO)](../user-guide/account-administration/identity-and-access-management/sso.md) describes the Dex configuration and its connectors. The examples below use `<us1-url>` and `<eu1-url>` from Step 6, and `<dex-url>` for the issuer URL of the Dex in `us1`, such as `https://dex.example.com/dex`.

In either setup, give the other SSO settings, such as the chart's `enterprise.dex.parameters`, the same values in every cluster, so that users get the same organization and role whichever cluster they sign in to.

### One shared Dex

1. Run Dex in `us1`, with an ingress that users' browsers and the OpenObserve pods of every cluster can reach at `<dex-url>`. Add the redirect URL of every cluster to the Dex client. Keep the `us1` URL first, because the chart uses the first entry as the redirect URL of `us1` itself. Helm replaces the whole `staticClients` list, so give the complete client:

    ```yaml title="supercluster-us1.yaml"
    enterprise:
      dex:
        enabled: true
        config:
          issuer: <dex-url>
          staticClients:
            - id: o2-client
              name: o2-client
              secret: "<DEX_CLIENT_SECRET>"
              redirectURIs:
                - <us1-url>/config/redirect
                - <eu1-url>/config/redirect
        parameters:
          O2_CALLBACK_URL: <us1-url>/web/cb
    ```

2. In `eu1`, create a Secret with the same client secret, where `DEX_CLIENT_SECRET` holds the `secret` of the Dex client:

    ```bash
    kubectl --context eu1 -n openobserve create secret generic o2-dex-client \
      --from-literal=client-secret="$DEX_CLIENT_SECRET"
    ```

3. Point `eu1` at the Dex of `us1`. `eu1` does not run Dex, but the chart still reads the issuer, the client ID and the redirect and callback URLs of `eu1` from these values:

    ```yaml title="supercluster-eu1.yaml"
    extraEnv:
      # keep the entries from Steps 2 and 5, then add:
      - name: O2_DEX_ENABLED
        value: "true"
      - name: O2_DEX_CLIENT_SECRET
        valueFrom:
          secretKeyRef:
            name: o2-dex-client
            key: client-secret

    enterprise:
      dex:
        enabled: false # eu1 uses the Dex of us1
        config:
          issuer: <dex-url> # exactly the same URL as in us1
          staticClients:
            - id: o2-client
              redirectURIs:
                - <eu1-url>/config/redirect
        parameters:
          O2_CALLBACK_URL: <eu1-url>/web/cb
    ```

    Each cluster must redirect to its own URL, because the browser keeps the sign-in state for the cluster where the sign-in started.

4. Upgrade `us1` first, so that Dex accepts the redirect URL of `eu1`, then `eu1`:

    ```bash
    helm --kube-context us1 -n openobserve upgrade o2 openobserve/openobserve \
      -f values-us1.yaml -f supercluster-us1.yaml
    wait_o2 us1
    helm --kube-context eu1 -n openobserve upgrade o2 openobserve/openobserve \
      -f values-eu1.yaml -f supercluster-eu1.yaml
    wait_o2 eu1
    ```

5. Open `<eu1-url>` and sign in with SSO. Then sign in to `<us1-url>` as the root user and check that the user appears under **IAM** > **Users**.

### One Dex in every cluster

Run Dex in each cluster as for a standalone install, with the same connectors under the same connector `id`s. Register the callback URL of each Dex, `<dex-url>/callback` of that Dex, with your identity provider.

OpenObserve records each SSO user's identity together with an issuer. By default the issuer contains the Dex URL, so each cluster's Dex gives the same person a different identity. The second cluster that the person signs in to then asks them to confirm by an emailed link or, without email set up, refuses the sign-in. To prevent this, add `O2_DEX_CONNECTOR_POLICY` to the `extraEnv` list of both supercluster files, with the same value: an entry for every connector, each with an explicit `issuer`:

```yaml
extraEnv:
  # keep the existing entries, then add:
  - name: O2_DEX_CONNECTOR_POLICY
    value: '[{"id": "ldap", "issuer": "https://sso.example.com"}]'
```

- The `issuer` can be any fixed string, such as the URL of your identity provider.
- Set it before anyone signs in with SSO. Changing the issuer later gives existing SSO users a new identity, and their sign-ins can be refused.
- Once the variable is set, only the connectors it lists can sign users in, and SSO claims no longer create organizations other than `O2_DEX_DEFAULT_ORG`. Claims also stop adding users to the `_meta` organization, and remove existing `_meta` memberships, unless the entry sets `"may_grant_meta": true`. See [Connector policy](../administration/configuration/environment-variables.md#connector-policy) for these and the other fields.

## Operate the supercluster

- **Upgrades.** Upgrade all clusters to the same version in one maintenance window. A cluster that runs an older version skips the configuration changes it cannot read, and they are not sent again.
- **Outages.** NATS keeps each shared queue and key-value store on the NATS servers of the cluster that created it, normally the first cluster you turned on, `us1`. While that cluster is unreachable, the other clusters cannot read the member list or exchange configuration changes. NATS also needs a majority of all NATS servers in the supercluster to create queues and consumers, which OpenObserve pods do when they start. With two clusters of three NATS servers each, neither cluster alone is a majority, so pods that restart while the clusters cannot reach each other fail to start.
- **Scheduled jobs.** No other cluster takes over the scheduled jobs when their owner goes down, because a scheduler checks for an owner only when it starts. Recovering from the loss of a cluster is not covered by this guide.
- **Adding a cluster later** is not covered by this guide. Connecting a new cluster's NATS to a supercluster in use triggers the merge described in Step 4, which can drop queues on either side, including configuration changes not yet delivered. The new cluster also receives only the changes that NATS still holds, not the configuration created before that. Plan all members before you set up the supercluster.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Pods exit at startup with `super cluster config error: O2_SUPER_CLUSTER_GRPC_TOKEN is empty`. | Supercluster mode is on without a token. | Check the `o2-supercluster` Secret and the `O2_SUPER_CLUSTER_GRPC_TOKEN` entry in `extraEnv`. |
| Pods fail at startup with `no suitable peers for placement, insufficient storage`. | NATS JetStream cannot reserve storage for the queues. | Give JetStream more storage, or set `ZO_NATS_QUEUE_MAX_SIZE` as in Step 2 before supercluster mode is first turned on. OpenObserve keeps the size of queues that already exist, and shrinking a queue below the data it holds discards its oldest messages. |
| OpenObserve logs `stream not found` after the gateways connect. | NATS dropped one side's JetStream data while merging. | Restart the OpenObserve workloads of that cluster, as in Step 4. |
| The **Region** selector does not appear on the **Logs** page, or shows a lock. | Supercluster mode is off in this cluster, or the license does not include the Super Cluster feature. | Call `/api/clusters`. An empty response `{}` means supercluster mode is off in this cluster. An error means its queriers cannot read the member list from NATS. For a lock, check the license. |
| The region shows as `default`. | `O2_SUPER_CLUSTER_REGION` is not set. The chart has no key for it under `enterprise.parameters`. | Set it in `extraEnv`. |
| A federated search fails with `there is no selected clusters online`. | The selected clusters are not registered. Only queriers register a cluster, and the registration expires when they stop. | Check that the queriers of the selected cluster are running and that `/api/clusters` lists the cluster. |
| A federated search fails with a `connect err` for another cluster in the querier logs. | This cluster cannot reach the other cluster's `O2_SUPER_CLUSTER_PUBLIC_ADDR` and `O2_SUPER_CLUSTER_PUBLIC_PORT`. | Test the address with `nc` as in Step 3, and check the firewall rules and DNS between the clusters. |
| Users have the right permissions in `us1` but not in `eu1`. | `eu1` checks permissions against another OpenFGA, or created its own OpenFGA store because `us1` had not published its store yet. | Check `O2_OPENFGA_BASE_URL` of `eu1`. Then compare the `store_id` from the Step 5 check with the `Caching store id` line that `eu1` pods log when they start. A cluster keeps the store it created, so different IDs mean `eu1` has its own store; fixing that is not covered by this guide. |
| **Management** > **Nodes** lists nodes of another cluster under this cluster's name. | Two clusters share a `ZO_NATS_PREFIX`. | Give each cluster its own prefix. Nodes of other clusters listed under their own cluster name are expected. |
| SSO sign-in to `eu1` stops at a Dex error about the redirect URL. | The Dex client does not list the redirect URL of `eu1`. | Add `<eu1-url>/config/redirect` to `redirectURIs` in `us1` and upgrade `us1`. |
| SSO users can sign in to one cluster, but another asks them to confirm by email or refuses them. | The clusters see different identities for the same person, because they use different Dex URLs or connector issuers. | Use the same Dex issuer URL in every cluster, or set the same `O2_DEX_CONNECTOR_POLICY` in every cluster as in [One Dex in every cluster](#one-dex-in-every-cluster). |

## Configuration reference

The `O2_SUPER_CLUSTER_*` variables are listed under [Super-Cluster](../administration/configuration/environment-variables.md#super-cluster) in the environment variable reference.

Other settings that a supercluster depends on:

| Variable | Requirement |
|---|---|
| `ZO_CLUSTER_NAME` | Unique for each cluster. It names the cluster in the **Region** selector and in the `clusters` search field. |
| `ZO_NATS_PREFIX` | Unique for each cluster. |
| `ZO_EXT_AUTH_SALT` | The same in every cluster, set before the first start. |
| `ZO_ROOT_USER_EMAIL`, `ZO_ROOT_USER_PASSWORD` | The same in every cluster. |
| `ZO_NATS_QUEUE_MAX_SIZE` | Sized so that every queue fits in JetStream storage. See Step 2. |
| `O2_OPENFGA_BASE_URL` | The same OpenFGA in every cluster that uses RBAC. |
| `O2_DEX_BASE_URL` | With one shared Dex, the same issuer URL in every cluster. |
| `O2_DEX_CONNECTOR_POLICY` | The same in every cluster. With a Dex in every cluster, an explicit `issuer` for every connector. |

For all other settings, see [Environment variables](../administration/configuration/environment-variables.md).

## Next steps

- [Federated search overview](../user-guide/data-exploration/federated-search/index.md)
- [How to use federated search](../user-guide/data-exploration/federated-search/how-to-use-federated-search.md)
- [Federated search architecture](../user-guide/data-exploration/federated-search/federated-search-architecture.md)
