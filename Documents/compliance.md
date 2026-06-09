# SH001 Alarm Panel — Compliance Reference

**Hardware:** SH001 v1.x (STM32 master + ESP32-C3, RS485 expansion bus, 24 V DC)  
**Date reviewed:** April 2026  
**Author:** AderbTech Engineering

---

## Standards Assessed

| # | Document | Issuing Body | Edition |
|---|----------|--------------|---------|
| 1 | **SAIDSA By-Law No. 5** — Standard Installation Specification for Intruder Alarm Systems (Residential, Commercial, Retail & Industrial) | South African Intruder Detection Services Association (SAIDSA) | August 2023, Version 1.7 |
| 2 | **F.P.O. 9E** — Standard Specification for Security Equipment | Department of Public Works, Republic of South Africa — Office of the Director, Mechanical Engineering Services | Revised September 1995 |

> **Scope note:** F.P.O. 9E covers card readers (S100–S202), electromechanical security locks (S300–S302), push buttons (S310), wiring loops (S320), and the **Alarm Escape Lock Monitor Panel (S330)**. SH001 is a *control panel / alarm hub*, not a card-reader or lock product. Section S330 (power supply unit, main panel module, lock monitor modules, and components) is therefore the primary applicable section of F.P.O. 9E. Sections S100–S320 are listed for completeness and rated N/A unless SH001 is integrated with those subsystems on a project.

---

## Status Key

| Symbol | Meaning |
|--------|---------|
| ✅ | **Compliant** — design meets the requirement |
| ⚠️ | **Partial** — requirement partially met; action item noted |
| ❌ | **Not Met** — requirement not addressed by current design |
| N/A | **Not Applicable** — out of scope for SH001 hardware |
| 🔲 | **TBD** — cannot determine without further information |

---

## Part A — SAIDSA By-Law No. 5 (2023)

### A1. General Requirements (§1)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 1.1 | Lays down minimum construction, installation, operation, and maintenance requirements | SH001 is the hardware platform; installers follow SAIDSA procedures | ⚠️ | Installation guide and CoC template not yet produced |
| 1.4 | Customer must be clearly informed that equipment detects but does not prevent intrusion | Firmware / installer responsibility | 🔲 | Ensure documentation included in installer pack |
| 1.5 | All equipment installed to manufacturer's specifications | Schematic and design files available | ✅ | — |

### A2. Equipment — General (§4)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 4.1.1 | Housing tamper must be connected in all commercial / industrial installations; 24-hour zone | Tamper input available on zone bus; firmware must configure as 24-hour zone | ⚠️ | Confirm tamper zone is programmed as non-bypassable in firmware |
| 4.1.2 | Control equipment ≥ 1.5 m below ceiling or protected by volumetric detector | Installation requirement | N/A | Installer compliance; board dimensions allow ceiling-clearance mounting |
| 4.1.3 | Control equipment not visible from outside the premises | Installation requirement | N/A | Installer compliance |
| 4.1.4 | All LEDs within detectors disabled after setup (commercial = compulsory) | External detector setting | N/A | SH001 does not control detector LEDs directly |
| 4.1.5 | All external doors protected by magnetic, electromagnetic, or wireless door contact | External detector selection | N/A | Detector choice by installer; SH001 zone inputs accept dry-contact / EOL |
| 4.1.7 | Detectors fixed with wall plugs and screws; no glue | External detector mounting | N/A | — |
| 4.1.9 | Detector lenses fixed to prohibit removal from outside housing | External detector | N/A | — |
| 4.1.10 | All zones multi-shot; swinger shutdown maximum | Firmware configurable | ⚠️ | Firmware must default to multi-shot; swinger shutdown must be configurable up to maximum per zone |
| 4.1.11 | Anti-masking / anti-cloaking recommended for retail and commercial | External detector | N/A | Panel accepts alarm input from any detector type |

