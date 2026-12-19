import { foundationLogic } from './decimal-comparison-ordering/foundation.js';
import { standardLogic } from './decimal-comparison-ordering/standard.js';
import { advancedLogic } from './decimal-comparison-ordering/advanced.js';

export const p4DecimalComparisonOrderingBlueprint = {
  id: 'p4-decimal-comparison-ordering',
  title: 'Decimal Comparison/Ordering',
  strand: 'Number and Algebra',
  visualType: 'DECIMAL_PLACE_VALUE_ALIGNER',

  difficultyLevels: {
    foundation: {
      name: 'Basic Mastery',
      steps: 1,
      logicDescription: 'Direct place-value alignment, comparing mixed-length decimals, number line pins, and ordering up to 3 d.p.'
    },
    standard: {
      name: 'Grade Level Expectation',
      steps: 2,
      logicDescription: 'Decimal-fraction mixed ordering, bounded decimals, race/competition times, benchmarks, and comparative chains.'
    },
    advanced: {
      name: 'Integrated Logic',
      steps: 2,
      logicDescription: 'Constrained digit card ordering, double-inequality missing digits, unequal unit conversions, transfers, and deductive ranking.'
    }
  },

  variants: {
    foundation_mixed_length_pair: 'Mixed-Length Decimal Pair Comparison',
    foundation_ordering_four_decimals: 'Ordering a Set of 4 Decimals (Ascending / Descending)',
    foundation_number_line_comparison: 'Number Line Position Comparison',
    foundation_three_measurement_extrema: 'The Three-Measurement Extrema Comparison',
    foundation_missing_digit_inequality: 'Missing Digit Inequality Check',

    standard_decimal_fraction_ordering: 'Decimal & Fraction Mixed Ordering',
    standard_strictly_between_bounds: 'Finding a Decimal Strictly Between Two Bounds',
    standard_race_time_ordering: 'Unit-Difference Ordering (Race / Competition Times)',
    standard_closest_to_benchmark: 'Closest Decimal to a Target Benchmark',
    standard_comparative_chain_ordering: 'Comparative Chain Ordering (3 Entities)',

    advanced_digit_card_ordering: 'Constrained Digit Card Ordering & Difference',
    advanced_double_inequality_digit: 'Double-Inequality Missing Digit Deduction',
    advanced_unequal_unit_ordering: 'Ordering with Unequal Unit Conversions',
    advanced_transfer_before_after: 'Shifting Order After a Transfer (Before & After)',
    advanced_deductive_ranking: 'Deductive Ranking from Relative Clues'
  },

  generate: function (difficulty, activeVariant, type) {
    const level = 'Primary 4';
    const topic = 'Decimals - Decimals up to 3 decimal places';
    const subtopic = 'Decimal Comparison/Ordering';
    const safeType = String(type || 'short question').toLowerCase();
    const isMCQ = safeType === 'mcq';
    const isShort = safeType === 'short question';
    const isStructure = !isMCQ && !isShort;

    const zodType = isMCQ ? 'MCQ' : isShort ? 'SHORT_QUESTION' : 'STRUCTURED';
    const normalizedDiff = String(difficulty || 'foundation').toLowerCase();
    const zodDiff = normalizedDiff.charAt(0).toUpperCase() + normalizedDiff.slice(1);

    const getFormatInstructions = (
      visualEngineStr = '{\n    "componentToRender": "NONE",\n    "componentData": { "hideVisual": true }\n  }',
      inputRequirementStr = null,
      acceptedAnswers = []
    ) => `CRITICAL INSTRUCTION: You MUST use the EXACT "visualEngine" and "inputRequirement" JSON objects provided in the template below.
OUTPUT FORMAT (Return ONLY valid JSON matching this schema, with NO markdown formatting and NO trailing characters):
{
  "meta": {
    "level": "${level}",
    "topic": "${topic}",
    "subtopic": "${subtopic}",
    "difficulty": "${zodDiff}",
    "type": "${zodType}",
    "variant": "${activeVariant || 'default'}"
  },
  "visualEngine": ${visualEngineStr},
  "inputRequirement": ${inputRequirementStr || `{ "inputType": "${isMCQ ? 'MCQ_BUTTONS' : isShort ? 'STANDARD_TEXT' : 'MULTI_STEP_INPUT'}" }`},
  "content": {
    "questionText": "string (the exact question stem)",
    "options": ${isMCQ ? '["Option A", "Option B", "Option C", "Option D"]' : 'null'},
    "defectMap": ${isMCQ ? '{"wrong_option_1": "CARELESS_CALCULATION"}' : '{}'},
    "finalAnswer": "string (the final correct answer)",
    "acceptedAnswers": ${JSON.stringify(acceptedAnswers)},
    "solutionSteps": "string (step-by-step logic, separate steps using \\\\n)",
    "hint": "string (a helpful conceptual clue)"
  }
}`;

    if (normalizedDiff === 'foundation') {
      return foundationLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    } else if (normalizedDiff === 'standard') {
      return standardLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    } else if (normalizedDiff === 'advanced') {
      return advancedLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    }

    throw new Error(`Unsupported difficulty '${difficulty}' for ${subtopic}`);
  }
};
