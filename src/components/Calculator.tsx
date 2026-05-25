import { useState, useEffect } from 'react';
import { HistoryItem, CalcOperator } from '../types';
import HistoryPanel from './HistoryPanel';
import { Delete, HelpCircle, History, RotateCcw, Volume2, VolumeX, Keyboard } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Precision math helper to resolve binary floating point anomalies such as 0.1 + 0.2
function formatMathResult(value: number): string {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return 'Error';
  }
  // Convert to string with limited floating point resolution, then parse back to strip trailing zeros
  const rawString = value.toPrecision(12);
  const formatted = parseFloat(rawString).toString();
  return formatted;
}

export default function Calculator() {
  // Calculator Core State
  const [display, setDisplay] = useState<string>('0');
  const [equation, setEquation] = useState<string>('');
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  const [operator, setOperator] = useState<CalcOperator>(null);
  const [waitingForOperand, setWaitingForOperand] = useState<boolean>(false);
  const [memory, setMemory] = useState<number>(0);

  // App Features State
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('calc_history');
    return saved ? JSON.parse(saved) : [];
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [showHistoryMobile, setShowHistoryMobile] = useState<boolean>(false);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [lastKeyPressed, setLastKeyPressed] = useState<string | null>(null);

  // Persist history to localStorage
  useEffect(() => {
    localStorage.setItem('calc_history', JSON.stringify(history));
  }, [history]);

  // Audio feedback builder (tactile sine synth)
  const playClickSound = (freq = 600, duration = 0.035) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Sound synthesis blocked or unsupported
    }
  };

  const clearAll = () => {
    playClickSound(400, 0.08);
    setDisplay('0');
    setEquation('');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  };

  const clearEntry = () => {
    playClickSound(450, 0.05);
    setDisplay('0');
  };

  const handleBackspace = () => {
    playClickSound(500, 0.04);
    if (waitingForOperand) return;
    if (display.length <= 1) {
      setDisplay('0');
    } else {
      setDisplay(display.slice(0, -1));
    }
  };

  const handleDigit = (digit: string) => {
    playClickSound(600, 0.03);
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      if (display === '0') {
        setDisplay(digit);
      } else {
        // Prevent length overflow to fit screen beautifully
        if (display.length < 15) {
          setDisplay(display + digit);
        }
      }
    }
  };

  const handleDecimal = () => {
    playClickSound(600, 0.03);
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  };

  const handleOperator = (nextOperator: CalcOperator) => {
    playClickSound(700, 0.04);
    const inputValue = parseFloat(display);

    if (operator && waitingForOperand) {
      setOperator(nextOperator);
      setEquation(previousValue + ' ' + nextOperator);
      return;
    }

    if (previousValue === null) {
      setPreviousValue(display);
      setOperator(nextOperator);
      setEquation(display + ' ' + nextOperator);
      setWaitingForOperand(true);
    } else if (operator) {
      const currentValue = previousValue ? parseFloat(previousValue) : 0;
      const calculatedVal = calculate(currentValue, inputValue, operator);
      
      if (calculatedVal === 'Error') {
        setDisplay('Error');
        setPreviousValue(null);
        setOperator(null);
        setEquation('');
        setWaitingForOperand(true);
      } else {
        setDisplay(calculatedVal);
        setPreviousValue(calculatedVal);
        setEquation(calculatedVal + ' ' + nextOperator);
        setOperator(nextOperator);
        setWaitingForOperand(true);
      }
    }
  };

  const calculate = (left: number, right: number, op: CalcOperator): string => {
    switch (op) {
      case '+':
        return formatMathResult(left + right);
      case '-':
        return formatMathResult(left - right);
      case '×':
        return formatMathResult(left * right);
      case '÷':
        if (right === 0) {
          return 'Error';
        }
        return formatMathResult(left / right);
      default:
        return right.toString();
    }
  };

  const handleEquals = () => {
    playClickSound(800, 0.06);
    if (!operator || previousValue === null) return;

    const left = parseFloat(previousValue);
    const right = parseFloat(display);

    const calculatedVal = calculate(left, right, operator);

    if (calculatedVal === 'Error') {
      setDisplay('Error');
      setEquation('');
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
      return;
    }

    const currentEquation = `${previousValue} ${operator} ${display}`;
    setEquation(''); // Flash clean display
    setDisplay(calculatedVal);
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(true);

    // Add to local logs
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newHistoryItem: HistoryItem = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 9),
      expression: currentEquation,
      result: calculatedVal,
      timestamp: timeStr,
    };
    setHistory((prev) => [newHistoryItem, ...prev].slice(0, 50)); // cap at 50 logs
  };

  const handlePercent = () => {
    playClickSound(650, 0.03);
    const value = parseFloat(display);
    if (!Number.isNaN(value)) {
      const res = value / 100;
      setDisplay(formatMathResult(res));
      setWaitingForOperand(true);
    }
  };

  const handleNegate = () => {
    playClickSound(550, 0.03);
    const value = parseFloat(display);
    if (!Number.isNaN(value) && value !== 0) {
      setDisplay((value * -1).toString());
    }
  };

  // Memory Register Operations
  const handleMemory = (op: 'MC' | 'MR' | 'M+' | 'M-') => {
    playClickSound(680, 0.05);
    const currentVal = parseFloat(display);

    switch (op) {
      case 'MC':
        setMemory(0);
        break;
      case 'MR':
        setDisplay(formatMathResult(memory));
        setWaitingForOperand(true);
        break;
      case 'M+':
        if (!Number.isNaN(currentVal)) {
          setMemory((prev) => prev + currentVal);
          setWaitingForOperand(true);
        }
        break;
      case 'M-':
        if (!Number.isNaN(currentVal)) {
          setMemory((prev) => prev - currentVal);
          setWaitingForOperand(true);
        }
        break;
    }
  };

  // Select historical calculation value to overwrite or insert
  const handleSelectHistoryVal = (val: string) => {
    playClickSound(500, 0.03);
    // If it contains operator symbols as an expression, parse active calculation
    if (val.includes('+') || val.includes('-') || val.includes('×') || val.includes('÷')) {
      // Just paste directly
      setDisplay('0');
      setPreviousValue(null);
      setOperator(null);
      setEquation(val);
      setWaitingForOperand(true);
    } else {
      setDisplay(val);
      setWaitingForOperand(true);
    }
  };

  // Physical Keyboard Listener integration
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key;
      
      // Prevent browser default scrolling or finding on keyboard standard keys
      if (['/', '*', '-', '+', 'Enter', 'Backspace', 'Escape'].includes(key)) {
        event.preventDefault();
      }

      setLastKeyPressed(key);
      setTimeout(() => setLastKeyPressed(null), 120);

      // Digits routing
      if (/[0-9]/.test(key)) {
        handleDigit(key);
      } else if (key === '.') {
        handleDecimal();
      } else if (key === '+') {
        handleOperator('+');
      } else if (key === '-') {
        handleOperator('-');
      } else if (key === '*') {
        handleOperator('×');
      } else if (key === '/') {
        handleOperator('÷');
      } else if (key === '=' || key === 'Enter') {
        handleEquals();
      } else if (key === 'Backspace') {
        handleBackspace();
      } else if (key === 'Escape') {
        clearAll();
      } else if (key === '%') {
        handlePercent();
      } else if (key === 'c' || key === 'C') {
        clearEntry();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [display, previousValue, operator, waitingForOperand, memory, soundEnabled]);

  return (
    <div id="calculator-app" className="w-full max-w-5xl mx-auto px-4 py-6">
      {/* Title Header */}
      <header className="text-center mb-8">
        <h1 className="text-4xl font-extrabold font-display tracking-tight flex items-center justify-center gap-2">
          <span className="text-gold-accent">PRECISION</span>
          <span className="font-light text-slate-100">CALCULATOR</span>
        </h1>
        <p className="text-slate-600 text-[10px] font-mono tracking-widest uppercase mt-1">ADVANCED TACTILE COMPUTATION ENGINE</p>
      </header>

      {/* Grid Interface */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        
        {/* Core Calculator Module (8 cols) */}
        <div id="calc-body-frame" className="md:col-span-8 bg-[#161616] border border-charcoal-border rounded-3xl shadow-2xl shadow-black/90 overflow-hidden flex flex-col p-6 sm:p-8 relative">
          
          {/* Top Options Bar */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              {/* Sound toggle button */}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
                  soundEnabled 
                    ? 'border-gold-accent bg-gold-accent/15 text-gold-accent' 
                    : 'border-charcoal-border bg-charcoal-btn text-slate-500 hover:text-[#bbb] hover:bg-charcoal-accent-btn'
                }`}
                title={soundEnabled ? "Mute audio response" : "Enable tactile sound response"}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Show Keyboard guide toggle */}
              <button
                onClick={() => setShowHelp(!showHelp)}
                className={`p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer ${
                  showHelp 
                    ? 'border-gold-accent bg-gold-accent/15 text-gold-accent' 
                    : 'border-charcoal-border bg-charcoal-btn text-slate-500 hover:text-[#bbb] hover:bg-charcoal-accent-btn'
                }`}
                title="Keyboard controls guide"
              >
                <Keyboard className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {/* Memory Indicator Flag */}
              {memory !== 0 && (
                <div 
                  className="px-2.5 py-1 bg-gold-accent/10 text-gold-accent text-[11px] font-mono font-semibold rounded-lg border border-gold-accent/30 animate-pulse"
                  title={`Stored Memory value: ${memory}`}
                >
                  M: {formatMathResult(memory)}
                </div>
              )}

              {/* Mobile History Panel toggle overlay */}
              <button
                onClick={() => setShowHistoryMobile(!showHistoryMobile)}
                className="md:hidden p-2 rounded-xl border border-charcoal-border bg-charcoal-btn text-slate-300 hover:bg-charcoal-accent-btn flex items-center gap-1 cursor-pointer"
                title="View history logs"
              >
                <History className="w-4 h-4 text-gold-accent" />
                <span className="text-xs font-semibold font-mono text-[#D4A373]">HISTORY ({history.length})</span>
              </button>
            </div>
          </div>

          {/* Display Output Board */}
          <div id="calculator-display" className="bg-[#0D0D0D] border border-charcoal-border rounded-2xl p-6 mb-6 flex flex-col justify-end text-right min-h-[140px] shadow-inner relative overflow-hidden">
            <div className="absolute top-2 left-3 text-[9px] text-[#444] font-mono tracking-widest uppercase select-none">Mathematical LCD</div>
            
            {/* Expression Log preview trailing */}
            <div className="text-[#555] font-mono text-xs sm:text-sm min-h-[20px] mb-2 break-all font-medium pr-1 select-none tracking-wide">
              {equation || (operator ? `${previousValue} ${operator}` : '')}
            </div>

            {/* Principal digit display */}
            <div 
              id="lcd-principal-value" 
              className="font-sans text-4xl sm:text-6xl font-light text-white tracking-wide break-all transition-all duration-70"
              style={{ fontSize: display.length > 10 ? '2.2rem' : undefined }}
            >
              {display}
            </div>
          </div>

          {/* Memory Register buttons Bar */}
          <div className="grid grid-cols-4 gap-2 mb-4">
            {['MC', 'MR', 'M+', 'M-'].map((memOp) => (
              <button
                key={memOp}
                onClick={() => handleMemory(memOp as any)}
                className="py-1.5 px-3 rounded-lg bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border text-xs text-slate-400 hover:text-slate-250 font-mono font-bold transition-all border border-charcoal-border shadow-2xs cursor-pointer"
              >
                {memOp}
              </button>
            ))}
          </div>

          {/* Standard Key Matrix Grid Layout */}
          <div id="calculator-key-matrix" className="grid grid-cols-4 gap-2.5 sm:gap-3">
            {/* Row 1 */}
            <button
              onClick={clearAll}
              className="py-3.5 sm:py-4 rounded-xl text-sm sm:text-base font-bold bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent font-mono cursor-pointer"
              title="Clear entire state"
            >
              AC
            </button>
            <button
              onClick={clearEntry}
              className="py-3.5 sm:py-4 rounded-xl text-sm sm:text-base font-bold bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent font-mono cursor-pointer"
              title="Clear entry cursor"
            >
              CE
            </button>
            <button
              onClick={handlePercent}
              className="py-3.5 sm:py-4 rounded-xl text-sm sm:text-base font-bold bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent font-mono cursor-pointer"
            >
              %
            </button>
            <button
              onClick={() => handleOperator('÷')}
              className={`py-3.5 sm:py-4 rounded-xl text-lg font-bold border transition-all cursor-pointer ${
                operator === '÷' 
                  ? 'bg-gold-accent border-gold-dark text-black shadow-md shadow-gold-accent/20' 
                  : 'bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent'
              }`}
            >
              ÷
            </button>

            {/* Row 2 */}
            <button
              onClick={() => handleDigit('7')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              7
            </button>
            <button
              onClick={() => handleDigit('8')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              8
            </button>
            <button
              onClick={() => handleDigit('9')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              9
            </button>
            <button
              onClick={() => handleOperator('×')}
              className={`py-3.5 sm:py-4 rounded-xl text-lg font-bold border transition-all cursor-pointer ${
                operator === '×' 
                  ? 'bg-gold-accent border-gold-dark text-black shadow-md shadow-gold-accent/20' 
                  : 'bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent'
              }`}
            >
              ×
            </button>

            {/* Row 3 */}
            <button
              onClick={() => handleDigit('4')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              4
            </button>
            <button
              onClick={() => handleDigit('5')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              5
            </button>
            <button
              onClick={() => handleDigit('6')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              6
            </button>
            <button
              onClick={() => handleOperator('-')}
              className={`py-3.5 sm:py-4 rounded-xl text-lg font-bold border transition-all cursor-pointer ${
                operator === '-' 
                  ? 'bg-gold-accent border-gold-dark text-black shadow-md shadow-gold-accent/20' 
                  : 'bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent'
              }`}
            >
              -
            </button>

            {/* Row 4 */}
            <button
              onClick={() => handleDigit('1')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              1
            </button>
            <button
              onClick={() => handleDigit('2')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              2
            </button>
            <button
              onClick={() => handleDigit('3')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              3
            </button>
            <button
              onClick={() => handleOperator('+')}
              className={`py-3.5 sm:py-4 rounded-xl text-lg font-bold border transition-all cursor-pointer ${
                operator === '+' 
                  ? 'bg-gold-accent border-gold-dark text-black shadow-md shadow-gold-accent/20' 
                  : 'bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent'
              }`}
            >
              +
            </button>

            {/* Row 5 */}
            <button
              onClick={handleNegate}
              className="py-3.5 sm:py-4 rounded-xl text-sm sm:text-base font-bold bg-[#2A2A2A] hover:bg-[#323232] border border-[#3D3D3D] text-gold-accent font-mono cursor-pointer"
              title="Toggle positive/negative"
            >
              +/-
            </button>
            <button
              onClick={() => handleDigit('0')}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-semibold bg-charcoal-btn hover:bg-charcoal-accent-btn active:bg-charcoal-border border border-[#333] font-display text-slate-200 shadow-xs cursor-pointer"
            >
              0
            </button>
            <button
              onClick={handleDecimal}
              className="py-3.5 sm:py-4 rounded-xl text-lg font-bold bg-[#1F1F1F] hover:bg-[#252525] border border-[#333] text-slate-300 font-display cursor-pointer"
            >
              .
            </button>
            <button
              onClick={handleEquals}
              className="py-3.5 sm:py-4 rounded-xl text-xl font-bold bg-gold-accent hover:bg-[#e4b383] active:bg-[#c49363] text-black shadow-lg shadow-gold-accent/15 transition-all border-none cursor-pointer"
            >
              =
            </button>
          </div>

          {/* Quick Clear Character helper */}
          <div className="mt-4 flex items-center justify-between bg-[#111] border border-charcoal-border p-2 rounded-xl text-xs gap-3">
            <span className="text-[#555] select-none font-mono">Mistake? Press Backspace anytime or</span>
            <button
              onClick={handleBackspace}
              className="flex items-center gap-1.5 px-3 py-1 bg-charcoal-btn hover:bg-[#252525] border border-charcoal-border text-gold-accent rounded-lg font-semibold font-mono text-xs cursor-pointer shadow-xs transition-colors"
            >
              <Delete className="w-3.5 h-3.5" />
              <span>BACKSPACE</span>
            </button>
          </div>

          {/* Help keyboard indicators panel inside a collapsible slide */}
          <AnimatePresence>
            {showHelp && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-4"
              >
                <div className="bg-[#111] border border-charcoal-border rounded-2xl p-4 text-xs text-slate-300 space-y-1.5 font-sans shadow-inner">
                  <div className="font-bold flex items-center gap-1.5 mb-2 border-b border-charcoal-border pb-2 text-gold-accent uppercase tracking-wider">
                    <HelpCircle className="w-4 h-4 text-xs" />
                    <span>Keyboard Shortcut Diagnostics</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-slate-400 font-mono">
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-charcoal-border rounded">
                      <span>[0-9] .</span> 
                      <span className="font-bold text-gold-accent text-[10px]">Digits / Decimal</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-charcoal-border rounded">
                      <span>+ - * /</span> 
                      <span className="font-bold text-gold-accent text-[10px]">Operators</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-charcoal-border rounded">
                      <span>Enter / =</span> 
                      <span className="font-bold text-emerald-500 text-[10px]">Evaluate</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-charcoal-border rounded">
                      <span>Backspace</span> 
                      <span className="font-bold text-rose-500 text-[10px]">Back Char</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-[#282828] rounded">
                      <span>Escape</span> 
                      <span className="font-bold text-amber-500 text-[10px]/95">AC (Reset)</span>
                    </div>
                    <div className="flex justify-between items-center bg-[#151515] p-1 px-2 border border-[#282828] rounded">
                      <span>%</span> 
                      <span className="font-bold text-gold-accent text-[10px]">Percentage</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Flash feedback indicator telling the user which physical keyboard key was parsed */}
          <AnimatePresence>
            {lastKeyPressed && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute right-4 bottom-4 bg-[#111] border border-gold-accent/20 text-gold-accent text-[10px] font-mono font-bold px-2.5 py-1 rounded-md shadow-lg pointer-events-none uppercase tracking-wider"
              >
                Key: {lastKeyPressed === ' ' ? 'Space' : lastKeyPressed}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Sidebar - History & Physical Constants (4 cols) */}
        <div id="desktop-sidebar-frame" className="hidden md:flex md:col-span-4 flex-col gap-6">
          <div className="flex-1 min-h-[300px]">
            <HistoryPanel 
              history={history} 
              onSelect={handleSelectHistoryVal}
              onClearHistory={() => setHistory([])}
            />
          </div>

          {/* Elegant Physical Constants Card requested by layout */}
          <div id="physical-constants-card" className="bg-[#111] border border-charcoal-border rounded-2xl p-5 shadow-xl shadow-black/60 text-slate-300">
            <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#444] border-b border-charcoal-border pb-3 mb-3 flex justify-between items-center">
              <span>Physical Constants</span>
              <span className="text-[9px] text-[#D4A373] font-normal hover:underline cursor-none">CLICK TO INPUT</span>
            </h3>
            <div className="space-y-2 font-mono text-xs">
              {[
                { name: "Pi (π)", value: "3.14159265" },
                { name: "Euler's (e)", value: "2.71828182" },
                { name: "Golden Ratio (φ)", value: "1.61803398" },
                { name: "Planck h (m²kg/s)", value: "6.626e-34" }
              ].map((item) => (
                <div 
                  key={item.name} 
                  onClick={() => handleSelectHistoryVal(item.value)}
                  className="flex justify-between items-center cursor-pointer p-1.5 rounded hover:bg-charcoal-btn transition-all group"
                  title={`Insert constant ${item.name} into calculator Display`}
                >
                  <span className="text-[#555] group-hover:text-slate-300 transition-colors">{item.name}</span>
                  <span className="text-[#D4A373] font-semibold tracking-wide">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile History Drawer Slide overlay with modern dark look */}
      <AnimatePresence>
        {showHistoryMobile && (
          <div className="fixed inset-0 z-50 md:hidden bg-black/75 backdrop-blur-xs flex items-end justify-center">
            {/* Click backdrop to exit */}
            <div className="absolute inset-0" onClick={() => setShowHistoryMobile(false)} />
            
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="relative w-full max-w-lg bg-[#161616] border-t border-charcoal-border rounded-t-3xl p-5 shadow-2xl max-h-[85vh] flex flex-col z-10"
            >
              {/* Drawer Handle overlay */}
              <div className="w-12 h-1 bg-[#222] rounded-full mx-auto mb-4" />
              
              <div className="flex-1 overflow-y-auto">
                <HistoryPanel 
                  history={history} 
                  onSelect={(v) => {
                    handleSelectHistoryVal(v);
                    setShowHistoryMobile(false);
                  }}
                  onClearHistory={() => {
                    setHistory([]);
                  }}
                />
              </div>

              <button
                onClick={() => setShowHistoryMobile(false)}
                className="mt-4 w-full py-3 bg-charcoal-btn hover:bg-charcoal-accent-btn text-gold-accent font-mono font-bold rounded-xl transition-colors text-xs uppercase tracking-wider cursor-pointer"
              >
                Close Drawer
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
