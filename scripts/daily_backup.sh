#!/bin/bash
set -eo pipefail

export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:$PATH"

BACKUP_DIR="/srv/gonzalo-dep/backups"
mkdir -p "$BACKUP_DIR"

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="agenda_db_${TIMESTAMP}.sql.gz"
FILEPATH="${BACKUP_DIR}/${FILENAME}"

echo "=========================================================="
echo "=== [$(date)] 1. Generando dump comprimido de agenda_db ==="
echo "=========================================================="
PGPASSWORD=gonzalo123 pg_dump -U gonzalo_admin -h localhost agenda_db | gzip > "$FILEPATH"
chmod 600 "$FILEPATH"

FILESIZE=$(ls -lh "$FILEPATH" | awk '{print $5}')
echo "✅ Backup local creado: $FILEPATH ($FILESIZE)"

echo "=========================================================="
echo "=== [$(date)] 2. Subiendo a Google Drive (AgendaBackups/) ==="
echo "=========================================================="
rclone copy "$FILEPATH" gdrive:AgendaBackups/ --log-level INFO

echo "=========================================================="
echo "=== [$(date)] 3. Limpieza de backups locales (> 30 días) ==="
echo "=========================================================="
find "$BACKUP_DIR" -name "agenda_db_*.sql.gz" -mtime +30 -delete
find "$BACKUP_DIR" -name "agenda_codigo_*.tar.gz" -mtime +30 -delete
find "$BACKUP_DIR" -name "ia_codigo_*.tar.gz" -mtime +30 -delete

echo "=========================================================="
echo "=== [$(date)] 4. Backup semanal de código (Domingos o --with-code) ==="
echo "=========================================================="
if [ "$(date +%u)" = "7" ] || [ "${1:-}" = "--with-code" ]; then
  DATE_ONLY=$(date +"%Y%m%d")
  AGENDA_CODE_TAR="${BACKUP_DIR}/agenda_codigo_${DATE_ONLY}.tar.gz"
  IA_CODE_TAR="${BACKUP_DIR}/ia_codigo_${DATE_ONLY}.tar.gz"

  tar -czf "$AGENDA_CODE_TAR" \
    --exclude="node_modules" --exclude=".next" --exclude=".git" \
    --exclude="backups" --exclude=".env" --exclude=".env.*" \
    --exclude=".wwebjs_auth" --exclude=".wwebjs_cache" \
    --exclude="*.log" --exclude="*.sql" --exclude="*.sql.gz" \
    -C /srv gonzalo-dep
  chmod 600 "$AGENDA_CODE_TAR"
  rclone copy "$AGENDA_CODE_TAR" gdrive:AgendaBackups/ --log-level INFO

  if [ -d "/srv/ia-gonzadep" ]; then
    tar -czf "$IA_CODE_TAR" \
      --exclude="node_modules" --exclude=".next" --exclude=".git" \
      --exclude="backups" --exclude=".env" --exclude=".env.*" \
      --exclude=".wwebjs_auth" --exclude=".wwebjs_cache" \
      --exclude="*.log" --exclude="*.sql" --exclude="*.sql.gz" \
      -C /srv ia-gonzadep
    chmod 600 "$IA_CODE_TAR"
    rclone copy "$IA_CODE_TAR" gdrive:AgendaBackups/ --log-level INFO
  fi
  echo "✅ Backup semanal de código subido a Google Drive (sin .env ni sesiones)."
else
  echo "ℹ️ Hoy no es domingo ($(date +%A)); se omite backup semanal de código."
fi

echo "=========================================================="
echo "=== [$(date)] 5. Limpieza en Google Drive (> 30 días) ==="
echo "=========================================================="
rclone delete gdrive:AgendaBackups/ --min-age 30d || true

echo "=========================================================="
echo "=== [$(date)] Backup y sincronización completados con éxito ==="
echo "=========================================================="
