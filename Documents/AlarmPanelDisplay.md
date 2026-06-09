# Alarm Panel Display Options and Tier Strategy

## Goal
Support multiple display types so the same alarm platform can serve:
- low-cost/basic installs
- mid-range installs
- premium/advanced installs

This document outlines what each display can show, what is practical, and a recommended tiered approach with auto-detection.

## Quick Recommendation
- **Best default advanced screen:** `DWIN DMG32240C028_03W`  
  Most capable for polished UX, clearer status graphics, and easier premium differentiation.
- **Best TFT engineering baseline:** `1.8" or 1.9" ST7735`  
  Good for development/testing custom UI stack with manageable pixel count.
- **Best cost/basic field option:** `20x4 I2C` (or `16x4 I2C` if size/cost constrained)  
  Excellent readability for text-driven alarm workflows with minimal firmware complexity.
- **Basic+ monochrome graphics (optional):** `128×64` module with **ST7920** (often sold as “12864”)  
  More layout freedom than character LCD without color TFT cost; see **section 4** below.

The `2.8" ST7735` is generally not ideal unless you have a very specific reason. Typical ST7735 modules are smaller; 2.8" is more commonly found on other controllers.

---

## Display Capability Breakdown

## 1) ST7735 TFT (1.8", 1.9", "2.8")
Typical characteristics (module-dependent):
- Resolution often around `128x160` or similar
- Color graphics (icons, zones, simple charts)
- SPI-driven, requires continuous MCU rendering

What can be displayed well:
- Logo/splash
- System state icons (armed/disarmed/trouble/alarm)
- Up to 4-8 key status lines with short text
- Basic menus and setup screens
- Simple event list (short entries)

What is constrained:
- Long alarm histories (small text area)
- Dense configuration pages
- Fancy animation if MCU is busy
- Font readability at distance (depends on font choice)

When it makes sense:
- You want a custom branded color UI
- You can afford firmware effort for rendering/UI framework
- You are okay with MCU load for screen updates

---

## 2) DWIN DMG32240C028_03W
Typical characteristics:
- 2.8" smart HMI display
- Controller onboard (offloads UI rendering from host MCU)
- Better support for polished pages, widgets, touch variants (module specific)

What can be displayed well:
- Multi-page UI with professional look
- Rich system overview page (zones, outputs, comms state)
- Event history pages with better readability
- Installer setup workflows and guided diagnostics
- Customer-facing theme/branding differences

What is constrained:
- Requires up-front HMI project design
- Integration flow differs from raw TFT rendering
- Slightly higher BOM vs simple LCD

When it makes sense:
- Premium product lines
- Need clear differentiation by customer segment
- Want lower MCU graphics burden and more scalable UX

---

## 3) Character LCD (16x2, 16x4, 20x4 over I2C)
Typical characteristics:
- Text-only, very stable and simple firmware
- Fast bring-up and robust in noisy/industrial environments

What can be displayed well:
- Core alarm state
- Zone labels/status (shortened)
- Guided arming/disarming prompts
- Fault messages and communication status
- Event snippets (short text)

What is constrained:
- No icons/graphics
- Limited context per screen
- More paging/button flow required

Comparison:
- `16x2`: ultra-basic only; very tight for installer workflows
- `16x4`: workable basic panel
- `20x4`: best text-only operator experience and recommended baseline LCD

When it makes sense:
- Cost-sensitive deployments
- Reliability and readability over visual polish
- Fast implementation with low maintenance

---

## 4) 128×64 graphic LCD (ST7920, “12864”, white on blue example)

