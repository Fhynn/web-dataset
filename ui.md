import React, { useState } from 'react';
import { 
  UploadCloud, Sparkles, Shield, Lock, LayoutList, 
  Rows, AlertCircle, CheckCircle2, ChevronRight, 
  FileText, ArrowRight, Database
} from 'lucide-react';

export default function App() {
  const [isHovering, setIsHovering] = useState(false);

  return (
    // Kontainer Utama Workspace - Full Screen, tanpa scroll global
    <div className="flex h-screen w-full bg-[#FAFAFA] font-sans text-gray-900 overflow-hidden selection:bg-blue-100 selection:text-blue-900">
      
      {/* Background Grid Pattern (Sangat Halus) */}
      <div 
        className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none" 
        style={{ 
          backgroundImage: 'linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)', 
          backgroundSize: '24px 24px'
        }}
      ></div>

      {/* =========================================
          LEFT SIDEBAR (Navigasi Langkah)
      ========================================= */}
      <aside className="w-[280px] bg-white border-r border-gray-200/80 flex flex-col justify-between z-10 shadow-[4px_0_24px_rgba(0,0,0,0.01)] relative">
        
        <div className="p-6">
          {/* Logo App */}
          <div className="flex items-center gap-3 mb-12 cursor-pointer">
            <div className="w-8 h-8 rounded-lg bg-black flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-[16px] font-extrabold tracking-tight text-black leading-none">CleanSet AI</h1>
              <p className="text-[12px] text-gray-500 font-medium mt-1">Data cleaning workspace</p>
            </div>
          </div>

          {/* Stepper Navigation */}
          <nav className="flex flex-col gap-1">
            
            {/* Step 1: Active */}
            <div className="flex items-start gap-4 p-3 rounded-xl bg-gray-50/80 border border-gray-100 shadow-sm transition-all">
              <div className="w-7 h-7 rounded-full bg-black text-white flex items-center justify-center text-[12px] font-bold mt-0.5 shadow-md">
                1
              </div>
              <div>
                <h3 className="text-[14px] font-bold text-black">Upload Dataset</h3>
                <p className="text-[12px] text-gray-500 font-medium">Current step</p>
              </div>
            </div>

            {/* Step 2: Locked */}
            <div className="flex items-start gap-4 p-3 rounded-xl opacity-60">
              <div className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-400 flex items-center justify-center text-[12px] font-bold mt-0.5">
                2
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-gray-600">Profile Dataset</h3>
                <p className="text-[12px] text-gray-400 font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Locked until ready
                </p>
              </div>
            </div>

            {/* Step 3: Locked */}
            <div className="flex items-start gap-4 p-3 rounded-xl opacity-60">
              <div className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-400 flex items-center justify-center text-[12px] font-bold mt-0.5">
                3
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-gray-600">AI Recommendations</h3>
                <p className="text-[12px] text-gray-400 font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Locked until ready
                </p>
              </div>
            </div>

            {/* Step 4: Locked */}
            <div className="flex items-start gap-4 p-3 rounded-xl opacity-60">
              <div className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-400 flex items-center justify-center text-[12px] font-bold mt-0.5">
                4
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-gray-600">Apply Cleaning</h3>
                <p className="text-[12px] text-gray-400 font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Locked until ready
                </p>
              </div>
            </div>

            {/* Step 5: Locked */}
            <div className="flex items-start gap-4 p-3 rounded-xl opacity-60">
              <div className="w-7 h-7 rounded-full bg-white border border-gray-200 text-gray-400 flex items-center justify-center text-[12px] font-bold mt-0.5">
                5
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-gray-600">Export Result</h3>
                <p className="text-[12px] text-gray-400 font-medium flex items-center gap-1">
                  <Lock className="w-3 h-3" /> Locked until ready
                </p>
              </div>
            </div>

          </nav>
        </div>

        {/* Trust Badge / Info (Bottom Left) */}
        <div className="p-6">
          <div className="p-4 rounded-xl bg-white border border-emerald-100 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
            <h4 className="text-[13px] font-bold text-gray-900 flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-emerald-500" /> Private by default
            </h4>
            <p className="text-[12px] text-gray-500 font-medium leading-relaxed">
              V1 uses temporary dataset processing. Login and history are optional later.
            </p>
          </div>
        </div>
      </aside>


      {/* =========================================
          MAIN & RIGHT SIDEBAR WRAPPER
      ========================================= */}
      <div className="flex-1 flex flex-col relative z-10 h-full">
        
        {/* Top Navigation Bar */}
        <header className="h-16 bg-white/60 backdrop-blur-md border-b border-gray-200/80 flex items-center justify-between px-8 shrink-0">
          <div>
            <h2 className="text-[11px] font-bold text-gray-400 tracking-widest uppercase mb-0.5">Workspace</h2>
            <p className="text-[13px] text-gray-600 font-medium">Step 1 of 5: upload and validate a CSV file.</p>
          </div>
          <button className="bg-white border border-gray-200 text-gray-700 text-[13px] font-bold px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors shadow-sm active:scale-95">
            Try demo dataset
          </button>
        </header>

        {/* Content Area (Split between Main and Inspector) */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* MAIN CONTENT AREA (Dropzone) */}
          <main className="flex-1 overflow-y-auto p-8 lg:p-12 flex flex-col items-center">
            
            <div className="w-full max-w-3xl">
              
              {/* Header Title Area */}
              <div className="flex items-start justify-between mb-8">
                <div>
                  <h3 className="text-[14px] font-bold text-gray-900 mb-1">Upload Dataset</h3>
                  <h2 className="text-3xl font-extrabold text-black tracking-tight mb-3">Start with a messy CSV</h2>
                  <p className="text-[14px] text-gray-500 font-medium leading-relaxed max-w-xl">
                    Choose a CSV file to prepare the profiling step. This screen only shows frontend validation states and sample dataset metadata for now.
                  </p>
                </div>
                <div className="bg-emerald-50 text-emerald-600 border border-emerald-200/60 px-3 py-1.5 rounded-lg text-[12px] font-bold flex items-center gap-1.5 shadow-sm">
                  <Lock className="w-3.5 h-3.5" /> Local preview
                </div>
              </div>

              {/* Ultra-Sleek Dropzone Container */}
              <div className="bg-white rounded-[1.5rem] border border-gray-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
                <div className="p-6 md:p-10">
                  
                  {/* Dropzone Area */}
                  <div 
                    className={`relative border-2 border-dashed rounded-[1rem] p-12 flex flex-col items-center justify-center text-center transition-all duration-300 ease-out cursor-pointer
                      ${isHovering 
                        ? 'border-black bg-gray-50/50 scale-[1.01]' 
                        : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/30'
                      }`}
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                  >
                    <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-all duration-300 ${isHovering ? 'bg-black text-white shadow-lg -translate-y-1' : 'bg-black text-white shadow-md'}`}>
                      <UploadCloud className="w-8 h-8" strokeWidth={1.5} />
                    </div>
                    
                    <h3 className="text-xl font-bold text-black mb-2 tracking-tight">
                      Drop your CSV file here
                    </h3>
                    <p className="text-[14px] text-gray-500 font-medium mb-8">
                      or <span className="text-black underline underline-offset-4 decoration-gray-300 hover:decoration-black transition-colors">click to browse</span> from your device
                    </p>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap justify-center gap-3">
                      <span className="px-4 py-1.5 bg-white border border-gray-200 text-[12px] font-semibold text-gray-600 rounded-full shadow-sm">
                        CSV format only
                      </span>
                      <span className="px-4 py-1.5 bg-white border border-gray-200 text-[12px] font-semibold text-gray-600 rounded-full shadow-sm">
                        Maximum size 25MB
                      </span>
                      <span className="px-4 py-1.5 bg-white border border-gray-200 text-[12px] font-semibold text-gray-600 rounded-full shadow-sm">
                        Header row required
                      </span>
                    </div>
                  </div>

                </div>

                {/* Dropzone Footer (Action Bar) */}
                <div className="bg-[#F8FAFC] border-t border-gray-200/60 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-[13px] text-gray-500 font-medium">
                    <Database className="w-4 h-4 text-gray-400" />
                    No real CSV parsing yet. Metadata is dummy for UI validation.
                  </div>
                  {/* Tombol dimatikan secara default hingga ada file (Menyesuaikan desain asli) */}
                  <button className="bg-gray-400 text-white text-[13px] font-bold px-5 py-2.5 rounded-lg cursor-not-allowed flex items-center gap-2 transition-all">
                    Analyze Dataset <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

            </div>
          </main>


          {/* RIGHT SIDEBAR (Inspector / Summary) */}
          <aside className="w-[320px] bg-white border-l border-gray-200/80 p-6 overflow-y-auto z-10 shrink-0">
            
            {/* Dataset Summary Card */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[14px] font-bold text-gray-900">Dataset Summary</h3>
                  <p className="text-[12px] text-gray-500 font-medium mt-0.5">Ready for profiling after upload</p>
                </div>
                <span className="bg-gray-100 text-gray-500 border border-gray-200 px-2.5 py-1 rounded-md text-[11px] font-bold">
                  Waiting
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {/* Stat Items */}
                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <LayoutList className="w-4 h-4 text-gray-400" />
                    <span className="text-[16px] font-bold text-gray-900">--</span>
                  </div>
                  <span className="text-[12px] font-medium text-gray-500">Total Rows</span>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <Rows className="w-4 h-4 text-gray-400" />
                    <span className="text-[16px] font-bold text-gray-900">--</span>
                  </div>
                  <span className="text-[12px] font-medium text-gray-500">Total Columns</span>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <AlertCircle className="w-4 h-4 text-gray-400" />
                    <span className="text-[16px] font-bold text-gray-900">--</span>
                  </div>
                  <span className="text-[12px] font-medium text-gray-500">Missing Values</span>
                </div>

                <div className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <CheckCircle2 className="w-4 h-4 text-gray-400" />
                    <span className="text-[16px] font-bold text-gray-900">--</span>
                  </div>
                  <span className="text-[12px] font-medium text-gray-500">Status</span>
                </div>
              </div>
            </div>

            {/* Validation Checklist Card */}
            <div>
              <h3 className="text-[14px] font-bold text-gray-900 mb-4">Validation checklist</h3>
              
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border border-gray-300 bg-white shadow-sm flex-shrink-0"></div>
                  <span className="text-[13px] font-medium text-gray-600">CSV format only</span>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border border-gray-300 bg-white shadow-sm flex-shrink-0"></div>
                  <span className="text-[13px] font-medium text-gray-600">Maximum size 25MB</span>
                </div>
                
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full border border-gray-300 bg-white shadow-sm flex-shrink-0"></div>
                  <span className="text-[13px] font-medium text-gray-600">Header row required</span>
                </div>
              </div>
            </div>

          </aside>

        </div>
      </div>

    </div>
  );
}