### A3. Equipment — Hardwired (§5.1)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 5.1.1 | Reference SANS 2220-1-7:2006 & SANS 10142-1-2021 for wiring | Installation standard | N/A | Installer compliance |
| 5.1.2 | Solid copper / stranded copper wiring; no CCA cable | Installer field wiring | N/A | Installer compliance |
| 5.1.3 | Wiring of detectors may not use a common negative | Board architecture: separate return paths per zone | ✅ | EOL zone inputs use independent return paths |
| 5.1.5 | Detection system monitored for fault, trouble, status; display fault during arming | Firmware responsibility; status LEDs and LCD present on SH001 | ⚠️ | Firmware must display zone/tamper faults during arming sequence |
| 5.1.6 | Zone combinations per spec (magnetic contacts, IR beams, PIR/MW, audio, shock, anti-tamper, EOL resistor) | Zone inputs accept any dry-contact / EOL wiring | ✅ | 10 kΩ pull-up, 4.7 kΩ EOL, +10 kΩ alarm topology confirmed in `adc-eol-detection.md` |
| 5.1.7 | All joints soldered and insulated, or in screw-terminal junction box | PCB: factory soldered; field terminals use screw connectors | ✅ | — |
| 5.1.9 | Cables in control unit terminated in enclosure with solder, ferrules, or strip connectors; colour coded | PCB uses labelled screw terminals / JST connectors; J5 field connector | ✅ | Labelling must be confirmed on final silkscreen |
| 5.1.10 | All zones supervised; EOL or DEOL at detector | ADC-based DEOL detection implemented | ✅ | See `adc-eol-detection.md`: Short ~0 V, Normal ~1 V (4.7 kΩ EOL), Alarm ~2 V, Open ~3.3 V |
| 5.1.11 | Cables protected from physical damage; external wiring in conduit | Installation requirement | N/A | — |

### A4. Equipment — Power Supply (§5.2)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 5.2.1 | Mains transformer per electrical and manufacturer specs; design per system capacity | 24 V DC adapter → AP63357 (5 V) → TLV62080 (3.3 V) | ✅ | Adapter must be ≥ 1.5 A @ 24 V; see `power-circuits.md` |
| 5.2.2 | All transformers fused and surge protected | External 24 V adapter responsibility; board has UVLO on EN pin | ⚠️ | Ensure installer uses fused / surge-protected 24 V adapter; add advisory to install guide |
| 5.2.3 | Control panel must provide low battery cut-off ≥ 10.2 V (exclusive of wireless) | UVLO set at ~12 V enable / ~11 V disable on AP63357 via RUV1/RUV2 divider | ✅ | UVLO threshold is ≥ 10.2 V; set at 11–12 V for 3S margin |
| 5.2.5 | Liquid electrolyte / flooded car batteries not permitted | Design uses 3S Li-ion or 4S LiFePO₄ with BMS | ✅ | — |
| 5.2.6 | Same-type batteries; switched over using relay | Battery chemistry and BMS selection by installer; schematic to include relay or load-switch for battery changeover | ⚠️ | Dedicated power-path / charger circuit not yet in schematic; required before production |
| 5.2.7 | Solar / inverter-connected systems: SANS 10142/1/2 | — | N/A | Not targeted |
| 5.2.8 | Lithium-Ion cable diameters: ≤ 3 m → 1 mm core; > 10 m → 1.5 mm | Installation requirement for battery cabling | N/A | Installer compliance |
| 5.2.9 | Mains failure or low-battery signal to central station | ESP32-C3 MQTT reporting; `power-budget-and-runtime.md` §7 | ⚠️ | Firmware must send mains-fail and low-battery events to MQTT broker / monitoring station |
| 5.2.10 | Cable from transformer to panel: min 0.5 mm² (Cabtyre) | Installation requirement | N/A | — |
| 5.2.11 | Transformer correctly earthed | Installation requirement | N/A | — |

### A5. Equipment — Audible Sounders (§5.3)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 5.3.1 | Sounders capable of sounding for ≥ 3 minutes; comply with Municipal Regulations | Siren output: 1 A @ 12 V, firmware-controlled duty pattern (2 min on / 2 min off in power budget) | ⚠️ | Firmware must guarantee ≥ 3-minute continuous sounding before cut-off; Municipal Regulation timer configurable |
| 5.3.2 | All sounders audible unless customer agrees in writing | External sounder | N/A | Installer / sounder selection |
| 5.3.3 | External sounders: cables monitored for tamper by control equipment | Tamper zone on siren loop | ⚠️ | Firmware must supervise siren wiring for open/short condition |