**Example module (reference for planning / mechanicals):** [Micro Robotics — Display 12864 White on Blue - 3.3V](https://www.robotics.org.za/12864-WH-33V) (`12864-WH-33V`, **ST7920**, framed **75 × 52.5 × 8 mm**, view area **128 × 64**, **3.3 V**, blue LED backlight, white pixels). Vendor notes **parallel or serial** host interface and **contrast controllable in software** on this listing (confirm on your exact BOM). Resources linked from that product page include dimensions/code: [github.com/microrobotics/12864-WH-33V](https://github.com/microrobotics/12864-WH-33V) and ST7920 documentation.

Typical characteristics (module-dependent):
- **128 × 64** monochrome pixels (graphics + tiled text modes, controller-dependent)
- **ST7920** class: serial (SPI-like) **or** parallel wiring depending on strap/module
- MCU must maintain a **framebuffer or partial redraw** strategy (unlike DWIN offload)

What can be displayed well:
- **Small icons** (armed / disarmed / trouble / comms / AC) alongside text
- **Multi-line status** with more flexible layout than fixed `16×N` character grids
- **Simple bar graphs** (signal strength, zone activity, battery)
- **Installer menus** with clearer grouping than `20×4` alone (still not “premium HMI”)
- **Splash / logo** bitmap (simple, high-contrast art reads best)

What is constrained:
- **No color**; shading is 1-bit (dithering possible but busy on small glass)
- **Font size vs information density:** e.g. a **6×8** font yields on the order of **~21×8** character cells at full grid, but usable UI usually leaves margins and icons → expect **roughly** “a bit more than `20×4`” useful text if you design for legibility at distance
- **MCU time** for drawing (lighter than full-color TFT per pixel, heavier than HD44780 text-only)
- **Controller/driver variance:** ST7920 init and “graphics vs text” modes differ from HD44780; keep one **qualified** module family in production if possible

When it makes sense:
- You want **icons + structured text** on a **low BOM** path without ST7735 color stack
- Enclosure fits **~75 mm wide** framed modules (check cutout vs your `100×75` panel PCB strategy)
- Firmware team can own a **small graphics abstraction** (fonts, invalidation, contrast/backlight hooks)

**Versus character `20×4`:** same “alarm brain,” richer **operator glance** information (icons, layout). **Versus ST7735:** less visual wow, far less rendering and memory stress, no color marketing flexibility.

---

## What Makes the Most Sense (Practical Product Direction)

If you want one firmware family with tiered UX:
- **Basic tier:** `20x4 I2C` character LCD
- **Basic+ (optional SKU):** `128×64` **ST7920** graphic LCD between text-only and color TFT
- **Standard tier:** `1.8"/1.9" ST7735` custom TFT UI
- **Premium tier:** `DWIN DMG32240C028_03W`

Why this split:
- Clear jump in user experience at each tier
- Development effort scales with margin
- Field servicing remains consistent if backend menu model is shared

Avoid building for every display equally at first. Define one **canonical menu/state model** and map it to UI frontends (add **ST7920** only when that SKU is real):
- `UI_TextLCD` (16/20 char renderer)
- `UI_ST7920_12864` (monochrome bitmap/tile renderer for ST7920-class modules)
- `UI_ST7735` (graphics renderer)
- `UI_DWIN` (page/event protocol layer)

---

## Tiered Approach for Different Customers

## Tier A - Essential (Cost-driven)
Target:
- Small businesses, utility rooms, basic residential retrofits

Display:
- `20x4 I2C` (fallback `16x4`)
- Optional factory SKU: `128×64 ST7920` instead of character LCD where enclosure and firmware support it

UX scope:
- Arm/disarm, zone status, alarm/fault display, recent events
- Minimal setup pages

Commercial model:
- Lowest hardware cost
- Optional paid upgrade path to Standard/Premium panel

## Tier B - Standard (Balanced)
Target:
- Typical commercial + better residential experience

Display:
- `1.8"/1.9" ST7735`

UX scope:
- Icon-assisted statuses, cleaner menus, better setup flow
- Better installer diagnostics than Tier A

Commercial model:
- Mid-level SKU
- Software feature flags for expanded diagnostics/logging

## Tier C - Premium (Advanced)
Target:
- Sites needing richer operator workflow, branded interface, easier training

Display:
- `DWIN DMG32240C028_03W`

UX scope:
- Dashboard pages, richer event views, guided service flows
- Better partition/site overview and user guidance

Commercial model:
- Highest-margin SKU
- Optional premium service features (cloud, analytics, extended logs)

---

## Detection Strategy (Hardware + SKU + Capability)

Use a 3-layer detection model so behavior is predictable and field-safe.

## Layer 1: Hardware Identification (boot-time)
Determine what is physically connected:
- Read panel BOM ID / resistor ID / DIP address (preferred)
- Probe known buses in safe order:
  - I2C addresses for character LCD backpacks
  - Dedicated **ST7920** serial/parallel path (no standard I2C “12864”; detection is often **strap/BOM ID** + optional **init probe**)
  - SPI presence for TFT line (if board supports readback/ID path)
  - UART handshake for DWIN module

Result:
- `detected_display_type` enum (`LCD20x4`, `LCD16x4`, `LCD16x2`, `LCD12864_ST7920`, `ST7735`, `DWIN`, `UNKNOWN`)

## Layer 2: SKU / License Policy
Determine what the customer purchased:
- Read SKU code from EEPROM/flash/manufacturing data
- Read license flags from secure config (if used)

Result:
- `allowed_tier` enum (`ESSENTIAL`, `STANDARD`, `PREMIUM`)

## Layer 3: Runtime Capability Resolve
Compute final UI mode:
- `effective_tier = min(capability_of_display, allowed_tier)`
- Example: Premium license but only `20x4` installed -> run text UI safely
- Example: DWIN hardware + Essential license -> either basic DWIN pages or policy-based lock to standard/basic page set

This prevents unsupported UI paths and keeps one firmware image deployable.

---

## Suggested Firmware Interfaces

Define clear contracts:
- `DisplayDriver` (low-level transport)
- `UIScreenModel` (display-agnostic state model)
- `UIRenderer` per display family
- `TierPolicy` (features enabled by SKU/license)

At startup:
1. Detect display hardware
2. Load SKU/license
3. Resolve effective tier
4. Bind renderer + feature flags
5. Log decision to diagnostics (`display`, `sku`, `effective_tier`)

---

## Rollout Plan

Phase 1:
- Ship `20x4` + shared state model

Phase 2:
- Add `1.8"/1.9" ST7735` renderer reusing same state model

Phase 3:
- Add DWIN premium frontend and installer tooling

This lowers risk and ensures each new display reuses core alarm logic instead of creating separate product branches.

---

## Current Hardware Direction (Captured Plan)

Based on current planning:
- Add header footprint for `20x4 I2C` support on board (optional population)
- Add DWIN interface with both:
  - pin header
  - FPC connector
- Add header footprint for `ST7735` (`1.8/1.9`)
- Remote panels may use:
  - keypad + `1.9" ST7735`, or
  - keypad + `16x4` character LCD
- Config node variants may include:
  - physical keypad or membrane keypad with `1.8/1.9` LCD
  - premium capacitive touch version with no physical keypad

This is a good architecture for prototyping and tier flexibility.

---

## PCB and Connector Strategy Recommendation

For your board sizes:
- `100x100`: alarm input and extension PCBs
- `100x75`: room panel display and master config node

Recommended rule:
- **Place all relevant footprints now**, but **populate per SKU**.
- Do not lock the product line by omitting connectors too early.

Practical approach:
- `20x4/16x4` I2C: keep through-hole header footprint (low risk, low cost)
- `128×64 ST7920`: keep a **documented** header or FPC for **serial or parallel** (module-specific); do not assume I2C
- `ST7735`: keep SPI header with fixed, documented pinout
- `DWIN`: keep both header and FPC footprint; choose one per assembly option
- Mark unused connectors as DNP in manufacturing variants

This preserves flexibility while keeping BOM/assembly controlled.

---

## Is Soldering Every Header Worth It?

Short answer: usually **no** for production, **yes selectively** for EVT/DVT.

Use this policy:
- **Engineering/prototype builds:** populate all critical headers for bring-up
- **Production builds:** populate only what the SKU uses
- Keep test pads or minimal access for recovery/diagnostics

Why:
- Reduces assembly time and cost
- Improves vibration robustness (fewer tall unsecured components)
- Prevents accidental field misuse of unneeded ports

---

## Remote Panel Product Mapping

Use two primary remote panel classes:

1) **Value Remote Panel**
- Keypad or membrane keypad
- `16x4` (or `20x4` where space allows)
- Text-first workflow, lowest complexity

