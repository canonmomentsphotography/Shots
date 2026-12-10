import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const shotListSchema = {
  type: Type.OBJECT,
  properties: {
    clientShots: {
      type: Type.ARRAY,
      description: "Must-have shots for the paying client scaled to duration and deliverable count.",
      items: {
        type: Type.OBJECT,
        properties: {
          shotName: { type: Type.STRING, description: "Brief title of the shot" },
          description: { type: Type.STRING, description: "Composition, posing, or moment to capture" },
          settings: { type: Type.STRING, description: "Recommended focal length, aperture, shutter speed, and ISO/lighting note" }
        },
        required: ["shotName", "description", "settings"]
      }
    },
    portfolioSuitable: {
      type: Type.BOOLEAN,
      description: "True if the event type offers strong creative opportunities for a photographer's public portfolio; false for restrictive/mundane shoots like strict corporate ID headshots."
    },
    portfolioReason: {
      type: Type.STRING,
      description: "Short note explaining why this shoot is or isn't ideal for portfolio expansion."
    },
    portfolioShots: {
      type: Type.ARRAY,
      description: "Exactly 3 creative, high-impact hero shots for the photographer's portfolio if portfolioSuitable is true; otherwise empty array.",
      items: {
        type: Type.OBJECT,
        properties: {
          shotName: { type: Type.STRING },
          description: { type: Type.STRING, description: "Artistic framing, dramatic lighting, or creative technique" },
          settings: { type: Type.STRING, description: "Specific settings to achieve the creative look" }
        },
        required: ["shotName", "description", "settings"]
      }
    }
  },
  required: ["clientShots", "portfolioSuitable", "portfolioReason", "portfolioShots"]
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { eventType, duration, deliverables } = req.body;

  const prompt = `
    You are an experienced lead photographer planning a shoot.
    Event Type: ${eventType}
    Duration: ${duration}
    Target Deliverables: ${deliverables}

    1. Generate a practical, chronological client shot list with enough variety to comfortably hit ${deliverables} final edited photos within ${duration}. Include realistic camera settings (focal length, aperture, shutter speed, ISO/lighting).
    2. Evaluate if "${eventType}" works well for building a creative photography portfolio. If yes, set portfolioSuitable to true and provide 3 standout, artistic "hero" shots with experimental or dramatic settings. If no, set portfolioSuitable to false and leave portfolioShots empty.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: shotListSchema,
        temperature: 0.7
      }
    });

    res.status(200).json(JSON.parse(response.text));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to generate shot list" });
  }
}
