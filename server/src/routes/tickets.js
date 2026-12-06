import { Router } from "express";
import crypto from "crypto";
import Ticket from "../models/Ticket.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();

router.post("/check-in", protect, allowRoles("coordinator", "admin"), async (req, res, next) => {
  try {
    const token = String(req.body.token || "").trim();
    if (!token) return res.status(400).json({ message: "QR token is required" });
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // Check event ownership before consuming the ticket. The final update is atomic,
    // so two scanners cannot successfully check in the same ticket.
    const candidate = await Ticket.findOne({ tokenHash })
      .populate("eventId", "title coordinatorId")
      .populate("userId", "name email rollNumber");
    if (!candidate || candidate.status !== "valid") {
      return res.status(409).json({ message: "Invalid, revoked, or already-used ticket" });
    }
    if (req.user.role !== "admin" && String(candidate.eventId.coordinatorId) !== String(req.user.id)) {
      return res.status(403).json({ message: "You cannot check in tickets for this event" });
    }

    const ticket = await Ticket.findOneAndUpdate(
      { _id: candidate._id, status: "valid" },
      { $set: { status: "used", checkedInAt: new Date() } },
      { new: true }
    ).populate("userId", "name email rollNumber").populate("eventId", "title coordinatorId");
    if (!ticket) return res.status(409).json({ message: "This ticket has already been checked in" });
    res.json({ message: "Check-in successful", attendee: ticket.userId, event: ticket.eventId, checkedInAt: ticket.checkedInAt });
  } catch (e) { next(e); }
});
export default router;
