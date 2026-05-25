/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Calculator from './components/Calculator';

export default function App() {
  return (
    <div id="calculator-app-wrapper" className="min-h-screen w-full bg-charcoal-deep text-slate-300 flex flex-col justify-between selection:bg-gold-accent selection:text-black">
      {/* Top Deco Bar conforming to theme design */}
      <div className="w-full h-10 bg-[#121212] border-b border-charcoal-border/70 flex items-center justify-between px-6 text-[11px] font-mono tracking-widest text-[#666] select-none">
        <div className="font-semibold flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-gold-accent animate-pulse"></span>
          <span>PRECISION V1.4 — ADVANCED COMPUTATION ENGINE</span>
        </div>
        <div className="hidden sm:flex items-center gap-6">
          <span className="hover:text-gold-accent transition-colors cursor-pointer">FILE</span>
          <span className="hover:text-gold-accent transition-colors cursor-pointer">EDIT</span>
          <span className="hover:text-gold-accent transition-colors cursor-pointer">VIEW</span>
          <span className="hover:text-gold-accent transition-colors cursor-pointer">SCIENCE</span>
          <span className="hover:text-gold-accent transition-colors cursor-pointer">HELP</span>
        </div>
      </div>

      <main className="w-full max-w-7xl mx-auto flex-1 flex items-center justify-center p-4">
        <Calculator />
      </main>
      
      {/* Custom status footer replicating the design */}
      <footer className="h-12 bg-[#111] border-t border-[#151515] px-6 flex items-center justify-between text-[11px] font-mono text-[#444] tracking-wider select-none">
        <div>STANDARD MODE | 64-BIT FLOATING POINT PRECISION</div>
        <div className="flex items-center gap-1.5 font-bold">
          <span className="text-[#3a5] font-sans">●</span> STATUS: READY
        </div>
      </footer>
    </div>
  );
}
