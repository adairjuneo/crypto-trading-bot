# Crypto Trading BOT 🪙🔗🤖

BOT para negociações(compra/venda) de cripto moedas utilizando a API da Binance para efetuar esses tradings com base em técnicas consolidadas de mercado. Inicialmente utilizaremos o ambiente **Binance Testnet** para implementar um modelo inicial de testes sem correr grandes riscos.

## 🧾 Overview

**Principais funcionalidades**

- Conexão real-time com o mercado de cripto via Testnet.
- Coletar dados do mercado para análises.
- Calcular sinais de compra e venda.
- Executar ordens de compra e venda na Testnet.
- Organizar e salvar dados para exibição em interface.
- Possibilidade de ativar/desativar operações do BOT.

## ☁️ Architecture

- **Node.js + TypeScript** para construir o BOT.
- **Fastify** para criar uma API simples que pode ser conectada há um front-end.
- **Binance API(Testnet)** estabelecer conexão com o mercado de crypto.
- **Websocket** para lhe dar com conexão em tempo real.
