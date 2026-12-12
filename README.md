# Amer Karim · Transistor Switch and Gain

The transistor as a switch: base current from the input, the collector current the gain allows, where it saturates, the resistors around it, and the heat. In Arabic, for the Thanawiya electronics section.

**Live:** https://amerkarim2.github.io/Amer-Karim-Transistor-Switch-and-Gain/

## What it does

1. **The state of the transistor.** `I_B = (V_in − V_BE)/R_B` and `I_C = h_FE·I_B`, but never more than the load allows, `V_CC/R_C`. The page compares the two and says which one wins: with a strong base drive it saturates and the load sets the current, and with a weak drive it sits in the amplifying region with a real voltage across it. Five volts through a kilo-ohm into a gain of 100 asks for 430 mA through a 220 ohm load on 12 V, which is impossible, so the page shows saturation at 54.5 mA rather than a wrong current.
2. **The base resistor for a wanted current.** The base current is the collector current divided by the gain, and the resistor follows from the voltage left after the base-emitter drop.
3. **The LED resistor.** `R = (V_CC − V_f)/I`, with the power split between the resistor and the LED, which is where a 150 ohm resistor on five volts comes from.
4. **The heat.** `P = V_CE·I_C`, and the junction rise on a given thermal resistance. This is why a switch runs cool and an amplifier runs hot: in saturation the voltage across the transistor is nearly zero.

A base drive at or below the base-emitter drop, a zero resistance, gain or supply, and an LED whose forward voltage exceeds the supply are refused in Arabic.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Transistor.switchState(5, 1000, 100, 12, 220)   // saturated, 54.5 mA, V_CE 0
Transistor.baseResistor(5, 100, 0.01)           // 43 kΩ
Transistor.loadResistor(12, 0.02)               // 600 Ω, 0.24 W
Transistor.ledResistor(5, 2, 20)                // 150 Ω
Transistor.dissipation(7.7, 0.0043, 200)        // 33 mW, 6.6 K rise
```

## Tests

```bash
npm test
```

Thirteen tests with the built-in `node:test` runner: the 4.3 mA base current, the saturated case, the active case with its voltage and heat, the collector never exceeding the load limit at three base resistors, the 43 kΩ base resistor, the 600 ohm load, the 150 ohm LED resistor with its power split, the forward-voltage refusal, the dissipation and junction rise, nine refusals with their Arabic messages, the base-emitter drop, the library in a bare `vm` context, and the page loading that same library without carrying the drop itself.

CI runs the suite on Node 18, 20 and 22 on every push.

MIT © Amer Karim
