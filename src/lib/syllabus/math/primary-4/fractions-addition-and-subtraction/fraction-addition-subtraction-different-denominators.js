import { foundationLogic } from './fraction-addition-subtraction-different-denominators/foundation.js';
import { standardLogic } from './fraction-addition-subtraction-different-denominators/standard.js';
import { advancedLogic } from './fraction-addition-subtraction-different-denominators/advanced.js';

export const p4FractionAdditionSubtractionDifferentDenominatorsBlueprint = {
  id: 'p4-fraction-addition-subtraction-different-denominators',
  title: 'Fraction Addition/Subtraction (Different Denominators)',
  strand: 'Number and Algebra',
  visualType: 'FRACTION_BAR_VISUALIZER',

  difficultyLevels: {
    foundation: {
      name: 'Basic Mastery',
      steps: 2,
      logicDescription: 'finding common denominators <= 12 and adding/subtracting proper fractions and simple mixed numbers without regrouping'
    },
    standard: {
      name: 'Grade Level Expectation',
      steps: 3,
      logicDescription: 'subtracting mixed numbers with regrouping, comparative word problems, 3-term sequences, shortfalls, and fraction of a whole'
    },
    advanced: {
      name: 'Integrated Logic',
      steps: 4,
      logicDescription: 'multi-tiered comparisons, fractional transfers, working backwards, perimeter deduction, and repeated fractional addition'
    }
  },

  variants: {
    // Foundation (Direct Equivalence & Basic Arithmetic)
    foundation_direct_add_sub: 'Direct Addition/Subtraction (Variable Target): Add, subtract, or find a missing fraction.',
    foundation_whole_number_subtraction: 'Whole Number Subtraction: Subtract a proper fraction or mixed number from a whole number.',
    foundation_simple_mixed_addition: 'Simple Mixed Number Addition: Add mixed numbers without regrouping.',
    foundation_continuous_length_part_whole: 'Continuous Length Word Problem (Part-Whole): Combine or split fractional lengths.',
    foundation_mass_volume_consumption: 'Mass/Volume Consumption (Subtraction): Find remaining or consumed fractional quantities.',

    // Standard (Regrouping, Comparison Models & Target Shortfalls)
    standard_mixed_subtraction_regrouping: 'Mixed Number Subtraction with Regrouping (Borrowing): Borrow 1 whole before subtracting.',
    standard_comparative_more_less: 'Comparative Word Problem (More/Less Than): Compare fractional quantities using bar models.',
    standard_three_term_sequential: '3-Term Sequential Calculation: Perform chained addition and subtraction with at most 2 base denominators.',
    standard_target_shortfall: 'Target Shortfall (Completing the Whole): Find how much more is needed to reach a target.',
    standard_fraction_of_whole_spending: 'Fraction of a Whole Spending (Remaining Fraction): Subtract combined fractional parts from 1 whole.',

    // Advanced (Heuristics, Multi-Tiered Comparisons & Transfers)
    advanced_multi_tiered_comparison: 'Multi-Tiered Comparison (A, B, and C): Resolve three-entity fractional offsets.',
    advanced_fractional_transfer: 'Fractional Transfer (Before & After): Track liquid/mass transfers and find the new difference.',
    advanced_working_backwards: 'Working Backwards (Unknown Start): Reverse fractional additions and subtractions.',
    advanced_perimeter_deduction: 'Perimeter Deduction (Geometry Context): Find a missing side using fractional perimeter.',
    advanced_repeated_addition: 'Repeated Addition (Equal Containers): Combine 3 or 4 identical fractional quantities.'
  },

  generate: function (difficulty, activeVariant, type) {
    const level = 'Primary 4';
    const topic = 'Fractions - Addition and Subtraction';
    const subtopic = 'Fraction Addition/Subtraction (Different Denominators)';
    const safeType = String(type || 'short question').toLowerCase();
    const isMCQ = safeType === 'mcq';
    const isShort = safeType === 'short question' || safeType === 'short_question';
    const isStructure = !isMCQ && !isShort;

    const zodType = isMCQ ? 'MCQ' : isShort ? 'SHORT_QUESTION' : 'STRUCTURED';
    const diff = String(difficulty || 'foundation').toLowerCase();
    const zodDiff = diff.charAt(0).toUpperCase() + diff.slice(1);

    const getFormatInstructions = (
      visualEngineStr = '{\n    "componentToRender": "NONE",\n    "componentData": { "hideVisual": true }\n  }',
      inputRequirementStr = null,
      acceptedAnswers = null
    ) => `CRITICAL INSTRUCTION: You MUST use the EXACT "visualEngine" and "inputRequirement" JSON objects provided in the template below. Write all fractions in plain ASCII (e.g., 1/3, 5/12) — NEVER use Unicode fraction symbols like ½ or ¾, and NEVER output draft self-corrections in questionText.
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
    "acceptedAnswers": ${acceptedAnswers && Array.isArray(acceptedAnswers) && acceptedAnswers.length > 0 ? JSON.stringify(acceptedAnswers) : '[]'},
    "solutionSteps": "string (step-by-step logic, separate steps using \\\\n)",
    "hint": "string (a helpful conceptual clue)"
  }
}`;

    if (diff === 'foundation') {
      return foundationLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    } else if (diff === 'standard') {
      return standardLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    } else if (diff === 'advanced') {
      return advancedLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);
    }

    throw new Error(`Unsupported difficulty '${difficulty}' for ${subtopic}`);
  }
};
