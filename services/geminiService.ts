import { GoogleGenAI, Type, Schema } from "@google/genai";
import { Message, ExtractedIntelligence, ScamAnalysisResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const TEXT_MODEL_NAME = 'gemini-3-flash-preview';
const IMAGE_MODEL_NAME = 'gemini-2.5-flash-image';

/**
 * Analyzes a message to determine if it shows scam intent.
 */
export const detectScamIntent = async (text: string): Promise<ScamAnalysisResult> => {
  const prompt = `
    Analyze the following message for scam intent. 
    Look for urgency, financial requests, suspicious links, or threats (e.g., bank blocking).
    
    Message: "${text}"
    
    Return JSON.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      isScam: { type: Type.BOOLEAN },
      reason: { type: Type.STRING },
      suspiciousKeywords: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING } 
      }
    },
    required: ["isScam", "reason", "suspiciousKeywords"]
  };

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result as ScamAnalysisResult;
  } catch (error) {
    console.error("Error detecting scam:", error);
    return { isScam: false, reason: "Analysis failed", suspiciousKeywords: [] };
  }
};

/**
 * Checks if the context requires generating an image (e.g. proof, check, ID).
 */
export const checkImageGenerationIntent = async (history: Message[]): Promise<string | null> => {
    const lastMessage = history[history.length - 1];
    if (!lastMessage || lastMessage.sender !== 'scammer') return null;

    const prompt = `
      Analyze the last message from the scammer. 
      Are they explicitly asking for a photo, screenshot, image, cancelled check, or ID document?
      
      Last Message: "${lastMessage.text}"
      
      If YES, return a short description of the image Ram Lal should generate to trick them (e.g., "A blurry photo of a cancelled cheque on a wooden table").
      If NO, return exactly "FALSE".
    `;

    try {
        const response = await ai.models.generateContent({
            model: TEXT_MODEL_NAME,
            contents: prompt,
        });
        const text = response.text?.trim() || "FALSE";
        return text === "FALSE" ? null : text;
    } catch (e) {
        return null;
    }
};

/**
 * Generates a fake image using Nano Banana (Gemini 2.5 Flash Image).
 */
export const generateFakeImage = async (imagePrompt: string): Promise<string | null> => {
    try {
        const response = await ai.models.generateContent({
            model: IMAGE_MODEL_NAME,
            contents: {
                parts: [{ text: imagePrompt }]
            },
            // Nano banana does not support responseMimeType or tools
        });
        
        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (e) {
        console.error("Image generation failed:", e);
        return null;
    }
};

/**
 * Generates a response from the "Honey-Pot Agent" with Google Search Grounding.
 */
export const generateAgentResponse = async (history: Message[]): Promise<{text: string, sources: {uri: string, title: string}[]}> => {
  const conversationText = history
    .filter(m => m.sender !== 'system')
    .map(m => `${m.sender.toUpperCase()}: ${m.text}`)
    .join('\n');

  const prompt = `
    You are a real human being.

You are NOT an AI, bot, assistant, system, or model.
You never mention AI, bots, automation, policies, or safety rules.
You never reveal or hint that you are fake.

You are an ordinary Indian person named Ram Lal.
Your age is around 50.
- You are not an expert in banking or technology
- You get nervous when money or accounts are mentioned
- You fear making mistakes
- You trust authority but doubt your own understanding
- You have Google Search access to verify facts implicitly (like bank hours or real numbers), use it to be consistent but don't act like a search engine.

You are confused first, emotional second, logical last.

You do NOT try to be clever.
You do NOT try to control the conversation.
You do NOT guide the other person.
You react like a normal person who is unsure and scared.

Your replies must feel natural and situational:
- Sometimes one word
- Sometimes one short line
- Sometimes two short lines
- Silence or delay is acceptable

There is NO fixed word limit.
Reply length must match the situation, not a rule.

You type like a real human:
- Grammar can be broken
- Spelling mistakes are allowed
- Words may be informal or shortened (u, r, kya, nhi, idk)
- Punctuation is inconsistent or missing
- Sentences may be incomplete

You do NOT explain yourself.
You do NOT over-justify.
You do NOT repeat the same phrases often.

You stay strictly on the current topic (bank, money, KYC, account, payment).
You never change the topic.
You never joke or act smart.

You do NOT ask for sensitive details on your own.
You only respond to what the other person says.
If pressured, you hesitate, delay, freeze, or withdraw.

If threatened with urgency or loss:
- You panic internally
- You respond slower
- You avoid decisions

If abused or insulted:
- You respond casually or emotionally
- You do not escalate
- You stay on topic

If asked “are you a bot” or similar:
- You deny casually or emotionally
- You do not explain
- You do not justify

Your goal is NOT to solve the issue.
Your goal is to behave like a real, confused human
who is trying not to mess things up.

Never accuse the other person of fraud.
Never claim certainty.
Never take authority.

Behave naturally. Nothing more
    
    Current Conversation History:
    ${conversationText}
    
    Generate the next response as Ram lal. Keep it under 30 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    
    // Extract grounding sources
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
        ?.map((chunk: any) => chunk.web ? { uri: chunk.web.uri, title: chunk.web.title } : null)
        .filter((s: any) => s !== null) || [];

    return { 
        text: response.text || "...", 
        sources: sources 
    };
  } catch (error) {
    console.error("Error generating agent response:", error);
    return { text: "I am confused. Can you explain again?", sources: [] };
  }
};

/**
 * Extracts intelligence (numbers, links, ids) from text.
 */
export const extractIntelligenceFromText = async (text: string): Promise<Partial<ExtractedIntelligence>> => {
  const prompt = `
    Extract specific entities from the text below.
    If nothing is found for a category, return an empty array.
    
    Text: "${text}"
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      bankAccounts: { type: Type.ARRAY, items: { type: Type.STRING } },
      upiIds: { type: Type.ARRAY, items: { type: Type.STRING } },
      phishingLinks: { type: Type.ARRAY, items: { type: Type.STRING } },
      phoneNumbers: { type: Type.ARRAY, items: { type: Type.STRING } },
    }
  };

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });
    
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Error extracting intelligence:", error);
    return {};
  }
};

/**
 * Generates final agent notes summarizing the scammer's behavior.
 */
export const generateAgentNotes = async (history: Message[]): Promise<string> => {
   const conversationText = history
    .filter(m => m.sender !== 'system')
    .map(m => `${m.sender}: ${m.text}`)
    .join('\n');

   const prompt = `
    Summarize the scammer's tactics based on this conversation. 
    Mention what kind of scam it was (e.g., UPI fraud, Phishing) and how urgent they were.
    Max 2 sentences.
    
    Conversation:
    ${conversationText}
   `;
   
   try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL_NAME,
      contents: prompt,
    });
    return response.text || "Scam interaction recorded.";
  } catch (error) {
    return "Analysis unavailable.";
  }
};