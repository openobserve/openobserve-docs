---
title: Role-Based Access Control (RBAC)
description: >-
  Manage fine-grained access in OpenObserve with OpenFGA-based RBAC—roles,
  permissions, service accounts, and user groups.
---
This guide provides an overview of Role-Based Access Control (RBAC) and its features in OpenObserve.

:::info[Availability]
This feature is available in Enterprise Edition and Cloud. Not available in Open Source.

- **Enterprise version**: RBAC requires manual configuration using [OpenFGA](https://openfga.dev/api/service). Learn more about [enabling RBAC in OpenObserve Enterprise](enable-rbac-in-openobserve-enterprise.md).
- **Cloud version**: RBAC is preconfigured and does not require setup.
- **Open-source version**: RBAC is not supported. All users have unrestricted access to all features.
:::

## Overview

OpenObserve uses RBAC to manage what actions users can perform based on their assigned roles. Instead of giving all users the same level of access, RBAC ensures that each user can only access the features and data relevant to their role.


## How OpenObserve Implements RBAC

OpenObserve uses OpenFGA, an authorization system, to manage role-based access control.

### Workflow

1. OpenObserve sends API requests to the OpenFGA server to store and retrieve RBAC-related data.
2. The OpenFGA server maintains role relationships and permissions in a database.
3. When a user attempts to perform an action, OpenObserve queries OpenFGA to check whether the action is allowed.
4. OpenFGA evaluates the role relationships and returns a **true** or **false** response:
<br> **True**: The user can perform the action.
<br> **False**: The user cannot perform the action.


## RBAC in OpenObserve  

RBAC in OpenObserve is managed through the **Identity and Access Management (IAM)** panel, which provides features for administering users, roles, service accounts, and user groups.

## Permissions

RBAC permissions define what actions users can perform:

- **List**: View records without modification.
- **Get**: Retrieve specific details of a resource.
- **Create**: Add new resources.
- **Update**: Modify existing resources.
- **Delete**: Remove resources.

## Roles

### Predefined User Roles

OpenObserve provides the following predefined roles:

- **Admin**: Full access to all settings and data, including user management.
- **Editor**: List, get, create, update, and delete access. Cannot manage users.
- **Viewer**: Read-only access. No create, update, or delete permissions.
- **User**: No access. Receives an "Unauthorized Access" warning upon login.

**Note:** The **Root User** is the highest-privileged account in OpenObserve with full access across all organizations. Each OpenObserve installation has one root user, created during setup by providing the email and password as environment variables.

### Custom User Roles

Admins can create custom user roles in OpenObserve to define more granular access policies.

**To create a custom role**:

1. Go to the **IAM** panel and select the **Roles** section.
2. Click the **New role** button.
3. Enter the custom role name. Use only alphanumeric characters (A-Z, a-z, 0-9) and underscores (_). Spaces are not allowed. **Custom role names must not match predefined roles such as Admin, Editor, Viewer, or User**.
4. Optionally, pick a preset in **Start from**, such as **Read-only (view access to all resources)**, to pre-select permissions. The default is **Custom (empty role)**.
5. Click **Save**.
6. Click the edit icon on the custom role. Use the **Permissions** tab to grant access per module, and the **Users** and **Service Accounts** tabs to assign members.
7. Click **Review Changes** to check pending changes, then click **Save**.

![IAM Roles list with the docs_viewer and docs_editor custom roles](../../../images/rbac1-custom_roles-v2.png)

## Alert Permissions

Alerts take their permissions from the folder they are in. In the role editor, alerts are not a module of their own: grant access in the **Alert Folders** module, either on **All Alert Folders**, on one folder, or on single alerts inside a folder.

An action on one alert needs the matching permission on that alert's folder or on the alert itself:

| Action on one alert | API call | Permission needed |
| ------------------- | -------- | ----------------- |
| Open it | `GET /api/v2/{org}/alerts/{alert_id}` | **Get** |
| Edit it | `PUT /api/v2/{org}/alerts/{alert_id}` | **Update** |
| Delete it | `DELETE /api/v2/{org}/alerts/{alert_id}` | **Delete** |

These rules apply to custom roles. Admin and Editor have full access to alerts, and Viewer can open them, without any grant. Security (SIEM) detections also need the **Security (SIEM)** permission, and deleting a composite alert also needs access to the alerts it combines.

A permission on a folder covers every alert in it, wherever the request comes from. A permission granted on a single alert is checked against the folder named by the `folder` query parameter, for example `?folder=<folder_id>`; without it, OpenObserve assumes the `default` folder. Pass the alert's folder in API calls when the role grants single alerts.

For example, to let a service account used by Terraform create, update and delete every alert, grant **All** on **All Alert Folders**, and **Get** on every stream its alerts query: saving an alert is refused if the account cannot read those streams. Users who edit alerts in the UI also need **List** on streams and **List** and **Get** on destinations to fill in the alert form. When you grant write access to alert folders, the role editor offers to add the destination permissions and stream **List**; pick stream **Get** per stream.

## LLM Evaluations (AI Observability) Permissions

OpenObserve also supports fine-grained RBAC for LLM Evaluations (AI Observability) resources. When you edit a custom role, these resources appear as modules in the **AI** group of the module list, alongside other modules such as streams, dashboards, and folders:

- **LLM Providers**: Control access to the LLM providers used for AI evaluations.
- **Score Configs**: Control access to scoring configurations.
- **Scorers**: Control access to scorers, such as an LLM judge or a code scorer.
- **Online Eval Jobs**: Control access to online evaluation jobs.
- **Datasets**: Control access to evaluation datasets.
- **Experiments**: Control access to experiments and their comparisons.
- **Model Pricing**: Control access to LLM model price definitions, the pricing gaps list, and the built-in price sync.

Each of these resources supports entity-level permissions, so you can grant access to a specific provider, scorer, score config, eval job, dataset, or experiment rather than every entity of that type. For which permission each action in the AI Observability pages needs, see [AI Observability: who can do what](#ai-observability-who-can-do-what).

![Custom role editor permission list showing the LLM Evaluations resources (LLM Providers, Score Configs, Scorers, Online Eval Jobs)](images/llm-rbac.png)

**To grant access to a specific LLM evaluation entity**:

1. From the **IAM** panel, select **Roles** and click the edit icon on a custom role.
2. In the permission list, select the resource you want to restrict, for example **LLM Providers**.
3. Choose the specific entities to grant access to from the entity list.

![Entity selection for LLM Providers within the custom role editor](images/llm-provider-rbac.png)

List views respect these permissions: when a user lists providers, score configs, scorers, eval jobs, datasets, or experiments, OpenObserve returns only the entities the user is permitted to view.

### AI Observability: who can do what

In the open-source edition there is no role system: every signed-in user can do everything on the AI Observability pages. On Enterprise and Cloud, the predefined **Admin** and **Editor** roles can do all of it, and **Viewer** can only read. A custom role needs these permissions, set in **IAM** > **Roles**:

| You want to | Permission a custom role needs |
|---|---|
| See prices, **Pricing gaps**, and the built-in price status | **Model Pricing**: List |
| Create, edit, mute, or sync prices (**Create price**, **Keep prices**, **Mute**, **Sync built-in prices**) | **Model Pricing**: Update. Delete a price: Delete. **Test match**: Create |
| Create a cost alert | **Alert Folders**: Create (the first cost alert creates the **AI budgets** folder) and the permission to add alerts to that folder, plus stream **Get** on the traces stream it reads. See [Alert Permissions](#alert-permissions) |
| Add or edit an LLM provider, **Test Connection** | **LLM Providers**: Create, Update |
| Create or edit a score config | **Score Configs**: Create, Update |
| Create or edit a scorer, **Run test** | **Scorers**: Create (including **Run test**), Update. A judge also needs read access to its provider |
| Create an eval job | **Online Eval Jobs**: Create, plus read access to the stream and to the scorers it uses |
| Activate, pause, resume, edit, or run an eval job once | **Online Eval Jobs**: Update |
| See **Spend today** on the jobs list | Read access to the `_evaluator` stream. Without it the column reads **No access** |
| Create a dataset and its items, run an experiment, report records, finalize | **Datasets**: Create, Update. **Experiments**: Create, Update (records and `finalize` are updates) |
| Open an experiment and **Compare** | **Experiments**: Get, List |

An entity-level grant (one scorer, one job) works like a resource-level one for that entity. For a hands-on walk-through of these actions, see the [AI Observability guide](../../../integration/ai/ai-observability-journey.md).

## Permissions for sensitive data and secrets

Three modules protect sensitive data. They appear in the role editor and apply to custom roles. Only **Logs Unredacted Data** is left out of the **Read-only** preset. The preset stages **List** and **Get** on every module that offers them, including **Secrets** and **External Vaults**, so a role built from it can use every secret. The same applies to a role you create from **IAM** > **Service Accounts** > **Add** with **Start from** set to **Read-only**.

| Module (group) | What it controls | Columns you can use |
| -------------- | ---------------- | ------------------- |
| **Logs Unredacted Data** (**Data**) | Whether a user reads the original values of a logs stream that has query-time redaction patterns. Admin and Editor roles do not carry it. | **All**, **Get** |
| **Secrets** | Which stored secrets a user can list (**List**), put in a reference (**Get**) and create, change or delete. | The **All Secrets** row has **All**, **List**, **Get**, **Create**, **Update** and **Delete**. The row of one secret has **All**, **Get**, **Update** and **Delete**. |
| **External Vaults** | Who manages the cloud accounts that secrets can read from, and who creates cloud secrets. One row, no individual vaults. | **All**, **List**, **Get**, **Create**, **Update**, **Delete**. **Update** is the one that is checked. |

See [Let a role read unredacted logs](../management/sensitive-data-redaction.md#let-a-role-read-unredacted-logs) and [Permissions for secrets](../management/secrets.md#permissions).

## Service Accounts  

A service account in OpenObserve is a non-human account used for API access, automation, and integrations. Each service account is assigned a **token** for authentication.

- **Enterprise and Cloud versions**: Service accounts have no permission by default. Admins must assign roles to the service accounts explicitly.
- **Open-source version**: Service accounts have full access by default.

**To add a service account**:

1. From the **IAM** panel, select **Service Accounts**.
2. Click **New service account**.
3. Enter the **Service account name** (lowercase letters, numbers and hyphens), and optionally pick roles and user groups.
4. Click **Save**.
5. A **token** is generated for the service account and shown once.
6. If you did not pick roles or groups, assign the necessary **roles** and **permissions**. See [Service Accounts](service-accounts.md). This step is required for the service account to make API calls and access specific services in OpenObserve.

![IAM Service Accounts list with a docs-ingest-bot service account and redacted tokens](../../../images/rbac2-service-account-v2.png)

**Note:**

- You can generate a new token at any time with **Rotate Token** in the service account's row on the Service Accounts page.
- Ensure that the assigned roles provide only the minimum required access based on the use case.

## User Groups

User groups allow admins to manage permissions collectively.

**To add user groups**:

1. From the **IAM** panel, select the **User Groups** section.
2. Click the **New user group** button, add a group **Name**, and click **Save**.
3. To add users to the group and assign roles, click the edit icon.
4. From the **Roles, Users,** and **Service Accounts** tabs, select the list of users and service accounts that need to be assigned with appropriate roles.
5. Click **Save**.

![IAM User Groups list with the docs_sre_team group](../../../images/rbac3-user-groups-v2.png)

## Users

Users are organization members with assigned roles that determine their access and actions within OpenObserve. Their permissions depend on the role assigned to them, such as **Admin, Editor, Viewer, User,** or **Root User**.

**Note:** Only the **root** user and **Admin** users can add users to an organization. With RBAC enabled, roles that have the matching Users permission can also add them. <br>

![IAM Users list with role summary cards and the New user button](../../../images/rbac4-add-users-enterprise-v2.png)

**To add a user to an organization**:

1. Navigate to **IAM > Users**.
2. Click **New user**.
3. Enter the user’s email address. <br>
   ![New user dialog with email, role and custom roles](../../../images/create-user-IAM-v2.png)
4. Select one of the predefined roles- **Admin**, **Editor**, **Viewer**, or **User**.
5. Optionally, assign one or more custom roles to extend permissions.
6. Click **Save**.
7. If the user does not already exist, you will be prompted to set a password, first name, and last name. <br>
If the entered email address already belongs to an existing user, the system will show a message:
`User is already part of the organization`. <br>
![New user dialog asking for password, first name and last name](../../../images/create-user-IAM-password-v2.png)

After you save the changes, the new user gets listed in the **Users** page.<br>
Use the Actions column to edit and delete the user. 

**Note:** In the **Cloud version**, Admin and root users click **Invite members**, enter email addresses separated by commas or semicolons, select a role, and click **Send invites**. <br>
![Invite_users_o2cloud](../../../images/rbac-invite-users-o2cloud.png)
