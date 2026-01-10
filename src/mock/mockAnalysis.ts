import type { AnalysisResult, Fallacy } from "../types/analyse";

type RawFallacy = Omit<Fallacy, "spans" | "id"> & {
  span_quotes: string[];
};

type MockPair = {
  inputText: string;
  overall_explanation: string;
  rawFallacies: RawFallacy[];
};

const MOCK_PAIRS: MockPair[] = [
  {
    inputText:
      "Everyone knows that electric cars are useless because my neighbor bought one and it broke down. Therefore the government should ban them.",
    overall_explanation:
      "The argument draws a broad conclusion from a single anecdote and uses a vague popularity claim to strengthen it.",
    rawFallacies: [
      {
        type: "Appeal to Popularity",
        confidence: 0.64,
        evidence_quotes: ["Everyone knows"],
        span_quotes: ["Everyone knows"],
        rationale:
          "It suggests something is true because many people supposedly believe it, without providing evidence.",
      },
      {
        type: "Hasty Generalization",
        confidence: 0.78,
        evidence_quotes: ["my neighbor bought one and it broke down"],
        span_quotes: ["electric cars are useless", "my neighbor bought one and it broke down"],
        rationale:
          "It generalizes about all electric cars based on a single example.",
      },
      {
        type: "Non Sequitur",
        confidence: 0.58,
        evidence_quotes: ["Therefore the government should ban them."],
        span_quotes: ["Therefore the government should ban them"],
        rationale:
          "Even if one car broke down, it does not logically follow that all electric cars should be banned.",
      },
    ],
  },
  {
    inputText:
      "If we allow students to use calculators, soon they'll forget how to think, and in the end society will collapse.",
    overall_explanation:
      "The statement jumps from a small change to an extreme outcome without justifying the intermediate steps.",
    rawFallacies: [
      {
        type: "Slippery Slope",
        confidence: 0.81,
        evidence_quotes: ["soon they'll forget how to think", "society will collapse"],
        span_quotes: ["soon they'll forget how to think", "society will collapse"],
        rationale:
          "It claims one action will trigger a chain of events leading to an exaggerated disastrous outcome.",
      },
    ],
  },
  {
    inputText:
      "The Eiffel Tower is located in Paris and was completed in 1889.",
    overall_explanation:
      "This is a factual statement and does not contain argumentative reasoning that would be categorized as fallacious.",
    rawFallacies: [],
  },
  {
    inputText:
      "Scientists say we should reduce emissions. So they want us to go back to living in caves without electricity.",
    overall_explanation:
      "It misrepresents the original position by exaggerating it into an extreme claim that was not stated.",
    rawFallacies: [
      {
        type: "Strawman",
        confidence: 0.83,
        evidence_quotes: ["they want us to go back to living in caves without electricity"],
        span_quotes: ["go back to living in caves without electricity"],
        rationale:
          "It distorts 'reduce emissions' into an absurd extreme, making it easier to dismiss.",
      },
    ],
  },
];

function buildSpans(text: string, quotes: string[]) {
  return quotes
    .map((q) => {
      const start = text.indexOf(q);
      if (start === -1) return null;
      return {
        quote: q,
        start_char: start,
        end_char: start + q.length,
      };
    })
    .filter(Boolean) as { quote: string; start_char: number; end_char: number }[];
}

export function getRandomMockAnalysis(): { analyzedText: string; result: AnalysisResult } {
  const pair = MOCK_PAIRS[Math.floor(Math.random() * MOCK_PAIRS.length)];

  const fallacies = pair.rawFallacies.map((rf, idx) => {
    const id = `f${idx}`;
    return {
      id,
      type: rf.type,
      confidence: rf.confidence,
      evidence_quotes: rf.evidence_quotes,
      spans: buildSpans(pair.inputText, rf.span_quotes),
      rationale: rf.rationale,
    };
  });

  const result: AnalysisResult = {
    has_fallacy: fallacies.length > 0,
    fallacies,
    overall_explanation: pair.overall_explanation,
  };

  return { analyzedText: pair.inputText, result };
}

export function getMockRewriteFromAnalysis(analyzedText: string): { analyzedText: string; result: AnalysisResult } {
  // Simple demo rewrite: make it more neutral + remove fallacies
  const rewritten = `Rewritten (demo): ${analyzedText
    .replace(/Everyone knows that/gi, "It may seem that")
    .replace(/Therefore/gi, "As a result, some might argue that")
    .replace(/society will collapse/gi, "there could be negative consequences")
    .trim()}`;

  const result: AnalysisResult = {
    has_fallacy: false,
    fallacies: [],
    overall_explanation:
      "The text was rewritten (demo) to reduce exaggerated leaps and avoid misrepresentations. No fallacy spans are highlighted in this rewritten version.",
  };

  return { analyzedText: rewritten, result };
}