### A6. Equipment — Wireless & IoT (§5.4, §5.6)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 5.4.1 | Wireless system on ICASA-approved frequency | ESP32-C3 operates on 2.4 GHz (WiFi 802.11b/g/n) — ICASA type-approved modules | ✅ | Confirm ESP32-C3 module has ICASA type approval certificate |
| 5.4.2 | Wireless detectors must include battery saving | External wireless detectors | N/A | — |
| 5.4.6 | All wireless systems must report: supervision, low battery, tamper | ESP32-C3 MQTT; slave modules report via RS485 | ⚠️ | Firmware must map supervision heartbeat, low-battery, and tamper events to MQTT topics |
| 5.6.1 | IoT: same principles as hardwired and wireless | RS485 expansion + WiFi follows hybrid model | ✅ | — |
| 5.6.2 | Wireless receivers/repeaters within protected area, covered by supervised wireless detector | — | N/A | IoT hub placement is installer responsibility |
| 5.6.3 | IoT wireless on ICASA-approved frequency | ESP32-C3: 2.4 GHz | ✅ | See 5.4.1 |
| 5.6.7 | Secondary communication means other than internet for central station | ESP32-C3 is WiFi/IP only; no cellular/RF on SH001 v1 | ❌ | **Action:** Add secondary communication path (GSM/LTE module or VHF/UHF radio) for commercial/high-risk sites; or document as system-level solution with external communicator |
| 5.6.8 | Secondary means to control hub (keypad, key fob, Bluetooth) other than smartphone app | RS485 keypad expansion bus available | ⚠️ | Keypad slave module must be implemented and documented |

### A7. Operational Requirements — Dual Communication (§6)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 6.1.1 | Dual communication compulsory; if not accepted, certificate noted non-compliant | ESP32-C3 WiFi (single path) | ❌ | **Critical:** Add second communication path for compliant installations. Low-risk: single device with SIM + fibre acceptable (§6.1.2). High-risk: two separate devices (§6.1.3) |
| 6.1.2 | Low-risk: single device combining SIM + fibre (router backup battery = alarm battery) | Not currently implemented | ❌ | **Action:** Integrate GSM/LTE module (e.g., SIM7670 or SIM800) onto SH001 or as expansion slave |
| 5.1.3 | High-risk / commercial: two separate communication devices | — | ❌ | **Action:** High-risk sites require external dual communicator; document system-level topology |

### A8. System Components — Control Equipment (§7.1)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 7.1.1 | Control equipment microprocessor controlled, keypad or App operated | STM32 (master) + ESP32-C3 (IoT / App) | ✅ | — |
| 7.1.2 | Remote control permissible per 7.2.1.5 and 7.2.1.6 | ESP32-C3 MQTT / mobile app | ⚠️ | App must be encrypted and linked to specific user (see §7.2.2) |
| 7.1.3 | Control equipment stores last 500 events | EEPROM present on schematic; firmware event log | ⚠️ | Firmware must implement 500-event circular log; EEPROM must be sized accordingly |
| 7.1.4 | All equipment installed to manufacturer's specifications | — | ✅ | — |

### A9. System Components — Keypad (§7.2.1)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 7.2.1.1 | Keypad shall have internal sounder | LCD + buzzer on master board | ✅ | Confirm buzzer is present in schematic |
| 7.2.1.2 | Digital keypads: data transfer technology type | RS485 to keypad slave | ✅ | — |
| 7.2.1.3 | Keypad integral to enclosure: in protected area; not vulnerable to tampering | Enclosure design and placement | ⚠️ | Enclosure and tamper protection to be specified |
| 7.2.1.5 | All remote arming encrypted | ESP32-C3 WiFi / MQTT | ⚠️ | Must use TLS/MQTTS; document encryption policy |
| 7.2.1.6 | Commercial: remote arming only permissible with unique user ID code verification in cloud | — | ⚠️ | Firmware / cloud backend requirement |
| 7.2.1.8 | Disarming entry delay ≤ 30 s | Firmware configurable | ⚠️ | Verify firmware default and enforce maximum |
| 7.2.1.10 | Control equipment indicates individual zone in alarm on disarming | LCD display available; firmware responsibility | ⚠️ | Firmware must show zone-by-zone alarm history on disarm |
| 7.2.1.11 | No bypassed zones shown on keypad when armed | Firmware responsibility | ⚠️ | — |

