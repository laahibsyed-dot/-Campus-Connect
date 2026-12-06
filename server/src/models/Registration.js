import mongoose from "mongoose";
const registrationSchema = new mongoose.Schema({
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["confirmed", "cancelled"], default: "confirmed" },
  ticketId: { type: mongoose.Schema.Types.ObjectId, ref: "Ticket" },
  registeredAt: { type: Date, default: Date.now }
}, { timestamps: true });
registrationSchema.index({ eventId: 1, userId: 1 }, { unique: true });
export default mongoose.model("Registration", registrationSchema);
