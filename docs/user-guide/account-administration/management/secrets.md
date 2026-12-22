---
title: Secrets
metaTitle: "Secrets: Store and Reference Credentials in OpenObserve"
description: "Store a token or password once, then use it as a {{secrets.NAME}} reference in destinations, pipelines and AI settings. Create, rotate and delete secrets."
---

This page explains how to keep credentials out of your configuration. You store a token or password once as a **secret**. Everywhere else you write its name as a reference, `{{secrets.NAME}}`. OpenObserve swaps in the real value only at the moment it sends a request to the other service.

:::info[Availability]
The secret store is an Enterprise Edition feature and needs a licence that includes it. It is not available in Open Source, and the open-source build shows no **Secrets** page. The secret store is also not available in a [super cluster](../../../enterprise-setup/supercluster.md).

On OpenObserve Cloud the store is available only where your plan includes it. Otherwise the **Secrets** page says **Secrets aren't available here**. Platform secrets, which are set with environment variables on your own nodes, do not apply to Cloud. Role-based access control is already on in Cloud, so an Admin manages secrets and you grant the **Secrets** module to other roles as in [Permissions](#permissions). If the module is missing from the role editor, ask OpenObserve support whether your plan includes the store.
:::

## What the secret store does

When you connect OpenObserve to another service, such as a webhook, an AI provider or your own object storage bucket, you usually have to paste a token into a form. That token then sits in plain text in the form, in exports and in backups of the configuration.

With the secret store:

