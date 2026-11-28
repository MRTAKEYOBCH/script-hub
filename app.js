
const STORAGE_KEY = "script_hub_scripts";

let scripts = [];

function loadScripts() {
  try {
    scripts = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );
    if (!Array.isArray(scripts)) scripts = [];
  } catch {
    scripts = [];
  }
  renderScripts();
}

function saveScripts() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(scripts)
  );
  renderScripts();
}

function parseMetadata(code) {
  const match = code.match(
    /\/\/ ==UserScript==([\s\S]*?)\/\/ ==\/UserScript==/
  );

  if (!match) {
    throw new Error("Missing userscript metadata.");
  }

  const metadata = {};

  for (const line of match[1].split("\n")) {
    const item = line.match(
      /^\s*\/\/\s*@(\S+)\s+(.+?)\s*$/
    );

    if (!item) continue;

    const key = item[1];
    const value = item[2];

    if (!metadata[key]) metadata[key] = [];
    metadata[key].push(value);
  }

  if (!metadata.name?.length) {
    throw new Error("Script needs an @name.");
  }

  if (!metadata.match?.length &&
      !metadata.include?.length) {
    throw new Error("Script needs @match or @include.");
  }

  return metadata;
}

function installScript(code) {
  try {
    const metadata = parseMetadata(code);

    const name = metadata.name[0];

    const existing = scripts.find(
      script => script.name === name
    );

    if (existing) {
      throw new Error("This script is already installed.");
    }

    scripts.push({
      id: crypto.randomUUID(),
      name,
      version: metadata.version?.[0] || "1.0",
      author: metadata.author?.[0] || "Unknown",
      description: metadata.description?.[0] || "",
      matches: metadata.match || metadata.include || [],
      code,
      enabled: false,
      installedAt: new Date().toISOString()
    });

    saveScripts();

    return { success: true, name };
  } catch (error) {
    return {
      success: false,
      error: error.message
    };
  }
}

function removeScript(id) {
  scripts = scripts.filter(
    script => script.id !== id
  );
  saveScripts();
}

function toggleScript(id) {
  scripts = scripts.map(script =>
    script.id === id
      ? { ...script, enabled: !script.enabled }
      : script
  );
  saveScripts();
}

function exportScript(id) {
  const script = scripts.find(
    item => item.id === id
  );

  if (!script) return;

  const blob = new Blob(
    [script.code],
    { type: "text/javascript" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = script.name.replace(
    /[^a-z0-9_-]/gi, "_"
  ) + ".user.js";

  link.click();

  URL.revokeObjectURL(url);
}

function searchScripts(query) {
  const term = query.toLowerCase();

  return scripts.filter(script =>
    script.name.toLowerCase().includes(term) ||
    script.description.toLowerCase().includes(term)
  );
}

function renderScripts() {
  const container = document.getElementById(
    "scripts"
  );

  if (!container) return;

  container.replaceChildren();

  document.getElementById("count").textContent =
    scripts.length;

  if (!scripts.length) {
    container.textContent = "No scripts installed.";
    return;
  }

  scripts.forEach(script => {
    const card = document.createElement("div");
    card.className = "script";

    const name = document.createElement("strong");
    name.textContent = script.name;

    const status = document.createElement("p");
    status.textContent = script.enabled
      ? "Enabled in manager"
      : "Disabled";

    const toggle = document.createElement("button");
    toggle.textContent = script.enabled
      ? "Disable"
      : "Enable";
    toggle.onclick = () => toggleScript(script.id);

    const exportButton = document.createElement("button");
    exportButton.textContent = "Export";
    exportButton.onclick = () => exportScript(script.id);

    const remove = document.createElement("button");
    remove.textContent = "Delete";
    remove.onclick = () => {
      if (confirm("Delete this script?")) {
        removeScript(script.id);
      }
    };

    card.append(name, status, toggle, exportButton, remove);
    container.append(card);
  });
}

loadScripts();
