
import React, { useState, useRef, useEffect } from 'react';
import { Droplets, Sun, Sprout, Share2, ArrowLeft, Loader2, X, Leaf, AlertTriangle, Stethoscope, PawPrint, Baby, Heart, Wind, Feather, Bell, CalendarClock, Beaker, Calendar, Clock } from 'lucide-react';
import { PlantData, ToxicityLevel, ToxicityInfo, Language } from '../types';
import { Button } from './Button';
import { generateShareCard } from '../utils/image';
import { getTranslation } from '../utils/translations';

interface ResultSheetProps {
  data: PlantData;
  image: string;
  onReset: () => void;
  language: Language;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

type CareType = 'light' | 'water' | 'soil';
type ToxicityTarget = 'pets' | 'humans';

export const ResultSheet: React.FC<ResultSheetProps> = ({ data, image, onReset, language, isFavorite, onToggleFavorite }) => {
  const [isSharing, setIsSharing] = useState(false);
  const [selectedCareTip, setSelectedCareTip] = useState<CareType | null>(null);
  const [showDiseaseModal, setShowDiseaseModal] = useState(false);
  const [selectedToxicity, setSelectedToxicity] = useState<ToxicityTarget | null>(null);
  const [showAirModal, setShowAirModal] = useState(false);
  const [reminderSet, setReminderSet] = useState(false);
  
  // Custom Reminder State
  const [reminderDate, setReminderDate] = useState<string>('');
  const [reminderTime, setReminderTime] = useState<string>('09:00');
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  const t = getTranslation(language);
  
  // Initialize reminder date based on frequency
  useEffect(() => {
    if (data.wateringSchedule?.frequencyDays) {
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + data.wateringSchedule.frequencyDays);
        setReminderDate(nextDate.toISOString().split('T')[0]);
    }
  }, [data]);

