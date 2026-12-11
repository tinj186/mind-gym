import { getRandomNames, getPackingAndShoppingItems } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  makeSubEq,
  buildFourUniqueOptions,
  buildPromptPayload
} from '../../whole-numbers-factors-and-multiples/common-factors/utils.js';
import {
  getLCM,
  formatMixed,
  formatUnreducedMixed,
  pickDenomPair,
  pickProperFracForDen,
  makeFracAddEq,
  makeFracSubEq
} from './utils.js';

export const foundationLogic = (
  activeVariant,
  difficulty,
  type,
  isMCQ,
  isShort,
  isStructure,
  zodType,
  zodDiff,
  level,
  topic,
  getFormatInstructions
) => {
  const variant = activeVariant === 'foundation_default' ? 'foundation_direct_add_sub' : activeVariant;
  const names = getRandomNames(1);
  const items = getPackingAndShoppingItems(1);
  const item = items[0].item;

  let askText = '';
  let answer = '';
  let acceptedAnswers = [];
  let mcqData = null;
  let solutionSteps = '';
  let hint = '';
  let visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
  let inputRequirementObj = null;

  if (variant === 'foundation_direct_add_sub') {
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 + c2 > lcm || c1 === c2);

    const mode = getRandomInt(1, 3); // 1: add, 2: subtract, 3: missing addend
    if (mode === 1) {
      const sumNum = c1 + c2;
      answer = formatMixed(sumNum, lcm);
      acceptedAnswers = [answer];
      askText = isStructure
        ? `STORY: ${names[0]} combines ${n1}/${d1} and ${n2}/${d2} of a whole quantity (such as ${item}, ribbon, or water). Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the total fraction in its simplest form.`
        : `Add ${n1}/${d1} + ${n2}/${d2}. Express your answer in its simplest form.`;

      visualEngineObj = {
        componentToRender: 'BAR_MODEL',
        componentData: {
          modelType: 'PART_WHOLE',
          totalLabel: 'Whole',
          whole: '1 Whole',
          wholeLayoutSize: lcm,
          topBrackets: [
            { size: sumNum, label: '?' },
            ...(lcm - sumNum > 0 ? [{ size: lcm - sumNum, label: '' }] : [])
          ],
          parts: [
            { name: 'Part 1', layoutSize: c1, displayValue: `${n1}/${d1}` },
            { name: 'Part 2', layoutSize: c2, displayValue: `${n2}/${d2}` },
            ...(lcm - sumNum > 0 ? [{ name: 'Unused', layoutSize: lcm - sumNum, displayValue: '', isShortfall: true }] : [])
          ]
        }
      };

      const eqAdd = makeFracAddEq(`${c1}/${lcm}`, `${c2}/${lcm}`, `${sumNum}/${lcm}`, answer);
      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to convert both fractions to a common denominator and add them:', expectedAnswer: `${c1}/${lcm} + ${c2}/${lcm} = ${sumNum}/${lcm}`, acceptedAnswers: eqAdd },
            { label: 'Final Answer (in simplest form):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${n1 + n2}/${d1 + d2}`, defect: 'ADDED_NUMERATORS_AND_DENOMINATORS' },
          { value: `${n1 + n2}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: formatMixed(Math.abs(c1 - c2), lcm), defect: 'SUBTRACTED_INSTEAD_OF_ADDED' }
        ]);
      }
      solutionSteps = `Step 1: Convert to common denominator ${lcm}: ${n1}/${d1} = ${c1}/${lcm}, ${n2}/${d2} = ${c2}/${lcm}.\\nStep 2: Add: ${c1}/${lcm} + ${c2}/${lcm} = ${sumNum}/${lcm}${answer !== `${sumNum}/${lcm}` ? ` = ${answer}` : ''}.`;
      hint = `Convert both fractions to equivalent fractions with a common denominator of ${lcm} first!`;

    } else if (mode === 2) {
      const bigC = Math.max(c1, c2);
      const smallC = Math.min(c1, c2);
      const bigStr = c1 >= c2 ? `${n1}/${d1}` : `${n2}/${d2}`;
      const smallStr = c1 >= c2 ? `${n2}/${d2}` : `${n1}/${d1}`;
      const diffNum = bigC - smallC;
      answer = formatMixed(diffNum, lcm);
      acceptedAnswers = [answer];
      askText = isStructure
        ? `STORY: ${names[0]} starts with ${bigStr} of a whole quantity and uses ${smallStr} of it. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask what fraction is left, in its simplest form.`
        : `Subtract ${bigStr} - ${smallStr}. Express your answer in its simplest form.`;

      visualEngineObj = {
        componentToRender: 'BAR_MODEL',
        componentData: {
          modelType: 'PART_WHOLE',
          totalLabel: 'Whole',
          whole: '1 Whole',
          wholeLayoutSize: lcm,
          topBrackets: [
            { size: bigC, label: bigStr },
            ...(lcm - bigC > 0 ? [{ size: lcm - bigC, label: '' }] : [])
          ],
          parts: [
            { name: 'Used', layoutSize: smallC, displayValue: smallStr },
            { name: 'Left', layoutSize: diffNum, displayValue: '?' },
            ...(lcm - bigC > 0 ? [{ name: 'Unused', layoutSize: lcm - bigC, displayValue: '', isShortfall: true }] : [])
          ]
        }
      };

      const eqSub = makeFracSubEq(`${bigC}/${lcm}`, `${smallC}/${lcm}`, `${diffNum}/${lcm}`, answer);
      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to convert both fractions to a common denominator and subtract:', expectedAnswer: `${bigC}/${lcm} - ${smallC}/${lcm} = ${diffNum}/${lcm}`, acceptedAnswers: eqSub },
            { label: 'Final Answer (in simplest form):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: formatMixed(bigC + smallC, lcm), defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: `${Math.abs(n1 - n2)}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: `${Math.abs(n1 - n2)}/${Math.abs(d1 - d2) || 1}`, defect: 'SUBTRACTED_DENOMINATORS' }
        ]);
      }
      solutionSteps = `Step 1: Convert to common denominator ${lcm}: ${bigStr} = ${bigC}/${lcm}, ${smallStr} = ${smallC}/${lcm}.\\nStep 2: Subtract: ${bigC}/${lcm} - ${smallC}/${lcm} = ${diffNum}/${lcm}${answer !== `${diffNum}/${lcm}` ? ` = ${answer}` : ''}.`;
      hint = `Convert both fractions to denominator ${lcm} first, then subtract the numerators!`;

    } else {
      // Missing addend: smallStr + X = sumStr
      const bigC = Math.max(c1, c2);
      const smallC = Math.min(c1, c2);
      const smallStr = c1 <= c2 ? `${n1}/${d1}` : `${n2}/${d2}`;
      const sumStr = formatMixed(bigC, lcm);
      const diffNum = bigC - smallC;
      answer = formatMixed(diffNum, lcm);
      acceptedAnswers = [answer];
      askText = isStructure
        ? `STORY: ${names[0]} has ${smallStr} of a whole amount and adds some more to reach ${sumStr}. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask what fraction was added, in its simplest form.`
        : `Find the missing fraction X in ${smallStr} + X = ${sumStr}. Express your answer in its simplest form.`;

      visualEngineObj = {
        componentToRender: 'BAR_MODEL',
        componentData: {
          modelType: 'PART_WHOLE',
          totalLabel: 'Whole',
          whole: '1 Whole',
          wholeLayoutSize: lcm,
          topBrackets: [
            { size: bigC, label: sumStr },
            ...(lcm - bigC > 0 ? [{ size: lcm - bigC, label: '' }] : [])
          ],
          parts: [
            { name: 'Start', layoutSize: smallC, displayValue: smallStr },
            { name: 'Added', layoutSize: diffNum, displayValue: '?' },
            ...(lcm - bigC > 0 ? [{ name: 'Unused', layoutSize: lcm - bigC, displayValue: '', isShortfall: true }] : [])
          ]
        }
      };

      const eqSub = makeFracSubEq(`${bigC}/${lcm}`, `${smallC}/${lcm}`, `${diffNum}/${lcm}`, answer);
      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to convert the fractions to a common denominator and subtract:', expectedAnswer: `${bigC}/${lcm} - ${smallC}/${lcm} = ${diffNum}/${lcm}`, acceptedAnswers: eqSub },
            { label: 'Final Answer (in simplest form):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: formatMixed(bigC + smallC, lcm), defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: `${Math.abs(n1 - n2)}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: `${diffNum + 1}/${lcm}`, defect: 'CARELESS_SUBTRACTION' }
        ]);
      }
      solutionSteps = `Step 1: Convert to common denominator ${lcm}: ${sumStr} = ${bigC}/${lcm}, ${smallStr} = ${smallC}/${lcm}.\\nStep 2: Subtract: ${bigC}/${lcm} - ${smallC}/${lcm} = ${diffNum}/${lcm}${answer !== `${diffNum}/${lcm}` ? ` = ${answer}` : ''}.`;
      hint = `Subtract ${smallStr} from ${sumStr} using a common denominator of ${lcm}!`;
    }

  } else if (variant === 'foundation_whole_number_subtraction') {
    const whole = getRandomInt(3, 9);
    const den = getRandomInt(3, 10);
    const num = pickProperFracForDen(den);
    const subWhole = Math.random() > 0.5 ? getRandomInt(1, whole - 2) : 0;
    const subStr = subWhole > 0 ? `${subWhole} ${num}/${den}` : `${num}/${den}`;
    const remWhole = whole - 1 - subWhole;
    const remNum = den - num;
    answer = remWhole > 0 ? `${remWhole} ${remNum}/${den}` : `${remNum}/${den}`;
    acceptedAnswers = [answer];

    askText = isStructure
      ? `STORY: ${names[0]} starts with ${whole} whole ${item} (or pizzas/cakes/liters) and uses or gives away ${subStr}. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much is left, expressed as a mixed number in its simplest form.`
      : `Calculate ${whole} - ${subStr}. Express your answer in its simplest form.`;

    const borrowedStr = `${whole - 1} ${den}/${den}`;
    const eqBorrow = [`${whole - 1} + ${den}/${den} = ${borrowedStr}`, `${whole - 1}+${den}/${den}=${borrowedStr}`, borrowedStr];
    const eqSub = makeFracSubEq(borrowedStr, subStr, answer);

    if (isStructure) {
      const steps = [
        { label: 'Write the working equation to borrow 1 whole and rewrite the starting number:', expectedAnswer: `${whole - 1} + ${den}/${den} = ${borrowedStr}`, acceptedAnswers: eqBorrow },
        { label: 'Write the working equation to subtract the fraction:', expectedAnswer: `${borrowedStr} - ${subStr} = ${answer}`, acceptedAnswers: eqSub }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'PART_WHOLE_FRACTION_SUBTRACTION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Used / Subtracted', value: subStr, displayValue: subStr },
            { name: 'Left', value: '?', displayValue: '?' }
          ],
          whole: { label: 'Starting Whole', value: whole, displayValue: String(whole), isTarget: false },
          target: { type: 'PART', label: 'Left' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: `${whole - subWhole} ${num}/${den}`, defect: 'FORGOT_TO_BORROW_FROM_WHOLE' },
        { value: `${whole - subWhole} ${remNum}/${den}`, defect: 'FORGOT_TO_DECREMENT_WHOLE' },
        { value: `${remWhole} ${num}/${den}`, defect: 'DID_NOT_SUBTRACT_NUMERATOR' }
      ]);
    }
    solutionSteps = `Step 1: Borrow 1 whole from ${whole}: ${whole} = ${whole - 1} + ${den}/${den} = ${borrowedStr}.\\nStep 2: Subtract: ${borrowedStr} - ${subStr} = ${answer}.`;
    hint = `Rewrite ${whole} as ${borrowedStr} first, then subtract ${subStr}!`;

  } else if (variant === 'foundation_simple_mixed_addition') {
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 + c2 >= lcm);

    const w1 = getRandomInt(1, 5);
    const w2 = getRandomInt(1, 5);
    const wSum = w1 + w2;
    const fSum = c1 + c2;
    const simpFrac = formatMixed(fSum, lcm);
    const cStr = `${wSum} ${simpFrac}`;
    const m1 = `${w1} ${n1}/${d1}`;
    const m2 = `${w2} ${n2}/${d2}`;
    const unknownTarget = getRandomInt(1, 3); // 1: find C (a+b=?), 2: find A (?+b=c), 3: find B (a+?=c)

    if (unknownTarget === 1) {
      answer = cStr;
      acceptedAnswers = [answer];
      askText = isStructure
        ? `STORY: ${names[0]} combines ${m1} and ${m2} of a quantity (such as ${item}, fabric, or juice). Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the total amount, expressed as a mixed number in its simplest form.`
        : `Add ${m1} + ${m2}. Express your answer as a mixed number in its simplest form.`;

      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to add the whole numbers:', expectedAnswer: `${w1} + ${w2} = ${wSum}`, acceptedAnswers: [`${w1} + ${w2} = ${wSum}`, `${w1}+${w2}=${wSum}`, `${w2} + ${w1} = ${wSum}`, `${w2}+${w1}=${wSum}`, String(wSum)] },
            { label: 'Write the working equation to add the fractions using a common denominator:', expectedAnswer: `${c1}/${lcm} + ${c2}/${lcm} = ${fSum}/${lcm}`, acceptedAnswers: makeFracAddEq(`${c1}/${lcm}`, `${c2}/${lcm}`, `${fSum}/${lcm}`, simpFrac) },
            { label: 'Final Answer (Combine and simplify):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${wSum} ${n1 + n2}/${d1 + d2}`, defect: 'ADDED_DENOMINATORS' },
          { value: `${wSum} ${n1 + n2}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: `${wSum + 1} ${simpFrac}`, defect: 'CARELESS_WHOLE_ADDITION' }
        ]);
      }
      solutionSteps = `Step 1: Add whole numbers: ${w1} + ${w2} = ${wSum}.\\nStep 2: Convert fractions to denominator ${lcm} and add: ${c1}/${lcm} + ${c2}/${lcm} = ${fSum}/${lcm}${simpFrac !== `${fSum}/${lcm}` ? ` = ${simpFrac}` : ''}.\\nStep 3: Combine: ${answer}.`;
      hint = `Add the whole numbers together first, then convert the fractions to denominator ${lcm} and add them!`;
    } else {
      const findA = unknownTarget === 2;
      const knownM = findA ? m2 : m1;
      const knownW = findA ? w2 : w1;
      const knownC = findA ? c2 : c1;
      const knownN = findA ? n2 : n1;
      const ansM = findA ? m1 : m2;
      const ansW = findA ? w1 : w2;
      const ansC = findA ? c1 : c2;

      answer = ansM;
      acceptedAnswers = [answer];
      askText = isStructure
        ? findA
          ? `STORY: ${names[0]} starts with an unknown amount of a quantity (such as ${item}, fabric, or juice), adds ${knownM} more, and ends up with ${cStr} in total. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the starting amount, expressed as a mixed number in its simplest form.`
          : `STORY: ${names[0]} starts with ${knownM} of a quantity (such as ${item}, fabric, or juice) and adds some more to reach ${cStr} in total. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much was added, expressed as a mixed number in its simplest form.`
        : findA
          ? `Find the missing mixed number: ? + ${knownM} = ${cStr}. Express your answer in its simplest form.`
          : `Find the missing mixed number: ${knownM} + ? = ${cStr}. Express your answer in its simplest form.`;

      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to subtract the whole numbers:', expectedAnswer: `${wSum} - ${knownW} = ${ansW}`, acceptedAnswers: makeSubEq(wSum, knownW, ansW) },
            { label: 'Write the working equation to subtract the fractions using a common denominator:', expectedAnswer: `${fSum}/${lcm} - ${knownC}/${lcm} = ${ansC}/${lcm}`, acceptedAnswers: makeFracSubEq(`${fSum}/${lcm}`, `${knownC}/${lcm}`, `${ansC}/${lcm}`, formatMixed(ansC, lcm)) },
            { label: 'Final Answer (Combine and simplify):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${wSum + knownW} ${formatMixed(fSum + knownC, lcm)}`, defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: `${ansW} ${formatMixed(Math.abs(fSum - knownN) || 1, lcm)}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: `${ansW + 1} ${formatMixed(ansC, lcm)}`, defect: 'CARELESS_WHOLE_SUBTRACTION' }
        ]);
      }
      solutionSteps = `Step 1: Subtract whole numbers: ${wSum} - ${knownW} = ${ansW}.\\nStep 2: Convert fractions to denominator ${lcm} and subtract: ${fSum}/${lcm} - ${knownC}/${lcm} = ${ansC}/${lcm}${formatMixed(ansC, lcm) !== `${ansC}/${lcm}` ? ` = ${formatMixed(ansC, lcm)}` : ''}.\\nStep 3: Combine: ${answer}.`;
      hint = `Subtract ${knownM} from ${cStr}: subtract the whole numbers first, then convert the fractions to denominator ${lcm} and subtract!`;
    }

  } else if (variant === 'foundation_continuous_length_part_whole') {
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 + c2 > lcm || c1 === c2);

    const mode = getRandomInt(1, 3); // 1: find Total, 2: find Remaining (Total - Cut), 3: find Used/Cut (Total - Left)
    const sumNum = c1 + c2;
    const p1Str = `${n1}/${d1}`;
    const p2Str = `${n2}/${d2}`;
    const totalStr = formatMixed(sumNum, lcm);
    const totalUnreduced = `${sumNum}/${lcm}`;

    if (mode === 1) {
      answer = totalStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} m`];
      askText = isShort
        ? `Add ${p1Str} + ${p2Str}. Express your answer in its simplest form.`
        : `STORY: ${names[0]} has two pieces of a continuous material (e.g., ribbon, rope, wire, or string) measuring ${p1Str} m and ${p2Str} m. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the total length of the two pieces in metres, expressed in its simplest form.`;

      const eqAdd = makeFracAddEq(`${c1}/${lcm}`, `${c2}/${lcm}`, totalUnreduced, answer);
      if (isStructure) {
        const steps = [
          { label: 'Write the working equation to find the total length using a common denominator:', expectedAnswer: `${c1}/${lcm} + ${c2}/${lcm} = ${totalUnreduced}`, acceptedAnswers: eqAdd },
          { label: 'Final Answer (Simplify the fraction):', expectedAnswer: answer, acceptedAnswers }
        ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'PART_WHOLE_LENGTH_ADDITION',
            correctModelType: 'PART_WHOLE',
            modelOptions: ALL_MODEL_OPTIONS,
            parts: [
              { name: 'Piece A (m)', value: p1Str, displayValue: p1Str },
              { name: 'Piece B (m)', value: p2Str, displayValue: p2Str }
            ],
            whole: { label: 'Total Length (m)', value: '?', displayValue: '?', isTarget: true },
            target: { type: 'WHOLE', label: 'Total Length (m)' },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${n1 + n2}/${d1 + d2}`, defect: 'ADDED_DENOMINATORS' },
          { value: formatMixed(Math.abs(c1 - c2), lcm), defect: 'SUBTRACTED_INSTEAD_OF_ADDED' },
          { value: `${n1 + n2}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${c1}/${lcm} + ${c2}/${lcm} = ${totalUnreduced}.\\nStep 2: Simplify: ${answer} m.`;
      hint = `Convert ${p1Str} and ${p2Str} to a common denominator of ${lcm}, then add them!`;
    } else {
      const findRemaining = mode === 2;
      const knownPartStr = findRemaining ? p1Str : p2Str;
      const knownC = findRemaining ? c1 : c2;
      const knownN = findRemaining ? n1 : n2;
      const ansPartStr = findRemaining ? p2Str : p1Str;
      const ansC = findRemaining ? c2 : c1;

      answer = ansPartStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} m`];
      askText = isShort
        ? findRemaining
          ? `Subtract ${totalStr} - ${knownPartStr}. Express your answer in its simplest form.`
          : `Find the missing fraction: ${totalStr} - ? = ${knownPartStr}. Express your answer in its simplest form.`
        : findRemaining
          ? `STORY: ${names[0]} has a piece of material (e.g., ribbon, rope, wire, or string) that is ${totalStr} m long. One piece of length ${knownPartStr} m is cut off. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the length of the remaining piece in metres, expressed in its simplest form.`
          : `STORY: ${names[0]} starts with a ${totalStr} m piece of material (e.g., ribbon, rope, wire, or string), cuts off a piece to use, and has ${knownPartStr} m left. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask for the length of the piece that was cut off in metres, expressed in its simplest form.`;

      const eqSub = makeFracSubEq(totalUnreduced, `${knownC}/${lcm}`, `${ansC}/${lcm}`, answer);
      if (isStructure) {
        const steps = [
          { label: `Write the working equation to find the ${findRemaining ? 'remaining' : 'cut-off'} length using a common denominator:`, expectedAnswer: `${totalUnreduced} - ${knownC}/${lcm} = ${ansC}/${lcm}`, acceptedAnswers: eqSub },
          { label: 'Final Answer (Simplify the fraction):', expectedAnswer: answer, acceptedAnswers }
        ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'PART_WHOLE_LENGTH_SUBTRACTION',
            correctModelType: 'PART_WHOLE',
            modelOptions: ALL_MODEL_OPTIONS,
            parts: findRemaining
              ? [
                  { name: 'Cut Off (m)', value: knownPartStr, displayValue: knownPartStr },
                  { name: 'Remaining (m)', value: '?', displayValue: '?' }
                ]
              : [
                  { name: 'Cut Off (m)', value: '?', displayValue: '?' },
                  { name: 'Remaining (m)', value: knownPartStr, displayValue: knownPartStr }
                ],
            whole: { label: 'Total Length (m)', value: totalStr, displayValue: totalStr, isTarget: false },
            target: { type: 'PART', label: findRemaining ? 'Remaining (m)' : 'Cut Off (m)' },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: formatMixed(sumNum + knownC, lcm), defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: `${Math.abs(sumNum - knownN)}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATOR' },
          { value: knownPartStr, defect: 'REPEATED_GIVEN_PART' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${totalUnreduced} - ${knownC}/${lcm} = ${ansC}/${lcm}.\\nStep 2: Simplify: ${answer} m.`;
      hint = `Subtract ${knownPartStr} from ${totalStr} using a common denominator of ${lcm}!`;
    }

  } else {
    // foundation_mass_volume_consumption
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 <= c2);

    const wTotal = getRandomInt(3, 6);
    const wConsumed = getRandomInt(1, wTotal - 1);
    const wLeft = wTotal - wConsumed;
    const diffC = c1 - c2;
    const totalStr = `${wTotal} ${n1}/${d1}`;
    const consumedStr = `${wConsumed} ${n2}/${d2}`;
    const leftUnreduced = `${wLeft} ${diffC}/${lcm}`;
    const leftSimp = `${wLeft} ${formatMixed(diffC, lcm)}`;
    const unit = Math.random() > 0.5 ? 'L' : 'kg';
    const cTotalStr = `${wTotal} ${c1}/${lcm}`;
    const cConsumedStr = `${wConsumed} ${c2}/${lcm}`;
    const cLeftStr = `${wLeft} ${diffC}/${lcm}`;
    const mode = getRandomInt(1, 3); // 1: find Left (Total - Used), 2: find Used (Total - Left), 3: find Total (Used + Left)

    if (mode === 1 || mode === 2) {
      const findLeft = mode === 1;
      const knownStr = findLeft ? consumedStr : leftSimp;
      const knownCStr = findLeft ? cConsumedStr : cLeftStr;
      const knownN = findLeft ? n2 : (diffC % lcm);
      const ansStr = findLeft ? leftSimp : consumedStr;
      const ansUnreduced = findLeft ? leftUnreduced : cConsumedStr;
      const ansW = findLeft ? wLeft : wConsumed;
      const ansDiffC = findLeft ? diffC : c2;

      answer = ansStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];
      askText = isShort
        ? findLeft
          ? `Subtract ${totalStr} - ${consumedStr}. Express your answer in its simplest form.`
          : `Find the missing mixed number: ${totalStr} - ? = ${leftSimp}. Express your answer in its simplest form.`
        : findLeft
          ? `STORY: A container holds ${totalStr} ${unit} of a liquid or ingredient. ${names[0]} uses ${consumedStr} ${unit}. Invent a creative, varied Primary 4 story fitting ${unit} (e.g., juice, milk, water, flour, sugar, or rice). Do NOT mention "bar model" in questionText.\n\nCRITICAL INSTRUCTION: Ask how much is left in ${unit}, expressed in its simplest form.`
          : `STORY: A container starts with ${totalStr} ${unit} of a liquid or ingredient. After ${names[0]} uses some of it, ${leftSimp} ${unit} is left. Invent a creative, varied Primary 4 story fitting ${unit} (e.g., juice, milk, water, flour, sugar, or rice). Do NOT mention "bar model" in questionText.\n\nCRITICAL INSTRUCTION: Ask how much was used in ${unit}, expressed in its simplest form.`;

      const eqSub = makeFracSubEq(cTotalStr, knownCStr, ansUnreduced, answer);
      if (isStructure) {
        const steps = [
          { label: `Write the working equation to find the amount ${findLeft ? 'left' : 'used'} using a common denominator:`, expectedAnswer: `${cTotalStr} - ${knownCStr} = ${ansUnreduced}`, acceptedAnswers: eqSub },
          { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
        ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'PART_WHOLE_CONSUMPTION',
            correctModelType: 'PART_WHOLE',
            modelOptions: ALL_MODEL_OPTIONS,
            parts: findLeft
              ? [
                  { name: `Used (${unit})`, value: consumedStr, displayValue: consumedStr },
                  { name: `Left (${unit})`, value: '?', displayValue: '?' }
                ]
              : [
                  { name: `Used (${unit})`, value: '?', displayValue: '?' },
                  { name: `Left (${unit})`, value: leftSimp, displayValue: leftSimp }
                ],
            whole: { label: `Total (${unit})`, value: totalStr, displayValue: totalStr, isTarget: false },
            target: { type: 'PART', label: findLeft ? `Left (${unit})` : `Used (${unit})` },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${wTotal + (findLeft ? wConsumed : wLeft)} ${formatMixed(c1 + (findLeft ? c2 : diffC), lcm)}`, defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: `${ansW} ${formatMixed(Math.abs(n1 - knownN) || 1, lcm)}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: `${ansW + 1} ${formatMixed(ansDiffC, lcm)}`, defect: 'CARELESS_WHOLE_SUBTRACTION' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${cTotalStr} - ${knownCStr} = ${ansUnreduced}.\\nStep 2: Simplify: ${answer} ${unit}.`;
      hint = `Convert both fractions to denominator ${lcm} first, then subtract the whole numbers and fractions!`;
    } else {
      // mode === 3: find Total (Used + Left)
      answer = totalStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];
      askText = isShort
        ? `Find the missing mixed number: ? - ${consumedStr} = ${leftSimp}. Express your answer in its simplest form.`
        : `STORY: ${names[0]} uses ${consumedStr} ${unit} of a liquid or ingredient from a container and has ${leftSimp} ${unit} left. Invent a creative, varied Primary 4 story fitting ${unit} (e.g., juice, milk, water, flour, sugar, or rice). Do NOT mention "bar model" in questionText.\n\nCRITICAL INSTRUCTION: Ask how much was in the container at first in ${unit}, expressed in its simplest form.`;

      const eqAdd = makeFracAddEq(cConsumedStr, cLeftStr, cTotalStr, answer);
      if (isStructure) {
        const steps = [
          { label: 'Write the working equation to find the original total using a common denominator:', expectedAnswer: `${cConsumedStr} + ${cLeftStr} = ${cTotalStr}`, acceptedAnswers: eqAdd },
          { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
        ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'PART_WHOLE_CONSUMPTION_TOTAL',
            correctModelType: 'PART_WHOLE',
            modelOptions: ALL_MODEL_OPTIONS,
            parts: [
              { name: `Used (${unit})`, value: consumedStr, displayValue: consumedStr },
              { name: `Left (${unit})`, value: leftSimp, displayValue: leftSimp }
            ],
            whole: { label: `Total (${unit})`, value: '?', displayValue: '?', isTarget: true },
            target: { type: 'WHOLE', label: `Total (${unit})` },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${Math.abs(wConsumed - wLeft) || 1} ${formatMixed(Math.abs(c2 - diffC) || 1, lcm)}`, defect: 'SUBTRACTED_INSTEAD_OF_ADDED' },
          { value: `${wTotal + 1} ${formatMixed(c1, lcm)}`, defect: 'CARELESS_WHOLE_ADDITION' },
          { value: `${wTotal} ${formatMixed(c2 + 1, lcm)}`, defect: 'CARELESS_FRACTION_ADDITION' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${cConsumedStr} + ${cLeftStr} = ${cTotalStr}.\\nStep 2: Simplify: ${answer} ${unit}.`;
      hint = `Add ${consumedStr} and ${leftSimp} together using a common denominator of ${lcm}!`;
    }
  }

  return buildPromptPayload({
    difficulty,
    isMCQ,
    isShort,
    isStructure,
    getFormatInstructions,
    askText,
    answer,
    acceptedAnswers,
    mcqData,
    solutionSteps,
    hint,
    visualEngineObj,
    inputRequirementObj,
    variantKey: variant
  });
};
