import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Delete,
  ExternalLink,
  Info,
  Trash2,
} from "@/sparkle/components/FluentRegularIcons";
import { Fluent3DCalculatorIcon } from "../components/Fluent3DIcons";
import { FluentSettingsIcon } from "../components/FluentIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  getWindowFrameSurfaceStyle,
  getWindowMainContentSurfaceStyle,
  getWindowOverlaySidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { useSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";

type CalcMode = "standard" | "scientific" | "programmer";
type BinaryOp =
  | "+"
  | "-"
  | "*"
  | "/"
  | "pow"
  | "yroot"
  | "logbase"
  | "ee"
  | "mod"
  | "and"
  | "or"
  | "xor"
  | "lsh"
  | "rsh";
type ProgBase = 16 | 10 | 8 | 2;
type ConvertCategory = "length" | "weight" | "temperature" | "speed" | "volume" | "data";

interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  rawValue: number;
}

interface MemoryItem {
  id: string;
  value: number;
}

interface ParenFrame {
  accumulator: number | null;
  pendingOp: BinaryOp | null;
  prefixExpr: string;
}

interface CalculatorProps {
  navigate?: (path: string, state?: unknown) => void;
}

const MAX_DIGITS = 16;

const CONVERT_UNITS: Record<
  ConvertCategory,
  { label: string; units: { id: string; label: string; factor: number }[] }
> = {
  length: {
    label: "Length",
    units: [
      { id: "m", label: "Meters (m)", factor: 1 },
      { id: "km", label: "Kilometers (km)", factor: 1000 },
      { id: "cm", label: "Centimeters (cm)", factor: 0.01 },
      { id: "mm", label: "Millimeters (mm)", factor: 0.001 },
      { id: "mi", label: "Miles (mi)", factor: 1609.344 },
      { id: "ft", label: "Feet (ft)", factor: 0.3048 },
      { id: "in", label: "Inches (in)", factor: 0.0254 },
    ],
  },
  weight: {
    label: "Weight",
    units: [
      { id: "kg", label: "Kilograms (kg)", factor: 1 },
      { id: "g", label: "Grams (g)", factor: 0.001 },
      { id: "mg", label: "Milligrams (mg)", factor: 0.000001 },
      { id: "lb", label: "Pounds (lb)", factor: 0.45359237 },
      { id: "oz", label: "Ounces (oz)", factor: 0.028349523 },
    ],
  },
  temperature: {
    label: "Temperature",
    units: [
      { id: "c", label: "Celsius (°C)", factor: 1 },
      { id: "f", label: "Fahrenheit (°F)", factor: 1 },
      { id: "k", label: "Kelvin (K)", factor: 1 },
    ],
  },
  speed: {
    label: "Speed",
    units: [
      { id: "mps", label: "m/s", factor: 1 },
      { id: "kmh", label: "km/h", factor: 1 / 3.6 },
      { id: "mph", label: "mph", factor: 0.44704 },
      { id: "knot", label: "knots", factor: 0.514444 },
    ],
  },
  volume: {
    label: "Volume",
    units: [
      { id: "l", label: "Liters (L)", factor: 1 },
      { id: "ml", label: "Milliliters (mL)", factor: 0.001 },
      { id: "gal", label: "US Gallons", factor: 3.785411784 },
      { id: "cup", label: "US Cups", factor: 0.236588236 },
    ],
  },
  data: {
    label: "Data",
    units: [
      { id: "b", label: "Bytes (B)", factor: 1 },
      { id: "kb", label: "KB", factor: 1024 },
      { id: "mb", label: "MB", factor: 1024 ** 2 },
      { id: "gb", label: "GB", factor: 1024 ** 3 },
      { id: "tb", label: "TB", factor: 1024 ** 4 },
    ],
  },
};

function convertValue(value: number, category: ConvertCategory, fromId: string, toId: string) {
  if (!Number.isFinite(value)) return NaN;
  if (fromId === toId) return value;
  if (category === "temperature") {
    let celsius = value;
    if (fromId === "f") celsius = ((value - 32) * 5) / 9;
    else if (fromId === "k") celsius = value - 273.15;
    if (toId === "c") return celsius;
    if (toId === "f") return (celsius * 9) / 5 + 32;
    if (toId === "k") return celsius + 273.15;
    return value;
  }
  const units = CONVERT_UNITS[category].units;
  const from = units.find((u) => u.id === fromId);
  const to = units.find((u) => u.id === toId);
  if (!from || !to) return NaN;
  return (value * from.factor) / to.factor;
}

function formatNumberDisplay(num: number): string {
  if (!Number.isFinite(num)) return "Error";
  if (Object.is(num, -0) || num === 0) return "0";
  const abs = Math.abs(num);
  if ((abs >= 1e15 || (abs > 0 && abs < 1e-10)) && Number.isFinite(num)) {
    return num.toExponential(8).replace(/\.?0+e/, "e");
  }
  const rounded = Number(num.toPrecision(15));
  return String(rounded);
}

function formatWithCommas(str: string): string {
  if (
    !str ||
    str === "Error" ||
    str === "Cannot divide by zero" ||
    str === "Invalid input" ||
    str === "Result is undefined" ||
    str === "Overflow" ||
    str.includes("e")
  ) {
    return str;
  }
  const isNeg = str.startsWith("-");
  const unsigned = isNeg ? str.slice(1) : str;
  const parts = unsigned.split(".");
  const intPart = parts[0] || "0";
  const decPart = parts[1];
  const withCommas = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const combined = decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
  return isNeg ? `-${combined}` : combined;
}

function opSymbol(op: BinaryOp): string {
  switch (op) {
    case "+":
      return "+";
    case "-":
      return "−";
    case "*":
      return "×";
    case "/":
      return "÷";
    case "pow":
      return "^";
    case "yroot":
      return "√";
    case "logbase":
      return "log";
    case "ee":
      return "e";
    case "mod":
      return "mod";
    case "and":
      return "AND";
    case "or":
      return "OR";
    case "xor":
      return "XOR";
    case "lsh":
      return "≪";
    case "rsh":
      return "≫";
  }
}

function computeBinary(a: number, b: number, op: BinaryOp): { value?: number; error?: string } {
  let result: number;
  switch (op) {
    case "+":
      result = a + b;
      break;
    case "-":
      result = a - b;
      break;
    case "*":
      result = a * b;
      break;
    case "/":
      if (b === 0) return { error: a === 0 ? "Result is undefined" : "Cannot divide by zero" };
      result = a / b;
      break;
    case "pow":
      result = Math.pow(a, b);
      break;
    case "yroot":
      if (b === 0) return { error: "Invalid input" };
      result = a < 0 && Math.abs(b % 2) === 1 ? -Math.pow(-a, 1 / b) : Math.pow(a, 1 / b);
      break;
    case "logbase":
      if (a <= 0 || b <= 0 || b === 1) return { error: "Invalid input" };
      result = Math.log(a) / Math.log(b);
      break;
    case "ee":
      result = a * Math.pow(10, b);
      break;
    case "mod":
      if (b === 0) return { error: "Result is undefined" };
      result = a % b;
      break;
    case "and":
      result = Math.trunc(a) & Math.trunc(b);
      break;
    case "or":
      result = Math.trunc(a) | Math.trunc(b);
      break;
    case "xor":
      result = Math.trunc(a) ^ Math.trunc(b);
      break;
    case "lsh":
      result = Math.trunc(a) << Math.trunc(b);
      break;
    case "rsh":
      result = Math.trunc(a) >> Math.trunc(b);
      break;
  }
  if (!Number.isFinite(result)) return { error: "Overflow" };
  return { value: result };
}

