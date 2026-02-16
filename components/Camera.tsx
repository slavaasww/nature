import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Camera as CameraIcon, X, Zap, ZapOff, Grid, Lock, Unlock } from 'lucide-react';
import { Button } from './Button';
import { Language } from '../types';
import { getTranslation } from '../utils/translations';

interface ControlButtonProps {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
}

const ControlButton: React.FC<ControlButtonProps> = ({ 
  onClick, 
  active, 
  children 
}) => (
  <button 
      onClick={onClick}
      className={`p-3 rounded-full backdrop-blur-md transition-all border ${
          active 
          ? 'bg-emerald-500/80 text-white border-emerald-500' 
          : 'bg-black/30 text-white border-white/20 hover:bg-black/50'
      }`}
      type="button"
  >
      {children}
  </button>
);

interface CameraProps {
  onCapture: (imageData: string) => void;
  onClose: () => void;
  language: Language;
}

export const Camera: React.FC<CameraProps> = ({ onCapture, onClose, language }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [error, setError] = useState<string>('');
  const streamRef = useRef<MediaStream | null>(null);

  // Camera Controls State
  const [capabilities, setCapabilities] = useState<MediaTrackCapabilities | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [wbLocked, setWbLocked] = useState(false);

  const t = getTranslation(language);

  const startCamera = async () => {
    try {
      // Request camera with ideal constraints for mobile
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
            facingMode: 'environment',
            width: { ideal: 1920 },
            height: { ideal: 1080 }
        },
        audio: false
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Wait for video to load metadata to ensure tracks are active
        videoRef.current.onloadedmetadata = () => {
            const track = stream.getVideoTracks()[0];
            // Check for capabilities (not supported in all browsers, e.g. Firefox)
            if (track.getCapabilities) {
                const caps = track.getCapabilities();
                setCapabilities(caps);
            }
        };
      }
    } catch (err) {
      console.error("Camera error:", err);
      setError(t.errorCamera);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
        // Turn off torch if it was on
        if (torchOn) {
             track.applyConstraints({ advanced: [{ torch: false }] } as any).catch(() => {});
        }
      });
    }
  };

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, []);

  const handleCapture = useCallback(() => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      // Match canvas size to video frame
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Draw video frame
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        // Optional: Bake grid into image if desired? 
        // Usually users want the clean photo, so we won't draw the grid here.

        const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
        stopCamera();
        onCapture(dataUrl);
      }
    }
  }, [onCapture]);

  // --- Toggle Handlers ---

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;

    try {
        const newStatus = !torchOn;
        // 'torch' is an advanced constraint
        await track.applyConstraints({
            advanced: [{ torch: newStatus }]
        } as any);
        setTorchOn(newStatus);
    } catch (e) {
        console.error("Failed to toggle torch", e);
    }
  };

  const toggleGrid = () => setShowGrid(!showGrid);

  const toggleWbLock = async () => {
      const track = streamRef.current?.getVideoTracks()[0];
      if (!track) return;
      
      try {
          const newLocked = !wbLocked;
          // 'continuous' means auto, 'manual' means fixed (locked)
          // Note: Browser support for 'manual' varies. 
          // If 'manual' isn't strictly supported, this might fail or do nothing, 
          // but we provide the UI feedback.
          const mode = newLocked ? 'manual' : 'continuous';
          
          await track.applyConstraints({
              whiteBalanceMode: mode
          } as any);
          
          setWbLocked(newLocked);
      } catch (e) {
          console.error("Failed to toggle white balance", e);
      }
  };

  if (error) {
    return (
      <div className="absolute inset-0 z-50 bg-black text-white flex flex-col items-center justify-center p-6 text-center">
        <p className="mb-4">{error}</p>
        <Button onClick={onClose} variant="secondary">{t.btnClose}</Button>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 z-50 bg-black flex flex-col overflow-hidden">
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        className="flex-1 w-full h-full object-cover"
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Grid Overlay */}
      {showGrid && (
          <div className="absolute inset-0 pointer-events-none z-0">
              <div className="w-full h-full border border-white/10 flex">
                  <div className="flex-1 border-r border-white/20 h-full"></div>
                  <div className="flex-1 border-r border-white/20 h-full"></div>
                  <div className="flex-1 h-full"></div>
              </div>
              <div className="absolute inset-0 flex flex-col">
                  <div className="flex-1 border-b border-white/20 w-full"></div>
                  <div className="flex-1 border-b border-white/20 w-full"></div>
                  <div className="flex-1 w-full"></div>
              </div>
          </div>
      )}
      
      {/* Top Controls Bar */}
      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-start pt-safe">
        <div className="flex flex-col gap-3">
             {/* Torch Toggle - Only show if supported */}
            {capabilities && 'torch' in capabilities && (
                <ControlButton onClick={toggleTorch} active={torchOn}>
                    {torchOn ? <Zap className="w-6 h-6 fill-current" /> : <ZapOff className="w-6 h-6" />}
                </ControlButton>
            )}

            {/* White Balance Lock - Only show if supported */}
            {capabilities && 'whiteBalanceMode' in capabilities && (
                <ControlButton onClick={toggleWbLock} active={wbLocked}>
                     {wbLocked ? <Lock className="w-6 h-6" /> : <Unlock className="w-6 h-6" />}
                </ControlButton>
            )}

            {/* Grid Toggle */}
            <ControlButton onClick={toggleGrid} active={showGrid}>
                <Grid className="w-6 h-6" />
            </ControlButton>
        </div>

        <Button onClick={onClose} variant="icon">
          <X className="w-6 h-6" />
        </Button>
      </div>

      {/* Bottom Action Area */}
      <div className="absolute bottom-0 left-0 right-0 p-8 flex justify-center bg-gradient-to-t from-black/60 via-black/30 to-transparent pt-20">
        <button 
          onClick={handleCapture}
          className="w-20 h-20 rounded-full border-4 border-white flex items-center justify-center bg-white/20 backdrop-blur-sm transition-transform active:scale-95 shadow-lg"
        >
          <div className="w-16 h-16 bg-white rounded-full shadow-inner" />
        </button>
      </div>
    </div>
  );
};