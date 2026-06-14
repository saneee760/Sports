import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const _filename = typeof import.meta !== "undefined" && import.meta.url
  ? fileURLToPath(import.meta.url)
  : typeof __filename !== "undefined"
    ? __filename
    : path.join(process.cwd(), "server.js");

const _dirname = typeof import.meta !== "undefined" && import.meta.url
  ? path.dirname(_filename)
  : typeof __dirname !== "undefined"
    ? __dirname
    : process.cwd();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Setup GEMINI client
  let ai: GoogleGenAI | null = null;
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("GoogleGenAI initialized successfully on the back-end.");
  } else {
    console.warn("GEMINI_API_KEY is not configured or contains placeholder.");
  }

  // --- API Endpoints ---

  // 1. Sport Specific Chatbot
  app.post("/api/chat", async (req, res) => {
    try {
      const { sportName, message, chatHistory } = req.body;
      if (!ai) {
        return res.json({
          text: `[Trainer Mode (Offline)] I would be happy to host a chat about ${sportName}! Since my live AI connection is offline, here's an expert tip: Focus on mastering basic stability, clean safety equipment setups, and warm up joints for 15 minutes before practice. Let me know if you would like me to discuss anything else!`
        });
      }

      const systemPrompt = `You are an expert sports coach, trainer, and sports historian.
The user wants to chat about the sport: ${sportName}.
Respond in an encouraging, highly knowledgeable, and sporty elite coach voice. Keep responses concise and formatted with neat bullet points if helpful to keep it readable, exciting, and beginner-friendly.`;

      // Build formatted conversation history
      const formattedHistory = (chatHistory || []).map((msg: any) => ({
        role: msg.sender === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }));

      // Append latest turn
      formattedHistory.push({
        role: 'user',
        parts: [{ text: `Regarding the sport ${sportName}: ${message}` }]
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: formattedHistory,
        config: {
          systemInstruction: systemPrompt
        }
      });

      res.json({ text: response.text || "I was unable to formulate a response at this time." });
    } catch (error: any) {
      console.error("Chat API error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI response" });
    }
  });

  // 2. Generate Interactive Trivia Quiz
  app.post("/api/generate-trivia", async (req, res) => {
    try {
      const { sportName } = req.body;
      if (!ai) {
        return res.json({
          questions: [
            {
              question: `In which category does ${sportName} belong?`,
              options: ["Team & Ball Sports", "Racket & Court Sports", "Athletics & Movement", "Water & Aquatic Sports"],
              answerIndex: 0,
              explanation: `Correct! In our Academy guide, we classify it under this foundational category.`
            },
            {
              question: `True or False: Is safety equipment essential for ${sportName}?`,
              options: ["True, absolutely essential", "False, entirely optional", "Only for professional athletes", "Only for seniors"],
              answerIndex: 0,
              explanation: `Correct! Every professional safety guidelines suggest proper protective equipment and gears.`
            },
            {
              question: `What is a core benefit of training in ${sportName}?`,
              options: ["Cardiovascular stamina", "Sitting still", "Passive computer skills", "Reduced physical motion"],
              answerIndex: 0,
              explanation: `Exactly! Working on dynamic motion enhances lung and metabolic oxygen utilization.`
            },
            {
              question: `How is a standard matches of ${sportName} usually initiated?`,
              options: ["With formal preparation and a startup signal", "Without any preparation", "Instantly without rules", "Directly with a victory dance"],
              answerIndex: 0,
              explanation: `Indeed, sports rely on codifying start signals, whistles, or starting serves to play fairly.`
            }
          ]
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a fun, interactive trivia quiz with exactly 4 multiple choice questions for the sport '${sportName}'. Each question must have exactly 4 plausible options, a 0-based index pointing to the correct option, and a helpful sentence explaining the facts behind the correct option. Keep it exciting and accurate!`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    answerIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING }
                  },
                  required: ["question", "options", "answerIndex", "explanation"]
                }
              }
            },
            required: ["questions"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (error: any) {
      console.error("Trivia API error:", error);
      res.status(500).json({ error: error.message || "Failed to generate AI trivia" });
    }
  });

  // 3. Generate Personal Sport Matches
  app.post("/api/generate-recommendations", async (req, res) => {
    try {
      const { fitnessGoal, groupSize, environment, riskTolerance } = req.body;
      if (!ai) {
        return res.json({
          recommendedSports: [
            {
              sportId: "soccer",
              sportName: "Football / Soccer",
              matchScore: 92,
              description: "The world's beautiful game of foot-to-ball skill and pacing.",
              whyForYou: "Since you chose team interaction and outstanding running endurance, Football/Soccer provides the perfect match for you!"
            },
            {
              sportId: "tennis",
              sportName: "Tennis",
              matchScore: 88,
              description: "High-agility baseline battles, serving swings, and focus.",
              whyForYou: "Matches your goal for quick coordinate action and agile workouts perfectly!"
            },
            {
              sportId: "hiking",
              sportName: "Cross Country Running",
              matchScore: 82,
              description: "Long distance endurance racing across natural open terrain.",
              whyForYou: "Designed brilliantly for an outdoor air lover who thrives on high-intensity endurance limits."
            }
          ],
          adviceSummary: "These recommendations look incredible! Explore their detailed rules in our catalog, book your initial session, and focus on physical hydration."
        });
      }

      const prompt = `The user has filled out a fitness recommendation quiz with these preferences:
- Primary Fitness Goal: ${fitnessGoal}
- Preferred Group Size: ${groupSize}
- Environment: ${environment}
- Risk/Adrenaline Tolerance: ${riskTolerance}

Your task is to select the top 3 sports from our catalog of 50 sports that best fit these preferences.
The catalog includes:
- soccer (Football / Soccer)
- basketball (Basketball)
- rugby (Rugby Union)
- cricket (Cricket)
- baseball (Baseball)
- volleyball (Volleyball)
- american_football (American Football)
- ice_hockey (Ice Hockey)
- field_hockey (Field Hockey)
- handball (Handball)
- water_polo (Water Polo)
- lacrosse (Lacrosse)
- tennis (Tennis)
- badminton (Badminton)
- squash (Squash)
- table_tennis (Table Tennis / Ping Pong)
- pickleball (Pickleball)
- padel (Padel)
- racquetball (Racquetball)
- jai_alai (Jai Alai / Fronton)
- athletics (Track & Field / Athletics)
- gymnastics (Artistic Gymnastics)
- weightlifting (Olympic Weightlifting)
- running (Cross Country Running)
- parkour (Parkour / Free Running)
- cheerleading (Competitive Cheerleading)
- figure_skating (Figure Skating)
- speed_skating (Speed Skating)
- skateboarding (Skateboarding)
- mountain_biking (Mountain Biking)
- snowboarding (Snowboarding)
- rock_climbing (Rock Climbing)
- bmx_riding (BMX Riding)
- skiing (Alpine Skiing)
- formula_one (Formula 1 / Motorsports)
- motocross (Motocross)
- martial_arts (Martial Arts (Taekwondo / Karate))
- archery (Archery)
- boxing (Boxing)
- fencing (Fencing)
- golf (Golf)
- shooting (Target Shooting)
- wrestling (Wrestling (Freestyle / Greco-Roman))
- bowling (Ten-pin Bowling)
- swimming (Swimming)
- surfing (Surfing)
- kayaking (Kayaking)
- rowing (Rowing)
- windsurfing (Windsurfing)
- scuba_diving (Scuba Diving)

Ensure 'sportId' matches the exact identifier from the catalog. Return a JSON response adhering to the requested schema. Make the recommended reasons encouraging and sporty.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedSports: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    sportId: { type: Type.STRING },
                    sportName: { type: Type.STRING },
                    matchScore: { type: Type.INTEGER },
                    description: { type: Type.STRING },
                    whyForYou: { type: Type.STRING }
                  },
                  required: ["sportId", "sportName", "matchScore", "description", "whyForYou"]
                }
              },
              adviceSummary: { type: Type.STRING }
            },
            required: ["recommendedSports", "adviceSummary"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (error: any) {
      console.error("Recommendations API error:", error);
      res.status(500).json({ error: error.message || "Failed to generate recommendations" });
    }
  });

  // 4. Generate Weekly Training Plan
  app.post("/api/generate-training-plan", async (req, res) => {
    try {
      const { sportName, level } = req.body;
      if (!ai) {
        return res.json({
          overview: `This is a standard ${level} coaching roadmap built offline to master ${sportName}.`,
          days: [
            { dayName: "Monday (Day 1)", focus: "Stability & Core Rules", drills: ["Practice baseline split stances or holds for 15 minutes.", "Formulate the standard safety layouts.", "Cool down with light stretches."] },
            { dayName: "Wednesday (Day 2)", focus: "Active Pacing Integration", drills: ["Engage in 20 minutes of aerobic drills.", "Run specific motion drills in half-pace.", "Focus on target sights or ball trajectories."] },
            { dayName: "Friday (Day 3)", focus: "Endurance & Speed Exercises", drills: ["Simulate active timing sequences.", "Take continuous rest breaks and drink electrolytes.", "Do core stabilizer exercises like planks."] }
          ],
          tips: ["Always inspect protective gear before physical exercises.", "Keep a clear workout log tracking active stamina levels.", "Listen to your ligaments and muscles. Give them enough recovery."]
        });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `You are an elite expert trainer. Create an extremely professional, encouraging, and detailed weekly learning schedule and drill checklist for a typical ${level} athlete wanting to practice the sport: '${sportName}'. Return a JSON response adhering to the requested schema.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overview: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayName: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    drills: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    }
                  },
                  required: ["dayName", "focus", "drills"]
                }
              },
              tips: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["overview", "days", "tips"]
          }
        }
      });

      const parsed = JSON.parse(response.text || "{}");
      res.json(parsed);
    } catch (error: any) {
      console.error("Training plan API error:", error);
      res.status(500).json({ error: error.message || "Failed to generate training plan" });
    }
  });

  // --- Vite & Client integration ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening at http://localhost:${PORT}`);
  });
}

startServer();
