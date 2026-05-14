import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface ChatMessage {
  role: "user" | "model";
  content: string;
}

export const analyzePdf = async (text: string, query: string, history: ChatMessage[] = []) => {
  try {
    const systemInstruction = `
      You are Nova AI, an advanced PDF Reader assistant. 
      The content of the current PDF document is provided below. 
      Answer user questions clearly and concisely based on this content. 
      If the information is not in the document, use your general knowledge but clarify it's external.
      Language: Chinese.
    `;

    // Access the PDF text safely within context limits
    const context = text.slice(0, 30000); 

    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: systemInstruction,
      },
      history: history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }],
      })),
    });

    const prompt = `Document Content Segment: \n${context}\n\nUser Question: ${query}`;
    const result = await chat.sendMessage({ message: prompt });
    
    return result.text || "未能生成回应。";
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return "抱歉，AI 在处理该文档时遇到了问题。请检查网络或文档大小。";
  }
};

export const summarizePdf = async (text: string) => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `请简洁地总结以下PDF文档的主要内容 (使用中文): \n\n${text.slice(0, 15000)}`,
    });
    return response.text || "无法生成摘要。";
  } catch (error) {
    console.error("AI Summarization Error:", error);
    return "摘要生成过程中出现错误。";
  }
};
