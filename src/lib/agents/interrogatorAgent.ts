import { GoogleGenAI } from '@google/genai';
import { CaseItem } from '../types';
import { parseGeminiJson } from './geminiJson';

export interface InterrogationResult {
  passed: boolean;
  score: number;
  reply: string;
  nextQuestion?: string;
}

function evaluateHeuristic(answer: string, foundItem: CaseItem, questionIndex: number): InterrogationResult {
  const normalized = answer.toLowerCase().trim();
  const expectedKeywords = foundItem.clues.hiddenAnswers?.[questionIndex] || [];
  const marksText = foundItem.clues.distinguishingMarks.join(' ').toLowerCase();
  const descText = `${foundItem.title} ${foundItem.description} ${foundItem.clues.primaryColor} ${foundItem.clues.brandOrModel}`.toLowerCase();

  // Check if user's answer matches any hidden answer keyword or distinguishing mark token
  const tokens = normalized.split(/[\s,.;!?]+/).filter((t) => t.length >= 2);
  let hits = 0;

  for (const kw of expectedKeywords) {
    if (normalized.includes(kw.toLowerCase())) hits += 2;
  }
  for (const tok of tokens) {
    if (marksText.includes(tok) || descText.includes(tok)) {
      hits += 1;
    }
  }

  if (hits >= 2) {
    if (questionIndex === 0) {
      return {
        passed: false, // Needs Q2 or immediate pass? Let's pass on strong match or ask Q2!
        score: 88,
        reply: `Clue #1 confirmed ("${foundItem.clues.distinguishingMarks[0] || 'trait verified'}"). One final check:`,
        nextQuestion: foundItem.clues.verificationQuestions[1]
      };
    }
    return {
      passed: true,
      score: 96,
      reply: `Ownership verified! Your description matches the protected evidence traits for ${foundItem.id}. Unlocking evidence photo and issuing your Campus Recovery Pass now.`
    };
  }

  return {
    passed: false,
    score: 28,
    reply: `That doesn't match our protected visual clue on ${foundItem.id}. Please be more specific (e.g., exact sticker, color, or course/room label) to prevent false claims.`
  };
}

export async function runInterrogatorAgent(
  answer: string,
  foundItem: CaseItem,
  questionIndex: number
): Promise<InterrogationResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return evaluateHeuristic(answer, foundItem, questionIndex);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are the Interrogator Agent for CaseTrace, a campus Lost & Found security desk.
Evaluate if the claimant's answer proves ownership of the found item.
Found Item: ${foundItem.title} (${foundItem.clues.brandOrModel}, ${foundItem.clues.primaryColor})
Hidden Distinguishing Marks: ${foundItem.clues.distinguishingMarks.join('; ')}
Question Asked: ${foundItem.clues.verificationQuestions[questionIndex]}
Expected Clue Keywords: ${(foundItem.clues.hiddenAnswers?.[questionIndex] || []).join(', ')}
Claimant Answer: "${answer}"

Return STRICT JSON (no markdown):
{
  "matchesClue": boolean,
  "confidence": number,
  "feedback": string
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });
    const parsed = parseGeminiJson<{
      matchesClue?: boolean;
      confidence?: number;
      feedback?: string;
    }>(response.text);

    if (parsed.matchesClue) {
      if (questionIndex === 0) {
        return {
          passed: false,
          score: parsed.confidence || 85,
          reply: `${parsed.feedback || 'First clue verified.'} Final security check:`,
          nextQuestion: foundItem.clues.verificationQuestions[1]
        };
      }
      return {
        passed: true,
        score: parsed.confidence || 96,
        reply: `${parsed.feedback || 'Ownership verified!'} Unlocking evidence photo and issuing Campus Recovery Pass.`
      };
    }

    return {
      passed: false,
      score: parsed.confidence || 25,
      reply: parsed.feedback || 'Clue mismatch. Please provide a more accurate detail from the item.'
    };
  } catch {
    return evaluateHeuristic(answer, foundItem, questionIndex);
  }
}
