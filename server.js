const express = require("express");
const multer = require("multer");
const fs = require("fs");
const cors = require("cors");
const path = require("path");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use(express.static("."));

// Ensure uploads folder exists
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR);
}

// Multer config
const upload = multer({ dest: UPLOAD_DIR });

// JSON file
const DATA_FILE = path.join(__dirname, "assignments.json");

// Helper: Read
function readAssignments() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    }
  } catch (err) {
    console.error("Read error:", err);
  }
  return [];
}

// Helper: Write
function writeAssignments(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ------------------ ROUTES ------------------

// Health check
app.get("/", (req, res) => {
  res.send("🚀 Server running on http://localhost:3000");
});

// Upload
app.post("/upload", upload.single("file"), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const newAssignment = {
      title: req.body.title || "Untitled",
      filePath: path.relative(__dirname, req.file.path), // IMPORTANT
      originalName: req.file.originalname,
      status: req.body.status || "pending",
      date: new Date().toISOString(),
      id: Date.now().toString()
    };

    const assignments = readAssignments();
    assignments.push(newAssignment);
    writeAssignments(assignments);

    res.json({ message: "✅ Uploaded successfully!" });

  } catch (error) {
    console.error("UPLOAD ERROR:", error);
    res.status(500).json({ error: "❌ Upload failed" });
  }
});

// Get all assignments
app.get("/assignments", (req, res) => {
  try {
    const assignments = readAssignments();
    res.json(assignments);
  } catch (error) {
    console.error("FETCH ERROR:", error);
    res.json([]);
  }
});

// Serve file by ID
app.get("/files/:id", (req, res) => {
  const assignments = readAssignments();
  const item = assignments.find(a => a.id === req.params.id);

  if (!item) {
    return res.status(404).send("File not found");
  }

  const filePath = path.join(__dirname, item.filePath);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send("File missing");
  }

  res.sendFile(filePath);
});

// DELETE (FULLY FIXED)
app.delete("/assignment/:id", (req, res) => {
  try {
    const id = req.params.id;

    let assignments = readAssignments();
    const item = assignments.find(a => a.id === id);

    if (!item) {
      return res.status(404).json({ error: "Assignment not found" });
    }

    const fileFullPath = path.join(__dirname, item.filePath);

    console.log("Deleting file:", fileFullPath);

    // Delete file
    if (fs.existsSync(fileFullPath)) {
      fs.unlinkSync(fileFullPath);
      console.log("✅ File deleted");
    } else {
      console.log("⚠️ File not found");
    }

    // Remove from JSON
    assignments = assignments.filter(a => a.id !== id);
    writeAssignments(assignments);

    res.json({ message: "✅ Assignment deleted successfully" });

  } catch (error) {
    console.error("DELETE ERROR:", error);
    res.status(500).json({ error: "❌ Delete failed" });
  }
});

// ------------------ START ------------------
const PORT = 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});