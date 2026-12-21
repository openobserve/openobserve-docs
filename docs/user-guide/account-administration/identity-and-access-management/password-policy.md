---
title: Password Policy
metaTitle: Instance-wide password policy in OpenObserve Enterprise
description: Set password complexity, rotation, reuse prevention and failed-login lockout for every native user on an Enterprise instance, and unlock locked users.
---

# Password Policy

The password policy is one set of rules for every native user. A native user signs in with an email and a password that OpenObserve stores itself. Users who sign in through single sign-on, and service accounts, are not native users. You set the policy once, in the `_meta` organization (the system organization described in [Organizations](organizations.md#_meta-organization)), and it applies to every organization on the instance. It covers four things:

- **Complexity**: minimum and maximum length and the character classes a password must contain.
- **Rotation**: how many days a password lives, and how much warning people get.
- **Reuse prevention**: how many previous passwords a user may not go back to.
- **Account lockout**: what happens after repeated failed sign-ins.

:::info[Availability]
Password Policy is an **Enterprise Edition** feature. On OpenObserve Cloud you cannot configure it yourself, because the page exists only in the `_meta` organization, which Cloud customers cannot open. In the open source edition the page and the API routes are not available, and every password must be 8 to 128 characters with a lowercase letter, an uppercase letter, a digit and a special character.
:::

## Before you start

- You run an OpenObserve Enterprise build (self-hosted).
- You are signed in as `root`, or as an **Admin** of the `_meta` organization. With RBAC enabled you also need the `settings` permission on `_meta`. Users who are only Viewers or Editors of `_meta` are refused, even if they belong to it.
- You switch to the `_meta` organization first (see [Organizations](organizations.md#_meta-organization)). The page does not appear in any other organization, and the API refuses other organizations with `403`.

## What is enforced before you change anything

An instance that has never saved a policy enforces these defaults. They are stricter than the open source rule, so check them before you decide what to change.

| Setting | Default |
|---|---|
| Minimum length | 15 characters |
| Maximum length | 128 characters |
| Uppercase, lowercase, digit, special character | All required |
| Allowed special characters | Empty, which accepts any non-alphanumeric character |
| Rotation period | 0 days (passwords never expire) |
| Warn before expiry | 7 days (does nothing while rotation is off) |
| Passwords remembered | 0 (reuse is not checked) |
| History retained | 30 passwords per user |
| Failed attempts before lockout | 5 |
| First lockout duration | 60 seconds |
| Maximum lockout duration | 3600 seconds |
| Attempts before each further lockout | 0, which means the same number as the first (5) |
| Escalation | Exponential |
| Session lifetime | 0, which uses `ZO_COOKIE_MAX_AGE` (2592000 seconds, 30 days) |
| Apply to the root account | Off |

You can confirm this on your own instance. Open **Settings > Password Policy** in `_meta` and compare the form with the table, or call the API in [Read the policy](#read-the-policy-with-the-api).

## Open the page

1. Switch to the `_meta` organization from the organization selector in the top bar.
2. In the left navigation, select **Settings**.
3. Under **Access & Security**, select **Password Policy**.

You see five sections, **Complexity**, **Rotation**, **Reuse prevention**, **Account lockout** and **Session and enforcement**, and a **Save** button at the bottom that reads **No changes to save** until you edit something.

![Password Policy page showing the Complexity and Rotation sections with the default values; the grey text in Allowed special characters is a placeholder, and the field is empty](images/password-policy-complexity-rotation.png)

![Password Policy page showing Reuse prevention, Account lockout and Session and enforcement with the default values](images/password-policy-reuse-lockout-session.png)

If you are not an administrator of `_meta`, the page shows **Administrator access required** instead of the form.

## Change the policy

:::warning[Saving can force password resets for everyone]
If your change makes the complexity rules stricter, every native user must set a new password before they can use OpenObserve again. This includes you, unless you are signed in as `root`. A save cannot be undone, and the confirmation dialog appears on every save, not only on tightening ones.
:::

:::warning[Apply to the root account can lock you out of the instance]
The setting is in **Session and enforcement**. Leave it off unless you have a second administrator. With it on, `root` can be locked after too many wrong passwords, and nobody can clear a lock on `root` early. It lasts up to **Maximum lockout duration**, and the command-line password reset does not end it. If `root` is your only administrator and it is signed out, nothing helps until the lock expires. A second **Admin** of `_meta`, or a `root` session that is already signed in, can switch the setting off, which lets `root` sign in again at once. See [Limits and notes](#limits-and-notes).
:::

The policy is saved as a whole. Each save replaces every field, so open the page, change what you need and leave the rest as it is.

**Before you save, know what it will do.** A save that makes the complexity rules stricter runs a *reset check* over every native user (this page calls it the sweep): it marks each user whose password may no longer satisfy the rules, and that user must set a new password on their next request. The page does not show how many users will be marked before you save. The confirmation dialog does not say either, and the count appears only in the toast afterwards. To estimate it, count the native users yourself, as the Users page of each organization lists them. Any such user is marked when the save makes complexity stricter. The following changes make complexity stricter: a higher minimum length, a lower maximum length, or turning a character class on. Everything else (rotation, reuse, lockout, session lifetime, **Allowed special characters**) marks nobody at save time.

1. Open **Settings > Password Policy** in `_meta`.
2. Change one or more fields. The numbers beside each field show their unit (characters, days, passwords, attempts, seconds). The **Save** bar at the bottom shows how many fields you changed.
3. Check the live previews:
    - Under **Rotation** (visible once **Rotation period** is above 0): "A password set today expires *date*. The sign-in warning starts *date*."
    - Under **Account lockout** (visible once **Failed attempts before lockout** is above 0): for example "5 failures → 1m · every 5 more → 2m, 4m, 8m, 16m, 32m · capped at 1h. A successful sign-in resets everything."
4. Click **Save**.
5. In the **Save password policy?** dialog, read the warning, then click **Save** in the dialog.
6. Expected result: a toast that reads **Password policy saved.** If the save flagged users, it reads **Password policy saved. 12 users must reset their password.** (with your count).

The form checks your numbers before it sends them. The server checks them again and refuses a policy that contradicts itself (see [Troubleshooting](#troubleshooting)).

### Example: a 90-day rotation with a 14-day warning

:::warning[Rotation can lock people out the moment you save]
Every user whose password is already older than the rotation period is refused on their next request, until they set a new password. Passwords of accounts that existed before the policy count from the day the account was created. If your instance has old passwords, start with a long period, for example 365 days, and shorten it in steps.
:::

This example also lowers the minimum length to 14, turns on rotation and reuse prevention, and makes lockout quicker. None of it makes the password rules stricter, so the save itself flags nobody.

| Field | Value |
|---|---|
| Minimum length | 14 |
| Rotation period | 90 |
| Warn before expiry | 14 |
| Passwords remembered | 5 |
| History retained | 30 (leave it; it must be at least *Passwords remembered*) |
| Failed attempts before lockout | 3 |

What to expect:

- The toast reads **Password policy saved.** with no user count, because complexity did not grow.
- Rotation is checked on every request instead of at save time, so the save marks nobody. Users with a password older than 90 days are refused on their next request with `rotation_expired` (see the warning above).
- A user whose password was set on 1 January keeps working until it reaches 90 days old (1 April in a non-leap year). From 18 March (14 days left) their sign-in shows the banner **Your password expires in 14 days. Update it now to avoid being locked out of your work.** with **Update now** and **Dismiss**. After 1 April every request is refused until they change the password.
- Rotation is calculated from each user's own "password last changed" time on every request. Lowering the rotation period takes effect on the next request, with no reset check at save time.
- A user who changes their password cannot reuse any of their last 5 passwords. The current password counts as one of the five.

### Example: tighten the minimum length

Raise **Minimum length** from 15 to 16 and save. The policy grew stricter, so every native user is flagged. The toast reads **Password policy saved. *N* users must reset their password.**, where *N* is the number of native users, excluding `root`, SSO users and service accounts.

## What your users experience

### A user who has to reset

A flagged user can still sign in. As soon as they open any page, OpenObserve shows the **Update your password** dialog and refuses their other requests until they finish:

1. The dialog explains why: **The password policy has changed. Update your password to continue using OpenObserve.** (policy tightened), or **Your password has expired. Set a new one to continue using OpenObserve.** (rotation).
2. The user enters **Current password**, **New password** and **Confirm new password**. A checklist beside the field shows which requirements are still unmet, built from the live policy (for example **At least 16 characters**, **One uppercase letter**).
3. They click **Update password**. The message **Your password has been updated. Please sign in again.** appears, and they sign in with the new password.

API clients get `403` with this body until the password changes:

```json
{
  "code": "password_reset_required",
  "reason": "policy_tightened",
  "message": "Your password must be updated before you can continue."
}
```

`reason` is `policy_tightened` or `rotation_expired`. The only API routes that still work while a user is blocked are reading the password requirements (`GET /api/{org}/password_complexity`), listing their organizations (`GET /api/organizations`) and changing their own password (`PUT /api/{org}/users/{their_email}`).

### A user who enters a wrong password too often

After the configured number of failed attempts the account is locked. The sign-in page shows **Too many failed sign-in attempts. Try again in *duration*, or contact your administrator.** API requests get `429` with a `Retry-After` header and this body:

```text
Too many failed login attempts, please try again in 60 seconds
```

Only the seconds left are shown to the user. The thresholds stay private to administrators.

## Unlock a user

A lock ends by itself after its duration. To end it now:

1. A lock belongs to the user's account, not to one organization. Pick any organization that the user belongs to and where you are an **Admin** (or sign in as `root`), and go to **IAM > Users**.
2. Click the **Edit** icon on the user's row.
3. The dialog shows a banner **Account locked** with **Unlocks automatically in 1m.** Click **Unlock**. The banner changes to **Will be unlocked when you save.** and the button to **Keep locked** (click it to undo).
4. Click **Save**, then in the **Unlock *email*?** dialog click **Unlock**. The dialog explains that this clears the failed attempt count and lets the user sign in again immediately, and that it does not change their password.

Only `root` or an **Admin** of that organization can unlock, never the locked user. The exception is the `root` account itself, which nobody can unlock (see [Limits and notes](#limits-and-notes)). Changing the user's password does not unlock them.

Through the API:

```bash
curl -u "$ADMIN_EMAIL:$ADMIN_PASSWORD" -X PUT \
  "https://your-instance/api/<org>/users/<user_email>" \
  -H "Content-Type: application/json" \
  -d '{"remove_lockout": true}'
```

To read a user's lockout state, call `GET /api/<org>/users/<user_email>` as an administrator of that organization. The response is the user record plus:

```json
"lockout": {
  "email": "lena.auditor@example.com",
  "locked": false,
  "locked_until": null,
  "failed_attempts": 0,
  "lockout_level": 0,
  "last_failed_at": null
}
```

While locked, `locked` is `true` and `retry_after_secs` shows the seconds left. `lockout_level` is how many locks the account has served. It is kept after a lock ends because it makes the next lock longer.

## Check that the policy works

Use a test user, not a real one, and do not change the shared policy of a production instance just to test.

1. As an administrator, create a test user in any organization with a weak password. With the defaults, `short1!` is refused with:

    ```json
    {"code":400,"message":"Password must be at least 15 characters, contain an uppercase letter."}
    ```

    The message lists every requirement the password fails.
2. Create the same user with `Correct-Horse-9-Battery`. It meets the defaults (23 characters with every class) and is accepted.
3. Sign in as that user with a wrong password. After the fifth wrong attempt the page shows the locked message, and `GET /api/<org>/users/<email>` shows `"locked": true` and `"lockout_level": 1`.
4. Clean up: [unlock the test user](#unlock-a-user) if you want to continue, then delete the test user from **IAM > Users** in its organization (click the delete icon on its row).

### Lockout timing with the defaults

With **Failed attempts before lockout** 5, **First lockout duration** 60, **Maximum lockout duration** 3600 and **Escalation** Exponential:

| Lock | Reached after (failures) | Duration |
|---|---|---|
| 1st | 5 | 1 minute |
| 2nd | 10 | 2 minutes |
| 3rd | 15 | 4 minutes |
| 4th | 20 | 8 minutes |
| 5th | 25 | 16 minutes |
| 6th | 30 | 32 minutes |
| 7th and later | 35, 40, ... | 60 minutes (the maximum) |

With **Linear** escalation the durations are 1, 2, 3, 4 ... minutes (the first duration times the lock number), capped at the maximum. Failed attempts are counted only while the account is not locked, and a correct password after the lock ends resets the failure count and the escalation level. While the account is locked, even the correct password is refused. Setting **Attempts before each further lockout** to a different number changes the gap between locks after the first.

## Settings reference

Each field maps to a field in the API body.

:::warning[Apply to the root account]
Turning `apply_to_root` on can lock `root` out for as long as **Maximum lockout duration**, and no one can clear that lock early. Read [the warning above](#change-the-policy) first.
:::

| Field in the page | API field | Default | Range and rules |
|---|---|---|---|
| Minimum length | `min_length` | 15 | Whole number. The form needs at least 1; the API does not enforce a floor. |
| Maximum length | `max_length` | 128 | From `min_length` up to 128. |
| Require uppercase letter | `require_uppercase` | true | A to Z. |
| Require lowercase letter | `require_lowercase` | true | a to z. |
| Require digit | `require_digit` | true | 0 to 9. |
| Require special character | `require_special` | true | Any character that is not an ASCII letter or digit, unless you list a set below. |
| Allowed special characters | `special_char_set` | empty | Only used when special characters are required. Empty accepts any non-alphanumeric character. |
| Rotation period | `rotation_days` | 0 | 0 turns rotation off. |
| Warn before expiry | `rotation_warning_days` | 7 | Not above `rotation_days` while rotation is on. 0 means no warning. Equal to `rotation_days` means the warning shows at every sign-in. |
| Passwords remembered | `history_count` | 0 | 0 turns reuse prevention off. |
| History retained | `history_max_retained` | 30 | At least `history_count`. |
| Failed attempts before lockout | `lockout.threshold` | 5 | 0 turns lockout off. |
| First lockout duration | `lockout.start_secs` | 60 | Not above `lockout.max_secs`. |
| Maximum lockout duration | `lockout.max_secs` | 3600 | The ceiling for escalation. |
| Attempts before each further lockout | `lockout.bucket_size` | 0 | 0 reuses the first threshold. |
| Escalation | `lockout.backoff` | `exponential` | `exponential` or `linear`. |
| Session lifetime | `cookie_max_age_secs` | 0 | Seconds. 0 uses `ZO_COOKIE_MAX_AGE`. |
| Apply to the root account | `apply_to_root` | false | See [Limits and notes](#limits-and-notes). |

## API

All three calls use Basic authentication with your credentials, as elsewhere in OpenObserve.

### Read the policy with the API

```bash
curl -u "$ADMIN_EMAIL:$ADMIN_PASSWORD" \
  "https://your-instance/api/_meta/settings/password_policy"
```

You get the whole policy as JSON. An instance that never saved one returns the defaults, not an error:

```json
{
  "min_length": 15,
  "max_length": 128,
  "require_uppercase": true,
  "require_lowercase": true,
  "require_digit": true,
  "require_special": true,
  "special_char_set": "",
  "rotation_days": 0,
  "rotation_warning_days": 7,
  "history_count": 0,
  "history_max_retained": 30,
  "lockout": {
    "threshold": 5,
    "bucket_size": 0,
    "start_secs": 60,
    "max_secs": 3600,
    "backoff": "exponential"
  },
  "cookie_max_age_secs": 0,
  "apply_to_root": false
}
```

Only administrators of `_meta` can read this, because the lockout thresholds would tell an attacker how to pace guesses.

### Set the policy

`PUT /api/_meta/settings/password_policy` replaces the whole policy. A field you leave out falls back to its default, not to its current value, so send every field. A good habit is to `GET` the policy, edit the JSON and `PUT` it back.

```bash
curl -u "$ADMIN_EMAIL:$ADMIN_PASSWORD" -X PUT \
  "https://your-instance/api/_meta/settings/password_policy" \
  -H "Content-Type: application/json" \
  -d '{
    "min_length": 15, "max_length": 128,
    "require_uppercase": true, "require_lowercase": true,
    "require_digit": true, "require_special": true, "special_char_set": "",
    "rotation_days": 90, "rotation_warning_days": 14,
    "history_count": 5, "history_max_retained": 30,
    "lockout": {"threshold": 3, "bucket_size": 0, "start_secs": 60, "max_secs": 3600, "backoff": "exponential"},
    "cookie_max_age_secs": 0, "apply_to_root": false
  }'
```

The answer holds the saved policy and the number of users flagged for a reset:

```json
{ "policy": { "...": "..." }, "users_flagged": 0 }
```

### Read only the password requirements

Any signed-in user, in any organization, can read what a password must look like, without the rotation, reuse or lockout settings:

```bash
curl -u "$USER_EMAIL:$USER_PASSWORD" \
  "https://your-instance/api/<org>/password_complexity"
```

```json
{"min_length":15,"max_length":128,"require_uppercase":true,"require_lowercase":true,"require_digit":true,"require_special":true,"special_char_set":""}
```

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `400` `max_length (10) must be between min_length (20) and 128` | Maximum is below minimum, or above 128. | Set the maximum between the minimum and 128. |
| `400` `rotation_warning_days (45) must not exceed rotation_days (30)` | Warning window is longer than the rotation period. | Lower the warning or raise the rotation period. |
| `400` `history_max_retained (30) must be at least history_count (40)` | You remember more passwords than you keep. | Raise **History retained** to at least **Passwords remembered**. |
| `400` `lockout.start_secs (7200) must not exceed lockout.max_secs (3600)` | First lock is longer than the cap. | Lower the first duration or raise the maximum. |
| `403` `The password policy can only be configured from the meta organization` | You called the API with another organization in the URL. | Use `_meta` in the path. |
| `403` `Configuring the password policy requires an administrator of the _meta organization` | You are not `root` or an Admin of `_meta`. | Ask a `_meta` administrator. |
| Page shows **Administrator access required** | Same as above. | Same as above. |
| Page shows **Could not load the password policy** | The read failed. | Click **Retry**. If it persists, check the server logs. |
| A user is locked and cannot wait | Lock still running. | [Unlock the user](#unlock-a-user). |
| Users are asked to reset right after your save | The save tightened complexity. | Expected. They sign in and set a new password. The toast told you how many. |
| A user is refused with `password_reset_required` and has no dialog (script or API client) | The account is flagged or its password expired. | Change the password with `PUT /api/<org>/users/<email>` (own account), then retry. |

## Limits and notes

- **Native users only.** Forced resets and rotation skip service accounts and SSO users, who have no local password to change. Lockout is not applied to SSO users either, because their password is checked by the identity provider. A request that authenticates with a valid service-account token or ingestion token is not a password attempt, so it is never counted or locked.
- **Complexity applies when a password is set.** It never rejects a password a user already has. The reset sweep (see [Change the policy](#change-the-policy)) marks users when a save raises the minimum length, lowers the maximum length or turns a class on; changing **Allowed special characters** alone does not count as stricter, so it marks nobody.
- **Failed attempts do not fade with time.** A wrong password adds to the user's count, and the count goes back to zero only after a correct password (once any lock has ended) or an administrator's unlock. Five wrong passwords spread over five months still trip a lock of 5.
- **Root has no way out of a lock.** `root` is exempt from rotation, forced resets and lockout unless **Apply to the root account** is on. With it on, `root` is subject to rotation and lockout, but a save that tightens complexity still never marks `root`. Complexity and reuse checks apply to `root` whenever its password is set. The in-page hint "Root is exempt from every rule above unless this is on" covers rotation and lockout only. A lock on `root` cannot be cleared early by anyone: OpenObserve refuses every update to the `root` account that `root` does not make itself, and a locked `root` cannot sign in to make it. Resetting the root password from the command line, as described in [Manage Users & Passwords](update-password.md), changes the password but does not end a lock. A lock on `root` ends only when its time runs out, which can be as long as **Maximum lockout duration**. If it matters sooner, a second **Admin** of `_meta` (or a `root` session that is already signed in) can switch **Apply to the root account** off. `root` is then no longer held to lockout, and the next sign-in works. If `root` is your only administrator and it is signed out, there is nothing to do but wait.
- **If the saving administrator is locked out.** A tightening save marks ordinary administrators for a reset, but a mark is not a lock: they can still sign in and set a new password. If one cannot, `root` or another **Admin** of an organization they belong to can set a new password for them (**IAM > Users**, **Edit**). Putting the old values back with another save does not unmark users who were already marked; they stay marked until they set a new password. `root` is never marked, so signing in as `root` before a tightening save is the safe way.
- **Lockout can be abused.** Anyone who knows a user's email can lock that user by guessing wrong. This is the accepted trade-off of lockout. Use short first durations if that worries you.
- **Session lifetime** is the lifetime of the browser's sign-in cookie. Changing it applies from the next sign-in. Shortening it does not sign anyone out, and it does not invalidate a cookie that was already issued.
- **Lockout fails open.** If the instance cannot read its lockout data, sign-in is allowed rather than refused.
- **Cluster.** The policy is stored once and picked up by every node, with no restart.
- **Instance-wide.** There is no per-organization policy.

## FAQ

**Is it available in open source?** No. It is Enterprise only. Open source keeps the fixed rule of 8 to 128 characters with all four character classes.

**What happens to users who are signed in when I tighten the policy?** They stay signed in, but their next request is refused with `password_reset_required` and the **Update your password** dialog opens. See [A user who has to reset](#a-user-who-has-to-reset).

**Will I lock myself out when I save?** Not locked out, but marked. If you sign in as an ordinary administrator and tighten complexity, you must reset your password at once. Sign in as `root` to apply a tightening, or be ready to set a new password straight after saving. `root` is never marked by a save. See [If the saving administrator is locked out](#limits-and-notes).

**Can I turn on Apply to the root account safely?** Only with a second `_meta` Admin who can switch it off again, and with a **Maximum lockout duration** you can live with. A locked `root` cannot be unlocked, only waited out.

**How long is a lock?** With the defaults, 1 minute for the first lock, then 2, 4, 8, 16, 32 and 60 minutes. See [Lockout timing](#lockout-timing-with-the-defaults).

**How do I unlock someone?** [Unlock a user](#unlock-a-user), or set `remove_lockout` to `true` through the API.

**Can I read the policy without admin rights?** Only the password requirements, with `GET /api/<org>/password_complexity`.

**I never configured it. What is enforced?** The [defaults above](#what-is-enforced-before-you-change-anything): 15 characters with every class, lockout after 5 failures, no rotation.

## Related pages

- [Manage Users & Passwords](update-password.md)
- [Role-Based Access Control (RBAC)](role-based-access-control.md)
- [Service Accounts](service-accounts.md)
- [Single Sign-On (SSO)](sso.md)
