
import React, { useRef, useEffect, useState, useCallback, useImperativeHandle, forwardRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import { Detection, ViewMode, TargetMode } from '../types';
import { AlertCircle } from 'lucide-react';

interface DetectionCanvasProps {
  onDetectionsUpdate: (detections: Detection[]) => void;
  onModelLoaded: () => void;
  viewMode: ViewMode;
  targetMode: TargetMode;
  detectionColor: string;
  audioEnabled: boolean;
  showHeatmap: boolean;
  onRecordingComplete: (blob: Blob) => void;
}

export interface DetectionCanvasHandle {
  startRecording: () => void;
  stopRecording: () => void;
  initAudio: () => void;
  takeSnapshot: () => string | null;
}

const HEATMAP_GRID_SIZE = 30;
const DECAY_RATE = 0.985;
const INTENSITY_GAIN = 12;

const DetectionCanvas = forwardRef<DetectionCanvasHandle, DetectionCanvasProps>(({ 
  onDetectionsUpdate, 
  onModelLoaded,
  viewMode, 
  targetMode, 
  detectionColor,
  audioEnabled,
  showHeatmap,
  onRecordingComplete 
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const mainCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [model, setModel] = useState<cocoSsd.ObjectDetection | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const prevCentroids = useRef<Map<string, {x: number, y: number}>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const requestRef = useRef<number>(0);
  
  // Heatmap intensity grid
  const heatmapData = useRef<Float32Array>(new Float32Array(HEATMAP_GRID_SIZE * HEATMAP_GRID_SIZE));

  useImperativeHandle(ref, () => ({
    startRecording: () => {
      if (!mainCanvasRef.current) return;
      chunksRef.current = [];
      const stream = mainCanvasRef.current.captureStream(30);
      const mimeType = MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : 'video/mp4';
      const recorder = new MediaRecorder(stream, { mimeType });
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      recorder.onstop = () => onRecordingComplete(new Blob(chunksRef.current, { type: mimeType }));
      recorder.start();
      mediaRecorderRef.current = recorder;
    },
    stopRecording: () => mediaRecorderRef.current?.stop(),
    initAudio: () => {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    },
    takeSnapshot: () => {
      if (!mainCanvasRef.current) return null;
      return mainCanvasRef.current.toDataURL('image/png');
    }
  }));

  const playRadarBeep = useCallback(() => {
    if (!audioEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine'; 
      osc.frequency.setValueAtTime(900, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.1);
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } catch (e) {
      console.warn("Audio failure", e);
    }
  }, [audioEnabled]);

  useEffect(() => {
    const init = async () => {
      try {
        await tf.ready();
        const loadedModel = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
        setModel(loadedModel);
        onModelLoaded();

        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 720 }
          } 
        });

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => {
            videoRef.current?.play().catch(console.error);
          };
        }
      } catch (err) {
        setInitError("فشل في تهيئة الكاميرا. يرجى التحقق من الأذونات.");
      }
    };
    init();

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [onModelLoaded]);

  const drawHeatmap = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (!showHeatmap) return;
    
    const cellW = w / HEATMAP_GRID_SIZE;
    const cellH = h / HEATMAP_GRID_SIZE;
    
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    
    for (let y = 0; y < HEATMAP_GRID_SIZE; y++) {
      for (let x = 0; x < HEATMAP_GRID_SIZE; x++) {
        const intensity = heatmapData.current[y * HEATMAP_GRID_SIZE + x];
        if (intensity <= 0) continue;
        
        const alpha = Math.min(intensity / 100, 0.6);
        const r = Math.min(255, (intensity / 100) * 255);
        const b = Math.max(0, 255 - (intensity / 100) * 255);
        const g = Math.min(150, (intensity / 100) * 150);
        
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.fillRect(x * cellW, y * cellH, cellW, cellH);
      }
    }
    ctx.restore();
  };

  const drawViewport = (
    ctx: CanvasRenderingContext2D, 
    video: HTMLVideoElement, 
    mode: ViewMode, 
    detections: Detection[],
    x: number, y: number, w: number, h: number
  ) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    if (mode === 'NIGHT') {
      ctx.filter = 'brightness(1.6) sepia(1) hue-rotate(90deg) saturate(2.5) contrast(1.1)';
    } else if (mode === 'THERMAL') {
      ctx.filter = 'invert(0.9) hue-rotate(180deg) contrast(2.2) brightness(1.3) grayscale(0.2)';
    } else {
      ctx.filter = 'none';
    }

    ctx.drawImage(video, x, y, w, h);
    ctx.filter = 'none';

    drawHeatmap(ctx, w, h);

    detections.forEach(det => {
      const isHuman = det.class === 'person';
      if (targetMode === 'HUMAN' && !isHuman) return;
      if (targetMode === 'NON_HUMAN' && isHuman) return;

      const [bx, by, bw, bh] = det.bbox;
      const scaleX = w / video.videoWidth;
      const scaleY = h / video.videoHeight;
      const finalX = x + bx * scaleX;
      const finalY = y + by * scaleY;
      const finalW = bw * scaleX;
      const finalH = bh * scaleY;

      // BOX GLOW EFFECT
      ctx.shadowBlur = 20;
      ctx.shadowColor = detectionColor;
      ctx.strokeStyle = detectionColor;
      ctx.lineWidth = 2.5;
      
      // FULL RECTANGLE
      ctx.strokeRect(finalX, finalY, finalW, finalH);

      // CENTER DIAMOND SHAPE
      const cx = finalX + finalW / 2;
      const cy = finalY + finalH / 2;
      const dSize = 8;
      
      ctx.beginPath();
      ctx.moveTo(cx, cy - dSize);
      ctx.lineTo(cx + dSize, cy);
      ctx.lineTo(cx, cy + dSize);
      ctx.lineTo(cx - dSize, cy);
      ctx.closePath();
      
      ctx.fillStyle = detectionColor;
      ctx.fill();
      ctx.stroke();

      // LABELS
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      const labelText = `${det.class === 'person' ? 'بشر' : det.class.toUpperCase()} ${Math.round(det.score * 100)}%`;
      ctx.font = 'bold 14px "IBM Plex Sans Arabic", sans-serif';
      const tw = ctx.measureText(labelText).width;
      ctx.fillRect(finalX, finalY - 28, tw + 14, 28);
      
      ctx.shadowBlur = 10;
      ctx.shadowColor = detectionColor;
      ctx.fillStyle = detectionColor;
      ctx.fillText(labelText, finalX + 7, finalY - 9);
      
      if (det.isMoving) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(finalX + tw + 22, finalY - 14, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    });

    ctx.restore();
  };

  const processFrame = useCallback(async () => {
    if (model && videoRef.current && mainCanvasRef.current && videoRef.current.readyState >= 2) {
      const video = videoRef.current;
      const canvas = mainCanvasRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
      }

      const results = await model.detect(video, 16, 0.4);
      let moving = false;

      // Decay heatmap
      for (let i = 0; i < heatmapData.current.length; i++) {
        heatmapData.current[i] *= DECAY_RATE;
        if (heatmapData.current[i] < 0.1) heatmapData.current[i] = 0;
      }

      const detections: Detection[] = results.map(res => {
        const centroid = { x: res.bbox[0] + res.bbox[2]/2, y: res.bbox[1] + res.bbox[3]/2 };
        
        // Update Heatmap intensity
        const gridX = Math.floor((centroid.x / video.videoWidth) * HEATMAP_GRID_SIZE);
        const gridY = Math.floor((centroid.y / video.videoHeight) * HEATMAP_GRID_SIZE);
        if (gridX >= 0 && gridX < HEATMAP_GRID_SIZE && gridY >= 0 && gridY < HEATMAP_GRID_SIZE) {
          heatmapData.current[gridY * HEATMAP_GRID_SIZE + gridX] += INTENSITY_GAIN;
          if (heatmapData.current[gridY * HEATMAP_GRID_SIZE + gridX] > 100) heatmapData.current[gridY * HEATMAP_GRID_SIZE + gridX] = 100;
        }

        const key = `${res.class}-${Math.round(res.bbox[0]/40)}`;
        const prev = prevCentroids.current.get(key);
        const isMoving = prev ? Math.sqrt(Math.pow(centroid.x - prev.x, 2) + Math.pow(centroid.y - prev.y, 2)) > 15 : false;
        if (isMoving) moving = true;
        prevCentroids.current.set(key, centroid);
        return { ...res, centroid, isMoving };
      });

      if (moving) playRadarBeep();
      onDetectionsUpdate(detections);

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawViewport(ctx, video, viewMode, detections, 0, 0, canvas.width, canvas.height);
    }
    requestRef.current = requestAnimationFrame(processFrame);
  }, [model, viewMode, targetMode, detectionColor, playRadarBeep, onDetectionsUpdate, showHeatmap]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(processFrame);
    return () => cancelAnimationFrame(requestRef.current);
  }, [processFrame]);

  return (
    <div ref={containerRef} className="w-full h-full relative flex items-center justify-center bg-black/40 overflow-hidden">
      <video ref={videoRef} autoPlay muted playsInline className="hidden" />
      <canvas 
        ref={mainCanvasRef} 
        className="max-w-full max-h-full object-contain shadow-[0_0_100px_rgba(0,0,0,1)]" 
        style={{ 
          aspectRatio: videoRef.current ? `${videoRef.current.videoWidth}/${videoRef.current.videoHeight}` : '16/9',
          filter: 'contrast(1.1) brightness(1.05)'
        }}
      />
      {!model && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/95 z-50">
          <div className="text-center">
            <div className="w-16 h-16 border-y-2 border-red-600 animate-spin rounded-full mb-6 mx-auto shadow-[0_0_20px_rgba(220,38,38,0.3)]"></div>
            <p className="text-red-600 font-black tracking-widest animate-pulse uppercase text-[10px]">تهيئة_مصفوفة_الاستطلاع...</p>
          </div>
        </div>
      )}
      {initError && (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 p-10 z-[60]">
          <div className="text-center text-red-600 border border-red-900 p-8 rounded-[2rem] bg-red-950/10">
            <AlertCircle size={64} className="mx-auto mb-6 animate-bounce" />
            <p className="font-black text-xl uppercase tracking-tighter mb-2">فقدان الإشارة</p>
            <p className="font-medium text-xs text-red-400 opacity-70">{initError}</p>
          </div>
        </div>
      )}
    </div>
  );
});

export default DetectionCanvas;
