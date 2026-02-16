
import { GoogleGenAI, Type } from "@google/genai";
import { PlantData, Language } from "../types";

const GEMINI_API_KEY = process.env.API_KEY || '';

// Initialize client
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

const getSystemPrompt = (lang: Language) => {
    const prompts = {
        ru: `Идентифицируй это растение. 
            1. В поле 'commonName' используй русское название.
            2. В поле 'scientificName' укажи латинское название. 
            3. Дай краткое описание.
            4. Советы по уходу (Свет, Полив, Почва).
            5. Заполни 'wateringSchedule':
               - 'amount': Рекомендуемый объем воды (например, "200-300 мл" или "До полного увлажнения").
               - 'frequency': Текстовое описание частоты (например, "Каждые 7 дней").
               - 'frequencyDays': Число дней между поливами (целое число).
            6. Проанализируй болезни (поле 'disease').
            7. ВНИМАТЕЛЬНО проанализируй токсичность (поле 'toxicity'). 
               Для 'pets' (животных) и 'humans' (людей) определи 'level':
               - 'NON_TOXIC': Безопасно.
               - 'TOXIC_INGESTION': Опасно только при поедании/проглатывании.
               - 'TOXIC_CONTACT': Опасно при прикосновении (ожоги, раздражение) или и прикосновении и еде.
               В поле 'description' опиши симптомы и меры предосторожности.
            8. В поле 'environmental':
               - 'oxygenProduction': Опиши выработку кислорода.
               - 'dustFiltration': Опиши способность задерживать пыль.
            Весь текст на русском языке.`,
        en: `Identify this plant.
            1. Use the common English name in 'commonName'.
            2. Use the Latin name in 'scientificName'.
            3. Provide a brief description.
            4. Care tips (Light, Water, Soil).
            5. Fill 'wateringSchedule':
               - 'amount': Recommended water amount (e.g., "200-300ml" or "Until moist").
               - 'frequency': Text description of frequency (e.g., "Every 7 days").
               - 'frequencyDays': Number of days between watering (integer).
            6. Analyze diseases ('disease' field).
            7. CAREFULLY analyze toxicity ('toxicity' field).
               For 'pets' and 'humans', determine the 'level':
               - 'NON_TOXIC': Safe.
               - 'TOXIC_INGESTION': Dangerous only if eaten/ingested.
               - 'TOXIC_CONTACT': Dangerous upon contact (burns, irritation) or both contact and ingestion.
               In 'description', describe symptoms and precautions.
            8. In 'environmental' field:
               - 'oxygenProduction': Describe oxygen output.
               - 'dustFiltration': Describe ability to trap dust.
            All text in English.`,
        es: `Identifica esta planta.
            1. Usa el nombre común en español en 'commonName'.
            2. Usa el nombre en latín en 'scientificName'.
            3. Proporciona una breve descripción.
            4. Consejos de cuidado (Luz, Agua, Suelo).
            5. Rellena 'wateringSchedule':
               - 'amount': Cantidad de agua recomendada.
               - 'frequency': Descripción de frecuencia.
               - 'frequencyDays': Número de días entre riegos (entero).
            6. Analiza enfermedades (campo 'disease').
            7. Analiza CUIDADOSAMENTE la toxicidad (campo 'toxicity').
               Para 'pets' (mascotas) y 'humans' (humanos), determina el 'level':
               - 'NON_TOXIC': Seguro.
               - 'TOXIC_INGESTION': Peligroso solo si se ingiere.
               - 'TOXIC_CONTACT': Peligroso al contacto (quemaduras, irritación) o ambos.
               En 'description', describe síntomas y precauciones.
            8. En el campo 'environmental':
               - 'oxygenProduction': Describe la producción de oxígeno.
               - 'dustFiltration': Describe la capacidad de atrapar polvo.
            Todo el texto en español.`
    };
    return prompts[lang];
};

