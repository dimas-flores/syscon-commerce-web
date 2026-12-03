#!/bin/sh
# Copia diaria de la base de datos de la tienda (SQLite). Conserva 7 días.
set -eu
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p "$HOME/backups"
sudo docker exec -i deploy-api-1 php < "$HOME/backup-syscon.php" >/dev/null
sudo docker cp deploy-api-1:/tmp/backup.sqlite "$HOME/backups/syscon-$STAMP.sqlite"
sudo docker exec deploy-api-1 rm -f /tmp/backup.sqlite
gzip -f "$HOME/backups/syscon-$STAMP.sqlite"
find "$HOME/backups" -name 'syscon-*.sqlite.gz' -mtime +7 -delete
echo "Copia creada: $HOME/backups/syscon-$STAMP.sqlite.gz"
