/**
 * Alarm panel display mockups — scenario-driven content for status and config views.
 */

const MODES = {
  status: { label: "Alarm status / operations" },
  config: { label: "Installer config / setup" },
};

const MODE_SCENARIOS = {
  status: {
    normal: {
      label: "Normal - disarmed, all OK",
      systemState: "disarmed",
    },
    armed: {
      label: "Armed - away",
      systemState: "armed",
    },
    alarm: {
      label: "Alarm - zone in alarm",
      systemState: "alarm",
    },
    fault: {
      label: "Trouble - comm / AC loss",
      systemState: "fault",
    },
    offline: {
      label: "Remote - master offline",
      systemState: "offline",
    },
  },
  config: {
    overview: {
      label: "Config - installer main menu",
      systemState: "overview",
    },
    zones: {
      label: "Config - zone programming",
      systemState: "zones",
    },
    network: {
      label: "Config - network settings",
      systemState: "network",
    },
    outputs: {
      label: "Config - output mapping",
      systemState: "outputs",
    },
  },
};

function getMode(mode) {
  return MODES[mode] ? mode : "status";
}

function getScenarioMap(mode) {
  return MODE_SCENARIOS[getMode(mode)] || MODE_SCENARIOS.status;
}

function getScenarioId(mode, scenarioId) {
  const map = getScenarioMap(mode);
  if (map[scenarioId]) return scenarioId;
  return Object.keys(map)[0] || "normal";
}

function getScenario(mode, scenarioId) {
  const map = getScenarioMap(mode);
  const safeId = getScenarioId(mode, scenarioId);
  return map[safeId];
}

function padLine(line, cols) {
  if (line.length > cols) {
    console.warn(`[mockups] line overflow ${line.length}/${cols}: "${line}"`);
  }
  const s = line.slice(0, cols);
  return s + " ".repeat(Math.max(0, cols - s.length));
}

function buildLcdLines(mode, scenarioId, cols, rows) {
  const t = new Date();
  const time = t.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const templates = {
    status: {
      "16x2": {
        disarmed: [`DISARMED ${time}`, "ALL ZONES OK"],
        armed: [`ARMED AWAY ${time}`, "PERIMETER OK"],
        alarm: ["** ALARM **", "Z03 KITCHEN PIR"],
        fault: ["TROUBLE", "AC LOSS COMM"],
        offline: ["NO LINK MASTER", "STATUS UNKNOWN"],
      },
      "16x4": {
        disarmed: ["MAIN HOUSE", `DISARMED ${time}`, "ALL ZONES OK", "EVENTS NONE"],
        armed: ["MAIN HOUSE", `ARMED AWAY ${time}`, "PERIM INT MOT", "ENTRY DELAY 30S"],
        alarm: ["ALARM ACTIVE", "Z03 KITCHEN PIR", "SIREN ON", "CALL MONITOR"],
        fault: ["TROUBLE", "AC LOSS BAT OK", "IP DEGRADED", "VIEW MASTER"],
        offline: ["REMOTE PANEL", "LINK DOWN", "USE MASTER", "LAST ---"],
      },
      "20x4": {
        disarmed: ["MAIN HOUSE DISARMED", `ALL ZONES OK ${time}`, "COMMS OK   AC OK", "EVENTS NO ACTIVE"],
        armed: ["MAIN HOUSE ARM AWAY", `PERIM INT MOT ${time}`, "ENTRY DELAY 30S", "SILENT TEST OFF"],
        alarm: ["*** ALARM VERIFY ***", "ZONE03 KITCHEN PIR", "OUTPUTS SIREN ON", "DISARM AT MASTER"],
        fault: ["SYSTEM TROUBLE", "MAINS LOST ON BATT", "IP PATH DEGRADED", "DETAILS AT MASTER"],
        offline: ["REMOTE DISPLAY ONLY", "NO LINK TO MASTER", "CONTROL UNAVAILABLE", "CHECK BUS OR POWER"],
      },
    },
    config: {
      "16x2": {
        overview: ["CONFIG MENU", "1 ZONES 2 NET"],
        zones: ["ZONE CONFIG", "Z03 PIR ENTRY"],
        network: ["NET SETTINGS", "DHCP 192.168.4"],
        outputs: ["OUTPUT MAP", "S1 SIREN O2 STB"],
      },
      "16x4": {
        overview: ["INSTALL MENU", "1 Zones", "2 Network", "3 Outputs"],
        zones: ["ZONE PROGRAM", "Z03 Kitchen PIR", "Type Entry", "Delay 30s"],
        network: ["NETWORK SETUP", "Mode DHCP", "IP 192.168.1.44", "MQTT Enabled"],
        outputs: ["OUTPUT MAP", "Out1 Siren", "Out2 Strobe", "Out3 Relay"],
      },
      "20x4": {
        overview: ["INSTALLER CONFIG", "1 Zones 2 Network", "3 Outputs 4 Users", "Save after changes"],
        zones: ["ZONE PROGRAMMING", "Z03 Kitchen PIR", "Type Entry Delay 30s", "Chime ON  Bypass NO"],
        network: ["NETWORK SETTINGS", "Mode DHCP", "IP 192.168.1.44", "MQTT broker local"],
        outputs: ["OUTPUT MAPPING", "Out1 Siren", "Out2 Strobe", "Out3 Arm relay"],
      },
    },
  };

  const key = `${cols}x${rows}`;
  const safeMode = getMode(mode);
  const state = getScenario(safeMode, scenarioId).systemState;
  const map = templates[safeMode]?.[key];

  const fallbackState = safeMode === "config" ? "overview" : "disarmed";
  const raw = map?.[state] || map?.[fallbackState] || [];
  return raw.map((line) => padLine(line, cols));
}