  const handleScroll = () => {
    if (scrollRef.current && imageRef.current) {
        const scrollTop = scrollRef.current.scrollTop;
        imageRef.current.style.transform = `translate3d(0, ${scrollTop * 0.5}px, 0) scale(${1 + scrollTop * 0.0005})`;
        imageRef.current.style.filter = `blur(${Math.min(scrollTop * 0.04, 8)}px)`;
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    let shareText = `${t.shareText} ${data.commonName} (${data.scientificName})!`;
    
    if (data.toxicity?.pets.level !== 'NON_TOXIC' || data.toxicity?.humans.level !== 'NON_TOXIC') {
        shareText += `\n⚠️ ${t.toxicityWarning}`;
    }

    const fullText = `${shareText}\n\n${data.description}\n\n${t.light}: ${data.careTips.light.summary}\n${t.water}: ${data.careTips.water.summary}`;

    try {
      // Generate share card for both methods
      const cardDataUrl = await generateShareCard(image, data, language);
      const res = await fetch(cardDataUrl);
      const blob = await res.blob();
      const file = new File([blob], "botaniscan-result.jpg", { type: "image/jpeg" });

      if (navigator.share) {
        const shareData = {
          files: [file],
          title: data.commonName,
          text: shareText,
        };

        if (navigator.canShare && navigator.canShare(shareData)) {
          await navigator.share(shareData);
        } else {
            await navigator.share({
              title: data.commonName,
              text: fullText,
              url: window.location.href
            });
        }
      } else {
        try {
            const item = new ClipboardItem({ "image/png": blob }); 
            await navigator.clipboard.write([item]);
            alert(t.shareCopied);
        } catch (clipboardError) {
            await navigator.clipboard.writeText(fullText);
            alert(t.shareTextCopied);
        }
      }
    } catch (error) {
      console.error('Error sharing:', error);
      try {
        await navigator.clipboard.writeText(fullText);
        alert(t.shareTextCopied);
      } catch (e) {}
    } finally {
        setIsSharing(false);
    }
  };

  const handleSetReminder = async () => {
      if (!data.wateringSchedule) return;

      if (!('Notification' in window)) {
          alert(t.enableNotif);
          return;
      }

      const permission = await Notification.requestPermission();
      
      if (permission === 'granted') {
          // Format date for display
          const scheduledDate = new Date(`${reminderDate}T${reminderTime}`);
          const dateStr = scheduledDate.toLocaleDateString();
          
          new Notification(t.reminderSetTitle, {
              body: `${t.reminderSuccess} ${dateStr} ${t.at} ${reminderTime}`,
              icon: '/icon-192.png' // Fallback
          });
          setReminderSet(true);
      } else {
          alert(t.enableNotif);
      }
  };

  const getToxicityStyles = (level: ToxicityLevel) => {
    switch (level) {
        case 'NON_TOXIC':
            return {
                bg: 'bg-emerald-50',
                border: 'border-emerald-100',
                iconBg: 'bg-emerald-100',
                text: 'text-emerald-800',
                iconColor: 'text-emerald-600',
                label: t.safe
            };
        case 'TOXIC_INGESTION':
            return {
                bg: 'bg-amber-50',
                border: 'border-amber-100',
                iconBg: 'bg-amber-100',
                text: 'text-amber-800',
                iconColor: 'text-amber-600',
                label: t.harmful
            };
        case 'TOXIC_CONTACT':
            return {
                bg: 'bg-rose-50',
                border: 'border-rose-100',
                iconBg: 'bg-rose-100',
                text: 'text-rose-800',
                iconColor: 'text-rose-600',
                label: t.irritation
            };
    }
  };

  const getCareConfig = (type: CareType) => {
    switch (type) {
        case 'light': 
            return { 
                Icon: Sun, 
                label: t.light, 
                colorClass: 'bg-orange-50 text-orange-800', 
                iconColor: 'text-orange-500',
                modalBg: 'bg-orange-100',
                modalIconColor: 'text-orange-600'
            };
        case 'water': 
            return { 
                Icon: Droplets, 
                label: t.water, 
                colorClass: 'bg-blue-50 text-blue-800', 
                iconColor: 'text-blue-500',
                modalBg: 'bg-blue-100',
                modalIconColor: 'text-blue-600'
            };
        case 'soil': 
            return { 
                Icon: Sprout, 
                label: t.soil, 
                colorClass: 'bg-emerald-50 text-emerald-800', 
                iconColor: 'text-emerald-500',
                modalBg: 'bg-emerald-100',
                modalIconColor: 'text-emerald-600'
            };
    }
  };

  const renderToxicityWidget = (target: ToxicityTarget, info: ToxicityInfo) => {
    const styles = getToxicityStyles(info.level);
    const Icon = target === 'pets' ? PawPrint : Baby;
    
    return (
        <button 
            onClick={() => setSelectedToxicity(target)}
            className={`flex-1 flex flex-col items-center justify-center p-4 rounded-2xl border transition-transform active:scale-95 shadow-sm ${styles.bg} ${styles.border}`}
        >
            <div className={`p-3 rounded-full mb-2 ${styles.iconBg} ${styles.iconColor}`}>
                <Icon className="w-6 h-6" />
            </div>
            <span className={`text-xs font-bold uppercase tracking-wider ${styles.text}`}>
                {target === 'pets' ? t.toxicityPets : t.toxicityHumans}
            </span>
            <span className={`text-[10px] font-medium mt-1 opacity-80 ${styles.text}`}>
                {styles.label}
            </span>
        </button>
    );
  };

  const renderCareCard = (type: CareType) => {
    const { Icon, label, colorClass, iconColor } = getCareConfig(type);

    return (
      <button 
        onClick={() => setSelectedCareTip(type)}
        className={`
            relative p-4 rounded-2xl transition-all duration-300 cursor-pointer overflow-hidden
            flex flex-col items-center justify-center text-center hover:scale-105 active:scale-95
            ${colorClass}
        `}
      >
        <div className="shrink-0 mb-2">
           <Icon className={`w-8 h-8 ${iconColor}`} />
        </div>
        
        <span className="block font-bold uppercase tracking-wider text-xs">
            {label}
        </span>
      </button>
    );
  };

  return (
    <div 
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex flex-col h-full bg-white relative overflow-y-auto no-scrollbar scroll-smooth"
    >
      {/* Header Image */}
      <div className="relative h-80 shrink-0 overflow-hidden z-0">
        <img 
            ref={imageRef}
            src={image} 
            alt={data.commonName} 
            className="w-full h-full object-cover origin-center will-change-transform" 
        />
        
        {/* Navigation Bar */}
        <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-center">
            <Button variant="icon" onClick={onReset}>
                <ArrowLeft className="w-5 h-5" />
            </Button>

            <Button 
                variant="icon" 
                onClick={onToggleFavorite}
                className={isFavorite ? "text-rose-500 bg-white" : "text-slate-900"}
            >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-rose-500' : ''}`} />
            </Button>
        </div>

        <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none z-10" />
      </div>

      {/* Content */}
      <div className="relative z-10 flex-1 bg-white rounded-t-3xl px-6 pt-8 pb-20 -mt-10 shadow-[0_-5px_20px_rgba(0,0,0,0.05)] min-h-[60vh]">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
              <h2 className="text-3xl font-bold text-slate-900 tracking-tight leading-tight">{data.commonName}</h2>
              <p className="text-slate-500 italic text-lg mt-1">{data.scientificName}</p>
          </div>
          {/* O2 Button - Only show if data exists */}
          {data.environmental && (
              <button 
                  onClick={() => setShowAirModal(true)}
                  className="bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-bold rounded-2xl p-3 flex flex-col items-center justify-center shadow-sm shrink-0 transition-colors"
              >
                  <span className="text-lg leading-none">O₂</span>
              </button>
          )}
        </div>

        <p className="text-slate-600 leading-relaxed mb-6">
          {data.description}
        </p>

        {/* Toxicity Section */}
        {data.toxicity && (
            <div className="flex gap-3 mb-8">
                {renderToxicityWidget('pets', data.toxicity.pets)}
                {renderToxicityWidget('humans', data.toxicity.humans)}
            </div>
        )}

        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">{t.careTips}</h3>

        <div className="grid grid-cols-3 gap-3 mb-8">
          {renderCareCard('light')}
          {renderCareCard('water')}
          {renderCareCard('soil')}
        </div>

        <div className="flex gap-3 mt-auto items-center">
            <Button className="flex-1" onClick={onReset}>{t.btnScanAgain}</Button>
            <Button variant="secondary" className="px-4" onClick={handleShare} disabled={isSharing}>
                {isSharing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Share2 className="w-5 h-5" />}
            </Button>
            {data.disease?.hasDisease && (
                <Button variant="secondary" className="px-4 bg-amber-50 border-amber-200 hover:bg-amber-100" onClick={() => setShowDiseaseModal(true)}>
                    <Leaf className="w-5 h-5 text-amber-700 rotate-45" />
                </Button>
            )}
        </div>
      </div>

      {/* Disease Modal */}
      {showDiseaseModal && data.disease && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
                  <button onClick={() => setShowDiseaseModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2">
                      <X className="w-5 h-5" />
                  </button>
                  <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                          <AlertTriangle className="w-6 h-6 text-amber-600" />
                      </div>
                      <h3 className="text-xl font-bold text-slate-900 leading-tight">{t.diseaseDetected}</h3>
                  </div>
                  <div className="space-y-4">
                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t.diagnosis}</span>
                          <p className="text-slate-900 font-semibold text-lg">{data.disease.name}</p>
                      </div>
                      <div>
                          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t.symptoms}</span>
                          <p className="text-slate-600 text-sm leading-relaxed">{data.disease.description}</p>
                      </div>
                      <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                          <div className="flex items-center gap-2 mb-2">
                              <Stethoscope className="w-4 h-4 text-emerald-600" />
                              <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">{t.treatment}</span>
                          </div>
                          <p className="text-slate-700 text-sm leading-relaxed font-medium">{data.disease.treatment}</p>
                      </div>
                  </div>
                  <Button className="w-full mt-6 bg-slate-900" onClick={() => setShowDiseaseModal(false)}>{t.btnUnderstand}</Button>
              </div>
          </div>
      )}

