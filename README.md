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
