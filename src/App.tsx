import { useState, useEffect, useRef, useCallback } from "react";

/* ========================================
   Types & Interfaces
   ======================================== */
type Difficulty = "easy" | "medium" | "hard";
type GameStatus = "playing" | "won" | "lost";
type HintType = "high" | "low" | "correct" | "error" | "idle";

interface DifficultyConfig {
  label: string;
  min: number;
  max: number;
  maxAttempts: number;
  emoji: string;
  color: string;
}

interface GuessRecord {
  value: number;
  hint: "high" | "low" | "correct";
}

interface GameState {
  target: number;
  attempts: number;
  history: GuessRecord[];
  difficulty: Difficulty;
  status: GameStatus;
  message: string;
  hintType: HintType;
  error: string;
}

/* ========================================
   Game Configuration
   ======================================== */
const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: "Easy",
    min: 1,
    max: 50,
    maxAttempts: 10,
    emoji: "🌱",
    color: "from-emerald-400 to-green-500",
  },
  medium: {
    label: "Medium",
    min: 1,
    max: 100,
    maxAttempts: 8,
    emoji: "🔥",
    color: "from-amber-400 to-orange-500",
  },
  hard: {
    label: "Hard",
    min: 1,
    max: 500,
    maxAttempts: 12,
    emoji: "💎",
    color: "from-rose-400 to-red-500",
  },
};

/* ========================================
   Utility Functions
   ======================================== */

/**
 * Generates a cryptographically random integer between min and max (inclusive).
 * Uses the Web Crypto API when available for fair randomness.
 */
function generateNumber(min: number, max: number): number {
  const range = max - min + 1;
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const buffer = new Uint32Array(1);
    window.crypto.getRandomValues(buffer);
    return min + (buffer[0] % range);
  }
  // Fallback
  return Math.floor(Math.random() * range) + min;
}

/**
 * Creates a fresh game state for the given difficulty.
 */
function createInitialState(difficulty: Difficulty): GameState {
  const config = DIFFICULTIES[difficulty];
  return {
    target: generateNumber(config.min, config.max),
    attempts: 0,
    history: [],
    difficulty,
    status: "playing",
    message: `I'm thinking of a number between ${config.min} and ${config.max}. Can you guess it?`,
    hintType: "idle",
    error: "",
  };
}

/* ========================================
   Confetti Component (runs on win)
   ======================================== */