export const identifyPlant = async (base64Image: string, language: Language = 'ru'): Promise<PlantData> => {
  if (!GEMINI_API_KEY) {
    throw new Error("API Key is missing. Please check your environment variables.");
  }

  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpg|jpeg);base64,/, "");

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/jpeg',
              data: cleanBase64
            }
          },
          {
            text: getSystemPrompt(language)
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            commonName: { type: Type.STRING },
            scientificName: { type: Type.STRING },
            description: { type: Type.STRING },
            careTips: {
              type: Type.OBJECT,
              properties: {
                light: { 
                  type: Type.OBJECT,
                  properties: {
                    summary: { type: Type.STRING },
                    detail: { type: Type.STRING }
                  },
                  required: ["summary", "detail"]
                },
                water: { 
                  type: Type.OBJECT,
                  properties: {
                    summary: { type: Type.STRING },
                    detail: { type: Type.STRING }
                  },
                  required: ["summary", "detail"]
                },
                soil: { 
                  type: Type.OBJECT,
                  properties: {
                    summary: { type: Type.STRING },
                    detail: { type: Type.STRING }
                  },
                  required: ["summary", "detail"]
                }
              },
              required: ["light", "water", "soil"]
            },
            wateringSchedule: {
              type: Type.OBJECT,
              properties: {
                amount: { type: Type.STRING },
                frequency: { type: Type.STRING },
                frequencyDays: { type: Type.INTEGER }
              },
              required: ["amount", "frequency", "frequencyDays"]
            },
            disease: {
              type: Type.OBJECT,
              properties: {
                hasDisease: { type: Type.BOOLEAN },
                name: { type: Type.STRING },
                description: { type: Type.STRING },
                treatment: { type: Type.STRING }
              },
              required: ["hasDisease"]
            },
            toxicity: {
              type: Type.OBJECT,
              properties: {
                pets: {
                    type: Type.OBJECT,
                    properties: {
                        level: { type: Type.STRING, enum: ['NON_TOXIC', 'TOXIC_INGESTION', 'TOXIC_CONTACT'] },
                        description: { type: Type.STRING }
                    },
                    required: ["level", "description"]
                },
                humans: {
                    type: Type.OBJECT,
                    properties: {
                        level: { type: Type.STRING, enum: ['NON_TOXIC', 'TOXIC_INGESTION', 'TOXIC_CONTACT'] },
                        description: { type: Type.STRING }
                    },
                    required: ["level", "description"]
                }
              },
              required: ["pets", "humans"]
            },
            environmental: {
                type: Type.OBJECT,
                properties: {
                    oxygenProduction: { type: Type.STRING },
                    dustFiltration: { type: Type.STRING }
                },
                required: ["oxygenProduction", "dustFiltration"]
            }
          },
          required: ["commonName", "scientificName", "description", "careTips", "toxicity", "wateringSchedule"]
        }
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");

    return JSON.parse(text) as PlantData;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};

export const translatePlantData = async (data: PlantData, targetLanguage: Language): Promise<PlantData> => {
    if (!GEMINI_API_KEY) {
        throw new Error("API Key is missing.");
    }

    const langNames = {
        ru: "Russian",
        en: "English",
        es: "Spanish"
    };

    const prompt = `
    Translate the values of the following JSON plant data to ${langNames[targetLanguage]}.
    
    Rules:
    1. Translate 'commonName', 'description'.
    2. Translate 'careTips' (summary and detail).
    3. Translate 'wateringSchedule' (amount, frequency). Do NOT change 'frequencyDays'.
    4. Translate 'disease' (name, description, treatment).
    5. Translate 'toxicity' descriptions.
    6. Translate 'environmental' (oxygenProduction, dustFiltration).
    7. DO NOT translate 'scientificName'.
    8. DO NOT translate 'level' enum values ('NON_TOXIC', 'TOXIC_INGESTION', 'TOXIC_CONTACT').
    9. Return ONLY valid JSON matching the exact structure.
    
    Input JSON:
    ${JSON.stringify(data)}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: { parts: [{ text: prompt }] },
            config: { responseMimeType: "application/json" }
        });

        const text = response.text;
        if (!text) throw new Error("No response from Gemini for translation");
        
        return JSON.parse(text) as PlantData;
    } catch (error) {
        console.error("Translation Error:", error);
        throw error;
    }
};
