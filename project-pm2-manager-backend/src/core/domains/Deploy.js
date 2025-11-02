const mongoose = require('mongoose');

const deploySchema = new mongoose.Schema({
  subsystem: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'SubSystem',
    required: true
  },
  triggered_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  status: {
    type: String,
    enum: ['PENDING', 'CLONING', 'INSTALLING', 'BUILDING', 'STARTING', 'SUCCESS', 'FAILED'],
    default: 'PENDING'
  },
  logs: {
    type: String,
    default: ''
  },
  pull_changes: {
    type: Boolean,
    default: true
  },
  commit_hash: {
    type: String
  }
}, { 
timestamps: true });

module.exports = mongoose.model('Deploy', deploySchema);