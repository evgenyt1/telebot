# Telebot

Telebot will give you one private Telegram conversation with a dedicated T3 Code agent.

## Planned workflow

- Other T3 threads ask Telebot to relay a message. Each relay identifies the project and thread.
- Reply to a relay to send instructions back to its original thread through Telebot.
- Address Telebot directly to coordinate work across threads. If the destination is unclear, Telebot asks before forwarding.

## Local setup

The planned macOS service will use Telegram long polling and store reply mappings locally. Only the paired owner's private chat will be accepted. Keep the bot token and pairing data outside the checkout.

This repository currently contains the project outline. The service and T3 integration are pending.
