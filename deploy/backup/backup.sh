#!/bin/sh
# Every night at 3 AM (Pakistan time): a full database dump, kept KEEP_DAYS days,
# and copied to the R2 bucket R2_BACKUP_BUCKET when the R2 keys are set.
set -eu
mkdir -p /backups

backup() {
  file="/backups/kaamset-$(date +%Y-%m-%d-%H%M).dump"
  pg_dump --format=custom --file="$file.part"
  mv "$file.part" "$file"
  echo "Backup saved: $file ($(du -h "$file" | cut -f1))"
  find /backups -name 'kaamset-*.dump' -mtime +"$KEEP_DAYS" -delete

  if [ -n "${R2_ACCESS_KEY_ID:-}" ]; then
    export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare \
      RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY" \
      RCLONE_CONFIG_R2_ENDPOINT="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"
    rclone copy "$file" "r2:$R2_BACKUP_BUCKET/" && echo "Copied to R2: $R2_BACKUP_BUCKET"
  fi
}

# One backup when the server starts, then one every night.
backup || echo "Backup failed"
while true; do
  now=$(date +%s)
  next=$(date -d "$(date +%Y-%m-%d) 03:00" +%s 2>/dev/null || echo $((now + 86400)))
  [ "$next" -le "$now" ] && next=$((next + 86400))
  sleep $((next - now))
  backup || echo "Backup failed"
done
