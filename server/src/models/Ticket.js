import mongoose from "mongoose";
const ticketSchema = new mongoose.Schema({
  registrationId: { type: mongoose.Schema.Types.ObjectId, ref: "Registration", required: true, unique: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  tokenHash: { type: String, required: true, unique: true },
  status: { type: String, enum: ["valid", "used", "revoked"], default: "valid" },
  checkedInAt: { type: Date, default: null }
}, { timestamps: true });
export default mongoose.model("Ticket", ticketSchema);
