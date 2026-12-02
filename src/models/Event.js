const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
  date: { type: Date, required: true },
  venue: { type: String, required: true, trim: true, maxlength: 150 },
  seatLimit: { type: Number, required: true, min: 1, max: 10000 },
  seatsAvailable: { type: Number, required: true, min: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });

module.exports = mongoose.model("Event", eventSchema);
