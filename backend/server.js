const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Favorite = require("./models/Favorite");
const User = require("./models/User");

const app = express();

/* =========================
   ✅ MIDDLEWARE
========================= */
app.use(cors());
app.use(express.json());

/* =========================
   ✅ MONGODB CONNECTION
========================= */
mongoose
  .connect("mongodb://127.0.0.1:27017/smart_finder")
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log("DB Error:", err));

/* =========================
   🔐 TOKEN MIDDLEWARE (FIXED)
========================= */
const verifyToken = (req, res, next) => {
  let token = req.headers["authorization"];

  if (!token) {
    return res.status(401).json({ error: "No token ❌" });
  }

  // ✅ Support "Bearer token"
  if (token.startsWith("Bearer ")) {
    token = token.split(" ")[1];
  }

  try {
    const decoded = jwt.verify(token, "secret123");
    req.user = decoded;
    next();
  } catch (err) {
    console.log("Token Error:", err.message);
    res.status(401).json({ error: "Invalid token ❌" });
  }
};

/* =========================
   🧑 REGISTER
========================= */
app.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: "All fields required ❌" });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({ error: "User already exists ❌" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
    });

    await user.save();

    res.json({ message: "User Registered ✅" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error ❌" });
  }
});

/* =========================
   🔑 LOGIN
========================= */
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ error: "User not found ❌" });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ error: "Wrong password ❌" });
    }

    const token = jwt.sign({ id: user._id }, "secret123", {
      expiresIn: "1d",
    });

    res.json({
      token,
      user: {
        name: user.name,
        email: user.email,
      },
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error ❌" });
  }
});

/* =========================
   ❤️ SAVE FAVORITE
========================= */
app.post("/favorites", verifyToken, async (req, res) => {
  try {
    const { name, type, lat, lon } = req.body;

    if (!name || !lat || !lon) {
      return res.status(400).json({ error: "Invalid data ❌" });
    }

    const newFav = new Favorite({
      name,
      type,
      lat,
      lon,
      userId: req.user.id,
    });

    await newFav.save();

    res.json({ message: "Saved to DB ✅" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error saving data ❌" });
  }
});

/* =========================
   📥 GET FAVORITES
========================= */
app.get("/favorites", verifyToken, async (req, res) => {
  try {
    const data = await Favorite.find({ userId: req.user.id });

    console.log("Fetched Favorites:", data.length);

    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error fetching data ❌" });
  }
});

/* =========================
   ❌ DELETE FAVORITE (SAFE)
========================= */
app.delete("/favorites/:id", verifyToken, async (req, res) => {
  try {
    const fav = await Favorite.findOne({
      _id: req.params.id,
      userId: req.user.id,
    });

    if (!fav) {
      return res.status(404).json({ error: "Not found ❌" });
    }

    await Favorite.findByIdAndDelete(req.params.id);

    res.json({ message: "Deleted successfully ✅" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error deleting ❌" });
  }
});

/* =========================
   🚀 SERVER START
========================= */
app.listen(5000, () => {
  console.log("Server running on port 5000 🚀");
});