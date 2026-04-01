const SAMPLE_CSV = `Full Name,Email,Company,Role,Lead Source,Last Contact,Status,Notes
  Maya Patel, MAYA@northstar.io ,Northstar Studio,Product Lead,Referral,2026-03-12,Qualified, Wants pricing deck
Jon Alvarez,jon@craftgrid.dev,CraftGrid,Frontend Engineer,Webinar,2026-03-08,Qualified,
Jon Alvarez,jon@craftgrid.dev,CraftGrid,Frontend Engineer,Webinar,2026-03-08,Qualified,
Esi Mensah, ,Orbit Lane,Operations Manager,Partnership,2026-02-24,Pending, Follow up in April
Noah Kim,noah@tideline.com,Tideline, Sales Director ,Outbound,2026-03-17,Qualified,Asked for case studies
Sofia Rossi,sofia@formlabs.co,Formlabs,Marketing Lead,Newsletter,2026-03-01,Won,Ready for onboarding
  Priya Nair,priya@vectorhouse.ai,Vector House,Data Analyst,Referral,2026-03-11,Pending, Needs cleaner export
Luis Romero,luis@oakbranch.net,Oak Branch,,Conference,2026-02-26,Pending,
`;

const STORAGE_KEY = "data-cleanroom-session";
const PAGE_SIZE = 8;

const state = {
  datasetName: "No file loaded",
  columns: [],
  rows: [],
  originalRows: [],
  originalColumns: [],
  activeColumn: "",
  searchQuery: "",
  page: 1,
  sortDirection: "asc",
  activity: [],
};

const elements = {
  fileInput: document.getElementById("fileInput"),
  loadSampleBtn: document.getElementById("loadSampleBtn"),
  importTextBtn: document.getElementById("importTextBtn"),
  csvTextarea: document.getElementById("csvTextarea"),
  datasetName: document.getElementById("datasetName"),
  sessionStatus: document.getElementById("sessionStatus"),
  qualityScore: document.getElementById("qualityScore"),
  qualitySummary: document.getElementById("qualitySummary"),
  rowCount: document.getElementById("rowCount"),
  columnCount: document.getElementById("columnCount"),
  completenessValue: document.getElementById("completenessValue"),
  duplicateCount: document.getElementById("duplicateCount"),
  searchCount: document.getElementById("searchCount"),
  activeColumnSelect: document.getElementById("activeColumnSelect"),
  smartCleanBtn: document.getElementById("smartCleanBtn"),
  trimBtn: document.getElementById("trimBtn"),
  removeBlankBtn: document.getElementById("removeBlankBtn"),
  dedupeBtn: document.getElementById("dedupeBtn"),
  normalizeBtn: document.getElementById("normalizeBtn"),
  lowercaseBtn: document.getElementById("lowercaseBtn"),
  sortBtn: document.getElementById("sortBtn"),
  resetBtn: document.getElementById("resetBtn"),
  searchInput: document.getElementById("searchInput"),
  exportCsvBtn: document.getElementById("exportCsvBtn"),
  exportJsonBtn: document.getElementById("exportJsonBtn"),
  tableHead: document.getElementById("tableHead"),
  tableBody: document.getElementById("tableBody"),
  paginationLabel: document.getElementById("paginationLabel"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  columnProfiles: document.getElementById("columnProfiles"),
  activityList: document.getElementById("activityList"),
};

init();

function init() {
  const eyebrow = document.querySelector(".eyebrow");
  if (eyebrow) {
    eyebrow.textContent = "Static Web Tool | Local First | Portfolio Project";
  }

  bindEvents();

  const restored = restoreSession();
  if (!restored) {
    loadDatasetFromText(SAMPLE_CSV, "Sample CRM export", true);
  }
}

function bindEvents() {
  elements.loadSampleBtn.addEventListener("click", () => loadDatasetFromText(SAMPLE_CSV, "Sample CRM export", true));

  elements.fileInput.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    loadDatasetFromText(text, file.name);
    event.target.value = "";
  });

  elements.importTextBtn.addEventListener("click", () => {
    const text = elements.csvTextarea.value.trim();
    if (!text) {
      addActivity("Ignored empty pasted input");
      renderActivity();
      return;
    }
    loadDatasetFromText(text, "Pasted CSV");
  });

  elements.activeColumnSelect.addEventListener("change", (event) => {
    state.activeColumn = event.target.value;
    renderColumnProfiles();
  });

  elements.smartCleanBtn.addEventListener("click", () => {
    applyTransform("Ran smart clean", () => {
      trimWhitespaceInPlace();
      removeBlankRowsInPlace();
      dedupeRowsInPlace();
    });
  });

  elements.trimBtn.addEventListener("click", () => applyTransform("Trimmed whitespace", trimWhitespaceInPlace));
  elements.removeBlankBtn.addEventListener("click", () => applyTransform("Removed blank rows", removeBlankRowsInPlace));
  elements.dedupeBtn.addEventListener("click", () => applyTransform("Removed duplicate rows", dedupeRowsInPlace));
  elements.normalizeBtn.addEventListener("click", () => {
    if (!state.activeColumn) {
      return;
    }
    applyTransform(`Normalized ${state.activeColumn}`, () => transformSelectedColumn(toTitleCase));
  });
  elements.lowercaseBtn.addEventListener("click", () => {
    if (!state.activeColumn) {
      return;
    }
    applyTransform(`Lowercased ${state.activeColumn}`, () => transformSelectedColumn((value) => value.toLowerCase()));
  });
  elements.sortBtn.addEventListener("click", () => {
    if (!state.activeColumn) {
      return;
    }
    applyTransform(`Sorted by ${state.activeColumn}`, sortBySelectedColumn);
  });
  elements.resetBtn.addEventListener("click", resetDataset);

  elements.searchInput.addEventListener("input", (event) => {
    state.searchQuery = event.target.value.toLowerCase();
    state.page = 1;
    render();
  });

  elements.exportCsvBtn.addEventListener("click", exportCsv);
  elements.exportJsonBtn.addEventListener("click", exportJson);
  elements.prevPageBtn.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      renderTable();
    }
  });
  elements.nextPageBtn.addEventListener("click", () => {
    const totalPages = getTotalPages();
    if (state.page < totalPages) {
      state.page += 1;
      renderTable();
    }
  });
}

