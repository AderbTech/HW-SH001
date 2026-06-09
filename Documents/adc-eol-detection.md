🎯 Goal
Max loop current: ≤ 1 mA
Keep your voltage targets:
~1 V (normal)
~2 V (alarm)
~3.3 V (open)
~0 V (short)


🧠 Key Principle

Worst-case current happens when the line is:

👉 SHORTED (0Ω)

So:

𝐼𝑚𝑎𝑥 = 3.3𝑉 / 𝑅𝑝𝑢𝑙𝑙𝑢𝑝


✅ Step 1: Set Pull-up Resistor

To guarantee ≤1 mA:

𝑅𝑝𝑢𝑙𝑙𝑢𝑝 ≥ (3.3𝑉 / 1𝑚𝐴) = 3.3𝑘Ω


👉 But that’s the absolute minimum.
We want margin.

✅ Recommended:

👉 Rpullup = 10k–22k

🔥 Best Choice Here:

👉 10k is already perfect (what you used)

𝐼𝑠ℎ𝑜𝑟𝑡 = 3.3 / 10𝑘 = 0.33𝑚𝐴

✔ Well below 1 mA
✔ Safe
✔ Industry-typical

✅ Step 2: Verify Your Voltage Design Still Works

Using:
- Rpullup = 10k
- EOL = 4.7k
- Alarm = +10k

🔹 Normal (4.7k)

𝐼 ≈ 3.3 / (10𝑘 + 4.7𝑘) ≈ 0.224𝑚𝐴


✔ Very low current
✔ Good

🔹 Alarm (14.7k)

𝐼 ≈ 0.135𝑚𝐴
✔ Even lower

# 🔹 Open Circuit
𝐼 = 0

🔹 Short
𝐼 = 0.33𝑚𝐴

✔ Still < 1mA

🎯 ✅ Final Result
Condition	Current	Safe?
Short	0.33 mA	✅
Normal	0.22 mA	✅
Alarm	0.13 mA	✅
Open	0 mA	✅