2) **Enhanced Remote Panel**
- Keypad + `1.9" ST7735`
- Better operator feedback with icons and status pages

3) **Premium Touch Remote Panel**
- DWIN capacitive touch
- No physical keypad required (onscreen keypad/workflows)

Keep one backend command/menu model so all three map to common alarm functions.

---

## Config Node Variant Proposal

Define explicit SKUs for manufacturing clarity:

- `CN-BASIC`
  - Membrane/physical keypad
  - `16x4` (or `1.8` if preferred stock path)

- `CN-STANDARD`
  - Keypad
  - `1.8/1.9 ST7735`

- `CN-PREMIUM`
  - Capacitive touch (DWIN)
  - No physical keypad

Each SKU should map to:
- connector population list
- enclosure/front panel cutout
- firmware tier flags (future use)

---

## Bring-Up Without Full Firmware Commitment

Since firmware is not final yet, do this now in hardware:
- Reserve power budget for worst-case display option
- Route clean I2C/SPI/UART paths with proper pull-ups/series resistors as needed
- Add optional backlight control line where practical
- Ensure pin compatibility for `1.8` and `1.9` ST7735 modules
- Provide at least one common debug/programming header across variants

This allows staggered firmware development without board respins.

---

## Immediate Next Engineering Actions

1. Freeze connector pinouts for:
   - character LCD I2C
   - `128×64` ST7920 serial/parallel (if offered as a SKU)
   - ST7735 SPI
   - DWIN UART/FPC mapping
2. Create assembly variants (DNP/populate matrix) per SKU
3. Confirm enclosure mechanicals for each screen class
4. Add a simple hardware ID method (resistor strap or BOM ID EEPROM)
5. Keep one firmware image target in mind, with UI frontends selected by detected hardware
