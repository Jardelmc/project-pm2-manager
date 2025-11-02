const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const RESET = "\x1b[0m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const BLUE = "\x1b[34m";

const logInfo = (msg) => console.log(`${BLUE}[INFO]${RESET} ${msg}`);
const logSuccess = (msg) => console.log(`${GREEN}[SUCESSO]${RESET} ${msg}`);
const logError = (msg) => console.error(`${RED}[ERRO]${RESET} ${msg}`);
const logWarn = (msg) => console.warn(`${YELLOW}[AVISO]${RESET} ${msg}`);

function runCommand(command, cwd) {
  logInfo(`Executando: ${command} (em ${cwd})`);
  const result = spawnSync(command, {
    cwd,
    stdio: "inherit",
    shell: true,
  });

  if (result.status !== 0) {
    logError(`Falha ao executar o comando: ${command}`);
    process.exit(1);
  }
  logSuccess(`Comando executado com sucesso: ${command}`);
}

function isPm2Installed() {
  logInfo("Verificando se o PM2 está instalado globalmente...");
  const result = spawnSync("pm2 -v", {
    stdio: "ignore",
    shell: true,
  });
  return result.status === 0;
}

async function checkAndPromptEnv(envPath) {
  if (fs.existsSync(envPath)) {
    logSuccess("Arquivo .env do backend encontrado.");
    return true;
  }

  logWarn(`Arquivo .env não encontrado em ${envPath}`);
  logWarn(
    "Por favor, crie o arquivo .env a partir do .env.example e configure suas variáveis."
  );

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = () =>
    new Promise((resolve) => {
      rl.question(
        "Pressione ENTER após criar e configurar o arquivo .env para continuar... ",
        () => {
          if (fs.existsSync(envPath)) {
            logSuccess("Arquivo .env detectado!");
            resolve(true);
          } else {
            logError("Arquivo .env ainda não foi encontrado. Tente novamente.");
            resolve(ask());
          }
        }
      );
    });

  const result = await ask();
  rl.close();
  return result;
}

async function main() {
  try {
    const rootDir = __dirname;
    const backendDir = path.join(rootDir, "project-pm2-manager-backend");
    const frontendDir = path.join(rootDir, "project-pm2-manager-frontend");
    const backendEnvPath = path.join(backendDir, ".env");

    logInfo("Iniciando setup do projeto PM2-MANAGER...");

    logInfo("Passo 1: Instalando dependências do Backend...");
    runCommand("npm install", backendDir);

    logInfo("Passo 2: Instalando dependências do Frontend...");
    runCommand("npm install", frontendDir);

    logInfo("Passo 3: Buildando projeto (Frontend -> Backend)...");
    runCommand("npm run build", rootDir);

    logInfo("Passo 4: Verificando arquivo .env do backend...");
    const envExists = await checkAndPromptEnv(backendEnvPath);

    if (envExists) {
      logInfo("Passo 5: Verificando instalação do PM2...");
      if (isPm2Installed()) {
        logSuccess("PM2 está instalado.");
        logInfo("Iniciando aplicação backend com PM2...");

        runCommand('pm2 start src/server.js --name "PM2-MANAGER"', backendDir);

        logInfo("Salvando configuração do PM2...");
        runCommand("pm2 save", rootDir);

        logSuccess(
          'Aplicação iniciada e salva no PM2 com o nome "PM2-MANAGER".'
        );
      } else {
        logWarn("PM2 não está instalado globalmente.");
        logWarn("Pule a inicialização automática com PM2.");
        logWarn(
          'Execute "npm install -g pm2" para instalar e rode o setup novamente se desejar.'
        );
      }
    } else {
      logError(
        "A criação do arquivo .env falhou ou foi pulada. Encerrando setup."
      );
    }

    logSuccess("Script de setup concluído com sucesso!");
  } catch (error) {
    logError("Ocorreu um erro inesperado durante o setup:");
    logError(error.message);
    process.exit(1);
  }
}

main();
