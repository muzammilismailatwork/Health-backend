const mongoose = require('mongoose');
const FileSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  filename: String,
  url: String,
  mimeType: String,
  aiSummary: Object,
  date: Date
}, { timestamps: true });
module.exports = mongoose.model('File', FileSchema);
