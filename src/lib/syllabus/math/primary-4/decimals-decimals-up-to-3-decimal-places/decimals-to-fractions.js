import { foundationLogic } from './decimals-to-fractions/foundation.js';
import { standardLogic } from './decimals-to-fractions/standard.js';
import { advancedLogic } from './decimals-to-fractions/advanced.js';

export const p4DecimalsToFractionsBlueprint = {
  id: 'p4-decimals-to-fractions',
  title: 'Decimals to Fractions',
  strand: 'Number and Algebra',
  visualType: 'DECIMAL_TO_FRACTION_BRIDGE',

  difficultyLevels: {
    foundation: {
      name: 'Basic Mastery',
      steps: 1,
      logicDescription: 'Direct conversion of 1-3 d.p. decimals to fractions over 10/100/1000, simplifying with HCF, and mixed numbers.'
    },
    standard: {
      name: 'Grade Level Expectation',
      steps: 2,
      logicDescription: 'Measurements as fractions, decimal operations expressed as fractions, non-simplest equivalents, and improper fractions.'
    },
    advanced: {
      name: 'Integrated Logic',
      steps: 2,
      logicDescription: 'Multi-step fraction deductions, fraction-decimal synthesis, reverse deductions, and digit-to-fraction puzzles.'
    }
  },

  variants: {
    foundation_direct_decimal_to_simplest: 'Direct Decimal to Simplest Fraction',
    foundation_mixed_decimal_to_mixed: 'Mixed Decimal to Mixed Number',
    foundation_shaded_grid_to_fraction: 'Shaded Grid to Simplest Fraction',
    foundation_number_line_pin_to_fraction: 'Number Line Decimal-to-Fraction Pin',
    foundation_missing_component_equivalence: 'Missing Component in Equivalence Equation',

    standard_measurement_to_fraction: 'Decimal Measurement to Fraction of a Unit',
    standard_sum_diff_as_fraction: 'Sum/Difference of Decimals Expressed as a Fraction',
    standard_matching_equivalent_fraction: 'Matching Equivalent Fraction & Decimal Pairs',
    standard_fraction_of_whole: 'Expressing One Decimal as a Fraction of a Whole',
    standard_improper_fraction_from_mixed: 'Improper Fraction Form from a Mixed Decimal',

    advanced_two_changes_remaining: 'Complementary Fraction Deduction After Two Changes',
    advanced_sum_frac_decimal: 'Sum of Fraction & Decimal Expressed as a Fraction',
    advanced_reverse_deduction_fraction: 'Reverse Deduction from Simplified Fraction',
    advanced_comparison_diff_fraction: 'Expressing a Comparison Difference as a Fraction',
    advanced_constrained_digit_to_fraction: 'Constrained Digit-to-Fraction Puzzle'
  },

  generate: function (difficulty, activeVariant, type) {
    const level = 'Primary 4';
    const topic = 'Decimals - Decimals up to 3 decimal places';
    const subtopic = 'Decimals to Fractions';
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
