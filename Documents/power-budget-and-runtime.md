# Power budget and battery runtime (SH001)

This document consolidates **system power** when the master, **eight expansion slaves**, and **field loads** are supplied from a common **24 V-class** feed (adapter on `+VSYS` / expansion `VCOM`). It includes **order-of-magnitude** **battery runtime** for **3S Li-ion** and for a **7 Ah LiFePO₄** (“12 V”) pack, **duty-cycled** **slave** **sleep**, a **§6** **24 h** **battery** **target**, and **§7** **mains** vs **battery** **detection** / **firmware** **policy**. Figures are planning values: replace **typical** assumptions with measured data after bring-up.

**Related:** [Power circuits](./power-circuits.md) (rails and regulators), [Expansion port](./expansion-port-features.md) (`VCOM` fuse and PTC).

---

## Architecture assumptions

| Item | Assumption |
|------|------------|
| **Mains path** | **24 V DC** nominal adapter (panel / installer supply) feeding `+VSYS` after protection |
| **Battery** | **3S** Li-ion **or** sealed **LiFePO₄** block (usually **4S**, **~12.8 V** nominal, e.g. **7 Ah**); **BMS** and **charger profile** must match **chemistry** |
| **Expansion** | Up to **eight** slave modules on RS485 + **`VCOM`** (same potential as `+VSYS` post-protection, not necessarily exactly 24 V on battery) |
| **Siren** | **1 A max @ 12 V**, software pattern **~2 min on / 2 min off** while armed → **~50 %** duty **average** when active |
| **ESP32 (master)** | **MQTT status ~15 s**; **fault** reporting in **~30 s** windows; **light sleep** between — **moderate** average **Wi‑Fi** current |
| **LEDs** | **six** indicators **~1 mA** each on **+3V3** |
| **Zone inputs** | **≤ 1 mA** per **EOL-style** zone (see [ADC / EOL](./adc-eol-detection.md)) |
| **PIR (12 V VEXT)** | **~10–100 µA** standby; **~1 mA** **active** while **output** **held**; **mask** / **pulse** length **10–60 s** (firmware‑adjustable) |
| **Slaves** | No **EEPROM**; each **STM32-class + RS485 + one zone** — see **§2.2** for **sleep / poll / alarm** behavior |
| **Slave power policy** | **Default: deep sleep.** Master **periodically polls** each slave for **zone status** (RS485); slave **wakes**, responds, **sleeps**. **Zone alarm**: slave **wakes**, enters **light sleep** (or **stop** + fast **poll**), **monitors until clear**, updates **registers / status** for the next master query. |

**Not yet in schematic:** dedicated **charger** and **power-path** — runtime below is **battery-only** (no charging contribution). Revisit totals when **charge current** and **adapter budget** are fixed.

**§3** “always‑awake” **8×** slave **~1.9 W** is a **stress** figure; **system** **typical** **~5.1 W** **no** **siren** uses **realistic** **PIR** **µA** **(see** **§1)**. **§6** (**24 h** target) assumes **§2.2** (**sleeping** slaves, **µA–low mA** average) unless stated otherwise. **§7** defines **firmware** / **hardware** behavior when **external DC** is **removed** vs **restored**.

---

## 1. Master — DC loads (before conversion losses)

| Block | Rail | I typ | I peak | P typ (W) | P peak (W) |
|-------|------|-------|--------|-------------|------------|
| PIR on **12 V VEXT** (typ. detector module) | 12 V | **10–100 µA** | **~1 mA** (during **held** alarm **window**) | **~0.12–1.2 mW** | **~12 mW** |
| **Siren** (50 % duty when sounding) | 12 V | 500 mA avg | 1000 mA | **6.0** avg | **12.0** |
| **5 V VEXT** (fused **750 mA**) | 5 V | 400 mA | 750 mA | 2.0 | 3.75 |
| **PGM** (fused **100 mA**) | 5 V | 30 mA | 100 mA | 0.15 | 0.5 |
| **ADC zones** (e.g. **8 × 1 mA** on master) | 5 V | 8 mA | 8 mA | 0.04 | 0.04 |
| **+3V3 rail** — STM32, **ESP32** (avg), RS485, **6× LED**, LCD/OLED, EEPROM | 3.3 V | **130 mA** | **450 mA** | **0.43** | **~1.5** |

