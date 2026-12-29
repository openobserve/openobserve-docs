---
title: Stream Details
description: View and manage detailed stream settings in OpenObserve, including retention, query limits, schema, and usage stats via the Stream Details panel.
---

After you complete [data ingestion](streams-in-openobserve.md#ingest-data-into-stream), use **Stream Details** to view stream details and manage stream settings.

## Overview 
Use **Stream Details** to inspect schemas, apply sensitive-data redaction using regex patterns, set data retention and query limits, and configure ingestion options such as flatten level, storing original data, and enabling distinct values.

:::note[Where to find it]
1. Go to **Streams**.
2. In the **Actions** column, select the **Stream Detail** icon. The stream details open in a side panel titled with the stream name.
![Streams list with the Stream Detail icon highlighted on a stream row](../../../images/stream-details-access-v2.png) 
:::

:::note[Who can access it]
User roles that have permission to update Streams can modify the stream settings from the **Stream Details** page. The permission needs to be assigned to appropriate user roles using role-based access control (RBAC). 
:::


## Stream details
The header cards in the **Stream Details** panel show high-level status for the selected stream:

- **Stream Name**: Name of the selected stream, shown as the panel title.
![Stream Detail drawer header with the stream name](../../../images/stream-name-v2.png) 
- **Events**: Total number of ingested events.
![Stream Detail summary cards for Events, Ingested Data, Compressed Size and Index Size](../../../images/stream-details-v2.png)   
- **Ingested Data**: Uncompressed size of the stored data.  
- **Compressed Size**: Storage space used after compression.  
- **Index Size**: Size of the tantivy files generated for full text search index. Other index types, such as KeyValue filters and hash partitions, do not affect this value.   

:::note[Note]
OpenObserve Cloud does not show the **Compressed Size** and **Index Size** cards.
:::

![Time range of the data in the stream, shown next to the drawer title](../../../images/stream-start-end-time-v2.png)
- **Time range**: Start time is the timestamp of the oldest data and end time is the timestamp of the newest data. If the ingested data has a `_timestamp` field, it will be according to that. If the ingested data does not have a ` _timestamp` field, then the start time will be the oldest time of ingestion and end time will be the newest time of ingestion.  

## Schema Settings
Inspect and manage the schema of a stream. <br>
This tab allows you to review detected fields, assign index types, define user-defined schemas, and apply sensitive data redaction patterns. <br>
![Schema Settings tab of the Stream Detail drawer listing fields with their type and index type](../../../images/stream-details-schema-settings-v2.png)
<br>
To learn more about Schema Settings, visit the [Schema Settings](https://openobserve.ai/docs/user-guide/data-processing/streams/schema-settings/) page. 


## Extended Retention
![Extended Retention tab with the extension banner and the Select Date picker](../../../images/extended-retention-v2.png)
Allows you to retain specific segments of your stream data beyond the configured stream-level or global retention period. To learn more, see the [Extended Retention](https://openobserve.ai/docs/user-guide/data-processing/streams/extended-retention/) page.

## Cross-Linking
When cross-linking is enabled (`ZO_ENABLE_CROSS_LINKING=true`), logs streams show a **Cross-Linking** tab where you manage the stream's cross-links. To learn more, see [Cross-Linking](../../data-exploration/cross-linking.md).

## Configuration
The **Configuration** tab provides options to configure stream-level limits and ingestion behavior.
![Configuration tab with Data Retention (days), Max Query Range (hours), Flatten Level and the stream toggles](../../../images/stream-details-configuration-v2.png)

### Data Retention (days)
Sets how long data is retained in this stream. If you leave it empty, the stream inherits a default, and the text under the field shows it, for example **Leave empty to use the default for this stream type: 14 days** (14 is an example only). It shows **keep forever** when no retention applies.

![Configuration tab with Data Retention (days) empty and the inherited default shown under the field](images/stream-details-inherited-retention.png)

The inherited default is the first value set, in this order: the organization's [data retention defaults](../../account-administration/management/general-settings.md#data-retention-defaults) (Enterprise) row for the stream's type, the organization **Default**, the global value for the stream's type, then the global default set by `ZO_COMPACT_DATA_RETENTION_DAYS` (3650 days unless changed). A value you enter here overrides all of them. To go back to inheriting, clear the field and save: the stream's own value becomes `0`, the inherited default applies straight away, and the old number is not kept anywhere. A stream that already has its own value keeps it, and organization defaults change only streams that have none. This includes streams created with the **New stream** form in version 1.2.0 or earlier, which was pre-filled with `14` and saved it as the stream's own value whenever the field was shown (it was shown while the global value was above 0, which the built-in 3650 is); streams created from version 1.3.0 are not pre-filled. To make such a stream inherit, clear the field and save (or send `"data_retention": 0` in the [stream settings API](../../../reference/api/stream/setting.md)). Data older than the inherited period is deleted on the next compactor retention run, and deleted data cannot be restored. An index stream, and a derived metadata stream with no value of its own, follow the stream they come from. See [Which retention a stream gets](../../account-administration/management/general-settings.md#which-retention-a-stream-gets).

**What you can enter.** The stream's own value has a different minimum from the organization defaults, which need at least 3 days:

- **Empty or `0`**: the stream inherits.
- **`1` or more**: accepted, with no 3-day minimum. The same holds for `data_retention` in the [stream settings API](../../../reference/api/stream/setting.md). A very short value deletes the older data on the next retention run, with no confirmation.
- **Negative**: the UI refuses it (**Invalid Data Retention Period: Retention period must be at least 1 day.**). The API accepts it but treats it as no value of its own, so use `0` to inherit.
- **Compliance streams** (storage class `compliance`): at least 30 days when you set a value on the stream, otherwise the API returns `400`. A value inherited from an organization default or the global setting is not checked against that minimum.

Example: to keep one stream's data for 30 days, type `30` in **Data Retention (days)** and select **Update Settings**, or send `{"data_retention": 30}` with `PUT /api/<org_id>/streams/<stream_name>/settings?type=logs`.

### Max Query Range (hours)
Sets the maximum time span allowed per query. This can help reduce query load. Note that this is stream and org specific.   

- You can set a global value as the maximum query range, for all streams across all organizations using the following environment variable:  
```
ZO_DEFAULT_MAX_QUERY_RANGE_DAYS  
```  
However, when a non-zero Max query range is set on a stream, the value set through **Stream Details** overrides the global value. <br> By default, both the environment variable and the **Max Query Range** value are set to zero, which means there is no limit.

### Flatten Level
 
Controls how deeply nested JSON is flattened during ingestion for this stream.
Flattening converts nested structures into dot-delimited keys.

- Streams can have different nesting depths. Set a suitable level here without changing the global default.
- The flatten level accepts non-negative integers. A value of 0 means no limit, all nested fields are flattened.
If left blank, the stream inherits the global ZO_INGEST_FLATTEN_LEVEL. The UI displays the current global value for context. 

### Use Stream Stats for Partitioning 
When you enable this toggle, OpenObserve assumes that all your data present in the stream is equally split and creates equal sized partitions between the start and end time. 

### Store Original Data
Keeps the raw, original document alongside parsed fields. This option is not shown for traces streams.
Useful for audits and reprocessing. Increases storage because raw payloads are preserved.

### Enable Distinct Values
Indexes the fields that dashboard variables read values from, so value lookups for those fields are served from the index instead of a full scan. On by default. To learn more, see [Distinct Values](distinct-values.md). 


## Troubleshooting

- If stream details appear blank, verify that the data has been successfully ingested.
- Ensure you have the necessary role permissions to view or modify stream settings.

## Next Steps

- [Schema Settings](schema-settings.md)
- [Extended Retention](extended-retention.md)