      {/* Toxicity Details Modal */}
      {selectedToxicity && data.toxicity && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
                <button onClick={() => setSelectedToxicity(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2">
                    <X className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-4 mb-6">
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${getToxicityStyles(data.toxicity[selectedToxicity].level).iconBg}`}>
                        {selectedToxicity === 'pets' 
                            ? <PawPrint className={`w-7 h-7 ${getToxicityStyles(data.toxicity[selectedToxicity].level).iconColor}`} />
                            : <Baby className={`w-7 h-7 ${getToxicityStyles(data.toxicity[selectedToxicity].level).iconColor}`} />
                        }
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 leading-tight">
                        {selectedToxicity === 'pets' ? t.forPets : t.forHumans}
                    </h3>
                </div>

                <div className={`p-4 rounded-xl border mb-4 ${getToxicityStyles(data.toxicity[selectedToxicity].level).bg} ${getToxicityStyles(data.toxicity[selectedToxicity].level).border}`}>
                    <span className={`text-xs font-bold uppercase tracking-wider mb-1 block ${getToxicityStyles(data.toxicity[selectedToxicity].level).text}`}>{t.status}</span>
                    <p className={`font-semibold text-lg ${getToxicityStyles(data.toxicity[selectedToxicity].level).text}`}>
                         {data.toxicity[selectedToxicity].level === 'NON_TOXIC' ? t.safe : 
                          data.toxicity[selectedToxicity].level === 'TOXIC_INGESTION' ? t.toxicIngestion : 
                          t.toxicContact}
                    </p>
                </div>

                <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">{t.details}</span>
                    <p className="text-slate-600 text-sm leading-relaxed">
                        {data.toxicity[selectedToxicity].description}
                    </p>
                </div>

                <Button className="w-full mt-6 bg-slate-900" onClick={() => setSelectedToxicity(null)}>{t.btnClose}</Button>
            </div>
          </div>
      )}

      {/* Air Quality (Environmental) Modal */}
      {showAirModal && data.environmental && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
                <button onClick={() => setShowAirModal(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2">
                    <X className="w-5 h-5" />
                </button>
                
                <div className="flex items-center gap-4 mb-6">
                    <div className="w-14 h-14 rounded-full flex items-center justify-center shrink-0 bg-cyan-100">
                        <Wind className="w-7 h-7 text-cyan-600" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 leading-tight">
                        {t.airQualityTitle}
                    </h3>
                </div>

                <div className="space-y-4">
                    <div className="bg-cyan-50 p-4 rounded-xl border border-cyan-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Wind className="w-4 h-4 text-cyan-600" />
                            <span className="text-xs font-bold text-cyan-700 uppercase tracking-wider">{t.oxygenLabel}</span>
                        </div>
                        <p className="text-slate-700 text-sm leading-relaxed font-medium">
                            {data.environmental.oxygenProduction}
                        </p>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-2 mb-2">
                            <Feather className="w-4 h-4 text-slate-500" />
                            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t.dustLabel}</span>
                        </div>
                        <p className="text-slate-700 text-sm leading-relaxed font-medium">
                            {data.environmental.dustFiltration}
                        </p>
                    </div>
                </div>

                <Button className="w-full mt-6 bg-slate-900" onClick={() => setShowAirModal(false)}>{t.btnUnderstand}</Button>
            </div>
          </div>
      )}

      {/* Care Tip Modal */}
      {selectedCareTip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 relative">
                <button onClick={() => setSelectedCareTip(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2">
                    <X className="w-5 h-5" />
                </button>
                
                {(() => {
                    const { Icon, label, modalBg, modalIconColor } = getCareConfig(selectedCareTip);
                    const tipData = data.careTips[selectedCareTip];
                    
                    return (
                        <>
                            <div className="flex items-center gap-4 mb-6">
                                <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${modalBg}`}>
                                    <Icon className={`w-7 h-7 ${modalIconColor}`} />
                                </div>
                                <h3 className="text-xl font-bold text-slate-900 leading-tight">
                                    {label}
                                </h3>
                            </div>

                            {/* Specific UI for Watering Schedule */}
                            {selectedCareTip === 'water' && data.wateringSchedule && (
                                <>
                                    <div className="grid grid-cols-2 gap-3 mb-6">
                                         <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                                            <div className="flex items-center gap-2 mb-1">
                                                <Beaker className="w-4 h-4 text-blue-500" />
                                                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">{t.waterAmount}</span>
                                            </div>
                                            <p className="text-slate-900 font-semibold text-sm leading-tight">
                                                {data.wateringSchedule.amount}
                                            </p>
                                        </div>
                                        <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                                             <div className="flex items-center gap-2 mb-1">
                                                <CalendarClock className="w-4 h-4 text-blue-500" />
                                                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider">{t.waterFreq}</span>
                                            </div>
                                            <p className="text-slate-900 font-semibold text-sm leading-tight">
                                                {data.wateringSchedule.frequency}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Date & Time Pickers */}
                                    <div className="flex gap-3 mb-4">
                                        <div className="flex-1">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t.nextWaterDate}</label>
                                            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-2">
                                                <Calendar className="w-4 h-4 text-slate-400" />
                                                <input 
                                                    type="date" 
                                                    value={reminderDate}
                                                    onChange={(e) => setReminderDate(e.target.value)}
                                                    className="bg-transparent w-full text-sm font-semibold text-slate-700 outline-none"
                                                />
                                            </div>
                                        </div>
                                        <div className="w-1/3">
                                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">{t.reminderTime}</label>
                                            <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex items-center gap-2">
                                                <Clock className="w-4 h-4 text-slate-400" />
                                                <input 
                                                    type="time" 
                                                    value={reminderTime}
                                                    onChange={(e) => setReminderTime(e.target.value)}
                                                    className="bg-transparent w-full text-sm font-semibold text-slate-700 outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <button 
                                        onClick={handleSetReminder}
                                        disabled={reminderSet}
                                        className={`w-full py-3 px-4 rounded-xl flex items-center justify-center gap-2 font-bold transition-all mb-6 shadow-sm
                                            ${reminderSet 
                                                ? 'bg-emerald-100 text-emerald-700 cursor-default' 
                                                : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95'
                                            }
                                        `}
                                    >
                                        {reminderSet ? (
                                            <>
                                                <Bell className="w-5 h-5 fill-current" />
                                                {t.reminderSetTitle}
                                            </>
                                        ) : (
                                            <>
                                                <Bell className="w-5 h-5" />
                                                {t.setReminder}
                                            </>
                                        )}
                                    </button>
                                </>
                            )}

                            <div className="mb-4">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">{t.summary}</span>
                                <p className="text-base font-medium text-slate-800 leading-relaxed">
                                    {tipData.summary}
                                </p>
                            </div>

                            <div>
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">{t.detailedInfo}</span>
                                <p className="text-slate-600 text-sm leading-relaxed">
                                    {tipData.detail}
                                </p>
                            </div>
                        </>
                    );
                })()}

                <Button className="w-full mt-6 bg-white border border-slate-200 text-slate-900 hover:bg-slate-50" onClick={() => setSelectedCareTip(null)}>{t.btnUnderstand}</Button>
            </div>
        </div>
      )}
    </div>
  );
};