function renderLcdMatrix(el, cols, rows, lines) {
  el.style.setProperty("--rows", String(rows));
  el.className = "lcd-matrix " + (cols === 16 ? "cols-16" : "cols-20");
  el.textContent = lines.map((l) => l + "\n").join("").trimEnd();
}

function tftFooter(mode, variant) {
  const panel =
    variant === "18"
      ? "1.8in ST7735 - 128x160"
      : variant === "28"
        ? "2.8in IPS - 240x320"
        : "1.9in IPS - 170x320";
  if (getMode(mode) === "config") return `Installer view - ${panel} (scaled mock)`;
  return `${panel} (scaled mock)`;
}

function tftContent(mode, scenarioId, variant) {
  const safeMode = getMode(mode);
  const state = getScenario(safeMode, scenarioId).systemState;

  if (safeMode === "config") {
    const linesByState = {
      overview: ["Installer menu", "Zones  Network  Outputs", "Select item to edit"],
      zones: ["Zone 03  Kitchen PIR", "Type: Entry/Exit", "Delay: 30s  Chime: ON"],
      network: ["Mode: DHCP", "IP: 192.168.1.44", "MQTT: broker.local:1883"],
      outputs: ["Out1 -> Siren", "Out2 -> Strobe", "Out3 -> Arm relay"],
    };
    const iconStates = {
      overview: [true, false, false, false],
      zones: [false, true, false, false],
      network: [false, false, true, false],
      outputs: [false, false, false, true],
    };
    const active = iconStates[state] || iconStates.overview;

    return {
      badge: { cls: "config", text: "Config" },
      lines: linesByState[state] || linesByState.overview,
      icons: [
        { sym: "⚙", label: "Menu", on: active[0] },
        { sym: "Z", label: "Zones", on: active[1] },
        { sym: "🌐", label: "Net", on: active[2] },
        { sym: "⎋", label: "Out", on: active[3] },
      ],
      footer: tftFooter(safeMode, variant),
    };
  }

  const badges = {
    disarmed: { cls: "disarmed", text: "Disarmed" },
    armed: { cls: "armed", text: "Armed" },
    alarm: { cls: "alarm", text: "Alarm" },
    fault: { cls: "trouble", text: "Trouble" },
    offline: { cls: "offline", text: "Offline" },
  };
  const b = badges[state] || badges.disarmed;

  const linesByState = {
    disarmed: ["All zones secure", "Last exit: Front door 18:42", "Next auto-arm: -"],
    armed: ["Mode: Away  Perim+int", "Entry delay: 30s", "Bypass: none"],
    alarm: ["Zone 03 KITCHEN PIR", "Siren / outputs active", "Disarm at master"],
    fault: ["AC loss - on battery", "Check mains / charger", "IP: degraded"],
    offline: ["No master heartbeat", "Status may be stale", "Restore comms"],
  };

  const iconStates = {
    disarmed: [false, true, false, false],
    armed: [true, false, false, false],
    alarm: [false, false, true, false],
    fault: [false, false, false, true],
    offline: [false, false, false, true],
  };
  const active = iconStates[state] || iconStates.disarmed;

  return {
    badge: b,
    lines: linesByState[state] || linesByState.disarmed,
    icons: [
      { sym: "🔒", label: "Arm", on: active[0] },
      { sym: "🏠", label: "Home", on: active[1] },
      { sym: "⚠", label: "Alrm", on: active[2] },
      { sym: "!", label: "Trbl", on: active[3] },
    ],
    footer: tftFooter(safeMode, variant),
  };
}

