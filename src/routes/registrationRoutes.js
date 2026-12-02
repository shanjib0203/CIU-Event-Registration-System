const router = require("express").Router();
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { requireAuth } = require("../middleware/auth");

router.post("/:eventId", requireAuth, async (req, res, next) => {
  let reservedEvent = null;
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.eventId)) {
      return res.status(400).json({ message: "Invalid event ID." });
    }

    // Atomic seat decrement prevents two simultaneous requests taking the final seat.
    reservedEvent = await Event.findOneAndUpdate(
      { _id: req.params.eventId, seatsAvailable: { $gt: 0 }, date: { $gt: new Date() } },
      { $inc: { seatsAvailable: -1 } },
      { new: true }
    );
    if (!reservedEvent) return res.status(409).json({ message: "Event is full, unavailable, or has already started." });

    const registration = await Registration.create({
      user: req.user._id,
      event: reservedEvent._id
    });

    res.status(201).json({ message: "You are registered for this event.", registration });
  } catch (error) {
    // Restore the seat if the registration insert fails (for example, duplicate registration).
    if (reservedEvent) await Event.updateOne({ _id: reservedEvent._id }, { $inc: { seatsAvailable: 1 } });
    if (error.code === 11000) return res.status(409).json({ message: "You have already registered for this event." });
    next(error);
  }
});

router.get("/my", requireAuth, async (req, res, next) => {
  try {
    // The user ID always comes from the verified session, never from query/body input.
    const registrations = await Registration.find({ user: req.user._id })
      .populate("event", "title description date venue seatLimit seatsAvailable")
      .sort({ createdAt: -1 });
    res.json({ registrations });
  } catch (error) { next(error); }
});

// Registration cancellation is intentionally deferred to a later Git update.

module.exports = router;
