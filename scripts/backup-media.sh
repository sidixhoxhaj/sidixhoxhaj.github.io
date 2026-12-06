#!/usr/bin/env bash
# Downloads every object of the public "media" bucket into a directory, keeping the paths.
# Usage: SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… scripts/backup-media.sh <output-dir>
# Uses the Storage REST API: POST /storage/v1/object/list/media (one folder, paged), then
# GET /storage/v1/object/media/{path}. Never prints the key.
set -euo pipefail

out="${1:?Usage: backup-media.sh <output-dir>}"
: "${SUPABASE_URL:?SUPABASE_URL is not set}"
: "${SUPABASE_SERVICE_ROLE_KEY:?SUPABASE_SERVICE_ROLE_KEY is not set}"
bucket="media"
base="${SUPABASE_URL%/}/storage/v1"
page=100
mkdir -p "$out"
count=0

api() {
  curl --silent --show-error --fail --location \
    --header "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
    --header "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
    "$@"
}

# Lists one folder page by page; folders (entries without an id) are walked recursively.
walk() {
  local prefix="$1" offset=0 response entries name path
  while :; do
    response="$(api --request POST "${base}/object/list/${bucket}" \
      --header "Content-Type: application/json" \
      --data "$(jq -n --arg prefix "$prefix" --argjson limit "$page" --argjson offset "$offset" \
        '{prefix: $prefix, limit: $limit, offset: $offset, sortBy: {column: "name", order: "asc"}}')")"
    entries="$(jq -r 'length' <<<"$response")"
    [ "$entries" -gt 0 ] || break
    while IFS=$'\t' read -r name is_file; do
      path="${prefix:+$prefix/}$name"
      if [ "$is_file" = "true" ]; then
        mkdir -p "$out/$(dirname "$path")"
        api --output "$out/$path" "${base}/object/${bucket}/$(jq -rn --arg p "$path" '$p | split("/") | map(@uri) | join("/")')"
        count=$((count + 1))
      else
        walk "$path"
      fi
    done < <(jq -r '.[] | [.name, (.id != null)] | @tsv' <<<"$response")
    [ "$entries" -ge "$page" ] || break
    offset=$((offset + page))
  done
}

walk ""
echo "Downloaded ${count} media files."
