const mongoose = require('mongoose');

const subSystemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Application',
    required: true
  },
  import_type: {
    type: String,
    enum: ['GIT', 'ZIP'],
    required: true
  },
  sub_system_type: {
    type: String,
    enum: ['BACKEND', 'FRONTEND'],
    required: true
  },
  source_url: {
    type: String
  },
  repo_path: {
    type: String,
    default: '.'
  },
  pm2_name: {
    type: String,
    unique: true,
    sparse: true
  },
  assigned_port: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['UNKNOWN', 'STOPPED', 'RUNNING', 'ERRORED'],
    default: 'UNKNOWN'
  },
  workspace_path: {
    type: String
  },
  ecosystem_config: {
    type: String
  },
  last_deploy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Deploy'
  }
}, { timestamps: true });

module.exports = mongoose.model('SubSystem', subSystemSchema);