function factorial(n: number): { value?: number; error?: string } {
  if (n < 0 || !Number.isInteger(n)) return { error: "Invalid input" };
  if (n > 170) return { error: "Overflow" };
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return { value: res };
}

/** Crisp macOS-style Sidebar toggle icon */
const SidebarToggleIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="2.5" y="4" width="15" height="12" rx="2.5" />
    <line x1="7.5" y1="4.5" x2="7.5" y2="15.5" />
    <line x1="4.7" y1="7.5" x2="5.5" y2="7.5" />
    <line x1="4.7" y1="10" x2="5.5" y2="10" />
    <line x1="4.7" y1="12.5" x2="5.5" y2="12.5" />
  </svg>
);

/** Crisp macOS-style Calculator mode switcher icon */
const MiniCalcIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M5.5 2A2.5 2.5 0 0 0 3 4.5v11A2.5 2.5 0 0 0 5.5 18h9a2.5 2.5 0 0 0 2.5-2.5v-11A2.5 2.5 0 0 0 14.5 2h-9ZM5.5 4.2a.8.8 0 0 1 .8-.8h7.4a.8.8 0 0 1 .8.8v2.3a.8.8 0 0 1-.8.8H6.3a.8.8 0 0 1-.8-.8V4.2Zm1.1 5.3a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm3.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm3.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm-6.8 3.2a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm3.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Zm3.4 0a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z"
    />
  </svg>
);

const BasicOpsIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M4 5h4M6 3v4" />
    <path d="M11 5h3" />
    <path d="M4.2 11.2l3.6 3.6M7.8 11.2l-3.6 3.6" />
    <path d="M11 13h3" />
    <circle cx="12.5" cy="10.7" r="0.6" fill="currentColor" stroke="none" />
    <circle cx="12.5" cy="15.3" r="0.6" fill="currentColor" stroke="none" />
  </svg>
);

const ConvertIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M3.5 6.5h11m-2.5-2.5 2.5 2.5L12 9" />
    <path d="M14.5 11.5h-11m2.5-2.5-2.5 2.5L6 14" />
  </svg>
);

const ProgrammerChipIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="5" y="5" width="8" height="8" rx="1.6" />
    <rect x="7.5" y="7.5" width="3" height="3" rx="0.5" fill="currentColor" stroke="none" />
    <path d="M7 2.8V5M11 2.8V5M7 13v2.2M11 13v2.2M2.8 7H5M2.8 11H5M13 7h2.2M13 11h2.2" />
  </svg>
);

