#!/bin/bash

# ==============================================
# BACKUP SCRIPT - CRYPTO TRADING BOT DATABASE
# ==============================================

set -e

# Configurações
BACKUP_DIR="./backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="crypto-bot-backup_${DATE}.sql"
CONTAINER_NAME="crypto-trading-bot_postgres_1"

# Cores para output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se o diretório de backup existe
mkdir -p $BACKUP_DIR

# Verificar se o container PostgreSQL está rodando
if ! docker ps | grep -q postgres; then
    log_error "Container PostgreSQL não está rodando!"
    exit 1
fi

log_info "Iniciando backup do banco de dados..."

# Executar backup
docker-compose --env-file .env.production exec -T postgres pg_dump -U crypto-bot -d crypto-bot > "${BACKUP_DIR}/${BACKUP_FILE}"

# Verificar se o backup foi criado
if [ -f "${BACKUP_DIR}/${BACKUP_FILE}" ]; then
    BACKUP_SIZE=$(du -h "${BACKUP_DIR}/${BACKUP_FILE}" | cut -f1)
    log_success "Backup criado: ${BACKUP_FILE} (${BACKUP_SIZE})"
else
    log_error "Falha ao criar backup!"
    exit 1
fi

# Limpar backups antigos (manter apenas os últimos 7 dias)
log_info "Limpando backups antigos..."
find $BACKUP_DIR -name "crypto-bot-backup_*.sql" -mtime +7 -delete

log_success "Backup concluído com sucesso!"
