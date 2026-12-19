import { foundationLogic } from './decimal-place-values/foundation.js';
import { standardLogic } from './decimal-place-values/standard.js';
import { advancedLogic } from './decimal-place-values/advanced.js';

export const p4DecimalPlaceValuesBlueprint = {
  id: 'p4-decimal-place-values',
  title: 'Decimal Place Values',
  strand: 'Number and Algebra',
  visualType: 'PLACE_VALUE_DISK_GRID',

  difficultyLevels: {
    foundation: {
      name: 'Basic Mastery',
      steps: 1,
      logicDescription: 'Place-value decomposition, decimal-fraction notation, expanded forms, and zoomed scales up to 3 decimal places.'
    },
    standard: {
      name: 'Grade Level Expectation',
      steps: 2,
      logicDescription: 'Regrouped place values, equivalent fraction/decimal forms, digit swaps, and comparative contexts.'
    },
    advanced: {
      name: 'Integrated Logic',
      steps: 2,
      logicDescription: 'Non-standard expansions, digit-constraint puzzles, place-value shifts, and multi-step deductions.'
    }
  },

  variants: {
    foundation_place_value_deduction: 'Place-Value Column & Value Deduction',
    foundation_decimal_fraction_conversion: 'Decimal ↔ Fraction Notation Conversion',
    foundation_expanded_form_missing: 'Expanded Form & Missing Component',
    foundation_zoomed_number_line: 'Zoomed Number Line Reading (Tenths, Hundredths, Thousandths)',
    foundation_measurement_partition: 'Place-Value Partition of a Measurement',

    standard_place_value_exchange: 'Place-Value Exchange & Regrouping',
    standard_equivalent_fraction_decimal: 'Equivalent Fraction & Decimal Matching',
    standard_digit_swap_shift: 'Digit-Swap Place-Value Shift',
    standard_comparative_difference: 'Comparative Place-Value Difference',
    standard_number_line_step_deduction: 'Number Line Midpoint & Step Deduction',

    advanced_non_standard_expansion: 'Non-Standard Place-Value Expansion',
    advanced_constraint_construction: 'Place-Value Constraint Construction',
    advanced_place_value_shift_across_units: 'Place-Value Shift Across Units',
    advanced_missing_digit_deduction: 'Missing Digit Place-Value Deduction',
    advanced_whole_to_thousandths_partition: 'Whole-to-Thousandths Partition Deduction'
  },

  generate: function (difficulty, activeVariant, type) {
    const level = 'Primary 4';
    const topic = 'Decimals - Decimals up to 3 decimal places';
    const subtopic = 'Decimal Place Values';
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
