---
title: WhatsApp Alerts
metaTitle: Send alerts to WhatsApp from OpenObserve
description: "Send OpenObserve alerts to WhatsApp with a webhook destination and a raw payload template, through Meta's WhatsApp Cloud API or a hosted provider."
---

# Send alerts to WhatsApp

This page shows how to send alert notifications to a WhatsApp number with a **Web Hook** destination. No extra service between OpenObserve and WhatsApp is needed.

## Before you start

WhatsApp delivers a message that a business starts only when it uses a message template that Meta has approved. You need:

- A WhatsApp Business account with a phone number that can send through the API. You can use Meta's [WhatsApp Cloud API](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started) directly, or a provider.
- An approved [message template](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview) in the **Utility** category. The examples on this page use a template named `openobserve_alert`, in English, with this body:

```text
OpenObserve alert {{1}} is active on stream {{2}}: {{3}} records.
Open OpenObserve for the details.
```

:::note
This is a template in WhatsApp. The template you create in OpenObserve in the next step holds the request that fills its three variables.
:::

## Step 1: Create the template in OpenObserve

1. Go to **Reliability > Destination Templates** and click **New template**.
2. Enter a name, for example `whatsapp`.
3. Select **Raw payload**, then **Web Hook** as the template type.
4. Paste the body for the API you use. Replace `<RECIPIENT>` with the phone number that receives the alert, with its country code and without `+`.

:::::tabs
::::tab[WhatsApp Cloud API]
```json
{
  "messaging_product": "whatsapp",
  "to": "<RECIPIENT>",
  "type": "template",
  "template": {
    "name": "openobserve_alert",
    "language": { "code": "en" },
    "components": [
      {
        "type": "body",
        "parameters": [
          { "type": "text", "text": "{alert_name}" },
          { "type": "text", "text": "{stream_name}" },
          { "type": "text", "text": "{alert_count}" }
        ]
      }
    ]
  }
}
```
::::
::::tab[ArabyBot]
[ArabyBot](https://arabybot.com) is a hosted (paid) service on the WhatsApp Business Platform. Its request is shorter:

```json
{
  "to": "<RECIPIENT>",
  "template": "openobserve_alert",
  "language": "en",
  "variables": ["{alert_name}", "{stream_name}", "{alert_count}"]
}
```
::::
:::::

5. Click **Save**.

:::warning[Keep every variable on one line]
WhatsApp refuses a message when one of its variables is empty, or contains a line break, a tab or more than four spaces in a row. Do not use `{rows}` here: it writes one line per matching record.
:::

## Step 2: Create the destination

1. Go to **Reliability > Notification Destinations** and click **New destination**.
2. Choose **Custom Destination**, then **Web Hook**.
3. Fill in the following details:

:::::tabs
::::tab[WhatsApp Cloud API]
- **Template**: `whatsapp`
- **URL**:

    ```text
    https://graph.facebook.com/v26.0/<PHONE_NUMBER_ID>/messages
    ```

- **Method**: `POST`
- **Headers**: `Authorization` with the value `Bearer <ACCESS_TOKEN>`
::::
::::tab[ArabyBot]
- **Template**: `whatsapp`
- **URL**:

    ```text
    https://app.arabybot.com/api/v1/messages/template
    ```

- **Method**: `POST`
- **Headers**: `Authorization` with the value `Bearer <SEND_KEY>`
::::
:::::

4. Click **Save**.

To notify several people, create one template and one destination per number, and select all of the destinations in the alert.

## Step 3: Use the destination in an alert

Select the destination in a new or existing [alert](../../analytics/alerts/index.md). When the alert fires, the WhatsApp message arrives with the alert name, the stream and the number of records.

## Troubleshooting

If no message arrives, search the OpenObserve logs for `Error sending notification`. The line contains the answer of the API:

- **401**: the token in the `Authorization` header is wrong or has expired. The token that Meta's dashboard shows for a first test is temporary, so create a permanent one with a system user.
- **400**: the name, the language or the number of variables does not match the approved template, or a variable is not allowed, as explained in the warning above.

## Related pages

- [Alert destinations](alert-destinations.md)
- [Alert templates](templates.md)
- [Secrets](secrets.md), to keep the token out of the destination form (Enterprise Edition)
