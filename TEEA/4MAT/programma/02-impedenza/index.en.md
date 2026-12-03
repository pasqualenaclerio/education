---
layout: default
title: Impedance — TEEA 4MAT
---

# Impedance

### TEEA — 4MAT · Topic 2

<a class="btn btn-pdf" href="pdf/02-impedance.pdf" download>Download the explanation as PDF</a> <a class="btn btn-pdf" href="pdf/02-formulario-impedenza.pdf" download>Download the formula sheet (in Italian)</a>

---

<!-- PDF:INIZIO -->

In DC a resistor is described by a single number, its resistance *R*. In AC a load does **two things**: it **limits** the current and it **shifts** it with respect to the voltage. So two numbers are needed to describe it, a magnitude and an angle: this is the **impedance**.

This lesson uses phasors only: magnitudes, angles, Pythagoras' theorem and the **tan⁻¹** key of the calculator.

<div class="riquadro regole" markdown="1">
<p class="tit">Conventions of this lesson</p>

- The **length of a phasor** is the **peak value** of the sine wave: *V*<sub>m</sub> for the voltage, *I*<sub>m</sub> for the current. So the phasors are V̄ = *V*<sub>m</sub> ∠ *φ*<sub>V</sub> and Ī = *I*<sub>m</sub> ∠ *φ*<sub>I</sub>.
- The voltages and currents of the single components (*V*<sub>R</sub>, *V*<sub>L</sub>, *I*<sub>R</sub>, *I*<sub>L</sub>, *I*<sub>C</sub>) are peak values too.
- **Angles** are measured from the horizontal axis, counterclockwise, and are always given **between −180° and +180°**.
- The angle of the impedance is **φ = φ<sub>V</sub> − φ<sub>I</sub>**: voltage phase minus current phase.
- Every phasor diagram states **what one grid square is worth**, for example 1 square = 50 V.

**Many names, one quantity.** Amplitude, maximum value, peak value and magnitude (that is length) of the phasor are **the same thing**: the height the sine wave reaches. In LV01 we wrote it *V*<sub>M</sub>, in the Corrente alternata simulator it is called *V*<sub>max</sub> and in the Laboratorio delle impedenze **Modulo**: it is always *V*<sub>m</sub>.
</div>

<div class="riquadro regole" markdown="1">
<p class="tit">Calculator symbols</p>

- To find an angle from its tangent, use the **tan⁻¹** key of the calculator (usually **SHIFT** + **tan**). In this lesson we write it like this: *φ* = tan⁻¹(*X* / *R*).
- In mathematics the same function is called **arctangent** and is written **arctan**: tan⁻¹ and arctan are **the same thing**. We use the calculator symbol; in books and websites you will also find arctan.
- Before calculating, check that the calculator works in **degrees**: the display must show **D** or **DEG**, not R or RAD.
- Try it: tan⁻¹(1) = **45°**.
</div>

## From resistance to impedance

### In DC: one number is enough

With a DC voltage source, the current in a resistor is found with Ohm's law, *I* = *V* / *R*. Voltage and current are constant, so there is only one question: **how much** current flows. The answer depends on a single number, the resistance *R*.

### In AC: how much current, and when

Let's connect a load to a 50 Hz sine-wave source and look at voltage and current on the oscilloscope. The voltage reaches *V*<sub>m</sub> = 325 V and the current *I*<sub>m</sub> = 6.5 A: the ratio is 325 V / 6.5 A = 50 Ω. However, the current **does not reach its peak together with the voltage**: it arrives a little later, lagging by 30°.

![The current is smaller than the voltage and arrives later: in the phasor diagram Ī lags V̄ by φ](img/carico-alternata.svg)

So the load does two things:

- it **limits** the current, that is it decides **how large** it is: the ratio 325 V / 6.5 A = 50 Ω;
- it **shifts** the current, that is it decides **when** it arrives with respect to the voltage: the 30° angle between the two phasors.

A single number is no longer enough: a **magnitude** and an **angle** are needed. This pair is called **impedance** and is written like a phasor:

> **Impedance:** Z̄ = \|*Z*\| ∠ *φ*
>
> **In the example:** Z̄ = 50 Ω ∠ 30°

| | In DC | In AC |
|---|---|---|
| **How much current flows?** | *I* = *V* / *R* | *I*<sub>m</sub> = *V*<sub>m</sub> / \|*Z*\| |
| **When does it arrive, compared with the voltage?** | meaningless: everything is constant | the angle *φ* tells you |
| **What describes the load** | *R*: one number, in Ω | Z̄ = \|*Z*\| ∠ *φ*: a magnitude in Ω and an angle in degrees |

The **resistor** is the simplest case: the current is in phase with the voltage, *φ* = 0°, and the impedance is the resistance itself, Z̄ = *R* ∠ 0°. The next sections show how to calculate Z̄ and what its angle depends on.

<div class="riquadro lab" markdown="1">
<p class="tit">Try it in the lab</p>

Open the web app [Corrente alternata](/education/TEEA/4MAT/laboratorio/ca/) *(in Italian)*.

- Leave the voltage as it is: *V*<sub>max</sub> = 325 V (our *V*<sub>m</sub>) and *f* = 50 Hz. Tick **Impedenza Z (carico)** and choose **Z libera**.
- Set **Modulo \|Z\| = 50 Ω** and **Argomento φ<sub>Z</sub> = 0°**: voltage and current are in phase. In the **Le formule** box read *i*(*t*) = 6,5 · sin(314 *t* + 0°) A: the number in front of the sine is *I*<sub>m</sub> = 6.5 A.
- Move the argument to **+30°**: the height of the current does not change, but the curve moves to the right, so it arrives later (**lagging**). With **−30°** it moves to the left (**leading**).
- Untick **Scala verticale automatica**, so the scale stays fixed, and set the magnitude to **100 Ω**: the current becomes half as tall (*I*<sub>m</sub> = 3.25 A), the phase shift stays the same.