- You paste the token once, in **Settings** > **Secrets**.
- Forms hold only the reference, for example `Bearer {{secrets.WEBHOOK_TOKEN}}`.
- **Values are write-only.** No screen and no API returns a stored value. You can replace a value, but you can never read it back. A user who may use a secret can still send it to a server they control, so grant that right with care: see [The use right is as strong as a read right](#permissions).
- OpenObserve stores a local value encrypted with a key that belongs to your organization, hides it in error messages and logs of the send that used it, and never records it in the [audit trail](audit-trail.md).
- To rotate a token, change it in one place. See [Rotate a secret](#rotate-a-secret) for when each integration picks up the new value.

A secret can hold its value inside OpenObserve (**Local value**), or point to a secret that lives in your own AWS, Google Cloud (**GCP**) or Azure account (**Cloud secret**). See [Read a secret from AWS, Google Cloud or Azure](#read-a-secret-from-aws-google-cloud-or-azure).

## Before you start

You need:

- OpenObserve Enterprise Edition with a licence that includes the secret store. Without it, the **Secrets** page says **Secrets aren't available here** and the secrets API answers `403` with the code `store_disabled`.
- To be an **Admin** or the root user. If you run with [role-based access control](../identity-and-access-management/role-based-access-control.md) (`O2_OPENFGA_ENABLED=true`), a custom role can also manage secrets. Grant it the **Secrets** module, and the **External Vaults** module for cloud secrets. See [Permissions](#permissions). Every user of an Enterprise build sees the **Secrets** entry under **Settings**. A user who has no **List** permission on **Secrets** gets a no-access page behind it.
- A service to send to that accepts a credential, and that you reach over `https`. Secrets are never sent over plain `http`.

:::note[Words used for permissions on this page]
**List** lets a user see a secret in the list. **Get** is the **use right**: it lets a user put the secret in a field, so the value is sent for them. **Create**, **Update** and **Delete** manage secrets. Admin and root hold all of them. Other users get them from a role. See [Permissions](#permissions).
:::

## Create a secret

**To create a secret that holds its value in OpenObserve:**

1. Select the organization in the organization selector.
2. Go to **Settings** > **Secrets** (under **Access & Security**).
   Expected: the **Secrets** page opens with the **Secrets** and **External vaults** tabs. A new organization shows **No secrets yet**.
3. Click **New secret**.
4. Enter the following:
   - **Name**: letters, digits and `_`, starting with a letter or `_`, up to 128 characters. For example, `WEBHOOK_TOKEN`. OpenObserve stores names in upper case, so what you type is shown upper-cased. The name cannot be changed later.
   - **Description** (optional): what the value is for.
   - **Source**: leave **Local value** selected. The source cannot be changed later.
   - **Value**: the token or password. At least 4 characters. For this example enter the fake value `demo-token-0123456789`. Click the eye icon to check what you typed.
5. Click **Save**.
   Expected: the message **Secret WEBHOOK_TOKEN saved**, and a row with the source **Local** in the list. The row never shows the value.

![Settings > Secrets with one local secret named WEBHOOK_TOKEN](../../../images/secrets-list.png)

![New secret panel with Name, Description, Source set to Local value, and a write-only Value field](../../../images/secrets-new-secret.png)

The same step through the API. The response holds the metadata, never the value:

```bash
curl -u "$O2_USER:$O2_PASSWORD" -X POST \
  "https://example.openobserve.local/api/default/secrets" \
  -H "Content-Type: application/json" \
  -d '{"name":"WEBHOOK_TOKEN","description":"Bearer token for the demo receiver","local":{"value":"demo-token-0123456789"}}'
```

A successful call answers `201` with the `id`, the upper-cased `name` and the timestamps. An existing name in any letter case answers `409` with the code `secret_name_taken`. A value shorter than 4 characters answers `400` with `value_too_short`.

:::note[Why at least 4 characters]
OpenObserve hides a secret's value wherever it appears in an error or a log by searching for it. A value shorter than 4 characters would match too much ordinary text to hide safely.
:::

## Use a secret in an alert destination

This worked example sends a webhook that carries a bearer token. Use the same pattern for any other field that takes a reference. The full list is under [Where you can use a reference](#where-you-can-use-a-reference).

**Prerequisites:**

- The secret `WEBHOOK_TOKEN` from the previous section.
- A [template](templates.md). The built-in `prebuilt_default` template is enough for this test.
- An `https` endpoint that you control and that answers `200` only when it receives the header `Authorization: Bearer demo-token-0123456789`, and `401` for anything else. The example uses `https://receiver.example.com/alerts`. Replace it with your endpoint. Use an HTTPS endpoint of your own, for example a small service behind a certificate that your browser trusts. **Skip TLS verify** turns the key icon off, so a lab receiver with a self-signed certificate cannot use references. Send the receiver only the fake token from the previous section. Never point a test at a service you do not control, and never test with a real token.

1. Go to **Reliability** > **Notification Destinations** and click **New destination**.
2. Choose **Custom Destination**, then **Web Hook**.
3. Enter a **Name**, for example `demo-hook`, choose a **Template**, and enter the **URL**, for example `https://receiver.example.com/alerts`. The URL must start with `https`.
4. Under **Headers**, enter `Authorization` as the header name. Click the **+** icon at the right if you need another header row.
5. Click in the header value field and type `Bearer ` with the trailing space. Then click the key icon (**Use a secret**) at the right end of the field.
   Expected: a list of the secrets you may use opens, each with its description.
6. Select `WEBHOOK_TOKEN`.
   Expected: the field now reads `Bearer {{secrets.WEBHOOK_TOKEN}}`, and a line under it says **Uses WEBHOOK_TOKEN.**
7. Click **Test**.
   The test works on the form as you typed it, before you save. Expected: a result with the status code `200` and the response time. That proves the receiver got `Bearer demo-token-0123456789`, because it answers `401` for any other value. The result shows only the status and the time, never the receiver's response body.
8. Click **Save**.

![Webhook destination form with the Authorization header value set to a Bearer secret reference](../../../images/secrets-destination-header.png)

![The Use a secret list opened from the key icon, with the secret WEBHOOK_TOKEN and a New secret entry](../../../images/secrets-destination-picker.png)

:::note[Create a secret without leaving the form]
In the list from step 5, click **New secret**, enter a **Name** and a **Value**, then click **Create and use**. You need the **Create** permission on **Secrets** for this. The secret is created at once, even if you later leave the form without saving the destination.
:::

You can put a reference in these places of a destination:

| Place | Example | Rule |
|---|---|---|
| A header value | `Bearer {{secrets.WEBHOOK_TOKEN}}` | Anywhere in the value. |
| The URL password | `https://user:{{secrets.HOOK_PASSWORD}}@receiver.example.com/alerts` | Only the password part of the URL. |
| A URL path segment | `https://receiver.example.com/hooks/{{secrets.HOOK_ID}}` | Only a whole path segment, or a part of one. |
| A URL query value | `https://receiver.example.com/alerts?token={{secrets.HOOK_TOKEN}}` | Only after `=`, never the query key. |
| A credential stored with the destination (its metadata) | The ServiceNow password or API key | Filled in when the message is built. |

A reference is refused in the host, the scheme, the user name, a query key or the fragment of a URL.

The key icon is disabled, with the reason as a tooltip, when:

| Tooltip | Meaning | What to do |
|---|---|---|
| **Enter the URL first, starting with https.** | The URL is empty or has no `https://` yet. | Type the URL first. |
| **A secret is sent only over https.** | The URL starts with `http://`. | Use an `https` URL. |
| **Turn off Skip TLS verify to send a secret.** | **Skip TLS verify** is on. | Turn it off. |
| **Remove the custom Host header to send a secret.** | A header named `Host` or `:authority` is set. | Remove that header. |
| **A secret can go in the password, a path segment or a query value.** | The caret is in a part of the URL that cannot hold a reference. | Move the caret to one of those parts. |

In the list, a secret that you may see but not use shows **You can't use this secret**, and one that cannot go to an `http` URL shows **Sent only over https**.

:::note[Sending]
A reference is checked when you save the destination, in the same step as the save, and resolved only when the request is sent. A request to a URL that holds a reference never follows redirects and is never logged beyond its scheme, host and port.
:::

## Use a secret in a pipeline destination

A pipeline sends data to an external system through a destination of the **Pipeline Destinations** kind. Its URL and header values take references in the same way. This example uses the secret `WEBHOOK_TOKEN` again.

1. Go to **Settings** > **Pipeline Destinations** and click **New destination**.
2. On **Choose Type**, select **Custom** and click **Continue**.
3. On the connection step, enter a **Name**, for example `demo-collector`, the **URL** `https://collector.example.com`, the **Endpoint path** `/ingest`, the **Method** `POST` and the **Output format** `JSON`.
4. Under **Headers**, enter `Authorization` as the header name. In the value field, type `Bearer ` with the trailing space, click the key icon, and select `WEBHOOK_TOKEN`.
   Expected: the field reads `Bearer {{secrets.WEBHOOK_TOKEN}}` and a line under it says **Uses WEBHOOK_TOKEN.**
5. Click **Save**.
   Expected: `demo-collector` appears in the list. In **Settings** > **Secrets**, the **Used by** count of `WEBHOOK_TOKEN` goes up by one.

This form has no **Test** button. The value is fetched when a pipeline sends its first batch to the destination. If the reference cannot be used, the save is refused with the messages in [What happens when a reference cannot be used](#what-happens-when-a-reference-cannot-be-used).

## Where you can use a reference

A field takes a reference when you see the key icon beside it. Fields that cannot take one yet do not show the icon.

| Area | Fields |
|---|---|
| Alert destinations | URL, header values, template credentials |
| Pipeline destinations | URL, header values |
| AI | AI provider credentials, Autobot toolset headers and OAuth secrets, remote evaluation task and scorer `Authorization` headers |
| Settings | Bring your own bucket access keys, Slack app credentials, the telephony account token |
| Synthetics | Authentication, headers, cookies, secret variables and SSH keys of a check |
| Data | The URL of an enrichment table that refreshes from a URL |
| Encryption | The Akeyless gateway login of a cipher key |
| Instance settings | Five platform environment variables. See [Platform secrets](#platform-secrets). |

A reference only works in the field where OpenObserve resolves it. If you type `{{secrets.NAME}}` into another field, the text is stored and sent as plain text. For some fields the form shows **This field can't hold a secret.**

## Check that it works

Use this checklist after you create the destination from the example above. It uses the names from the example.

| Check | How | What you should see |
|---|---|---|
| The secret exists and is in use | **Settings** > **Secrets**. Show the **Used by** column from the column picker next to the refresh button. | `WEBHOOK_TOKEN` has the source **Local** and **Used by** `1`. |
| The reference resolves | On `demo-hook`, click **Test** | The status `200`. The receiver from the example answers `200` only for `Bearer demo-token-0123456789`. A `401` means the value it got differs: the reference was not resolved, or the secret holds another value. |
| The value follows a rotation | Replace the value of `WEBHOOK_TOKEN` with `demo-token-9876543210`, then click **Test** again | The status `401`. Change the receiver to accept the new value and the test answers `200` again. Nothing in the destination changed. |
| The value is hidden | Look at the test result | The status and the response time only. The receiver's response body is never shown. In a real alert send, OpenObserve replaces the secret with `[REDACTED]` wherever the receiver echoes it back in an error. |
| Delete is blocked while in use | Click the delete icon on `WEBHOOK_TOKEN` | The dialog opens on **Can't delete WEBHOOK_TOKEN** with `demo-hook` listed and only a **Close** button. |

:::note
The **Used by** column is hidden by default and shows a count. The delete dialog names the objects that you may list and counts the rest as **And N more you don't have access to.**
:::

## Rotate a secret

Rotate a secret when a token expires, when you suspect a leak, or on a schedule. You change the value in one place and keep every reference.

1. Go to **Settings** > **Secrets**.
2. Click the edit icon on the row.
   Expected: the **Edit secret** panel opens. **Name** and **Source** are read-only. **Value** shows dots, not the stored value, with a **Replace** link at its right end.
3. Click **Replace** and enter the new token in **Value**. Leave **Value** untouched to keep the current value, for example when you only change the **Description**.
4. Click **Save**.
   Expected: the message **Secret WEBHOOK_TOKEN saved**.

![Edit secret panel with the name and source read-only and a masked value with a Replace link](../../../images/secrets-edit-secret.png)

How soon a rotation takes effect depends on how the integration reads the secret.

- Alert and pipeline destinations, AI providers and toolsets, synthetic checks, telephony and Slack read the value on each request. An enrichment table reads it at each refresh, and a cipher key at each login to the Akeyless gateway.
- OpenObserve can reuse the access keys for your own bucket and the SMTP password. It refreshes these credentials on the next use after 5 minutes or after an authentication error, with at least 30 seconds between fetch attempts.

The same call through the API. Send only the fields you change:

```bash
curl -u "$O2_USER:$O2_PASSWORD" -X PUT \
  "https://example.openobserve.local/api/default/secrets/<secret_id>" \
  -H "Content-Type: application/json" \
  -d '{"value":"new-token-9876543210"}'
```

Rotate a cloud secret in the vault. OpenObserve reads the current version unless you pinned a **Version**. If the vault is unavailable or throttles requests, a webhook or other integration that fetches the secret on each request can fail immediately with `fetch_failed:unavailable` or `fetch_failed:throttled`.

Only the bucket access keys and SMTP password have a grace period. For those two errors, OpenObserve can reuse a previously fetched credential for up to 15 minutes after the last successful fetch. The grace period does not apply if the vault denies access or the secret is missing.

## Delete a secret

1. Click the delete icon on the row of the secret.
2. If nothing uses the secret, the **Delete WEBHOOK_TOKEN?** dialog asks you to confirm. Click **Delete**.

If an object still references the secret, the dialog opens straight on a list of those objects. It has a **Close** button and no **Delete** button:

> **Can't delete WEBHOOK_TOKEN**
> These still use it. Remove the reference from each, then delete.

Edit each listed object, remove the reference, and delete the secret again. The API answers `409` with the code `secret_in_use` and the same list in `used_by`.

A deleted secret cannot be restored. Create a new one with the same name if you need the reference to work again.

## What happens when a reference cannot be used

OpenObserve checks a reference twice: when you save the object, and when it sends the request. A reference that fails either check is never sent as text.

**When you save**, the form shows one of these messages and does not save:

| Message | Code | Cause | Fix |
|---|---|---|---|
| A referenced secret doesn't exist. | `secret_not_found` | The name is wrong or the secret was deleted. | Fix the name, or create the secret. |
| You don't have permission to use a referenced secret. Ask an admin for access. | `use_denied` | You are adding a reference to a secret you are not allowed to use. Seeing a secret in the list is not enough: you need the **use right**, which is **Get** on that secret. Nothing is saved. A reference that was already saved, and that you leave unchanged, stays valid. | Ask an admin to grant you **Get** on that secret. See [Grant the use right on one secret](#grant-the-use-right-on-one-secret). |
| A secret is sent only over https. | `insecure_transport` | The destination URL is `http`, or **Skip TLS verify** is on. A destination that skips certificate checks cannot carry a reference. | Use `https`, and turn **Skip TLS verify** off. |
| Write a reference as `{{secrets.NAME}}`, with no spaces. | `ref_typo` | A near miss such as `{{ secrets.NAME }}` or `{{secret.NAME}}`. | Write it exactly. |
| A secret can go in the URL password, path or query value, not the host. | `ref_not_allowed` | The reference sits in a part of the URL that takes none, or the destination sets its own `Host` or `:authority` header. The message names the URL even when that header is the cause. | Move the reference, or remove the header. |
| Secrets aren't available here. | `store_disabled` | No licence for the store, or a super cluster. | See [Limits](#limits-and-notes). |

These refusals happen when you click **Save**. The key icon is only a help: the tooltips in the table above stop you early, but the server makes the same checks on every save, including a save through the API. A save that fails any of them writes nothing.

The API returns the code in the field `secret_error` of the response. The status is `400` for most codes. `use_denied` and `store_disabled` answer `403`, and `fetch_failed:*` codes answer `502`.

**When it sends**, a reference that cannot be resolved stops that send. Nothing is delivered, and the error reads `a {{secrets.NAME}} reference in a destination can't be used (<code>)`. The code tells you why:

| Code | Meaning | Retried? |
|---|---|---|
| `secret_not_found` | The secret was deleted after the object was saved. | No |
| `use_denied` | The object holds a reference that no user with the use right ever saved, for example text saved before the store existed. | No |
| `insecure_transport` | The target is not `https`. | No |
| `fetch_failed:denied` | The cloud provider refused the credential. | No |
| `fetch_failed:missing` | The cloud provider has no such secret or version. | No |
| `fetch_failed:invalid` | The fetched value is shorter than 4 characters, longer than 64 KiB, or cannot be used in a header, or the **JSON key** is missing or not text. | No |
| `fetch_failed:throttled` | The cloud provider is limiting requests. | Yes |
| `fetch_failed:unavailable` | The cloud provider or the meta store could not be reached. | Yes |

## Read a secret from AWS, Google Cloud or Azure

Use a **Cloud secret** when your company already keeps its secrets in a cloud secret manager and you want one source of truth. OpenObserve only reads from the manager. It never writes there.

First add the cloud account as an **external vault**, then create a secret that points into it.

### Add an external vault

1. Go to **Settings** > **Secrets** and open the **External vaults** tab.
2. Click **New external vault**.
3. Enter a **Name** and choose the **Provider**: **AWS**, **GCP** or **Azure**. The name and the provider cannot be changed later. Then enter the settings of the provider:

| Provider | Settings | Write-only credential |
|---|---|---|
| AWS, **Access key** sign-in | **Region**, for example `us-east-1` | **Access key ID** and **Secret access key**. Use a key that can only read the secrets you need. |
| AWS, **Assume role** sign-in | **Region** and **Role ARN**, entered after the first save | None. OpenObserve creates an **External ID** when you save. Add it to the role's trust policy, then attach the role here. See [Sign in to AWS with an assumed role](#sign-in-to-aws-with-an-assumed-role). |
| GCP (Google Cloud) | None | **Service account key (JSON)**, the whole key file. |
| Azure | **Cloud** (Public, US Government or China), **Tenant ID**, **Client ID** | **Client secret** |

4. Click **Save**.
5. Use the test icon on the row of the vault.
   Expected: the message `<vault name>: credential works`, with the note **Checked with AWS, no secret read**. The test proves that the credential signs in. It does not prove that the credential may read a particular secret, so finish with [Check that a cloud secret resolves](#check-that-a-cloud-secret-resolves). If it fails, the message names the cause, for example the provider refused the credential, could not be reached, or the role's trust policy does not require the external ID.

#### Sign in to AWS with an assumed role

Choose this sign-in when you do not want to hand OpenObserve an access key. It takes two saves, because OpenObserve has to create the external ID before your role can trust it.

1. In the **New external vault** panel, enter a **Name**, choose **AWS** and set **Sign-in** to **Assume role**. The panel has only these three fields at this point. Click **Save**.
2. Open the vault again with the edit icon. The panel now shows **External ID**, a **Trust policy** snippet, **Region** and **Role ARN**. Copy the **External ID** and the **Trust policy** into the role in AWS, so the role trusts OpenObserve only when it presents that external ID.
3. Enter the **Region**, for example `us-east-1`, and the **Role ARN**, and click **Save**.
   Expected: the **Role ARN** is saved only after AWS lets OpenObserve assume the role with the external ID, and refuses it without. Until a role is attached, the row shows **Role not attached** and the test icon answers **Attach a role first.**
4. Use the test icon on the row of the vault.
   Expected: `<vault name>: credential works`.

### Create a cloud secret

1. On the **Secrets** tab, click **New secret** and choose the **Source** **Cloud secret**.
2. Choose the **External vault** you added.
3. Enter the **Locator**: for AWS the secret ARN or name, for Google Cloud the resource name `projects/<project>/secrets/<secret>`, for Azure the secret URL.
4. Optionally enter a **Version** (AWS stage label or version ID, Google Cloud version number, Azure version ID; empty means current) and a **JSON key** to read one top-level field of a JSON secret. The field must hold text. A missing field, or a field that holds a number or an object, fails with `fetch_failed:invalid`.
5. Click **Save**.
   Expected: the message `Secret <name> saved`, and a row with the source **Cloud secret**. Saving does not read the secret from the cloud, so a wrong locator is not caught here.

![New external vault panel with the AWS provider and Access key sign-in](../../../images/secrets-new-external-vault.png)

![New secret panel with Source set to Cloud secret, an External vault list, Locator, Version and JSON key](../../../images/secrets-cloud-secret.png)

Creating a cloud secret, or changing where it points, also needs permission on the **External Vaults** module. A vault cannot be deleted while a secret points into it.

### What the cloud credential may read

Give the credential you enter in the vault the least permission that reads the secrets you point to, and nothing that writes.

| Provider | Minimum permission |
|---|---|
| AWS | `secretsmanager:GetSecretValue` on each secret, and `kms:Decrypt` on the key if a customer-managed key encrypts it. For **Assume role**, the role carries these permissions. |
| Google Cloud | `secretmanager.versions.access` on each secret, which the **Secret Manager Secret Accessor** role includes. |
| Azure | **Get** on secrets in the Key Vault: the **Key Vault Secrets User** role, or an access policy with the secret permission **Get**. |

### Check that a cloud secret resolves

Testing the vault checks sign-in. Saving a cloud secret stores its location. To check that OpenObserve can fetch a value, use a dedicated test secret and an HTTPS receiver you control. Never send a production credential to a test receiver.

1. In your vault, create a test secret with the fake value `demo-cloud-token-0123456789`. Give the vault credential read access to this test secret. In OpenObserve, [create a cloud secret](#create-a-cloud-secret) named `CLOUD_TEST_TOKEN` that points to it.
2. Configure your receiver to return `200` only for `Authorization: Bearer demo-cloud-token-0123456789` and `401` otherwise. Do not log, display or echo the header.
3. Follow [Use a secret in an alert destination](#use-a-secret-in-an-alert-destination) through **Test**, using your receiver and `Bearer {{secrets.CLOUD_TEST_TOKEN}}`. Leave the destination unsaved.
4. Check the status. A `200` verifies the test secret only. A `401` means the receiver did not get the expected token. If OpenObserve reports a fetch error, check the code below.

| Code | What to check |
|---|---|
| `fetch_failed:missing` | The **Locator**, the **Version** or the secret name is wrong, or the secret was deleted in the cloud. |
| `fetch_failed:denied` | The credential in the vault lacks the permission in the table above, or the secret is in another account or project. |
| `fetch_failed:invalid` | The value is shorter than 4 characters, longer than 64 KiB, or the **JSON key** is missing or not text. |
| `fetch_failed:unavailable` or `fetch_failed:throttled` | The provider did not answer or is limiting requests. Try again. |

Close the form without saving and remove the test secret from OpenObserve and the vault. Verify production credentials only with their intended service.

## Permissions

| Action | Needs |
|---|---|
| Open **Settings** > **Secrets** and see its content | Admin or root. With OpenFGA on, a role that grants **List** on the **Secrets** module. Without it the page shows a no-access state. |
| See secrets in the list and in the picker | **List** on the **Secrets** module. **List** is module-wide: it exists only on the **All Secrets** row, so it shows every secret's name and description, and it gives no use right. |
| Put a secret in a field (**use right**) | **Get** on that secret. **Get** is per secret: tick it on the row of each secret the role may use, or on **All Secrets** for all of them. |
| Create, change or delete a secret | **Create**, **Update** or **Delete** on the **Secrets** module. |
| Create or change a cloud secret, or manage external vaults | **Update** on the **External Vaults** module. |

With OpenFGA off, only admins and root reach the secret routes.

:::warning[The use right is as strong as a read right]
A user who may use a secret can send it to any `https` address they control, for example in a destination of their own. Grant **Get** on a secret only to users you would trust to read the value.
:::

A role that has per-secret **Get** and no **List** can use the secret but cannot see it: its users get the no-access page under **Settings** > **Secrets** and an empty picker. They can still type `{{secrets.NAME}}` in a field, and the save accepts it, because the save checks **Get** on that secret. Add **List** on **All Secrets** when you want them to pick it by name.

The **Read-only** role preset gives **List** and **Get** on every secret, and **List** and **Get** on **External Vaults**. See [Read-only preset](#read-only-preset-and-secrets).

`O2_OPENFGA_ENABLED=true` is what turns role-based access control on. OpenObserve then asks an OpenFGA authorization service what each user may do, and the **IAM** > **Roles** screens grant permissions to users. It is `false` by default, and OpenFGA must be installed first. See [Enable RBAC in OpenObserve Enterprise](../identity-and-access-management/enable-rbac-in-openobserve-enterprise.md).

In the role editor, the **Secrets** module has an **All Secrets** row that covers every secret, including ones created later, and one row per secret. The per-secret rows offer **All**, **Get**, **Update** and **Delete**; **List** and **Create** exist only on the **All Secrets** row. The **External Vaults** module has one row with **All**, **List**, **Get**, **Create**, **Update** and **Delete**. Grants refer to a secret by its id, so a secret keeps its access for as long as it exists.

### Grant the use right on one secret

To let a custom role use one secret and no other:

1. Go to **IAM** > **Roles** and click the edit icon on the role.
2. On the **Permissions** tab, click the **Secrets** module in the module list. It sits under **Other**.
3. In the table, find the row of the secret, for example `WEBHOOK_TOKEN`, and tick **Get**. The **All Secrets** row at the top covers every secret, including ones created later, so leave **Get** unticked there. To let the users pick the secret from the list, also tick **List** on the **All Secrets** row. That shows them the name and description of every secret, and gives no use right on the others.
4. Click **Review Changes** to check the change, then click **Save**.
   Expected: the message **Saved 1 change in 1 module.**
5. On the **Users** tab of the role, add the users, and click **Save**.

A user with **Get** on the secret and **List** on **All Secrets** sees it in the picker without **You can't use this secret**, and can save a destination that references it. Without **List** they can save a destination that references it only by typing the reference.

### Read-only preset and secrets

The **Start from** > **Read-only (view access to all resources)** preset in the role editor stages **List** and **Get** on every module that offers them, with one exception: **Logs Unredacted Data**. A role built from it therefore lists every secret and holds the use right on every secret, including ones created later, because **All Secrets** is part of the grant. It also lists external vaults, but **Get** alone does not manage a vault, which needs **Update**.

:::warning[Read-only includes the use right on every secret]
A role built from the **Read-only** preset cannot create a destination by itself. But if you add create rights for destinations, pipelines or any other object that takes a reference, its users can send any secret of the organization to an `https` address they control. Untick **Get** on **Secrets** in that role, or tick **Get** only on the secrets those users need.

The same preset seeds the role when you create a service account and choose a new role with **Start from** set to **Read-only (view access to all resources)** (**IAM** > **Service Accounts** > **Add**). That service account then holds the use right on every secret as well.
:::

## Platform secrets

Some credentials are not part of any organization. They are instance settings that you set with environment variables on every node. Five of them accept a platform secret reference as their whole value:

| Environment variable | Used for |
|---|---|
| `ZO_SMTP_PASSWORD` | The SMTP password for email |
| `ZO_USAGE_REPORTING_CREDS` | Credentials for usage reporting |
| `ZO_SELF_PROFILES_AUTH_HEADER` | The auth header for self profiling |
| `O2_AUDIT_REPORTING_CREDS` | Credentials for remote audit reporting |
| `O2_TELEPHONY_AUTH_TOKEN` | The platform telephony token |

1. Switch to the `_meta` organization and open **Settings** > **Platform secrets**. This is the same page as **Settings** > **Secrets**, renamed in `_meta`, with the same **New secret** panel. Only root and `_meta` admins see it. Every secret of `_meta` is a platform secret.
2. Click **New secret** and create the secret there, for example `SMTP_PASSWORD`.
3. Set the variable on every node to the reference, and restart the nodes:

```bash
ZO_SMTP_PASSWORD={{secrets.SMTP_PASSWORD}}
```

   With the Helm chart, the variable goes in a different place for each setting. `ZO_SMTP_PASSWORD` goes under `auth`, and `ZO_USAGE_REPORTING_CREDS` under `config`. The chart has no entry for the other three, so add them to the top-level `extraEnv`, which reaches every pod. Quote the value. Then upgrade the release and restart each StatefulSet and Deployment of the release:

   ```yaml
   auth:
     ZO_SMTP_PASSWORD: "{{secrets.SMTP_PASSWORD}}"
   extraEnv:
     - name: O2_TELEPHONY_AUTH_TOKEN
       value: "{{secrets.TELEPHONY_TOKEN}}"
   ```

   ```bash
   helm upgrade <release> <chart> -n <namespace> -f values.yaml
   kubectl rollout restart statefulset <name> -n <namespace>
   kubectl rollout restart deployment <name> -n <namespace>
   ```
4. Check that the node accepted the reference. At startup, each node checks every platform variable that holds a reference, and logs `[secret store] <VARIABLE>: platform_ref_invalid` for a value that is not exactly one reference, or `[secret store] <VARIABLE> names platform secret <NAME>, which fails: <code>` when the secret is missing or not allowed. This check does not fetch the value, so no log line does not prove that the value can be read. For `ZO_SMTP_PASSWORD`, open an **Email** alert destination and click **Test**: an email that arrives proves that the password works. For the other variables, the first real send is the proof.

The whole value must be one reference. Anything else is refused with `platform_ref_invalid`. To rotate a platform secret, replace its value on the **Platform secrets** page. Restart nodes only when you first set a variable to a reference or change the variable. For SMTP refresh timing and vault outages, see [Rotate a secret](#rotate-a-secret).

**Before you delete a platform secret:** a node that still reads a deleted secret logs an error at startup and fails every send that uses it, and OpenObserve cannot list which variable names it, so check before you delete. Search your deployment files for `{{secrets.SMTP_PASSWORD}}` (use your secret's name), or run this on each node. It prints the names of the variables that hold a reference and never prints a value:

```bash
for v in ZO_SMTP_PASSWORD ZO_USAGE_REPORTING_CREDS ZO_SELF_PROFILES_AUTH_HEADER O2_AUDIT_REPORTING_CREDS O2_TELEPHONY_AUTH_TOKEN; do
  printenv "$v" | grep -q 'secrets\.' && echo "$v"
done
```

An open-source node treats a variable that holds a reference as unset and writes an error to its log.

## Limits and notes

- **Names:** up to 128 characters, stored upper-cased, never renamed. Lookups ignore letter case. A new secret whose name differs only in case from an existing one is refused with `secret_name_taken`. A name that objects already reference is refused with `secret_name_referenced`.
- **Values:** at least 4 characters. A value is limited to 64 KiB (65,536 bytes), local or fetched from a cloud vault, but the form and the API check only the minimum when you save. A longer value saves, and then every send that uses it fails with `fetch_failed:invalid`.
- **What is hidden:** OpenObserve hides a value by searching for its exact text. A receiver that echoes a transformed form of it, for example a base64 encoding or a hash, is not hidden.
- **Scope:** a secret belongs to one organization. A reference resolves only in the organization of the object that holds it. Platform secrets are the exception and live in `_meta`.
- **Transport:** secrets are sent over `https`. The exceptions are email, which needs `smtps` or STARTTLS, and SSH in synthetics, which needs a pinned host key.
- **Private locations:** a synthetic check that runs at a private location cannot hold a reference. Saving it is refused with `secret_private_location`.
- **Super cluster:** the secret store is off in a super cluster. The **Secrets** page says **Secrets aren't available here**, and a platform variable that holds a reference fails at send time with `store_disabled`. In a super cluster, set those variables to their literal values.
- **Text saved before the store:** if you wrote `{{secrets.NAME}}` into a field before this feature existed, that text is still sent as plain text. It becomes a real reference when a user with the use right changes the field and saves it. Re-saving the same text does not count. Change it, for example `{{secrets.token}}` to `{{secrets.TOKEN}}`. A URL that holds such an old reference is refused, not sent.
- **Two secrets that differ only in case:** an older installation can hold both. A reference to either is refused until you delete one.
- **Upgrading from a release candidate:** the 1.3.0 release candidates `v1.3.0-rc1` and `v1.3.0-rc2` already had a secret store. Stop all of their nodes before you start the new build, because running old and new nodes together is not supported. Those builds let you set allowed hosts on a secret, which the current build no longer has. A client that still sends `allowed_hosts` gets `400`.
- **Audit:** every call to the secret and external vault routes, including a list, is recorded in the [audit trail](audit-trail.md). The record carries the email of the user who made the call, and its `http_body` holds `[REDACTED: secret write]`, so the value and the credential are never part of it. See [Find who changed a secret](#find-who-changed-a-secret).

## Find who changed a secret

Every call to the secret routes is written to the `audit` stream of the `_meta` organization. To read it you need access to `_meta`. If you are not root, ask your admin to give you a role that can read the `audit` stream, with the steps in [Audit who read unredacted data](sensitive-data-redaction.md#audit-who-read-unredacted-data). Then switch to `_meta`, open **Logs**, select the `audit` stream and run this query, replacing `default` with your organization:

```sql
SELECT _timestamp, user_email, http_method, http_path, http_body
FROM "audit"
WHERE org_id = 'default'
  AND http_path LIKE 'default/secrets%'
  AND http_method IN ('POST', 'PUT', 'DELETE')
  AND http_path NOT LIKE '%/test'
ORDER BY _timestamp DESC
```

Expected: one row per create, change and delete. Reads of the list and the test icon of a vault are left out by the two filters. Remove them to see those too. `user_email` is the person who made it, `http_method` shows `POST` for a create, `PUT` for a change and `DELETE` for a delete, and `http_path` is `default/secrets` or `default/secrets/<secret id>`, or `default/secrets/backends` for an external vault. `http_body` is `[REDACTED: secret write]`.

Records are published in batches, so a row can take up to `O2_AUDIT_PUBLISH_INTERVAL` seconds (600 by default) to appear. See [Audit trail](audit-trail.md).

## Find who used a secret

Every time OpenObserve resolves a reference, it writes one `secret.fetch` row per secret to the same `audit` stream. The row says which object used the secret, never the value. The user is `system`, because the send runs without a signed-in user. Run this in `_meta`, replacing `default` with your organization and `<secret id>` with the id of the secret (the `id` field in the API response when you create or list it):

```sql
SELECT _timestamp, http_body
FROM "audit"
WHERE org_id = 'default'
  AND http_path = 'secret.fetch'
  AND http_body LIKE '%"secret_id":"<secret id>"%'
ORDER BY _timestamp DESC
```

`http_body` is a JSON text with `secret_id`, `backend_id`, `consumer` (for example `destination`), `object_id` (for example the destination name), `slot` (for example `headers.Authorization`) and `outcome` (`ok`, or the code of a failure such as `fetch_failed:missing`). To see who is allowed to use a secret, see [Permissions](#permissions).

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The **Secrets** page says **Secrets aren't available here** | The licence has no secret store, or the cluster is a super cluster. | Ask your OpenObserve contact whether your licence includes the secret store. In a super cluster the store is off. |
| The **Secrets** page is empty or says you have no access, and you know secrets exist | You are not an admin and your role has no **List** permission on **Secrets**. | Ask an admin to grant it. See [Permissions](#permissions). |
| There is no **Secrets** entry under **Settings** | You run the open-source build. | The secret store is an Enterprise feature. |
| **Save** on a destination says **A referenced secret doesn't exist.** | Typo, or the secret was created in another organization. | Create it in this organization, or fix the name. |
| The picker lists a secret greyed out with **You can't use this secret** | You can list it but lack **Get** on it. | Ask an admin for the use right. |
| The delete dialog says **Can't delete** | Objects still reference it. | Remove the references first. |
| **Test** works but a real alert fails with a code in brackets | The secret changed or was removed after the test. | Match the code against the table in [What happens when a reference cannot be used](#what-happens-when-a-reference-cannot-be-used). |
| An external vault test fails with **The role's trust policy doesn't require the external ID.** | The trust policy in AWS lacks the condition. | Paste the **Trust policy** snippet shown in the vault panel into the role. |
| A text with `{{secrets.NAME}}` arrives as plain text | The field does not resolve references, or the text predates the store. | See [Where you can use a reference](#where-you-can-use-a-reference) and the note on text saved before the store. |
| A user's save fails with `503` and `authz_unavailable` | The permission service did not answer. | Try again. The store never guesses a permission. |

## FAQ

**Can I read a secret back after I save it?**
No. No screen and no API returns the value. You can replace it, see when it was updated and by whom, and see which objects use it. See [Rotate a secret](#rotate-a-secret).

**Why is my secret name in upper case?**
OpenObserve stores every name in upper case and ignores case when it looks a name up, so `{{secrets.webhook_token}}` and `{{secrets.WEBHOOK_TOKEN}}` are the same secret. See [Limits and notes](#limits-and-notes).

**What if I delete a secret that a destination uses?**
The delete is refused while an object references it. See [Delete a secret](#delete-a-secret).

**Who can use a secret?**
Anyone with **Get** on it, in the organization it belongs to. Grant it carefully. See [Permissions](#permissions).

**Can one secret serve several integrations?**
Yes. Any object in the organization can reference it, if the person who saves the object has the use right.

**Does a rotation need a restart?**
No. That includes platform secrets. A restart is needed only when you first set a platform variable to a reference, or change the variable. See [Rotate a secret](#rotate-a-secret) and [Platform secrets](#platform-secrets).

**Do I need a cloud account?**
No. A **Local value** secret needs nothing outside OpenObserve. See [Create a secret](#create-a-secret).

## Related pages

- [Alert destinations](alert-destinations.md)
- [Cipher keys](cipher-keys.md)
- [Sensitive data redaction](sensitive-data-redaction.md)
- [Audit trail](audit-trail.md)
- [Role-based access control](../identity-and-access-management/role-based-access-control.md)
