import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import studentRoutes from "./routes/studentRoutes.js";
import authRoutes from "./routes/authRoutes.js";

dotenv.config();

const app = express();

// CORS configuration

const allowedOrigins = [
  "http://localhost:5173",
  "https://edunovafrontend-hazel.vercel.app",
  process.env.CLIENT_URL,
  process.env.PREVIEW_URL,
]
  .filter(Boolean)
  .map((url) => url.trim().replace(/\/+$/, ""));

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("CORS blocked origin:", origin);
      return callback(null, false);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    optionsSuccessStatus: 204,
  }),
);

app.use(express.json({ limit: "10kb" }));

// MongoDB connection

let connectionPromise;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(process.env.MONGO_URI, {
        dbName: "edunova",
      })
      .then(() => {
        console.log("MongoDB Connected Successfully");
        console.log("Database:", mongoose.connection.name);
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  await connectionPromise;
}

// Home route

app.get("/", (req, res) => {
  res.send("Welcome to EduNova API");
});

// Database middleware

app.use("/api", async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET || !process.env.MONGO_URI) {
      return res.status(500).json({
        message: "Server configuration is missing",
      });
    }

    await connectDB();
    next();
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);

    res.status(500).json({
      message: "Database connection failed",
    });
  }
});

// Authentication routes

app.use("/api/auth", authRoutes);

// Protected student routes

app.use("/api/students", studentRoutes);

const PORT = process.env.PORT || 5000;

// Local development

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

// Vercel export

export default app;