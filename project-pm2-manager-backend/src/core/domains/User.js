const mongoose = require('mongoose');
const HashUtil = require('../../utils/hashUtil');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
  role: {
    type: String,
    enum: ['ADMIN', 'OPERATOR'],
    default: 'OPERATOR',
  },
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (this.isModified('password')) {
    this.password = await HashUtil.hashPassword(this.password);
  }
  next();
});

const User = mongoose.model('User', userSchema);

module.exports = User;