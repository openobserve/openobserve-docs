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
- **Scorers**: Control access to scorers, such as an LLM judge.
- **Online Eval Jobs**: Control access to online evaluation jobs.

Each of these resources supports entity-level permissions, so you can grant access to a specific provider, scorer, score config, or eval job rather than every entity of that type.

![Custom role editor permission list showing the LLM Evaluations resources (LLM Providers, Score Configs, Scorers, Online Eval Jobs)](images/llm-rbac.png)

**To grant access to a specific LLM evaluation entity**:

1. From the **IAM** panel, select **Roles** and click the edit icon on a custom role.
2. In the permission list, select the resource you want to restrict, for example **LLM Providers**.
3. Choose the specific entities to grant access to from the entity list.

![Entity selection for LLM Providers within the custom role editor](images/llm-provider-rbac.png)

List views respect these permissions: when a user lists providers, score configs, scorers, or eval jobs, OpenObserve returns only the entities the user is permitted to view.

## RUM Product Analytics Permissions

[Product Analytics](../../data-exploration/rum/product-analytics.md) is available in every edition, but these permissions apply only where RBAC is available, which is Enterprise and Cloud. In Open Source every user has full access to Product Analytics.

Product Analytics has one module of its own in the custom role editor, **RUM Product Analytics** (`rum_analytics`), in the **Other** group of the module list. It controls who can change the definitions that Product Analytics stores, and it works together with read access to the RUM data:

| What the user does | What the role needs |
|---|---|
| Open Product Analytics and view named events, saved funnels and app filters | Read access to the `_rumdata` stream. |
| Open a heatmap with its page picture | Read access to the `_rumdata` and `_sessionreplay` streams. The **RUM Viewer** preset includes both. Without `_sessionreplay` the clicks are ranked but the page picture is missing. |
| Create a named event or a saved funnel | **Create** on the **RUM Product Analytics** module, for the whole organization. |
| Edit or rename a named event or a saved funnel, and save app filters | **Update** on the module. App filters are saved with a `PUT`, so they need **Update** only. |
| Delete a named event or a saved funnel | **Delete** on the module. |

The module has no **List** or **Get** permission, because reading these definitions is checked against the `_rumdata` stream instead. The module permission applies to the organization as a whole, not to a single named event or funnel.

![Role editor with the RUM Product Analytics module open, showing Create, Update and Delete granted and no List or Get](images/rum-product-analytics-role.png)

When you create a custom role, **Start from** offers two presets that set this up for you:

- **RUM Viewer**: Read-only access to the RUM streams, session replays and source maps.
- **Product Analytics Editor**: **RUM Viewer** plus creating, editing and deleting named events and saved funnels.

A user who can read RUM data but has no module permission can open every Product Analytics view. The app does not know the role is read-only until a save is refused, so the **New event** and **New funnel** buttons are shown at first. After that, the read-only state is kept per list, for that app:

- A refused named-event save shows **Your role can view but not change named events (RUM Product Analytics permission)**. It locks the named events list and the app filters drawer, which share that permission: **New event** is hidden and the edit, delete and duplicate actions are disabled.
- A refused funnel save shows **Your role can open but not change saved funnels (RUM Product Analytics permission)** and locks the saved funnels list only. **New funnel** stays visible for a role that can read `_rumdata`, because it only starts an unsaved draft, but saving that draft is refused the same way. A role that cannot read `_rumdata` does not see **New funnel**.
- A refused app filters save turns the drawer into a read-only view.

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