function renderTft(el, mode, scenarioId, variant) {
  const data = tftContent(mode, scenarioId, variant);
  const specLabel =
    variant === "18"
      ? "1.8in ST7735 · 128x160"
      : variant === "28"
        ? "2.8in IPS · 240x320"
        : "1.9in IPS · 170x320";
  const modeLabel = getMode(mode) === "config" ? "Installer UI" : "Runtime UI";
  el.innerHTML = `
    <div class="tft-shell tft-shell--${variant}">
      <div class="tft-header">
        <div class="tft-head-copy">
          <span class="tft-title">HW-SH001</span>
          <span class="tft-subtitle">${escapeHtml(specLabel)} · ${modeLabel}</span>
        </div>
        <span class="badge ${data.badge.cls}">${data.badge.text}</span>
      </div>
      <div class="tft-icons" aria-label="Quick indicators">
        ${data.icons
          .map(
            (i) =>
              `<div class="tft-icon${i.on ? " active" : ""}" title="${escapeHtml(i.label)}"><span class="tft-icon-glyph">${i.sym}</span><span class="tft-icon-label">${escapeHtml(i.label)}</span></div>`
          )
          .join("")}
      </div>
      <div class="tft-lines" aria-label="Main information">
        ${data.lines.map((l) => `<div class="tft-line">${escapeHtml(l)}</div>`).join("")}
      </div>
      <div class="tft-footer">${escapeHtml(data.footer)}</div>
    </div>
  `;
}

/** Same scenarios as TFT; ST7920 128×64 is narrower — shorter copy where needed. */
function st7920Content(mode, scenarioId) {
  const base = tftContent(mode, scenarioId, "18");
  if (getMode(mode) === "config") {
    return {
      ...base,
      lines: base.lines.map((l) => (l.length > 22 ? l.slice(0, 22) : l)),
      footer: "128×64 ST7920 · ref 12864-WH-33V (scaled 2×)",
    };
  }
  const linesByState = {
    disarmed: ["All zones OK", "Exit: Front 18:42", "Auto-arm: —"],
    armed: ["Away  perim+int", "Entry delay 30s", "Bypass: none"],
    alarm: ["Z03 KITCHEN PIR", "Siren active", "Disarm @ master"],
    fault: ["AC loss · battery", "Check mains/charger", "IP: degraded"],
    offline: ["No master heartbeat", "Status may be stale", "Restore comms"],
  };
  const state = getScenario(getMode(mode), scenarioId).systemState;
  return {
    ...base,
    lines: linesByState[state] || linesByState.disarmed,
    footer: "128×64 ST7920 · ref 12864-WH-33V (scaled 2×)",
  };
}

function renderSt7920(el, mode, scenarioId) {
  const data = st7920Content(mode, scenarioId);
  el.innerHTML = `
    <div class="st7920-header">
      <span>HW-SH001</span>
      <span class="badge ${data.badge.cls}">${data.badge.text}</span>
    </div>
    <div class="st7920-icons">
      ${data.icons
        .map(
          (i) =>
            `<div class="st7920-icon${i.on ? " active" : ""}" title="${escapeHtml(i.label)}">${i.sym}</div>`
        )
        .join("")}
    </div>
    <div class="st7920-lines">
      ${data.lines.map((l) => `<div class="st7920-line">${escapeHtml(l)}</div>`).join("")}
    </div>
    <div class="st7920-footer">${escapeHtml(data.footer)}</div>
  `;
}

