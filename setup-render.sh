#!/data/data/com.termux/files/usr/bin/bash
set -e

SERVICE_ID="srv-dcfda1c0916s73amoe40"

read -rsp "Render API Key: " RENDER_KEY
echo
read -rsp "Supabase Service Role Key: " SUPABASE_KEY
echo
read -rsp "Admin Access Code: " ADMIN_CODE
echo

SUPABASE_URL="https://rarmeaykngybjyugqqvr.supabase.co"
CLIENT_URL="https://url36.com,https://www.url36.com,https://url36-main.onrender.com"

update_var() {
  local key="$1"
  local value="$2"

  local payload
  payload=$(jq -n --arg value "$value" '{value:$value}')

  curl -fsS -X PUT \
    "https://api.render.com/v1/services/$SERVICE_ID/env-vars/$key" \
    -H "Authorization: Bearer $RENDER_KEY" \
    -H "Content-Type: application/json" \
    -d "$payload" >/dev/null

  echo "$key updated."
}

update_var "SUPABASE_URL" "$SUPABASE_URL"
update_var "SUPABASE_SERVICE_ROLE_KEY" "$SUPABASE_KEY"
update_var "ADMIN_ACCESS_CODE" "$ADMIN_CODE"
update_var "SUPABASE_BUCKET" "memes"
update_var "CLIENT_URL" "$CLIENT_URL"

unset RENDER_KEY SUPABASE_KEY ADMIN_CODE payload
echo "Environment variables saved. Existing DATABASE_URL preserved."
