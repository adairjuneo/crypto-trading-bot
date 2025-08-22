#!/bin/bash

# ==============================================
# MONITORING SCRIPT - CRYPTO TRADING BOT
# ==============================================

# Cores para output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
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

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

echo "======================================"
echo "🤖 CRYPTO TRADING BOT - STATUS"
echo "======================================"

# Status dos containers
log_info "Status dos containers:"
docker-compose --env-file .env.production ps

echo ""

# Health checks
log_info "Health checks:"
if docker-compose --env-file .env.production ps | grep -q "healthy"; then
    log_success "Serviços saudáveis ✅"
else
    log_warning "Verificando saúde dos serviços..."
fi

echo ""

# Uso de recursos
log_info "Uso de recursos:"
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}" $(docker-compose --env-file .env.production ps -q)

echo ""

# Logs recentes com erros
log_info "Últimos erros nos logs (últimas 50 linhas):"
docker-compose --env-file .env.production logs --tail=50 crypto-bot | grep -i error || echo "Nenhum erro encontrado nos logs recentes ✅"

echo ""

# Espaço em disco
log_info "Espaço em disco:"
df -h . | tail -1

echo ""

# Tamanho dos logs
log_info "Tamanho dos arquivos de log:"
if [ -d "./logs" ]; then
    du -sh ./logs/* 2>/dev/null || echo "Nenhum arquivo de log encontrado"
else
    echo "Diretório de logs não existe"
fi

echo ""

# Uptime dos containers
log_info "Uptime dos containers:"
docker-compose --env-file .env.production ps --format "table {{.Service}}\t{{.Status}}"

echo ""
log_success "Monitoramento concluído!"
echo "💡 Para logs em tempo real: docker-compose --env-file .env.production logs -f crypto-bot"