function dwinPanelKey(variant) {
  return variant === "35" ? "35" : "28";
}

function dwinProductSku(variant) {
  return dwinPanelKey(variant) === "35" ? "DMG48320C035_03W" : "DMG32240C028_03W";
}

function dwinLogicalPx(variant) {
  return dwinPanelKey(variant) === "35" ? "480×320" : "320×240";
}

function dwinContent(mode, scenarioId, variant) {
  const panel = dwinPanelKey(variant);
  const safeMode = getMode(mode);
  const state = getScenario(safeMode, scenarioId).systemState;
  const time = new Date().toLocaleString("en-GB", {
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (safeMode === "config") {
    const status = {
      overview: { main: "Installer mode", sub: "Menu navigation and setup" },
      zones: { main: "Zone setup", sub: "Editing zone 03 parameters" },
      network: { main: "Network setup", sub: "IP, broker, and reporting path" },
      outputs: { main: "Output map", sub: "Siren, strobe, and relay routing" },
    };
    const details = {
      overview: { main: "4 sections", sub: "Zones, network, outputs, users" },
      zones: { main: "Type: Entry", sub: "Delay 30s, Chime ON" },
      network: { main: "DHCP active", sub: "IP 192.168.1.44" },
      outputs: { main: "Out1 Siren", sub: "Out2 Strobe, Out3 Relay" },
    };
    const items = {
      overview: [
        { time: "1", text: "Zones — partition & sensors" },
        { time: "2", text: "Network — IP & MQTT" },
        { time: "3", text: "Outputs — sirens & relays" },
        { time: "4", text: "Users — codes & fobs" },
      ],
      zones: [
        { time: "Z03", text: "Kitchen PIR · Entry/Exit" },
        { time: "Dly", text: "30 s entry delay" },
        { time: "Chm", text: "Chime ON" },
        { time: "Byp", text: "Bypass disabled" },
      ],
      network: [
        { time: "LAN", text: "DHCP · 192.168.1.44" },
        { time: "GW", text: "192.168.1.1" },
        { time: "MQ", text: "broker.local :1883" },
        { time: "TLS", text: "Off (lab only)" },
      ],
      outputs: [
        { time: "O1", text: "Siren · active high" },
        { time: "O2", text: "Strobe" },
        { time: "O3", text: "Arm relay" },
        { time: "O4", text: "Spare" },
      ],
    };

    return {
      time,
      product: dwinProductSku(panel),
      logicalPx: dwinLogicalPx(panel),
      title: "Installer",
      stateClass: `config-${state}`,
      accentLabel: "CONFIG",
      status: status[state] || status.overview,
      detail: details[state] || details.overview,
      statLeft: { label: "Section", value: (status[state] || status.overview).main },
      statRight: { label: "Focus", value: (details[state] || details.overview).main },
      listTitle: "Parameters",
      listItems: items[state] || items.overview,
      buttons: [
        { label: "Back", icon: "←", primary: false },
        { label: "Edit", icon: "✎", primary: false },
        { label: "Save", icon: "✓", primary: true },
        { label: "Test", icon: "◇", primary: false },
      ],
    };
  }

  const status = {
    disarmed: { main: "Disarmed", sub: "All partitions secure" },
    armed: { main: "Armed — Away", sub: "Perimeter + interior motion" },
    alarm: { main: "Alarm", sub: "Zone 03 · Kitchen PIR" },
    fault: { main: "Trouble", sub: "AC loss · check mains" },
    offline: { main: "Link lost", sub: "Cannot reach master" },
  };
  const events = {
    disarmed: [
      { time: "18:42", text: "Exit · Front door" },
      { time: "08:10", text: "Disarm · User 02" },
      { time: "07:55", text: "Perimeter armed" },
    ],
    armed: [
      { time: "18:50", text: "Armed away · User 01" },
      { time: "18:42", text: "Exit · Front door" },
      { time: "08:10", text: "Disarm · User 02" },
    ],
    alarm: [
      { time: "NOW", text: "Alarm · Z03 Kitchen PIR", urgent: true },
      { time: "18:50", text: "Armed away" },
      { time: "18:42", text: "Exit · Front door" },
    ],
    fault: [
      { time: "NOW", text: "AC mains loss", urgent: true },
      { time: "18:50", text: "IP latency high" },
      { time: "08:10", text: "Comm test OK" },
    ],
    offline: [
      { time: "NOW", text: "Remote offline", urgent: true },
      { time: "—", text: "Last good sync unknown" },
      { time: "—", text: "Check wiring / PoE" },
    ],
  };

  const st = status[state] || status.disarmed;

  const statRightByState = {
    disarmed: { label: "Zones", value: "All secure" },
    armed: { label: "Zones", value: "Perim + interior" },
    alarm: { label: "Alarm zone", value: "Z03 Kitchen PIR" },
    fault: { label: "Health", value: "AC · IP check" },
    offline: { label: "Link", value: "No master" },
  };

  return {
    time,
    product: dwinProductSku(panel),
    logicalPx: dwinLogicalPx(panel),
    title: "Premier",
    stateClass: state,
    accentLabel: state === "disarmed" ? "SECURE" : state === "armed" ? "ARMED" : state === "alarm" ? "ALARM" : state === "fault" ? "FAULT" : "OFFLINE",
    status: st,
    detail: { main: "1 active", sub: "Main house" },
    statLeft: { label: "Partition", value: "Main house" },
    statRight: statRightByState[state] || statRightByState.disarmed,
    listTitle: "Activity",
    listItems: events[state] || events.disarmed,
    buttons: [
      { label: "Status", icon: "◉", primary: false },
      { label: "Zones", icon: "▦", primary: false },
      { label: "Events", icon: "≡", primary: false },
      { label: "Arm", icon: "◆", primary: true },
    ],
  };
}

function renderDwinEventRow(row) {
  const urgent = row.urgent ? " dwin-event-row--urgent" : "";
  return `<li class="dwin-event-row${urgent}"><span class="dwin-event-time">${escapeHtml(row.time)}</span><span class="dwin-event-text">${escapeHtml(row.text)}</span></li>`;
}

function renderDwin(el, mode, scenarioId, variant) {
  const d = dwinContent(mode, scenarioId, variant);
  const modeClass = getMode(mode) === "config" ? "dwin-screen--installer" : "dwin-screen--runtime";
  const sizeClass = dwinPanelKey(variant) === "35" ? "dwin-screen-inner--35" : "dwin-screen-inner--28";
  el.innerHTML = `
    <div class="dwin-screen-inner ${sizeClass} ${modeClass} dwin-state--${escapeHtml(d.stateClass)}">
      <header class="dwin-topbar">
        <div class="dwin-brand">
          <span class="dwin-product">${escapeHtml(d.product)}</span>
          <span class="dwin-logical">${escapeHtml(d.logicalPx)}</span>
          <span class="dwin-title">${escapeHtml(d.title)}</span>
        </div>
        <div class="dwin-topbar-right">
          <span class="dwin-signal" aria-hidden="true" title="Link quality"></span>
          <time class="dwin-time">${escapeHtml(d.time)}</time>
        </div>
      </header>

      <div class="dwin-hero">
        <div class="dwin-hero-glow" aria-hidden="true"></div>
        <span class="dwin-hero-badge">${escapeHtml(d.accentLabel)}</span>
        <h2 class="dwin-hero-title">${escapeHtml(d.status.main)}</h2>
        <p class="dwin-hero-sub">${escapeHtml(d.status.sub)}</p>
      </div>

      <div class="dwin-stats">
        <div class="dwin-stat">
          <span class="dwin-stat-label">${escapeHtml(d.statLeft.label)}</span>
          <span class="dwin-stat-value">${escapeHtml(d.statLeft.value)}</span>
        </div>
        <div class="dwin-stat">
          <span class="dwin-stat-label">${escapeHtml(d.statRight.label)}</span>
          <span class="dwin-stat-value">${escapeHtml(d.statRight.value)}</span>
        </div>
      </div>

      <section class="dwin-events-panel" aria-label="${escapeHtml(d.listTitle)}">
        <div class="dwin-events-head">
          <span class="dwin-events-title">${escapeHtml(d.listTitle)}</span>
          <span class="dwin-events-line" aria-hidden="true"></span>
        </div>
        <ul class="dwin-event-list">
          ${d.listItems.map((row) => renderDwinEventRow(typeof row === "string" ? { time: "", text: row } : row)).join("")}
        </ul>
      </section>

      <nav class="dwin-touchbar" aria-label="Quick actions">
        ${d.buttons
          .map((b) => {
            const label = typeof b === "string" ? b : b.label;
            const icon = typeof b === "string" ? "" : b.icon || "";
            const primary = typeof b === "string" ? false : b.primary;
            const cls = primary ? "dwin-btn dwin-btn--primary" : "dwin-btn";
            return `<button type="button" class="${cls}"><span class="dwin-btn-icon" aria-hidden="true">${escapeHtml(icon)}</span><span class="dwin-btn-label">${escapeHtml(label)}</span></button>`;
          })
          .join("")}
      </nav>
    </div>
  `;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function applyScenario(mode, scenarioId) {
  const safeMode = getMode(mode);
  const safeScenarioId = getScenarioId(safeMode, scenarioId);

  const lcd16x2 = document.getElementById("lcd-16x2");
  const lcd16x4 = document.getElementById("lcd-16x4");
  const lcd20x4 = document.getElementById("lcd-20x4");
  const glcd = document.getElementById("glcd-st7920");
  const tft18 = document.getElementById("tft-st7735");
  const tft19 = document.getElementById("tft-ips19");
  const tft28 = document.getElementById("tft-ips28");
  const dwin28 = document.getElementById("dwin-screen-28");
  const dwin35 = document.getElementById("dwin-screen-35");

  if (lcd16x2) {
    const lines = buildLcdLines(safeMode, safeScenarioId, 16, 2);
    renderLcdMatrix(lcd16x2, 16, 2, lines);
  }
  if (lcd16x4) {
    const lines = buildLcdLines(safeMode, safeScenarioId, 16, 4);
    renderLcdMatrix(lcd16x4, 16, 4, lines);
  }
  if (lcd20x4) {
    const lines = buildLcdLines(safeMode, safeScenarioId, 20, 4);
    renderLcdMatrix(lcd20x4, 20, 4, lines);
  }
  if (glcd) renderSt7920(glcd, safeMode, safeScenarioId);
  if (tft18) renderTft(tft18, safeMode, safeScenarioId, "18");
  if (tft19) renderTft(tft19, safeMode, safeScenarioId, "19");
  if (tft28) renderTft(tft28, safeMode, safeScenarioId, "28");
  if (dwin28) renderDwin(dwin28, safeMode, safeScenarioId, "28");
  if (dwin35) renderDwin(dwin35, safeMode, safeScenarioId, "35");
}

function populateScenarioSelect(select, mode, preferredScenarioId) {
  const map = getScenarioMap(mode);
  select.innerHTML = "";

  Object.entries(map).forEach(([id, { label }]) => {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = label;
    select.appendChild(opt);
  });

  select.value = getScenarioId(mode, preferredScenarioId);
}

function init() {
  const modeSelect = document.getElementById("mode");
  const scenarioSelect = document.getElementById("scenario");
  if (!modeSelect || !scenarioSelect) return;

  modeSelect.innerHTML = "";
  Object.entries(MODES).forEach(([id, { label }]) => {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = label;
    modeSelect.appendChild(opt);
  });
  modeSelect.value = "status";

  populateScenarioSelect(scenarioSelect, modeSelect.value, "normal");
  applyScenario(modeSelect.value, scenarioSelect.value);

  modeSelect.addEventListener("change", () => {
    const nextMode = getMode(modeSelect.value);
    const preferredScenario = nextMode === "config" ? "overview" : "normal";
    populateScenarioSelect(scenarioSelect, nextMode, preferredScenario);
    applyScenario(nextMode, scenarioSelect.value);
  });

  scenarioSelect.addEventListener("change", () => {
    applyScenario(modeSelect.value, scenarioSelect.value);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
