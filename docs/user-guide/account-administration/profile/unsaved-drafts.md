---
title: Unsaved Drafts in the Browser
metaTitle: Unsaved Drafts in OpenObserve | Recover Unsaved Form Changes
description: OpenObserve keeps unsaved work in alerts, destinations, pipelines, functions, reports, SLOs, roles and other forms as a draft in your browser, so you can restore it later. Fields recognized as secrets are blanked.
---

When you leave a form with unsaved changes, or close the tab by accident, OpenObserve keeps your work as a **draft** in your browser. The next time you open the same form, you can continue where you stopped or start fresh. This lets you recover after a browser crash, a misclick on the wrong link, or a day away from a half-finished alert or pipeline.

Drafts work in every edition and cannot be turned on or off. Writing a draft can still be unavailable: while you are signing out, or when the browser's [local storage](#terms-used-on-this-page) is blocked or full. See [Browser storage, limits and expiry](#browser-storage-limits-and-expiry).

A draft stays in your browser and is never sent to the OpenObserve server. See the [security summary](#security-summary). Which forms keep drafts is listed in [Where drafts apply](#where-drafts-apply).

:::info[For admins]
- There is no organization-wide setting for drafts.
- Signing out deletes the user's drafts in that browser, so on shared machines ask people to use **Sign Out** when they finish.
- Anyone who can open the [browser profile](#terms-used-on-this-page) can read drafts that are still there. See the [security summary](#security-summary).
:::

:::note
Dashboard panel editing has its own draft handling, which is separate from the drafts described on this page.
:::

## Try it

This takes about a minute and shows both dialogs and the draft dot.

1. Select **Pipelines** in the left navigation, open the **Functions** tab, and select **New function**. Type a name in the name field, for example `draft_test`. Do not save. You do not need permission to create functions to make a draft, because the draft stays in your browser. Saving a function does need that permission, and the server checks it against your role.
2. To leave the form, select another item in the left navigation, such as **Logs**. The **Leave with unsaved changes?** dialog opens. Select **Keep draft**. You land on the other page.
3. Go back to **Pipelines** > **Functions**. The **New function** button shows a small dot in its top-right corner. Hover over it for a moment to see **Unsaved draft** and the time.

   ![The New function button with the draft dot in its top-right corner](images/unsaved-drafts-new-function-dot.png)

4. Select **New function** again. The **Unsaved draft** dialog opens and says when the draft was last saved. Select **Continue draft**. Your name is back in the form.
5. To clean up, select **Logs** in the left navigation again. The same leave dialog opens again, because the restored work counts as an unsaved change. Choose **Discard**. The draft is deleted and the dot disappears. (Instead of **Continue draft** in step 4 you could have chosen **Start fresh**, which deletes the draft at once.)

The same steps work in other forms, for example a new alert. A new alert needs at least one alert template first. To see which forms keep drafts, see [Where drafts apply](#where-drafts-apply).

If the leave dialog does not open, the form was not changed. See [How a draft is saved](#how-a-draft-is-saved).

## Find your drafts

There is no page that lists all your drafts. You find a draft by the dot the product shows where you would open the form:

- On a list page, a small dot sits next to a row that has a draft. Hover over it to see **Unsaved draft** and the time it was saved.
- The **New** button shows a dot in its top-right corner when a draft of a new item exists, for example on **New function**. Hover over the button, or move keyboard focus to it, and wait about a second to see **Unsaved draft** and the time.
- On a dashboard, the dot sits on the **Settings** button when the dashboard settings have a draft.

![Functions list with a draft dot beside a function name and on the New function button](images/unsaved-drafts-list-dot.png)

The dots show only your own drafts in the organization you are in. To see drafts of another organization, switch to it.

For screen readers and keyboard users: the dot beside a list row has the accessible name **Unsaved draft** with the time, but its tooltip opens only on mouse hover. The dot on a **New** button is hidden from assistive technology. Instead the button's own accessible name changes to include the draft, for example **New function · unsaved draft**.

## How a draft is saved

A draft is created from the first change you make in a form, even a single typed character, and it stays until the form matches the saved item again. A form you open and leave untouched never creates a draft.

OpenObserve updates the draft about one second after you stop typing. It also writes the draft when you switch to another browser tab, reload the page, or close the tab, so you can recover work after an accidental close. If the browser crashes or you force-quit it within that second after your last edit, the write does not happen and the draft keeps the previous version, so you can lose the last second of typing.

A draft is removed when you:

- Save the item.
- Choose **Discard** or **Start fresh**.
- Undo every change so the form matches the saved item again.
- Delete the item (otherwise it is discarded the next time you open it).

Pressing Esc in the restore dialog is the exception: it removes nothing. See [Restore a draft](#restore-a-draft).

## Leave a form with unsaved changes

When you navigate away from a form that has unsaved changes, the **Leave with unsaved changes?** dialog opens with three choices:

| Button | What it does |
|---|---|
| **Save** | Saves the item and leaves. |
| **Keep draft** | Keeps your changes as a draft in this browser and leaves. |
| **Discard** | Throws the changes away and leaves. It does not remove a draft you postponed earlier with Esc in the restore dialog. Only **Start fresh** does that. See [Esc means decide later](#esc-means-decide-later). |

If the save does not go through, for example because the form is incomplete, fails its validation or the server rejects it, you stay on the form. The leave is cancelled, the dialog closes, and the form shows its usual validation or error message. Your changes stay in the form and the draft is not deleted. While **Save** runs, the dialog stays open with a spinner.

Close the dialog with X or Esc to stay on the form. Here Esc means "stay and keep editing", which is different from Esc in the restore dialog.

Some forms rename the buttons. **Save** reads **Save draft** in existing collector configurations and **Publish** in remote tasks, and a new collector configuration has no **Save** button. In forms that keep their own saved state, **Keep draft** reads **Keep in this browser**. See [Forms that keep their own saved state](#forms-that-keep-their-own-saved-state).

![Leave with unsaved changes dialog with the Save, Keep draft and Discard buttons](images/unsaved-drafts-leave-dialog.png)

Hover over the information icon in the dialog to see how long drafts are kept.

Both draft dialogs are standard modal dialogs. Focus moves into the dialog, Tab moves between its buttons, Enter activates the focused button and Esc closes it.

:::note
If you switch to another organization while a form has unsaved changes, the form closes without a prompt and the draft is stored under the organization you were working in. It is offered again when you return to that organization.
:::

## Restore a draft

When you open a form that has a draft, the **Unsaved draft** dialog opens and says when the draft was last saved.

![Unsaved draft dialog offering Continue draft and Start fresh](images/unsaved-drafts-restore-dialog.png)

| Button | What it does |
|---|---|
| **Continue draft** | Fills the form with the draft. |
| **Start fresh** | Deletes the draft and opens the form without it. |

A few forms title this dialog **Unsaved local changes** and name the first button **Continue editing**. See [Forms that keep their own saved state](#forms-that-keep-their-own-saved-state).

### Esc means decide later

The rule: **Start fresh** is the only button here that deletes a draft. Closing the dialog with X or Esc, without choosing, decides nothing. The form opens without the draft, and the draft and its dot stay.

An example with a draft of alert A:

1. Open alert A and press Esc. The form opens at the saved version, without your draft. The dot stays.
2. Leave the form without a change. The draft is still there and is offered again the next time you open A.
3. Open A again, press Esc, change a field and save (or discard). The draft you kept comes back and is offered again, because saving or discarding does not delete a draft you postponed.
4. To delete it for good, open A and choose **Start fresh**.

In detail, what happens after Esc depends on whether you change the form:

- **You make no change.** The kept draft stays as it is and is offered again next time.
- **You make a change.** The next autosave writes a new draft over the kept one.
- **You then save, discard or undo that new draft.** The kept draft comes back and is offered again.

### The item changed after the draft was saved

If you are editing an existing item and someone saved a different version after your draft was written, the dialog shows a warning:

> This alert was changed after your draft was saved. Saving the draft will replace those changes.

The wording is "changed after your draft was saved". The warning does not say who made the newer version. It can be your own edit from another tab, browser or device. Continuing and saving overwrites the newer version. New items have no saved version to compare against, so they never show this warning.

To compare the two before you decide:

1. Press Esc in the dialog. The draft stays and the form opens at the current saved version.
2. Read the current version, or copy the parts you need into a note. Do not change the form yet, because a change writes a new draft over the kept one.
3. Leave the form, which needs no choice if you changed nothing. Open it again and choose **Continue draft** to use your draft, or **Start fresh** to keep the current version and delete the draft.

![Unsaved draft dialog with the warning that the item changed after the draft was saved](images/unsaved-drafts-changed-on-server.png)

### The item was deleted

What happens to a draft of a deleted item depends on where the item was deleted.

**Deleted in this browser.** When you delete the item in OpenObserve, in this browser, OpenObserve removes that item's drafts at the same time, for every user of this browser in the organization. You see no message.

**Deleted somewhere else.** Someone deleted it from another browser, device or API client, so this browser still holds the draft. The draft is not removed until you open that item's form, for example from an old link or bookmark. Then OpenObserve discards the draft and shows a message, for example **This alert no longer exists, so its unsaved draft was discarded.**

A deleted item has no row in its list, so its draft has no dot and you cannot reach it from the page. If you never open the form, the draft expires after 7 days like any other draft and counts toward the limit of 20 until then. The content cannot be recovered after the draft is discarded, so copy anything you still need before you delete an item that has a draft.

### The same item open in two tabs

A draft is one record for each user, organization and item. Two tabs of the same browser that edit the same item share that record:

- Each tab keeps its own copy of the form and replaces the whole draft with it when it autosaves, when you switch away from the tab, or when you close it. There is no merge. The tab that wrote last wins.
- A stored draft is read only when a form opens. A tab that is already open does not pick up a draft another tab wrote.
- When one tab saves the item, the draft is deleted. If the other tab still has unsaved changes, it writes its own draft again the next time it autosaves or loses focus.

Edit an item in one tab at a time. If you edited it in two, save from the tab you want to keep and use **Discard** when you leave the other one.

## Where drafts apply

Drafts apply to the forms that create or edit the following items. The **New** and **Edit** forms of each item are covered. Each form listed in a row is its own [kind](#terms-used-on-this-page), and limits count separately for each kind.

The **Edition** column says where the form itself exists. Drafts work wherever the form does, so a form you can open in your edition keeps drafts.

| Area | Forms with drafts | Edition |
|---|---|---|
| Alerts | Alerts (scheduled, real-time and composite), alert destinations, alert templates | All editions |
| Alerts | Anomaly detection alerts, downtimes | Enterprise and Cloud |
| Data | Pipelines, functions | All editions |
| Dashboards | Dashboard settings | All editions |
| Reliability | SLOs, synthetic protocol checks, browser tests, status pages | All editions |
| Reliability | Reports | Open source and Enterprise (not Cloud) |
| On-call | Escalation policies, on-call schedules | Enterprise and Cloud |
| Access and settings | Roles | Enterprise and Cloud |
| Access and settings | Cipher keys, announcement banners, regex patterns, Autobot toolsets | Enterprise |
| Access and settings | Model prices | All editions |
| Real User Monitoring | Named events (in Product Analytics) | All editions |
| AI observability | Prompts, experiments, remote tasks, evaluation jobs, scorers | Enterprise and Cloud |
| Fleet management | Collector configurations | Enterprise |

Every form in the table behaves as described on this page, with two exceptions that keep drafts only on their own list page:

- **Functions**: the function editor on the **Functions** page. The same editor embedded in another flow does not keep drafts.
- **Alert destinations and alert templates**: the editors on the **Notification Destinations** and **Destination Templates** pages. Slack app destinations are edited in their own form and do not keep drafts.

Notes on the table:

- Announcement banners are edited in the `_meta` organization, which holds settings shared across all organizations. See [announcement banners](../management/announcement-banners.md).
- Autobot toolsets are sets of tools the AI assistant can call. See [Custom AI toolsets](../../../integration/ai/custom-toolsets.md).
- Remote tasks, evaluation jobs and scorers are AI observability items. See [LLM evaluations](../../../integration/ai/llm-evaluations.md) and [LLM experiments](../../../integration/ai/llm-experiments.md).

Any form that is not in the table keeps no draft, and dashboard panel editing is separate (see the note at the top).

## Secrets in drafts

OpenObserve blanks fields it recognizes as secrets before it writes the draft:

- Fields whose name marks them as a secret, for example password, secret, token, API key, credential, authorization or cookie. Settings such as token counts and limits are not treated as secrets.
- The values of request headers, in forms that have a header list.
- Webhook destination URLs for known services such as Slack, Discord, Microsoft Teams, Telegram and Zapier, and any URL with a long token-like path segment. These URLs come back blank.
- URLs that embed a credential, such as a username and password, a query string or a token in the path (in forms that call external endpoints).

A secret you type into free text is kept as typed. This covers YAML, VRL, SQL, template bodies, prompt bodies and similar text fields. Drafts are removed when you sign out, but anyone with access to your [browser profile](#terms-used-on-this-page) can read them in the meantime.

If you did not change a secret on an existing item, the saved value stays in place when you continue the draft. If you typed a new secret, it comes back blank and the restore dialog says so. Where the form can name the field, the message lists it, for example:

> Your change to the Authorization header was not kept. Re-enter it before saving.

Other forms show the general message:

> Passwords, tokens and other secrets are not kept in drafts. Re-enter them before saving.

What you see after you continue a draft with a blanked secret depends on the form:

| Form | Marker on the blank field | Save |
|---|---|---|
| Alert destinations, cipher keys, synthetic checks, browser tests, status pages | **Re-enter this value** on each blank field | Refused until you fill the field in again |
| Autobot toolsets | The field is marked as needing re-entry | Refused until you fill the field in again |
| Scorers, remote tasks | None | Refused, with the message **Re-enter the changes that were not kept in the draft before saving.** |
| Other forms | None. Only the restore dialog message | Not blocked by the draft |

![Restore dialog listing the secret fields that were not kept in the draft](images/unsaved-drafts-secrets-not-kept.png)

## Security summary

| Question | Answer |
|---|---|
| What is stored? | The form contents as you typed them, a timestamp, and a short checksum of the saved item, used to tell whether the item changed later. The name the draft is stored under holds the kind of form, your organization, the item id and your sign-in email. |
| Where? | In your browser's [local storage](#terms-used-on-this-page). It is never sent to the OpenObserve server. |
| Who is offered it? | Only the signed-in user, in the organization, that it was made under. This is not a security boundary: local storage is plain browser data, so anyone with access to your [browser profile](#terms-used-on-this-page) can read it until it is cleared. |
| What is blanked? | Fields recognized as secrets, request header values, webhook URLs and URLs that embed a credential. Secrets typed into free text such as YAML, VRL or SQL are kept as typed. See [Secrets in drafts](#secrets-in-drafts). |
| When is it cleared? | When you save or discard, after 7 days, when you sign out, or when you clear the browser's site data. |

For the admin view of these facts, see the **For admins** box at the top of the page and [Drafts and signing out](#drafts-and-signing-out).

## Remove drafts

There is no delete button for a single draft in a list. You remove drafts in these ways:

| To remove | Do this |
|---|---|
| One draft | Open its form from the list, then choose **Start fresh** in the **Unsaved draft** dialog. Or choose **Continue draft** and then **Discard** when you leave. |
| The draft of an item you delete | Delete the item in this browser, and its drafts go with it. If it was deleted elsewhere, see [The item was deleted](#the-item-was-deleted). |
| All of your drafts in this browser | Select **Sign Out** in the profile menu. This also removes dashboard panel drafts. |
| Every draft of every user | Clear the site data for OpenObserve in your browser settings. This also removes the other settings the site keeps in the browser. |

Drafts that you do not remove expire on their own after 7 days.

## Browser storage, limits and expiry

| Topic | Behavior |
|---|---|
| Where drafts live | In the browser you are using. They do not follow you to another browser, profile or device. See the [security summary](#security-summary). |
| Who is offered a draft | Only the user, organization and item it was made in. See the [security summary](#security-summary). |
| Retention | 7 days from the last change. Expired drafts are removed the first time you open a form after loading the page. |
| Limit | The 20 newest drafts of each kind, for each user and organization. Newest means the most recent change, so the draft you have not touched for the longest time is removed first. A kind is one type of form: you can keep 20 alert drafts and 20 pipeline drafts at the same time. Drafts beyond the 20 newest of each kind are removed the next time you load the page and open a form. |
| New items | A draft of a new item counts toward the 20 like any other. A form has one new-item draft, or one for each variant where the form has variants, such as a check type, so starting a second new item of the same form replaces the first draft rather than adding to the count. |
| Full storage | OpenObserve removes expired and over-limit drafts of every user, and then your older drafts of the same kind, keeping the 10 newest, to make room. If the draft still cannot be stored, **Keep draft** closes the dialog, leaves you on the form and shows an error message. You can then save or discard your changes. See [Storage is full](#storage-is-full). |
| Storage blocked | If the browser blocks local storage, for example in some private modes, drafts are turned off and the leave dialog offers only **Save** and **Discard**. |
| Signing out | Writes stop while you sign out or after you signed out in another tab. See [Drafts and signing out](#drafts-and-signing-out). |
| Several tabs | Tabs of the same browser share drafts. See [The same item open in two tabs](#the-same-item-open-in-two-tabs). |
| After an upgrade | A server upgrade does not touch the drafts in your browser. See [Upgrades](#upgrades). |

Clearing the site data of your browser also deletes the drafts.

### Upgrades

A server upgrade does not touch the drafts in your browser, and OpenObserve does not convert a draft to a newer form layout. What you see when you continue an old draft follows from that:

- Every draft is stamped with a format version. A draft in a format the running version does not read is not offered, and it is removed the first time you open a form after loading the page.
- A form fills itself from the fields stored in the draft. If a newer version added a field, the draft has no value for it, so the page does not fill it. The field shows what that form shows for a missing value, which can be empty. A field that was removed or renamed is not copied to its new name.
- For an existing item, the app compares the saved item now with a short checksum of it taken when the draft was written. If a new version changes what the server stores for the item, the restore dialog can show the warning that the item changed after the draft was saved.

After you continue a draft made before an upgrade, check every field of the form before you save. Better still, save or discard drafts you care about before you upgrade.

### Size and performance

- A draft is the whole form stored as text. OpenObserve sets no size limit on a single draft. Large pipelines, long VRL functions and long YAML are the largest drafts.
- Browsers give local storage about 5 MB for each site address. OpenObserve shares that space with its own settings and with all your drafts, so 20 large drafts of one kind, or many kinds, can fill it.
- A draft is written once about a second after you stop typing, and when you leave the tab or page. It is not written on every keystroke.
- Opening a list page does not normally read the drafts themselves. The dots come from a small lookup list that OpenObserve keeps next to them.

### Storage is full

If the browser's storage cannot hold the draft, **Keep draft** shows this error and you stay on the form:

> The draft could not be kept because this browser's storage is full or unavailable. Save the alert or discard your changes.

The item name changes with the form, for example "pipeline" or "function". The message appears only when you choose **Keep draft**. Automatic saving fails without a message.

To fix it:

1. Save or discard your changes, so the work is not lost.
2. Open the forms whose drafts you no longer need and choose **Start fresh**. This frees space.
3. If that is not enough, clear the site data for OpenObserve in your browser settings. This deletes all drafts and other data the site keeps in the browser.
4. If you are in a private or incognito window, open a normal window. Some private modes block local storage and the message then says "unavailable".

## Drafts and signing out

Drafts are tied to your sign-in:

- **Sign Out in the profile menu** deletes all of your drafts in this browser, including dashboard panel drafts. If you have drafts, a **Sign out and discard drafts?** dialog tells you how many, panel drafts included, before it signs you out. If a form with unsaved changes is open, its leave dialog appears instead, with **Save** and **Discard** only, and a line such as **Signing out also discards 2 other unsaved drafts in this browser.** Close the dialog to stay signed in.
- **An expired session** keeps your drafts. Sign in again as the same user to restore them.
- **Changing your own password** signs you out and keeps your drafts for your next sign-in.
- **A required password update** keeps your drafts once you change the password. If you choose **Sign out** in that dialog instead, your drafts are deleted. If a form with unsaved changes is open, its leave dialog offers **Discard** or **Stay**. Otherwise a **Sign out and discard drafts?** confirmation appears first.

The **Sign out and discard drafts?** dialog has two buttons, **Sign out** and **Cancel**. Closing it with X or Esc is the same as **Cancel** and leaves you signed in.

![Sign out and discard drafts dialog](images/unsaved-drafts-sign-out-dialog.png)

### To keep your drafts

Signing out cannot keep drafts, so turn the ones you want into saved items first:

1. In the **Sign out and discard drafts?** dialog, select **Cancel**. You stay signed in and nothing is deleted.
2. Open each item that shows a draft dot (see [Find your drafts](#find-your-drafts)) and choose **Continue draft**.
3. Save the item. Saving deletes the draft, and the work is now stored on the server.
4. Select **Sign Out** again. If no drafts are left, you sign out without the dialog.

If you only want to stop the dialog from losing work you cannot save yet, copy the content somewhere else before you sign out.

:::note
The app does not offer your drafts to another user who signs in on the same browser. Your drafts of a user who did not sign out stay in the browser until they expire after 7 days, and anyone with access to the browser profile can read them.
:::

## Forms that keep their own saved state

A few forms, such as collector configurations, evaluation jobs and remote tasks, have a draft or pending state of their own on the server. For these the restore dialog is titled **Unsaved local changes** instead of **Unsaved draft** and its first button reads **Continue editing**. The leave dialog keeps its title, and its **Keep draft** button reads **Keep in this browser**. The browser copy is kept and expires the same way as every other draft.

## Terms used on this page

| Term | Meaning |
|---|---|
| **Kind** | One type of form. Alerts are one kind, pipelines another, and so on. Limits count per kind. |
| **Local storage** | A small key-value store that each browser keeps for each website address. Drafts live there. It stays on your computer and is not part of your OpenObserve account. |
| **Browser profile** | One set of browser data, such as a Chrome profile or a Firefox profile. Each profile has its own local storage, so a draft made in one profile is not visible in another. |

## Troubleshooting

### I expected a draft and it is gone

Check these in order:

| Check | Why it matters |
|---|---|
| Did 7 days pass since your last change? | Drafts expire 7 days after the last change. |
| Did you create more than 20 drafts of the same kind? | Only the 20 newest of each kind are kept. The oldest are removed. |
| Are you in the same browser, profile and address? | Drafts do not follow you to another browser, profile or device, and a different host name or port has its own storage. |
| Are you in the same organization, signed in as the same user? | A draft is offered only to the user and organization it was made under. |
| Did you sign out? | **Sign Out** in the profile menu deletes your drafts. An expired session does not. |
| Did you delete the item? | The draft of a deleted item is discarded, and you cannot recover it. See [The item was deleted](#the-item-was-deleted). |
| Did you clear the site data, or is the browser set to clear it on close? | That deletes the drafts. |
| Is storage blocked, for example in a private window? | Drafts are turned off, and the leave dialog shows only **Save** and **Discard**. |

### I see a draft I did not edit

| Possible cause | What to do |
|---|---|
| Someone else uses the same sign-in. Drafts are stored per sign-in email in this browser, so people who share one login share its drafts. | Give each person their own user. Until then, choose **Start fresh** to remove a draft that is not yours. |
| You, or someone on your sign-in, changed a field by accident. A single typed character creates a draft, and it stays until the form matches the saved item again. | Choose **Start fresh**, or undo the change and the draft is removed. |
| You can open the form but cannot save it. The draft code does not check your role, so a user with read access who edits a field still gets a draft. Saving is checked by the server against your role. | Choose **Start fresh**, or ask an admin for the permission. |

### The leave dialog has no Keep draft button

Storage is blocked, you are signing out, or you signed out in another tab. See [Browser storage, limits and expiry](#browser-storage-limits-and-expiry).

### Save is refused after I continued a draft

A secret was blanked and you must re-enter it. See [Secrets in drafts](#secrets-in-drafts).

## FAQ

**Can an admin turn drafts off?**
No. Drafts have no setting in any edition. See the [security summary](#security-summary).

**Does the server or a teammate ever see my draft?**
The server never receives it. A draft sits in your browser's local storage and the app offers it only to you, but anyone with access to your browser profile can read it. See [Security summary](#security-summary).

**How do I see all my drafts?**
There is no list of drafts. Look for the dot on a list row or on a **New** button. See [Find your drafts](#find-your-drafts).

**How long do drafts last, and which one is removed first?**
7 days from the last change, and the 20 newest of each kind. The draft changed longest ago goes first. See [Browser storage, limits and expiry](#browser-storage-limits-and-expiry).

**Are passwords and tokens stored?**
Fields recognized as secrets are blanked. Secrets you type into free text are kept as typed. See [Secrets in drafts](#secrets-in-drafts).

**I have the same item open in two tabs. Which draft wins?**
The tab that wrote last. See [The same item open in two tabs](#the-same-item-open-in-two-tabs).

**How do I delete a draft?**
Open the form and choose **Start fresh**, or sign out to remove all of them. See [Remove drafts](#remove-drafts).

**What if the browser says storage is full?**
Free space by starting fresh on drafts you do not need. See [Storage is full](#storage-is-full).

## Related pages

- [Profile overview](index.md)
- [Alerts](../../analytics/alerts/index.md)
- [Pipelines](../../data-processing/pipelines/manage-pipelines.md)
- [Functions](../../data-processing/functions/functions-in-openobserve.md)
- [Role-based access control](../identity-and-access-management/role-based-access-control.md)
