# Telebot

A local bridge between one private Telegram chat and one T3 Code gateway thread. The listener forwards owner text to the gateway. The agent answers on Telegram and handles requests from other threads.

## Run locally

Use Node.js 26 and a running T3 Code installation with the `t3` CLI on PATH.
Keep `~/.config/telebot` private (0700), with these files readable only by you (0600).

- `token` contains the BotFather token.
- `config.json` contains numeric `owner` (verified private sender ID), string `thread` (gateway thread ID), and numeric `offset` (the verified pairing update ID plus one).

Run `node --test`, then `node telebot.mjs listen` from the checkout. Use one listener per bot and no webhook. SQLite stores the polling cursor and reply destinations. Failed T3 submissions retry and can duplicate a message if the acknowledgement was lost. Only text messages are supported.

## Relay a message

Ask the gateway thread via t3_thread_send to relay a message, including the originating thread ID, project, and display name. The gateway sends plain text via stdin to `node telebot.mjs send [origin-thread-id]`. Replies carry that destination back to the gateway. See [agent instructions](AGENTS.md).

The gateway has the permissions of its T3 agent. The private chat and local account must both be trusted.

## T3 environment tool

Run `npm ci --ignore-scripts` in this checkout. Register an environment-wide stdio MCP server named `telebot` using T3's MCP settings. Use the absolute Node executable as the command. Supply these arguments in order:

1. Absolute path to `relay.mjs`
2. Gateway thread ID from your local configuration
3. Absolute path to the T3 CLI

Leave eager startup off. Keep the checkout and Node path available. Start a fresh provider session if the tool list is stale.

Ask an agent to notify you on Telegram. Its `telegram_notify` tool accepts only a message (1–3500 characters). T3 supplies the origin through `T3CODE_THREAD_ID`. Never set this to a fixed ID in server settings. The relay rejects missing context and gateway loops. It passes text on stdin to the T3 CLI and never reads Telegram credentials. Success means T3 accepted the request. Delivery still requires the gateway agent to process it.

For a live check, request a notification from a non-gateway thread, then reply to that specific message in Telegram. Confirm the response reaches the original thread.

### Existing sessions

If the session has a stale MCP tool list, run the same relay from the T3 shell with a quoted heredoc. Install a local wrapper named `telegram_notify` that runs the MCP command with the same arguments followed by `--stdin`. The wrapper inherits the calling thread ID. No Telegram credentials are required.

```sh
~/.local/bin/telegram_notify <<'MESSAGE'
Ready for review.
MESSAGE
```
