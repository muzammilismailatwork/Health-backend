import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import multer from "multer";
import fs from "fs";
import cloudinary from "cloudinary";
import { GoogleGenerativeAI } from "@google/generative-ai";
import axios from "axios";


dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// ✅ MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.error("MongoDB Error:", err));

/* ===========================
   ✅ MODELS
=========================== */
const UserSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
});
const User = mongoose.model("User", UserSchema);

const ReportSchema = new mongoose.Schema({
  userEmail: String,
  name: String,
  date: String,
  url: String,
  summary: String,
  status: String,
});
const Report = mongoose.model("Report", ReportSchema);

/* ===========================
   ✅ AUTH ROUTES
=========================== */
app.post("/api/user/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already registered" });

    const hashed = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashed });
    await newUser.save();

    res.json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Signup Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

app.post("/api/user/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "User not found" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ message: "Invalid password" });

    const token = jwt.sign(
      { id: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ message: "Login successful", token, user: { name: user.name, email: user.email } });
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

/* ===========================
   ✅ CLOUDINARY & MULTER
=========================== */
cloudinary.v2.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.CLOUD_API_KEY,
  api_secret: process.env.CLOUD_API_SECRET,
});

const upload = multer({ dest: "uploads/" });

/* ===========================
   ✅ GEMINI SETUP
=========================== */
const genAI = new GoogleGenerativeAI(process.env.OPENAI_API_KEY, {
  baseUrl: "https://generativelanguage.googleapis.com/v1",  // ✅ This forces correct version
});

/* ===========================
   ✅ UPLOAD + AI ROUTE (FIXED)
=========================== */
app.post("/api/upload", upload.single("file"), async (req, res) => {
  try {
    const { email } = req.body;

    const result = await cloudinary.v2.uploader.upload(req.file.path, { folder: "healthmate_reports" });
    fs.unlinkSync(req.file.path);

    const report = new Report({
      userEmail: email,
      name: req.file.originalname,
      date: new Date().toISOString().split("T")[0],
      url: result.secure_url,
      summary: "Pending Analysis",
      status: "Uploaded",
    });
    await report.save();

    res.json({ message: "Report uploaded ✅", reportId: report._id, url: result.secure_url });

  } catch (err) {
    console.error("Upload Error:", err);
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
});

app.post("/api/ai/analyze/:id", async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    const prompt = `
      You are a medical assistant AI. Analyze this health report image/PDF:

      ${report.url}

      Provide findings in this format:

      🔎 Condition / Diagnosis:
      📊 Abnormal Values:
      💡 Summary (English):
      🗣 Roman Urdu:
      ❓ Questions for Doctor:
      🍎 Advice:
      ⚠️ Disclaimer: "AI is not a doctor, verify with professional."
    `;

    let summary = "AI summary unavailable";

    try {
      const aiResponse = await axios.post(
        `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ]
        }
      );

      summary =
        aiResponse?.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "No summary generated";
    } catch (aiError) {
      console.error("Gemini AI Error:", aiError.response?.data || aiError.message);
    }

    // ✅ Update Report with AI Summary
    report.summary = summary;
    report.status = "Analyzed";
    await report.save();

    res.json({ message: "AI Analysis Completed ✅", summary });
  } catch (err) {
    console.error("AI Route Error:", err);
    res.status(500).json({ message: "AI analysis failed", error: err.message });
  }
});

/* ===========================
   ✅ GET REPORTS
=========================== */
app.get("/api/reports/:email", async (req, res) => {
  try {
    const reports = await Report.find({ userEmail: req.params.email }).sort({ _id: -1 });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: "Error fetching reports" });
  }
});

/* ===========================
   ✅ START SERVER
=========================== */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
