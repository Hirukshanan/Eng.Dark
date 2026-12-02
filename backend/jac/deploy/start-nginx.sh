#!/bin/sh
set -eu

# Permit a single serialized browser origin. HTTP is reserved for loopback staging.
if ! printf '%s\n' "${PORTFOLIO_ORIGIN:-}" | grep -Exq 'https://[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?(:[1-9][0-9]{0,4})?|http://(localhost|127\.0\.0\.1)(:[1-9][0-9]{0,4})?'; then
    echo 'Invalid PORTFOLIO_ORIGIN. Use one HTTPS origin or a loopback HTTP origin.' >&2
    exit 1
fi
# Reject extra lines before template substitution.
test "$(printf '%s' "$PORTFOLIO_ORIGIN" | wc -l)" -eq 0
envsubst '$PORTFOLIO_ORIGIN' < /opt/eng-dark/nginx.conf > /tmp/nginx.conf
nginx -t -c /tmp/nginx.conf
exec nginx -c /tmp/nginx.conf -g 'daemon off;'