In the simulator the initial phases are called θ<sub>v</sub> and θ<sub>i</sub>; in this lesson we call them φ<sub>V</sub> and φ<sub>I</sub>. The argument slider only goes from −90° to +90°: the next section explains why.
</div>

<div class="riquadro domande" markdown="1">
<p class="tit">Got it?</p>

- **1.** A load with Z̄ = 100 Ω ∠ 30° is supplied with *V*<sub>m</sub> = 230 V. What is *I*<sub>m</sub>? Is the current leading or lagging the voltage?
- **2.** Two loads, connected to the same voltage, draw the same current *I*<sub>m</sub>. In the first the current is in phase with the voltage, in the second it lags by 60°. Do they have the same impedance?

<details markdown="1">
<summary>Answers</summary>

- **1.** *I*<sub>m</sub> = 230 V / 100 Ω = **2.3 A**, **lagging** by 30°, as in the example.
- **2.** **No.** They have the same magnitude \|*Z*\| but different angles: Z̄<sub>1</sub> = \|*Z*\| ∠ 0° and Z̄<sub>2</sub> = \|*Z*\| ∠ 60°.
</details>
</div>

## Impedance and Ohm's law in AC

### The definition

The impedance of a load is found from the phasors of the voltage across it and of the current through it:

> **Magnitude:** \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub>  (in ohms, Ω)
>
> **Angle:** *φ* = *φ*<sub>V</sub> − *φ*<sub>I</sub>  (in degrees)
>
> **Impedance:** Z̄ = \|*Z*\| ∠ *φ*

- The **magnitude** tells **how much** the load limits the current: the larger \|*Z*\|, the smaller the current.
- The **angle** tells **by how much** the current is shifted with respect to the voltage, and in which direction.
- If *φ*<sub>V</sub> − *φ*<sub>I</sub> falls outside the range from −180° to +180°, add or subtract 360°. For example 170° − (−170°) = 340° becomes 340° − 360° = −20°.

Z̄ is drawn like a phasor, but it **does not represent a sine wave**. V̄ and Ī rotate together at the same speed *ω*, so the ratio of their lengths and the angle between them never change: Z̄ is a **stationary phasor**. It describes the load, not a quantity that changes with time, so it has no instantaneous value *z*(*t*).

**Example.** The voltage across a load is V̄ = 100 V ∠ 10° and the current through it is Ī = 2 A ∠ 55°.

- **magnitude:** \|*Z*\| = 100 V / 2 A = **50 Ω**
- **angle:** *φ* = 10° − 55° = **−45°**
- **impedance:** **Z̄ = 50 Ω ∠ −45°**. The current is 45° ahead of the voltage: it is **leading** and the load is **resistive-capacitive** (see the table of cases below).

![On the left the phasors V̄ and Ī with the angle φ between them, on the right the phasor Z̄ in the impedance plane, with the R < 0 region shaded](img/esempio-impedenza.svg)

In the drawing each phasor has its own scale: one square is 25 V for the voltage, 1 A for the current and 10 Ω for the impedance. This is why phasors of different quantities can be compared only by their **angles**, not by their lengths.

### Ohm's law in AC

As in DC, Ohm's law can be used in three ways, depending on what you are looking for. Magnitudes and angles are handled **separately**: magnitudes with multiplications and divisions, angles with additions and subtractions.

| You are looking for | Magnitude | Angle |
|---|---|---|
| **the impedance** Z̄ | \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub> | *φ* = *φ*<sub>V</sub> − *φ*<sub>I</sub> |
| **the current** Ī | *I*<sub>m</sub> = *V*<sub>m</sub> / \|*Z*\| | *φ*<sub>I</sub> = *φ*<sub>V</sub> − *φ* |
| **the voltage** V̄ | *V*<sub>m</sub> = \|*Z*\| · *I*<sub>m</sub> | *φ*<sub>V</sub> = *φ*<sub>I</sub> + *φ* |

**Example.** A load with Z̄ = 40 Ω ∠ 30° is supplied with V̄ = 120 V ∠ 0°. What is the current?

- **magnitude:** *I*<sub>m</sub> = 120 V / 40 Ω = **3 A**
- **angle:** *φ*<sub>I</sub> = 0° − 30° = **−30°**
- **current:** **Ī = 3 A ∠ −30°**, lagging the voltage by 30°

### The five cases

The sign and the value of *φ* tell you straight away what kind of load it is and whether the current arrives before or after the voltage.

| Angle *φ* | Type of load | The current is… | Example |
|---|---|---|---|
| *φ* = 0° | purely resistive | in phase with the voltage | resistor, electric heater |
| 0° < *φ* < +90° | resistive-inductive | lagging by *φ* | motor, R and L in series |
| *φ* = +90° | purely inductive | lagging by 90° | ideal inductor |
| −90° < *φ* < 0° | resistive-capacitive | leading by \|*φ*\| | R and C in series |
| *φ* = −90° | purely capacitive | leading by 90° | ideal capacitor |

> ***φ* positive** → current **lagging** → **inductive** load
>
> ***φ* negative** → current **leading** → **capacitive** load

To remember it, use the word **CIVIL**: in a **C**apacitor the current **I** comes before the voltage **V**; in an inductor (**L**) the voltage **V** comes before the current **I**.

### Why \|*φ*\| does not exceed 90°

Resistors, inductors and capacitors are **passive** components: they take energy from the source. The resistor turns it into heat, inductors and capacitors store it and then give it back. With these components the angle of the impedance always stays **between −90° and +90°**.

A larger angle would mean that, on average, the load **supplies** energy to the source, so that it behaves like a source itself. In the impedance plane these cases lie in the left half-plane, the shaded region *R* < 0 in the figure.

