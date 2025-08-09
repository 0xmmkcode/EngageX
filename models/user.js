// models/User.js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  discordId: { type: String, required: true, unique: true },
  discordUsername: String,
  verification: String,
  verified_twitter: {
    type: Boolean,
    default: false
  },
  twitterHandle: { type: String, required: true }, // e.g. '@MouadDev'

  points: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
