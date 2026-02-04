
import React from 'react';
import { Shield, Activity, Target, Wifi, Clock, Circle, AlertTriangle, ShieldAlert, CheckCircle } from 'lucide-react';

interface HeaderProps {
  isRecording: boolean;
  targetMode: string;
  threatLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

const Header: React.FC<HeaderProps> = ({ isRecording, targetMode, threatLevel }) => {
  const [time, setTime] = React.useState(new Date().toLocaleTimeString('ar-EG'));

  React.useEffect(() => {
    const timer = setInterval(() => setTime(new Date().toLocaleTimeString('ar-EG')), 1000);
    return () => clearInterval(timer);
  }, []);

  const getThreatStatus = () => {
    switch (threatLevel) {
      case 'HIGH':
        return {
          color: 'text-red-500',
          bg: 'bg-red-500/20',
          border: 'border-red-500/50',
          icon: <ShieldAlert className="w-4 h-4 animate-bounce" />,
          glow: 'shadow-[0_0_15px_rgba(239,68,68,0.4)]',
          label: 'تهديد مرتفع'
        };
      case 'MEDIUM':
        return {
          color: 'text-yellow-500',
          bg: 'bg-yellow-500/20',
          border: 'border-yellow-500/50',
          icon: <AlertTriangle className="w-4 h-4 animate-pulse" />,
          glow: 'shadow-[0_0_10px_rgba(234,179,8,0.3)]',
          label: 'تهديد متوسط'
        };
      default:
        return {
          color: 'text-green-500',
          bg: 'bg-green-500/10',
          border: 'border-green-500/20',
          icon: <CheckCircle className="w-4 h-4" />,
          glow: 'shadow-[0_0_10px_rgba(34,197,94,0.2)]',
          label: 'منطقة آمنة'
        };
    }
  };

  const status = getThreatStatus();

  return (
    <nav className="fixed top-0 left-0 right-0 z-[60] bg-zinc-950/80 backdrop-blur-xl border-b border-white/5 px-4 md:px-10 py-3 flex items-center justify-between shadow-2xl transition-all duration-500">
      {/* Brand & System Status */}
      <div className="flex items-center gap-4">
        <div className="relative hidden sm:block">
          <div className="bg-red-600 p-2 rounded-xl shadow-lg shadow-red-600/20 transform transition-transform hover:scale-110 duration-300">
            <Shield className="w-5 h-5 text-black" />
          </div>
          {isRecording && (
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-zinc-950 animate-ping" />
          )}
        </div>
        <div>
          <h1 className="text-sm md:text-xl font-black tracking-tighter text-white uppercase italic flex items-center gap-2">
            طيف <span className="text-red-600">الرؤية</span>
          </h1>
          <div className="flex items-center gap-2 mt-0.5">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
            <span className="text-[8px] md:text-[10px] text-zinc-500 font-mono tracking-widest uppercase">النظام قيد التشغيل</span>
          </div>
        </div>
      </div>

      {/* Center Intelligence Indicators */}
      <div className="flex items-center gap-2 md:gap-6 font-mono text-[9px] md:text-[10px]">
        <div className={`flex items-center gap-2 px-4 py-2 ${status.bg} border ${status.border} rounded-full transition-all duration-500 ${status.glow}`}>
          {status.icon}
          <span className={`${status.color} font-black uppercase tracking-widest`}>{status.label}</span>
        </div>

        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 rounded-full group cursor-help transition-all hover:bg-white/10">
          <Target className="w-3 h-3 text-zinc-400 group-hover:text-red-500 transition-colors" />
          <span className="text-zinc-300">تتبع: {targetMode}</span>
        </div>
      </div>

      {/* Environmental & Time Telemetry */}
      <div className="flex items-center gap-4 md:gap-6">
        <div className="hidden sm:flex items-center gap-4 text-zinc-600">
          <div className="flex items-center gap-1.5 group">
            <Wifi size={14} className="group-hover:text-green-500 transition-colors" />
            <span className="uppercase text-[9px] font-bold tracking-widest">اتصال مشفر</span>
          </div>
          <div className="flex items-center gap-2 border-r border-zinc-800 pr-4">
            <Clock size={14} />
            <span className="text-zinc-400 font-medium tabular-nums">{time}</span>
          </div>
        </div>
        
        {/* Mobile Recording Indicator */}
        {isRecording && (
          <div className="flex items-center gap-2 px-3 py-1 bg-red-600/20 rounded-full sm:hidden">
            <Circle className="w-2 h-2 fill-red-600 text-red-600 animate-pulse" />
            <span className="text-[9px] font-black text-red-500">تسجيل</span>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Header;
