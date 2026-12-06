import { Router } from "express";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import Ticket from "../models/Ticket.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();
router.get("/coordinator", protect, allowRoles("coordinator", "admin"), async (req, res, next) => {
  try {
    const eventFilter = req.user.role === "admin" ? {} : { coordinatorId: req.user.id };
    const events = await Event.find(eventFilter).select("_id");
    const ids = events.map(e => e._id);
    const [eventCount, registrations, checkedIn] = await Promise.all([
      Event.countDocuments(eventFilter),
      Registration.countDocuments({ eventId: { $in: ids }, status: "confirmed" }),
      Ticket.countDocuments({ eventId: { $in: ids }, status: "used" })
    ]);
    res.json({ eventCount, registrations, checkedIn });
  } catch (e) { next(e); }
});
export default router;
