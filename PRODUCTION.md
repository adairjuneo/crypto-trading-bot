# 🤖 Crypto Trading Bot - Ambiente de Produção Docker

Este guia ajuda você a configurar e executar o bot de trading em um ambiente Docker local que simula produção, permitindo execução contínua por 24h+ para análise de logs e estratégias.

## 📋 Pré-requisitos

- Docker e Docker Compose instalados
- Credenciais da API Binance
- Pelo menos 2GB de RAM livre
- 10GB de espaço em disco

## 🚀 Configuração Rápida

### 1. Configure as Variáveis de Ambiente

```bash
# Copie o arquivo de exemplo
cp .env.production .env.production.local

# Edite com suas credenciais reais
nano .env.production
```

**⚠️ IMPORTANTE:** Configure suas credenciais da Binance:

```env
BINANCE_API_KEY=sua_chave_api_aqui
BINANCE_API_SECRET=seu_secret_api_aqui
```

### 2. Deploy Automático

```bash
# Executa o deploy completo
./deploy.sh
```

O script automaticamente:

- ✅ Verifica dependências
- ✅ Configura o banco PostgreSQL
- ✅ Constrói a imagem Docker
- ✅ Executa migrações do Prisma
- ✅ Inicia os serviços com health checks

## 📊 Monitoramento

### Ver Status do Sistema

```bash
./monitor.sh
```

### Logs em Tempo Real

```bash
# Todos os serviços
docker-compose --env-file .env.production logs -f

# Apenas o bot
docker-compose --env-file .env.production logs -f crypto-bot

# Apenas o banco
docker-compose --env-file .env.production logs -f postgres
```

### Filtrar Logs por Tipo

```bash
# Apenas erros
docker-compose --env-file .env.production logs crypto-bot | grep ERROR

# Apenas operações de compra/venda
docker-compose --env-file .env.production logs crypto-bot | grep -i "buy\|sell"

# Estratégias EMA
docker-compose --env-file .env.production logs crypto-bot | grep -i "ema\|strategy"
```

## 💾 Backup e Restore

### Backup Automático

```bash
./backup.sh
```

### Backup Manual

```bash
docker-compose --env-file .env.production exec postgres pg_dump -U crypto-bot -d crypto-bot > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Restore

```bash
# Parar o bot (manter o banco)
docker-compose --env-file .env.production stop crypto-bot

# Restaurar backup
cat backup_file.sql | docker-compose --env-file .env.production exec -T postgres psql -U crypto-bot -d crypto-bot

# Reiniciar o bot
docker-compose --env-file .env.production start crypto-bot
```

## 🔧 Comandos Úteis

### Controle dos Serviços

```bash
# Parar tudo
docker-compose --env-file .env.production down

# Reiniciar apenas o bot
docker-compose --env-file .env.production restart crypto-bot

# Rebuild completo
docker-compose --env-file .env.production up --build -d

# Ver status
docker-compose --env-file .env.production ps
```

### Acesso ao Banco

```bash
# Terminal PostgreSQL
docker-compose --env-file .env.production exec postgres psql -U crypto-bot -d crypto-bot

# Executar query rápida
docker-compose --env-file .env.production exec postgres psql -U crypto-bot -d crypto-bot -c "SELECT COUNT(*) FROM \"Price\";"
```

### Debug do Container

```bash
# Terminal dentro do container do bot
docker-compose --env-file .env.production exec crypto-bot sh

# Ver variáveis de ambiente
docker-compose --env-file .env.production exec crypto-bot env

# Ver arquivos de log
docker-compose --env-file .env.production exec crypto-bot ls -la logs/
```

## 📈 Endpoints Disponíveis

- **Health Check:** http://localhost:3000/health
- **Bot Status:** http://localhost:3000/api/bot/status
- **Start Bot:** POST http://localhost:3000/api/bot/start
- **Stop Bot:** POST http://localhost:3000/api/bot/stop
- **WebSocket Prices:** ws://localhost:3000/ws/price

## 🔍 Análise de Performance

### Métricas de Sistema

```bash
# Uso de recursos
docker stats --no-stream

# Espaço em disco
df -h

# Tamanho dos logs
du -sh logs/
```

### Queries de Análise

```sql
-- Total de trades nas últimas 24h
SELECT COUNT(*) FROM "Trade" WHERE "createdAt" > NOW() - INTERVAL '24 hours';

-- Preços por símbolo (última hora)
SELECT symbol, COUNT(*), AVG(CAST(price AS DECIMAL))
FROM "Price"
WHERE ts > EXTRACT(EPOCH FROM NOW() - INTERVAL '1 hour') * 1000
GROUP BY symbol;

-- Candles finalizados por símbolo
SELECT symbol, interval, COUNT(*)
FROM "Candle"
WHERE "isFinal" = true
GROUP BY symbol, interval;
```

## 🚨 Troubleshooting

### Bot não inicia

```bash
# Verificar logs de erro
docker-compose --env-file .env.production logs crypto-bot | grep ERROR

# Verificar configuração
docker-compose --env-file .env.production exec crypto-bot env | grep BINANCE
```

### Banco de dados não conecta

```bash
# Verificar status do PostgreSQL
docker-compose --env-file .env.production exec postgres pg_isready -U crypto-bot -d crypto-bot

# Resetar o banco (⚠️ CUIDADO - apaga dados)
docker-compose --env-file .env.production down -v
./deploy.sh
```

### Performance ruim

```bash
# Verificar recursos
docker stats

# Limpar logs antigos
docker system prune -f

# Otimizar banco
docker-compose --env-file .env.production exec postgres psql -U crypto-bot -d crypto-bot -c "VACUUM ANALYZE;"
```

## 📝 Logs Importantes

### Localização dos Logs

- **Container logs:** `docker-compose logs`
- **Application logs:** `./logs/` (se configurado)
- **PostgreSQL logs:** Container interno

### Padrões de Log para Análise

- `[INFO]` - Operações normais
- `[ERROR]` - Erros que precisam atenção
- `BUY` / `SELL` - Operações de trading
- `EMA` - Cálculos de estratégia
- `WebSocket` - Conexões com Binance

## ⚡ Execução 24h

Para execução contínua por 24h:

1. **Configure restart policies:** `unless-stopped` (já configurado)
2. **Monitore recursos:** Use `./monitor.sh` regularmente
3. **Backup periódico:** Configure cron para `./backup.sh`
4. **Rotação de logs:** Configurada para 5 arquivos x 10MB
5. **Health checks:** Automáticos a cada 30s

### Cron para Backup Automático (opcional)

```bash
# Editar crontab
crontab -e

# Adicionar linha para backup a cada 6 horas
0 */6 * * * cd /path/to/crypto-trading-bot && ./backup.sh
```

## 🎯 Próximos Passos

Após 24h de execução, analise:

- Logs de erro para ajustes
- Performance das estratégias EMA
- Uso de recursos do sistema
- Dados coletados no banco
- Padrões de trading identificados

**Boa sorte com seu bot! 🚀**
