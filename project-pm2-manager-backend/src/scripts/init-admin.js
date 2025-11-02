const mongoose = require("mongoose");
const readline = require("readline");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../../.env") });

const User = require("../core/domains/User");
const connectDatabase = require("../config/databaseConfig");
const logger = require("../config/loggerConfig");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query) => new Promise((resolve) => rl.question(query, resolve));

const createAdminUser = async () => {
  try {
    await connectDatabase();
    
    const adminUsername = "admin";
    const existingAdmin = await User.findOne({ username: adminUsername });

    if (existingAdmin) {
      logger.info(`Admin user '${adminUsername}' already exists.`);
      return;
    }

    logger.info(`Admin user '${adminUsername}' not found. Creating now...`);
    
    let password = await question(`Enter a password for the '${adminUsername}' user (min 6 characters): `);
    while (!password || password.length < 6) {
      logger.warn("Password must be at least 6 characters long.");
      password = await question(`Enter a password for the '${adminUsername}' user (min 6 characters): `);
    }

    const adminData = {
      username: adminUsername,
      password: password,
      role: "ADMIN",
    };
    
    const newAdmin = new User(adminData);
    await newAdmin.save();

    logger.info(`Admin user '${adminUsername}' created successfully!`);
  } catch (error) {
    logger.error("Error during admin user creation:", error);
  } finally {
    rl.close();
    await mongoose.disconnect();
    logger.info("Database connection closed.");
    process.exit(0);
  }
};

createAdminUser();