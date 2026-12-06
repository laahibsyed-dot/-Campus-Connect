import mongoose from "mongoose";
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "" },
  category: { type: String, default: "General" },
  department: { type: String, default: "" },
  venue: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  registrationDeadline: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1 },
  bookedSeats: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ["draft", "published", "cancelled"], default: "published" },
  coordinatorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, { timestamps: true });
eventSchema.index({ status: 1, startDate: 1 });
export default mongoose.model("Event", eventSchema);
