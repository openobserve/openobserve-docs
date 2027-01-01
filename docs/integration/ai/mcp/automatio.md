---
title: Automatio
metaTitle: Connect Automatio to the OpenObserve MCP server
description: "Connect OpenObserve to Automatio over MCP with a user name and password, then ask about logs, metrics, and traces in a chat or in a scheduled automation."
---

# Connect Automatio to OpenObserve

[Automatio](https://automatio.ai) is a hosted AI agent for automation, coding, and research. Connected to the OpenObserve MCP server, it can query your logs, metrics, and traces when you ask in a chat, or on a schedule that you set up in the chat.

## Prerequisites

- An Automatio account. The free plan works and needs no card.
- An OpenObserve instance that is reachable from the internet over HTTPS. Automatio runs in the cloud, so it can't reach `localhost` or a private network.
- The email and password of the OpenObserve user that Automatio should sign in as. Use a dedicated user, as described in [Security considerations](index.md#security-considerations).

## Connect the server

1. In Automatio, open **Integrations** > **MCP** and select **Add by URL**.
2. Enter a name, for example `OpenObserve`.
3. Enter your MCP endpoint as the URL. In OpenObserve, **IAM** > **MCP Server** shows it for the current organization:

    ```
    https://your-instance/api/{org_id}/mcp
    ```

4. Set **Sign-in** to **API key or token**.
5. Set **Where the key goes** to **Authorization: Basic (user name and password)**.
6. Enter the email of the OpenObserve user as **User name**, and its password as **Password**. You don't need to create a Base64 token, Automatio encodes the two for you.
7. Select **Save and continue**.

Automatio signs in and lists the tools that OpenObserve exposes directly, such as `SearchSQL`, `StreamList`, and `StreamSchema`.

## Limit what the agent can do

`tools_call` runs any other OpenObserve tool that the agent finds with `tool_search`, including the destructive ones marked ⚠️ in [Available tools](index.md#available-tools). To let Automatio only read data, open the connection's **Tool access** list and turn off `tools_call`.

## Ask a question

Start a chat and ask about your data:

```
In OpenObserve, which service logged errors in the last 24 hours, how many, and when did they start?
```

Automatio looks up the streams and their schema, runs SQL searches, and answers with the numbers it found.

To repeat a check, ask for a schedule in the same chat, for example "check this every morning at 8:00". Each run posts its result in that chat.

## Troubleshooting

:::accordion[The server rejects the sign-in]

- Check the email and password by signing in to the OpenObserve UI with them.
- Open the connection's menu, select **Edit**, and enter the user name and password again.
:::

:::accordion[Automatio can't reach the server]

- Confirm that the URL starts with `https://` and ends with `/api/{org_id}/mcp`.
- Confirm that the instance answers from outside your network.
:::

## Next steps

- [MCP Overview](index.md): all tools, security advice, and other clients.
- [Automatio documentation](https://automatio.ai/docs)
