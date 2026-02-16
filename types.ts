
export interface CareTipDetail {
  summary: string;
  detail: string;
}

export interface CareTips {
  light: CareTipDetail;
  water: CareTipDetail;
  soil: CareTipDetail;
}

export interface WateringSchedule {
  amount: string;
  frequency: string;
  frequencyDays: number;
}

export interface DiseaseData {
  hasDisease: boolean;
  name?: string;
  description?: string;
  treatment?: string;
}

export type ToxicityLevel = 'NON_TOXIC' | 'TOXIC_INGESTION' | 'TOXIC_CONTACT';

export interface ToxicityInfo {
  level: ToxicityLevel;
  description: string;
}

export interface ToxicityData {
  pets: ToxicityInfo;
  humans: ToxicityInfo;
}

export interface EnvironmentalData {
    oxygenProduction: string;
    dustFiltration: string;
}

export interface PlantData {
  commonName: string;
  scientificName: string;
  description: string;
  careTips: CareTips;
  wateringSchedule?: WateringSchedule;
  disease?: DiseaseData;
  toxicity?: ToxicityData;
  environmental?: EnvironmentalData;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  data: PlantData;
  image: string; // Base64
  language: Language;
  isFavorite?: boolean;
}

export enum AppState {
  IDLE = 'IDLE',
  CAMERA = 'CAMERA',
  PREVIEW = 'PREVIEW',
  ANALYZING = 'ANALYZING',
  RESULT = 'RESULT',
  HISTORY = 'HISTORY',
  ERROR = 'ERROR'
}

export interface AnalysisError {
  message: string;
  retryable: boolean;
}

export type Language = 'ru' | 'en' | 'es';