**Notes**

- **ESP32** average depends strongly on **keep-alive vs. full sleep** and **MQTT** cadence; **130 mA** total on **3V3** is a **planning middle ground**; **peak** during TX must not **brown out** the **TLV62080** / **5 V** source — design **≥ 0.5 A** capability on **+3V3** bursts.
- **Siren** row uses **average** current **500 mA** for energy math when cycling **1 A** at **50 %** duty.
- **PIR:** Standby is **µA**-class on **12 V**; **active** **~1 mA** for **10–60 s** per **trigger** (configurable). **Average** PIR power is **trigger‑rate** dependent (\(\bar{P}_\text{PIR} \approx 12\,\text{V} \times 1\,\text{mA} \times\) **fraction of time in active window**), usually **negligible** vs **MCU**, **radio**, and **siren**. Earlier **~50 mA** PIR estimates were **over‑pessimistic** for **typical** detectors.

---

## 2. Eight expansion slaves (aggregate)

### 2.1 All slaves awake (stress / commissioning)

Per slave (planning):

| Block | Rail | I typ |
|-------|------|-------|
| MCU | 3.3 V | 40 mA |
| RS485 transceiver + bias | 3.3 V | 15 mA |
| One zone input | 5 V | 1 mA |

**DC power per slave (output side):**  
\(P_\text{slave} \approx 3.3\,\text{V}\times 0.055\,\text{A} + 5\,\text{V}\times 0.001\,\text{A} \approx 0.19\,\text{W}\).

**Eight slaves:** **~1.5 W** electrical load at their **local regulators’ output** — used in **§3** for **adapter** and **peak bus** budgeting.

### 2.2 Sleep, periodic poll, and latched zone (target product)

**Behavior**

1. **Idle:** Slaves in **deep sleep** (**STOP** / **STANDBY** class); **wake** on **USART** / **address match** / **RTC** (implementation‑specific).
2. **Supervisory poll:** Master **round‑robins** slaves on **RS485**. Each slave **wakes**, returns **zone / tamper** state, returns to **deep sleep** unless **latched** in alarm processing.
3. **Zone triggered:** Slave **wakes**, stays in **light sleep** or **periodic** run: **monitor until cleared**, **update registers** for the **next** master read. Power is **higher** than idle sleep but **bounded** by how long zones stay active.

**Average current model (one slave, 3V3 domain)**

Let \(T\) = poll period, \(t_w\) = **active** window per poll, \(I_\text{act}\) = current in window, \(I_\text{sleep}\) = sleep + regulator **IQ**.

\[
\bar{I}_\text{slave} \approx I_\text{sleep} + \frac{t_w}{T}\, I_\text{act}
\]

**Illustrative numbers** (replace with measurement):  
\(I_\text{sleep}=50\,\mu\text{A}\), \(t_w=8\,\text{ms}\), \(T=500\,\text{ms}\), \(I_\text{act}=45\,\text{mA}\):

\[
\bar{I} \approx 50\,\mu\text{A} + \frac{8}{500}\times 45\,\text{mA} \approx \mathbf{0.77\ mA}
\]

**Eight slaves**, **non‑overlapping** polls: **~6 mA** @ **3.3 V** ⇒ **~20 mW**. At **`VCOM`** with \(\eta_\text{mod}\approx0.82\): **~0.2 W** from **`+VSYS`** — **much** less than **§2.1** **~1.9 W**.

**Latched‑alarm** duty: if one slave holds **~5 mA** for **hours**, add **~17 mW** on **3V3** — **not** negligible for **24 h**; account for **worst** concurrent **alarm** count.

**Firmware / hardware levers**

- **Longer** \(T\) on **battery** if **response time** spec allows.
- **Shorter** \(t_w\): **baud** rate, **minimal** **ON** time for **RS485** / **ADC**.
- **Gate** **RS485** **DE**, choose **low‑Iq** **buck**, **shutdown** modes on **PHY** where the **bus** allows.
- **Zone‑latched** loop: **RTC** + **STOP** between **samples** instead of **full‑speed** **run**.

---

## 3. Referencing everything to the 24 V / `+VSYS` feed

