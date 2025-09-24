import { GoogleGenAI, Type, Chat } from "@google/genai";

export type DetailLevel = 'low' | 'medium' | 'high';
export interface NarrationLangs {
  en: string;
  zh: string;
}

export const generateImageForScene = async (prompt: string): Promise<string> => {
  try {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '16:9',
        },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
      throw new Error("Image generation failed to produce an image.");
    }

    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    return `data:image/png;base64,${base64ImageBytes}`;

  } catch (error) {
    console.error("Error generating image:", error);
    if (error instanceof Error) {
        return Promise.reject(error.message);
    }
    return Promise.reject("An unknown error occurred during image generation.");
  }
};


export const generateNarrationScript = async (script: string): Promise<NarrationLangs> => {
  try {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `Based on the following scene description, write a concise and descriptive narrator script. Provide the narration in both English and Chinese (Simplified). The narration should describe the scene and action without including character dialogue. Output a single JSON object with two keys: "en" for the English text and "zh" for the Chinese text.

    SCENE:
    """
    ${script}
    """

    JSON RESPONSE:`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
       config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            en: {
              type: Type.STRING,
              description: 'The narration script in English.'
            },
            zh: {
              type: Type.STRING,
              description: 'The narration script in Chinese (Simplified).'
            }
          },
          required: ['en', 'zh']
        }
      }
    });

    const jsonResponse = JSON.parse(response.text.trim());
    if (jsonResponse && jsonResponse.en && jsonResponse.zh) {
        return jsonResponse;
    } else {
        return Promise.reject("Failed to parse narration from the AI. The expected format was not returned.");
    }
  } catch (error) {
    console.error("Error generating narration script:", error);
    return Promise.reject("Failed to generate narration script.");
  }
};

export const splitScriptIntoScenes = async (script: string, detailLevel: DetailLevel = 'medium'): Promise<string[]> => {
  try {
    if (!process.env.API_KEY) {
      throw new Error("API_KEY environment variable not set");
    }
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const detailInstructions = {
        low: "Consolidate the script into a few key, high-impact scenes. Combine smaller moments and focus only on the most critical narrative beats to create a concise summary.",
        medium: "Break the script down into a balanced number of scenes. Capture the main actions and events without being overly granular.",
        high: "Create a highly detailed breakdown of the script. Generate a separate scene for each small action, change in expression, or distinct moment to capture every nuance."
    };

    const prompt = `You are a film director analyzing a script. Your task is to break the script down into a sequence of distinct visual scenes for a storyboard. Each scene must be a short, descriptive prompt suitable for a text-to-image AI model.

    **Detail Level Requirement: ${detailLevel.toUpperCase()}**
    ${detailInstructions[detailLevel]}

    The goal is to create a series of images that, when combined, tell the story of the script. Output a JSON object with a "scenes" key containing an array of these descriptive prompt strings.

    SCRIPT:
    """
    ${script}
    """

    JSON OUTPUT:`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
                description: 'A single, descriptive scene from the script.'
              }
            }
          },
          required: ['scenes']
        }
      }
    });
    
    const jsonResponse = JSON.parse(response.text.trim());
    if (jsonResponse && jsonResponse.scenes && Array.isArray(jsonResponse.scenes)) {
        return jsonResponse.scenes;
    } else {
        return Promise.reject("Failed to parse scenes from the script. The AI did not return the expected format.");
    }

  } catch (error) {
    console.error("Error splitting script into scenes:", error);
    if (error instanceof Error) {
        return Promise.reject(`Failed to split script into scenes: ${error.message}`);
    }
    return Promise.reject("An unknown error occurred while splitting the script.");
  }
};

export const createChat = (script: string): Chat => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });
    const systemInstruction = `You are a helpful assistant who answers questions about a story. You have been given the following script as context. Base your answers on this script. Do not make up information beyond what is provided in the script.

    SCRIPT CONTEXT:
    ---
    ${script}
    ---
    `;
    return ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: systemInstruction,
        }
    });
};