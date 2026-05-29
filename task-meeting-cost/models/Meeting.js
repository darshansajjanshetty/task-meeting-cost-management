const mongoose = require("mongoose");

const ParticipantSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    hourlyRate: { type: Number, default: 0 },
  },
  { _id: false },
);

const MeetingSchema = new mongoose.Schema(
  {
    agenda: String,
    minutes: Number,
    participants: [ParticipantSchema],
    totalCost: Number,
    recommendation: String,
  },
  { timestamps: true },
);

module.exports = mongoose.model("Meeting", MeetingSchema);