Slaves are fed from **`VCOM`** (see expansion port doc). Each module typically has a **buck** from **`VCOM`** to **3V3 / 5V**. To combine with the master, refer slave load to the **bus**:

- Assume **small-module buck** \(\eta_\text{mod} \approx 0.82\) from **`VCOM`**.
- **Input power (8 slaves):** \(P_\text{VCOM,slaves} \approx 8 \times 0.19 / 0.82 \approx \mathbf{1.9\ W}\).

**Master** rails are created on-board (e.g. **12 V** and **5 V** bucks from **`+VSYS`**, **3V3** from **5 V**). Planning efficiencies:

| Stage | \(\eta\) (planning) |
|-------|---------------------|
| **+VSYS → 12 V** | 0.88 |
| **+VSYS → 5 V** | 0.88 |
| **5 V → 3 V3** (TLV62080-class) | 0.88 |

**Typical master (no siren — “standby / armed, siren idle”)**

- **12 V rail:** **PIR** **DC load** **~0.1–1.2 mW** standby + **short** **~12 mW** bursts (**1 mA** × **10–60 s** per **event**); **planning** **~0.05 W** on **12 V** (**PIR** + small **margin** for **other** **12 V** **VEXT**) → input from `+VSYS`: \(0.05 / 0.88 \approx \mathbf{0.06\ W}\).
- **5 V rail:** ~**550 mA** total (VEXT + PGM + ADC + **3V3** stage) → **~2.75 W** → input \(2.75 / 0.88 \approx \mathbf{3.13\ W}\).

**Master subtotal (no siren):** **~3.2 W** from `+VSYS`.

**System typical (no siren, eight slaves):**  
\(P_\text{sys,typ} \approx 3.2 + 1.9 \approx \mathbf{5.1\ W}\).

\[
I_{24,\text{typ}} \approx \frac{5.1\,\text{W}}{24\,\text{V}} \approx \mathbf{0.21\ A}
\]

**Siren active (50 % average duty, 1 A peak @ 12 V)**

- Extra **12 V** load **~6 W average** → \(6 / 0.88 \approx 6.8\,\text{W}\) from `+VSYS`.

\[
P_\text{sys,siren avg} \approx 3.2 + 6.8 + 1.9 \approx \mathbf{11.9\ W}
\qquad
I_{24} \approx \mathbf{0.50\ A}
\]

**Peak snapshot** (siren **on** + **5 V** near **750 mA** + **ESP32** TX + all slaves): plan **~18–22 W** at **`+VSYS`** → **~0.75–0.9 A @ 24 V** before **charger** or **expansion** headroom.

---

## 4. Adapter and PTC coordination

| Metric | Value |
|--------|--------|
| **Typical system (no siren)** | **~5.1 W** (**~0.21 A @ 24 V**) |
| **Alarm with siren cycling (avg)** | **~12 W** (**~0.50 A @ 24 V**) |
| **Peak/margin (short)** | Plan **~0.8–1.0 A @ 24 V** for **loads only** |

A **24 V / 1 A** adapter (**24 W**) is **tight** once **charging**, **cold temperature**, and **tolerance** are included. **Recommendation:** **24 V at ≥ 1.5 A** (**36 W**) for a **full master + 8 slaves + margin**, or **2 A** if **fast charge** or **large expansion** is expected.

**Expansion `VCOM`:** PTC **ASMD1206-200** — **hold ~2 A**; aggregate **module** draw must stay **below** trip under **normal** operation (slaves **~80 mA** each at **24 V** input side ≈ **0.64 A**, but **inrush** and **additional** modules need margin).

---

## 5. Battery energy and runtime

System power draw from the bus is unchanged (**§3**); only **stored energy (Wh)** and **voltage window** change runtime and **charger / buck** headroom.

### 5.1 Three‑series Li‑ion (**3S** **18650**)

**One series string (3S):** usable capacity ≈ **rated Ah of one cell** (e.g. **3000 mAh** cells → **3 Ah** string).

At **nominal 11.1 V**, nameplate **~33 Wh** (\(11.1 \times 3\,\text{Ah}\)). **Usable** energy depends on **BMS cutoff** and **temperature**; for planning use **~80–90 %** of nameplate unless you have **cycle** data:

