require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../src/models/User");

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing from .env");
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "System Admin";
  if (!email || !password || password.length < 12) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env before running this script.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const normalizedEmail = email.toLowerCase().trim();
  const hash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email: normalizedEmail },
    { $set: { name, email: normalizedEmail, password: hash, role: "admin" } },
    { upsert: true, new: true, runValidators: true }
  );
  console.log("Admin account created/updated:", normalizedEmail);
  await mongoose.disconnect();
}
main().catch(error => { console.error(error.message); process.exit(1); });
