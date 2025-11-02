const mongoose = require("mongoose");

const environmentVariableSchema = new mongoose.Schema(
  {
    subsystem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubSystem",
      required: true,
    },
    key: {
      type: String,
      required: true,
    },
    value: {
      type: String,
      default: "",
    },
    is_from_example: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

environmentVariableSchema.index({ subsystem: 1, key: 1 }, { unique: true });

module.exports = mongoose.model(
  "EnvironmentVariable",
  environmentVariableSchema
);
