export async function onRequestPost(context) {
  try {
    const { eventType, duration, deliverables } = await context.request.json();
    const apiKey = context.env.GEMINI_API_KEY;

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "Missing GEMINI_API_KEY" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const prompt = `
      You are an experienced lead photographer planning a shoot.
      Event Type: ${eventType}
      Duration: ${duration}
      Target Deliverables: ${deliverables}

      1. Generate a practical, chronological client shot list with enough variety to comfortably hit ${deliverables} final edited photos within ${duration}. Include realistic camera settings (focal length, aperture, shutter speed, ISO/lighting).
      2. Evaluate if "${eventType}" works well for building a creative photography portfolio. If yes, set portfolioSuitable to true and provide 3 standout, artistic "hero" shots with experimental or dramatic settings. If no, set portfolioSuitable to false and leave portfolioShots empty.
    `;

    const responseSchema = {
      type: "OBJECT",
      properties: {
        clientShots: {
          type: "ARRAY",
          description: "Must-have shots for the paying client scaled to duration and deliverable count.",
          items: {
            type: "OBJECT",
            properties: {
              shotName: { type: "STRING" },
              description: { type: "STRING" },
              settings: { type: "STRING" }
            },
            required: ["shotName", "description", "settings"]
          }
        },
        portfolioSuitable: {
          type: "BOOLEAN",
          description: "True if the event type offers strong creative opportunities for a portfolio; false otherwise."
        },
        portfolioReason: {
          type: "STRING",
          description: "Short note explaining why this shoot is or isn't ideal for portfolio expansion."
        },
        portfolioShots: {
          type: "ARRAY",
          description: "Exactly 3 creative hero shots if portfolioSuitable is true; otherwise empty array.",
          items: {
            type: "OBJECT",
            properties: {
              shotName: { type: "STRING" },
              description: { type: "STRING" },
              settings: { type: "STRING" }
            },
            required: ["shotName", "description", "settings"]
          }
        }
      },
      required: ["clientShots", "portfolioSuitable", "portfolioReason", "portfolioShots"]
    };

    const geminiRes = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            responseSchema: responseSchema,
            temperature: 0.7
          }
        })
      }
    );

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      throw new Error(data.error?.message || "Gemini API error");
    }

    const generatedText = data.candidates[0].content.parts[0].text;

    return new Response(generatedText, {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