### A10. System Components — App (§7.2.2)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 7.2.2.1 | App linked to specific user; open/close per user stored in event log | ESP32-C3 MQTT backend | ⚠️ | Backend user management required |
| 7.2.2.2 | App authenticates via IMEI to cloud on each connection | — | ⚠️ | Backend requirement |
| 7.2.2.3 | Zone bypass via app must appear in event log | Firmware + backend | ⚠️ | — |
| 7.2.2.4 | Event log stored minimum 12 months; date/time stamped; tamper proof | Cloud / backend requirement | 🔲 | Specify backend storage policy |
| 7.2.2.5 | App always runs in background; push notifications | — | 🔲 | Mobile app development requirement |
| 7.2.2.6 | App shows zones in alarm state on opening before disarm | — | ⚠️ | — |
| 7.2.2.7 | Separate installer vs. end-user app rights | — | ⚠️ | Role-based access control required in backend |

### A11. Signalling Equipment (§8)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 8.1.1 | 2G/3G not recommended; client must be informed of sunset risk | No 2G/3G in v1 (WiFi only) | ✅ | If LTE module is added, use Cat-M1/NB-IoT |
| 8.1.2 | Dual communication path to central station (see §6 above) | WiFi only | ❌ | See §6 action items |
| 8.1.4 | Minimum: burglary and panic monitored separately | Firmware zone types | ⚠️ | Panic zone must be configurable as 24-hour, silent or audible |
| 8.1.5 | Communication equipment ICASA approved | ESP32-C3 module | ✅ | Verify type approval certificate |
| 8.1.7 | No pre-paid SIM cards permitted | No SIM in v1; future GSM module | ⚠️ | When GSM added: SIM must be contract/post-paid |
| 8.1.9 | Communication cable not part of main wiring harness; protected from tampering; below ceiling | Installation requirement | N/A | — |

### A12. Wireless Systems (§9)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| 9.2 | Low battery: visible by zone at keypad and/or offsite monitoring; device ID available | RS485 slave supervisory polls | ⚠️ | Firmware must report slave low-battery via MQTT with zone ID |
| 9.3.1 | Wireless device tampers raise immediate tamper events | RS485 slave tamper monitoring | ⚠️ | Tamper events must be flagged in firmware and transmitted |
| 9.4.1 | All wireless systems report: supervision, low battery, tamper | — | ⚠️ | See §5.4.6 |
| 9.4.4 | All devices bi-directional (commercial and high-risk residential) | RS485 is full-duplex capable (half-duplex wired); SP3485EN | ✅ | — |
| 9.5 | RF jamming management: system detects and reports jamming | ESP32-C3 WiFi; WiFi jamming detection possible in firmware | ⚠️ | Implement WiFi signal loss / jamming detection; report to monitoring |

### A13. Operational Procedures (§10–13)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| §10 | Practical demonstration on installation; operating manual available | Install guide required | ⚠️ | Produce SH001 installer and user manual |
| §11 | Alarm company maintains accurate records per installation | Installer CRM responsibility | N/A | — |
| §13.1 | SAIDSA Certificate of Compliance issued on installation | Installer responsibility | N/A | SH001 hardware must support CoC data (site address, system description) |

---

## Part B — DPW F.P.O. 9E (September 1995)

> Primary applicable section for SH001: **S330 — Alarm Escape Lock Monitor Panel**.  
> Sections S100–S320 are rated N/A for the panel board itself; they apply when SH001 is integrated as the supervising control unit for an F.P.O. 9E compliant access control / lock system.