function Confetti() {
  const pieces = Array.from({ length: 40 }, (_, i) => {
    const colors = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
    return {
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.8,
      duration: 1.5 + Math.random() * 1.5,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 6 + Math.random() * 8,
    };
  });

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{
            left: `${p.left}%`,
            backgroundColor: p.color,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

/* ========================================
   Main App Component
   ======================================== */
export default function App() {
  // Game state stored in a single object (as requested)
  const [game, setGame] = useState<GameState>(() => createInitialState("medium"));
  const [input, setInput] = useState<string>("");
  const [shaking, setShaking] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const config = DIFFICULTIES[game.difficulty];
  const remaining = config.maxAttempts - game.attempts;

  /* ------- Modular helper functions ------- */

  /**
   * Validates raw input string. Returns error message or null if valid.
   * Checks for: empty, non-numeric, out-of-range, duplicate guesses.
   */
  const validateInput = useCallback(
    (raw: string, history: GuessRecord[]): { error: string | null; num: number | null } => {
      const trimmed = raw.trim();
      if (!trimmed) {
        return { error: "Please enter a number before guessing.", num: null };
      }
      const num = Number(trimmed);
      if (Number.isNaN(num) || !Number.isInteger(num)) {
        return { error: `"${trimmed}" is not a valid whole number.`, num: null };
      }
      if (num < config.min || num > config.max) {
        return {
          error: `Number must be between ${config.min} and ${config.max}.`,
          num: null,
        };
      }
      // Check for duplicate guesses
      const alreadyGuessed = history.some((g) => g.value === num);
      if (alreadyGuessed) {
        return { error: `You already guessed ${num}! Try something new.`, num: null };
      }
      return { error: null, num };
    },
    [config.min, config.max]
  );

  /**
   * Trigger a brief shake animation on the input area.
   */
  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 500);
  }, []);

  /**
   * Process a guess and update game state accordingly.
   */
  const checkGuess = useCallback(() => {
    // Validate first
    const { error, num } = validateInput(input, game.history);
    if (error || num === null) {
      triggerShake();
      const errMsg: string = error ?? "Invalid input.";
      setGame((prev) => ({
        ...prev,
        error: errMsg,
        hintType: "error",
        message: errMsg,
      }));
      return;
    }

    // Build new history entry
    let hint: "high" | "low" | "correct" = "correct";
    let newStatus: GameStatus = "playing";
    let newMessage = "";
    let newHintType: HintType = "idle";
    const newAttempts = game.attempts + 1;

    if (num === game.target) {
      hint = "correct";
      newStatus = "won";
      newMessage = `🎉 Correct! ${num} is the number! You got it in ${newAttempts} attempt${newAttempts === 1 ? "" : "s"}.`;
      newHintType = "correct";
      setShowConfetti(true);
      window.setTimeout(() => setShowConfetti(false), 3500);
    } else if (num > game.target) {
      hint = "high";
      newMessage = `📈 ${num} is too high! Try a lower number.`;
      newHintType = "high";
      triggerShake();
    } else {
      hint = "low";
      newMessage = `📉 ${num} is too low! Try a higher number.`;
      newHintType = "low";
      triggerShake();
    }

    const newHistory: GuessRecord[] = [...game.history, { value: num, hint }];

    // Check for loss (out of attempts)
    if (newStatus === "playing" && newAttempts >= config.maxAttempts) {
      newStatus = "lost";
      newMessage = `💥 Out of attempts! The number was ${game.target}. Better luck next time!`;
      newHintType = "error";
    }

    setGame((prev) => ({
      ...prev,
      attempts: newAttempts,
      history: newHistory,
      status: newStatus,
      message: newMessage,
      hintType: newHintType,
      error: "",
    }));

    setInput("");
    // Return focus to input for next guess
    if (newStatus === "playing") {
      window.setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [input, game, config.maxAttempts, validateInput, triggerShake]);

  /**
   * Reset game to a fresh state, optionally changing difficulty.
   */
  const resetGame = useCallback((difficulty?: Difficulty) => {
    const d: Difficulty = difficulty ?? game.difficulty;
    setGame(createInitialState(d));
    setInput("");
    setShowConfetti(false);
    window.setTimeout(() => inputRef.current?.focus(), 50);
  }, [game.difficulty]);

  /**
   * Handle difficulty change (only allowed before any guesses or after reset).
   */
  const handleDifficultyChange = useCallback(
    (d: Difficulty) => {
      if (d === game.difficulty) return;
      resetGame(d);
    },
    [game.difficulty, resetGame]
  );

  /**
   * Keyboard handler: Enter submits the guess.
   */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && game.status === "playing") {
        e.preventDefault();
        checkGuess();
      }
    },
    [checkGuess, game.status]
  );

  // Focus input on initial load
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  /* ------- Derived UI helpers ------- */
  const hintStyles: Record<HintType, string> = {
    idle: "bg-slate-50 text-slate-700 border-slate-200",
    high: "bg-rose-50 text-rose-700 border-rose-200",
    low: "bg-sky-50 text-sky-700 border-sky-200",
    correct: "bg-emerald-50 text-emerald-700 border-emerald-200",
    error: "bg-amber-50 text-amber-700 border-amber-200",
  };

  const attemptBarColor =
    remaining <= 2 ? "bg-rose-500" : remaining <= 4 ? "bg-amber-500" : "bg-emerald-500";

  /* ========================================
     Render
     ======================================== */
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-indigo-50 via-white to-fuchsia-50">
      {showConfetti && <Confetti />}

      {/* ------- Header ------- */}
      <header className="w-full px-4 pt-8 pb-4 sm:pt-12">
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-2xl shadow-lg shadow-indigo-200">
            🎯
          </div>
          <h1 className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl">
            Number Guessing Game
          </h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Can you read the computer's mind? Guess the secret number!
          </p>
        </div>
      </header>

      {/* ------- Main Game Container ------- */}
      <main className="mx-auto w-full max-w-2xl px-4 pb-12">
        <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-xl shadow-indigo-100/50 sm:p-8">

          {/* Difficulty Selector */}
          <section aria-label="Difficulty selection" className="mb-6">
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Difficulty
            </label>
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => {
                const c = DIFFICULTIES[d];
                const active = game.difficulty === d;
                const disabled = game.attempts > 0 && game.status === "playing";
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDifficultyChange(d)}
                    disabled={disabled}
                    aria-pressed={active}
                    className={`group relative overflow-hidden rounded-xl border-2 px-2 py-3 text-xs font-semibold transition-all duration-200 sm:px-3 sm:py-3 sm:text-sm ${
                      active
                        ? `border-transparent bg-gradient-to-br ${c.color} text-white shadow-md`
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    } ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                    title={
                      disabled
                        ? "Finish or reset the current game to change difficulty"
                        : ""
                    }
                  >
                    <span className="block text-lg sm:text-xl">{c.emoji}</span>
                    <span className="mt-1 block">{c.label}</span>
                    <span className={`mt-0.5 block text-[10px] font-normal ${active ? "text-white/85" : "text-slate-400"}`}>
                      1–{c.max} · {c.maxAttempts} tries
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Attempts progress bar */}
          <section aria-label="Attempts remaining" className="mb-6">
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="font-medium text-slate-600">Attempts</span>
              <span className="font-mono text-slate-500">
                {game.attempts} / {config.maxAttempts}
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                  {remaining} left
                </span>
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${attemptBarColor}`}
                style={{
                  width: `${(game.attempts / config.maxAttempts) * 100}%`,
                }}
              />
            </div>
          </section>

          {/* Hint / Feedback Area (live region for accessibility) */}
          <section
            aria-live="polite"
            aria-atomic="true"
            role="status"
            className={`mb-5 rounded-xl border-2 px-4 py-3 text-center text-sm font-medium transition-all duration-300 sm:text-base animate-fade-in ${hintStyles[game.hintType]} ${
              game.hintType === "correct" ? "animate-pop" : ""
            }`}
          >
            {game.message}
          </section>

          {/* Input Section */}
          <section
            aria-label="Guess input"
            className={`mb-6 ${shaking ? "animate-shake" : ""}`}
          >
            <label htmlFor="guess-input" className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Your Guess
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                id="guess-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder={`Enter ${config.min}–${config.max}`}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  // Clear error when user starts typing again
                  if (game.error) {
                    setGame((prev) => ({ ...prev, error: "", hintType: "idle", message: `Take a guess between ${config.min} and ${config.max}.` }));
                  }
                }}
                onKeyDown={handleKeyDown}
                disabled={game.status !== "playing"}
                aria-invalid={game.hintType === "error"}
                aria-describedby={game.error ? "error-message" : undefined}
                className="flex-1 rounded-xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-center font-mono text-xl font-semibold text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-300 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60 sm:text-left"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={checkGuess}
                  disabled={game.status !== "playing"}
                  className="flex-1 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 px-6 py-3 font-semibold text-white shadow-md shadow-indigo-200 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-300 active:translate-y-0 active:shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 sm:flex-none"
                >
                  Guess!
                </button>
                <button
                  type="button"
                  onClick={() => resetGame()}
                  aria-label="Reset game"
                  title="Start a new game"
                  className="rounded-xl border-2 border-slate-200 bg-white px-4 py-3 font-semibold text-slate-600 transition-all duration-200 hover:border-slate-300 hover:bg-slate-50 active:scale-95"
                >
                  ↻
                </button>
              </div>
            </div>
          </section>

          {/* Game over / Win action */}
          {game.status !== "playing" && (
            <section className="animate-fade-in mb-6 rounded-xl bg-gradient-to-br from-indigo-50 to-fuchsia-50 p-5 text-center">
              <p className="mb-3 text-sm text-slate-600">
                {game.status === "won"
                  ? "Excellent work! Ready for another round?"
                  : "No worries — let's try again with a fresh number!"}
              </p>
              <button
                type="button"
                onClick={() => resetGame()}
                className="rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 px-6 py-2.5 font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
              >
                Play Again
              </button>
            </section>
          )}

          {/* Guess History Log */}
          <section aria-label="Guess history">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Guess History
              </h2>
              {game.history.length > 0 && (
                <span className="text-xs text-slate-400">{game.history.length} guesses</span>
              )}
            </div>

            {game.history.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-slate-200 py-8 text-center text-sm text-slate-400">
                No guesses yet. Make your first guess above!
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {/* Iterate over history using map (equivalent to rendering loop) */}
                {game.history.map((g, idx) => {
                  const styles =
                    g.hint === "correct"
                      ? "bg-emerald-500 text-white border-emerald-500"
                      : g.hint === "high"
                        ? "bg-rose-50 text-rose-600 border-rose-200"
                        : "bg-sky-50 text-sky-600 border-sky-200";
                  const arrow =
                    g.hint === "correct" ? "✓" : g.hint === "high" ? "↓" : "↑";
                  const arrowTitle =
                    g.hint === "correct"
                      ? "Correct"
                      : g.hint === "high"
                        ? "Too high"
                        : "Too low";
                  return (
                    <div
                      key={idx}
                      style={{ animationDelay: `${idx * 40}ms` }}
                      className={`animate-fade-in inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-sm font-semibold ${styles}`}
                      title={`Guess #${idx + 1}: ${g.value} — ${arrowTitle}`}
                    >
                      <span className="text-xs opacity-70">{idx + 1}.</span>
                      <span>{g.value}</span>
                      <span aria-hidden="true">{arrow}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Game rules reference card */}
        <div className="mt-4 rounded-xl border border-slate-200/70 bg-white/60 p-4 text-xs text-slate-500 backdrop-blur sm:text-sm">
          <p className="mb-1 font-semibold text-slate-600">How to play</p>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            <li>• Enter a number and press <kbd className="rounded bg-slate-100 px-1 font-mono text-[10px]">Enter</kbd> or click Guess</li>
            <li>• <span className="text-sky-600 font-semibold">↑</span> means too low · <span className="text-rose-600 font-semibold">↓</span> means too high</li>
            <li>• Duplicate guesses are rejected</li>
            <li>• Win within {config.maxAttempts} attempts!</li>
          </ul>
        </div>
      </main>

      {/* ------- Footer ------- */}
      <footer className="px-4 pb-8 text-center text-xs text-slate-400">
        <p>
          Built with <span className="font-semibold text-indigo-500">React</span> + <span className="font-semibold text-sky-500">TypeScript</span> + <span className="font-semibold text-teal-500">Tailwind CSS</span>
        </p>
        <p className="mt-1">Guess smart. Have fun. 🎲</p>
      </footer>
    </div>
  );
}
