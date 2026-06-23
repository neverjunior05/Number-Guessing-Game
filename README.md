# 🎯 Number Guessing Game

A polished, fully-featured number guessing game built with **React + TypeScript + Tailwind CSS**. The computer picks a random number within a range based on your chosen difficulty, and you try to guess it with the help of "too high" / "too low" hints. Track your attempts, view guess history, and enjoy smooth animations on every interaction.

---

## ✨ Features

- 🎮 **Three difficulty levels**
  - **Easy** — 1 to 50, 10 attempts 🌱
  - **Medium** — 1 to 100, 8 attempts 🔥
  - **Hard** — 1 to 500, 12 attempts 💎
- 💡 Real-time hints after every guess: **Too High**, **Too Low**, or **Correct!**
- 📊 Live attempts counter with color-coded progress bar
- 📜 Scroll of guess history (tagged with directional arrows ↑↓✓)
- ✅ Robust input validation:
  - Rejects empty input
  - Rejects non-numeric / non-integer input
  - Rejects numbers outside the valid range
  - Rejects duplicate guesses (no wasting attempts!)
- ⌨️ Full keyboard support — press **Enter** to submit
- 🎞️ Smooth animations:
  - Shake on wrong / invalid guess
  - Pop-in celebration on correct guess
  - Confetti rain on victory 🎉
  - Fade-in for history items
- ♿ Accessible — ARIA live regions, proper labels, semantic HTML, high contrast
- 📱 Fully responsive — looks great on mobile, tablet, and desktop
- 🔄 "Play Again" reset that generates a fresh random number
- 🎨 Modern UI with soft shadows, gradient accents, and CSS custom properties for easy theming

---

## 📁 Project Structure

```
.
├── index.html               # Root HTML template
├── src/
│   ├── main.tsx             # React entry point
│   ├── App.tsx              # Main game component (all logic + UI)
│   ├── index.css            # Tailwind imports + custom keyframe animations
│   └── utils/
│       └── cn.ts            # Utility helper
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md                # You are here
```

---

## 🚀 How to Run Locally

This project uses **Vite** for blazing-fast development. No backend required.

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or newer recommended)
- npm (comes with Node.js)

### Steps

```bash
# 1. Install dependencies
npm install

# 2. Start the dev server
npm run dev

# 3. Open your browser and visit the URL printed in your terminal
#    (usually http://localhost:5173)
```

### Build for production

```bash
npm run build
npm run preview   # serve the built dist folder locally
```

> If you prefer, you can also open the built `dist/index.html` directly in a browser after running `npm run build` — it is self-contained.

---

## 🧠 How the Game Logic Works

### Random number generation
The secret number is generated using the **Web Crypto API** (`window.crypto.getRandomValues`) for fair, uniformly distributed randomness, with a `Math.random()` fallback for older environments.

### Hint system
After each guess the game compares your number to the target:
| Condition    | Hint             | UI Indicator |
|--------------|------------------|--------------|
| `guess > target` | "Too high — try lower" | Red with ↓ arrow |
| `guess < target` | "Too low — try higher" | Blue with ↑ arrow |
| `guess === target` | "Correct!" | Green with ✓ + confetti |

### Validation rules (in order)
1. Input must not be empty.
2. Input must parse as a valid whole integer.
3. Input must be within the difficulty range (e.g., 1–100 for Medium).
4. Input must not match any previously submitted guess.
5. Remaining attempts must not be exhausted.

If validation fails, the input shakes, the field is outlined, and a clear inline error message is shown (announced via ARIA live region for screen readers).

### Win / Lose conditions
- **Win:** Guess the target within the maximum number of attempts.
- **Lose:** Exhaust all attempts without guessing correctly (the game reveals the answer).

### Difficulty can only be changed between rounds
(Or before the first guess of a new round — prevents cheating mid-game!)

---

## 🛠️ Skills Demonstrated

| Skill | Where it appears |
|---|---|
| **React hooks** (`useState`, `useEffect`, `useRef`, `useCallback`) | State management, focus control, memoized handlers throughout `App.tsx` |
| **TypeScript types & interfaces** | `GameState`, `GuessRecord`, `DifficultyConfig`, `HintType`, etc. |
| **Conditionals** | Guess comparison, validation flow, conditional rendering & styling |
| **Loops / iteration** | Rendering guess history (`Array.map`), generating confetti pieces, building difficulty buttons |
| **Input validation** | `validateInput()` function with layered checks |
| **Modular functions** | `generateNumber()`, `createInitialState()`, `validateInput()`, `checkGuess()`, `resetGame()` |
| **Centralized game state** | All game data lives in a single `GameState` object, no scattered globals |
| **DOM manipulation / refs** | Auto-focusing input after submissions & resets |
| **Responsive CSS** | Tailwind utility classes with `sm:` breakpoints, Flex/Grid layouts |
| **CSS animations** | Custom `@keyframes` for shake, pop, fade-in, and confetti in `index.css` |
| **Accessibility** | `aria-live`, `aria-pressed`, `aria-invalid`, `aria-describedby`, semantic labels, keyboard support |
| **Theming with CSS variables** | Colors, radii, and shadows defined in `:root` |

---

## 🖼️ Screenshots

<!-- Screenshots placeholder — replace with your own images! -->

| Mobile | Desktop |
|---|---|
| ![Mobile screenshot placeholder](./screenshots/mobile.png) | ![Desktop screenshot placeholder](./screenshots/desktop.png) |

> 💡 To add real screenshots, create a `screenshots/` folder and drop images in, then update the paths above.

---

## 🔮 Possible Future Improvements

- 🏆 **Leaderboard / high-score table** using `localStorage` (best attempts per difficulty)
- 🔊 **Sound effects** for correct guesses, errors, and victories (with mute toggle)
- 🌙 **Dark mode** toggle with CSS variable swap
- 🌡️ **Warmer / Colder hints** — tell the player if they're getting closer or farther
- 👤 **Multiplayer mode** (two players pick numbers for each other)
- 📈 **Stats dashboard** — total games played, win rate, average attempts
- 🏅 **Achievement badges** (e.g., "First try!", "Perfect game (Hard)", "10-game streak")
- 🌐 **Internationalization** (multi-language support)
- 🎨 **Custom range** — let the player type in their own min/max

---

## 📝 License

Feel free to use this as a learning project, starter template, or just a fun time-waster. MIT Licensed — go wild.

---

*Built with ☕ and a love for clean, approachable UI.*