### B1. Card Readers (S100–S103)

| Clause | Requirement | SH001 Design | Status |
|--------|-------------|--------------|--------|
| S101 | Single off-line card reader: solid-state, LED status, buzzer, RS232 port, ≥300-card memory, tamper-proof housing | Not a card reader product | N/A |
| S102 | Multi-reader off-line system: RS232 network, 300-card total | Not applicable | N/A |
| S103 | On-line multi-reader: RS232/422, ≥200 buffered transactions, off-line fallback | Not applicable | N/A |

### B2. Card Reader Mounting (S110–S112)

| Clause | Requirement | SH001 Design | Status |
|--------|-------------|--------------|--------|
| S111 | Surface mounting: tamper-proof fixings, max 1200 mm AFF | Installation of external card reader | N/A |
| S112 | Flush mounting: purpose-made box, conduit entry, max 1200 mm AFF | Installation of external card reader | N/A |

### B3. Power Supplies for Card Readers (S120–S121)

| Clause | Requirement | SH001 Design | Status |
|--------|-------------|--------------|--------|
| S121 | Card reader power: 230 V / 50 Hz single phase; secure-side placement | Not a card reader PSU | N/A |

### B4. Security Cards (S200–S202)

| Clause | Requirement | SH001 Design | Status |
|--------|-------------|--------------|--------|
| S201 | Pre-programmed passive cards; clip assembly; destroy-on-open; photo laminate option | Not a card product | N/A |
| S202 | User-programmable cards; supplier provides coding equipment and training | Not a card product | N/A |

### B5. Electromechanical / Electronic Security Locks (S300)

| Clause | Requirement | SH001 Design | Status |
|--------|-------------|--------------|--------|
| S300 | Alarm escape locks, time-delay locks, monitored mortise locks; PIN-tumbler cylinders; electromagnets; foil wiring | SH001 monitors lock status inputs via digital zone inputs; does not contain a mechanical lock | N/A (Panel supervisory role) |
| S301 | Electrically operated striking plates: 24 V supply, secure-side transformer ≤ 10 m from plate, 4 mm² PVC conductors | SH001 can switch 24 V output to striking plates via output relays | ⚠️ | Output relay rating and wiring spec for striking plate loads to be confirmed in schematic |
| S302 | Monitored striking plates: microswitches monitoring bolt position and jaw release, tamper-proof, clearly marked | Lock status inputs via zone bus | ✅ | Digital zone inputs (5 V logic with EOL) can monitor microswitch outputs |
| S310 | Push buttons: secure side, 1400 mm AFF, screw-terminal, silver/gold contacts, long life | External push buttons connect to digital inputs | ✅ | DIGITAL_IN.kicad_sch accepts push button inputs |
| S320 | Wiring loops: flexible steel tubing, 65 mm end box, no joints in loop | Installation requirement | N/A | — |

### B6. Alarm Escape Lock Monitor Panel (S330) — Primary Compliance Section

#### B6.1 General Panel Construction (S330.1)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| S330.1 | Metal wall-mounted cabinet; anodized aluminium modular construction; faceplates flush-mounted | SH001 PCB requires enclosure design | ⚠️ | Enclosure specification not yet finalised; must be metal, wall-mountable, modular |
| S330.1 | At least 25% spare capacity for additional lock modules | Expansion bus supports up to 8 slave modules | ✅ | 8-slot RS485 bus provides ample expansion |
| S330.1 | Faceplates on metal hinges; wiring in spiral PVC harness; doors open ≥ 150° | Enclosure design requirement | ⚠️ | Specify in enclosure drawing |
| S330.1 | Different function types in separate compartments; heat-generating equipment ventilated | PCB layout separates power, MCU, and I/O sections; enclosure needs ventilation openings | ⚠️ | Add ventilation to enclosure design |
| S330.1 | Batteries and charger in separate cubicle; charger at top, batteries at bottom | Battery enclosure not yet designed | ⚠️ | Design battery sub-enclosure |
| S330.1 | Power cord: heavy duty 3-core PVC; cord clamp at bottom of panel | AC inlet design | ⚠️ | Specify cord entry and strain relief |
| S330.1 | Wiring terminals at top of panel; clearly marked | Schematic terminal labels present | ✅ | Confirm silkscreen labels match terminal function |
| S330.1 | All equipment suitably labelled | PCB silkscreen labels | ⚠️ | Final silkscreen review required |
| S330.1 | Panels locked with "DZUS" or screwdriver catches; no self-tapping screws / dome nuts | Enclosure design | ⚠️ | Specify approved fastener type |
| S330.1 | All PCBs modular plug-in type; gold-plated contacts | PCB: surface mount; edge connectors where applicable | ⚠️ | Modular plug-in format for lock monitor daughterboards to be confirmed |
| S330.1 | 20 mm conduit entry provision per outgoing monitor circuit | Enclosure design | ⚠️ | Include knock-outs in enclosure spec |

