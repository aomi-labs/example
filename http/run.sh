#!/usr/bin/env bash
set -euo pipefail

# Only print the value. The full response can contain a private capability.
jq -Rs '{program: .}' <<'PROGRAM' |
token=$(evm_get_contract chain_id=1 address=0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 mode="abi" auto_resolve_proxy=true)
return $token.found
PROGRAM
  curl -fsS --max-time 60 https://api.aomi.dev/v1/run --json @- |
  jq -e '.value == true'
