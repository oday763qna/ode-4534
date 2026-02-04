
import React, { useState, useRef, useCallback, useEffect } from 'react';
import Header from './components/Header';
import BottomNavbar from './components/BottomNavbar';
import DetectionCanvas, { DetectionCanvasHandle } from './components/DetectionCanvas';
import { AppState, ViewMode, TargetMode, Detection, LogEntry } from './types';
import { 
  Eye, 
  Moon, 
  Thermometer, 
  User, 
  Ghost, 
  CircleDot,
  Download,
  X,
  Terminal,
  History,
  Compass,
  ArrowRight,
  Flame,
  ShieldAlert
} from 'lucide-react';

const COLORS = [
  { id: 'tactical-red', hex: '#FF0000', name: 'أحمر تكتيكي' },
  { id: 'electric-cyan', hex: '#00FFFF', name: 'سيان كهربائي' },
  { id: 'vibrant-magenta', hex: '#FF00FF', name: 'ماجينتا حي' },
  { id: 'neon-green', hex: '#39FF14', name: 'أخضر نيون' },
  { id: 'solar-yellow', hex: '#FFFF00', name: 'أصفر شمسي' },
];

const App: React.FC = () => {
  const canvasRef = useRef<DetectionCanvasHandle>(null);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [telemetry, setTelemetry] = useState({ lat: '24.7136° N', long: '46.6753° E', alt: '612m' });
  
  const [state, setState] = useState<AppState>({
    isModelLoading: true,
    activeDetections: [],
    viewMode: 'NATURAL',
    targetMode: 'ALL',
    detectionColor: '#FF0000', 
    isRecording: false,
    audioEnabled: false,
    showHeatmap: false,
    logs: [],
    stats: { humanCount: 0, objectCount: 0, threatLevel: 'LOW' }
  });

  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);

  const addLog = useCallback((message: string, type: LogEntry['type'] = 'INFO') => {
    const newLog: LogEntry = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toLocaleTimeString('ar-EG'),
      message,
      type
    };
    setState(prev => ({
      ...prev,
      logs: [newLog, ...prev.logs].slice(0, 40)
    }));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setTelemetry(prev => ({
        ...prev,
        alt: `${Math.floor(612 + Math.random() * 5)}م`
      }));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const toggleRecording = () => {
    if (state.isRecording) {
      canvasRef.current?.stopRecording();
      setState(s => ({ ...s, isRecording: false }));
      addLog("نهاية جلسة التسجيل الميداني.", "SYSTEM");
    } else {
      canvasRef.current?.startRecording();
      setState(s => ({ ...s, isRecording: true }));
      addLog("بدء التسجيل التكتيكي النشط...", "ALERT");
    }
  };

  const takeSnapshot = () => {
    const dataUrl = canvasRef.current?.takeSnapshot();
    if (dataUrl) {
      setSnapshotUrl(dataUrl);
      addLog("تم التقاط صورة استطلاعية فورية.", "INFO");
    }
  };

  const toggleAudio = () => {
    const newAudioState = !state.audioEnabled;
    setState(s => ({ ...s, audioEnabled: newAudioState }));
    if (newAudioState) {
      canvasRef.current?.initAudio();
      addLog("تفعيل نظام التنبيه الصوتي.", "INFO");
    } else {
      addLog("تعطيل التنبيهات الصوتية المباشرة.", "INFO");
    }
  };

  const onModelLoaded = useCallback(() => {
    setState(s => ({ ...s, isModelLoading: false }));
    addLog("تمت تهيئة مصفوفة الاستطلاع بنجاح.", "SYSTEM");
  }, [addLog]);

  const onDetectionsUpdate = useCallback((d: Detection[]) => {
    setState(s => {
      const humans = d.filter(x => x.class === 'person').length;
      const others = d.length - humans;
      const moving = d.some(x => x.isMoving);
      
      let threat: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
      if (moving && humans > 0) threat = 'HIGH';
      else if (moving || humans > 0) threat = 'MEDIUM';

      return { 
        ...s, 
        activeDetections: d,
        stats: { humanCount: humans, objectCount: others, threatLevel: threat }
      };
    });
  }, []);

  const getThreatColor = () => {
    switch (state.stats.threatLevel) {
      case 'HIGH': return 'rgba(239, 68, 68, 0.2)';
      case 'MEDIUM': return 'rgba(234, 179, 8, 0.15)';
      default: return 'rgba(34, 197, 94, 0.05)';
    }
  };

  return (
    <div className="relative h-screen w-screen flex flex-col bg-zinc-950 text-white overflow-hidden font-sans" dir="rtl">
      
      {/* Tactical Threat Overlay (Vignette) */}
      <div 
        className="fixed inset-0 pointer-events-none z-[55] transition-colors duration-1000"
        style={{
          boxShadow: `inset 0 0 150px ${getThreatColor()}`,
        }}
      />

      <Header 
        isRecording={state.isRecording} 
        targetMode={state.targetMode === 'ALL' ? 'الكل' : state.targetMode === 'HUMAN' ? 'بشري' : 'أصول'} 
        threatLevel={state.stats.threatLevel} 
      />

      <div className="flex-1 flex flex-col lg:flex-row pt-16 pb-20 md:pb-28 overflow-hidden relative">
        
        <main className="flex-1 relative bg-black flex items-center justify-center overflow-hidden border-zinc-900 lg:border-r lg:border-l">
          
          <div className="w-full h-full max-w-full max-h-full flex items-center justify-center relative p-3 md:p-6 lg:p-8">
            <div className="relative w-full h-full border border-white/5 rounded-3xl overflow-hidden bg-zinc-900/10 shadow-[0_0_120px_rgba(0,0,0,1)] flex items-center justify-center transition-all duration-700">
              
              <DetectionCanvas 
                ref={canvasRef}
                viewMode={state.viewMode}
                targetMode={state.targetMode}
                detectionColor={state.detectionColor}
                audioEnabled={state.audioEnabled}
                showHeatmap={state.showHeatmap}
                onModelLoaded={onModelLoaded}
                onDetectionsUpdate={onDetectionsUpdate}
                onRecordingComplete={(blob) => setRecordedUrl(URL.createObjectURL(blob))}
              />

              <div className="absolute top-6 right-6 z-30 font-mono text-[9px] md:text-[10px] space-y-2 pointer-events-none opacity-90 animate-in fade-in slide-in-from-right-4 duration-1000">
                 <div className="flex items-center gap-3 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20 shadow-2xl">
                    <Compass size={12} className="text-zinc-300 animate-spin-slow" />
                    <span className="text-zinc-200 tracking-[0.2em] font-black">{telemetry.lat} / {telemetry.long}</span>
                 </div>
                 <div className="flex items-center gap-3 bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20 shadow-2xl">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                    <span className="text-zinc-300 font-black">الارتفاع: {telemetry.alt}</span>
                 </div>
              </div>

              <div className="absolute inset-0 pointer-events-none border-[30px] border-transparent border-t-zinc-950/40 border-b-zinc-950/40 opacity-50" />
            </div>
          </div>
        </main>

        <aside className={`
          ${showMobileSidebar ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
          fixed lg:relative top-0 right-0 h-full w-full sm:w-[420px] lg:w-[480px] 
          bg-zinc-950/98 lg:bg-transparent backdrop-blur-3xl lg:backdrop-blur-none border-l border-zinc-900 
          flex flex-col z-[100] lg:z-40 transition-transform duration-500 ease-out shadow-2xl lg:shadow-none
        `}>
          
          <div className="lg:hidden p-6 flex justify-between items-center border-b border-zinc-900 bg-zinc-950">
            <h2 className="text-lg font-black tracking-widest flex items-center gap-3 uppercase italic">
              <Terminal size={20} className="text-red-600" /> بيانات_النظام
            </h2>
            <button 
              onClick={() => setShowMobileSidebar(false)}
              className="p-3 bg-zinc-900 rounded-2xl text-white transform active:scale-90 transition-transform"
            >
              <ArrowRight size={24} className="rotate-180" />
            </button>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden">
            
            <div className="p-6 md:p-10 border-b border-zinc-900 grid grid-cols-2 gap-4 bg-zinc-900/10">
               <div className={`p-5 rounded-[2.5rem] border transition-all group relative overflow-hidden ${state.stats.threatLevel === 'HIGH' ? 'bg-red-950/20 border-red-500/50' : state.stats.threatLevel === 'MEDIUM' ? 'bg-yellow-950/20 border-yellow-500/30' : 'bg-zinc-900/60 border-white/5'}`}>
                  <p className={`text-[10px] font-black uppercase tracking-widest mb-1.5 ${state.stats.threatLevel === 'HIGH' ? 'text-red-400' : state.stats.threatLevel === 'MEDIUM' ? 'text-yellow-400' : 'text-zinc-600'}`}>التواقيع الحيوية</p>
                  <div className="flex items-baseline gap-2 relative z-10">
                    <p className={`text-5xl font-black ${state.stats.humanCount > 0 ? (state.stats.threatLevel === 'HIGH' ? 'text-red-500 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'text-yellow-500') : 'text-zinc-500'}`}>
                      {state.stats.humanCount.toString().padStart(2, '0')}
                    </p>
                    {state.stats.humanCount > 0 && <span className={`text-[10px] font-black animate-pulse ${state.stats.threatLevel === 'HIGH' ? 'text-red-600' : 'text-yellow-600'}`}>تم القفل</span>}
                  </div>
                  {state.stats.threatLevel === 'HIGH' && <ShieldAlert className="absolute -bottom-2 -left-2 w-16 h-16 text-red-500/10 rotate-12" />}
               </div>
               <div className={`p-5 rounded-[2.5rem] border transition-all ${state.stats.threatLevel === 'HIGH' ? 'bg-zinc-900/40 border-red-950' : 'bg-zinc-900/60 border-white/5'}`}>
                  <p className="text-[10px] text-zinc-600 font-black uppercase tracking-widest mb-1.5">الأصول المكتشفة</p>
                  <p className="text-5xl font-black text-white">
                    {state.stats.objectCount.toString().padStart(2, '0')}
                  </p>
               </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 md:p-10 space-y-12 pb-24">
              
              <section>
                <h3 className="text-[10px] text-zinc-500 font-black mb-8 uppercase tracking-[0.4em] border-b border-zinc-900 pb-3 flex items-center justify-between">
                  <span>ملفات الكشف</span>
                  <div className="flex gap-1.5">
                    <div className={`w-1.5 h-1.5 rounded-full animate-pulse ${state.stats.threatLevel === 'HIGH' ? 'bg-red-600' : 'bg-green-600'}`} />
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-800" />
                  </div>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <SidebarBtn icon={<Eye size={20}/>} active={state.viewMode === 'NATURAL'} onClick={() => setState(s => ({ ...s, viewMode: 'NATURAL' }))} label="بصري"/>
                  <SidebarBtn icon={<Moon size={20}/>} active={state.viewMode === 'NIGHT'} onClick={() => setState(s => ({ ...s, viewMode: 'NIGHT' }))} label="ليلي"/>
                  <SidebarBtn icon={<Thermometer size={20}/>} active={state.viewMode === 'THERMAL'} onClick={() => setState(s => ({ ...s, viewMode: 'THERMAL' }))} label="حراري"/>
                </div>
              </section>

              <section>
                <h3 className="text-[10px] text-zinc-500 font-black mb-8 uppercase tracking-[0.4em] border-b border-zinc-900 pb-3">تحليلات إضافية</h3>
                <div className="flex flex-col gap-4">
                  <SidebarRowBtn 
                    icon={<Flame size={22}/>} 
                    active={state.showHeatmap} 
                    onClick={() => {
                        const newState = !state.showHeatmap;
                        setState(s => ({ ...s, showHeatmap: newState }));
                        addLog(newState ? "تفعيل خريطة الكثافة الحرارية." : "تعطيل خريطة الكثافة.", "INFO");
                    }} 
                    label="خريطة كثافة الأصول" 
                  />
                </div>
              </section>

              <section>
                <h3 className="text-[10px] text-zinc-500 font-black mb-8 uppercase tracking-[0.4em] border-b border-zinc-900 pb-3">بروتوكول الاستهداف</h3>
                <div className="flex flex-col gap-4">
                  <SidebarRowBtn icon={<CircleDot size={22}/>} active={state.targetMode === 'ALL'} onClick={() => setState(s => ({ ...s, targetMode: 'ALL' }))} label="استطلاع عام"/>
                  <SidebarRowBtn icon={<User size={22}/>} active={state.targetMode === 'HUMAN'} onClick={() => setState(s => ({ ...s, targetMode: 'HUMAN' }))} label="مسح حيوي"/>
                  <SidebarRowBtn icon={<Ghost size={22}/>} active={state.targetMode === 'NON_HUMAN'} onClick={() => setState(s => ({ ...s, targetMode: 'NON_HUMAN' }))} label="تتبع الأصول"/>
                </div>
              </section>

              <section>
                <h3 className="text-[10px] text-zinc-500 font-black mb-8 uppercase tracking-[0.4em] border-b border-zinc-900 pb-3">معايرة ألوان المراقبة</h3>
                <div className="grid grid-cols-5 gap-4 h-16">
                  {COLORS.map(c => (
                    <button 
                      key={c.id}
                      onClick={() => setState(s => ({ ...s, detectionColor: c.hex }))}
                      className={`h-full rounded-2xl transition-all transform hover:scale-110 active:scale-90 border-4 ${state.detectionColor === c.hex ? 'border-white shadow-[0_0_25px_rgba(255,255,255,0.4)] scale-110' : 'border-transparent opacity-30 hover:opacity-60'}`}
                      style={{ backgroundColor: c.hex, boxShadow: state.detectionColor === c.hex ? `0 0 30px ${c.hex}44` : 'none' }}
                      title={c.name}
                    />
                  ))}
                </div>
              </section>

              <section className="pb-12">
                <h3 className="text-[10px] text-zinc-500 font-black mb-8 uppercase tracking-[0.4em] border-b border-zinc-900 pb-3 flex items-center gap-3">
                  <History size={16} /> سجل البيانات الزمني
                </h3>
                <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pl-3">
                  {state.logs.length === 0 ? (
                    <div className="py-16 text-center text-zinc-800 italic border-2 border-dashed border-zinc-900/50 rounded-[3rem]">
                      <p className="text-xs font-black uppercase tracking-widest opacity-20">لا يوجد سجل نشط</p>
                    </div>
                  ) : (
                    state.logs.map((log) => (
                      <div key={log.id} className={`text-[10px] border-r-4 pr-4 py-4 rounded-l-2xl border transition-all hover:bg-zinc-900/60 group ${log.type === 'ALERT' ? 'bg-red-950/10 border-red-500/20 border-r-red-500' : 'bg-zinc-900/40 border-white/5 border-r-zinc-800'}`}>
                        <div className="flex justify-between items-center mb-2">
                          <span className={`font-black tracking-[0.2em] ${log.type === 'ALERT' ? 'text-red-500' : log.type === 'SYSTEM' ? 'text-blue-500' : 'text-zinc-600'}`}>
                            [{log.type === 'ALERT' ? 'تنبيه' : log.type === 'SYSTEM' ? 'نظام' : 'معلومات'}]
                          </span>
                          <span className="text-[9px] text-zinc-700 font-mono font-bold">{log.timestamp}</span>
                        </div>
                        <p className="text-zinc-400 font-medium leading-relaxed group-hover:text-zinc-200 transition-colors">{log.message}</p>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </div>
        </aside>
      </div>

      <BottomNavbar 
        isRecording={state.isRecording}
        audioEnabled={state.audioEnabled}
        onToggleRecording={toggleRecording}
        onTakeSnapshot={takeSnapshot}
        onToggleAudio={toggleAudio}
        onToggleFullscreen={() => document.documentElement.requestFullscreen()}
        onToggleSidebar={() => setShowMobileSidebar(!showMobileSidebar)}
      />

      {snapshotUrl && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/98 p-6 md:p-12 animate-in fade-in zoom-in duration-500 backdrop-blur-3xl">
           <div className="bg-zinc-950 border border-white/10 rounded-[3rem] md:rounded-[4.5rem] overflow-hidden max-w-5xl w-full shadow-[0_0_150px_rgba(0,0,0,1)]">
              <div className="p-8 md:p-10 flex justify-between items-center border-b border-white/10 bg-white/5">
                 <h4 className="text-xl md:text-3xl font-black italic uppercase tracking-[0.4em] text-zinc-200">إطار بيانات الاستطلاع</h4>
                 <button onClick={() => setSnapshotUrl(null)} className="p-4 hover:bg-zinc-900 rounded-full text-zinc-500 transition-all hover:text-white transform active:scale-90"><X size={36} /></button>
              </div>
              <div className="relative overflow-hidden">
                <img src={snapshotUrl} className="w-full h-auto bg-black scale-100 transition-transform duration-1000 hover:scale-105" alt="Snapshot" />
              </div>
              <div className="p-10 md:p-12 flex flex-col sm:flex-row gap-6 bg-zinc-900/50">
                 <a href={snapshotUrl} download={`INTEL_FRAME_${Date.now()}.png`} className="flex-1 py-6 md:py-8 bg-white text-black font-black rounded-[2.5rem] flex items-center justify-center gap-5 hover:bg-zinc-200 transition-all text-base md:text-2xl uppercase tracking-widest shadow-2xl transform active:scale-95">
                    <Download size={32} /> حفظ في الأرشيف
                 </a>
                 <button onClick={() => setSnapshotUrl(null)} className="px-12 md:px-20 py-6 md:py-8 bg-zinc-900 text-zinc-500 font-black rounded-[2.5rem] hover:bg-red-950/20 hover:text-red-500 transition-all uppercase text-sm md:text-xl">تجاهل</button>
              </div>
           </div>
        </div>
      )}

      {recordedUrl && (
        <div className="fixed inset-0 z-[900] flex items-center justify-center bg-black/98 p-6 md:p-12 animate-in zoom-in duration-300">
          <div className="bg-zinc-950 border border-white/10 rounded-[3rem] md:rounded-[4.5rem] overflow-hidden max-w-7xl w-full shadow-[0_0_250px_rgba(220,38,38,0.1)] flex flex-col h-[85vh]">
            <div className="p-8 md:p-12 flex justify-between items-center border-b border-white/10 bg-white/5">
              <span className="font-black text-white uppercase tracking-[0.5em] text-lg md:text-3xl italic">سجل العمليات التكتيكي</span>
              <button onClick={() => setRecordedUrl(null)} className="p-4 hover:bg-zinc-900 rounded-full text-zinc-500 transition-all transform active:scale-90"><X size={44} /></button>
            </div>
            <div className="flex-1 bg-black flex items-center justify-center overflow-hidden">
               <video src={recordedUrl} controls autoPlay className="max-h-full max-w-full shadow-2xl" />
            </div>
            <div className="p-10 md:p-14 flex flex-col sm:flex-row gap-8 md:gap-12 bg-zinc-950">
              <a href={recordedUrl} download={`OPERATIONAL_LOG_${Date.now()}.webm`} className="flex-1 py-7 md:py-9 bg-white text-black font-black rounded-[3rem] flex items-center justify-center gap-6 transition-all text-lg md:text-3xl uppercase tracking-widest shadow-2xl transform active:scale-95">
                <Download size={40} /> تحميل سجل المهمة
              </a>
              <button onClick={() => setRecordedUrl(null)} className="px-12 md:px-24 py-7 md:py-9 bg-zinc-900 text-zinc-600 font-black rounded-[3rem] hover:bg-red-950/50 hover:text-red-500 transition-all uppercase text-base md:text-2xl">مسح الأدلة</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* UI Components */
const SidebarBtn = ({ icon, active, onClick, label }: { icon: React.ReactNode, active: boolean, onClick: () => void, label: string }) => (
  <button 
    onClick={onClick} 
    className={`p-6 md:p-8 rounded-[2rem] flex flex-col items-center gap-3 transition-all transform active:scale-95 border-2 ${active ? 'bg-white text-black border-white shadow-[0_15px_30px_rgba(255,255,255,0.1)] scale-105' : 'bg-zinc-900/40 border-white/5 text-zinc-700 hover:text-zinc-200 hover:border-white/10'}`}
  >
    <div className={`transform transition-all duration-700 ${active ? 'scale-125' : ''}`}>
      {icon}
    </div>
    <span className="text-[9px] font-black uppercase tracking-[0.2em] italic">{label}</span>
  </button>
);

const SidebarRowBtn = ({ icon, active, onClick, label }: { icon: React.ReactNode, active: boolean, onClick: () => void, label: string }) => (
  <button 
    onClick={onClick} 
    className={`w-full p-6 md:p-8 rounded-[2.5rem] flex items-center gap-6 transition-all transform active:scale-[0.98] border-2 text-right ${active ? 'bg-red-600/10 border-red-600 text-red-500 shadow-[0_15px_30px_rgba(220,38,38,0.2)] scale-[1.02]' : 'bg-zinc-900/40 border-white/5 text-zinc-700 hover:text-zinc-200 hover:border-white/10'}`}
  >
    <div className={`p-4 rounded-2xl transition-all duration-500 ${active ? 'bg-red-600 text-white shadow-2xl scale-110' : 'bg-zinc-800'}`}>
      {icon}
    </div>
    <span className="text-xs font-black uppercase flex-1 italic tracking-[0.2em]">{label}</span>
  </button>
);

export default App;