#### B6.2 Power Supply Unit (S330.2)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| S330.2 | Accept 230 V / 50 Hz AC; charge sealed lead-acid batteries; uninterrupted power for 72 hours | SH001 targets 24 V DC in (adapter); Li-ion / LiFePO₄ battery; 24 h target per `power-budget-and-runtime.md` | ⚠️ | **Critical gap:** F.P.O. 9E requires 72-hour battery backup. Current design targets 24 hours (§6 of power budget). Increase battery capacity or escalate to customer — sealed lead-acid format may be specified by DPW sites |
| S330.2 | Charger delivers full current then tapers to trickle; prevents "memory" effect; voltage/thyristor controlled cycling | Charger IC not yet specified in schematic | ❌ | **Action:** Select and integrate a suitable charger IC (e.g., CN3791 for Li-ion, or DW01A-class for LiFePO₄). Battery charge profile must match chemistry; no memory in Li-ion/LiFePO₄ |
| S330.2 | Monitor circuits ≤ 50 V DC | 24 V system | ✅ | — |
| S330.2 | Automatic revert to battery on mains loss; auto-revert to mains on restoration; no manual reset | Firmware §7 in `power-budget-and-runtime.md`; power-path switchover | ❌ | **Action:** Implement automatic power-path switchover (e.g., load-switch IC or ideal diode controller). Mains-loss detection must be firmware-visible |
| S330.2 | Signal generated when operating on battery only (mains loss) | Firmware event | ⚠️ | Firmware + MQTT reporting required; mains detection pin needed on schematic |
| S330.2 | Signal generated when battery < 85% nominal voltage | Firmware ADC battery voltage monitor | ⚠️ | Add battery voltage sense divider to schematic if not already present; firmware threshold at 85% |
| S330.2 | Overvoltage protection against lightning / surges on mains | MLV surge protection on VCOM; external adapter provides isolation | ✅ | Verify mains-side surge protection is specified for site adapter |
| S330.2 | RFI filtering on mains supply and outgoing monitor wiring | PCB decoupling; expansion bus bias resistors and TVS | ⚠️ | Confirm conducted EMI filtering on 24 V DC input and outgoing field wiring |

#### B6.3 Main Panel Module (S330.3)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| S330.3 | Mains circuit breaker or withdrawable fuse | External at distribution board; panel fuse | ⚠️ | Specify fuse holder on SH001 for 24 V DC input |
| S330.3 | Mains "On" — green LED | STATUS_LED schematic; 6× LEDs available | ✅ | Assign one green LED to "Mains On" in firmware |
| S330.3 | Power supply charger healthy — green LED | LED assignment | ✅ | Assign one green LED to "Charger OK" |
| S330.3 | Power supply DC output — green LED | LED assignment | ✅ | Assign one green LED to "DC Out OK" |
| S330.3 | Battery below 85% nominal — amber LED + buzzer | LED + buzzer | ⚠️ | Assign amber LED; confirm buzzer is on schematic |
| S330.3 | Mains failure — red LED + buzzer | LED assignment | ✅ | Assign red LED to "Mains Fail" |
| S330.3 | Power supply output fuse (in-line before battery and DC output LED) | Fuse on output rail | ⚠️ | Add withdrawable fuse holder between power supply and output distribution |
| S330.3 | Lamp test button | Firmware / button input | ⚠️ | Add dedicated lamp test button input or use existing key input |
| S330.3 | Alarm accept button (silences buzzer; LEDs remain until condition clears) | Firmware button | ⚠️ | Implement in firmware: accept silences buzzer, LED stays latched |
| S330.3 | Key switch to isolate all modules during service | Digital input / relay | ⚠️ | Add key-switch input to schematic; firmware must inhibit all zone monitoring when key is in service position |