function loadDatasetFromText(text, datasetName, fromSample = false) {
  const parsed = parseCsv(text);
  const normalized = normalizeParsedRows(parsed);

  state.datasetName = datasetName;
  state.columns = normalized.columns;
  state.rows = normalized.rows;
  state.originalColumns = clone(normalized.columns);
  state.originalRows = clone(normalized.rows);
  state.activeColumn = normalized.columns[0] || "";
  state.searchQuery = "";
  state.page = 1;
  state.sortDirection = "asc";
  elements.csvTextarea.value = fromSample ? SAMPLE_CSV : text;
  elements.searchInput.value = "";

  state.activity = [];
  addActivity(`Loaded ${datasetName}`);
  persistSession();
  render();
}

function applyTransform(label, transform) {
  if (!state.rows.length) {
    return;
  }

  transform();
  state.page = 1;
  addActivity(label);
  persistSession();
  render();
}

function trimWhitespaceInPlace() {
  state.rows = state.rows.map((row) => {
    const nextRow = {};
    state.columns.forEach((column) => {
      const value = row[column];
      nextRow[column] = typeof value === "string" ? value.trim() : value;
    });
    return nextRow;
  });
}

function removeBlankRowsInPlace() {
  state.rows = state.rows.filter((row) =>
    state.columns.some((column) => String(row[column] ?? "").trim() !== "")
  );
}