| Cells | Nameplate (3 Ah, 3S) | Planning usable |
|-------|----------------------|-----------------|
| 3000 mAh | ~33 Wh | **~26–30 Wh** |
| 2500 mAh | ~28 Wh | **~22–25 Wh** |

**DC–DC** from **battery** (`~9.5–12.6 V`) to **12 V / 5 V** has similar or slightly **lower** efficiency than from **24 V** at low **SOC**. Use the same **order** for **first-order** runtime:

| Scenario | Pack power (approx.) | Runtime (30 Wh usable) | Runtime (25 Wh usable) |
|----------|----------------------|-------------------------|--------------------------|
| **Typical, no siren** | ~**5.5–6 W** | **~5.0–5.5 h** | **~4.2–4.5 h** |
| **Siren cycling (avg)** | ~**12–13 W** | **~2.3–2.5 h** | **~1.9–2.1 h** |

**Continuous siren (worst case)** roughly **doubles** average **12 V** contribution vs. **50 %** duty → runtime roughly **halves** vs. **cycling** line above.

### 5.2 Seven‑amp‑hour LiFePO₄ (**12 V** class)

Commercial **7 Ah** packs labeled **12 V** are almost always **LiFePO₄** in **4S** configuration (**~3.2 V/cell** nominal). Treat the datasheet/BMS for exact **endpoints**; planning figures below use common industry ballparks.

| Parameter | Typical planning range |
|-----------|-------------------------|
| **Nominal voltage** | **~12.8 V** (\(4 \times 3.2\,\text{V}\)) |
| **Nameplate energy** | \(12.8\,\text{V} \times 7\,\text{Ah} \approx \mathbf{90\ Wh}\) (often quoted **~89–94 Wh**) |
| **Usable energy** | **~80–90 %** of nameplate if **BMS** cuts before abuse → **~72–81 Wh** (use **~75 Wh** for mental math) |
| **Useful voltage window** | Roughly **~10.5–14.4 V** pack (depends on **BMS** / cell specs) — **flatter** than Li‑ion over most of the discharge |

**Runtime** (same **~5.5–6 W** typical / **~12–13 W** siren‑cycling average as **§5.1**; divide **usable Wh** by average **W** from **`+VSYS`**):

| Scenario | Usable **~75 Wh** | Usable **~65 Wh** (conservative) |
|----------|-------------------|----------------------------------|
| **Typical, no siren** | **~12.5–13.5 h** | **~11–11.5 h** |
| **Siren cycling (avg)** | **~5.8–6.3 h** | **~5–5.4 h** |

Roughly **~2.5×** the runtime of a **~30 Wh usable** **3S 18650 (3 Ah)** string under the **same** average load — mainly because **7 Ah × higher nominal V** gives **~3×** nameplate **Wh**, not because chemistry is “more efficient.”

**Design differences vs 3S Li‑ion**

1. **Charger:** LiFePO₄ needs a **LiFePO₄** profile (**CV** typically **~14.2–14.6 V** for **4S**, not **12.6 V** for 3S Li‑ion). Do **not** reuse a Li‑ion-only charger unless it is explicitly compatible.
2. **`+VSYS` range:** **Minimum** pack voltage may sit **higher** than a **discharged 3S Li‑ion** for much of the **runtime** (helpful for **12 V** loads); still verify **bucks** and any **12 V** regulation down to **BMS cutoff**.
3. **Mass / volume:** **7 Ah** prismatic/block packs are **larger and heavier** than **3× 18650**; mounting and **panel** space need planning.
4. **Benefit:** **Cycle life** and **thermal stability** are usually **better** than consumer Li‑ion for fixed alarm‑panel duty.

These numbers **exclude**:

- **Charging** while mains present,
- **Aging** and **high/low** temperature,
- **Quiescent** leakage and **BMS**,

and should be validated with **instrumented** **battery** **tests**.

---

## 6. Twenty‑four hour runtime (battery)

### 6.1 Energy budget (hard cap)

To run **24 h** on a **finite** pack:

\[
\bar{P}_\text{sys,allow} \le \frac{E_\text{usable}}{24\,\text{h}}
\]

