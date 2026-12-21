---
title: Authentication
metaTitle: OpenObserve CLI Authentication and Profiles
description: "Configure o2 CLI profiles, user passwords and service account tokens, environment variables and TLS verification for OpenObserve."
keywords: o2 configure, openobserve cli profile, service account token, OPENOBSERVE_ENDPOINT, tls_verify, openobserve cli ci
---

# Authentication and profiles

`o2` authenticates with HTTP Basic authentication, the same way against OpenObserve open source, Enterprise and Cloud:

- **User accounts** send `username:password`.
- **Service accounts** send `username:token`; the token takes the place of the password. Use service accounts for automation, with the narrowest role that works. OpenObserve Cloud uses single sign-on, so use a service account there.

A password or token without a username is rejected before any request is sent.

## Where settings come from

Highest priority first:

1. Command-line flags, such as `--org`.
2. Environment variables: `OPENOBSERVE_ENDPOINT`, `OPENOBSERVE_USERNAME`, `OPENOBSERVE_PASSWORD` (a password or a service account token), `OPENOBSERVE_ORG_ID` and `OPENOBSERVE_TLS_VERIFY`.
3. The selected profile in the config file: `--profile <name>`, else `O2_PROFILE`, else `default`.

An environment variable replaces only its own setting. When `OPENOBSERVE_PASSWORD` is set, it replaces both the profile's password and its token. No config file is needed when the endpoint and credentials come from the environment, which suits CI jobs.

## Profiles

The config file is `~/.o2/config.yaml`, or the path given with `--config`:

```yaml
profiles:
  myuser:
    endpoint: https://openobserve.example.com
    organization: default
    username: user@example.com
    password: <password>

  ci-bot:
    endpoint: https://openobserve.example.com
    organization: default
    username: ci-bot@example.com
    token: <service-account-token>
    tls_verify: true
```

A profile holds either `password` (user account) or `token` (service account), not both. `o2 configure` and `o2 configure set` write the file with mode `0600` and set `~/.o2` to `0700`; keep those permissions if you edit it by hand, and never commit it.

### Create a profile

```bash
o2 configure                       # the default profile
o2 configure --profile production
```

The prompts ask for the endpoint, the organization (default `default`), the username, the account type (`1` for a user account, `2` for a service account) and the password or token, which is not echoed. If stdin ends before every answer is given, nothing is saved.

### Change one value

```bash
o2 configure set endpoint https://openobserve.example.com --profile production
o2 configure set organization prod --profile production
o2 configure set username ci-bot@example.com --profile production
o2 configure set token "$TOKEN" --profile production
o2 configure set tls_verify false --profile staging
```

Keys: `endpoint`, `organization`, `username`, `password`, `token`, `tls_verify`.

- Setting `password` clears `token`, and setting `token` clears `password`.
- **Setting `endpoint` to a different endpoint clears `password` and `token` and sets `tls_verify` back to `true`**, so the old credentials are never sent to the new host. Set them again afterwards. `o2 configure` with a new endpoint also sets `tls_verify` back to `true`.

### Check a profile

```bash
o2 configure list                           # every profile, with its account type
o2 configure get endpoint --profile ci-bot  # one value
o2 configure get token --profile ci-bot     # prints ********: secrets are never shown
o2 status --profile ci-bot                  # connects and checks the credentials
```

`o2 status` prints the endpoint, organization, the server's build type (`opensource`, `enterprise` or `cloud`) and version, and whether the credentials were accepted. It exits with status 1 when the server is unreachable or refuses the credentials.

## Credentials stay with their endpoint

A profile's username, password and token are used only with the profile's own endpoint. When `OPENOBSERVE_ENDPOINT` names a different endpoint:

- The profile's credentials are dropped, and `OPENOBSERVE_USERNAME` and `OPENOBSERVE_PASSWORD` must both be set; otherwise the command fails before sending any request.
- The profile's `tls_verify: false` is dropped too, so the other endpoint's certificate is verified unless `OPENOBSERVE_TLS_VERIFY=false` is also set.

Trailing slashes and the letter case of the scheme and host are ignored when comparing endpoints; the path keeps its case, so `https://host/TeamA` and `https://host/teama` differ.

Redirects are not followed, so a 3xx answer cannot forward credentials to another host.

## TLS verification

`tls_verify` (profile) and `OPENOBSERVE_TLS_VERIFY` (environment) default to `true`. Set them to `false` only for a server with a self-signed certificate.

## Service accounts

Create and manage service accounts with `o2 service-account`. The token is printed only with `--show-token`, or written with mode 0600 to `--token-file`, or into a Kubernetes Secret manifest with `--secret-yaml` (keys `username` and `token`, the format an operator `Config` reads):

```bash
o2 service-account create --email ci@example.com --token-file ./ci.token --yes
o2 service-account rotate-token ci@example.com --token-file ./ci.token --force --yes
```

`rotate-token` and `delete` refuse the account the CLI signs in with unless `--self` is given.

A service account sees only the folders its role grants. `o2 alert list` merges the organization-wide list with every alert folder the account can see; pass `--folder <name-or-id>` to look in one folder only.

## Common errors

| Error | Meaning |
|-------|---------|
| `no OpenObserve endpoint configured for profile ...` | Neither `OPENOBSERVE_ENDPOINT` nor the profile sets an endpoint |
| `a password or token is configured without a username` | Set `OPENOBSERVE_USERNAME` or the profile's `username` |
| `OPENOBSERVE_ENDPOINT points to a different endpoint than profile ...` | Set `OPENOBSERVE_USERNAME` and `OPENOBSERVE_PASSWORD` for that endpoint, or unset `OPENOBSERVE_ENDPOINT` |
| `authentication failed ... (status 401)` | Wrong username, password or token |
| HTTP 403 | The account lacks permission for the organization, folder or resource |
| `failed to read config file ...` | The config file exists but does not parse; fix it or pass `--config` with another file |

See the CLI's [Authentication guide](https://github.com/openobserve/o2-cli/blob/main/docs/guides/authentication.md) and [Troubleshooting guide](https://github.com/openobserve/o2-cli/blob/main/docs/guides/troubleshooting.md) for more.
