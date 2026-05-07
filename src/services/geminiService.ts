import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function planMyDay(events: any[], tasks: any[], userSettings: any) {
  const now = new Date();
  const prompt = `
    You are an AI Smart Scheduling Assistant called "SmartLife AI".
    Today's Date: ${now.toISOString()}
    User Settings: ${JSON.stringify(userSettings)}
    
    Current Calendar Events: ${JSON.stringify(events.map(e => ({ title: e.title, start: e.start.toDate?.() || e.start, end: e.end.toDate?.() || e.end })))}
    Pending Tasks/Upcoming Birthdays: ${JSON.stringify(tasks.map(t => ({ name: t.name, date: t.date.toDate?.() || t.date })))}

    TASK:
    1. Analyze the user's current schedule.
    2. Identify free slots during their work hours (${userSettings.workStartTime} to ${userSettings.workEndTime}).
    3. Suggest at least 3 "Suggested Focus Sessions" or "Break Times" to optimize productivity.
    4. Ensure no overlaps happen with existing meetings.
    5. Return the response as a JSON object matching the requested schema.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedSchedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                start: { type: Type.STRING },
                end: { type: Type.STRING },
                type: { type: Type.STRING },
                reasoning: { type: Type.STRING }
              }
            }
          },
          summary: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text);
}
