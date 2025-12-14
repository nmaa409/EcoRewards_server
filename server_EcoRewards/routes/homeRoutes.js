import express from "express";
import HomeContent from "../models/HomeContent.js";

const router = express.Router();

// ✅ Get Home Content
router.get("/", async (req, res) => {
  try {
    const data = await HomeContent.findOne();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ Update Home Content
router.put("/update", async (req, res) => {
  try {
    let content = await HomeContent.findOne();
    if (!content) {
      content = new HomeContent(req.body);
    } else {
      Object.assign(content, req.body);
    }
    await content.save();
    res.json({ message: "Home content updated successfully", content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
