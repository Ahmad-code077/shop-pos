#!/usr/bin/env bash
# Starts the shop app; close this terminal to stop it.
exec node "$(dirname "$0")/scripts/shop.mjs" "$@"
