import { GoogleGenAI, Type } from "@google/genai";
import { Customer, Vehicle } from "../types";
import { MATERIALS, TRIP_UNITS } from "../constants";

const MODEL_NAME = "gemini-2.5-flash";

// Lazy initialization to prevent crashes during build/runtime if env is missing
const getAI = () => {
  // Safe access to process.env for Vite/Browser environments
  // @ts-ignore
  const apiKey = (typeof process !== "undefined" && process.env && process.env.API_KEY) 
    // @ts-ignore
    || (import.meta && import.meta.env && import.meta.env.VITE_API_KEY);
    
  if (!apiKey) {
    console.warn("Gemini API Key is missing. AI features will not work.");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

interface ParsedTripData {
  date?: string;
  vehicleNumber?: string;
  material?: string;
  source?: string;
  destination?: string;
  quantity?: number;
  unit?: string;
  rate?: number;
  customerId?: string;
  driverName?: string;
}

export const aiService = {
  /**
   * Parses natural language text into a structured Trip object
   * using context from existing customers and vehicles.
   */
  async parseTripEntry(
    text: string, 
    customers: Customer[], 
    vehicles: Vehicle[]
  ): Promise<ParsedTripData | null> {
    
    const ai = getAI();
    if (!ai) return null;

    // Prepare context lists for the model to match against
    const customerList = customers.map(c => `${c.name} (ID: ${c.id})`).join(", ");
    const vehicleList = vehicles.map(v => v.number).join(", ");
    const materialList = MATERIALS.join(", ");
    const unitList = TRIP_UNITS.join(", ");
    
    const prompt = `
      You are a data entry assistant for a construction transport business.
      Analyze the following text input and extract trip details into JSON.
      
      User Input: "${text}"
      
      Context Data:
      - Customers: ${customerList}
      - Vehicles: ${vehicleList}
      - Materials: ${materialList}
      - Trip Types/Units: ${unitList}
      
      Rules:
      1. Map 'Customer' to the exact 'id' from the list.
      2. Map 'Vehicle' to the exact vehicle number.
      3. Convert relative dates to YYYY-MM-DD (Today: ${new Date().toISOString().split('T')[0]}).
      4. 'Quantity' is the number of trips/loads.
      5. 'Unit' should be one of: ${unitList}. Defaults to 'Dumper' or 'Ton' based on context.
         Example: "2 hywa" -> quantity: 2, unit: "Hyva". "10 ton" -> quantity: 10, unit: "Ton".
      6. Return only JSON.
    `;

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              date: { type: Type.STRING, description: "YYYY-MM-DD" },
              vehicleNumber: { type: Type.STRING },
              customerId: { type: Type.STRING },
              material: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              unit: { type: Type.STRING, enum: TRIP_UNITS },
              rate: { type: Type.NUMBER },
              source: { type: Type.STRING },
              destination: { type: Type.STRING },
              driverName: { type: Type.STRING }
            }
          }
        }
      });

      if (response.text) {
        return JSON.parse(response.text) as ParsedTripData;
      }
      return null;
    } catch (error) {
      console.error("AI Parsing Error:", error);
      return null;
    }
  }
};