#### B6.4 Lock Monitor Modules (S330.4)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| S330.4 | Lock monitor module per outgoing lock circuit; monitors emergency escape lock (normally closed, wiring breaks trigger alarm) | Zone inputs monitor lock status via EOL closed circuit | ✅ | Closed-circuit monitoring with EOL confirmed in `adc-eol-detection.md` |
| S330.4 | Lock main alarm (emergency escape used) — red LED + buzzer | LED + buzzer | ⚠️ | Assign red LED per lock zone; buzzer response |
| S330.4 | Lock opened by key — yellow LED + buzzer | LED assignment | ⚠️ | Zone-level LED assignment; may require expansion slave LEDs |
| S330.4 | Door closed (latched) — amber LED | LED assignment | ⚠️ | — |
| S330.4 | Isolation switch per lock circuit | Zone isolation via firmware / keypad | ⚠️ | Firmware zone bypass must be per-zone and logged |
| S330.4 | Isolation indication — red LED | LED assignment | ⚠️ | — |
| S330.4 | Terminals: clearly marked, grouped pairs, accept 1 mm² wiring | Screw terminals on schematic | ✅ | — |
| S330.4 | Flat multi-wire cable between lock modules and panel, press-in edge connectors, replaceable modules | RS485 slave modules | ⚠️ | Slave modules must be plug-in replaceable; connector type to be specified |

#### B6.5 Components (S330.5)

| Clause | Requirement | SH001 Design | Status | Notes / Actions |
|--------|-------------|--------------|--------|-----------------|
| S330.5 | Solid-state components throughout; avoid relays; commercially available ICs on plug-in IC bases; no incandescent lamps | STM32 + ESP32-C3 + solid-state design; all LEDs | ✅ | No relays or incandescent indicators in MCU/control section |

---

## Part C — Cross-Standard Observations

| Topic | Bylaw 5 Requirement | F.P.O. 9E Requirement | Gap / Conflict |
|-------|--------------------|-----------------------|----------------|
| **Battery backup** | Mains failure signal; low-battery signal; BMS required | 72-hour UPS; sealed lead-acid implied | **Bylaw 5:** technology-neutral; LiFePO₄ acceptable. **F.P.O. 9E §S330.2:** 72 hours vs. SH001 current 24-hour target. Increase battery or obtain customer waiver for DPW sites |
| **Dual communication** | Compulsory (§6); low-risk: single device with SIM+fibre; high-risk: two separate devices | S330 does not specify digital reporting (1995 standard) | Bylaw 5 is the controlling requirement; F.P.O. 9E is silent. **Action:** Add GSM/LTE path |
| **Audible alarm levels** | S330.2 defines alarm buzzers at panel | Bylaw 5 §5.3.1: sounder ≥ 3 minutes | Both standards require audible indicators; siren output on SH001 covers field sounder; panel buzzer covers S330 requirement |
| **Zone supervision (EOL)** | DEOL / EOL mandatory for all zones (§5.1.10) | S330.4 requires normally closed monitoring | Consistent. SH001 ADC EOL architecture (4.7 kΩ / 10 kΩ) satisfies both |
| **Tamper protection** | Housing tamper 24-hour zone mandatory (§4.1.1) | S330.4 tamper-proof microswitch mounting | Consistent. SH001 zone input can be assigned tamper |

---

## Part D — Action Item Summary

