import { GoogleGenAI } from '@google/genai';
import { ItemCategory, VisionClues } from '../types';
import { parseGeminiJson } from './geminiJson';

interface VisionInput {
  title: string;
  description: string;
  category?: ItemCategory;
  imageUrl?: string;
}

function inferColors(text: string): [string, string] {
  const lower = text.toLowerCase();
  const palette: Array<[string, string]> = [
    ['black', 'Matte Black'],
    ['matte', 'Matte Black'],
    ['silver', 'Brushed Silver'],
    ['blue', 'Cobalt Blue'],
    ['cobalt', 'Cobalt Blue'],
    ['red', 'Crimson Red'],
    ['amber', 'Warm Amber'],
    ['gold', 'Gold'],
    ['brown', 'Espresso Brown'],
    ['espresso', 'Espresso Brown'],
    ['white', 'Arctic White'],
    ['green', 'Forest Green']
  ];

  const found: string[] = [];
  for (const [kw, label] of palette) {
    if (lower.includes(kw) && !found.includes(label)) {
      found.push(label);
    }
  }
  return [found[0] || 'Slate Charcoal', found[1] || 'Amber Accent'];
}

function inferCategory(text: string, provided?: ItemCategory): ItemCategory {
  if (provided) return provided;
  const lower = text.toLowerCase();
  if (lower.includes('earbud') || lower.includes('airpod') || lower.includes('sony') || lower.includes('headphone')) {
    return 'Audio';
  }
  if (lower.includes('id') || lower.includes('card') || lower.includes('wallet')) {
    return 'ID & Cards';
  }
  if (lower.includes('key') || lower.includes('lanyard')) {
    return 'Keys';
  }
  if (lower.includes('book') || lower.includes('note') || lower.includes('calculus') || lower.includes('sleeve')) {
    return 'Books & Notes';
  }
  if (lower.includes('flask') || lower.includes('bottle')) {
    return 'Accessories';
  }
  return 'Electronics';
}

export function extractCluesHeuristic(input: VisionInput): VisionClues {
  const combined = `${input.title} ${input.description}`;
  const lower = combined.toLowerCase();
  const category = inferCategory(combined, input.category);
  const [primaryColor, secondaryColor] = inferColors(combined);

  let brandOrModel = 'Generic Campus Item';
  if (lower.includes('sony')) brandOrModel = 'Sony WF-1000XM5';
  else if (lower.includes('macbook') || lower.includes('apple')) brandOrModel = 'Apple 14" MacBook Sleeve';
  else if (lower.includes('hydro')) brandOrModel = 'Hydro Flask 32oz';
  else if (lower.includes('campus id') || lower.includes('student id')) brandOrModel = 'University Smart ID';
  else if (lower.includes('wallet')) brandOrModel = 'Leather Bifold Wallet';
  else if (lower.includes('key')) brandOrModel = 'Brass Dorm & Lab Keyset';

  const marks: string[] = [];
  if (lower.includes('astronaut')) marks.push('Holographic astronaut sticker on lid');
  if (lower.includes('calculus') || lower.includes('math')) marks.push('Handwritten MATH-204 calculus sticky note');
  if (lower.includes('hack')) marks.push('Pentagon hackathon vinyl decal');
  if (lower.includes('lab-4') || lower.includes('lanyard')) marks.push('Crimson LAB-4 fabric lanyard tag');
  if (lower.includes('scratch')) marks.push('Fine surface scuff along bottom edge');
  if (lower.includes('cafeteria') || lower.includes('id')) marks.push('2026 Semester validation hologram');
  if (marks.length === 0) marks.push('Subtle wear pattern on outer casing');

  let q1 = 'What specific sticker, tag, or distinguishing mark is on the item?';
  let q2 = 'Which campus building or exact spot did you last have it?';
  let a1: string[] = ['sticker', 'scuff', 'mark'];
  let a2: string[] = ['library', 'lab', 'union', 'cafeteria', 'auditorium', 'sports'];

  if (lower.includes('astronaut') || lower.includes('sony')) {
    q1 = 'Describe the sticker or decal attached to the charging case lid.';
    q2 = 'What color is the case finish and which ear tip size is fitted?';
    a1 = ['astronaut', 'space', 'holographic', 'sticker'];
    a2 = ['black', 'matte', 'medium', 'dark'];
  } else if (lower.includes('calculus') || lower.includes('sleeve')) {
    q1 = 'What subject or course code is written on the tucked sticky note?';
    q2 = 'What color is the outer protective sleeve?';
    a1 = ['calculus', 'math', '204', 'integral', 'notes'];
    a2 = ['silver', 'grey', 'gray'];
  } else if (lower.includes('id')) {
    q1 = 'What is the last 3 digits or department prefix on your Student ID?';
    q2 = 'Which dining counter or hall were you near when it dropped?';
    a1 = ['409', 'cs', 'eng', '2026', 'id'];
    a2 = ['cafeteria', 'main', 'union', 'coffee'];
  } else if (lower.includes('hydro') || lower.includes('flask')) {
    q1 = 'What shape or text is on the amber sticker on the bottle?';
    q2 = 'What capacity (oz) and color is the bottle?';
    a1 = ['hack', 'hackathon', 'pentagon', 'amber'];
    a2 = ['32', 'blue', 'cobalt'];
  } else if (lower.includes('key') || lower.includes('lab-4')) {
    q1 = 'What text or room number is printed on the red lanyard tag?';
    q2 = 'How many keys are attached to the silver split ring?';
    a1 = ['lab-4', 'lab 4', 'lab', 'red'];
    a2 = ['2', 'two', '1', 'dorm', 'lab'];
  } else if (lower.includes('wallet')) {
    q1 = 'What material and color is the wallet exterior?';
    q2 = 'Is there a snap clasp or brass stud on the closure?';
    a1 = ['leather', 'brown', 'espresso'];
    a2 = ['brass', 'snap', 'gold', 'stud', 'yes'];
  }

  return {
    category,
    primaryColor,
    secondaryColor,
    brandOrModel,
    distinguishingMarks: marks,
    verificationQuestions: [q1, q2],
    hiddenAnswers: [a1, a2],
    confidence: 0.92,
    engine: 'heuristic-vision'
  };
}

