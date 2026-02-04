
import React from 'react';
import { Camera, Video, Square, Volume2, VolumeX, Maximize, Layers, Scan, Cpu } from 'lucide-react';

interface BottomNavbarProps {
  isRecording: boolean;
  audioEnabled: boolean;
  onToggleRecording: () => void;
  onTakeSnapshot: () => void;
  onToggleAudio: () => void;
  onToggleFullscreen: () => void;
  onToggleSidebar?: () => void;
}

const BottomNavbar: React.FC<BottomNavbarProps> = ({
  isRecording,
  audioEnabled,
  onToggleRecording,
  onTakeSnapshot,
  onToggleAudio,
  onToggleFullscreen,
  onToggleSidebar
}) => {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-[60] bg-zinc-950/90 backdrop-blur-2xl border-t border-white/5 px-4 md:px-12 py-3 md:py-5 shadow-[0_-15px_40px_rgba(0,0,0,0.6)] transition-all duration-300">
      <div className="max-w-screen-2xl mx-auto flex items-center justify-between">
        
        {/* Left: System Overlays */}
        <div className="flex items-center gap-2 md:gap-4">
          <button 
            onClick={onToggleAudio}
            className={`p-3 md:p-4 rounded-2xl transition-all active:scale-90 transform hover:scale-105 ${audioEnabled ? 'bg-red-600 text-white shadow-xl shadow-red-600/30' : 'bg-zinc-900 text-zinc-500 border border-white/5 hover:bg-zinc-800'}`}
            title="تفعيل/تعطيل التنبيه الصوتي"
          >
            {audioEnabled ? <Volume2 size={20} className="animate-in fade-in" /> : <VolumeX size={20} className="animate-in fade-in" />}
          </button>
          
          <button 
            onClick={onToggleFullscreen}
            className="p-3 md:p-4 bg-zinc-900 text-zinc-500 rounded-2xl border border-white/5 hover:bg-zinc-800 hover:text-white transition-all active:scale-90 transform hover:scale-105 hidden sm:flex items-center justify-center"
            title="وضع ملء الشاشة"
          >
            <Maximize size={20} />
          </button>
        </div>

        {/* Center: Command Module */}
        <div className="flex items-center gap-3 md:gap-6 bg-zinc-900/40 p-1.5 md:p-2.5 rounded-[3rem] border border-white/10 shadow-inner">
          <button 
            onClick={onTakeSnapshot}
            className="p-4 md:p-5 text-zinc-500 hover:text-white transition-all transform hover:scale-110 active:scale-90 flex items-center justify-center rounded-full hover:bg-white/5"
            title="التقاط صورة استخباراتية"
          >
            <Camera size={26} />
          </button>
          
          <button 
            onClick={onToggleRecording}
            className={`p-6 md:p-8 rounded-full border-4 transition-all transform active:scale-95 ${isRecording ? 'bg-red-600 border-red-400 scale-110 animate-pulse shadow-2xl shadow-red-600/40' : 'bg-zinc-950 border-zinc-800 hover:border-red-600 hover:scale-105'}`}
          >
            {isRecording ? <Square fill="white" size={30} className="animate-in zoom-in" /> : <Video className="text-zinc-500 animate-in zoom-in" size={30} />}
          </button>

          <button 
            className={`p-4 md:p-5 text-zinc-500 hover:text-white transition-all transform hover:scale-110 active:scale-90 flex items-center justify-center lg:hidden rounded-full hover:bg-white/5`}
            onClick={onToggleSidebar}
            title="تبديل القائمة الجانبية"
          >
            <Layers size={26} />
          </button>
          
          <div className="hidden lg:flex items-center px-6 py-2 border-r border-zinc-800 mr-2">
            <div className="flex flex-col items-center">
              <Scan size={16} className="text-zinc-600 animate-pulse mb-1" />
              <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">الماسح</span>
            </div>
          </div>
        </div>

        {/* Right: Telemetry Indicators */}
        <div className="hidden md:flex items-center gap-8">
          <div className="flex flex-col items-start group cursor-default">
            <span className="text-[9px] text-zinc-600 font-black uppercase tracking-[0.2em] group-hover:text-zinc-400 transition-colors text-right w-full">الارتباط العصبي</span>
            <div className="flex gap-1 mt-1.5">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className={`w-1 h-3 rounded-full transition-all duration-500 ${i <= 4 ? 'bg-green-500 shadow-[0_0_5px_rgba(34,197,94,0.4)]' : 'bg-zinc-800'}`} />
              ))}
            </div>
          </div>
          <div className="hidden lg:flex flex-col items-start">
             <div className="flex items-center gap-2 mb-0.5">
                <Cpu size={12} className="text-blue-500" />
                <span className="text-[9px] text-zinc-600 font-black uppercase tracking-widest">المعالجة</span>
             </div>
             <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase">محسّن</span>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default BottomNavbar;
