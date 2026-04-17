import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import Issue from "./models/Issue.js";
import User from "./models/User.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "100mb" }));

const JWT_SECRET = process.env.JWT_SECRET;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log("✅ MongoDB Connected");

    // Seed admin once
    const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword) {
      const exists = await User.findOne({ email: adminEmail });
      if (!exists) {
        const passwordHash = await bcrypt.hash(adminPassword, 10);
        await User.create({ email: adminEmail, passwordHash, role: "Admin" });
        console.log("🛡️ Seeded admin user:", adminEmail);
      } else {
        console.log("🛡️ Admin user already exists:", adminEmail);
      }
    }
  })
  .catch((err) => console.error("❌ MongoDB Error:", err));

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function authRequired(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) return res.status(401).json({ success: false, message: "Missing token" });

    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // {id,email,role}
    next();
  } catch (e) {
    return res.status(401).json({ success: false, message: "Invalid/expired token" });
  }
}

function adminOnly(req, res, next) {
  if (req.user?.role !== "Admin") return res.status(403).json({ success: false, message: "Admin only" });
  next();
}

/** AUTH **/
app.post("/api/auth/register", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ success: false, message: "email and password are required" });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) return res.status(400).json({ success: false, message: "Email already registered" });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ email: normalizedEmail, passwordHash, role: "Citizen" });

    const token = signToken(user);
    return res.status(201).json({
      success: true,
      token,
      user: { id: user._id, email: user.email, role: user.role }
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message || "Register failed" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ success: false, message: "email and password are required" });

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ success: false, message: "Invalid credentials" });

    const token = signToken(user);
    return res.json({
      success: true,
      token,
      user: { id: user._id, email: user.email, role: user.role }
    });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message || "Login failed" });
  }
});

app.get("/api/auth/me", authRequired, async (req, res) => {
  return res.json({
    success: true,
    user: { id: req.user.id, email: req.user.email, role: req.user.role }
  });
});

/** ISSUES (PROTECTED) **/
app.post("/api/issues", authRequired, async (req, res) => {
  try {
    const { category, description, latitude, longitude, image } = req.body || {};

    const missing = [];
    if (!category) missing.push("category");
    if (!description) missing.push("description");

    const latN = Number(latitude);
    const lngN = Number(longitude);

    if (!Number.isFinite(latN)) missing.push("latitude");
    if (!Number.isFinite(lngN)) missing.push("longitude");

    if (typeof image !== "string" || !image.trim() || image.length < 50) missing.push("image");

    if (missing.length) {
      return res.status(400).json({ success: false, message: `Missing required fields: ${missing.join(", ")}` });
    }

    const issue = await Issue.create({
      image,
      category,
      description,
      location: { lat: latN, lng: lngN }
      // department auto-default in Issue model
    });

    return res.status(201).json({ success: true, message: "Issue reported successfully!", issue });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message || "Failed to save issue" });
  }
});

app.get("/api/issues", authRequired, async (req, res) => {
  try {
    const { category, status } = req.query || {};
    const filter = {};
    if (category && category !== "All") filter.category = category;
    if (status && status !== "All") filter.status = status;

    const issues = await Issue.find(filter).sort({ createdAt: -1 });
    return res.json({ success: true, issues });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message || "Fetch failed" });
  }
});

app.get("/api/stats", authRequired, async (req, res) => {
  try {
    const statusStats = await Issue.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]);
    const categoryStats = await Issue.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]);

    return res.json({ success: true, statusStats, categoryStats });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message || "Stats failed" });
  }
});

app.patch("/api/issues/:id", authRequired, adminOnly, async (req, res) => {
  try {
    const { status } = req.body || {};
    const issue = await Issue.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!issue) return res.status(404).json({ success: false, message: "Issue not found" });

    return res.json({ success: true, issue });
  } catch (e) {
    return res.status(400).json({ success: false, message: e.message || "Update failed" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));