export async function runVisionClueAgent(input: VisionInput): Promise<VisionClues> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return extractCluesHeuristic(input);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are the Vision Clue Agent in CaseTrace, a campus Lost & Found detective system.
Analyze this item report and return STRICT JSON (no markdown) with fields:
{
  "category": "Electronics" | "Audio" | "ID & Cards" | "Accessories" | "Books & Notes" | "Keys",
  "primaryColor": string,
  "secondaryColor": string,
  "brandOrModel": string,
  "distinguishingMarks": string[],
  "verificationQuestions": [string, string],
  "hiddenAnswers": [string[], string[]],
  "confidence": number
}
Item Title: ${input.title}
Description: ${input.description}
Provided Category: ${input.category || 'Unknown'}`;

    const parts: Array<string | { inlineData: { data: string; mimeType: string } }> = [prompt];
    if (input.imageUrl && input.imageUrl.startsWith('data:image/') && !input.imageUrl.includes('svg+xml')) {
      const [meta, base64] = input.imageUrl.split(',');
      const mimeType = meta.replace('data:', '').replace(';base64', '');
      if (base64) {
        parts.push({ inlineData: { data: base64, mimeType } });
      }
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: parts
    });

    const parsed = parseGeminiJson<{
      category?: ItemCategory;
      primaryColor?: string;
      secondaryColor?: string;
      brandOrModel?: string;
      distinguishingMarks?: string[];
      verificationQuestions?: [string, string];
      hiddenAnswers?: [string[], string[]];
      confidence?: number;
    }>(response.text);

    return {
      category: parsed.category || inferCategory(`${input.title} ${input.description}`, input.category),
      primaryColor: parsed.primaryColor || 'Slate',
      secondaryColor: parsed.secondaryColor || 'Amber',
      brandOrModel: parsed.brandOrModel || input.title,
      distinguishingMarks: Array.isArray(parsed.distinguishingMarks) ? parsed.distinguishingMarks : [],
      verificationQuestions:
        Array.isArray(parsed.verificationQuestions) && parsed.verificationQuestions.length >= 2
          ? [parsed.verificationQuestions[0], parsed.verificationQuestions[1]]
          : extractCluesHeuristic(input).verificationQuestions,
      hiddenAnswers:
        Array.isArray(parsed.hiddenAnswers) && parsed.hiddenAnswers.length >= 2
          ? [parsed.hiddenAnswers[0], parsed.hiddenAnswers[1]]
          : extractCluesHeuristic(input).hiddenAnswers,
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.94,
      engine: 'gemini-2.5-flash'
    };
  } catch {
    return extractCluesHeuristic(input);
  }
}
