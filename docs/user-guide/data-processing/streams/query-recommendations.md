---
title: Query Recommendations Stream
metaTitle: Query Recommendations Stream in OpenObserve
description: Find query optimization advice in Telemetry Advisor and read legacy recommendations in the _meta organization.
---

## Overview

On Enterprise deployments that include this migration, Telemetry Advisor replaces the scheduled query recommendations job. The old job stops writing to `_meta` → `query_recommendations` even if the Advisor is disabled. You can still query existing records until they expire under the stream's retention policy.

The `query-optimiser` CLI command has been removed. Remove calls to it from scripts and scheduled jobs. If a report reads the legacy stream, it will only see historical records. Enabling the Advisor does not resume writes to that stream.

## Find current advice in Telemetry Advisor

1. Check that your Enterprise license includes Telemetry Advisor. On self-hosted deployments, set `O2_TELEMETRY_ADVISOR_ENABLED=true` and restart the deployment. The setting defaults to `false`.
2. In each organization, open **Data** → **Telemetry Advisor**. If the Advisor is off, a user with permission to edit its settings can select **Enable Telemetry Advisor**. This schedules the first analysis. Upgrading does not enable it automatically.
3. After the analysis finishes, select **Logs**, choose a stream, and open **Index advice**.

The Advisor considers a text filter only when a field is searched with a literal substring such as `service LIKE '%gateway%'` or `service ILIKE '%gateway%'`. Prefixes such as `'gate%'`, regular expressions, extra wildcards, escapes and negated filters still count as field usage. They do not trigger text advice.

For text advice, the Advisor must catch up on query history and see the qualifying filter on the same field on at least five different days. Repeated filters in one search count once for each applicable recommendation. The Advisor checks both default and stream-specific indexes and skips partition keys.

With inverted indexes enabled, the following rules apply.

| Field's index settings | When advice appears |
| --- | --- |
| Neither index | Consider a full-text index if the LIKE optimizer is enabled, the substring is a single ASCII alphanumeric term within the tokenizer's length limits, and the sample contains more than 50 distinct values. |
| Secondary index | If the LIKE optimizer is disabled, review `str_match` for `LIKE` and `str_match_ignore_case` for `ILIKE`. The latter requires an ASCII substring. |
| Full-text index | If the LIKE optimizer is disabled, review `match_all('*term*')` only for a single-table `WHERE` filter using `ILIKE '%term%'` on the stream's only full-text field. The term must meet the same tokenizer limits. Searching multiple full-text fields could return extra rows. |

The LIKE optimizer (`ZO_INVERTED_INDEX_LIKE_OPTIMIZER_ENABLED`) is on by default. When it is on, the Advisor skips manual rewrites for indexed fields. A field that also qualifies for a secondary index gets only the secondary index recommendation. That requires `=`, `IN`, or `str_match` filters on at least five days and more than 50 distinct values in the sample.

After an upgrade, earlier history still counts toward ordinary filter usage. **Index advice** shows how many days have been processed with text pattern support when coverage is shorter than the configured window. If the Advisor cannot read that history, it omits the coverage count. The Advisor never changes a query or an index automatically.

## How recommendations are generated

On earlier Enterprise deployments, the legacy job analyzes recent query usage for each organization and stream. It records which fields were queried, what operators were used, and how frequently. The `query_recommendations` stream can contain the following legacy suggestions.

| Recommendation                             | Trigger condition (When this recommendation is shown)                                                                                      | Why the recommendation is made                                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Use `str_match`**                          | The field already has a secondary index, but queries on that field do not use `=`, `IN`, or `str_match`.            | These operators are optimized for indexed fields. Using them allows queries to take advantage of existing indexes. |
| **Use `match_all`**                          | The field is configured for full-text search, but queries on that field do not use the `match_all` function.        | The `match_all` function uses the full-text index efficiently. Without it, queries may perform slower scans.       |
| **Enable secondary index for col `field`** | Queries frequently use equality or membership operators (`=`, `IN`, or `str_match`) on a field that is not indexed. | Adding a secondary index on such fields can significantly reduce query latency.                                    |
| **Use full text search**                   | Queries frequently use pattern-based operators (`LIKE` or regex match) on a field.                                  | This pattern suggests that the field would perform better with full-text search enabled.                           |


:::note[Additional details]
- Fields used as partition keys are excluded from recommendations.  
- The engine estimates distinct value counts for the most active streams to help decide whether indexing will be effective.  
- Each recommendation includes the observed operators, total occurrences, and reasoning.
:::

## How to use it

Operators with permission to query the stream can read existing records.

1. Switch to the `_meta` organization in OpenObserve.
2. Go to **Logs**.
3. From the stream selection dropdown, select `query_recommendations`.
4. Select the time range for the historical records.
5. Click **Run query**.
![use-query-recommendations](../../../images/use-query-recommendations-v2.png)

## Field descriptions
| Field                 | Description                                                                 |
|-----------------------|-----------------------------------------------------------------------------|
| `_timestamp`          | Time when the recommendation was recorded.                                 |
| `column_name`         | Field name in the stream that the recommendation applies to.               |
| `stream_name`         | The stream where this field was queried.                                   |
| `all_operators`       | All operators observed for the field (example: =, >, <).                   |
| `operator`            | Primary operator considered for recommendation.                            |
| `occurrences`         | Number of times the field was queried with the specified operator.         |
| `total_occurrences`   | Total number of queries examined.                                           |
| `num_distinct_values` | Count of distinct values seen in the field.                                |
| `duration_hrs`        | Duration (in hours) over which this pattern was observed.                  |
| `reason`              | Explanation behind the recommendation, including observed operators and occurrence counts. |
| `recommendation`      | Specific suggestion such as **Use str_match**, **Use match_all**, **Enable secondary index**, or **Use full text search**. |
| `type`                | Indicates the type of optimization. Can be `SecondaryIndexStreamSettings`, `FTSStreamSettings`, or `QueryOptimisation`. |

## Examples and how to interpret recommendations
The examples below show how to interpret legacy records.

**Example 1** <br>
![example-1-query-recommendations](../../../images/example-1-query-recommendations-v2.png)
This recommendation indicates that the `event` field in the `usage` stream was queried with an equality (`=`) operator 15 times out of 15 total queries. Since all queries used this field with the `=` operator, a secondary index could improve performance.

:::note[Interpretation]
Add a secondary index on the `event` field in the `usage` stream for improved performance.
:::

<br>

**Example 2** <br>
![example-2-query-recommendations](../../../images/example-2-query-recommendations-v2.png)
This recommendation is for the `status` field in the `triggers` stream. The only query observed used `status` with the `IN` operator, and the field has 5 distinct values. Although the number is small, the uniform pattern indicates a potential for future optimization.

:::note[Interpretation]
Consider indexing status if query volume increases or performance becomes a concern.
:::