| Usable pack energy | **Allowed average `+VSYS` power** |
|--------------------|-------------------------------------|
| **~30 Wh** (**3S** **~3 Ah** Li‑ion, planning usable) | **≤ ~1.25 W** |
| **~75 Wh** (**7 Ah** LiFePO₄, planning usable) | **≤ ~3.1 W** |

Anything above those averages **cannot** last **24 h** — you must **increase Wh**, **lower** \(\bar{P}\), or **accept** shorter **runtime**.

The **§3** figure **~5.1 W** (master **~3.2 W** + **awake** slaves **~1.9 W**) is still **~4×** the **30 Wh** / **24 h** allowance. **Sleeping slaves** (**§2.2**) recover **~1.7 W** of that gap; the **rest** must come from **master** policy and **loads** on **battery**.

### 6.2 What must shrink for **24 h** (typical priorities)

**Already aligned with your model**

- **Slaves** mostly **asleep**; **short** **RS485** **wakes** (**§2.2**) — **essential**.

**Master and peripherals (largest levers)**

1. **ESP32 on battery:** Prefer **longer** **MQTT** **period** (e.g. **60 s–15 min**) or **publish** only on **delta** / **alarm**; use **deep sleep** + **timer** between **status** (accept **slower** cloud **liveness**). **Wi‑Fi** dominates when not **sleeping**.
2. **STM32:** **Sleep** between **poll** **cycles**; **wake** on **UART** **DMA** **complete** or **tick**; keep **RS485** **DE** **inactive** when idle.
3. **12 V branch:** **PIR** is **µA** standby / **~1 mA** short **active** **(§1)** — already **small**; **gating** **other** **12 V** **VEXT** on **battery** is optional **margin**.
4. **Siren:** **1 A** **bursts** **destroy** a **1.25 W** average **budget** in **minutes** — for **24 h** on **small** **pack**, assume **mains** **loss** **annunciation** only, **piezo** **low** **duty**, or **accept** **<<24 h** when **siren** **cycles** **on battery**.
5. **5 V / UI:** **Dim** or **off** **LCD** **backlight**; **LEDs** already **low** (**1 mA**); **gate** **non‑essential** **VEXT** on **battery** if **installer** rules allow.

### 6.3 Order‑of‑magnitude “battery‑optimized” average

Illustrative **target** **stack** (no **siren**; **sleeping** **slaves** **§2.2**; **master** **aggressively** **managed** — **measure to validate**):

| Contributor | Order‑of‑magnitude \(\bar{P}\) at **`+VSYS`** |
|---------|---------------------------------------------|
| **8 slaves** (**§2.2** ex.) | **~0.2 W** |
| **Master** **12 V** (**PIR** **µA**/short **mA** **§1**) | **~0.05–0.15 W** |
| **Master** **5 V** + **3V3** (STM32 **sleeping** **between** **polls**, **ESP32** **rare** **MQTT**, **LCD** **minimal**) | **~0.8–1.5 W** |
| **Total** | **~1.1–1.9 W** |

- **~1.1–1.9 W** average → **~14–27 h** on **~30 Wh** usable; **~39–68 h** on **~75 Wh** usable.
- Reaching **24 h** on **30 Wh** requires **\(\bar{P}\lesssim1.25 W\)** → usually **stricter** **ESP32** **policy** or **smaller** **poll** **rate** (**PIR** is **no** **longer** **the** **limit**).
- **24 h** on **~75 Wh** is **credible** if **siren** stays **off** on **battery** and **MQTT** **cadence** **relaxes**; **margin** improves with **measured** **µA** **sleep**.

### 6.4 Validation workflow

1. **Bench** each **slave**: \(I_\text{sleep}\), \(t_w\), \(I_\text{act}\), **latched** **zone** **current**.
2. **Master** profile: **µC** **sleep** **fraction**, **ESP32** **average** **mA** @ **3V3** with **real** **firmware**.
3. **Integrate** at **`+VSYS`** with **coulomb** / **watt** **meter** over **≥1** **night**.

### 6.5 How many **audible siren** uses before **silent alarm** only?

**Goal:** After **mains** loss, spend a **limited** budget on the **loud** siren, then force **silent alarm** (MQTT, LEDs, logs, no or minimal siren) at **battery‑optimized** average power **P_silent** until **mains** returns or the pack is empty.

