const router = require("express").Router();
const Event = require("../models/Event");
const Registration = require("../models/Registration");
const { requireAuth, requireAdmin } = require("../middleware/auth");

function validateEvent(body) {
  const { title, description = "", date, venue, seatLimit } = body;
  const parsedDate = new Date(date);
  const seats = Number(seatLimit);
  if (typeof title !== "string" || title.trim().length < 3 || title.trim().length > 100) return "Title must be 3-100 characters.";
  if (typeof description !== "string" || description.length > 1000) return "Description must be under 1000 characters.";
  if (!date || Number.isNaN(parsedDate.getTime())) return "A valid event date is required.";
  if (parsedDate <= new Date()) return "Event date must be in the future.";
  if (typeof venue !== "string" || venue.trim().length < 2 || venue.trim().length > 150) return "Enter a valid venue.";
  if (!Number.isInteger(seats) || seats < 1 || seats > 10000) return "Seat limit must be between 1 and 10000.";
  return null;
}

router.get("/", async (req, res, next) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json({ events });
  } catch (error) { next(error); }
});

router.post("/", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const validationError = validateEvent(req.body);
    if (validationError) return res.status(400).json({ message: validationError });

    const event = await Event.create({
      title: req.body.title.trim(),
      description: (req.body.description || "").trim(),
      date: new Date(req.body.date),
      venue: req.body.venue.trim(),
      seatLimit: Number(req.body.seatLimit),
      seatsAvailable: Number(req.body.seatLimit),
      createdBy: req.user._id
    });
    res.status(201).json({ message: "Event created.", event });
  } catch (error) { next(error); }
});

// Event editing is intentionally deferred to a later Git update.
router.delete("/:id", requireAuth, requireAdmin, async (req, res, next) => {
  try {
    if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) return res.status(400).json({ message: "Invalid event ID." });
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found." });

    const registrations = await Registration.countDocuments({ event: event._id });
    if (registrations > 0) {
      return res.status(409).json({ message: "This event has registrations. It cannot be deleted in this version." });
    }
    await event.deleteOne();
    res.json({ message: "Event deleted." });
  } catch (error) { next(error); }
});

module.exports = router;
