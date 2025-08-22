#!/bin/bash

# ==============================================
# CRYPTO TRADING BOT - PRODUCTION DEPLOYMENT
# ==============================================

set -e

echo "🚀 Iniciando deploy do Crypto Trading Bot..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Função para logs coloridos
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Verificar se Docker está rodando
if ! docker info > /dev/null 2>&1; then
    log_error "Docker não está rodando! Inicie o Docker primeiro."
    exit 1
fi

# Verificar se o arquivo .env.production existe
if [ ! -f ".env.production" ]; then
    log_error "Arquivo .env.production não encontrado!"
    log_info "Criando .env.production de exemplo..."
    cp .env.production .env.production.example
    log_warning "Configure suas variáveis em .env.production antes de continuar!"
    exit 1
fi

# Criar diretórios necessários
log_info "Criando diretórios necessários..."
mkdir -p logs
mkdir -p backups

# Verificar se as variáveis críticas estão configuradas
log_info "Verificando configuração..."
source .env.production

if [ "$BINANCE_API_KEY" = "your_binance_api_key_here" ] || [ "$BINANCE_API_SECRET" = "your_binance_api_secret_here" ]; then
    log_error "Configure suas credenciais da Binance em .env.production!"
    exit 1
fi

# Parar containers existentes
log_info "Parando containers existentes..."
docker-compose --env-file .env.production down

# Limpar imagens antigas (opcional)
read -p "Deseja limpar imagens Docker antigas? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    log_info "Limpando imagens antigas..."
    docker system prune -f
fi

# Build e start dos serviços
log_info "Construindo e iniciando serviços..."
docker-compose --env-file .env.production up --build -d

# Aguardar serviços ficarem prontos
log_info "Aguardando serviços ficarem prontos..."
sleep 10

# Verificar se o PostgreSQL está pronto
log_info "Verificando PostgreSQL..."
docker-compose --env-file .env.production exec -T postgres pg_isready -U crypto-bot -d crypto-bot

# Executar migrações do Prisma
log_info "Executando migrações do banco de dados..."
docker-compose --env-file .env.production exec -T crypto-bot npx prisma migrate deploy

# Verificar status dos serviços
log_info "Verificando status dos serviços..."
docker-compose --env-file .env.production ps

# Mostrar logs iniciais
log_info "Últimos logs do bot:"
docker-compose --env-file .env.production logs --tail=20 crypto-bot

log_success "🎉 Deploy concluído com sucesso!"
log_info "📊 Acesse o bot em: http://localhost:3333"
log_info "🗄️  PostgreSQL disponível em: localhost:5432"
log_info ""
log_info "📝 Comandos úteis:"
log_info "  Ver logs em tempo real: docker-compose --env-file .env.production logs -f crypto-bot"
log_info "  Parar serviços: docker-compose --env-file .env.production down"
log_info "  Reiniciar bot: docker-compose --env-file .env.production restart crypto-bot"
log_info "  Backup do banco: ./backup.sh"
