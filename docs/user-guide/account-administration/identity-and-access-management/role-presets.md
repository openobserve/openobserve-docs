---
title: Role Presets and Companion Grants
metaTitle: Role presets and companion grants in OpenObserve
description: Build a custom role from built-in and job presets, see which extra permissions a grant needs, review changes before saving, and see member counts per role.
---

# Role Presets and Companion Grants

Setting up a custom role module by module is slow, and it is easy to grant something that cannot work on its own. For example, a role that can create alerts but cannot read streams or destinations fails at the first save. The role editor has three helpers for this:

- **Presets**: a panel that adds a ready-made set of permissions to a role, either a built-in read-only set or a set named after a job such as **Alert Manager**.
- **Companion grants**: warnings that name every permission another permission needs in order to work (for example, alerts need **Streams** access), with one click to add them. See [Companion grants](#companion-grants).
- **Review Changes**: a drawer that groups your unsaved changes by module and says in plain words what each one gives or takes away.

The roles list also shows how many users and how many service accounts each role has, and each count opens the matching tab.

:::info[Availability]
Roles and permissions are available in **Enterprise Edition** (with RBAC enabled) and **Cloud**. In the open source edition there is no RBAC and these screens do not exist. See [Role-Based Access Control](role-based-access-control.md).
:::

## Before you start

- RBAC is enabled. On Enterprise, follow [Enable RBAC](enable-rbac-in-openobserve-enterprise.md) first. Cloud is ready to use.
- You are `root` or an **Admin** of the organization (or hold the **Roles** permission).
- You are in the organization where the role will live. Roles belong to one organization.

## Create a role from a preset

You can start from a preset when you create the role, or add presets to a role that already exists.

### Option A: start from a preset in the New role dialog

1. Go to **IAM > Roles** and click **New role**.
2. Enter **Name** (letters, digits and `_`, no spaces). For this example, use `alert_owners`.
3. In **Start from**, pick **Alert Manager**. The list also contains **Custom (empty role)**, **Read-only (view access to all resources)**, the other job presets and the built-in presets listed [below](#what-each-preset-grants).
4. Click **Save**. The role is created and the preset's permissions are saved with it in one action. You land on the role's **Permissions** tab, where the permissions are already listed. If the permissions cannot be saved, a warning reads **The role was created, but its preset permissions were not saved. Review them and select Save.** and they stay staged on the page until you click **Save**.

### Option B: add a preset to a role you are editing

1. Go to **IAM > Roles** and click the role name or its **Edit** icon.
2. Stay on the **Permissions** tab, **Role Overview**. The **Presets** panel opens on the right the first time. If you closed it, click the **Show Presets** icon at the top right of **Role Overview**.
3. Click a preset to open its detail. The panel is grouped as **Security**, **Built-In** and **By Job**.

![Presets panel listing Security, Built-In and By Job presets with the number of permissions each would add](images/role-presets-panel.png)

A preset only adds. It never removes a permission the role already has, and it skips permissions the role already holds, directly or through a wider grant. A preset whose permissions are all there shows an **In Role** badge.

### Add the preset and save

The next steps use **Alert Manager** on a role you are editing (Option B), so you can see the review step. With Option A the preset is saved for you at creation.

1. Click **Alert Manager**. The detail reads **Adds 5 permissions in 4 modules. Write access in Alert Folders, Destinations, and Templates.** It lists each module with its permissions, and shows **Reads every stream in this organization, including new ones.** and **Nothing will be missing after you add it.**

    ![Alert Manager preset detail listing Alert Folders, Destinations and Templates with All, and Streams with List and Get](images/role-preset-detail.png)

2. Click **Add 5 Permissions**. A toast reads **Alert Manager: 5 permissions added. Review Changes before you save.** The role overview now shows four module cards (Streams, Templates, Destinations, Alert Folders) and the header says **5 Permissions** once saved.
3. Click **Review Changes** in the footer. The drawer is titled **Unsaved Changes** and says **4 changes in 4 modules**. Streams **List** and **Get** are one row, which is why five permissions make four changes.

    ![Review Changes drawer listing the four staged changes grouped by module](images/role-review-changes.png)

4. Click **Save** (in the drawer or the footer). Expected result: a toast **Saved 4 changes in 4 modules.** and the role overview reads **5 Permissions**.
5. Open the **Users** and **Service Accounts** tabs, tick the members who should get the role, and click **Save**.

### Check that the role works

1. Create a test user (**IAM > Users**) with a fake address, give them the `alert_owners` role, and sign in as that user in a private browser window.
2. Open **Alerts** and create an alert: you can pick a stream, pick a destination and save. This works because the preset carried the permissions the alert form needs.
3. To see a companion grant at work, edit the role, undo **Destinations** in **Review Changes** and save. The same user now sees an empty destination list and cannot finish the alert. Add the permission back and save.
4. Delete the test user when you are done.

If you change your mind before saving, click **Undo** on a row, or **Undo All** in the drawer. A preset can only be added once per click: a lock stops a double click from applying it twice. If you removed a permission on this visit and a preset puts it back, the button reads **Keep 1 Permission** instead of **Add**.

## What each preset grants

All job-preset grants are module-wide: they cover every item of the module in the organization, including items created later.

### Built-in presets

| Preset | What it adds |
|---|---|
| **Read-Only** | List and Get on every top-level module the organization has, except a few modules a preset never grants (for example unredacted logs). |
| **Database Monitoring Viewer** | Get on the database-monitoring metric streams, List on metrics, plus the Database Monitoring module. |
| **Kubernetes Viewer** | Get on the Kubernetes metric streams, plus List on metrics. |
| **RUM Viewer** | Get on the RUM log streams, List on logs, plus source maps. |
| **Product Analytics Editor** | RUM Viewer plus create, update and delete on RUM Product Analytics. |

The stream-based presets load your stream list when you open them. If the load fails the panel shows **Retry**. A message tells you how many of the preset's streams exist in your organization.

### Job presets

| Preset | Grants |
|---|---|
| **Alert Manager** | Alert Folders, Destinations and Templates: **All**. Streams: **List** and **Get**. |
| **Alert Viewer** | Alert Folders, Destinations and Templates: **List** and **Get**. |
| **Dashboard Editor** | Dashboard Folders: **All**. Streams: **List** and **Get**. |
| **Dashboard Viewer** | Dashboard Folders and Streams: **List** and **Get**. |
| **Pipeline Editor** | Pipelines and Functions: **All**. Streams and Enrichment Tables: **List** and **Get**. |

A job preset is hidden when your organization does not have one of its modules.

### Security presets

These appear in the **Security** group. A preset is hidden when the organization does not have one of the modules it needs, so you may see fewer than four.

| Preset | Grants |
|---|---|
| **SOC Analyst** | Security and Incidents: List, Get and Update (triage). Alert Folders and Enrichment Tables: List and Get. No stream grant. |
| **Detection Engineer** | Security: List, Get and Create. Incidents: List and Get. Alert Folders, Functions, Pipelines and Enrichment Tables: **All**. Streams: List and Get. |
| **Security Admin** | Security, Incidents, Alert Folders, Enrichment Tables, Cipher Keys, Functions and Pipelines: **All**. Streams: List and Get. |
| **Security Viewer** | Security, Incidents and Alert Folders: List and Get. No stream grant. |

The number on each preset card (for example **+5** on **Alert Manager**) is how many permissions it would add to this role right now. It drops as the role gains permissions.

:::warning[Job presets read every stream]
Streams **List** and **Get** in a job preset are on all streams, the same scope as **Read-Only**. The detail panel says so before you add it. If a role must read only some streams, undo the **Streams** row in **Review Changes** and grant **Get** on single streams as described in [Narrow stream access](#narrow-stream-access).
:::

## Companion grants

Some permissions only work together with another one. OpenObserve checks the role you are building and names what is missing. Today these rules exist:

| If the role can... | It also needs | Why |
|---|---|---|
| Create, update or have **All** on **Alert Folders** (or on one folder or alert) | **Streams** List and Get | The server checks stream access when an alert is saved. |
| Same | **Destinations** List and Get | The alert form lists destinations. |
| Create, update or have **All** on **Destinations** | **Templates** List and Get | Every destination needs a message template. |
| Get, create, update or **All** on **Dashboard Folders** | **Streams** List and Get | Panels query streams. |

How the check reads your grants:

- **List** is only met by a module-wide **List** or **All**, because the server checks List on the whole module. **Get** is met by Get on any item, or by **All**.
- For **Streams**, List must cover every stream type the role reads. **Get** on a log stream needs **List** on logs (or on every stream). **List** on metrics does not help.
- Destinations and templates need **Get** as well as **List**. The server shows only the items the user can Get, so List alone gives an empty picker.
- Rules do not chain. Adding Destinations List and Get does not trigger the Destinations rule. Only create, update or All does.
- A rule never flags a module your organization does not have.
- The rules only warn. Nothing is added until you click.

### See and fix the gaps

1. Edit a role and open **Alert Folders**. In the row **All Alert Folders**, tick **All**. The **Review Changes** button in the footer shows an amber warning icon.
2. Click **Review Changes**. At the bottom of the drawer a box reads **Not added yet · 2 modules** and names **Streams: List and Get, Destinations: List and Get**. Expand it with the arrow.
3. For each module you can click **Add**, or click **Add All** to stage them all. For Streams you also see **Open Streams**.

    ![Review Changes drawer with a Not added yet box listing Streams and Destinations that Alert Folders needs](images/role-companion-grants.png)

4. After **Add All**, the drawer shows **Streams: List** and **Destinations: List and Get** as new changes marked **Needed by Alert Folders**, and the box reads **Not added yet · 1 module** with **Streams: Get**.
5. Click **Open Streams**, tick **Get** on the streams this role may read, and review again. The box disappears when nothing is missing.

**Add All** never grants **Get** on every stream. Only the streams you pick get **Get**, so a hand-built role cannot widen to all streams by one click. A job preset is different: it opens every stream and tells you so before you add it.

### Narrow stream access

A job preset opens every stream. To give a role only some streams:

1. In **Review Changes**, click **Undo** on the **Streams** row. This takes back both **List** and **Get** on every stream. (Or untick them in the **Streams** module.)
2. Open the **Streams** module and, for each stream type the role reads (for example **Logs**), tick **List** on the whole type. List must be granted on the whole module for that type, because the server checks it that way. A List on one stream is not enough, and a List on **Metrics** does not cover **Logs**.
3. Expand the stream type and tick **Get** only on the streams the role may read.
4. Click **Review Changes**. The **Streams** row lists your **List** and the named **Get** grants, and the **Not added yet** box does not mention **Streams**. Save.

## Review Changes in detail

- The **Review Changes** button is always in the footer. It is disabled with nothing to review, and hidden in the **JSON** view of the role.
- Changes are grouped by module. A row that removes access says what is lost, for example **Can no longer create, edit, and delete every notification template.**
- A row that another module needs says **Needed by Alert Folders**. Hover for the full reason.
- A removal that a wider grant still covers says **No access change: a wider grant still allows this.**
- While a save runs, the permission controls are locked, and Save waits for a preset that is still loading its streams.
- If a preset is still loading, the **Table** and **JSON** switch is locked so a JSON snapshot cannot drop it.
- The save toast counts the same rows as the badge on **Review Changes**: **Saved 4 changes in 4 modules.** A save that only changes members says **Updated role successfully!**

## Find the module you want

The **Filter Modules** box matches the module name, its group (for example **Alerting**) and common task words. Typing `slack` finds **Destinations**, `funnel` finds **RUM Product Analytics**, and `alerting` shows the whole Alerting group. Words of one character are ignored. When nothing matches, the editor suggests searching by module, group or task, for example `slack`, `panel` or `token`.

## See who is in each role

On **IAM > Roles** the table shows a **Users** and a **Service Accounts** count for every role.

![Roles list with Users and Service Accounts counts per role](images/roles-list-member-counts.png)

- **Users** counts people only. Service accounts used to be included in this number, so after an upgrade the Users count can be lower than before.
- **Service Accounts** counts the accounts you created. System service accounts, such as the one used by the SRE agent, are left out of both counts because the role's tab hides them.
- Click a count to open that role on the **Users** or **Service Accounts** tab. A count of 0 is shown in a muted style.
- The **Service Accounts** column appears when service accounts are enabled on the instance and their list loaded. If it fails to load, the column is hidden and **Users** goes back to counting every member of the role.
- A user who can list roles but not service accounts gets no access-denied message from this page; the column is simply missing.

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| The alert form's **Destination** picker is empty. | The role has Destinations List but not **Get** on the destinations. | Add **Get** on Destinations (use **Add** in **Review Changes**, or the **Alert Viewer** preset). |
| Saving an alert fails with `403`. | The role lacks **Streams** Get for the stream the alert queries. | Grant **Get** on that stream, and **List** on the stream type. |
| A dashboard opens but its panels are empty. | The role has Dashboard Folders but no Streams access. | Add Streams List and Get. |
| The preset card shows **In Role**. | Every permission of the preset is already in the role, directly or through a wider grant. | Nothing to do. |
| The preset detail shows **Still missing after adding**. | The role still lacks a companion grant the preset itself does not include (for example a module-wide List). | Add it from the list shown, or pick a wider preset. |
| A preset is missing from the list. | Your organization does not have one of its modules. | None. It reappears when the module exists. |
| **Add** is replaced by **Nothing To Add**. | The role already has the whole preset. | None. |
| After creating a role from a preset, a warning says the preset permissions were not saved. | The automatic save of the preset failed. The role exists and its permissions are staged. | Open **Review Changes** on the Permissions tab and click **Save**. |
| Users count dropped. | Service accounts are now counted separately. | Click the **Service Accounts** count. |

## Limits and notes

- Presets and warnings run in the browser, and the save request keeps the same shape as before: `PUT /api/<org>/roles/<role>` with the permissions to add and remove and the members. Scripts and Terraform are unaffected.
- Companion rules cover alerts, destinations, templates and dashboards. A role can still lack other dependencies the checker does not know about, so test a new role as a user of that role.
- Presets are not templates that stay linked. After you add one, the permissions are ordinary grants. Later changes to the preset do not change your role.
- Permissions on items (one alert folder, one stream) are never widened by a preset, but module-wide grants in a job preset cover items created later.

## FAQ

**Is there a preset in open source?** No, roles need RBAC, which is Enterprise and Cloud only.

**Does Alert Manager give access to all streams?** Yes, List and Get on every stream, because saving an alert checks stream access. [Narrow stream access](#narrow-stream-access) if that is too wide.

**What does Add All do?** It stages the missing companion permissions. It adds Streams List but not Streams Get. You choose the streams with **Open Streams**.

**Why does the drawer say "Needed by Alert Folders"?** That grant was added because Alert Folders cannot work without it. Undo it only if you will give the role that access another way.

**Are changes saved when I click Add?** No. They stay unsaved until you click **Save**.

**How do I see which service accounts have a role?** Click the number under **Service Accounts**.

## Related pages

- [Role-Based Access Control (RBAC)](role-based-access-control.md)
- [Service Accounts](service-accounts.md)
- [Enable RBAC in Enterprise](enable-rbac-in-openobserve-enterprise.md)
- [Alert permissions](role-based-access-control.md#alert-permissions)
