const spawn = require("cross-spawn");
const path = require("path");
const logger = require("../../../config/loggerConfig");
const SubSystemRepository = require("../../repositories/SubSystemRepository");
const EnvironmentVariableRepository = require("../../repositories/EnvironmentVariableRepository");
const ApiError = require("../../../utils/ApiError");

class InteractiveScriptRunner {
  constructor() {
    this.activeProcesses = new Map(); // key: subSystemId, value: ChildProcess
    logger.info("InteractiveScriptRunner initialized.");
  }

  isRunning(subSystemId) {
    return this.activeProcesses.has(subSystemId);
  }

  async start(subSystemId, scriptName, onStdout, onStderr, onError, onClose) {
    if (this.isRunning(subSystemId)) {
      onError(
        new Error("Um script já está em execução para este sub-sistema.")
      );
      return;
    }

    let subSystem;
    let cwd;
    let isolatedEnv; // Variável para o ambiente isolado
    try {
      subSystem = await SubSystemRepository.findById(subSystemId);
      if (!subSystem) {
        throw ApiError.notFound("SubSystem not found");
      }
      cwd = path.join(subSystem.workspace_path, subSystem.repo_path || ".");

      // --- FIX: Criar ambiente isolado ---
      const dbVars = await EnvironmentVariableRepository.findBySubSystem(
        subSystemId
      );

      // Começa com um ambiente mínimo, herdando apenas o PATH
      isolatedEnv = {
        PATH: process.env.PATH,
        // Outras variáveis seguras como HOME, USER poderiam ser adicionadas se necessário
      };

      // Carrega as variáveis do banco de dados
      for (const v of dbVars) {
        isolatedEnv[v.key] = v.value;
      }

      // Garante que a porta atribuída esteja definida
      isolatedEnv["PORT"] = subSystem.assigned_port;
      // --- END FIX ---
    } catch (repoError) {
      onError(repoError);
      return;
    }

    try {
      logger.info(`Spawning script: 'npm run ${scriptName}' in ${cwd}`);

      // --- FIX: Passar a opção 'env' para o spawn ---
      const child = spawn("npm", ["run", scriptName], {
        cwd,
        env: isolatedEnv, // <-- Esta é a correção
      });

      this.activeProcesses.set(subSystemId, child);

      child.stdout.on("data", onStdout);
      child.stderr.on("data", onStderr);
      child.on("error", (err) => {
        logger.error(`Script spawn error for ${subSystemId}: ${err.message}`);
        this.activeProcesses.delete(subSystemId);
        onError(err);
      });
      child.on("close", (code) => {
        logger.info(`Script for ${subSystemId} finished with code ${code}`);
        this.activeProcesses.delete(subSystemId);
        onClose(code);
      });
    } catch (spawnError) {
      logger.error(`Failed to spawn script for ${subSystemId}`, {
        error: spawnError.message,
      });
      this.activeProcesses.delete(subSystemId);
      onError(spawnError);
    }
  }

  write(subSystemId, data) {
    const child = this.activeProcesses.get(subSystemId);
    if (child && child.stdin && !child.stdin.destroyed) {
      try {
        // Add newline, as most CLI prompts expect 'Enter'
        child.stdin.write(data + "\n");
        logger.info(`Wrote to stdin for ${subSystemId}: ${data.length} chars`);
      } catch (error) {
        logger.warn(`Failed to write to stdin for ${subSystemId}`, {
          error: error.message,
        });
      }
    } else {
      logger.warn(
        `Attempted to write to non-existent or closed process: ${subSystemId}`
      );
    }
  }

  kill(subSystemId) {
    const child = this.activeProcesses.get(subSystemId);
    if (child) {
      logger.warn(`Killing script process for ${subSystemId}`);
      child.kill("SIGINT"); // Send SIGINT (Ctrl+C) first

      // Force kill if it doesn't close
      setTimeout(() => {
        if (this.activeProcesses.has(subSystemId)) {
          logger.error(
            `Script for ${subSystemId} did not exit, force killing (SIGKILL).`
          );
          child.kill("SIGKILL");
          this.activeProcesses.delete(subSystemId);
        }
      }, 2000);
    }
  }
}

module.exports = InteractiveScriptRunner;
