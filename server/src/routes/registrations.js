import { Router } from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import QRCode from "qrcode";
import Event from "../models/Event.js";
import Registration from "../models/Registration.js";
import Ticket from "../models/Ticket.js";
import { protect, allowRoles } from "../middleware/auth.js";
const router = Router();

router.post("/", protect, allowRoles("student"), async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let response;
    await session.withTransaction(async () => {
      const event = await Event.findOneAndUpdate({
        _id: req.body.eventId,
        status: "published",
        registrationDeadline: { $gt: new Date() },
        $expr: { $lt: ["$bookedSeats", "$capacity"] }
      }, { $inc: { bookedSeats: 1 } }, { new: true, session });
      if (!event) {
        const err = new Error("Event is full, unavailable, or registration is closed");
        err.status = 409; throw err;
      }
      const registration = await Registration.create([{
        eventId: event.id, userId: req.user.id, status: "confirmed"
      }], { session });
      const rawToken = crypto.randomBytes(32).toString("hex");
      const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
      const ticket = await Ticket.create([{
        registrationId: registration[0].id, eventId: event.id,
        userId: req.user.id, tokenHash
      }], { session });
      registration[0].ticketId = ticket[0].id;
      await registration[0].save({ session });
      response = {
        registration: registration[0],
        ticket: { id: ticket[0].id, qrDataUrl: await QRCode.toDataURL(rawToken) }
      };
    });
    res.status(201).json(response);
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ message: "You are already registered for this event" });
    next(e);
  } finally { await session.endSession(); }
});

router.get("/my", protect, async (req, res, next) => {
  try {
    const rows = await Registration.find({ userId: req.user.id, status: "confirmed" })
      .populate("eventId").populate("ticketId");
    res.json(rows);
  } catch (e) { next(e); }
});

router.delete("/:id", protect, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const registration = await Registration.findOne({
        _id: req.params.id, userId: req.user.id, status: "confirmed"
      }).session(session);
      if (!registration) { const err = new Error("Registration not found"); err.status = 404; throw err; }
      registration.status = "cancelled";
      await registration.save({ session });
      await Ticket.updateOne({ _id: registration.ticketId }, { $set: { status: "revoked" } }, { session });
      await Event.updateOne({ _id: registration.eventId, bookedSeats: { $gt: 0 } }, { $inc: { bookedSeats: -1 } }, { session });
    });
    res.json({ message: "Registration cancelled and seat released" });
  } catch (e) { next(e); }
  finally { await session.endSession(); }
});
export default router;