function dedupeRowsInPlace() {
  const seen = new Set();
  state.rows = state.rows.filter((row) => {
    const key = state.columns.map((column) => String(row[column] ?? "").trim().toLowerCase()).join("||");
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

function transformSelectedColumn(transformer) {
  state.rows = state.rows.map((row) => {
    const nextRow = { ...row };
    const value = String(nextRow[state.activeColumn] ?? "");
    nextRow[state.activeColumn] = transformer(value.trim());
    return nextRow;
  });
}

function sortBySelectedColumn() {
  const direction = state.sortDirection === "asc" ? 1 : -1;
  const column = state.activeColumn;
  const type = inferType(state.rows.map((row) => row[column]));

  state.rows = clone(state.rows).sort((left, right) => {
    const a = String(left[column] ?? "").trim();
    const b = String(right[column] ?? "").trim();

    if (!a && !b) {
      return 0;
    }
    if (!a) {
      return 1;
    }
    if (!b) {
      return -1;
    }

    if (type === "number") {
      return (Number(a) - Number(b)) * direction;
    }

    if (type === "date") {
      return (new Date(a).getTime() - new Date(b).getTime()) * direction;
    }

    return a.localeCompare(b, undefined, { sensitivity: "base" }) * direction;
  });

  state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
}

function resetDataset() {
  state.columns = clone(state.originalColumns);
  state.rows = clone(state.originalRows);
  state.activeColumn = state.columns[0] || "";
  state.page = 1;
  state.sortDirection = "asc";
  addActivity("Reset dataset");
  persistSession();
  render();
}

function render() {
  renderSummary();
  renderColumnSelect();
  renderColumnProfiles();
  renderTable();
  renderActivity();
}

function renderSummary() {
  const filteredRows = getFilteredRows();
  const metrics = getDatasetMetrics();

  elements.datasetName.textContent = state.datasetName;
  elements.sessionStatus.textContent = "Session saved locally";
  elements.rowCount.textContent = String(state.rows.length);
  elements.columnCount.textContent = String(state.columns.length);
  elements.completenessValue.textContent = `${metrics.completeness}%`;
  elements.duplicateCount.textContent = String(metrics.duplicates);
  elements.searchCount.textContent = `${filteredRows.length} rows`;
  elements.qualityScore.textContent = String(metrics.score);
  elements.qualitySummary.textContent = metrics.summary;
}

function renderColumnSelect() {
  elements.activeColumnSelect.innerHTML = "";

  state.columns.forEach((column) => {
    const option = document.createElement("option");
    option.value = column;
    option.textContent = column;
    if (column === state.activeColumn) {
      option.selected = true;
    }
    elements.activeColumnSelect.append(option);
  });
}

function renderColumnProfiles() {
  elements.columnProfiles.innerHTML = "";

  if (!state.columns.length) {
    elements.columnProfiles.innerHTML = '<div class="empty-state">No columns to profile yet.</div>';
    return;
  }

  state.columns.forEach((column) => {
    const values = state.rows.map((row) => String(row[column] ?? ""));
    const filled = values.filter((value) => value.trim() !== "").length;
    const missing = values.length - filled;
    const unique = new Set(values.map((value) => value.trim()).filter(Boolean)).size;
    const fillRate = values.length ? Math.round((filled / values.length) * 100) : 0;
    const type = inferType(values);

    const item = document.createElement("article");
    item.className = "profile-item";

    const topLine = document.createElement("div");
    topLine.className = "profile-topline";

    const input = document.createElement("input");
    input.className = "profile-name";
    input.value = column;
    input.addEventListener("change", (event) => renameColumn(column, event.target.value));

    const typePill = document.createElement("span");
    typePill.className = "type-pill";
    typePill.textContent = type;

    topLine.append(input, typePill);

    const stats = document.createElement("div");
    stats.className = "profile-stats";
    stats.innerHTML = `
      <div class="profile-stat">
        <span>Fill Rate</span>
        <strong>${fillRate}%</strong>
      </div>
      <div class="profile-stat">
        <span>Unique</span>
        <strong>${unique}</strong>
      </div>
      <div class="profile-stat">
        <span>Missing</span>
        <strong>${missing}</strong>
      </div>
    `;

    item.append(topLine, stats);
    elements.columnProfiles.append(item);
  });
}

function renderTable() {
  const filteredRows = getFilteredRows();
  const totalPages = getTotalPages(filteredRows.length);
  state.page = Math.min(state.page, totalPages);
  const start = (state.page - 1) * PAGE_SIZE;
  const visibleRows = filteredRows.slice(start, start + PAGE_SIZE);

  if (!state.columns.length) {
    elements.tableHead.innerHTML = "";
    elements.tableBody.innerHTML = '<tr><td class="empty-state">Load data to preview rows.</td></tr>';
    elements.paginationLabel.textContent = "Page 1 of 1";
    return;
  }

  const headerRow = document.createElement("tr");
  state.columns.forEach((column) => {
    const th = document.createElement("th");
    th.textContent = column;
    headerRow.append(th);
  });

  elements.tableHead.innerHTML = "";
  elements.tableHead.append(headerRow);
  elements.tableBody.innerHTML = "";

  if (!visibleRows.length) {
    elements.tableBody.innerHTML = `<tr><td class="empty-state" colspan="${state.columns.length}">No rows match the current search.</td></tr>`;
  } else {
    visibleRows.forEach((row) => {
      const tr = document.createElement("tr");
      state.columns.forEach((column) => {
        const td = document.createElement("td");
        td.textContent = String(row[column] ?? "");
        tr.append(td);
      });
      elements.tableBody.append(tr);
    });
  }

  elements.paginationLabel.textContent = `Page ${state.page} of ${totalPages}`;
}

function renderActivity() {
  elements.activityList.innerHTML = "";

  if (!state.activity.length) {
    elements.activityList.innerHTML = '<li class="empty-state">No activity yet.</li>';
    return;
  }

  state.activity.forEach((entry) => {
    const item = document.createElement("li");
    item.className = "activity-item";
    item.innerHTML = `
      <span>${entry.label}</span>
      <span class="activity-time">${entry.time}</span>
    `;
    elements.activityList.append(item);
  });
}

function addActivity(label) {
  const entry = {
    label,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
  };
  state.activity.unshift(entry);
  state.activity = state.activity.slice(0, 7);
}

function renameColumn(currentName, nextNameRaw) {
  const nextName = makeUniqueColumnName(nextNameRaw.trim() || currentName, currentName);
  if (!nextName || nextName === currentName) {
    renderColumnProfiles();
    return;
  }

  state.columns = state.columns.map((column) => (column === currentName ? nextName : column));
  state.rows = state.rows.map((row) => {
    const nextRow = { ...row };
    nextRow[nextName] = nextRow[currentName];
    delete nextRow[currentName];
    return nextRow;
  });
  if (state.activeColumn === currentName) {
    state.activeColumn = nextName;
  }

  addActivity(`Renamed ${currentName} to ${nextName}`);
  persistSession();
  render();
}

function getFilteredRows() {
  if (!state.searchQuery) {
    return state.rows;
  }

  return state.rows.filter((row) =>
    state.columns.some((column) =>
      String(row[column] ?? "").toLowerCase().includes(state.searchQuery)
    )
  );
}

function getTotalPages(rowCount = getFilteredRows().length) {
  return Math.max(1, Math.ceil(rowCount / PAGE_SIZE));
}

function getDatasetMetrics() {
  const totalCells = state.rows.length * Math.max(state.columns.length, 1);
  const filledCells = state.rows.reduce(
    (count, row) =>
      count +
      state.columns.reduce(
        (inner, column) => inner + (String(row[column] ?? "").trim() !== "" ? 1 : 0),
        0
      ),
    0
  );

  const completeness = totalCells ? Math.round((filledCells / totalCells) * 100) : 0;
  const duplicates = countDuplicates();
  const duplicatePenalty = state.rows.length ? Math.min(30, Math.round((duplicates / state.rows.length) * 100)) : 0;
  const score = Math.max(0, Math.min(100, Math.round(completeness * 0.78 + (22 - duplicatePenalty))));

  let summary = "This dataset is ready for cleanup.";
  if (score >= 85) {
    summary = "This dataset is in strong shape and mostly needs spot checks.";
  } else if (score >= 65) {
    summary = "This dataset is workable, but cleanup will improve consistency.";
  } else if (score >= 40) {
    summary = "This dataset has obvious quality gaps that are worth fixing before reuse.";
  } else {
    summary = "This dataset is noisy right now and needs cleanup before analysis or outreach.";
  }

  return {
    completeness,
    duplicates,
    score,
    summary,
  };
}

function countDuplicates() {
  const seen = new Set();
  let duplicates = 0;

  state.rows.forEach((row) => {
    const key = state.columns.map((column) => String(row[column] ?? "").trim().toLowerCase()).join("||");
    if (seen.has(key)) {
      duplicates += 1;
    } else {
      seen.add(key);
    }
  });

  return duplicates;
}

function inferType(values) {
  const meaningful = values.map((value) => String(value ?? "").trim()).filter(Boolean);
  if (!meaningful.length) {
    return "empty";
  }

  const numberLike = meaningful.every((value) => !Number.isNaN(Number(value)));
  if (numberLike) {
    return "number";
  }

  const dateLike = meaningful.every((value) => !Number.isNaN(new Date(value).getTime()));
  if (dateLike) {
    return "date";
  }

  const emailLike = meaningful.every((value) => value.includes("@"));
  if (emailLike) {
    return "email";
  }

  return "text";
}

function makeUniqueColumnName(value, currentName) {
  const base = value || "Column";
  let candidate = base;
  let index = 2;

  while (state.columns.includes(candidate) && candidate !== currentName) {
    candidate = `${base} ${index}`;
    index += 1;
  }

  return candidate;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;

  const normalized = String(text).replace(/^\uFEFF/, "");

  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];
    const next = normalized[index + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        cell += '"';
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === "," && !inQuotes) {
      row.push(cell);
      cell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        index += 1;
      }
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }

    cell += char;
  }

  if (cell.length || row.length) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((currentRow) => currentRow.some((value) => String(value).trim() !== ""));
}