If you find \|*φ*\| > 90° in an exercise with a passive load, check your calculation: the most common mistake is writing *φ*<sub>I</sub> − *φ*<sub>V</sub> instead of *φ*<sub>V</sub> − *φ*<sub>I</sub>.

<div class="riquadro lab" markdown="1">
<p class="tit">Try it in the lab</p>

Open the web app [Laboratorio delle impedenze](/education/TEEA/4MAT/laboratorio/laboratorio-impedenze/) *(in Italian)* and choose the menu **Impedenza da tensione e corrente**. In the **Modulo** field you enter the peak value: *V*<sub>m</sub> for the voltage, *I*<sub>m</sub> for the current.

- Enter the values of the first example: voltage **Modulo 100 V, Fase 10°**; current **Modulo 2 A, Fase 55°**. Check that the result is Z̄ = 50 Ω ∠ −45° and read the calculation steps and the type of load.
- Press the **Esempi pronti** buttons one after the other (in phase, lagging by 30° and by 90°, leading by 45° and by 90°) and each time compare the angle of Z̄ with the table of the five cases.
- In the small plane on the right **drag the tip of Z̄**: the voltage stays fixed and the current changes. The angle snaps to multiples of 15°. Try moving Z̄ into the shaded region: the lab warns you that this is impossible with R, L and C.
- Use this menu to check **exercises 1–4** of the exercise sheet. In exercise 4 enter the current you calculated and check that Z̄ is 120 Ω ∠ 60°; alternatively drag Z̄ until the angle snaps to 60° and the magnitude reaches 120 Ω.
</div>

<div class="riquadro domande" markdown="1">
<p class="tit">Got it?</p>

- **1.** The voltage across a load is V̄ = 50 V ∠ 0° and the current through it is Ī = 5 A ∠ 90°. What is Z̄? What kind of load is it?
- **2.** A load with Z̄ = 46 Ω ∠ −60° is connected to V̄ = 230 V ∠ 0°. Calculate Ī. Is the current leading or lagging?
- **3.** For a load made of a resistor and an inductor in series, a classmate finds *φ* = −30°. What would you tell them?

<details markdown="1">
<summary>Answers</summary>

- **1.** \|*Z*\| = 50 V / 5 A = 10 Ω and *φ* = 0° − 90° = −90°, so **Z̄ = 10 Ω ∠ −90°**: a **purely capacitive** load, current leading by 90°.
- **2.** *I*<sub>m</sub> = 230 V / 46 Ω = 5 A and *φ*<sub>I</sub> = 0° − (−60°) = +60°, so **Ī = 5 A ∠ 60°**, **leading** by 60°.
- **3.** That there is a sign mistake: a resistor with an inductor is a **resistive-inductive** load, so *φ* must be **positive**. They probably calculated *φ*<sub>I</sub> − *φ*<sub>V</sub>; with *φ*<sub>V</sub> − *φ*<sub>I</sub> they get *φ* = +30°.
</details>
</div>

## The three ideal components

Every AC load can be built from three basic components: **resistor**, **inductor** and **capacitor**. Here we treat them as **ideal**, that is with only one property each: a real inductor, for example, also has the resistance of its winding wire, and its angle is a little less than 90°.

![For R, L and C: at the top the voltage and current phasors with the angle φ, at the bottom the impedance phasor](img/componenti-ideali.svg)

### The resistor

- Voltage and current are **in phase**: *φ* = 0°.
- The impedance is the resistance itself: **Z̄<sub>R</sub> = *R* ∠ 0°**.
- *R* **does not depend on frequency**: the resistor behaves the same way in DC and in AC.

### The inductor

- The current **lags** the voltage **by 90°**, that is by a quarter of a period: *φ* = +90°.
- The magnitude of the impedance is called **inductive reactance** *X*<sub>L</sub>:

> **Inductive reactance:** *X*<sub>L</sub> = 2π · *f* · *L* = *ω* · *L*  (*X*<sub>L</sub> in Ω, *f* in Hz, *L* in henries, H)
>
> **Impedance:** Z̄<sub>L</sub> = *X*<sub>L</sub> ∠ +90°

- *X*<sub>L</sub> is **proportional to frequency**: if *f* doubles, *X*<sub>L</sub> doubles too. The inductor opposes changes in current, and the faster the current changes, the more it opposes them.
- **In DC** (*f* = 0) *X*<sub>L</sub> = 0: the inductor is a **short circuit**, it behaves like a wire.

### The capacitor

- The current **leads** the voltage **by 90°**, that is by a quarter of a period: *φ* = −90°.
- The magnitude of the impedance is called **capacitive reactance** *X*<sub>C</sub>:

> **Capacitive reactance:** *X*<sub>C</sub> = 1 / (2π · *f* · *C*) = 1 / (*ω* · *C*)  (*X*<sub>C</sub> in Ω, *f* in Hz, *C* in farads, F)
>
> **Impedance:** Z̄<sub>C</sub> = *X*<sub>C</sub> ∠ −90°

- *X*<sub>C</sub> is **inversely proportional to frequency**: if *f* doubles, *X*<sub>C</sub> halves. The capacitor charges and discharges every half period, and the faster it does so, the more current flows.
- **In DC** (*f* = 0) *X*<sub>C</sub> becomes infinite: once charged, the capacitor is an **open circuit** and no current flows.

**Watch the units.** In the formulas *L* is in henries and *C* in farads: 1 mH = 10<sup>−3</sup> H, 1 µF = 10<sup>−6</sup> F, 1 nF = 10<sup>−9</sup> F.

### Reactance and impedance are not the same thing

