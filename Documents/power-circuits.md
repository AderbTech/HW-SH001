# Power Circuits

## System power (summary)

- **Planning budget** (master + **eight** expansion slaves, **24 V** feed, **3S** / **LiFePO₄**, siren duty, MQTT cadence, **sleeping** **slaves**, **24 h** **goals**, **mains** / **battery** **firmware**): see **[Power budget and battery runtime](./power-budget-and-runtime.md)** (**§2.2**, **§6**, **§7**).
- **Adapter sizing:** typical **~6–7 W** system (no siren), **~13 W** average with **siren** cycling; **peak** and **charger** not yet folded in — use **≥ 1.5 A @ 24 V** as a baseline for a loaded panel until measured.
- **Battery:** **3S 18650** or a **4S LiFePO₄** block (e.g. **7 Ah / “12.8 V”**) with **BMS**; **LiFePO₄** needs a matching **charge algorithm** and offers **much longer** **runtime** per **[Power budget and battery runtime](./power-budget-and-runtime.md)**. **2P** Li‑ion packs need a **boost** or separate path to match **wide** `+VSYS`. Final choice must align **charger** and **UVLO** with the **AP63357** / **RT7272B** **VIN** range.

## AP63357DV-7 (Main DC input → 5V0)

- **Purpose**: Main DC input stage stepping down to **5V0** (feeds downstream rails, including the 3V3 stage)

### Undervoltage lockout (UVLO) on VIN using EN

- **Goal**: Prevent the 5V rail from enabling when the input supply is **< 12 V** (historically aligned to **2S**-class charge headroom; if the pack is **3S**, revisit this threshold vs. **power-path** and **charger** so **UVLO** matches the **intended** **mains/battery** handover).
- **EN thresholds (datasheet, typical)**:
  - **EN rising (enable)**: \(V_{EN(TH+)} \approx 1.18\text{ V}\)
  - **EN falling (disable)**: \(V_{EN(TH-)} \approx 1.08\text{ V}\)
- **Implementation**: Resistor divider from **VIN → EN → GND**
  - **RUV1 (top)**: VIN → EN
  - **RUV2 (bottom)**: EN → GND
- **Equations**:
  - \(V_{IN(ON)} \approx V_{EN(TH+)}\left(1+\frac{RUV1}{RUV2}\right)\)
  - \(V_{IN(OFF)} \approx V_{EN(TH-)}\left(1+\frac{RUV1}{RUV2}\right)\)

#### Selected values (sets ~12 V enable)

- **RUV2 = 100 kΩ**, **RUV1 = 917 kΩ** (E96)
- **Calculated thresholds (typ.)**:
  - \(V_{IN(ON)} \approx 1.18\times(1+917/100)=\mathbf{12.0\ V}\)
  - \(V_{IN(OFF)} \approx 1.08\times(1+917/100)=\mathbf{11.0\ V}\)

Notes:
- The device has an internal ~**1.5 µA** pull-up on EN; keeping divider current \(\gg 1.5\,\mu\text{A}\) (as with 100 kΩ bottom resistor) minimizes threshold error from that bias.

### Setpoint / feedback

- **Feedback divider**:
  - **R(top)** (VOUT → FB): **100 kΩ**
  - **R(bottom)** (FB → GND): **33 kΩ**
- **Layout note**: Place the divider close to the IC FB pin, and Kelvin-sense VOUT at the output capacitor node (not at the switch node / inductor pad).

### Implementation notes (board-level)

- **Input**:
  - Place the input bypass capacitor(s) tight to VIN and GND of the IC (minimize the high di/dt loop).
  - Keep the hot-loop (VIN cap → switch → GND) as small as possible.
- **Output**:
  - Place the main output capacitor close to the IC/inductor output node return.
  - Route the FB trace away from the switch node and inductor.
- **Power stage components**: Select **inductor**, **input caps**, and **output caps** per datasheet recommendations for your expected VIN range, IOUT, and transient requirements.

## TLV62080DSGR (5V0 → 3V3)

- **Purpose**: Step down from **5V0 to the 3V3 rail**
- **Reference**: [TLV62080 functional block diagram](./chat-images/tlv62080-function-block-diagram.png)

### Enable / power sequencing (from AP63357 PG)