| Priority | Item | Standard Clause | Owner |
|----------|------|-----------------|-------|
| 🔴 **Critical** | Add second communication path (GSM/LTE module or external dual communicator) | Bylaw 5 §6.1, §8 | Hardware / System Design |
| 🔴 **Critical** | Design and integrate charger IC for battery (Li-ion or LiFePO₄ profile) | F.P.O. 9E S330.2; Bylaw 5 §5.2.6 | Hardware |
| 🔴 **Critical** | Implement automatic power-path switchover (mains ↔ battery); no manual reset required | F.P.O. 9E S330.2 | Hardware |
| 🔴 **Critical** | Increase battery backup from 24 h to 72 h for DPW F.P.O. 9E sites | F.P.O. 9E S330.2 | Hardware / System Design |
| 🟠 **High** | Add mains-presence detection pin to schematic (firmware mains-fail signal) | Bylaw 5 §5.2.9; F.P.O. 9E S330.2 | Hardware |
| 🟠 **High** | Add battery voltage sense divider to schematic | F.P.O. 9E S330.2; Bylaw 5 §5.2.9 | Hardware |
| 🟠 **High** | Specify metal enclosure: wall-mount, ventilated, DZUS fasteners, 20 mm conduit knockouts, cord clamp | F.P.O. 9E S330.1 | Mechanical |
| 🟠 **High** | Add key-switch input for service isolation of all modules | F.P.O. 9E S330.3 | Hardware |
| 🟠 **High** | Assign LED functions per S330.3 (mains on / charger OK / DC out / low battery / mains fail) and confirm buzzer in schematic | F.P.O. 9E S330.3 | Hardware / Firmware |
| 🟡 **Medium** | Firmware: 500-event circular log in EEPROM | Bylaw 5 §7.1.3 | Firmware |
| 🟡 **Medium** | Firmware: per-zone swinger shutdown configurable; default multi-shot | Bylaw 5 §4.1.10 | Firmware |
| 🟡 **Medium** | Firmware: siren run ≥ 3 minutes; supervisory monitoring of siren wiring | Bylaw 5 §5.3.1, §5.3.3 | Firmware |
| 🟡 **Medium** | Firmware: display individual zone alarm status on disarm; show bypassed zones | Bylaw 5 §7.2.1.10, §7.2.1.11 | Firmware |
| 🟡 **Medium** | Firmware: panic zone as 24-hour; mains-fail, low-battery, tamper events to MQTT | Bylaw 5 §8.1.4, §5.2.9 | Firmware |
| 🟡 **Medium** | Backend / App: TLS/MQTTS encryption; per-user event log; 12-month log retention; role-based access (installer vs. user) | Bylaw 5 §7.2.1.5, §7.2.2 | Software / Cloud |
| 🟡 **Medium** | Confirm ESP32-C3 module has ICASA type approval certificate | Bylaw 5 §5.4.1, §8.1.5 | Compliance |
| 🟢 **Low** | Produce SH001 installer guide and user manual; include CoC data fields | Bylaw 5 §10; §13 | Documentation |
| 🟢 **Low** | Final silkscreen review: all terminals, LEDs, and connectors labelled per function | F.P.O. 9E S330.1 | Hardware |
| 🟢 **Low** | Specify contract/post-paid SIM when GSM module is added | Bylaw 5 §8.1.7 | Procurement |

---

## Part E — Reference Documents (SH001 Project)

| Document | Location |
|----------|----------|
| Power circuits (rails, regulators, UVLO) | `Documents/power-circuits.md` |
| Power budget and battery runtime | `Documents/power-budget-and-runtime.md` |
| ADC / EOL zone detection | `Documents/adc-eol-detection.md` |
| Expansion port (RS485, VCOM, protection) | `Documents/expansion-port-features.md` |
| SAIDSA By-Law No. 5 (2023) | `Documents/Bylaw5-2023.pdf` |
| F.P.O. 9E Security Equipment Spec (1995) | `Documents/fpo9e.pdf` |

---

*Document generated from full review of SAIDSA By-Law No. 5 (August 2023, v1.7) and DPW F.P.O. 9E (September 1995) against SH001 v1 hardware schematics and design documentation. Update this document after each schematic revision.*