- **Reactance** (*X*<sub>L</sub> or *X*<sub>C</sub>) is a **number** in ohms: it tells **how much** the component limits the current.
- **Impedance** (Z̄<sub>L</sub> or Z̄<sub>C</sub>) is a **phasor**: it tells how much, and also **how** the component shifts the current. Its magnitude is the reactance, \|*Z*<sub>L</sub>\| = *X*<sub>L</sub> and \|*Z*<sub>C</sub>\| = *X*<sub>C</sub>.

So writing "Z̄<sub>L</sub> = 62.8 Ω" is incomplete: the angle is missing. The correct form is *X*<sub>L</sub> = 62.8 Ω or Z̄<sub>L</sub> = 62.8 Ω ∠ 90°.

| Component | Magnitude | Impedance | The current is… | If *f* increases | In DC |
|---|---|---|---|---|---|
| **resistor** | *R* | *R* ∠ 0° | in phase | *R* does not change | *R* |
| **inductor** | *X*<sub>L</sub> = 2π*fL* | *X*<sub>L</sub> ∠ +90° | lagging by 90° | *X*<sub>L</sub> increases | short circuit |
| **capacitor** | *X*<sub>C</sub> = 1 / (2π*fC*) | *X*<sub>C</sub> ∠ −90° | leading by 90° | *X*<sub>C</sub> decreases | open circuit |

### How reactances change with frequency

![As frequency changes: R is constant, X_L is a straight line starting from zero, X_C is a falling hyperbola; the two reactances meet at the frequency f₀](img/reattanza-frequenza.svg)

- *R* is a **horizontal line**: it does not depend on *f*.
- *X*<sub>L</sub> is a **straight line through the origin**: it is zero in DC and keeps increasing.
- *X*<sub>C</sub> is a **hyperbola**: it is huge at low frequencies and approaches zero at high frequencies.

There is a frequency, *f*<sub>0</sub>, at which *X*<sub>L</sub> and *X*<sub>C</sub> are equal: it is the **resonant frequency**, which will be needed for circuits with both L and C.

**Example 1.** A *L* = 200 mH inductor is supplied with V̄ = 230 V ∠ 0° at *f* = 50 Hz.

