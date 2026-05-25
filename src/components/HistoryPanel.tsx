import { HistoryItem } from '../types';
import { Trash2, Copy, CornerDownLeft, Clock } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelect: (value: string) => void;
  onClearHistory: () => void;
}

export default function HistoryPanel({ history, onSelect, onClearHistory }: HistoryPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div id="history-panel-container" className="flex flex-col h-full bg-charcoal-card rounded-2xl border border-charcoal-border p-4 shadow-xl shadow-black/60 text-slate-300">
      <div className="flex items-center justify-between pb-3 border-b border-charcoal-border mb-3">
        <div className="flex items-center gap-2">
          <Clock id="history-icon" className="w-4 h-4 text-gold-accent" />
          <h2 id="history-heading" className="text-xs font-bold uppercase tracking-wider text-slate-300">Session History</h2>
        </div>
        {history.length > 0 && (
          <button
            id="clear-history-button"
            onClick={onClearHistory}
            className="flex items-center gap-1 px-2 py-1 text-xs text-gold-accent hover:text-gold-dark hover:bg-gold-accent/5 rounded-md transition-colors font-mono"
            title="Clear all history"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>CLEAR</span>
          </button>
        )}
      </div>

      <div id="history-scroll-area" className="flex-1 overflow-y-auto pr-1 max-h-[300px] md:max-h-full scrollbar-thin">
        <AnimatePresence initial={false}>
          {history.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-48 text-center text-slate-500 py-6"
            >
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">No calculation records</span>
              <span className="text-[10px] mt-1 text-slate-600">Apply arithmetic and hit =</span>
            </motion.div>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.15 }}
                  id={`history-item-${item.id}`}
                  className="group relative p-2.5 rounded-xl bg-charcoal-deep border border-charcoal-border/70 hover:border-gold-accent/40 shadow-inner transition-all"
                >
                  <div className="text-[9px] text-[#555] text-right font-mono mb-0.5 tracking-wider">
                    {item.timestamp}
                  </div>
                  <div 
                    onClick={() => onSelect(item.expression)}
                    className="text-xs text-[#666] hover:text-slate-300 cursor-pointer text-right break-all transition-colors font-mono tracking-tight pr-1"
                    title="Click to insert expression"
                  >
                    {item.expression} =
                  </div>
                  <div 
                    onClick={() => onSelect(item.result)}
                    className="text-sm font-semibold text-slate-200 hover:text-white cursor-pointer text-right break-all transition-colors font-sans tracking-wide flex items-center justify-end gap-1.5 mt-0.5"
                    title="Click to insert result"
                  >
                    <span className="text-gold-accent text-xs">≈</span>
                    <span className="font-mono">{item.result}</span>
                  </div>

                  {/* Actions overlay visible on hover */}
                  <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleCopy(item.id, item.result)}
                      className="p-1 text-slate-500 hover:text-slate-300 hover:bg-charcoal-btn rounded-md transition-all"
                      title="Copy result to clipboard"
                    >
                      {copiedId === item.id ? (
                        <span className="text-[9px] font-semibold text-emerald-500 px-1">Copied!</span>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => onSelect(item.result)}
                      className="p-1 text-slate-500 hover:text-slate-300 hover:bg-charcoal-btn rounded-md transition-all"
                      title="Insert to input"
                    >
                      <CornerDownLeft className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
