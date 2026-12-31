---
title: Organizations
description: In OpenObserve, organizations group streams, users, and functions. Each user must select an organization to access and manage data and resources.
---

This guide explains how organizations work in OpenObserve. It covers organization types, creation methods, identifiers, access control, and limitations. 

## Overview   
Organizations provide logical boundaries for separating data, users, and access controls, enabling secure multi-tenant usage in a single OpenObserve deployment.

> You will encounter the concept of organization when you first log in or [ingest data into a stream](../../data-processing/streams/streams-in-openobserve.md#ingest-data-into-stream). To send data into OpenObserve, you must specify the **organization identifier** in your ingestion endpoint. 

![IAM Organizations list filtered to one organization, with the New organization button](../../../images/organization-in-openobserve-v2.png)

## Organization types

OpenObserve supports two types of organizations:

- **Default organization:** Automatically created for each user upon account creation. Typically named **default** and owned by the user. The UI labels it as type **default**.
- **Custom organization:** Any organization other than the **default**. These are created manually using the UI or ingestion (if enabled). Displayed in the UI as type **custom**.

### _meta organization
**_meta Organization** is considered as a **custom** organization. It is a system-level organization that exists in both single-node and multi-node (HA) deployments. 

- The **_meta** organization provides visibility into the health and status of the OpenObserve instance, including node metrics, resource usage, and configuration across all organizations. 
- Use the **IAM > Roles > Permission** in the **_meta** organization to manage users across all organizations and control who can list, create, update, or delete organizations.

## Who can access

:::note
In OpenObserve, access to organization-level operations, such as listing, creating, updating, or deleting organizations, depends on the deployment mode.

**Access in the open-source mode.** Any authenticated user can create new organizations using the **New organization** button in the UI.

**Access in the enterprise mode with RBAC enabled.**

- Access to organization management is strictly controlled through RBAC, which must be configured in the _meta organization.
- The **root** user always has unrestricted access to all organizations, including **_meta**.
- Only roles defined in **_meta** can include permissions for managing organizations.
- The **organization** module is available in the role editor only within the **_meta** organization. 
:::

## How to grant organization management access?
To delegate organization management to users in enterprise mode:

1. Switch to the **_meta** organization.
2. Go to **IAM > Roles**.
3. Create a new role or edit an existing one.
4. In the **Permissions** tab, locate the Organizations module.
5. Select the required operations:

    - **Create**: Add new organizations
    - **Update**: Modify organization details

    :::note[Note]
    By default, OpenObserve displays the list of organizations a user belongs to. You do not need to explicitly grant permission to view or retrieve organization details.
    :::

6. Click **Save**. <br>
![Grant Organization Management Access in OpenObserve](../../../images/organization-role-permission.png)

Once this role is assigned to a user within the **_meta** organization, they will have access to manage organizations across the system.


## Create an Organization

### From the User Interface
To create a new organization:

1. Navigate to **IAM > Organizations**.
2. Click **New organization**.
3. Enter the organization name (alphanumeric characters, spaces and underscores only) and click **Save**. <br>
![New organization dialog with the organization name field](../../../images/organization-create-new-v2.png)

Who can do this depends on the edition, as described in [Who can access](#who-can-access). In open source, any signed-in user can. In Enterprise with RBAC enabled, `root` can by default, and other users need the **Organizations** permission with **Create** granted through the `_meta` organization.

### From the organization selector

1. Open the organization selector in the top bar and click the **+** (**New organization**) icon next to the **Organizations** heading.
2. The **IAM > Organizations** page opens with the **New organization** dialog already open. Enter the name and click **Save**.
3. A toast reads **Organization created**, **<name> is ready to use.** and **ID: <identifier>**, with a **Switch to <name>** button for ten seconds. Click it to move into the new organization. If you have unsaved changes on the current page, OpenObserve asks before it switches.
4. Check the result: open the selector again. The new organization is listed under **All organizations** with its identifier beside the name.

The **+** icon is shown to every user. If your role is not allowed to create organizations, the page or the save is refused.

If the new organization is not in the list yet when you click, a message asks you to refresh the list and switch from its row.

### During Ingestion
New organizations can also be created automatically during ingestion, depending on the environment variable setting and user role. 

To enable this feature, set:
```
ZO_CREATE_ORG_THROUGH_INGESTION=true
```
> By default, this variable is now set to true.

When enabled:

- Only the **root** user can create organizations by sending data to a non-existent organization.
- If a non-root user attempts to do so, a 401 unauthorized error is returned.

## Switch between organizations

The organization selector is in the top bar, next to the edition badge. It shows the organization you are in. If you belong to many organizations, it keeps the ones you use most within reach.

### Open it

- Click the selector, or press `g` then `o` anywhere in the app (not while typing in a field).
- The panel opens at the top of the list and the cursor is in the search box.

![Organization selector open with Favorites, Recent and All organizations sections](images/org-switcher-sections.png)

:::note[About the screenshots]
The selector screenshots use a made-up list of organizations, so the names and identifiers are not real.
:::

### What the panel shows

| Part | What it does |
|---|---|
| **Organizations** heading with a count | The number of organizations you can access. While you search it reads, for example, **2 of 10**. |
| Settings icon (**Manage organizations**) | Opens **IAM > Organizations**. |
| **+** icon (**New organization**) | Opens the create dialog. See [From the organization selector](#from-the-organization-selector). |
| **Search by name or ID** | Filters as you type. |
| **Favorites** | Organizations you starred, up to 10, listed first. |
| **Recent** | The last 3 organizations you visited, not counting the current one or a favorite. |
| **All organizations** | Everything else, sorted by name. The current organization is highlighted wherever it appears, including under **Favorites**. |

With 5 organizations or fewer, the panel shows one flat list with your favorites first and no section headings. With more than 5 organizations and no favorites or recents yet, it shows one alphabetical list with no headings. The headings **Favorites**, **Recent** and **All organizations** appear once you have a favorite or a recent organization to show.

### Star an organization

1. Hover the row of an organization (or move to it with the arrow keys). A star icon appears at the right (tooltip **Add to favorites**). Click it.
2. Expected result: the star turns filled. The organization moves to **Favorites** the next time you open the panel. The panel never regroups while it is open.
3. Click the star again (**Remove from favorites**) to un-star it.

You can star up to 10 organizations. At the limit the other stars are disabled and the tooltip reads **Up to 10 favorites**; remove one to add another.

### How recents are recorded

An organization is added to **Recent** when you switch to it, when you open a shared link that carries `org_identifier`, and when you land in it after signing in. OpenObserve remembers the last 10 and shows 3, not counting your current organization.

### Search

Type part of a name or identifier. Results are ranked: an exact identifier first, then an exact name, then names or identifiers that start with your text, then any that contain it. Ties put favorites first, then recents, then alphabetical order.

![Organization selector filtered by default, showing two organizations that share a name with their owners in parentheses](images/org-switcher-search.png)

A copy icon on the right of each row copies the organization identifier, which you need in ingestion URLs and API calls.

### Keyboard

| Key | Action |
|---|---|
| `g`, `o` | Open the selector. |
| Down, Up | Move between organizations. |
| Right | Move from the name to the star, then to the copy button. Left goes back. |
| Enter | Press the cell you are on: switch, star or copy. |
| Esc | Close the panel. |

### Organizations with the same name

Two organizations can have the same name, for example your own **default** and a **default** you were invited into. When names collide, the selector adds the organization's owner in parentheses:

| Owner | Shown as |
|---|---|
| Priya, with a company email address such as `priya@acme.example` | `default (Acme - Priya)` |
| Rahul, with a personal address such as `rahul@gmail.com` | `default (Rahul)` |
| An organization whose name is unique, such as `payments-prod` | `payments-prod` (unchanged) |

The owner is the organization's admin: the company name comes from the first part of the owner's email domain (the part before the first dot, with a capital letter, so `john@mail.acme.example` gives `Mail`) and the name from the owner's first name, or from the start of their email if no first name is set. Common consumer mail providers (such as Gmail, Yahoo, Outlook, iCloud and Proton) are left out and only the name is shown. The suffix is only a label. The identifier, which you use in the API, never changes, and search still matches the identifier.

### Where favorites and recents are stored

Favorites and recents are saved in your browser's local storage, per user, as identifiers only. There is nothing to configure and nothing is stored on the server. That means:

- They persist after you sign out and in again, on the same browser.
- They are not shared between browsers, devices or browser profiles. Clearing site data removes them.
- If you lose access to an organization, it is dropped from your lists after the next full organization list loads.

### The browser tab title

The tab shows `<organization> · <page> · OpenObserve`, so you can tell tabs of different organizations apart.

### Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| My favorites are gone on another computer. | They are stored per browser. | Star them again on that browser. |
| The star is greyed out. | You already have 10 favorites. | Remove one. |
| `g` `o` does nothing. | The cursor is in an input, or a dialog has focus. | Click on an empty part of the page and try again. |
| An organization I was removed from is still in Favorites. | The list cleans up after the next full organization list loads. | Reload the page. |
| An organization is missing from the selector. | You do not belong to it, or (on Cloud) it is blocked or being deleted. | Ask an admin. |

## Behavior and Limitations

- **Unique Identifiers and Duplicate Names**: Each organization is assigned a unique identifier that is separate from its name. This identifier is required in API requests and ensures internal uniqueness, allowing multiple organizations to have the same name.
- **Identifier Visibility in UI**: The organization list and the organization selector display both the name and the identifier. When two organizations share a name, the selector also adds the owner to the name. See [Organizations with the same name](#organizations-with-the-same-name).
- **Switching Organizations**: Use the organization selector in the top navigation bar. All actions, such as queries and configurations, apply only to the selected organization. See [Switch between organizations](#switch-between-organizations).
- **Search by Name**: You can search for organizations by name using the search bar on the Organizations page.
- **Renaming**: Click **Edit** on an organization to change its name. The identifier never changes.
- **Organization Deletion**: In cloud deployments, organizations can be deleted with a configurable grace period. See [Organization Deletion](organization-deletion.md).
- **Blocking**: On Cloud, the platform operator can suspend an organization without deleting it. A blocked organization is hidden from the selector. See [Blocked Organizations](block-organization.md).