- **reactance:** *X*<sub>L</sub> = 2π · 50 Hz · 0.2 H ≈ **62.8 Ω**
- **impedance:** **Z̄<sub>L</sub> = 62.8 Ω ∠ 90°**
- **current** (Ohm's law): *I*<sub>m</sub> = 230 V / 62.8 Ω ≈ 3.66 A and *φ*<sub>I</sub> = 0° − 90° = −90°, so **Ī ≈ 3.66 A ∠ −90°**
- **at 100 Hz:** *X*<sub>L</sub> ≈ 125.7 Ω, twice as much

**Example 2.** A *C* = 47 µF capacitor at 50 Hz.

- **reactance:** *X*<sub>C</sub> = 1 / (2π · 50 Hz · 47 · 10<sup>−6</sup> F) ≈ **67.7 Ω**
- **impedance:** **Z̄<sub>C</sub> = 67.7 Ω ∠ −90°**
- **at 100 Hz:** *X*<sub>C</sub> ≈ 33.9 Ω, half as much

### The inverse formulas

From the two reactance formulas you can find any one quantity when you know the other two:

> **Inductor:** *f* = *X*<sub>L</sub> / (2π · *L*) &emsp; *L* = *X*<sub>L</sub> / (2π · *f*)
>
> **Capacitor:** *f* = 1 / (2π · *C* · *X*<sub>C</sub>) &emsp; *C* = 1 / (2π · *f* · *X*<sub>C</sub>)

**Example 3.** At what frequency does the 200 mH inductor have a reactance of 100 Ω? *f* = 100 Ω / (2π · 0.2 H) ≈ **79.6 Hz**.

<div class="riquadro lab" markdown="1">
<p class="tit">Try it in the lab</p>

In the web app [Corrente alternata](/education/TEEA/4MAT/laboratorio/ca/) *(in Italian)*:

- tick **Impedenza Z (carico)**, choose **Induttore** and untick **Scala verticale automatica**;
- increase the **frequency f**: the current gets smaller and smaller, but stays 90° behind;
- choose **Condensatore** and repeat: now the current **increases** with frequency and stays 90° ahead.

In the [Laboratorio delle impedenze](/education/TEEA/4MAT/laboratorio/laboratorio-impedenze/) *(in Italian)*, menu **Impedenza dei componenti**:

- choose **L**, enter *L* in mH and change *f*: below the value of *L* you can read *X*<sub>L</sub> = *ωL*, and below the frequency the value of *ω* = 2π*f*. Do the same with **C** (in µF);
- use it to check **exercises 5–7**. Frequency is entered in Hz (1 kHz = 1000 Hz). In exercise 7 enter the frequency you calculated and check that the reactance is 100 Ω.
</div>

<div class="riquadro domande" markdown="1">
<p class="tit">Got it?</p>

- **1.** An inductor has *X*<sub>L</sub> = 40 Ω at 50 Hz. What is its reactance at 150 Hz? And that of a capacitor with *X*<sub>C</sub> = 40 Ω at 50 Hz?
- **2.** A classmate writes Z̄<sub>C</sub> = 50 Ω. What is missing?
- **3.** A 12 V DC source supplies a lamp with a capacitor in series. Does the lamp stay on? And if there is an inductor instead of the capacitor?

<details markdown="1">
<summary>Answers</summary>

- **1.** The frequency triples: *X*<sub>L</sub> triples and becomes **120 Ω**; *X*<sub>C</sub> becomes one third, about **13.3 Ω**.
- **2.** The angle: 50 Ω is the reactance *X*<sub>C</sub>, the impedance is **Z̄<sub>C</sub> = 50 Ω ∠ −90°**.
- **3.** With the capacitor, **no**: as soon as it is charged it is an open circuit and the current stops. With the inductor, **yes**: in DC it is a short circuit, as if it were not there.
</details>
</div>

<div class="nuova-pagina"></div>

## Part A — Series circuits

<div class="riquadro regole" markdown="1">
<p class="tit">The series rule</p>

- The components are one after the other: **the same current** Ī flows through all of them.
- **The impedances** add up as phasors, that is tip to tail: this gives the **impedance triangle**.
- The current is then found from Z̄ with Ohm's law.
</div>

### The total reactance *X*

The resistance is a **horizontal** phasor, the reactances are **vertical** phasors. First of all, add up the vertical arrows: the result is called **total reactance** *X*.

- *X*<sub>L</sub> points **upwards**: it enters the sum with a **+** sign.
- *X*<sub>C</sub> points **downwards**: it enters the sum with a **−** sign.

| Series circuit | Vertical arrows | Total reactance *X* | Sign of *X* | Angle *φ* |
|---|---|---|---|---|
| **RL** | only *X*<sub>L</sub>, upwards | *X* = *X*<sub>L</sub> | positive | between 0° and +90° |
| **RC** | only *X*<sub>C</sub>, downwards | *X* = −*X*<sub>C</sub> | negative | between −90° and 0° |
| **RLC** | *X*<sub>L</sub> up and *X*<sub>C</sub> down | *X* = *X*<sub>L</sub> − *X*<sub>C</sub> | + if *X*<sub>L</sub> > *X*<sub>C</sub><br>− if *X*<sub>L</sub> < *X*<sub>C</sub><br>0 if they are equal | same sign as *X* |

For example, with *X*<sub>L</sub> = 20 Ω and *X*<sub>C</sub> = 70 Ω: *X* = 20 Ω − 70 Ω = −50 Ω. The minus sign says that the capacitor arrow is longer: the capacitor prevails.

### The impedance triangle

The horizontal arrow *R* and the vertical arrow *X*, placed tip to tail, form a right triangle, the **impedance triangle**: the legs are *R* and *X*, the hypotenuse is Z̄.

![Impedance triangle: R horizontal, X_L upwards, X_C downwards, Z̄ is the hypotenuse and φ the angle between R and Z̄](img/triangolo-impedenza.svg)

> **Magnitude (Pythagoras):** \|*Z*\| = √(*R*² + *X*²)
>
> **Angle:** *φ* = tan⁻¹(*X* / *R*)

When calculating *φ*, use *X* **with its sign**: if *X* is negative the calculator gives a negative angle, and that is correct, because the circuit is capacitive.

**Watch out: magnitudes do not add up.** A 60 Ω resistor in series with an 80 Ω reactance does not give 140 Ω, but 100 Ω. Magnitudes add up only when the phasors have the same angle, as with several resistors in series.

The same is true for **voltages**: multiplying each side of the triangle by *I*<sub>m</sub> gives the voltage triangle, with *V*<sub>R</sub> = *R* · *I*<sub>m</sub> and *V*<sub>L</sub> = *X*<sub>L</sub> · *I*<sub>m</sub>. If you measure the peak voltages across the single components with the oscilloscope, their sum is **larger** than *V*<sub>m</sub>: it must be done with Pythagoras.

### RL series circuit

![RL series circuit between terminals A and B](img/serie-RL.svg)

**Example.** *R* = 60 Ω and *L* = 127.3 mH in series, at the frequency *f* = 100 Hz.

- **total reactance:** *X* = *X*<sub>L</sub> = 2π · 100 Hz · 0.1273 H ≈ **80 Ω**
- **magnitude:** \|*Z*\| = √(60² + 80²) = **100 Ω**
- **angle:** *φ* = tan⁻¹(80 / 60) ≈ **53.1°**
- **impedance:** **Z̄ = 100 Ω ∠ 53.1°**, a **resistive-inductive** load
- **with *V*<sub>m</sub> = 50 V:** *I*<sub>m</sub> = 50 V / 100 Ω = 0.5 A, lagging by 53.1°. Across the components there are *V*<sub>R</sub> = 30 V and *V*<sub>L</sub> = 40 V: 30 + 40 = 70 V, but √(30² + 40²) = 50 V, as it should be.

### RC series circuit

![RC series circuit between terminals A and B](img/serie-RC.svg)

**Example.** *R* = 30 Ω in series with a capacitor with *X*<sub>C</sub> = 40 Ω (for example *C* = 79.6 µF at 50 Hz).

- **total reactance:** *X* = −*X*<sub>C</sub> = **−40 Ω** (the *X*<sub>C</sub> arrow points downwards)
- **magnitude:** \|*Z*\| = √(30² + 40²) = **50 Ω** (squaring removes the minus sign)
- **angle:** *φ* = tan⁻¹(−40 / 30) ≈ **−53.1°**
- **impedance:** **Z̄ = 50 Ω ∠ −53.1°**, a **resistive-capacitive** load: the current leads by 53.1°

### RLC series circuit

![RLC series circuit between terminals A and B](img/serie-RLC.svg)

Both reactances are there: *X* = *X*<sub>L</sub> − *X*<sub>C</sub>. The **sign of *X*** decides the type of load:

- *X* > 0: the inductor prevails, the circuit is **resistive-inductive**;
- *X* < 0: the capacitor prevails, the circuit is **resistive-capacitive**;
- *X* = 0: the reactances cancel out and the circuit is **resistive** (this is resonance, in the next paragraph).

So in series the **larger** reactance prevails.

**Example.** *R* = 50 Ω, *X*<sub>L</sub> = 20 Ω and *X*<sub>C</sub> = 70 Ω in series.

- **total reactance:** *X* = 20 Ω − 70 Ω = **−50 Ω**: the capacitor prevails
- **magnitude:** \|*Z*\| = √(50² + 50²) ≈ **70.7 Ω**
- **angle:** *φ* = tan⁻¹(−50 / 50) = **−45°**
- **impedance:** **Z̄ ≈ 70.7 Ω ∠ −45°**, a **resistive-capacitive** load
- **with *V*<sub>m</sub> = 230 V:** *I*<sub>m</sub> = 230 V / 70.7 Ω ≈ 3.25 A, leading by 45°

### Series resonance

*X*<sub>L</sub> increases with frequency and *X*<sub>C</sub> decreases, so there is a frequency at which they are equal: it is the crossing point *f*<sub>0</sub> in the reactance graph. Setting 2π*fL* = 1 / (2π*fC*) gives:

> **Resonant frequency:** *f*<sub>0</sub> = 1 / (2π · √(*L* · *C*))

At the resonant frequency, in an RLC series circuit:

- the total reactance is zero, *X* = 0, and the impedance is just the resistance: **Z̄ = *R* ∠ 0°**;
- \|*Z*\| is **as small as possible**, so the current is **as large as possible**, *I*<sub>m</sub> = *V*<sub>m</sub> / *R*;
- the current is **in phase** with the voltage.

**Below** *f*<sub>0</sub> the capacitor prevails and the circuit is resistive-capacitive; **above** *f*<sub>0</sub> the inductor prevails and the circuit is resistive-inductive. This is how a circuit "picks" a frequency, for example when a radio tunes in to a station.

**Example.** *R* = 10 Ω, *L* = 40 mH and *C* = 4.7 µF in series, supplied with *V*<sub>m</sub> = 10 V.

- **resonance:** *f*<sub>0</sub> = 1 / (2π · √(0.04 H · 4.7 · 10<sup>−6</sup> F)) ≈ **367 Hz**
- **at *f*<sub>0</sub>:** Z̄ = 10 Ω ∠ 0° and *I*<sub>m</sub> = 10 V / 10 Ω = **1 A**, in phase
- **at 1 kHz:** *X*<sub>L</sub> ≈ 251.3 Ω and *X*<sub>C</sub> ≈ 33.9 Ω, so *X* ≈ 217.5 Ω, \|*Z*\| ≈ 217.7 Ω and *φ* = tan⁻¹(217.5 / 10) ≈ 87.4°: the circuit is almost purely inductive and the current drops to about 46 mA

<div class="riquadro lab" markdown="1">
<p class="tit">Try it in the lab</p>

In the [Laboratorio delle impedenze](/education/TEEA/4MAT/laboratorio/laboratorio-impedenze/) *(in Italian)*, menu **Impedenza dei componenti**:

- choose **RL** and **In serie**, then *f* = 100 Hz, *R* = 60 Ω and *L* = 127.3 mH: the arrows of *R* and *X*<sub>L</sub> are already tip to tail and Z̄ is about 100 Ω ∠ 53.1°. Drag the tip of an arrow and watch how the triangle changes;
- choose **RLC** and **In serie** with *R* = 10 Ω, *L* = 40 mH and *C* = 4.7 µF, then press **Porta f alla risonanza**: Z̄ lies on the horizontal axis. Move *f* below and above *f*<sub>0</sub> and see which way Z̄ goes;
- check **exercises 8–11** with the settings given in the exercise sheet.

In the web app [Corrente alternata](/education/TEEA/4MAT/laboratorio/ca/) *(in Italian)* choose **RLC serie**, untick **Scala verticale automatica** and press **Porta f alla risonanza**: the current is as high as possible and in phase with the voltage. Moving away from *f*<sub>0</sub>, in either direction, it gets smaller and shifts.
</div>

<div class="riquadro domande" markdown="1">
<p class="tit">Got it?</p>

- **1.** In an RL series circuit *R* = 30 Ω and *X*<sub>L</sub> = 40 Ω. What are \|*Z*\| and *φ*?
- **2.** In an RL series circuit the oscilloscope shows a peak of 6 V across the resistor and 8 V across the inductor. What is *V*<sub>m</sub> across the whole series?
- **3.** An RLC series circuit has *R* = 20 Ω and *X*<sub>L</sub> = *X*<sub>C</sub> = 100 Ω and is supplied with *V*<sub>m</sub> = 100 V. What is *I*<sub>m</sub>? How is the current shifted?

<details markdown="1">
<summary>Answers</summary>

- **1.** \|*Z*\| = √(30² + 40²) = **50 Ω** and *φ* = tan⁻¹(40 / 30) ≈ **53.1°**.
- **2.** **10 V**, not 14 V: the two voltages are 90° apart and add up with Pythagoras, √(6² + 8²) = 10 V.
- **3.** *X* = 100 − 100 = 0: the circuit is at resonance and Z̄ = 20 Ω ∠ 0°. The current is **5 A, in phase** with the voltage.
</details>
</div>

<div class="nuova-pagina"></div>

## Part B — Parallel circuits

<div class="riquadro regole" markdown="1">
<p class="tit">The parallel rule</p>

- The components are connected to the same two terminals: they have **the same voltage** V̄ across them.
- **The branch currents** add up as phasors, that is tip to tail: this gives the **current triangle**.
- The impedances are **not** placed tip to tail: Z̄ is found at the end, from the total current, with Ohm's law.
</div>

### The branch currents

The voltage is the same for all branches, so it is taken as the reference: V̄ = *V*<sub>m</sub> ∠ 0°. Each branch draws its own current, calculated with Ohm's law, and shifts it in its own way:

| Branch | Magnitude of the current | Angle | The current is… | Direction of the arrow |
|---|---|---|---|---|
| **resistor** | *I*<sub>R</sub> = *V*<sub>m</sub> / *R* | 0° | in phase with the voltage | horizontal, to the right |
| **inductor** | *I*<sub>L</sub> = *V*<sub>m</sub> / *X*<sub>L</sub> | −90° | lagging by 90° | vertical, **downwards** |
| **capacitor** | *I*<sub>C</sub> = *V*<sub>m</sub> / *X*<sub>C</sub> | +90° | leading by 90° | vertical, **upwards** |

Watch the direction: in parallel the **inductor** current points **down** and the **capacitor** current points **up**, the opposite of the reactances in the series triangle. The vertical currents add up with their sign: the **reactive current** is *I*<sub>C</sub> − *I*<sub>L</sub>.

| Parallel circuit | Reactive current *I*<sub>C</sub> − *I*<sub>L</sub> | Current angle *φ*<sub>I</sub> | Impedance angle *φ* = −*φ*<sub>I</sub> |
|---|---|---|---|
| **RL** | −*I*<sub>L</sub> (negative) | negative | positive: resistive-inductive |
| **RC** | +*I*<sub>C</sub> (positive) | positive | negative: resistive-capacitive |
| **RLC** | *I*<sub>C</sub> − *I*<sub>L</sub> | same sign as *I*<sub>C</sub> − *I*<sub>L</sub> | opposite sign |

### The current triangle

The horizontal arrow *I*<sub>R</sub> and the vertical reactive current, placed tip to tail, form a right triangle, the **current triangle**: the hypotenuse is the total current Ī.

![Current triangle: Ī_R in phase with V̄, Ī_L downwards or Ī_C upwards, Ī is the hypotenuse and φ_I its angle](img/triangolo-correnti.svg)

> **Total current (Pythagoras):** *I*<sub>m</sub> = √(*I*<sub>R</sub>² + (*I*<sub>C</sub> − *I*<sub>L</sub>)²)
>
> **Current angle:** *φ*<sub>I</sub> = tan⁻¹((*I*<sub>C</sub> − *I*<sub>L</sub>) / *I*<sub>R</sub>)
>
> **Impedance (Ohm's law):** \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub>  and  *φ* = *φ*<sub>V</sub> − *φ*<sub>I</sub> = 0° − *φ*<sub>I</sub> = −*φ*<sub>I</sub>

Without a capacitor set *I*<sub>C</sub> = 0, without an inductor *I*<sub>L</sub> = 0.

**Watch out: the impedance of a parallel circuit is smaller than that of each branch.** Every extra branch gives the current one more path, so the total current increases and \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub> decreases.

### RL parallel circuit

![RL parallel circuit between terminals A and B, with the currents of the two branches](img/parallelo-RL.svg)

**Example.** *R* = 60 Ω and an inductor with *X*<sub>L</sub> = 80 Ω in parallel, supplied with V̄ = 240 V ∠ 0°.

- **branch currents:** *I*<sub>R</sub> = 240 V / 60 Ω = **4 A** (at 0°) and *I*<sub>L</sub> = 240 V / 80 Ω = **3 A** (at −90°)
- **reactive current:** *I*<sub>C</sub> − *I*<sub>L</sub> = 0 − 3 A = **−3 A**
- **total current:** *I*<sub>m</sub> = √(4² + 3²) = **5 A** and *φ*<sub>I</sub> = tan⁻¹(−3 / 4) ≈ **−36.9°**
- **impedance:** \|*Z*\| = 240 V / 5 A = **48 Ω** and *φ* = 0° − (−36.9°) = **+36.9°**, so **Z̄ = 48 Ω ∠ 36.9°**, a **resistive-inductive** load

48 Ω is less than both 60 Ω and 80 Ω, as it must be in parallel.

### RC parallel circuit

![RC parallel circuit between terminals A and B, with the currents of the two branches](img/parallelo-RC.svg)

**Example.** *R* = 50 Ω and a capacitor with *X*<sub>C</sub> = 20 Ω in parallel, supplied with V̄ = 100 V ∠ 0°.

- **branch currents:** *I*<sub>R</sub> = 100 V / 50 Ω = **2 A** (at 0°) and *I*<sub>C</sub> = 100 V / 20 Ω = **5 A** (at +90°)
- **reactive current:** *I*<sub>C</sub> − *I*<sub>L</sub> = 5 A − 0 = **+5 A**
- **total current:** *I*<sub>m</sub> = √(2² + 5²) ≈ **5.39 A** and *φ*<sub>I</sub> = tan⁻¹(5 / 2) ≈ **68.2°**
- **impedance:** \|*Z*\| = 100 V / 5.39 A ≈ **18.6 Ω** and *φ* ≈ **−68.2°**, so **Z̄ ≈ 18.6 Ω ∠ −68.2°**, a **resistive-capacitive** load

### RLC parallel circuit

Ī<sub>L</sub> points downwards and Ī<sub>C</sub> upwards: the two currents **subtract**, and what counts is the difference *I*<sub>C</sub> − *I*<sub>L</sub>. In parallel the component with the **smaller** reactance prevails, because it draws more current: the opposite of what happens in series.

**Example.** *R* = 100 Ω, *X*<sub>L</sub> = 50 Ω and *X*<sub>C</sub> = 25 Ω in parallel, with V̄ = 100 V ∠ 0°.

- **branch currents:** *I*<sub>R</sub> = 1 A, *I*<sub>L</sub> = 2 A, *I*<sub>C</sub> = 4 A
- **reactive current:** *I*<sub>C</sub> − *I*<sub>L</sub> = 4 A − 2 A = **+2 A**: the capacitor prevails
- **total current:** *I*<sub>m</sub> = √(1² + 2²) ≈ **2.24 A** and *φ*<sub>I</sub> = tan⁻¹(2 / 1) ≈ **63.4°**
- **impedance:** \|*Z*\| = 100 V / 2.24 A ≈ **44.7 Ω** and *φ* ≈ **−63.4°**: a **resistive-capacitive** load

### Parallel resonance

When *X*<sub>L</sub> = *X*<sub>C</sub> the currents of L and C are equal and opposite and cancel out: the total current is just *I*<sub>R</sub>, the smallest possible, and the impedance is *R*, the largest possible. This happens at the same frequency *f*<sub>0</sub> = 1 / (2π√(*LC*)) as in series, but with the opposite effect.

<div class="riquadro lab" markdown="1">
<p class="tit">Try it in the lab</p>

In the [Laboratorio delle impedenze](/education/TEEA/4MAT/laboratorio/laboratorio-impedenze/) *(in Italian)*, menu **Impedenza dei componenti**:

- choose **RL** and **In parallelo** with *f* = 50 Hz, *R* = 60 Ω and *L* = 254.6 mH (that is *X*<sub>L</sub> = 80 Ω): Z̄ is about 48 Ω ∠ 36.9°, as in the example;
- look at the plane: the branch impedances are **dashed** because in parallel they are not placed tip to tail. The lab shows impedances, not currents: **the current triangle must be drawn on paper**, and the lab is used to check \|*Z*\| and *φ*;
- try **RLC** in parallel and press **Porta f alla risonanza**: Z̄ lies on the horizontal axis and its magnitude becomes as large as possible;
- check **exercises 12 and 13** with the settings given in the exercise sheet.
</div>

<div class="riquadro domande" markdown="1">
<p class="tit">Got it?</p>

- **1.** A 30 Ω resistor and an inductor with *X*<sub>L</sub> = 40 Ω are in parallel, with V̄ = 120 V ∠ 0°. Calculate the branch currents, the total current and Z̄.
- **2.** Two parallel branches draw 3 A and 4 A (peak values). Why is the total current not 7 A?
- **3.** In an RLC parallel circuit *X*<sub>L</sub> = 20 Ω and *X*<sub>C</sub> = 80 Ω. Is the circuit resistive-inductive or resistive-capacitive? And if they were in series?

<details markdown="1">
<summary>Answers</summary>

- **1.** *I*<sub>R</sub> = 4 A and *I*<sub>L</sub> = 3 A; *I*<sub>m</sub> = 5 A with *φ*<sub>I</sub> = tan⁻¹(−3 / 4) ≈ −36.9°; **Z̄ = 24 Ω ∠ 36.9°**.
- **2.** Because the two currents are shifted: they add up as phasors. If they were 90° apart the sum would be √(3² + 4²) = 5 A; you get 7 A only if they are in phase, for example with two resistors.
- **3.** In parallel the smaller reactance prevails, that is the inductor: **resistive-inductive**. In series the larger one prevails, that is the capacitor: **resistive-capacitive**.
</details>
</div>

## Series and parallel compared

| | **Series** | **Parallel** |
|---|---|---|
| **What is the same for all** | the current Ī | the voltage V̄ |
| **What adds up, tip to tail** | the impedances (and the voltages) | the branch currents |
| **The triangle** | impedance triangle: *R*, *X*, Z̄ | current triangle: *I*<sub>R</sub>, *I*<sub>C</sub> − *I*<sub>L</sub>, Ī |
| **Arrow of L** | *X*<sub>L</sub> upwards | *I*<sub>L</sub> downwards |
| **Arrow of C** | *X*<sub>C</sub> downwards | *I*<sub>C</sub> upwards |
| **How to find Z̄** | straight away: \|*Z*\| = √(*R*² + *X*²), *φ* = tan⁻¹(*X* / *R*) | at the end: \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub>, *φ* = −*φ*<sub>I</sub> |
| **Between L and C, the winner is** | the larger reactance | the smaller reactance |
| **At resonance** | \|*Z*\| = *R* minimum, maximum current | \|*Z*\| = *R* maximum, minimum current |

## Summary

- The impedance **Z̄ = \|*Z*\| ∠ *φ*** describes an AC load: the magnitude \|*Z*\| = *V*<sub>m</sub> / *I*<sub>m</sub> tells how much it limits the current, the angle *φ* = *φ*<sub>V</sub> − *φ*<sub>I</sub> by how much it shifts it.
- *φ* > 0: inductive load, current lagging. *φ* < 0: capacitive load, current leading. With R, L and C \|*φ*\| does not exceed 90°.
- Resistor *R* ∠ 0°; inductor *X*<sub>L</sub> ∠ +90°, with *X*<sub>L</sub> = 2π*fL* increasing with *f*; capacitor *X*<sub>C</sub> ∠ −90°, with *X*<sub>C</sub> = 1 / (2π*fC*) decreasing with *f*.
- **In series** impedances add tip to tail: total reactance *X* = *X*<sub>L</sub> − *X*<sub>C</sub>, impedance triangle, \|*Z*\| = √(*R*² + *X*²) and *φ* = tan⁻¹(*X* / *R*). At resonance *X* = 0 and the current is at its maximum.
- **In parallel** the branch currents add up: current triangle, then Z̄ is found with Ohm's law. At resonance the current is at its minimum.

<!-- PDF:FINE -->

**What comes next.** *R* and *X* are the projections of Z̄ on the horizontal and vertical axes. The **forma complessa** checkbox of the Laboratorio delle impedenze already uses them: it will be needed in the lesson on complex numbers.

---

📐 All the formulas on one page: [impedance formula sheet](pdf/02-formulario-impedenza.pdf) *(in Italian)*.

✏️ To practise: [exercises on impedance and phasors](/education/TEEA/4MAT/materiali/esercitazione-impedenze-4MAT.pdf) (13 exercises) and [solutions](/education/TEEA/4MAT/materiali/soluzioni-esercitazione-impedenze-4MAT.pdf) *(in Italian)*.

➡️ To check your results use the web apps [Laboratorio delle impedenze](/education/TEEA/4MAT/laboratorio/laboratorio-impedenze/) and [Corrente alternata](/education/TEEA/4MAT/laboratorio/ca/) *(in Italian)*.

[← Back to TEEA — 4MAT](/education/TEEA/4MAT/index.en.html)
