
export type ViewMode = 'NATURAL' | 'NIGHT' | 'THERMAL';
export type TargetMode = 'ALL' | 'HUMAN' | 'NON_HUMAN';

export interface Detection {
  bbox: [number, number, number, number];
  class: string;
  score: number;
  isMoving?: boolean;
  centroid?: { x: number; y: number };
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'INFO' | 'ALERT' | 'SYSTEM' | 'DANGER';
}

export interface AppState {
  isModelLoading: boolean;
  activeDetections: Detection[];
  viewMode: ViewMode;
  targetMode: TargetMode;
  detectionColor: string;
  isRecording: boolean;
  audioEnabled: boolean;
  showHeatmap: boolean;
  logs: LogEntry[];
  stats: {
    humanCount: number;
    objectCount: number;
    threatLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  };
}
