---
title: Sensitive Data Redaction
metaTitle: Sensitive Data Redaction in OpenObserve Enterprise
description: "Redact, hash or drop sensitive data with regex patterns at ingestion or query time. Control who reads originals, audit raw reads and refuse unredacted data."
---

This document explains how to configure and manage regex patterns to redact, hash, and drop sensitive data in OpenObserve.

:::info[Availability]
This feature is available in Enterprise Edition and Cloud. Not available in Open Source. On Cloud, role-based access control is already on, so you grant **Logs Unredacted Data** in the role editor and do not set up OpenFGA. A Cloud admin does not read original values without that grant, as on Enterprise. If you do not see the **Logs Unredacted Data** module in the role editor, ask OpenObserve support whether your plan includes it. The settings that are environment variables on your own nodes, such as `ZO_SDR_FAIL_CLOSED`, are set by OpenObserve and not by you. See [Refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed). The open-source build has no **Sensitive Data Redaction** page, no **Logs Unredacted Data** permission and no fail-closed mode.
:::

Short answers: if a user sees `[REDACTED]` and asks why, go to [If readers see redacted values after an upgrade](#if-readers-see-redacted-values-after-an-upgrade). To give someone the original values, go to [Let a role read unredacted logs](#let-a-role-read-unredacted-logs).

This page covers, in this order: [who sees the original values at query time](#who-sees-the-original-values-at-query-time), how to [create](#create-regex-patterns), [apply](#apply-regex-patterns) and [test](#test-redact-hash-and-drop-operations) redaction patterns, how to [let a role read unredacted logs](#let-a-role-read-unredacted-logs), [check that it works](#check-that-it-works) and [audit it](#audit-who-read-unredacted-data), how other features behave, [what changes after an upgrade](#if-readers-see-redacted-values-after-an-upgrade), how to [refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed), and then limitations, troubleshooting and a FAQ.

## Overview 
The **Sensitive Data Redaction** feature helps prevent accidental exposure of sensitive data by applying regex-based detection to values ingested into streams and to values already stored in streams. Based on this detection, sensitive values can be either **redacted**, **hashed**, or **dropped**. This ensures data is protected before it is stored and hidden when displayed in query results. You can configure these actions to run at ingestion time or at query time.

Sensitive Data Redaction applies to log streams and trace streams. During trace ingestion, span attributes are flattened into top-level fields, so field-level patterns apply to them the same way they apply to log fields. Associate patterns with a trace stream's fields from the stream settings, the same way you do for a log stream. The examples in this guide use log streams.

**Ingestion time**

> Use ingestion-time redaction, hashing or dropping to keep matching values off disk. Configure each destination stream separately. If storing unredacted data during an outage is unacceptable, [enable fail-closed ingestion](#refuse-ingestion-when-redaction-cannot-run-fail-closed).

- **Redact**: Sensitive data is masked before being stored on disk.
- **Hash**: Sensitive data is replaced with a [searchable](#search-hashed-values-using-match_all_hash) hash before being stored on disk.  
- **Drop**: Sensitive data is removed before being stored on disk.

**Query time**
> **Note**: If you have already ingested sensitive data and it is stored on disk, you can use query time redaction or drop to protect it. This allows you to apply sensitive data redaction to existing data.

- **Redaction**: Sensitive data is read from disk but masked before results are displayed.
- **Hash**: Sensitive data is read from disk but masked with a [searchable](#search-hashed-values-using-match_all_hash) hash before results are displayed.
- **Drop**: Sensitive data is read from disk but excluded from the query results.

**Which one to use**

| | Ingestion time | Query time |
|---|---|---|
| Original value on disk | Removed from the field when the pattern matches. If the engine is unavailable, ingestion [fails open by default](#refuse-ingestion-when-redaction-cannot-run-fail-closed). | Stored as it arrived |
| Who can read the original later | Nobody can recover it from the redacted, hashed or dropped field. | Root and users granted **Logs Unredacted Data** |
| Data that is already stored | Not changed. Only data ingested after you set the pattern is protected. | Protected at once, because the pattern runs on every search |
| Choose it when | A rule says the value must never reach disk, for example card numbers | Investigators sometimes need the original, or the data is already stored |
| Fail-closed ingestion (`ZO_SDR_FAIL_CLOSED`) | Applies | Not used. Search always fails closed. |

You can select both. See [Apply regex patterns](#apply-regex-patterns).

:::note[Where to find]
To access the **Sensitive Data Redaction** interface:

1. Select the appropriate organization from the organization selector.
2. Select **Settings** > **Sensitive Data Redaction** (under **Access & Security**). 

![Settings > Sensitive Data Redaction list with four docs patterns](../../../images/sensitive-data-redaction-v2.png)

This opens the Sensitive Data Redaction interface, where you can view, create, and manage regex patterns available to the selected organization.
:::

:::note[Who can access]
`Root` users have full access to both pattern creation and pattern association by default. For other users, permissions are controlled via the **Regexp Patterns** and **Streams** module in the **IAM** settings, using [role-based access control (RBAC)](../identity-and-access-management/role-based-access-control.md).

**Pattern Creation:**

- Users need permissions on the **Regexp Patterns** module to create, view, edit, or delete regex patterns.
- You can control access at both the module level (all regex patterns) and the individual pattern level for precise control.

**Pattern Association:**

- To associate patterns with stream fields, users need List permission on **Regexp Patterns** AND edit permission on **Streams** modules. 
:::

:::warning[Important note]
- Regex patterns can only be applied to fields with UTF8 data type.
- The stream must have ingested data before you can apply regex patterns. Empty streams will not show field options for pattern association.
:::


## Who sees the original values at query time

Query-time redact, hash and drop are enforced by the server on every search. They do not depend on the screen you use. A reader sees the original value only in these two cases:

- The reader is the **root** user.
- The reader holds the **Logs Unredacted Data** permission for that logs stream, or for all logs streams. See [Let a role read unredacted logs](#let-a-role-read-unredacted-logs).

Everyone else gets the redacted, hashed or dropped value. This includes users with the **Admin** role. The **Admin** role does not carry the permission, so an admin needs the grant too.

| Reader or job | What it gets from a stream with query-time patterns |
|---|---|
| Root user | Original values |
| A user in a role that has **Get** on **Logs Unredacted Data** for this stream | Original values |
| Admin, Editor, Viewer or a custom role without the grant | Redacted, hashed or dropped values |
| Scheduled alerts, scheduled pipelines and other searches without a signed-in user | Redacted, hashed or dropped values |
| Public dashboards | Redacted values always, even when the publisher holds the grant |
| Traces, metrics and other non-log streams | Original values for root only. The permission covers logs streams only. |
| Any reader when RBAC is off (`O2_OPENFGA_ENABLED` is not `true`) | Redacted values, except root |

A reader who gets redacted values also cannot find the originals by other means:

- A filter on a protected field matches the redacted text, so `WHERE message LIKE '%john.doe@example.com%'` returns no rows.
- `match_all` does not find the original values.
- The `_original` and `_all_values` columns come back empty.
- Functions such as `lower()` or `replace()` run on the redacted value.

Once ingestion-time redaction removes a value from a field, even root cannot recover it from that field. [Real-time alerts and pipelines](#what-a-granted-users-other-surfaces-show) process incoming records outside the search path.

:::note[If you tested query-time redaction as root]
Root reads the original values. To see query-time redaction, search as a user who is not root and has no **Logs Unredacted Data** grant. Tests 4, 5 and 6 in [Test redact, hash and drop operations](#test-redact-hash-and-drop-operations) are the query-time tests and assume such a reader.
:::

## Create regex patterns

**To create a regex pattern:**

:::accordion[Step 1: Discover sensitive data]
### Step 1: Discover sensitive data
Identify which fields may contain sensitive data. 

1. From the left-hand menu, select **Logs**. 
2. In the stream selection dropdown, select the stream. 
3. Select an appropriate time range and click **Run query**. 
This shows the records for the selected time range. 
<br>
![Logs results for a stream whose message field holds names, emails, IP addresses and card numbers](../../../images/identify-pii-for-regex-application-v2.png)

**Look for common sensitive patterns.**

| Sensitive Data Category | Examples | Common Fields |
|-----------|----------|---------------|
| **Personal Information** | Names, emails, phone numbers | `message`, `user_info`, `contact` |
| **Financial Data** | Credit cards, SSNs, bank accounts | `payment_info`, `transaction_data` |
| **Authentication** | API keys, tokens, passwords | `headers`, `auth_data`, `debug_info` |
| **Network Data** | IP addresses, MAC addresses | `client_ip`, `network_info` |

**Example Sensitive Data in Logs:**<br>
```json
{
"message": "User John Doe with email john.doe@company.com logged in from IP 192.168.1.100. SSN: 123-45-6789. Credit Card: 4111-1111-1111-1111",
"timestamp": "2025-07-30T10:30:00Z"
}
```
:::
:::accordion[Step 2: Create and test regex patterns]
### Step 2: Create and test regex patterns
To create regex patterns, navigate to **Settings** > **Sensitive Data Redaction** and click **New pattern**. 

![New pattern panel with Name, Description, Regex Pattern and Test Regex Pattern](../../../images/create-regex-pattern-v2.png)

In the pattern creation form, enter the following details: 

1. **Name**: Enter a clear, descriptive name. For example, Email Detection. 
2. **Description:** (Optional)  Explain what the pattern is intended to detect.
3. **Regex Pattern**: Paste or write the regular expression you want to use. Refer to the following **common patterns**. Lookahead, lookbehind, backreferences and recursion are not supported. 
4. **Test Regex Pattern**: Enter an **Input string** and click **Test Input** to validate that the regex works as expected.
5. Click the **Create and Close** button to save the pattern. 

**Common Patterns**

| Type | Pattern | Example |
|------|---------|---------|
| **Email** | `\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z\|a-z]{2,}\b` | `user@company.com` |
| **Full Name** | `\b[A-Z][a-z]+ [A-Z][a-z]+\b` | `John Doe` |
| **Phone (US)** | `\+?1?[-.\s]?\(?[0-9]{3}\)?[-.\s]?[0-9]{3}[-.\s]?[0-9]{4}` | `+1-555-123-4567` |
| **Credit Card** | `\b(?:\d{4}[-\s]?){3}\d{4}\b` | `4111-1111-1111-1111` |
| **SSN (US)** | `\b\d{3}-?\d{2}-?\d{4}\b` | `123-45-6789` |
| **API Key** | `\b[A-Za-z0-9]{32,}\b` | `sk_live_1234567890abcdef` |
| **IP Address** | `\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b` | `192.168.1.100` |
| **Password Field** | `(?i)password[\"':\s=]+[\"']?([^\"'\s,}]+)` | `password: "secret123"` |

**Example** <br>
The following screenshots illustrate the pattern creation process:

1. Review the logs that include PII.
<br>
The `message` field in the `pii_demo` contains names, email addresses, IP addresses, SSNs, and credit card numbers.
<br>
![Expanded log record with sensitive values in the message field](../../../images/stream-with-pii-v2.png)
2. Create and test the regex patterns.
<br>
**Full Name**: 
![New pattern panel for a full-name regex, tested with the output showing [REDACTED]](../../../images/full-name-regex-v2.png)
<br>
**Email Addresses**:
![New pattern panel for an email regex, tested with the output showing [REDACTED]](../../../images/email-regex-v2.png)
:::

## Apply regex patterns 
Once your patterns are created and tested, you can apply them to specific fields in a stream to redact or drop sensitive data during ingestion or at query time.
<br>
**To apply a pattern to a field:**

:::accordion[Step 1: Go to the stream field]
### Step 1: Go to the stream field
1. From the left-hand menu, go to **Data** > **Streams**.
2. Locate the stream where you want to apply regex patterns and select **Stream Details** from the **Actions** column.
3. In the **Schema Settings** tab, locate the field that contains sensitive data. 

![Stream Detail Schema Settings tab with the SDR column and Add Pattern links](../../../images/stream-settings-sensitive-fields-v2.png)
:::

:::accordion[Step 2: Add pattern]
### Step 2: Add pattern
1. Select **Add Pattern** for the target field. This opens the pattern panel, where you can view already applied patterns and add new ones.
![Pattern panel for the message field with Applied Patterns and All Patterns](../../../images/stream-settings-add-regex-v2.png)
2. From the **All Patterns** section, select a pattern you want to apply. 
![All Patterns list in the pattern panel](../../../images/select-regex-v2.png) 
<br>
After selecting a pattern, a detail view appears.
![Pattern detail view with actions, Detect at options and Test Pattern](../../../images/regex-selection-view-v2.png)
:::

:::accordion[Step 3: Choose whether to Redact, Hash, or Drop]
### Step 3: Choose whether to Redact, Hash, or Drop
![When value matches options Redact, Drop and Hash](../../../images/redact-or-drop-during-regex-pattern-execution-v2.png)

When applying a regex pattern, you must choose one of the following actions in the pattern details screen:

**Redact**:

- Replaces only the matching portion of the field value with `[REDACTED]`, while preserving the rest of the field.  
- Use this when the field contains both sensitive and non-sensitive information and you want to retain the overall context.

**Hash**:

- Replaces the matched sensitive value with a **searchable hash** while keeping its position within the field.  


**Drop**:

- Removes the entire field from the log record if the regex pattern matches.  
- Use this when the entire field should be excluded from storage or analysis.

Select the appropriate action. 
:::

:::accordion[Step 4: Choose when the action needs to be executed]
### Step 4: Choose when the action needs to be executed
In the pattern details screen, select when the chosen action (redact, hash, or drop) should be executed, at ingestion time, query time, or both.

![Detect at options Ingestion and Query, with Query selected](../../../images/regex-pattern-execution-time-v2.png)

**Ingestion**: 

- The data is redacted, hashed, or dropped before it is written to disk.  
- If a real-time pipeline writes to several streams, configure ingestion-time patterns on each destination that needs protection.
- Example: If an email address is redacted at ingestion, only the masked value `[REDACTED]` will be stored in the logs.

**Query**:  

- The data is stored in its original form but is redacted, hashed, or dropped only when queried.  
- This allows administrators to preserve the original data while preventing exposure of sensitive values during searches.  
- Example: An email address stored in raw form will be hidden as `[REDACTED]` in query results.  

You can select one or both options depending on your security and compliance requirements.
**If neither ingestion time nor query time is selected, no redaction or drop is applied.**
:::

:::accordion[Step 5: Add pattern and update changes]
### Step 5: Add pattern and update changes

1. To add the regex pattern to Applied Patterns, click **Add Pattern**. 
![docs-email pattern added under Applied Patterns](../../../images/add-regex-pattern-v2.png)
2. Click **Update Changes** in the Stream Details panel. This one click saves the stream settings, and the pattern is active from then on. **Add Pattern** alone does not save anything.
:::

:::accordion[Step 6: (Optional) Apply multiple patterns]

You can apply multiple patterns to the same field, as shown below:
![Two patterns applied to the same field, both with check marks](../../../images/apply-multiple-reg-pattern-v2.png) 
All applied patterns will appear in the left-hand panel with check marks.
:::

:::accordion[Step 7: Save configuration]
### Step 7: Save configuration
If you changed anything after step 5, for example by adding more patterns in step 6, click **Update Changes** again. It saves everything shown in the panel, and nothing you added is active until you do. If you changed nothing since step 5, there is nothing more to save.
:::


## Test Redact, Hash and Drop operations

The commands below use `$O2_USER` and `$O2_PASSWORD` for your OpenObserve user and password, `example.openobserve.local` for your host and `pii_demo` for the stream. Some screenshots in this section were taken on streams with other names.

The query-time tests (4, 5 and 6) show the redacted value only to a reader who is not root and has no **Logs Unredacted Data** grant. See [Who sees the original values at query time](#who-sees-the-original-values-at-query-time).


:::accordion[Test 1: Redact at ingestion time]
### Redact at ingestion time
**Pattern Configuration**:
![Full-name pattern set to Redact at Ingestion](../../../images/redact-at-ingestion-time-test-config-v2.png)

**Test Steps**:

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing a full name in the message field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"level":"info","job":"test","message":"User John Doe logged in successfully"}]'
{"code":200,"status":[{"name":"pii_demo","successful":1,"failed":0}]}
```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs result where the name was stored as [REDACTED]](../../../images/redact-at-ingestion-time-result-v2.png)

**Key points:**

- The name "John Doe" is replaced with [REDACTED].
- The rest of the message field remains intact.
- This is the actual stored value on disk.
:::


:::accordion[Test 2: Drop at ingestion time]
### Drop at ingestion time
**Pattern Configuration**:
![IP address pattern set to Drop at Ingestion](../../../images/drop-at-ingestion-time-test-config-v2.png)

**Test Steps:**

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing an IP address in the message field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"level":"info","job":"test","message":"Connection from IP 192.168.1.100 established"}]'
{"code":200,"status":[{"name":"pii_demo","successful":1,"failed":0}]}
```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs result where the message field was dropped from the record at ingestion](../../../images/drop-at-ingestion-time-result-v2.png)

**Key points:** 

- The entire message field is missing from the stored record. 
- Other fields remain intact. 
- This demonstrates field-level drop at ingestion. 
:::

:::accordion[Test 3: Hash at ingestion time]
### Hash at ingestion time
**Pattern Configuration**:
![Credit card pattern set to Hash at Ingestion](../../../images/config-hash-pattern-ingestion-time-v2.png)

**Test Steps:**

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing a card details in the logs field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"job":"test","level":"info","log":"Payment processed with card 4111-1111-1111-1111"}]'
```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs result where the card number was stored as a searchable hash](../../../images/hashed-at-ingestion-time-v2.png)
:::

:::accordion[Test 4: Redact at query time]
### Redact at query time
**Pattern Configuration**:
![Email pattern set to Redact at Query](../../../images/redact-at-query-test-config-v2.png)

**Test Steps:**

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing an email addresses in the message field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"level":"info","job":"test","message":"Password reset requested for john.doe@company.com"}]'
{"code":200,"status":[{"name":"pii_demo","successful":1,"failed":0}]}

```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs results where email addresses show as [REDACTED] at query time](../../../images/redact-at-query-time-result-v2.png)

**Key points:** 

- Original data is preserved on disk.
- Email address appears as [REDACTED] in query results.
- Useful for compliance while maintaining data for authorized access.
:::


:::accordion[Test 5: Drop at query time]
### Drop at query time
**Pattern Configuration**:
![Credit card pattern set to Drop at Query](../../../images/drop-at-query-time-test-config-v2.png)

**Test Steps:**

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing credit card details in the message field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"level":"info","job":"test","message":"Payment processed with card 4111-1111-1111-1111"}]'
{"code":200,"status":[{"name":"pii_demo","successful":1,"failed":0}]}
```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs results where records with a card number come back without the message field](../../../images/drop-at-query-time-result-v2.png)

**Key points:** 

- Original data is preserved on disk.
- The `message` field with the credit card details gets dropped in query results.
- This demonstrates field-level drop at query time. 
:::

:::accordion[Test 6: Hash at query time]
### Hash at query time
**Pattern Configuration**:
![Credit card pattern set to Hash at Query](../../../images/config-hash-pattern-query-time-v2.png)

**Test Steps:**

1. From the left-hand menu, select **Logs**. 
2. Select the `pii_demo` stream from the dropdown.
3. Ingest a log entry containing a card details in the logs field. 
```bash
$ curl -u "$O2_USER:$O2_PASSWORD" https://example.openobserve.local/api/default/pii_demo/_json -d '[{"job":"test","level":"info","log":"Payment processed with card 4111-1111-1111-1111"}]'
```
4. Set the time range to include the test data.
5. Click **Run query**.
6. Verify results:
![Logs results where the card number shows as a hash at query time](../../../images/hashed-at-query-time-v2.png)
:::

## Search hashed values using `match_all_hash`
The `match_all_hash` user-defined function (UDF) complements the SDR Hash feature. It allows you to search for logs that contain the hashed equivalent of a specific sensitive value.
When data is hashed using Sensitive Data Redaction, the original value is replaced with a searchable hash. You can use `match_all_hash()` to find all records that contain the hashed token, even though the original value no longer exists in storage. <br>
**Example**: 
```sql
match_all_hash('4111-1111-1111-1111')
```
This query returns all records where the SDR Hash of the provided value exists in any field.
In the example below, it retrieves the log entry containing
[REDACTED:907fe4882defa795fa74d530361d8bfb], the hashed version of the given card number.

![Logs result of match_all_hash for a card number, returning the record with the hashed value](../../../images/match-all-hash-v2.png)


## Import patterns from built-in library
OpenObserve provides a built-in library of 147+ pre-configured regex patterns that can be imported directly into your organization. These patterns cover common sensitive data types and security-related formats, allowing you to quickly implement data protection without writing regex patterns from scratch.
<br>

**To import patterns from the built-in library:**

:::accordion[Step 1: Navigate to the Import section]
### Step 1: Navigate to the Import section

1. Go to **Settings** > **Sensitive Data Redaction**.
2. Click the **Import** button in the top-right corner.
3. The **Import Pattern** screen opens with three tabs:
    - **Built-in Patterns**: Pre-configured patterns from OpenObserve's pattern library
    - **File Upload / JSON**: Import patterns from a JSON file
    - **URL Import**: Import patterns from a URL
4. Select the **Built-in Patterns** tab.

![Import Pattern page on the Built-in Patterns tab, showing 147 patterns](../../../images/built-in-patterns-import-v2.png)
:::

:::accordion[Step 2: Browse and search patterns]
### Step 2: Browse and search patterns

The built-in patterns library displays 147 patterns. You can:

- **Search patterns**: Use the search bar to find patterns by name
![Built-in patterns filtered by the search term email](../../../images/search-patterns-v2.png)
- **Filter by tags**: Use the "Filter by Tag" dropdown to narrow patterns by category 
![Filter by Tag dropdown open on the Built-in Patterns tab](../../../images/filter-by-tags-v2.png)
- **Refresh**: Click the **Refresh** button to pull the latest patterns from the GitHub repository
:::

:::accordion[Step 3: View pattern details]
### Step 3: View pattern details

To view details about a pattern before importing:

1. Click the eye icon next to any pattern in the list.
2. A detail panel displays:

    - **Description**: What the pattern detects
    - **Pattern**: The actual regex expression
    - **Tags**: Categories the pattern belongs to
    - **Rarity**: How commonly this pattern is used
    - **Valid Examples**: Sample data that matches this pattern

![Built-in pattern detail dialog with description, pattern, tags, rarity and valid examples](../../../images/pattern-detail-view-v2.png)

This helps you verify the pattern will match your expected data format before importing.
:::

::::accordion[Step 4: Select and import patterns]
### Step 4: Select and import patterns

1. **Select patterns**: Check the box next to each pattern you want to import. You can select multiple patterns at once.
![Two card-number patterns selected for import](../../../images/select-patterns-v2.png)
2. **Import**: Click the **Import** button in the top-right.
![Pattern list after importing two built-in patterns, with a success message](../../../images/import-selected-patterns-v2.png)

After importing patterns, you can edit, export, and delete the patterns. 
![Pattern list with export, edit and delete actions for imported patterns](../../../images/manage-patterns-v2.png)

:::warning[Duplicate handling]
The system does not allow you to import the same pattern more than once to avoid duplicates. 
:::
::::


## Let a role read unredacted logs

Grant the **Logs Unredacted Data** permission when a team has a real need for the original values, for example a security team that investigates an incident. The grant is per logs stream, so you can allow one stream and keep every other one redacted.

**Before you start**

- Enterprise Edition with [role-based access control](../identity-and-access-management/role-based-access-control.md) turned on. On Cloud it is already on: skip the setting and the OpenFGA installation, and start at the role steps below. `O2_OPENFGA_ENABLED=true` is the setting that turns it on: OpenObserve then asks an OpenFGA authorization service what each user may do, and the **IAM** > **Roles** screens grant permissions. It is `false` by default, and OpenFGA must be installed first. See [Enable RBAC in OpenObserve Enterprise](../identity-and-access-management/enable-rbac-in-openobserve-enterprise.md). With RBAC off, only root reads original values and there is nothing to grant.
- Before you turn RBAC on for an existing installation, plan the change for your users. Access then follows roles. The predefined **Admin**, **Editor** and **Viewer** roles keep their kind of access, a user on the predefined **User** role has none, and a custom role starts empty until you grant permissions. The **Admin** role still does not read original values: grant **Logs Unredacted Data** as in the steps below.
- A logs stream that has at least one query-time pattern. Streams without one are never redacted at query time, so nobody needs a grant to read them.
- You are an admin who can edit roles, and the people who need access can already search the stream in **Logs**. This grant adds the original values. It does not give access to the stream. See [Role-based access control](../identity-and-access-management/role-based-access-control.md#permissions).
- A custom role, or the permission to create one. The **Read-only** preset never includes this permission.

**Steps**

1. Go to **IAM** > **Roles**. Click **New role**, enter `pii_auditors` as the name, and click **Save**.
   Expected: the role editor opens on the **Permissions** tab.
2. In the module list, under **Data**, click **Logs Unredacted Data**.
   Expected: a table that lists every logs stream, whether or not it has a query-time pattern. A grant on a stream without one changes nothing. Only the **All** and **Get** columns can be ticked. **List**, **Create**, **Update** and **Delete** show a dash.
3. Tick **Get** on the stream, for example `pii_demo`. To cover every logs stream, including streams created later, tick **Get** on **All Logs Unredacted Data** instead.
   Expected: the module shows **1 Selected** and the unsaved dot.

   ![Role editor, Logs Unredacted Data module, with Get ticked for the pii_demo stream](../../../images/logs-unredacted-role-permission.png)

4. Click **Save**.
   Expected: the message **Saved 1 change in 1 module.**
5. Open the **Users** tab of the role, add the users who may read original values, and click **Save**. Add admins here too, because the **Admin** role does not carry the permission.

The change applies to the user's next search. You do not need to sign out.

The grant lets a user read the original values. It does not give access to the stream itself. A user also needs the normal permission to read that stream.

## If readers see redacted values after an upgrade

Query-time redaction is enforced on every search. A reader who is not root and has no **Logs Unredacted Data** grant now gets the redacted value, even through a filter on the field, a SQL function, `match_all` or the `_original` column. A query that used to match or return original values can therefore return no rows or `[REDACTED]`. That is intended. The **Admin** role does not carry the permission either.

If someone needs the original values, ask your org admin, meaning a user who can edit roles in **IAM**, or root, to grant them as in [Let a role read unredacted logs](#let-a-role-read-unredacted-logs). If you cannot reach an admin, ask root.

## Check that it works

This example uses one stream, one pattern and three readers. Use your own organization, stream and users.

**Set up the data.** The stream has an email pattern named `docs-email` on the field `message`, with **Redact** applied at **Query** time. Ingest three records:

```bash
curl -u "$O2_USER:$O2_PASSWORD" -X POST \
  "https://example.openobserve.local/api/default/pii_demo/_json" \
  -H "Content-Type: application/json" \
  -d '[
    {"level":"info","service":"checkout","message":"Password reset requested for john.doe@example.com"},
    {"level":"info","service":"checkout","message":"Order confirmed for maria.silva@example.com"},
    {"level":"warn","service":"auth","message":"Failed login for ravi.patel@example.com from 10.0.0.7"}
  ]'
```

The response reports `"successful":3`.

**Search as three readers.** All three run the same two queries. Query 1 counts the records that contain `john.doe@example.com`:

```bash
curl -u "$READER_EMAIL:$READER_PASSWORD" -X POST \
  "https://example.openobserve.local/api/default/_search?type=logs" \
  -H "Content-Type: application/json" \
  -d '{"query":{"sql":"SELECT count(*) AS c FROM \"pii_demo\" WHERE message LIKE '"'"'%john.doe@example.com%'"'"'","start_time":<start_us>,"end_time":<end_us>,"from":0,"size":10}}'
```

Query 2 returns the message of the password reset record. Send the same call with this `sql` value:

```sql
SELECT message FROM "pii_demo" WHERE message LIKE '%Password reset%'
```

`start_time` and `end_time` are Unix timestamps in microseconds.

| Reader | Role and grant | Query 2: `message` | Query 1: `c` |
|---|---|---|---|
| Root user | root | `Password reset requested for john.doe@example.com` | `1` |
| Lena | Admin, in `pii_auditors` with **Get** on `pii_demo` | `Password reset requested for john.doe@example.com` | `1` |
| Sam | Admin, no grant | `Password reset requested for [REDACTED]` | `0` |

In **Logs**, the same stream shows the difference at a glance.

![Logs result for Sam, who has no grant: every email address in the message field shows as [REDACTED]](../../../images/logs-redacted-reader.png)

![Logs result for Lena, who has the grant: the original email addresses are shown](../../../images/logs-unredacted-reader.png)

If Lena sees `[REDACTED]`, go to [Troubleshooting](#troubleshooting). To take access away, remove her from the role or untick the permission. Her next search is redacted again. Nothing else needs to change.

## Audit who read unredacted data

Every search that reads a protected stream's original values writes one record per stream to the audit trail. Searches that return redacted values write no record.

**Before you start:**

- Audit logging is on by default (`O2_AUDIT_ENABLED`). See [Audit trail](audit-trail.md) for the settings.
- Audit records are written to the `audit` stream of the `_meta` organization, so the reader needs access to `_meta`. Root can read it. For an auditor, add the user to `_meta` and give the user a role that allows reading the `audit` stream:
    1. In `_meta`, go to **IAM** > **Roles** and edit the role.
    2. On the **Permissions** tab, open the **Logs** module and tick **Get** on the `audit` row. This is the permission that lets the user query the stream.
    3. To let the user choose the stream in the **Logs** page, also tick **List** on **All Streams** in the **Streams** module.
    4. Click **Review Changes**, then **Save**, and add the user on the **Users** tab.
- The `audit` stream keeps data for the default retention, the logs retention from `ZO_COMPACT_DATA_RETENTION_DAYS` (3650 days if you did not set it), unless someone set a retention on the stream in **Stream Details** of `_meta`. See [Stream details](../../data-processing/streams/stream-details.md). Set one that matches your audit policy.

1. Switch to the `_meta` organization and open **Logs**.
2. Select the `audit` stream and run this query, replacing the organization name:

```sql
SELECT _timestamp, user_email, target, http_body, trace_id
FROM "audit"
WHERE org_id = 'default' AND http_path = 'search/unredacted'
ORDER BY _timestamp DESC
```

Expected: one row for each search by root or by a granted user such as Lena, and none for Sam, whose searches were redacted. The screenshot shows each record as JSON, so it also includes `http_path`.

![Audit stream in the _meta organization, showing unredacted reads of the pii_demo stream by two users](../../../images/logs-unredacted-audit.png)

| Field | What it holds |
|---|---|
| `user_email` | The person who read the original values. Root reads are recorded too. |
| `org_id` | The organization of the stream. |
| `target` | The stream, as `<stream type>/<stream name>`, for example `logs/pii_demo`. Only root can read a stream of another type unredacted, so a `traces/<stream name>` value is always a read by root. |
| `http_path` | Always `search/unredacted` for these records. |
| `http_body` | The SQL of the search. |
| `trace_id` | The trace id of the search, to link the record to the query. |

A search over two protected streams that the user may read raw writes two records. Records are published in batches, so a record can take up to `O2_AUDIT_PUBLISH_INTERVAL` seconds (600 by default) to appear. To get an alert, build one on this query. See [Audit trail](audit-trail.md).

## What a granted user's other surfaces show

The grant applies to searches that a signed-in user runs. Other features take their own path:

| Feature | Original or redacted |
|---|---|
| Logs, the search API, `_search_stream` and `_around` run by the user | Original values for a granted user |
| Search jobs | Resolved with the submitter at run time. Only the job owner, or a user who may read every protected stream the job reads, can view the stored results. Anyone else gets `403`. If the permission service does not answer, the call fails with `503` and the code `authz_unavailable`. |
| Scheduled alerts, scheduled pipelines and anomaly detection | Searches without a signed-in user see redacted, hashed or dropped values. |
| Real-time alerts | Conditions evaluate incoming records after ingestion-time processing. A query-time pattern alone leaves the original value available to the alert. |
| Real-time pipelines | The pipeline processes incoming records before ingestion-time redaction. Query-time patterns do not apply to these records. |
| Scheduled reports | Run as the user set in `ZO_REPORT_USER_NAME` and follow that user's permission. The variable has no default. When no report server is configured, OpenObserve refuses to save a report until `ZO_REPORT_USER_NAME` and `ZO_REPORT_USER_PASSWORD` are set. To see who your reports run as, check the variable on the node that runs reports, for example `printenv ZO_REPORT_USER_NAME`. Use a report user without the grant for redacted reports. Do not use root. |
| AI assistant and MCP | Follow the user who asks. A granted user sends original values to the language model. |
| Public dashboards | Always redacted |
| Streams written by a real-time pipeline | Each destination applies its own ingestion-time patterns. A source pattern alone can leave the original value on disk in the destination. |

## Refuse ingestion when redaction cannot run (fail-closed)

Ingestion-time redaction runs in the pattern engine. If the engine cannot run, for example because the metadata store is unreachable during a restart, OpenObserve has to choose between two bad options: store the batch unredacted, or refuse it. That choice is the **fail posture**. In both modes OpenObserve writes an **evidence row**: a record in the `_redaction_evidence` stream of the organization that says what redaction did, or that it could not run. [Evidence](#evidence-rows) below shows how to read these rows.

| Mode | When the pattern engine cannot load | Setting |
|---|---|---|
| Fail-open (default) | The batch is stored without redaction. An evidence row records that the data landed unredacted. | `ZO_SDR_FAIL_CLOSED=false` |
| Fail-closed | The batch is refused with `503`. Nothing is stored. | `ZO_SDR_FAIL_CLOSED=true` |

On OpenObserve Cloud, ask support which ingestion setting applies to your organization. The `fail_posture` column describes an individual scan failure. The configuration steps below apply to self-hosted Enterprise.

Turn on fail-closed when storing one unredacted record would be worse than a short ingestion gap, for example when a rule requires that card numbers never reach disk.

| Choose | When |
|---|---|
| Fail-open (default) | Losing or delaying data costs more than a short window of unredacted storage, or your senders cannot buffer and retry. |
| Fail-closed | Unredacted storage is never acceptable, and your senders retry `503` and can buffer through an outage. |

**To turn it on:**

1. Set the environment variable on every OpenObserve node, whatever its role (ingester, router, querier and the rest), and restart the nodes. The Helm chart has no entry for this variable, so with the Helm chart add it under the top-level `extraEnv` in your values file, for example `extraEnv: [{name: ZO_SDR_FAIL_CLOSED, value: "true"}]`, and run `helm upgrade`. This adds it to all pods. Otherwise set it in the environment of each process or container:

   ```bash
   ZO_SDR_FAIL_CLOSED=true
   ```

   The default is `false`. See [Environment variables](../../../administration/configuration/environment-variables.md).
2. Check that every node has the variable and was restarted. No screen shows this setting, and it changes nothing while the pattern engine is healthy: ingestion works as before. You see its effect only when redaction cannot run. On Kubernetes, for example:

   ```bash
   kubectl get pods -n <namespace> -o wide
   kubectl exec -n <namespace> <pod> -- printenv ZO_SDR_FAIL_CLOSED
   ```

   Every pod must print `true`, and its age must be newer than your change. Without Kubernetes, check the environment of each process the same way. For a container run with Docker, use `docker exec <container> printenv ZO_SDR_FAIL_CLOSED`.

There is no safe way to force a refusal to test the setting. To prove that it is active, check the environment of each node as above. The evidence rows below are how you prove later that redaction was down and what happened to the data.

**What is refused**

- When the pattern engine cannot load, every logs, traces and RUM write is refused, whether or not the stream has patterns. OpenObserve cannot tell which streams are protected.
- When the engine is up but an ingestion-time pattern of one stream failed to build, only writes to that stream are refused. Other streams are stored normally.
- OpenObserve checks the incoming stream before running real-time pipelines. It also refuses writes to a destination in the same organization and of the same stream type if that destination cannot be scanned. These checks verify that scanning is available. Each destination needs its own ingestion-time patterns.
- Two kinds of write are still stored, because they come from OpenObserve itself and not from a user:
    - OpenObserve's own self-reporting writer storing its records, for example the `usage`, `triggers` and `_redaction_evidence` streams, in the stream it reports into.
    - OpenObserve's internal jobs writing to internal rollup streams, whose names start with `_o2_` or are `_agent_signals`.

  The exemption depends on who writes, not on the stream name. A user or pipeline that writes to one of these names is refused. So is a pipeline that routes from the self-reporting writer into a customer stream.
- Metrics and profiles are not covered. Their ingestion keeps working and stores the data when redaction cannot run.
- Enrichment tables always fail open: an upload is stored when redaction cannot run, and an evidence row with `fail_posture` `open` records it.

**Which ingestion paths are covered.** Every path that writes logs, traces or RUM data: the `_json`, `_multi`, `_bulk`, `_hec`, `_kinesis_firehose` and `_sub` routes, the push route of log shippers, the agent-compatible log and trace routes, OpenTelemetry logs and traces over HTTP and over gRPC, and RUM.

**What the sender sees.** An HTTP sender gets `503 Service Unavailable` whose message ends in `(ZO_SDR_FAIL_CLOSED)`. An OpenTelemetry gRPC sender gets the status `UNAVAILABLE`, which OpenTelemetry exporters retry with backoff, and a message that also ends in `(ZO_SDR_FAIL_CLOSED)`. The HTTP message reads:

```text
sensitive-data redaction is unavailable; refusing to store unredacted data for default/logs/app_logs (ZO_SDR_FAIL_CLOSED)
```

A `503` is retryable. Most collectors and agents retry it, so no data is lost while they can buffer. For `_bulk`, a request is refused as a whole when nothing was written yet. If an earlier stream group in the same request was already written, the refused records come back as items with status `503` and the code `service_unavailable`, so a retry sends only those.

<a id="evidence-rows"></a>

**Evidence.** OpenObserve records scan failures as `scan_unavailable` rows in the affected organization's `_redaction_evidence` stream. The first published evidence row creates the stream. If the pattern engine cannot load, writes can produce these rows even for streams with no patterns. An absent stream alone cannot tell you whether scanning ran.

To list them, open **Logs** in that organization, select `_redaction_evidence` and run the query below. Root and admins can read the stream. For anyone else, grant **Get** on the `_redaction_evidence` row of the **Logs** module in that organization's role, and **List** on **All Streams** to let the user pick it in the **Logs** page. The stream keeps data for the default retention, the logs retention from `ZO_COMPACT_DATA_RETENTION_DAYS` (3650 days if you did not set it), unless a retention is set on it in [Stream details](../../data-processing/streams/stream-details.md).

```sql
SELECT _timestamp, stream_type, stream_name, fail_posture, records_scanned, data_min_ts, data_max_ts, node_name
FROM "_redaction_evidence"
WHERE kind = 'scan_unavailable'
ORDER BY _timestamp DESC
```

Each row identifies the stream (`stream_type`, `stream_name`) and node (`node_name`). When available, `data_min_ts` and `data_max_ts` give the data time range in microseconds. A `records_scanned` count of `0` can mean the count was unavailable or was included in the heartbeat. Rows are published in batches at `ZO_USAGE_PUBLISH_INTERVAL` (60 seconds by default).

- `open` means ingestion continued without the affected scan. Data may have been stored unredacted.
- `closed` can mean OpenObserve refused the batch. It also applies when a scan fails on an individual value. In that case OpenObserve drops the affected field and continues processing the record, even with `ZO_SDR_FAIL_CLOSED=false`.

To confirm a refusal, check the sender’s response for the redaction error described above, including individual item statuses for `_bulk`.

Every row has a `kind`. Read the stream in this order:

| `kind` | What it records | Useful columns |
|---|---|---|
| `redaction` | One field in one batch that a pattern scanned, written whether or not anything matched. | `field`, `policy`, `redacted_regions`, `detected_regions`, `dropped_fields`, `records_affected` |
| `interval_marker` | A heartbeat: scanning was active on the stream during a time window, even when nothing matched. At most one per stream every `ZO_SDR_EVIDENCE_HEARTBEAT_INTERVAL` seconds (300 by default), and only while data arrives. | `records_scanned`, `window_start_ts`, `window_end_ts` |
| `scan_unavailable` | A scan failed for a batch or an individual value. | `fail_posture`, `records_scanned`, `data_min_ts`, `data_max_ts` |
| `gap` | Evidence rows themselves were lost, so a quiet period in the stream is not proof that nothing happened. | `reason` (`queue_full`, `queue_closed`, `persist_failed` or `ingestion_rejected`), `dropped_rows`, `window_start_ts`, `window_end_ts` |

A healthy stream, with data arriving into a stream that has patterns, holds `redaction` rows and an `interval_marker` row about every five minutes with `records_scanned` above zero. It holds no `scan_unavailable` row and no `gap` row. Run `SELECT kind, count(*) AS rows FROM "_redaction_evidence" GROUP BY kind` for a quick check: any count for `scan_unavailable` or `gap` needs a look.

**Alert on possible unredacted storage.** To be notified when ingestion continues without a scan, create a [scheduled alert](../../analytics/alerts/scheduled-alerts.md) in the organization with these settings:

| Setting | Value |
|---|---|
| Stream type and stream | **Logs**, `_redaction_evidence` |
| Conditions | The **SQL** tab |
| Query | `SELECT _timestamp, stream_name, records_scanned FROM "_redaction_evidence" WHERE kind = 'scan_unavailable' AND fail_posture = 'open'` |
| **Check every** | `5` minutes |
| **Threshold** | `>=` `1` events |
| Look back window (under **Settings**) | `10` minutes, so a row is seen by at least one run |

Create the alert after the `_redaction_evidence` stream exists in the organization, and choose a destination under **Settings**. OpenObserve creates the stream when it writes the first evidence row for the organization, for example when an ingestion-time pattern first scans a batch. If the stream is missing, no evidence row has been written there yet.

**Search always fails closed.** Query-time redaction does not read `ZO_SDR_FAIL_CLOSED`. If the engine cannot load the patterns, searches fail with `503` and the message `search-time redaction is unavailable`, for every reader. This covers every stream type, not only logs. OpenObserve cannot tell which streams are protected, so it does not guess, and it never returns unredacted values to a reader who is not allowed them.

:::note[Why a stream can have an unbuilt pattern]
OpenObserve refuses to save a pattern that the engine cannot build, and refuses to delete a pattern that a stream uses. An unbuilt pattern is therefore rare. The usual cause of a refusal is that the engine could not load at all, for example during a meta store outage. Once a node has loaded the engine, a later outage of the metadata store does not stop it, because the loaded patterns stay in memory. That is why a refusal is rare, and why you cannot force one on a running node to test the setting.
:::

## Limitations

- **Pattern Matching Engine**: OpenObserve uses the Intel Hyperscan library for regex evaluation. All Hyperscan limitations apply to pattern syntax and matching behavior.
- **Field Type Restrictions**: Regex patterns can only be applied to fields with a UTF8 data type. Other field types are not supported.
- **Data Requirements**: Patterns can only be applied after the stream has ingested data. Empty streams will not show any fields in the Stream Settings tab for pattern association.
- **Performance**: Complex patterns can slow ingestion, but overall performance remains faster than VRL-based redaction. 
- **Who can read originals**: only root and users granted **Logs Unredacted Data**, and only for logs streams. Traces and other stream types have no grant. See [Who sees the original values at query time](#who-sees-the-original-values-at-query-time).
- **The grant needs RBAC**: with `O2_OPENFGA_ENABLED` off, only root reads original values.
- **Permission service outage**: if OpenObserve cannot get an answer from the permission service while a granted user searches, OpenObserve stops checking at the first stream it cannot check. That stream and the remaining protected streams of the search are redacted, and a warning is logged. The user sees `[REDACTED]` until the service answers again.
- **Fail-closed covers ingestion**: `ZO_SDR_FAIL_CLOSED` applies to logs, traces and RUM ingestion. It does not apply to metrics or profiles, and search is always fail-closed.
- **Audit**: only reads of original values are recorded. A redacted read is not.

## Troubleshooting
| **Issue**                                                | **Cause**                             | **Solution**                                                                              |
| -------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------- |
| The Add Pattern option is not visible in Stream Details. | The field is not of UTF8 type.        | Check the field type in the Stream Details view. Only UTF8 fields support regex patterns. |
| Pattern does not apply.                                  | Configuration changes were not saved. | Ensure that you selected **Update Changes** after applying the pattern.                   |
| An admin sees `[REDACTED]` and root sees the real value. | This is intended. The **Admin** role does not carry the **Logs Unredacted Data** permission. | Ask your org admin (a user who can edit roles) or root to grant it. See [Let a role read unredacted logs](#let-a-role-read-unredacted-logs) and [If readers see redacted values after an upgrade](#if-readers-see-redacted-values-after-an-upgrade). |
| A user has the grant but still sees `[REDACTED]`. | The user is not in the role, the grant is on another stream, or RBAC is off. The permission service may also have been unavailable for that search. | Open the role, check **Users** and the stream row, and check `O2_OPENFGA_ENABLED`. Search again. |
| The grant is on the right stream, but a dashboard, alert or report still shows `[REDACTED]`. | These run without the user, or as a report user. | See [What a granted user's other surfaces show](#what-a-granted-users-other-surfaces-show). |
| A search job's results answer `403`. | The results can hold original values. Only the job owner, or a user who may read every protected stream the job reads, can view them. | Ask the owner, or grant the permission. |
| No rows with `http_path = 'search/unredacted'` in the audit stream. | The stream has no query-time pattern, so nothing is recorded for it: only a stream with a query-time pattern writes these records. Or you are not in `_meta`, audit is off (`O2_AUDIT_ENABLED=false`), the batch is not yet published, or all reads so far were redacted. | Check the stream has a query-time pattern. Query `audit` in `_meta` and wait up to `O2_AUDIT_PUBLISH_INTERVAL` seconds. |
| Ingestion fails with `503` and a message ending in `(ZO_SDR_FAIL_CLOSED)`. | Fail-closed is on and the pattern engine cannot load, or a pattern of that stream failed to build. | Restore the metadata store or fix the pattern. Senders that retry deliver the data afterwards. If you do not run the cluster, tell the person who does, and ask them to look in the node logs for `[SDR] pattern manager unavailable`. See [Refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed). |
| A search fails with `503` and `search-time redaction is unavailable`. | The pattern engine could not load the patterns. | Restore the metadata store, then search again. |

## FAQ

**Is it a bug that root sees real values and my admin does not?**
No. Query-time redaction applies to everyone except root and users with **Logs Unredacted Data** on the stream. See [Who sees the original values at query time](#who-sees-the-original-values-at-query-time).

**Does the Admin role read original values by default?**
No. An admin needs the same grant as any other user. See [Let a role read unredacted logs](#let-a-role-read-unredacted-logs).

**Does the grant work without RBAC?**
No. With RBAC off only root reads original values. See [Let a role read unredacted logs](#let-a-role-read-unredacted-logs).

**How do I show an auditor who read raw data?**
Query the `audit` stream in `_meta` for `http_path = 'search/unredacted'`. See [Audit who read unredacted data](#audit-who-read-unredacted-data).

**How fast does a grant or a revoke apply?**
On the user's next search. See [Let a role read unredacted logs](#let-a-role-read-unredacted-logs).

**What does fail-closed change?**
Ingestion is refused with `503` instead of storing unredacted data when redaction cannot run. See [Refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed).

**Does a fail-closed refusal lose data?**
Not for senders that retry a `503` and can buffer. See [Refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed).

**Do queries fail closed too?**
Always, whatever `ZO_SDR_FAIL_CLOSED` says. See [Refuse ingestion when redaction cannot run](#refuse-ingestion-when-redaction-cannot-run-fail-closed).

## Related pages

- [Audit trail](audit-trail.md)
- [Role-based access control](../identity-and-access-management/role-based-access-control.md)
- [Secrets](secrets.md)
- [Cipher keys](cipher-keys.md)
- [Environment variables](../../../administration/configuration/environment-variables.md)
