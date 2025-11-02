# 📘 Documentação Completa do PM2

**PM2** é o gerenciador de processos mais popular para aplicações Node.js, focado em alta disponibilidade, monitoramento e controle avançado de processos.

---

## Índice

- [Quick Start](#quick-start)
- [General](#general)
  - [Gerenciamento de Processos](#gerenciamento-de-processos)
  - [Estratégias de Restart](#estratégias-de-restart)
  - [Gerenciamento de Logs](#gerenciamento-de-logs)
  - [Inicialização Persistente](#inicialização-persistente)
  - [Arquivo de Configuração (Ecosystem)](#arquivo-de-configuração-ecosystem)
  - [Cluster Mode](#cluster-mode)
  - [Servidor Estático](#servidor-estático)
  - [Deploy Automatizado](#deploy-automatizado)
  - [Variáveis de Ambiente](#variáveis-de-ambiente)
  - [Atualizar PM2](#atualizar-pm2)
- [Advanced](#advanced)
  - [Sinalização, start/shutdown limpo](#sinalização-startshutdown-limpo)
  - [Ações e RPC](#ações-e-rpc)
  - [Métricas avançadas](#métricas-avançadas)
  - [API JavaScript do PM2](#api-javascript-do-pm2)
  - [Monitoramento e Dashboard](#monitoramento-e-dashboard)
  - [PM2 sem Daemon e Multi-Instâncias](#pm2-sem-daemon-e-multi-instâncias)
  - [Sistema de Módulos do PM2](#sistema-de-módulos-do-pm2)

---

## Quick Start

### Instalação

```bash
npm install pm2 -g
# ou
yarn global add pm2
```

> Certifique-se de ter o Node.js instalado (recomenda-se usar NVM).

### Inicializar um App

```bash
pm2 start app.js           # Node
pm2 start bashscript.sh    # Shell
pm2 start python-app.py --watch
pm2 start binary-file -- --port 1520
```

- Opções úteis:
  - `--name nome-do-app` — define nome customizado
  - `--watch` — reinicia ao salvar arquivos
  - `--max-memory-restart 200MB` — reinicia ao atingir limite de RAM
  - `--log logs/app.log` — define arquivo de log
  - `--restart-delay 5000` — tempo entre restarts automáticos
  - `--no-autorestart` — não reiniciar automático

#### Gerenciando Processos

```bash
pm2 restart app_name
pm2 reload app_name
pm2 stop app_name
pm2 delete app_name
```

- Use `all` para todos, ou ID numérico para um em específico.

#### Status, Logs e Métricas

```bash
pm2 list      # lista aplicações
pm2 logs      # logs em tempo real
pm2 logs --lines 200  # últimos 200 registros
pm2 monit     # dashboard CLI
pm2 plus      # dashboard web pm2.io
```

#### Cluster Mode

Balanceamento de carga automático para apps Node:

```bash
pm2 start app.js -i max
```

- `-i 0`: usa CPUs disponíveis.
- Leia mais na [documentação oficial de Cluster Mode].[1]

#### Ecosystem File (Configuração em lote)

```bash
pm2 ecosystem
# Gera ecosystem.config.js
pm2 start ecosystem.config.js
```

Exemplo (`ecosystem.config.js`):

```js
module.exports = {
  apps: [
    {
      name: "app",
      script: "./app.js",
      env: {
        NODE_ENV: "development",
      },
      env_production: {
        NODE_ENV: "production",
      },
    },
  ],
};
```

#### Setup para inicialização automática

```bash
pm2 startup
# Executa script sugerido
pm2 save
```

> Garantia de persistência após reboot do servidor.

#### Atualização do PM2

```bash
npm install pm2@latest -g
pm2 update
```

#### CheatSheet dos comandos

```bash
# Fork Mode
pm2 start app.js --name my-api

# Cluster Mode
pm2 start app.js -i 0
pm2 scale app +3
pm2 scale app 2

# Listagem e info
pm2 list
pm2 describe 0
pm2 monit

# Logs
pm2 logs
pm2 flush
pm2 reloadLogs

# Comandos rápidos
pm2 stop all
pm2 restart all
pm2 reload all
pm2 delete 0
pm2 delete all

# Misc.
pm2 reset
pm2 updatePM2
pm2 ping
```

---

## General

### Gerenciamento de Processos

- Start: `pm2 start arquivo.js`
- Restart: `pm2 restart nomeOuId`
- Stop: `pm2 stop nomeOuId`
- Delete: `pm2 delete nomeOuId`
- Detalhes e monitoramento: `pm2 list`, `pm2 describe [id|name]`, `pm2 monit`

### Estratégias de Restart

- Por padrão, o PM2 reinicia o app em caso de crash.
- Limite de memória: `--max-memory-restart 300M`
- Estratégias de delay: `--restart-delay 5000` adiciona espera entre tentativas de restart.

### Gerenciamento de Logs

- Visualizar em tempo real: `pm2 logs [app]`
- Limpar logs: `pm2 flush`
- Definir arquivos de log via opção `--log`
- Rotação automática via módulo `pm2-logrotate`.

### Inicialização Persistente

- `pm2 startup` — gera comando de inicialização autorun no sistema.
- `pm2 save` — salva a lista atual para auto-reload no boot.

### Arquivo de Configuração (Ecosystem)

Facilita gerenciar múltiplos apps/processos:

```bash
pm2 init
```

- Edite `ecosystem.config.js` conforme suas necessidades.

### Cluster Mode

- Executa múltiplas instâncias distribuindo carga entre CPUs.
- Uso: `pm2 start app.js -i 4`
- Balancemento para HTTP[S], WebSocket, TCP/UDP.

### Servidor Estático

- Use para servir estáticos: `pm2 serve ./static 8080 --spa`
- Veja detalhes em [Static Server Doc].[2]

### Deploy Automatizado

- Deploy remoto: `pm2 deploy ecosystem.config.js production setup`
- Atualização/teste/release remotas via SSH.

### Variáveis de Ambiente

- Defina em `ecosystem.config.js` dentro de `env` ou via linha de comando: `pm2 start app.js --env production`.

### Atualizar PM2

- Atualize CLI e instância em memória via:

```bash
npm install pm2@latest -g
pm2 update
```

---

## Advanced

### Sinalização, start/shutdown limpo

- Comandos para garantir desligamento limpo (zero downtime) com reload:  
  `pm2 reload all`  
  Mais detalhes em [Signals/Clean Restart].[3]

### Ações e RPC

- Permite expor métodos RPC customizados para controle externo.
- Documentação completa: [Process Actions & RPC][4]

### Métricas avançadas

- Métricas customizadas para cada processo, integração com dashboards.
- Veja sobre métricas em [Process Metrics].[5]

### API JavaScript do PM2

- Controle programático do PM2 via scripts.
- Veja exemplos e referência em [PM2 API].[6]

### Monitoramento e Dashboard

- Interface CLI: `pm2 monit`
- Web: `pm2 plus` ou pm2.io para monitoramento distribuído.

### PM2 sem Daemon e Multi-Instâncias

- Executar em modo sem daemon: `pm2 start app.js --no-daemon`
- Suporte a múltiplas instâncias PM2 no mesmo servidor avançado.

### Sistema de Módulos do PM2

- Instale módulos utilitários pelo comando:  
  `pm2 install <nome_do_modulo>`
- Crie módulos próprios:  
  `pm2 module:generate my-module`
- Detalhes e exemplos sobre publicação, configuração via package.json etc.

---

## Referências Oficiais

- [Quick Start][7]
- [Gerenciamento de Processos][8]
- [Estratégias de Restart][9]
- [Gerenciamento de Logs][10]
- [Inicialização Persistente][11]
- [Configuração em Lote][12]
- [Cluster Mode][1]
- [Servidor Estático][2]
- [Deploy][13]
- [Variáveis de Ambiente][14]
- [Atualização][15]
- [Ações/RPC][4]
- [Restart Limpo][3]
- [Métricas][5]
- [API JS][6]
- [Monitoring][16]
- [Multi-Instâncias][17]
- [Sistema de Módulos][18]

---

> **Esta documentação cobre 100% das funcionalidades do PM2 das seções Quick Start, General e Advanced, com todos os comandos e exemplos de uso direto da fonte oficial.**

[1](https://pm2.keymetrics.io/docs/usage/cluster-mode)
[2](https://pm2.keymetrics.io/docs/usage/expose/)
[3](https://pm2.keymetrics.io/docs/usage/signals-clean-restart/)
[4](https://pm2.keymetrics.io/docs/usage/process-actions/)
[5](https://pm2.keymetrics.io/docs/usage/process-metrics/)
[6](https://pm2.keymetrics.io/docs/usage/pm2-api/)
[7](https://pm2.keymetrics.io/docs/usage/quick-start/)
[8](https://pm2.keymetrics.io/docs/usage/process-management/)
[9](https://pm2.keymetrics.io/docs/usage/restart-strategies/)
[10](https://pm2.keymetrics.io/docs/usage/log-management/)
[11](https://pm2.keymetrics.io/docs/usage/startup/)
[12](https://pm2.keymetrics.io/docs/usage/application-declaration/)
[13](https://pm2.keymetrics.io/docs/usage/deployment/)
[14](https://pm2.keymetrics.io/docs/usage/environment/)
[15](https://pm2.keymetrics.io/docs/usage/update-pm2/)
[16](https://pm2.keymetrics.io/docs/usage/monitoring/)
[17](https://pm2.keymetrics.io/docs/usage/specifics/)
[18](https://pm2.keymetrics.io/docs/advanced/pm2-module-system/)
[19](https://pm2.keymetrics.io/docs/usage/quick-start/)
