require("dotenv").config();
const express = require("express");
const path = require("path");
const fs = require("fs");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const dataDir = path.join(__dirname, "data");
const meetingFile = path.join(dataDir, "meetings.json");

async function ensureJsonStorage() {
  try {
    await fs.promises.mkdir(dataDir, { recursive: true });
    if (!fs.existsSync(meetingFile)) {
      await fs.promises.writeFile(meetingFile, "[]", "utf8");
    }
  } catch (err) {
    console.error("JSON storage initialization failed:", err);
    throw err;
  }
}

async function readJsonMeetings() {
  try {
    const content = await fs.promises.readFile(meetingFile, "utf8");
    return JSON.parse(content || "[]");
  } catch (err) {
    console.error("Error reading JSON meetings:", err);
    return [];
  }
}

async function writeJsonMeetings(items) {
  await fs.promises.writeFile(
    meetingFile,
    JSON.stringify(items, null, 2),
    "utf8",
  );
}

async function startServer() {
  await ensureJsonStorage();
  app.listen(PORT, () =>
    console.log(`Server running on http://localhost:${PORT}`),
  );
}

startServer();

function getRecommendation(totalCost, agenda) {
  const lower = (agenda || "").toLowerCase();
  // base
  let level = 0; // 0 Worth it, 1 Maybe, 2 Too expensive
  if (totalCost >= 1000) level = 2;
  else if (totalCost >= 500) level = 1;

  const positive = /decision|approve|critical|deadline/;
  const negative = /status update|demo|sync/;
  if (positive.test(lower)) level = Math.max(0, level - 1);
  if (negative.test(lower)) level = Math.min(2, level + 1);

  const labels = ["Worth it", "Maybe", "Too expensive"];
  return { label: labels[level], level };
}

app.post("/api/meetings", async (req, res) => {
  try {
    const { agenda, minutes, participants } = req.body;
    const mins = Number(minutes) || 0;
    const totalCost = (participants || []).reduce((sum, p) => {
      const rate = Number(p.hourlyRate) || 0;
      return sum + rate * (mins / 60);
    }, 0);

    const rec = getRecommendation(totalCost, agenda);
    const items = await readJsonMeetings();
    const meeting = {
      id: Date.now(),
      agenda,
      minutes: mins,
      participants,
      totalCost,
      recommendation: rec.label,
      createdAt: new Date().toISOString(),
    };
    items.unshift(meeting);
    await writeJsonMeetings(items.slice(0, 100));
    res.status(201).json(meeting);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/meetings", async (req, res) => {
  try {
    const meetings = await readJsonMeetings();
    res.json(
      meetings
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 100),
    );
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