export const Calculator: React.FC<CalculatorProps> = ({ navigate }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const modeMenuRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<CalcMode>("standard");
  const [angleUnit, setAngleUnit] = useState<"DEG" | "RAD">("RAD");
  const [isSecondFn, setIsSecondFn] = useState(false);
  const [isSettingsView, setIsSettingsView] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [convertCategory, setConvertCategory] = useState<ConvertCategory>("length");
  const [convertFrom, setConvertFrom] = useState("m");
  const [convertTo, setConvertTo] = useState("ft");
  const [aboutExpanded, setAboutExpanded] = useState(true);

  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [accumulator, setAccumulator] = useState<number | null>(null);
  const [pendingOp, setPendingOp] = useState<BinaryOp | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [lastRepeatOp, setLastRepeatOp] = useState<{ op: BinaryOp; operand: number } | null>(null);
  const [parenStack, setParenStack] = useState<ParenFrame[]>([]);

  const [progBase, setProgBase] = useState<ProgBase>(10);

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [memoryStack, setMemoryStack] = useState<MemoryItem[]>([]);

  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isMemoryDrawerOpen, setIsMemoryDrawerOpen] = useState(false);

  const numericValue = useMemo(() => {
    if (mode === "programmer") {
      const cleaned = display.trim();
      if (!cleaned || cleaned === "Error") return 0;
      const parsed = parseInt(cleaned, progBase);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    const n = Number(display);
    return Number.isFinite(n) ? n : 0;
  }, [display, mode, progBase]);

  const hasMemory = memoryStack.length > 0;
  const showClearEntry = display !== "0" && !waitingForOperand && !errorMsg;

  const setProgrammerDisplayFromInt = useCallback((val: number, base: ProgBase) => {
    const intVal = Math.trunc(val);
    if (!Number.isFinite(intVal)) {
      setErrorMsg("Overflow");
      return;
    }
    setDisplay(intVal.toString(base).toUpperCase());
  }, []);

  const clearAll = useCallback(() => {
    setDisplay("0");
    setExpression("");
    setErrorMsg(null);
    setAccumulator(null);
    setPendingOp(null);
    setWaitingForOperand(false);
    setLastRepeatOp(null);
    setParenStack([]);
  }, []);

  const clearEntry = useCallback(() => {
    if (errorMsg) {
      clearAll();
      return;
    }
    if (showClearEntry) {
      setDisplay("0");
      setWaitingForOperand(false);
    } else {
      clearAll();
    }
  }, [errorMsg, showClearEntry, clearAll]);

  const inputDigit = useCallback(
    (digit: string) => {
      if (mode === "programmer") {
        const val = parseInt(digit, 16);
        if (Number.isNaN(val) || val >= progBase) return;
      }
      if (errorMsg) {
        setErrorMsg(null);
        setExpression("");
        setAccumulator(null);
        setPendingOp(null);
        setParenStack([]);
        setDisplay(digit);
        setWaitingForOperand(false);
        return;
      }
      if (waitingForOperand) {
        setDisplay(digit);
        setWaitingForOperand(false);
        return;
      }
      const rawDigits = display.replace(/[-.]/g, "");
      if (rawDigits.length >= MAX_DIGITS) return;
      setDisplay((prev) => (prev === "0" ? digit : `${prev}${digit}`));
    },
    [mode, progBase, errorMsg, waitingForOperand, display],
  );

  const inputDecimal = useCallback(() => {
    if (mode === "programmer") return;
    if (errorMsg) {
      setErrorMsg(null);
      setExpression("");
      setAccumulator(null);
      setPendingOp(null);
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) {
      setDisplay((prev) => `${prev}.`);
    }
  }, [mode, errorMsg, waitingForOperand, display]);

  const handleBackspace = useCallback(() => {
    if (errorMsg) {
      clearAll();
      return;
    }
    if (waitingForOperand) return;
    setDisplay((prev) => {
      if (prev.length <= 1 || (prev.length === 2 && prev.startsWith("-"))) return "0";
      return prev.slice(0, -1);
    });
  }, [errorMsg, waitingForOperand, clearAll]);

  const toggleSign = useCallback(() => {
    if (errorMsg || display === "0") return;
    if (mode === "programmer") {
      setProgrammerDisplayFromInt(-numericValue, progBase);
      return;
    }
    setDisplay((prev) => (prev.startsWith("-") ? prev.slice(1) : `-${prev}`));
  }, [errorMsg, display, mode, numericValue, progBase, setProgrammerDisplayFromInt]);

  const pushHistory = useCallback((exprText: string, rawVal: number) => {
    const formatted = formatWithCommas(formatNumberDisplay(rawVal));
    setHistory((prev) =>
      [
        {
          id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          expression: exprText,
          result: formatted,
          rawValue: rawVal,
        },
        ...prev,
      ].slice(0, 50),
    );
  }, []);

  const handleOpenParen = useCallback(() => {
    if (errorMsg) {
      clearAll();
    }
    setParenStack((prev) => [...prev, { accumulator, pendingOp, prefixExpr: expression }]);
    setExpression((prev) => (waitingForOperand && prev ? `${prev}(` : `${prev}(`));
    setAccumulator(null);
    setPendingOp(null);
    setWaitingForOperand(true);
  }, [errorMsg, clearAll, accumulator, pendingOp, expression, waitingForOperand]);

  const handleCloseParen = useCallback(() => {
    if (parenStack.length === 0 || errorMsg) return;
    let groupVal = numericValue;
    if (accumulator !== null && pendingOp) {
      const res = computeBinary(accumulator, numericValue, pendingOp);
      if (res.error || res.value === undefined) {
        setErrorMsg(res.error || "Error");
        setWaitingForOperand(true);
        return;
      }
      groupVal = res.value;
    }
    const frame = parenStack[parenStack.length - 1];
    setParenStack((prev) => prev.slice(0, -1));
    setAccumulator(frame.accumulator);
    setPendingOp(frame.pendingOp);
    setDisplay(formatNumberDisplay(groupVal));
    setExpression(`${frame.prefixExpr}(${formatNumberDisplay(groupVal)})`);
    setWaitingForOperand(true);
  }, [parenStack, errorMsg, numericValue, accumulator, pendingOp]);

  const handleOperator = useCallback(
    (nextOp: BinaryOp) => {
      if (errorMsg) return;
      const current = numericValue;

      if (accumulator !== null && pendingOp && !waitingForOperand) {
        const res = computeBinary(accumulator, current, pendingOp);
        if (res.error || res.value === undefined) {
          setErrorMsg(res.error || "Error");
          setAccumulator(null);
          setPendingOp(null);
          setWaitingForOperand(true);
          return;
        }
        if (mode === "programmer") {
          setProgrammerDisplayFromInt(res.value, progBase);
        } else {
          setDisplay(formatNumberDisplay(res.value));
        }
        setAccumulator(res.value);
        setExpression(`${formatNumberDisplay(res.value)}${opSymbol(nextOp)}`);
      } else {
        setAccumulator(current);
        const curText =
          mode === "programmer"
            ? current.toString(progBase).toUpperCase()
            : formatNumberDisplay(current);
        setExpression(`${curText}${opSymbol(nextOp)}`);
      }

      setPendingOp(nextOp);
      setWaitingForOperand(true);
      setLastRepeatOp(null);
    },
    [
      errorMsg,
      numericValue,
      accumulator,
      pendingOp,
      waitingForOperand,
      mode,
      progBase,
      setProgrammerDisplayFromInt,
    ],
  );

  const handleEquals = useCallback(() => {
    if (errorMsg) {
      clearAll();
      return;
    }
    let current = numericValue;
    let acc = accumulator;
    let op = pendingOp;

    // Close any open parentheses before evaluating
    if (parenStack.length > 0) {
      for (let i = parenStack.length - 1; i >= 0; i--) {
        if (acc !== null && op) {
          const inner = computeBinary(acc, current, op);
          if (inner.error || inner.value === undefined) {
            setErrorMsg(inner.error || "Error");
            setParenStack([]);
            setAccumulator(null);
            setPendingOp(null);
            setWaitingForOperand(true);
            return;
          }
          current = inner.value;
        }
        acc = parenStack[i].accumulator;
        op = parenStack[i].pendingOp;
      }
      setParenStack([]);
    }

    if (acc !== null && op) {
      const res = computeBinary(acc, current, op);
      if (res.error || res.value === undefined) {
        setErrorMsg(res.error || "Error");
        setAccumulator(null);
        setPendingOp(null);
        setWaitingForOperand(true);
        return;
      }
      const aStr =
        mode === "programmer"
          ? Math.trunc(acc).toString(progBase).toUpperCase()
          : formatNumberDisplay(acc);
      const bStr =
        mode === "programmer"
          ? Math.trunc(current).toString(progBase).toUpperCase()
          : formatNumberDisplay(current);
      const exprText = `${aStr}${opSymbol(op)}${bStr}`;
      setExpression(exprText);
      if (mode === "programmer") {
        setProgrammerDisplayFromInt(res.value, progBase);
      } else {
        setDisplay(formatNumberDisplay(res.value));
      }
      pushHistory(exprText, res.value);
      setLastRepeatOp({ op, operand: current });
      setAccumulator(null);
      setPendingOp(null);
      setWaitingForOperand(true);
      return;
    }

    if (lastRepeatOp) {
      const res = computeBinary(current, lastRepeatOp.operand, lastRepeatOp.op);
      if (res.error || res.value === undefined) {
        setErrorMsg(res.error || "Error");
        setWaitingForOperand(true);
        return;
      }
      const exprText = `${formatNumberDisplay(current)}${opSymbol(lastRepeatOp.op)}${formatNumberDisplay(lastRepeatOp.operand)}`;
      setExpression(exprText);
      if (mode === "programmer") {
        setProgrammerDisplayFromInt(res.value, progBase);
      } else {
        setDisplay(formatNumberDisplay(res.value));
      }
      pushHistory(exprText, res.value);
      setWaitingForOperand(true);
      return;
    }

    setExpression(formatNumberDisplay(current));
    setWaitingForOperand(true);
  }, [
    errorMsg,
    clearAll,
    numericValue,
    accumulator,
    pendingOp,
    parenStack,
    lastRepeatOp,
    pushHistory,
    mode,
    progBase,
    setProgrammerDisplayFromInt,
  ]);

  const applyUnary = useCallback(
    (
      fnLabel: string,
      compute: (val: number) => { value?: number; error?: string },
      recordHistory = false,
    ) => {
      if (errorMsg) return;
      const val = numericValue;
      const res = compute(val);
      if (res.error || res.value === undefined || !Number.isFinite(res.value)) {
        setErrorMsg(res.error || "Invalid input");
        setWaitingForOperand(true);
        return;
      }
      const exprLabel = `${fnLabel}(${formatNumberDisplay(val)})`;
      if (pendingOp && accumulator !== null) {
        setExpression(`${formatNumberDisplay(accumulator)}${opSymbol(pendingOp)}${exprLabel}`);
      } else {
        setExpression(exprLabel);
      }
      if (mode === "programmer") {
        setProgrammerDisplayFromInt(res.value, progBase);
      } else {
        setDisplay(formatNumberDisplay(res.value));
      }
      setWaitingForOperand(true);
      if (recordHistory) {
        pushHistory(exprLabel, res.value);
      }
    },
    [
      errorMsg,
      numericValue,
      pendingOp,
      accumulator,
      pushHistory,
      mode,
      progBase,
      setProgrammerDisplayFromInt,
    ],
  );

  const handlePercent = useCallback(() => {
    if (errorMsg) return;
    if (accumulator !== null && pendingOp) {
      const pctVal =
        pendingOp === "+" || pendingOp === "-"
          ? (accumulator * numericValue) / 100
          : numericValue / 100;
      const formatted = formatNumberDisplay(pctVal);
      setDisplay(formatted);
      setExpression(`${formatNumberDisplay(accumulator)}${opSymbol(pendingOp)}${formatted}`);
      setWaitingForOperand(true);
    } else {
      const pctVal = numericValue / 100;
      setDisplay(formatNumberDisplay(pctVal));
      setExpression(`${formatNumberDisplay(numericValue)}%`);
      setWaitingForOperand(true);
    }
  }, [errorMsg, accumulator, pendingOp, numericValue]);

  const handleConstant = useCallback(
    (val: number, label?: string) => {
      setErrorMsg(null);
      setDisplay(formatNumberDisplay(val));
      if (label) {
        setExpression((prev) =>
          pendingOp && accumulator !== null
            ? `${formatNumberDisplay(accumulator)}${opSymbol(pendingOp)}${label}`
            : prev && waitingForOperand
              ? `${prev}${label}`
              : label,
        );
      }
      setWaitingForOperand(true);
    },
    [pendingOp, accumulator, waitingForOperand],
  );

  // Memory operations
  const handleMemoryClear = () => {
    setMemoryStack([]);
    setIsMemoryDrawerOpen(false);
  };

  const handleMemoryRecall = () => {
    const top = memoryStack[0];
    if (!top) return;
    setErrorMsg(null);
    setDisplay(formatNumberDisplay(top.value));
    setWaitingForOperand(true);
  };

  const handleMemoryAdd = () => {
    if (errorMsg) return;
    if (!hasMemory) {
      setMemoryStack([{ id: `mem-${Date.now()}`, value: numericValue }]);
      setWaitingForOperand(true);
      return;
    }
    setMemoryStack((prev) =>
      prev.map((item, idx) => (idx === 0 ? { ...item, value: item.value + numericValue } : item)),
    );
    setWaitingForOperand(true);
  };

  const handleMemorySubtract = () => {
    if (errorMsg) return;
    if (!hasMemory) {
      setMemoryStack([{ id: `mem-${Date.now()}`, value: -numericValue }]);
      setWaitingForOperand(true);
      return;
    }
    setMemoryStack((prev) =>
      prev.map((item, idx) => (idx === 0 ? { ...item, value: item.value - numericValue } : item)),
    );
    setWaitingForOperand(true);
  };

  const switchProgBase = (nextBase: ProgBase) => {
    const currentInt = Math.trunc(numericValue);
    setProgBase(nextBase);
    setDisplay(currentInt.toString(nextBase).toUpperCase());
  };

  const { isInsideWindowFrame, isMaximized } = useContext(WindowTitleBarPortalContext);
  const isWindowMaximized = Boolean(isInsideWindowFrame && isMaximized);

  // When maximized, always switch to Scientific and lock out Basic until restored.
  useEffect(() => {
    if (isWindowMaximized && mode === "standard") {
      setMode("scientific");
      setIsSettingsView(false);
      setIsModeMenuOpen(false);
      setPendingOp(null);
      setAccumulator(null);
      setParenStack([]);
      setWaitingForOperand(false);
      setErrorMsg(null);
    }
  }, [isWindowMaximized, mode]);

  const switchMode = (nextMode: CalcMode) => {
    if (isWindowMaximized && nextMode === "standard") {
      return;
    }
    if (nextMode === "programmer" && mode !== "programmer") {
      const intVal = Math.trunc(numericValue);
      setProgBase(10);
      setDisplay(intVal.toString(10));
    } else if (nextMode !== "programmer" && mode === "programmer") {
      setDisplay(String(numericValue));
    }
    setMode(nextMode);
    setIsSettingsView(false);
    setIsModeMenuOpen(false);
    setPendingOp(null);
    setAccumulator(null);
    setParenStack([]);
    setWaitingForOperand(false);
    setErrorMsg(null);
  };

  // Close mode dropdown on outside click
  useEffect(() => {
    if (!isModeMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setIsModeMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [isModeMenuOpen]);

  // Keyboard support scoped to focused calculator container
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const k = e.key;
    if (k >= "0" && k <= "9") {
      e.preventDefault();
      inputDigit(k);
    } else if (mode === "programmer" && /^[a-fA-F]$/.test(k)) {
      e.preventDefault();
      inputDigit(k.toUpperCase());
    } else if (k === ".") {
      e.preventDefault();
      inputDecimal();
    } else if (k === "+") {
      e.preventDefault();
      handleOperator("+");
    } else if (k === "-") {
      e.preventDefault();
      handleOperator("-");
    } else if (k === "*") {
      e.preventDefault();
      handleOperator("*");
    } else if (k === "/") {
      e.preventDefault();
      handleOperator("/");
    } else if (k === "%") {
      e.preventDefault();
      handlePercent();
    } else if (k === "(" && mode === "scientific") {
      e.preventDefault();
      handleOpenParen();
    } else if (k === ")" && mode === "scientific") {
      e.preventDefault();
      handleCloseParen();
    } else if (k === "Enter" || k === "=") {
      e.preventDefault();
      handleEquals();
    } else if (k === "Backspace") {
      e.preventDefault();
      handleBackspace();
    } else if (k === "Delete") {
      e.preventDefault();
      clearEntry();
    } else if (k === "Escape") {
      e.preventDefault();
      if (isModeMenuOpen) setIsModeMenuOpen(false);
      else if (isHistoryOpen) setIsHistoryOpen(false);
      else if (isMemoryDrawerOpen) setIsMemoryDrawerOpen(false);
      else clearAll();
    }
  };

  useEffect(() => {
    rootRef.current?.focus({ preventScroll: true });
  }, []);

  const toRad = (v: number) => (angleUnit === "DEG" ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleUnit === "DEG" ? (v * 180) / Math.PI : v);

  const formattedDisplay = errorMsg
    ? errorMsg
    : mode === "programmer"
      ? display
      : formatWithCommas(display);

  const displayFontSizeClass = errorMsg
    ? "text-[26px] sm:text-[30px]"
    : formattedDisplay.length > 18
      ? "text-[24px] sm:text-[26px]"
      : formattedDisplay.length > 13
        ? "text-[30px] sm:text-[34px]"
        : formattedDisplay.length > 10
          ? "text-[38px] sm:text-[42px]"
          : mode === "scientific"
            ? "text-[42px] sm:text-[48px]"
            : "text-[48px] sm:text-[56px]";

  const convertedOutput = useMemo(() => {
    if (!isConvertOpen || errorMsg) return "";
    const out = convertValue(numericValue, convertCategory, convertFrom, convertTo);
    if (!Number.isFinite(out)) return "—";
    return formatWithCommas(formatNumberDisplay(out));
  }, [isConvertOpen, errorMsg, numericValue, convertCategory, convertFrom, convertTo]);

  const handleCategoryChange = (cat: ConvertCategory) => {
    setConvertCategory(cat);
    const list = CONVERT_UNITS[cat].units;
    setConvertFrom(list[0].id);
    setConvertTo(list[1]?.id || list[0].id);
  };

  const baseKeyClass =
    "flex items-center justify-center rounded-full cursor-pointer select-none border-0 outline-none transition-colors";
  const sciKeyClass = `${baseKeyClass} text-[13px] sm:text-[14px] font-medium`;
  const funcKeyClass = `${baseKeyClass} text-[16px] sm:text-[18px] font-medium`;
  const digitKeyClass = `${baseKeyClass} text-[19px] sm:text-[22px] font-normal`;
  const opKeyClass = `${baseKeyClass} text-[22px] sm:text-[24px] font-medium`;

  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      id="windows-calculator-app"
      data-calc-theme={isLightMode ? "light" : "dark"}
      style={{
        ...(isInsideWindowFrame
          ? getWindowMainContentSurfaceStyle(settings.theme)
          : getWindowFrameSurfaceStyle(settings.theme)),
        fontFamily:
          "'Google Sans Flex', 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
      className={`relative w-full h-full min-h-[380px] flex flex-col ${
        isInsideWindowFrame ? "bg-transparent" : ""
      } text-[#111827] dark:text-white select-none outline-none overflow-hidden`}
    >
      {/* Top macOS Liquid Glass Calculator Header */}
      <header className="h-[48px] px-3 flex items-center justify-between shrink-0 z-20">
        <button
          type="button"
          id="btn-calc-history"
          data-calc-btn="header"
          onClick={() => {
            setIsHistoryOpen((p) => !p);
            setIsModeMenuOpen(false);
            setIsMemoryDrawerOpen(false);
          }}
          aria-label="History"
          title="History"
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors"
        >
          <SidebarToggleIcon className="w-[18px] h-[18px]" />
        </button>

        {isSettingsView && (
          <span className="text-[14px] font-semibold tracking-tight opacity-90">Settings</span>
        )}

        <div ref={modeMenuRef} className="relative">
          <button
            type="button"
            id="btn-calc-mode-menu"
            data-calc-btn="header"
            onClick={() => {
              setIsModeMenuOpen((p) => !p);
              setIsHistoryOpen(false);
              setIsMemoryDrawerOpen(false);
            }}
            aria-label="Calculator Mode"
            aria-expanded={isModeMenuOpen}
            title="Switch calculator mode"
            className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <MiniCalcIcon className="w-[17px] h-[17px]" />
          </button>

          {/* Floating Mode Dropdown Menu (macOS Liquid Glass style) */}
          <AnimatePresence>
            {isModeMenuOpen && (
              <motion.div
                data-calc-mode-menu="true"
                initial={{ opacity: 0, scale: 0.94, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -4 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 top-[44px] w-[198px] rounded-[16px] p-1.5 z-50 flex flex-col gap-0.5"
              >
                <button
                  type="button"
                  data-calc-menu-item="true"
                  disabled={isWindowMaximized}
                  aria-disabled={isWindowMaximized}
                  title={
                    isWindowMaximized
                      ? "Restore window to switch back to Basic"
                      : "Basic calculator"
                  }
                  onClick={() => switchMode("standard")}
                  className={`w-full h-[32px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left border-0 ${
                    isWindowMaximized ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
                  }`}
                >
                  <span className="w-3.5 flex items-center justify-center shrink-0">
                    {!isSettingsView && mode === "standard" && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <BasicOpsIcon className="w-4 h-4 shrink-0 opacity-90" />
                  <span>Basic</span>
                </button>

                <button
                  type="button"
                  data-calc-menu-item="true"
                  onClick={() => switchMode("scientific")}
                  className="w-full h-[32px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left cursor-pointer border-0"
                >
                  <span className="w-3.5 flex items-center justify-center shrink-0">
                    {!isSettingsView && mode === "scientific" && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <span className="w-4 text-center italic font-serif text-[13.5px] leading-none shrink-0">
                    ƒ(x)
                  </span>
                  <span>Scientific</span>
                </button>

                <button
                  type="button"
                  data-calc-menu-item="true"
                  onClick={() => switchMode("programmer")}
                  className="w-full h-[32px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left cursor-pointer border-0"
                >
                  <span className="w-3.5 flex items-center justify-center shrink-0">
                    {!isSettingsView && mode === "programmer" && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <ProgrammerChipIcon className="w-3.5 h-3.5 shrink-0 opacity-90" />
                  <span>Programmer</span>
                </button>

                <div className="my-1 mx-2 h-px bg-black/10 dark:bg-white/15" />

                <button
                  type="button"
                  data-calc-menu-item="true"
                  onClick={() => {
                    setIsConvertOpen((p) => !p);
                    setIsSettingsView(false);
                    setIsModeMenuOpen(false);
                  }}
                  className="w-full h-[32px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left cursor-pointer border-0"
                >
                  <span className="w-3.5 flex items-center justify-center shrink-0">
                    {isConvertOpen && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <ConvertIcon className="w-3.5 h-3.5 shrink-0 opacity-90" />
                  <span>Convert</span>
                </button>

                <div className="my-1 mx-2 h-px bg-black/10 dark:bg-white/15" />

                <button
                  type="button"
                  data-calc-menu-item="true"
                  onClick={() => {
                    setIsSettingsView(true);
                    setIsModeMenuOpen(false);
                  }}
                  className="w-full h-[32px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left cursor-pointer border-0"
                >
                  <span className="w-3.5 flex items-center justify-center shrink-0">
                    {isSettingsView && <Check className="w-3.5 h-3.5" />}
                  </span>
                  <FluentSettingsIcon className="w-3.5 h-3.5 shrink-0 text-current" />
                  <span>Settings</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={isSettingsView ? "settings" : mode}
          {...getTabSlideMotionProps(
            settings.reduceAllMotion || settings.animateControls === false,
          )}
          className="flex-1 min-h-0 flex flex-col"
        >
          {isSettingsView ? (
            <div className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-5 py-2 space-y-4">
              <div className="max-w-[760px] mx-auto space-y-3">
                <div className="rounded-[12px] border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.05] px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Fluent3DCalculatorIcon className="w-6 h-6 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium">Angle unit</div>
                      <div className="text-[11px] text-black/60 dark:text-white/60">
                        Used for trigonometric functions in Scientific mode
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(["DEG", "RAD"] as const).map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        data-calc-btn={angleUnit === unit ? "op" : "sci"}
                        onClick={() => setAngleUnit(unit)}
                        className="h-7 px-3 rounded-full text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        {unit}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[12px] border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.05] px-3.5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium">Calculation history</div>
                    <div className="text-[11px] text-black/60 dark:text-white/60 tabular-nums">
                      {history.length} saved calculation{history.length === 1 ? "" : "s"}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={() => {
                      setHistory([]);
                      showAppToast("Calculator history cleared", { appName: "Calculator" });
                    }}
                    className="h-7 px-3.5 rounded-full text-[12px] font-medium cursor-pointer"
                  >
                    Clear
                  </button>
                </div>

                <div className="pt-1 space-y-2">
                  <h3 className="text-[12.5px] font-semibold">About</h3>
                  <div className="rounded-[12px] border border-black/[0.06] dark:border-white/[0.08] bg-black/[0.03] dark:bg-white/[0.05] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                    <button
                      type="button"
                      data-calc-btn="plain"
                      onClick={() => setAboutExpanded((v) => !v)}
                      className="w-full px-3.5 py-3 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Info className="w-4 h-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium">Calculator</div>
                          <div className="text-[11px] tabular-nums text-black/60 dark:text-white/60">
                            Version: 27.27004.0
                          </div>
                        </div>
                      </div>
                      {aboutExpanded ? (
                        <ChevronUp className="w-4 h-4 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                    {aboutExpanded && (
                      <>
                        <button
                          type="button"
                          data-calc-btn="plain"
                          onClick={() => navigate?.("/project-odion")}
                          className="w-full px-10 py-2.5 flex items-center justify-between text-[12.5px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                        >
                          <span>Open Preferences</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                        </button>
                        <button
                          type="button"
                          data-calc-btn="plain"
                          onClick={() => {
                            setMode("standard");
                            setAngleUnit("RAD");
                            setIsConvertOpen(false);
                            showAppToast("Calculator preferences restored", {
                              appName: "Calculator",
                            });
                          }}
                          className="w-full px-10 py-2.5 flex items-center justify-between text-[12.5px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                        >
                          <span>Restore default Calculator preferences</span>
                          <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Main Calculator Body */
            <div className="flex-1 min-h-0 flex flex-col px-3 pb-3 gap-2">
              {/* Optional Inline Unit Converter Bar */}
              {isConvertOpen && (
                <div className="rounded-[12px] px-2.5 py-2 bg-black/[0.04] dark:bg-white/[0.06] flex flex-wrap items-center gap-2 shrink-0 text-[11.5px]">
                  <select
                    aria-label="Conversion category"
                    value={convertCategory}
                    onChange={(e) => handleCategoryChange(e.target.value as ConvertCategory)}
                    className="h-7 px-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1] border-0 outline-none text-current cursor-pointer"
                  >
                    {Object.entries(CONVERT_UNITS).map(([key, cfg]) => (
                      <option key={key} value={key} className="text-black">
                        {cfg.label}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="From unit"
                    value={convertFrom}
                    onChange={(e) => setConvertFrom(e.target.value)}
                    className="h-7 px-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1] border-0 outline-none text-current cursor-pointer"
                  >
                    {CONVERT_UNITS[convertCategory].units.map((u) => (
                      <option key={u.id} value={u.id} className="text-black">
                        {u.label}
                      </option>
                    ))}
                  </select>
                  <span className="opacity-60">→</span>
                  <select
                    aria-label="To unit"
                    value={convertTo}
                    onChange={(e) => setConvertTo(e.target.value)}
                    className="h-7 px-2 rounded-full bg-black/[0.06] dark:bg-white/[0.1] border-0 outline-none text-current cursor-pointer"
                  >
                    {CONVERT_UNITS[convertCategory].units.map((u) => (
                      <option key={u.id} value={u.id} className="text-black">
                        {u.label}
                      </option>
                    ))}
                  </select>
                  <span className="ml-auto font-semibold tabular-nums text-[#ff9f0a]">
                    = {convertedOutput}
                  </span>
                </div>
              )}

              {/* Expression + Main Display */}
              <div
                className={`px-1 flex flex-col items-end justify-end shrink-0 ${
                  mode === "scientific" ? "min-h-[68px] pt-1 pb-1" : "min-h-[92px] pt-2 pb-1"
                }`}
              >
                {mode === "programmer" && (
                  <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-1.5 mb-2 text-[11px] font-mono tabular-nums">
                    {([16, 10, 8, 2] as const).map((b) => {
                      const label = b === 16 ? "HEX" : b === 10 ? "DEC" : b === 8 ? "OCT" : "BIN";
                      const valText = Math.trunc(numericValue).toString(b).toUpperCase();
                      return (
                        <button
                          key={b}
                          type="button"
                          data-calc-btn={progBase === b ? "sci-active" : "sci"}
                          onClick={() => switchProgBase(b)}
                          className="px-2 py-1 rounded-[8px] flex items-center justify-between gap-2 text-left cursor-pointer border-0"
                        >
                          <span className="opacity-70 font-semibold">{label}</span>
                          <span className="truncate font-medium">{valText}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="w-full text-right text-[18px] sm:text-[22px] font-normal text-black/45 dark:text-white/50 min-h-[26px] truncate tabular-nums">
                  {expression}
                  {parenStack.length > 0 && (
                    <span className="opacity-45">{")".repeat(parenStack.length)}</span>
                  )}
                </div>
                <div
                  data-testid="calculator-display"
                  className={`w-full text-right font-light tracking-tight leading-[1.08] tabular-nums truncate ${displayFontSizeClass}`}
                >
                  {formattedDisplay}
                </div>
              </div>

              {/* Keypad Grids */}
              {mode === "standard" ? (
                <div
                  data-calc-keypad="true"
                  data-calc-mode="standard"
                  className="flex-1 min-h-0 grid grid-cols-4 grid-rows-5 gap-2"
                >
                  {/* Row 1 */}
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className={funcKeyClass}
                  >
                    <Delete className="w-5 h-5 stroke-[1.75]" />
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={clearEntry}
                    className={funcKeyClass}
                  >
                    {showClearEntry ? "C" : "AC"}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={handlePercent}
                    className={funcKeyClass}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "/" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("/")}
                    aria-label="Divide"
                    className={opKeyClass}
                  >
                    ÷
                  </button>

                  {/* Row 2 */}
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("7")}
                    className={digitKeyClass}
                  >
                    7
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("8")}
                    className={digitKeyClass}
                  >
                    8
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("9")}
                    className={digitKeyClass}
                  >
                    9
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "*" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("*")}
                    aria-label="Multiply"
                    className={opKeyClass}
                  >
                    ×
                  </button>

                  {/* Row 3 */}
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("4")}
                    className={digitKeyClass}
                  >
                    4
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("5")}
                    className={digitKeyClass}
                  >
                    5
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("6")}
                    className={digitKeyClass}
                  >
                    6
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "-" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("-")}
                    aria-label="Subtract"
                    className={opKeyClass}
                  >
                    −
                  </button>

                  {/* Row 4 */}
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("1")}
                    className={digitKeyClass}
                  >
                    1
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("2")}
                    className={digitKeyClass}
                  >
                    2
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("3")}
                    className={digitKeyClass}
                  >
                    3
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "+" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("+")}
                    aria-label="Add"
                    className={opKeyClass}
                  >
                    +
                  </button>

                  {/* Row 5 */}
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={toggleSign}
                    aria-label="Negate"
                    className={`${digitKeyClass} text-[18px]`}
                  >
                    ⁺∕₋
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("0")}
                    className={digitKeyClass}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={inputDecimal}
                    className={digitKeyClass}
                  >
                    .
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={handleEquals}
                    aria-label="Equals"
                    className={opKeyClass}
                  >
                    =
                  </button>
                </div>
              ) : mode === "scientific" ? (
                <div
                  data-calc-keypad="true"
                  data-calc-mode="scientific"
                  className="flex-1 min-h-0 grid grid-cols-10 grid-rows-5 gap-1.5"
                >
                  {/* Row 1 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleOpenParen}
                    className={sciKeyClass}
                  >
                    (
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleCloseParen}
                    className={sciKeyClass}
                  >
                    )
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleMemoryClear}
                    className={sciKeyClass}
                  >
                    mc
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleMemoryAdd}
                    className={sciKeyClass}
                  >
                    m+
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleMemorySubtract}
                    className={sciKeyClass}
                  >
                    m-
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={handleMemoryRecall}
                    className={sciKeyClass}
                  >
                    mr
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className={funcKeyClass}
                  >
                    <Delete className="w-[18px] h-[18px] stroke-[1.7]" />
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={clearEntry}
                    className={funcKeyClass}
                  >
                    {showClearEntry ? "C" : "AC"}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={handlePercent}
                    className={funcKeyClass}
                  >
                    %
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "/" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("/")}
                    aria-label="Divide"
                    className={opKeyClass}
                  >
                    ÷
                  </button>

                  {/* Row 2 */}
                  <button
                    type="button"
                    data-calc-btn={isSecondFn ? "sci-active" : "sci"}
                    onClick={() => setIsSecondFn((p) => !p)}
                    className={sciKeyClass}
                  >
                    <span>
                      2<sup>nd</sup>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => applyUnary("sqr", (v) => ({ value: v * v }))}
                    className={sciKeyClass}
                  >
                    <span>
                      x<sup>2</sup>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => applyUnary("cube", (v) => ({ value: v * v * v }))}
                    className={sciKeyClass}
                  >
                    <span>
                      x<sup>3</sup>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("pow")}
                    className={sciKeyClass}
                  >
                    <span>
                      x<sup>y</sup>
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      isSecondFn
                        ? handleOperator("pow")
                        : applyUnary("exp", (v) => ({ value: Math.exp(v) }))
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        y<sup>x</sup>
                      </span>
                    ) : (
                      <span>
                        <i>e</i>
                        <sup>x</sup>
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "2^" : "10^", (v) => ({
                        value: isSecondFn ? Math.pow(2, v) : Math.pow(10, v),
                      }))
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        2<sup>x</sup>
                      </span>
                    ) : (
                      <span>
                        10<sup>x</sup>
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("7")}
                    className={digitKeyClass}
                  >
                    7
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("8")}
                    className={digitKeyClass}
                  >
                    8
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("9")}
                    className={digitKeyClass}
                  >
                    9
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "*" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("*")}
                    aria-label="Multiply"
                    className={opKeyClass}
                  >
                    ×
                  </button>

                  {/* Row 3 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary("1/", (v) =>
                        v === 0 ? { error: "Cannot divide by zero" } : { value: 1 / v },
                      )
                    }
                    className={sciKeyClass}
                  >
                    ¹⁄ₓ
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary("√", (v) =>
                        v < 0 ? { error: "Invalid input" } : { value: Math.sqrt(v) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    <span>
                      <sup>2</sup>√x
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => applyUnary("∛", (v) => ({ value: Math.cbrt(v) }))}
                    className={sciKeyClass}
                  >
                    <span>
                      <sup>3</sup>√x
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("yroot")}
                    className={sciKeyClass}
                  >
                    <span>
                      <sup>y</sup>√x
                    </span>
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      isSecondFn
                        ? handleOperator("logbase")
                        : applyUnary("ln", (v) =>
                            v <= 0 ? { error: "Invalid input" } : { value: Math.log(v) },
                          )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        log<sub>y</sub>
                      </span>
                    ) : (
                      "ln"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "log₂" : "log₁₀", (v) =>
                        v <= 0
                          ? { error: "Invalid input" }
                          : { value: isSecondFn ? Math.log2(v) : Math.log10(v) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        log<sub>2</sub>
                      </span>
                    ) : (
                      <span>
                        log<sub>10</sub>
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("4")}
                    className={digitKeyClass}
                  >
                    4
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("5")}
                    className={digitKeyClass}
                  >
                    5
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("6")}
                    className={digitKeyClass}
                  >
                    6
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "-" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("-")}
                    aria-label="Subtract"
                    className={opKeyClass}
                  >
                    −
                  </button>

                  {/* Row 4 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => applyUnary("fact", factorial)}
                    className={sciKeyClass}
                  >
                    x!
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "sin⁻¹" : "sin", (v) =>
                        isSecondFn
                          ? v < -1 || v > 1
                            ? { error: "Invalid input" }
                            : { value: fromRad(Math.asin(v)) }
                          : { value: Math.sin(toRad(v)) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        sin<sup>-1</sup>
                      </span>
                    ) : (
                      "sin"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "cos⁻¹" : "cos", (v) =>
                        isSecondFn
                          ? v < -1 || v > 1
                            ? { error: "Invalid input" }
                            : { value: fromRad(Math.acos(v)) }
                          : { value: Math.cos(toRad(v)) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        cos<sup>-1</sup>
                      </span>
                    ) : (
                      "cos"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "tan⁻¹" : "tan", (v) =>
                        isSecondFn
                          ? { value: fromRad(Math.atan(v)) }
                          : { value: Math.tan(toRad(v)) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        tan<sup>-1</sup>
                      </span>
                    ) : (
                      "tan"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleConstant(Math.E, "e")}
                    className={`${sciKeyClass} italic`}
                  >
                    e
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("ee")}
                    className={sciKeyClass}
                  >
                    EE
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("1")}
                    className={digitKeyClass}
                  >
                    1
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("2")}
                    className={digitKeyClass}
                  >
                    2
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("3")}
                    className={digitKeyClass}
                  >
                    3
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    data-calc-op-active={
                      pendingOp === "+" && waitingForOperand ? "true" : undefined
                    }
                    onClick={() => handleOperator("+")}
                    aria-label="Add"
                    className={opKeyClass}
                  >
                    +
                  </button>

                  {/* Row 5 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleConstant(Math.random())}
                    className={sciKeyClass}
                  >
                    Rand
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "sinh⁻¹" : "sinh", (v) => ({
                        value: isSecondFn ? Math.asinh(v) : Math.sinh(v),
                      }))
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        sinh<sup>-1</sup>
                      </span>
                    ) : (
                      "sinh"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "cosh⁻¹" : "cosh", (v) =>
                        isSecondFn
                          ? v < 1
                            ? { error: "Invalid input" }
                            : { value: Math.acosh(v) }
                          : { value: Math.cosh(v) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        cosh<sup>-1</sup>
                      </span>
                    ) : (
                      "cosh"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() =>
                      applyUnary(isSecondFn ? "tanh⁻¹" : "tanh", (v) =>
                        isSecondFn
                          ? v <= -1 || v >= 1
                            ? { error: "Invalid input" }
                            : { value: Math.atanh(v) }
                          : { value: Math.tanh(v) },
                      )
                    }
                    className={sciKeyClass}
                  >
                    {isSecondFn ? (
                      <span>
                        tanh<sup>-1</sup>
                      </span>
                    ) : (
                      "tanh"
                    )}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleConstant(Math.PI, "π")}
                    className={sciKeyClass}
                  >
                    π
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => setAngleUnit((u) => (u === "RAD" ? "DEG" : "RAD"))}
                    className={sciKeyClass}
                    title="Toggle angle unit"
                  >
                    {angleUnit === "RAD" ? "Rad" : "Deg"}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={toggleSign}
                    aria-label="Negate"
                    className={`${digitKeyClass} text-[17px]`}
                  >
                    ⁺∕₋
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("0")}
                    className={digitKeyClass}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={inputDecimal}
                    className={digitKeyClass}
                  >
                    .
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={handleEquals}
                    aria-label="Equals"
                    className={opKeyClass}
                  >
                    =
                  </button>
                </div>
              ) : (
                /* Programmer Mode 6x5 Keypad */
                <div
                  data-calc-keypad="true"
                  data-calc-mode="programmer"
                  className="flex-1 min-h-0 grid grid-cols-6 grid-rows-5 gap-1.5"
                >
                  {/* Row 1 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("A")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    A
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("B")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    B
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={handleBackspace}
                    aria-label="Backspace"
                    className={funcKeyClass}
                  >
                    <Delete className="w-[18px] h-[18px] stroke-[1.7]" />
                  </button>
                  <button
                    type="button"
                    data-calc-btn="func"
                    onClick={clearEntry}
                    className={funcKeyClass}
                  >
                    {showClearEntry ? "C" : "AC"}
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("mod")}
                    className={sciKeyClass}
                  >
                    mod
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={() => handleOperator("/")}
                    className={opKeyClass}
                  >
                    ÷
                  </button>

                  {/* Row 2 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("C")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    C
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("D")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    D
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("7")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    7
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 10}
                    onClick={() => inputDigit("8")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    8
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 10}
                    onClick={() => inputDigit("9")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    9
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={() => handleOperator("*")}
                    className={opKeyClass}
                  >
                    ×
                  </button>

                  {/* Row 3 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("E")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    E
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    disabled={progBase < 16}
                    onClick={() => inputDigit("F")}
                    className={`${sciKeyClass} disabled:opacity-30`}
                  >
                    F
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("4")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    4
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("5")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    5
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("6")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    6
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={() => handleOperator("-")}
                    className={opKeyClass}
                  >
                    −
                  </button>

                  {/* Row 4 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("and")}
                    className={sciKeyClass}
                  >
                    AND
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("or")}
                    className={sciKeyClass}
                  >
                    OR
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("1")}
                    className={digitKeyClass}
                  >
                    1
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("2")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    2
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    disabled={progBase < 8}
                    onClick={() => inputDigit("3")}
                    className={`${digitKeyClass} disabled:opacity-30`}
                  >
                    3
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={() => handleOperator("+")}
                    className={opKeyClass}
                  >
                    +
                  </button>

                  {/* Row 5 */}
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("xor")}
                    className={sciKeyClass}
                  >
                    XOR
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => applyUnary("NOT", (v) => ({ value: ~Math.trunc(v) }))}
                    className={sciKeyClass}
                  >
                    NOT
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("lsh")}
                    className={sciKeyClass}
                  >
                    ≪
                  </button>
                  <button
                    type="button"
                    data-calc-btn="digit"
                    onClick={() => inputDigit("0")}
                    className={digitKeyClass}
                  >
                    0
                  </button>
                  <button
                    type="button"
                    data-calc-btn="sci"
                    onClick={() => handleOperator("rsh")}
                    className={sciKeyClass}
                  >
                    ≫
                  </button>
                  <button
                    type="button"
                    data-calc-btn="op"
                    onClick={handleEquals}
                    className={opKeyClass}
                  >
                    =
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* History / Memory Slide-In Sidebar (triggered by top-left Sidebar button) */}
      <AnimatePresence>
        {(isHistoryOpen || isMemoryDrawerOpen) && (
          <div className="absolute inset-0 z-30 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsHistoryOpen(false);
                setIsMemoryDrawerOpen(false);
              }}
              className="absolute inset-0 bg-black/25"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 26, stiffness: 360, mass: 0.7 }}
              style={getWindowOverlaySidebarSurfaceStyle(settings.theme)}
              className="relative z-10 w-[236px] max-w-[82%] h-full border-r border-black/10 dark:border-white/10 p-3 flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-black/[0.08] dark:border-white/[0.1]">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-calc-btn="plain"
                    onClick={() => {
                      setIsHistoryOpen(true);
                      setIsMemoryDrawerOpen(false);
                    }}
                    className={`px-2 py-1 rounded-full text-[12px] font-semibold cursor-pointer border-0 bg-transparent ${
                      !isMemoryDrawerOpen ? "opacity-100" : "opacity-50"
                    }`}
                  >
                    History
                  </button>
                  <button
                    type="button"
                    data-calc-btn="plain"
                    onClick={() => {
                      setIsMemoryDrawerOpen(true);
                      setIsHistoryOpen(false);
                    }}
                    className={`px-2 py-1 rounded-full text-[12px] font-semibold cursor-pointer border-0 bg-transparent ${
                      isMemoryDrawerOpen ? "opacity-100" : "opacity-50"
                    }`}
                  >
                    Memory
                  </button>
                </div>
                {(isMemoryDrawerOpen ? memoryStack.length > 0 : history.length > 0) && (
                  <button
                    type="button"
                    data-calc-btn="plain"
                    onClick={() => (isMemoryDrawerOpen ? setMemoryStack([]) : setHistory([]))}
                    aria-label={isMemoryDrawerOpen ? "Clear memory" : "Clear history"}
                    className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex-1 overflow-y-auto pt-2 space-y-1 no-scrollbar">
                {isMemoryDrawerOpen ? (
                  memoryStack.length === 0 ? (
                    <div className="text-[12.5px] opacity-60 py-8 text-center">
                      No memory saved.
                    </div>
                  ) : (
                    memoryStack.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-calc-btn="plain"
                        onClick={() => {
                          setErrorMsg(null);
                          setDisplay(formatNumberDisplay(item.value));
                          setWaitingForOperand(true);
                          setIsMemoryDrawerOpen(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-[10px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-right font-semibold text-[16px] tabular-nums cursor-pointer border-none bg-transparent"
                      >
                        {formatWithCommas(formatNumberDisplay(item.value))}
                      </button>
                    ))
                  )
                ) : history.length === 0 ? (
                  <div className="text-[12.5px] opacity-60 py-8 text-center">No history yet.</div>
                ) : (
                  history.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      data-calc-btn="plain"
                      onClick={() => {
                        setErrorMsg(null);
                        setDisplay(formatNumberDisplay(entry.rawValue));
                        setWaitingForOperand(true);
                        setIsHistoryOpen(false);
                      }}
                      className="w-full px-2.5 py-2 rounded-[10px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-right flex flex-col items-end cursor-pointer border-none bg-transparent"
                    >
                      <span className="text-[11.5px] opacity-60 tabular-nums">
                        {entry.expression}
                      </span>
                      <span className="text-[17px] font-semibold tabular-nums">{entry.result}</span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
