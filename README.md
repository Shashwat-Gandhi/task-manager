# 🪨 Boulder Tasks

> A gamified task manager where your to-dos are boulders stacked on top of a little man — and he needs your help to crush them before they crush him.

![HTML](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![No Dependencies](https://img.shields.io/badge/Dependencies-None-brightgreen)

---

## 💡 The Concept

You're a small man in a hard hat. Piled on top of you: **boulders** — each one a task you need to do. The more boulders you add, the more he **buckles under the weight**: his knees bend, his arms tremble, sweat drips from his face, and he screams for help. Behind the boulders sits the **TASK-O-MATIC 3000**, a machine that keeps spitting out new boulders (recurring tasks) on a schedule. If you don't crush a recurring boulder in time, the machine spits out another one that **merges** into the existing boulder, making it bigger and harder to ignore.

When you finally complete a task, the boulder gets **crushed** with a satisfying animation, rolls behind the man, and falls into the **Rubble Pit** — a graveyard of everything you've conquered. Click the pit anytime to look back at all your completed tasks.

---

## ✨ Features

### 🏔️ Boulder System
- **Create boulders** — each task becomes a boulder with a name, size, category, and optional recurrence
- **3 sizes** — Small (low priority), Medium (normal), Large (high priority)
- **6 categories** — General, Health, Work, Home, Learning, Social — each with a unique boulder color
- **Click any boulder** to see its details and crush it

### 🔄 Same-Name Merging
- Create a task with the **same name** as an existing uncrushed boulder and they **merge into one bigger boulder**
- Sizes combine: a Small (weight 1) + Medium (weight 2) = Large (weight 3)
- Keep adding and the boulder grows beyond Large into **Huge** and **Massive** territory
- The machine display flashes **"MERGE!"** when boulders combine

### 🏭 The Machine (TASK-O-MATIC 3000)
- Recurring tasks are automatically re-spit by the machine on a configurable schedule (daily, every 3 days, weekly, monthly, etc.)
- If a recurring task isn't completed before the next cycle, the machine spits another boulder that **merges** into the existing one — it grows bigger
- Machine shakes and smokes when active
- Spinning gears, smokestack, LED status display

### 💥 Crushing Tasks
- Hit **"✅ CRUSH IT!"** on any boulder to complete it
- The boulder animates — it shrinks, spins, and flies into the rubble pit
- Particle effects burst out on impact
- Recurring tasks will respawn from the machine after their interval

### 🕳️ The Rubble Pit
- Click the pit to see **every task you've ever completed**
- Each entry shows: task name, category, completion date, merge count, and whether it was recurring
- Your personal history of conquered boulders

### 🎮 The Scene
- Animated **pixel-art character** with a hard hat, expressive eyes, and arms raised holding boulders
- **5 stress levels** — as total weight grows, the character reacts:
  - 💤 *Chillin'* — no boulders, arms relaxed, happy face
  - 😊 *I got this* — light load, slight arm raise, confident
  - 😰 *Getting heavy...* — moderate load, trembling arms, sweat drops, worried eyes
  - 😫 *Can't hold much longer!* — heavy load, buckling knees, grimacing, panic eyes
  - 🆘 *HELP ME!* — overloaded, shaking violently, screaming, wide terror-eyes, full sweat
- Boulders **stack directly on the character** in a pile — not scattered around the scene
- Drifting clouds across a dusk sky
- Overdue recurring boulders **pulse red** to grab attention
- Fully responsive — works on desktop and mobile

---

## 🚀 Getting Started

**Zero dependencies. No build step. Just open it.**

### Option 1: Open the file directly
```
Just double-click index.html in your browser.
```

### Option 2: Use a local server
```bash
# Using npx (Node.js)
npx serve

# Using Python
python -m http.server 5500

# Using VS Code
# Install "Live Server" extension → right-click index.html → "Open with Live Server"
```

---

## 📁 Project Structure

```
task-manager/
├── index.html      # Page structure, scene layout, modals
├── styles.css      # All visuals — character, boulders, machine, animations
├── app.js          # Application logic — tasks, merging, recurring engine, storage
└── README.md
```

No frameworks. No bundlers. No `node_modules`. Just three files.

---

## 🎮 How to Use

| Action | How |
|--------|-----|
| **Add a task** | Click the orange **"+ NEW BOULDER"** button (bottom-right) |
| **View a task** | Click any boulder in the field |
| **Complete a task** | Click a boulder → hit **"✅ CRUSH IT!"** |
| **View completed tasks** | Click the **Rubble Pit** (bottom-left) |
| **Close any modal** | Click outside it or press **Escape** |

---

## ⚖️ Boulder Weight System

Boulders have a numeric **weight** that determines their visual size:

| Weight | Display Size | Label |
|--------|-------------|-------|
| 1 | Small | Small |
| 2 | Medium | Medium |
| 3 | Large | Large |
| 4–5 | Large + visually grown | Huge |
| 6+ | Large + max growth | Massive |

When boulders merge (same name or recurring re-fire), their weights **add up**:

```
"Clean room" (Small, wt:1) + "Clean room" (Medium, wt:2) = "Clean room" (Large, wt:3)
"Clean room" (Large, wt:3) + "Clean room" (Large, wt:3) = "Clean room" (Massive, wt:6)
```

---

## 😰 Stress System

The character's visual state changes based on the **total weight** of all active boulders:

| Total Weight | Stress Level | Character Reaction |
|-------------|-------------|-------------------|
| 0 | 💤 Chillin' | Relaxed idle, arms down, smiling |
| 1–3 | 😊 I got this | Arms slightly raised, confident stance |
| 4–8 | 😰 Getting heavy... | Trembling arms, sweat drops, worried eyes |
| 9–15 | 😫 Can't hold much longer! | Buckling knees, grimacing, panic pupils |
| 16+ | 🆘 HELP ME! | Violent shaking, screaming, wide eyes, full sweat |

The stress label updates in real time below the character. Crush boulders to reduce weight and calm him down!

---

## 💾 Data Storage

All data is stored in your browser's **localStorage** — no accounts, no servers, no tracking.

| Key | Contents |
|-----|----------|
| `boulder_tasks` | Active tasks (boulders on screen + hidden recurring) |
| `boulder_completed` | Completed tasks (rubble pit history) |

To reset everything: open browser DevTools → Console → run:
```js
localStorage.clear(); location.reload();
```

---

## 🛠️ Tech Stack

- **HTML5** — semantic structure
- **CSS3** — all animations, gradients, the character, and scene (pure CSS, no images)
- **Vanilla JavaScript** — ES6 class-based architecture, no dependencies
- **localStorage** — client-side persistence
- **Google Fonts** — Press Start 2P (retro displays) + Fredoka One (UI text)

---

## 📄 License

This is a personal project. Use it however you like.
