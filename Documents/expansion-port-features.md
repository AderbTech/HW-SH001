# Expansion port — RS485, power, and protection

This port exposes a fused supply, ground, and a half-duplex RS485 pair for expansion modules (keypads, I/O, etc.). Protection is layered: transceiver-level TVS and bus termination on the RS485 sheet, plus connector-side PTC and multilayer varistors on the cable interface.

## System power (expansion slice)

Slave modules draw from **`VCOM`** (same net family as **`+VSYS`** on the master). **Aggregate** **steady-state** and **inrush** current on this pin must stay within the **PTC** and installer **supply** limits. **Planning figures** for **eight** minimal slaves plus a **full** master (typical **~0.26 A @ 24 V** system-wide, **~0.55 A** average with **siren** cycling) are in **[Power budget and battery runtime](./power-budget-and-runtime.md)**.

## Connector pinout (`J5` / `J3`, 1×4)

| Pin | Signal   | Role                          |
|-----|----------|-------------------------------|
| 1   | RS485_P  | RS485 A / Data+               |
| 2   | RS485_N  | RS485 B / Data−               |
| 3   | GND      | Common ground                 |
| 4   | VCOM     | Fused output from `+VSYS`     |

Schematic references use net names `RS485_P`, `RS485_N`, `GND`, and `VCOM` at the field connector.

## Power path and connector-side protection

- **Feed:** `+VSYS` is routed to the expansion connector as `VCOM` after protection.
- **Overcurrent:** **F1** — resettable PTC **ASMD1206-200-16V** (typ. 2.0 A hold, 1206, 16 V rating). Limits damage if installers short power to ground or mis-wire modules; PTC recovers after the fault is removed.
- **Overvoltage / surge on VCOM:** **R24**, **R25** — MLVs **HMLV1812-470G** from `VCOM` to `GND` (in parallel for energy sharing / redundancy on the supply pin).

**Diagram:** [expansion-port-protection.png](chat-images/expansion-port-protection.png)

![Expansion port protection schematic](chat-images/expansion-port-protection.png)

## RS485 transceiver and line conditioning

- **Transceiver:** **U19** — **SP3485EN**, powered from **+3V3**.
  - **RO** → `485_RX`; **DI** ← `485_TXD` (with test points **TP17**, **TP18**).
  - **RE#** (receiver enable, active low) and **DE** tied to **`485_DE_RED`** (**TP19**), half-duplex direction control.
  - **R74** — 10 kΩ pull-down on enable so the part defaults to **receive** if the line is idle.
- **Decoupling:** **C18** 10 µF and **C19** 100 nF on **+3V3**.
- **Transceiver ESD / surge:** **D38** — **SM712** array: pins to **485_P**, **485_N**, and **GND** (RS485-specific clamping before the line runs to the connector block).
- **Termination:** **R76** — 120 Ω across **485_P** / **485_N** (matched to typical twisted-pair characteristic impedance).
- **Fail-safe bias:** **R77** 330 Ω (**485_N** to GND), **R78** 330 Ω (**485_P** to +3V3) so the bus idles with A > B and the receiver does not chatter when nobody is driving.

External nets at the sheet boundary are **RS485_P** / **RS485_N**, which continue to the protection/connector sheet above.

**Diagram:** [expansion-port-rs485.png](chat-images/expansion-port-rs485.png)

![RS485 expansion interface schematic](chat-images/expansion-port-rs485.png)

## Overall protection vs. alarm-panel usage

Alarm panels run long, unshielded runs in walls and metal conduit; installers can short pairs, tie power to data, or leave ends exposed. This stack addresses that in three places:

1. **Field cable (connector sheet):** PTC on `VCOM` contains sustained shorts; 1812 MLVs on power and each data line to `GND` dump lightning and switching transients before they reach the board edge. That matches how real installs fail: sustained mistakes vs. fast spikes.
2. **Transceiver (RS485 sheet):** **SM712** catches what still couples onto the pair right at **SP3485EN**, protecting the IC and the **+3V3** island from ESD during module hot-plug and from differential events the line MLVs don’t fully cancel.
3. **Robust idle bus:** Termination plus explicit bias avoids false edges when expanders are offline or the bus is quiet—important when firmware treats serial garbage as supervisory or tamper-related traffic.

Together, PTC + line varistors + RS485 TVS + biased terminated bus is aligned with panel-grade wiring: survive technician errors and building transients without relying on a single component type.
