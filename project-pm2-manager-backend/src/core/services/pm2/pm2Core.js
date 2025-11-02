const { runPm2Command } = require("./pm2Executor");

const start = (ecosystemPath) => {
  return runPm2Command("pm2", ["start", ecosystemPath]);
};

const serve = (name, staticPath, port) => {
  const args = ["serve", staticPath];
  if (port) {
    args.push(port.toString());
  }
  args.push("--name", name, "--spa");
  return runPm2Command("pm2", args);
};

const stop = (pm2Name) => {
  return runPm2Command("pm2", ["stop", pm2Name]);
};

const restart = (pm2Name) => {
  return runPm2Command("pm2", ["restart", pm2Name]);
};

const del = (pm2Name) => {
  return runPm2Command("pm2", ["delete", pm2Name]);
};

module.exports = { start, serve, stop, restart, delete: del };