- **Intent**: TLV62080 only enables after the 5V0 rail is in regulation.
- **Connection**: **AP63357 PG → TLV62080 EN**
  - **PG type (datasheet)**: **open-drain** power-good output with an **internal ~5 MΩ pull-up**; PG is **pulled to GND** when VOUT is out of regulation or during soft-start.
  - Because the internal pull-up is very weak, add an **external pull-up** so the EN node reaches a solid logic high:
    - **Recommended**: pull-up from **5V0 → EN** (or **5V0 → PG/EN node**) with **~100 kΩ** (order-of-magnitude).
    - Optional: add **100 Ω–1 kΩ** series resistor between PG and EN for ESD/edge damping if the trace is long.
- **Pull-up placement**: Prefer the pull-up on the **EN node** (so EN has a defined state even if PG is high-Z).

#### About the added 1 MΩ pull on TLV62080 EN

- A **1 MΩ pull-up to 5V0** on EN can be used as the **external pull-up** for the open-drain PG (EN goes high when PG releases).
  - However, it is **weaker than typical**; with the internal 5 MΩ pull-up on PG, the effective pull-up is:
    - \(R_{PU,eq}\approx (1\,\text{MΩ} \parallel 5\,\text{MΩ}) \approx 833\,\text{kΩ}\)
  - That usually still works, but it is **more susceptible to noise/leakage** and gives **slower edges** than a ~100 kΩ pull-up.
- If you truly want a “fallback always-on,” keep the **1 MΩ pull-up** and accept that TLV62080 will enable whenever 5V0 is present even if PG is not used.
- If you want **strict PG-gated sequencing**, use a **dedicated external pull-up** (e.g., ~100 kΩ) and avoid additional “always-on” pulls that bypass PG behavior.

### Setpoint / feedback

- **Feedback reference**: \(V_{FB}=0.45\text{ V}\)
- **Equation**: \(V_{OUT}=V_{FB}\times\left(1+\frac{R1}{R2}\right)\)
- **Divider conventions**:
  - **R1 (top)**: VOUT → FB
  - **R2 (bottom)**: FB → GND
- **Accuracy guideline** (per the datasheet excerpt): keep **R2 < 40 kΩ** for best accuracy/noise immunity (higher total resistance reduces current consumption but is less robust).

### Selected divider (0603)

- **R2 (bottom, FB→GND)**: **34.8 kΩ**
- **R1 (top, VOUT→FB)**: **220 kΩ**
- **Calculated VOUT**:

  \[
  V_{OUT}=0.45\left(1+\frac{220}{34.8}\right)=0.45\times 7.3218\approx 3.295\text{ V}
  \]

  - **Expected**: **~3.29 V** nominal, plus resistor tolerance and IC regulation tolerance.

### Layout notes (important for stable regulation)

- **Sense point**: Take VOUT for the divider from the **output capacitor positive** node (post-inductor), not from the SW node.
- **FB routing**: Keep the FB trace short and quiet; avoid running near the switch node, inductor, or any fast digital lines.
- **Grounding**:
  - Connect R2 to a **quiet analog ground** region that ties to the IC ground at a single, low-impedance point.
  - Avoid returning R2 through a high-current ground path.

### Bring-up / verification checklist

- **No-load VOUT**: Verify the rail comes up to ~3.29 V with no load.
- **Loaded VOUT**: Measure VOUT at typical and max load; confirm drop and ripple are acceptable.
- **Ripple / ringing**: Check with a short ground spring on the scope probe at the output capacitor.
- **Thermals**: Confirm inductor and IC temperature rise under sustained load.

## RT7272BGSP (in-stock alternative buck)

- **Reference**: [RT7272B datasheet](./chat-images/rt7272b.pdf)
- **What it is**: **3A**, **4.5V–36V** input, **500kHz** synchronous buck in **SOP-8 (exposed pad)**.
- **FB reference**: \(V_{REF}=0.8\text{ V typ}\) (0.788–0.812 V).
- **Enable thresholds (from datasheet text)**:
  - **Enable** when **EN > 2V**
  - **Shutdown** when **EN < 0.4V**
- **Built-in UVLO**: \(V_{UVLO}\) ≈ **4.1V typ** (VIN rising), with ~**250mV** hysteresis.
- **Output setting equation**: \(V_{OUT}=0.8\times\left(1+\frac{R1}{R2}\right)\)
- **Example values (datasheet Table 1)** for **3.3V**:
  - **R1 = 75 kΩ**, **R2 = 24 kΩ**
  - Suggested **L = 4.7 µH**, **COUT = 22 µF × 2** (ceramic), **RC = 16 kΩ**, **CC = 2.7 nF**


