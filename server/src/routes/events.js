import { Router } from "express";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const filter = { status: "published" };
    if (req.query.search) filter.title = { $regex: req.query.search, $options: "i" };
    if (req.query.category) filter.category = req.query.category;
    const events = await Event.find(filter).populate("coordinatorId", "name").sort({ startDate: 1 });
    res.json(events);
  } catch (e) { next(e); }
});
router.get("/:id", async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id).populate("coordinatorId", "name");
    if (!event) return res.status(404).json({ message: "Event not found" });
    res.json(event);
  } catch (e) { next(e); }
});
router.post("/", protect, allowRoles("coordinator", "admin"), async (req, res, next) => {
  try {
    const { title, venue, startDate, endDate, registrationDeadline, capacity } = req.body;
    if (!title || !venue || !startDate || !endDate || !registrationDeadline || !Number.isInteger(Number(capacity)) || Number(capacity) < 1)
      return res.status(400).json({ message: "Please provide valid required event fields" });
    if (new Date(endDate) <= new Date(startDate)) return res.status(400).json({ message: "End must be after start" });
    const event = await Event.create({ ...req.body, capacity: Number(capacity), coordinatorId: req.user.id });
    res.status(201).json(event);
  } catch (e) { next(e); }
});
router.get("/:id/registrations", protect, allowRoles("coordinator", "admin"), async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });
    if (req.user.role !== "admin" && String(event.coordinatorId) !== req.user.id)
      return res.status(403).json({ message: "Not your event" });
    const rows = await Registration.find({ eventId: event.id, status: "confirmed" }).populate("userId", "name email rollNumber department");
    res.json(rows);
  } catch (e) { next(e); }
});
export default router;
