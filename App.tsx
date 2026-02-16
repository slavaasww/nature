import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Camera as CameraIcon, ScanLine, Leaf, History as HistoryIcon, Globe } from 'lucide-react';
import { Camera } from './components/Camera';
import { ResultSheet } from './components/ResultSheet';
import { History } from './components/History';
import { Button } from './components/Button';
import { AppState, PlantData, HistoryItem, Language } from './types';
import { identifyPlant, translatePlantData } from './services/gemini';
import { fileToBase64, resizeImage } from './utils/image';
import { getTranslation } from './utils/translations';

const STORAGE_KEY = 'botaniscan_history';
const LANGUAGE_KEY = 'botaniscan_language';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [plantData, setPlantData] = useState<PlantData | null>(null);
  const [currentPlantId, setCurrentPlantId] = useState<string | null>(null); // Track ID for updates
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [language, setLanguage] = useState<Language>('ru');
  const [showLangMenu, setShowLangMenu] = useState(false);

  const t = getTranslation(language);

  // Load history and language on mount
  useEffect(() => {
    const savedHistory = localStorage.getItem(STORAGE_KEY);
    if (savedHistory) {
        try {
            setHistory(JSON.parse(savedHistory));
        } catch (e) {
            console.error("Failed to parse history", e);
        }
    }

    const savedLang = localStorage.getItem(LANGUAGE_KEY) as Language;
    if (savedLang && ['ru', 'en', 'es'].includes(savedLang)) {
        setLanguage(savedLang);
    }
  }, []);

  const updateHistoryItem = (id: string, newData: PlantData, newLang: Language) => {
      const updatedHistory = history.map(item => 
          item.id === id ? { ...item, data: newData, language: newLang } : item
      );
      setHistory(updatedHistory);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  };

  const toggleFavorite = (id: string) => {
      const updatedHistory = history.map(item => 
          item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
      );
      setHistory(updatedHistory);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  };

  const changeLanguage = async (lang: Language) => {
      setLanguage(lang);
      localStorage.setItem(LANGUAGE_KEY, lang);
      setShowLangMenu(false);

      // If we are currently viewing a result, check if we need to translate it
      if (appState === AppState.RESULT && plantData && currentPlantId) {
          const currentItem = history.find(h => h.id === currentPlantId);
          // If the item exists and its language is different from the new language
          if (currentItem && (currentItem.language || 'ru') !== lang) {
              setAppState(AppState.ANALYZING); // Show loading
              try {
                  const translatedData = await translatePlantData(plantData, lang);
                  setPlantData(translatedData);
                  updateHistoryItem(currentPlantId, translatedData, lang);
                  setAppState(AppState.RESULT);
              } catch (e) {
                  console.error("Translation failed", e);
                  // If translation fails, just stay on result with old language but new UI labels
                  setAppState(AppState.RESULT);
              }
          }
      }
  };

  const saveToHistory = (data: PlantData, image: string, lang: Language) => {
      const id = Date.now().toString();
      const newItem: HistoryItem = {
          id,
          timestamp: Date.now(),
          data,
          image,
          language: lang,
          isFavorite: false
      };
      
      // Limit history to last 20 items to prevent LocalStorage quota issues
      const updatedHistory = [newItem, ...history].slice(0, 20);
      setHistory(updatedHistory);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
      return id;
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const updatedHistory = history.filter(item => item.id !== id);
      setHistory(updatedHistory);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedHistory));
  };

  const handleHistorySelect = async (item: HistoryItem) => {
      // Default to 'ru' if language field is missing (legacy items)
      const itemLang = item.language || 'ru';

      if (itemLang === language) {
          setPlantData(item.data);
          setCapturedImage(item.image);
          setCurrentPlantId(item.id);
          setAppState(AppState.RESULT);
      } else {
          // Need to translate
          setAppState(AppState.ANALYZING);
          try {
              const translatedData = await translatePlantData(item.data, language);
              setPlantData(translatedData);
              setCapturedImage(item.image);
              setCurrentPlantId(item.id);
              
              // Update the history item with the translated version so we don't translate again next time
              updateHistoryItem(item.id, translatedData, language);
              
              setAppState(AppState.RESULT);
          } catch (e) {
              console.error("Failed to translate history item", e);
              setErrorMsg("Failed to translate plant data.");
              setAppState(AppState.ERROR);
          }
      }
  };

  const handleImageSelected = async (file: File) => {
    try {
      setAppState(AppState.ANALYZING);
      const base64 = await fileToBase64(file);
      await processImage(base64);
    } catch (e) {
      console.error(e);
      setAppState(AppState.ERROR);
      setErrorMsg(t.errorLoad);
    }
  };

  const handleCameraCapture = async (base64: string) => {
    setAppState(AppState.ANALYZING);
    await processImage(base64);
  };

  const processImage = async (base64: string) => {
    try {
      // 1. Resize/Compress
      const resized = await resizeImage(base64);
      setCapturedImage(resized);
      
      // 2. Identify (pass current language)
      const result = await identifyPlant(resized, language);
      setPlantData(result);
      
      // 3. Save to History
      const newId = saveToHistory(result, resized, language);
      setCurrentPlantId(newId);

      setAppState(AppState.RESULT);
    } catch (err) {
      console.error(err);
      setAppState(AppState.ERROR);
      setErrorMsg(t.errorGeneric);
    }
  };

  const resetApp = () => {
    setAppState(AppState.IDLE);
    setCapturedImage(null);
    setPlantData(null);
    setCurrentPlantId(null);
    setErrorMsg(null);
  };

  const isCurrentFavorite = currentPlantId 
    ? history.find(h => h.id === currentPlantId)?.isFavorite 
    : false;

  // ---------------- Render Logic ----------------

  if (appState === AppState.CAMERA) {
    return <Camera onCapture={handleCameraCapture} onClose={() => setAppState(AppState.IDLE)} language={language} />;
  }

  if (appState === AppState.HISTORY) {
      return (
        <div className="h-screen w-full bg-slate-100 flex items-center justify-center p-0 md:p-4">
            <div className="w-full h-full md:max-w-md md:h-[800px] bg-white md:rounded-3xl shadow-2xl overflow-hidden relative">
                <History 
                    items={history} 
                    onSelect={handleHistorySelect} 
                    onDelete={deleteHistoryItem} 
                    onToggleFavorite={toggleFavorite}
                    onBack={() => setAppState(AppState.IDLE)}
                    language={language}
                />
            </div>
        </div>
      );
  }

  if (appState === AppState.RESULT && plantData && capturedImage) {
    return (
        <div className="h-screen w-full bg-slate-100 flex items-center justify-center p-0 md:p-4">
            <div className="w-full h-full md:max-w-md md:h-[800px] bg-white md:rounded-3xl shadow-2xl overflow-hidden relative">
                 <ResultSheet 
                    data={plantData} 
                    image={capturedImage} 
                    onReset={resetApp} 
                    language={language}
                    isFavorite={!!isCurrentFavorite}
                    onToggleFavorite={() => currentPlantId && toggleFavorite(currentPlantId)}
                 />
            </div>
        </div>
    );
  }

  // Analyzing Overlay
  if (appState === AppState.ANALYZING) {
      return (
          <div className="h-screen w-full bg-slate-100 flex items-center justify-center p-0 md:p-4">
              <div className="w-full h-full md:max-w-md md:h-[800px] bg-white md:rounded-3xl shadow-2xl overflow-hidden relative flex flex-col items-center justify-center">
                  {capturedImage && (
                      <div className="absolute inset-0">
                          <img src={capturedImage} className="w-full h-full object-cover opacity-30 blur-sm" />
                      </div>
                  )}
                  <div className="z-10 bg-white/90 backdrop-blur-md p-8 rounded-3xl shadow-xl flex flex-col items-center">
                      <div className="relative w-16 h-16 mb-4">
                          <div className="absolute inset-0 border-4 border-emerald-100 rounded-full"></div>
                          <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
                          <Leaf className="absolute inset-0 m-auto text-emerald-600 w-6 h-6 animate-pulse" />
                      </div>
                      <h3 className="text-xl font-semibold text-slate-800">{t.analyzingTitle}</h3>
                      <p className="text-slate-500 mt-2 text-sm">{t.analyzingDesc}</p>
                  </div>
              </div>
          </div>
      )
  }

  // Error State
  if (appState === AppState.ERROR) {
      return (
        <div className="h-screen w-full bg-slate-100 flex items-center justify-center p-0 md:p-4">
            <div className="w-full h-full md:max-w-md md:h-[800px] bg-white md:rounded-3xl shadow-2xl overflow-hidden relative flex flex-col items-center justify-center p-8 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mb-6">
                    <ScanLine className="w-8 h-8 text-red-500" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 mb-2">{t.errorTitle}</h2>
                <p className="text-slate-600 mb-8">{errorMsg}</p>
                <Button onClick={resetApp}>{t.btnRetry}</Button>
            </div>
        </div>
      );
  }

  // Idle / Home State
  return (
    <div className="h-screen w-full bg-slate-50 flex items-center justify-center p-0 md:p-4">
      <div className="w-full h-full md:max-w-md md:h-[800px] bg-white md:rounded-3xl shadow-2xl overflow-hidden flex flex-col relative">
        
        {/* Header */}
        <div className="p-8 pt-12 relative">
            {/* Language Button */}
            <div className="absolute top-6 left-6 z-50">
                <button 
                    onClick={() => setShowLangMenu(!showLangMenu)}
                    className="p-3 rounded-full bg-white/50 hover:bg-white shadow-sm transition-all text-slate-600 hover:text-emerald-600"
                >
                    <Globe className="w-6 h-6" />
                </button>
                {showLangMenu && (
                    <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-xl overflow-hidden min-w-[120px] animate-in fade-in zoom-in-95 duration-200 border border-slate-100">
                        <button onClick={() => changeLanguage('ru')} className={`w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 ${language === 'ru' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-600'}`}>Русский</button>
                        <button onClick={() => changeLanguage('en')} className={`w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 ${language === 'en' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-600'}`}>English</button>
                        <button onClick={() => changeLanguage('es')} className={`w-full text-left px-4 py-3 text-sm font-medium hover:bg-slate-50 ${language === 'es' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-600'}`}>Español</button>
                    </div>
                )}
            </div>

            {/* History Button */}
            <button 
                onClick={() => setAppState(AppState.HISTORY)}
                className="absolute top-6 right-6 p-3 rounded-full bg-white/50 hover:bg-white shadow-sm transition-all text-slate-600 hover:text-emerald-600"
            >
                <HistoryIcon className="w-6 h-6" />
            </button>

            <h1 className="text-4xl font-bold text-slate-900 leading-tight whitespace-pre-line mt-10">
               {t.heroTitle}
            </h1>
            <p className="mt-4 text-slate-500 text-lg">
                {t.heroSubtitle}
            </p>
        </div>

        {/* Hero Illustration Area */}
        <div className="flex-1 flex items-center justify-center relative overflow-hidden">
             <div className="absolute inset-0 bg-gradient-to-b from-white via-emerald-50/50 to-white" />
             <div className="relative z-10 w-64 h-64 bg-emerald-100 rounded-full flex items-center justify-center animate-pulse-slow">
                <Leaf className="w-32 h-32 text-emerald-600 opacity-80" />
             </div>
             {/* Decorative circles */}
             <div className="absolute top-10 right-10 w-20 h-20 bg-orange-100 rounded-full opacity-50 blur-xl" />
             <div className="absolute bottom-10 left-10 w-32 h-32 bg-blue-100 rounded-full opacity-50 blur-xl" />
        </div>

        {/* Action Area */}
        <div className="p-8 pb-12 bg-white rounded-t-3xl shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.1)]">
            <div className="flex flex-col gap-4">
                <Button 
                    onClick={() => setAppState(AppState.CAMERA)}
                    className="w-full shadow-emerald-200 shadow-lg bg-slate-900 hover:bg-slate-800"
                >
                    <CameraIcon className="w-5 h-5 mr-2" />
                    {t.btnPhoto}
                </Button>

                <div className="relative">
                    <input
                        type="file"
                        accept="image/*"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                                handleImageSelected(e.target.files[0]);
                            }
                        }}
                    />
                    <Button variant="secondary" className="w-full">
                        <ImageIcon className="w-5 h-5 mr-2 text-slate-500" />
                        {t.btnGallery}
                    </Button>
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default App;