**Why not LaTeX in this file:** Markdown previews (GitHub, VS Code, Cursor, etc.) usually **do not** render `\[ … \]` math. Use **plain numbers** below; paste into a calculator or spreadsheet as-is.

#### Energy per siren “on” segment (planning)

At the **12 V** rail, one **on** time **t_on** in **hours**:

- **E_12V** (Wh) ≈ **12 V × I_siren (A) × t_on (h)**.
- **Example:** **1 A**, **2 minutes** → **t_on = 2/60 h** → **E_12V ≈ 12 × 1 × (2/60) ≈ 0.40 Wh** delivered to the siren.

Pulling that through the **12 V** buck from **`+VSYS`**, use **η ≈ 0.88**:

- **E_per_on** (from **+VSYS**) ≈ **E_12V / η ≈ 0.40 / 0.88 ≈ 0.45 Wh** per **2 min @ 1 A** **on** segment.

If the pattern is **2 min on / 2 min off**, each **“on”** still costs **~0.45 Wh** from **`+VSYS`**; the **off** time mostly adds **baseline** draw (**§3**), not another **0.45 Wh**.

#### Reserve for **silent** operation

Pick **T_reserve** = minimum **hours** the panel must run **after** the siren is disabled, at average **P_silent** (**§6.3**, e.g. **~1.2 W**):

- **E_reserve (Wh) ≈ P_silent × T_reserve**.
- **Example:** **1.2 W × 24 h ≈ 29 Wh**.

#### Naive cap on how many **on** segments (**N**) — rough upper bound

- **N ≈ floor( (E_usable − E_reserve) / E_per_on )**, ignoring extra baseline during a long alarm (so **N** may be **over**‑optimistic).

**Example:** **E_usable ≈ 75 Wh**, **E_reserve ≈ 29 Wh** → **spendable ≈ 46 Wh** → **N ≈ 46 / 0.45 ≈ 102** **on** segments at **2 min @ 1 A** if nothing else drains the pack — still an **upper** bound; subtract baseline while the alarm runs for a realistic **N**.

#### Firmware approach (tighter)

1. Track **remaining** usable energy **E_rem** (SoC / voltage / coulomb counting — calibrate).
2. **E_spend_siren = E_rem − (P_silent × T_reserve) − margin**.
3. **N = floor( E_spend_siren / E_per_on )**; decrement each **on**; at **0** go **silent alarm only** (**§7** BATTERY policy).

**Shorter** **t_on** (e.g. **10–30 s** chirps) **scales E_per_on down** and **raises N** for the same Wh budget.

#### Worked order-of-magnitude (illustrative)

| E_usable | T_reserve @ ~1.2 W silent | E_reserve | ~Spendable | N @ **0.45 Wh** / **2 min** blast |
|----------|---------------------------|-----------|------------|-------------------------------------|
| **75 Wh** | **24 h** | **~29 Wh** | **~46 Wh** | **~100** on-segments |
| **30 Wh** | **24 h** | **~29 Wh** | **≲ 1 Wh** | **Reserving 24 h silent barely fits** small pack → shorten **T_reserve**, skip siren, or larger battery |

On **~30 Wh**, a **full** **24 h** silent reserve leaves almost **no** budget for **audible** siren unless **T_reserve** or **P_silent** is reduced.

#### Implementation note

- Recompute **N** as **E_rem** drops (temperature, aging, load).
- Long **siren cycling** at high duty (**§3**) burns faster than counting isolated **on** segments — budget **cumulative on‑time** or **Wh**, not only **“cycles”**.

---

## 7. Mains vs battery: detection and firmware policy

When the **external DC feed** (**24 V** adapter) is **removed**, the system runs from the **battery** path on **`+VSYS`**. Firmware should **detect that transition** and switch to a **low-power policy**; when **mains** returns, restore **normal** timing and UX.

### 7.1 Detection — hardware options (pick one or combine)

Until **power-path** / **charger** logic is fixed in schematic, plan one **authoritative** **`MAINS_OK`** (or **`EXT_PWR`**) signal for the **STM32** (and optionally **ESP32**):

