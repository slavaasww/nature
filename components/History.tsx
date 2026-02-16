import React, { useState } from 'react';
import { ArrowLeft, Trash2, Calendar, Sprout, Heart } from 'lucide-react';
import { HistoryItem, Language } from '../types';
import { Button } from './Button';
import { getTranslation } from '../utils/translations';

interface HistoryProps {
  items: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string, e: React.MouseEvent) => void;
  onToggleFavorite: (id: string) => void;
  onBack: () => void;
  language: Language;
}

export const History: React.FC<HistoryProps> = ({ items, onSelect, onDelete, onToggleFavorite, onBack, language }) => {
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const t = getTranslation(language);

  const formatDate = (timestamp: number) => {
    const locales = {
        ru: 'ru-RU',
        en: 'en-US',
        es: 'es-ES'
    };
    
    return new Date(timestamp).toLocaleDateString(locales[language], {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredItems = filter === 'all' 
    ? items 
    : items.filter(item => item.isFavorite);

  return (
    <div className="flex flex-col h-full bg-slate-50 relative">
      {/* Header */}
      <div className="bg-white px-6 pt-6 pb-2 shadow-sm z-10 sticky top-0">
        <div className="flex items-center justify-between mb-4">
          <Button variant="icon" onClick={onBack} className="h-10 w-10">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h2 className="text-xl font-bold text-slate-900">{t.historyTitle}</h2>
          <div className="w-10" /> 
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-slate-100">
            <button 
                onClick={() => setFilter('all')}
                className={`pb-3 px-2 text-sm font-medium transition-colors relative ${filter === 'all' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
            >
                {t.all}
                {filter === 'all' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-slate-900 rounded-full" />}
            </button>
            <button 
                onClick={() => setFilter('favorites')}
                className={`pb-3 px-2 text-sm font-medium transition-colors relative ${filter === 'favorites' ? 'text-slate-900' : 'text-slate-400 hover:text-slate-600'}`}
            >
                {t.favorites}
                {filter === 'favorites' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500 rounded-full" />}
            </button>
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto p-4 no-scrollbar">
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-slate-400 mt-20">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${filter === 'favorites' ? 'bg-rose-50' : 'bg-slate-200'}`}>
              {filter === 'favorites' ? <Heart className="w-10 h-10 text-rose-300 fill-rose-100" /> : <Sprout className="w-10 h-10 text-slate-400" />}
            </div>
            <p className="text-lg font-medium">{filter === 'favorites' ? t.favoritesEmpty : t.historyEmptyTitle}</p>
            <p className="text-sm mt-2">{filter === 'favorites' ? t.favoritesEmptyDesc : t.historyEmptyDesc}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {filteredItems.map((item) => (
              <div 
                key={item.id}
                onClick={() => onSelect(item)}
                className="bg-white rounded-2xl p-3 shadow-sm flex items-center gap-4 active:scale-[0.99] transition-all cursor-pointer border border-slate-100 hover:border-emerald-100"
              >
                {/* Thumbnail */}
                <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-slate-100 relative shadow-inner">
                  <img src={item.image} alt={item.data.commonName} className="w-full h-full object-cover" />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0 flex flex-col justify-center h-full">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-slate-900 truncate text-base leading-tight">{item.data.commonName}</h3>
                    <button 
                        onClick={(e) => { e.stopPropagation(); onToggleFavorite(item.id); }}
                        className={`p-1 -m-1 rounded-full transition-all active:scale-90 ${item.isFavorite ? 'text-rose-500' : 'text-slate-300 hover:text-rose-400'}`}
                        aria-label="Toggle Favorite"
                    >
                        <Heart className={`w-5 h-5 ${item.isFavorite ? 'fill-rose-500' : ''}`} />
                    </button>
                  </div>
                  
                  <p className="text-xs text-slate-500 italic truncate mb-2">{item.data.scientificName}</p>
                  
                  <div className="flex items-center text-[10px] text-slate-400 font-medium">
                    <Calendar className="w-3 h-3 mr-1" />
                    {formatDate(item.timestamp)}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center pr-1">
                    <button 
                        onClick={(e) => onDelete(item.id, e)}
                        className="p-3 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                    >
                        <Trash2 className="w-5 h-5" />
                    </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};