function normalizeParsedRows(parsedRows) {
  if (!parsedRows.length) {
    return { columns: [], rows: [] };
  }

  const headerRow = parsedRows[0];
  const width = Math.max(...parsedRows.map((row) => row.length));
  const columns = [];
  const used = new Set();

  for (let index = 0; index < width; index += 1) {
    const rawHeader = String(headerRow[index] ?? "").trim();
    const base = rawHeader || `Column ${index + 1}`;
    let unique = base;
    let suffix = 2;

    while (used.has(unique)) {
      unique = `${base} ${suffix}`;
      suffix += 1;
    }

    used.add(unique);
    columns.push(unique);
  }

  const rows = parsedRows.slice(1).map((sourceRow) => {
    const nextRow = {};
    columns.forEach((column, index) => {
      nextRow[column] = String(sourceRow[index] ?? "");
    });
    return nextRow;
  });

  return { columns, rows };
}

function exportCsv() {
  const content = serializeCsv(state.rows, state.columns);
  downloadFile("data-cleanroom-export.csv", content, "text/csv;charset=utf-8");
}

function exportJson() {
  const content = JSON.stringify(state.rows, null, 2);
  downloadFile("data-cleanroom-export.json", content, "application/json;charset=utf-8");
}

function serializeCsv(rows, columns) {
  const allRows = [
    columns,
    ...rows.map((row) => columns.map((column) => row[column] ?? "")),
  ];

  return allRows
    .map((currentRow) =>
      currentRow
        .map((cell) => {
          const text = String(cell ?? "");
          if (/[",\n\r]/.test(text)) {
            return `"${text.replace(/"/g, '""')}"`;
          }
          return text;
        })
        .join(",")
    )
    .join("\n");
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function persistSession() {
  const payload = {
    datasetName: state.datasetName,
    columns: state.columns,
    rows: state.rows,
    originalRows: state.originalRows,
    originalColumns: state.originalColumns,
    activeColumn: state.activeColumn,
    activity: state.activity,
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function restoreSession() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return false;
  }

  try {
    const payload = JSON.parse(raw);
    state.datasetName = payload.datasetName || "Restored session";
    state.columns = payload.columns || [];
    state.rows = payload.rows || [];
    state.originalRows = payload.originalRows || [];
    state.originalColumns = payload.originalColumns || [];
    state.activeColumn = payload.activeColumn || state.columns[0] || "";
    state.activity = payload.activity || [];
    elements.csvTextarea.value = "";
    render();
    return true;
  } catch (error) {
    localStorage.removeItem(STORAGE_KEY);
    return false;
  }
}

function toTitleCase(value) {
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