| Method | Idea | Pros / cons |
|--------|------|-------------|
| **Adapter sense (preferred when diode-OR is clean)** | **Divider** or **comparator** on **raw** adapter input **before** the **OR** node (e.g. **jack** side **> ~18 V** ⇒ **mains**). | **Fast**, usually **unambiguous**; needs a **net** that **collapses** when **unplugged**. |
| **`CHR_EN` / `AC_OK` from PMIC** | Dedicated **charger** or **power-path** IC **status** pin. | **Best** once IC is chosen; **not** available yet on this design. |
| **Dual ADC** | **STM32** ADC on **adapter sense** and on **battery** / **`+VSYS`**; infer **mains** from **which** source **holds** **`+VSYS`**. | **No** extra pin if **voltages** are well separated; **slower** and needs valid **thresholds** during **switchover**. |
| **`+VSYS` alone** | Treat **mains** if **`+VSYS`** **> X** V. | **Wrong** under **charge** vs **float**; **avoid** as **sole** criterion unless **ranges** are **non‑overlapping**. |

**Implementation notes**

- **Debounce** **mains** **lost** / **found** (e.g. **50–500 ms** **filter**) to avoid **chatter** when **connectors** **wobble**.
- Expose **`POWER_SOURCE`** (**MAINS** / **BATTERY**) to **MQTT** status and **slave** poll protocol if **slaves** should **slow** further on **battery** **(optional)**.

### 7.2 Firmware: **NORMAL** vs **BATTERY** mode

When **`MAINS_OK` false** (running on **battery**), **apply** **at least** the following (tune per product / standards):

| Area | **NORMAL** (mains present) | **BATTERY** (DC removed) |
|------|--------------------------|---------------------------|
| **ESP32 / MQTT** | Status **~15 s** (or as product requires) | **Longer** interval (**1–15 min**) or **event‑only** + **deep sleep** between; **fault** burst still **allowed** but **short** |
| **STM32** | **Aggressive** poll acceptable | **Sleep** between **rounds**; **longer** **inter‑poll** gap if **response** spec allows |
| **Slave poll period \(T\)** | **250–500 ms** (example) | **500 ms–2 s** (example) — same **over** **RS485**; document in **protocol** |
| **LCD / LEDs** | Full | **Backlight** **off** or **dim**; **non‑critical** **LED** patterns **reduced** |
| **5 V / 12 V aux** | As installed | **Gate** **non‑essential** **VEXT** if **policy** allows (**PIR** may stay if **required** for **security**) |
| **Siren** | Cycles as configured | **Short** chirps, **reduced** **duty**, or **strobe**/comms‑only if **standard** allows — **full** **1 A** **tone** **rapidly** **drains** **small** packs (**§6**) |

When **`MAINS_OK`** true again: **ramp** MQTT and poll rates **back** over **a few seconds** so **expansion** **bus** is not **flooded** after **brown‑out** **recovery**.

### 7.3 State machine (reference)

1. **`MAINS_OK`** **falling** edge → set **`power_mode = BATTERY`**; **log** **event**; **apply** **§7.2** **table**; **optional**: **notify** **cloud** **once** (**power loss**).
2. **During** **`BATTERY`** → **monitor** **`+VSYS`** (ADC) for **low‑battery** **warning** / **critical** (**§7.6** **publish**); **BMS** may **disconnect** **first**.
3. **`MAINS_OK`** **rising** edge → **`power_mode = NORMAL`**; **restore** **timings**; **optional**: **publish** **restore** **event**.

### 7.4 Testing

- **Yank** adapter while **logging** **current** on **`+VSYS`**: **average** should **drop** toward **§6.3** **targets**.
- **Repeat** with **zones** in **alarm** and **ESP32** **Wi‑Fi** **active** — ensure **no** **brown‑out** on **`3V3`** during **mode** **switch**.

### 7.5 Operational assumption — armed / monitoring response

For **typical** **monitored** installs, the product **assumes** that **armed response** (monitoring **dispatch** or **Key**-holder **response**) will **arrive** **before** the **battery** is **fully** **depleted** under **normal** **SLA** and **mains**-loss scenarios.

**Important**

- **§5** / **§6** **runtimes** and **§6.5** **siren** **budgets** still exist for **long** **outages**, **slow** **dispatch**, **extreme** **siren** **duty**, or **weak** **mains** — **do** **not** **treat** this **assumption** as **permission** to **undersize** **the** **pack** **without** **documented** **risk** **acceptance**.
- **Firmware** (**§7.6**) **must** **still** **report** **low** **battery** **even** **if** **response** is **expected**; **operators** rely on **telemetry** when **SLAs** **slip** or **sites** are **unreachable**.

