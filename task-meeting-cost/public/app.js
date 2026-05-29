function qs(sel) {
  return document.querySelector(sel);
}
function qsa(sel) {
  return document.querySelectorAll(sel);
}

const participantsEl = qs("#participants");
const minutesEl = qs("#minutes");
const agendaEl = qs("#agenda");
const totalEl = qs("#total");
const recEl = qs("#recommendation");
const expEl = qs("#explanation");
const statusEl = qs("#status");
const addPersonBtn = qs("#addPerson");
const saveBtn = qs("#save");
const showHistoryBtn = qs("#showHistory");
const historySection = qs("#history");
const historyList = qs("#historyList");
const closeHistoryBtn = qs("#closeHistory");

function createParticipantRow(name = "", rate = 0) {
  const id = "p-" + Math.random().toString(36).slice(2, 8);
  const div = document.createElement("div");
  div.className = "person";
  div.innerHTML = `
    <input class="pname" placeholder="Name" value="${name}" />
    <input class="prate" type="number" min="0" step="0.01" value="${rate}" />
    <button class="remove">Remove</button>
  `;
  participantsEl.appendChild(div);

  div.querySelector(".remove").addEventListener("click", () => {
    div.remove();
    update();
  });
  div.querySelector(".prate").addEventListener("input", update);
  div.querySelector(".pname").addEventListener("input", update);
}

function getParticipants() {
  return Array.from(qsa(".person")).map((div) => ({
    name: div.querySelector(".pname").value.trim(),
    hourlyRate: Number(div.querySelector(".prate").value) || 0,
  }));
}

function showStatus(message, isError = false) {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.style.color = isError ? "#991b1b" : "#14532d";
  statusEl.style.backgroundColor = isError ? "#fef2f2" : "#ecfdf5";
  statusEl.style.borderColor = isError ? "#fecaca" : "#bbf7d0";
  if (message) {
    window.clearTimeout(showStatus.timeoutId);
    showStatus.timeoutId = window.setTimeout(() => {
      if (statusEl.textContent === message) statusEl.textContent = "";
    }, 4000);
  }
}

function saveMeetingToLocalStorage(meeting) {
  try {
    const items = JSON.parse(
      localStorage.getItem("meetingCostHistory") || "[]",
    );
    items.unshift(meeting);
    localStorage.setItem(
      "meetingCostHistory",
      JSON.stringify(items.slice(0, 100)),
    );
  } catch (err) {
    console.error("Local storage save failed", err);
  }
}

function getLocalHistory() {
  try {
    return JSON.parse(localStorage.getItem("meetingCostHistory") || "[]");
  } catch {
    return [];
  }
}

function createHistoryHtml(items) {
  return items
    .map(
      (m) => `
      <div class="hist-item">
        <div><strong>${m.recommendation || "-"}</strong> — $${(m.totalCost || 0).toFixed(2)}</div>
        <div>${m.agenda || ""} (${m.minutes}min) — ${new Date(m.createdAt || Date.now()).toLocaleString()}</div>
      </div>
    `,
    )
    .join("");
}

function computeTotal(participants, minutes) {
  return participants.reduce(
    (s, p) => s + (p.hourlyRate || 0) * (minutes / 60),
    0,
  );
}

function getRecommendation(totalCost, agenda) {
  const lower = (agenda || "").toLowerCase();
  let level = 0;
  if (totalCost >= 1000) level = 2;
  else if (totalCost >= 500) level = 1;
  const positive = /decision|approve|critical|deadline/;
  const negative = /status update|demo|sync/;
  if (positive.test(lower)) level = Math.max(0, level - 1);
  if (negative.test(lower)) level = Math.min(2, level + 1);
  const labels = ["Worth it", "Maybe", "Too expensive"];
  return { label: labels[level], level };
}

function update() {
  const participants = getParticipants();
  const minutes = Number(minutesEl.value) || 0;
  const agenda = agendaEl.value || "";
  const total = computeTotal(participants, minutes);
  totalEl.textContent = `$${total.toFixed(2)}`;
  const rec = getRecommendation(total, agenda);
  recEl.textContent = rec.label;
  expEl.textContent = `Based on $${total.toFixed(2)} and agenda keywords.`;
}

addPersonBtn.addEventListener("click", () => {
  createParticipantRow();
  update();
});
minutesEl.addEventListener("input", update);
agendaEl.addEventListener("input", update);

saveBtn.addEventListener("click", async () => {
  const participants = getParticipants();
  const minutes = Number(minutesEl.value) || 0;
  const agenda = agendaEl.value || "";
  const totalCost = computeTotal(participants, minutes);
  const recommendation = getRecommendation(totalCost, agenda).label;
  const payload = { agenda, minutes, participants, totalCost };
  try {
    const res = await fetch("/api/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Server save failed");
    const data = await res.json();
    saveMeetingToLocalStorage(data);
    showStatus("Data saved successfully.");
    loadHistory();
  } catch (err) {
    const localData = {
      ...payload,
      recommendation,
      createdAt: new Date().toISOString(),
    };
    saveMeetingToLocalStorage(localData);
    showStatus("Saved locally. Server unavailable.");
    console.error(err);
    loadHistory();
  }
});

showHistoryBtn.addEventListener("click", () => {
  historySection.classList.remove("hidden");
  loadHistory();
});
closeHistoryBtn.addEventListener("click", () => {
  historySection.classList.add("hidden");
});

async function loadHistory() {
  try {
    const res = await fetch("/api/meetings");
    const items = await res.json();
    historyList.innerHTML = createHistoryHtml(items);
  } catch (err) {
    const items = getLocalHistory();
    historyList.innerHTML = items.length
      ? createHistoryHtml(items)
      : "<div>No saved meetings available.</div>";
    showStatus("Loaded local history. Server unavailable.");
  }
}

// initial
createParticipantRow("Organizer", 100);
createParticipantRow("Engineer", 60);
update();
