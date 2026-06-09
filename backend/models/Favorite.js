const mongoose = require("mongoose");

const FavoriteSchema = new mongoose.Schema({
  name: String,
  type: String,
  lat: Number,
  lon: Number,
  userId: String,
});

module.exports = mongoose.model("Favorite", FavoriteSchema);