### 7.6 Low-battery reporting (required behaviour)

When **`+VSYS`** (or **pack** **voltage** / **gauge** **SoC**) crosses **calibrated** **thresholds**, the **master** **shall** **surface** **battery** **state** so **cloud** and **installers** can **act** **before** **BMS** **cutoff** or **silent** **collapse**.

| Level | Purpose | Reporting (minimum) |
|-------|---------|---------------------|
| **Warning** | **Early** notice (**e.g.** **voltage** or **remaining** **Wh** **band** — **set** **per** **chemistry** **and** **divider**) | Include in **periodic** **MQTT** **status** (dedicated **field** or **bit**); optional **expansion** **register** / **LED** |
| **Critical** | **Imminent** **loss** of **margin** **before** **BMS** / **brownout** | **Immediate** **MQTT** **publish** (**wake** **ESP32** **from** **sleep** **if** **needed**); **repeat** with **backoff** **while** **radio** **available** |
| **Policy silent** | **§6.5** **audible** **budget** **exhausted** | **Distinct** **from** **chemical** **low** — **publish** **`audible_budget_exhausted`** (or **equivalent**) **so** **operators** **know** **sound** **stopped** **by** **policy** |

**Notes**

- **Distinguish**: **`mains_lost`**, **`battery_low_warning`**, **`battery_critical`**, **`audible_silent_only`**, and **`battery_shutdown_imminent`** (or **BMS** **tripped**) so **monitoring** **dashboards** **do** **not** **conflate** **events**.
- If **`MAINS_OK`** **returns**, **publish** **recovery** and **clear** **latched** **low-battery** **flags** only when **`+VSYS`** **has** **recovered** **sustainably** (**hysteresis** **recommended**).

---

## 8. Checklist for later schematic updates

1. **Power-path** and (**Li‑ion** vs **LiFePO₄**) **charger** input current added to **adapter** spec.
2. **Hardware:** **`MAINS_OK`** / **adapter sense** **net** to **MCU** (see **§7.1**).
3. **`VCOM`** **fuse/PTC** vs. **sum** of module **inrush** and **steady** current; note **average** **`VCOM`** **current** **drops** **sharply** when **slaves** **sleep** (**§2.2**).
4. **Measured** **5 V** / **3V3** / **12 V** loads at **known** firmware state (idle, MQTT, siren off/on, **slave** **poll** **only**).
5. **Brown-out** testing when **siren** + **ESP32** coincide.
6. **Firmware:** **prove** **§6** **average** with **scope** / **meter**; **implement** **§7** **NORMAL** / **BATTERY** **policy** and **debounce**; **§7.6** **MQTT** **fields** / **thresholds** for **low** **battery** **vs** **§6.5** **silent** **policy**.

---

## Document history

- **2026-03-28:** Initial consolidated budget from architecture discussions (master + 8 slaves, siren duty, ESP32 cadence, 3S planning).
- **2026-03-28:** Added **§5.2** — **7 Ah LiFePO₄** energy and runtime vs **3S** Li‑ion; charger / mechanical notes.
- **2026-03-28:** Added **§2.2** slave **sleep / poll / latched zone**; **§6** **24 h** energy cap and **master** levers; checklist **firmware** item.
- **2026-03-28:** Added **§7** **mains** vs **battery** **detection** and **firmware** **policy**; checklist renumbered to **§8**.
- **2026-03-28:** **PIR** **currents** set to **10–100 µA** standby, **~1 mA** **active**, **10–60 s** mask; **§3**/**§5**/**§6** totals and runtimes **recomputed** (**12 V** rail **much** **smaller**).
- **2026-03-28:** Added **§6.5** — **siren** **on‑segment** **energy**, **reserve** for **silent** **hours**, and **N** **budget** **for** **firmware** (plain text; no LaTeX blocks for preview compatibility).
- **2026-03-28:** Added **§7.5** (**armed** **response** **assumption**) and **§7.6** (**low-battery** **reporting** **requirements**).
