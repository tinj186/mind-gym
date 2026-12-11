import { getRandomNames, getPackingAndShoppingItems } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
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

export const standardLogic = (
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
  const variant = activeVariant === 'standard_default' ? 'standard_mixed_subtraction_regrouping' : activeVariant;
  const names = getRandomNames(2);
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

  if (variant === 'standard_mixed_subtraction_regrouping') {
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 >= c2); // Forces borrowing!

    const w1 = getRandomInt(3, 7);
    const w2 = getRandomInt(1, w1 - 2);
    const m1 = `${w1} ${n1}/${d1}`;
    const m2 = `${w2} ${n2}/${d2}`;
    const c1Mixed = `${w1} ${c1}/${lcm}`;
    const borrowedNum = lcm + c1;
    const borrowedMixed = `${w1 - 1} ${borrowedNum}/${lcm}`;
    const c2Mixed = `${w2} ${c2}/${lcm}`;
    const diffW = w1 - 1 - w2;
    const diffNum = borrowedNum - c2;
    const unreducedAns = diffW > 0 ? `${diffW} ${diffNum}/${lcm}` : `${diffNum}/${lcm}`;
    const cStr = formatMixed(diffW * lcm + diffNum, lcm);
    const c3Mixed = diffW > 0 ? `${diffW} ${diffNum}/${lcm}` : `${diffNum}/${lcm}`;
    const mode = getRandomInt(1, 3); // 1: A - B = ? (find C), 2: A - ? = C (find B), 3: ? - B = C (find A)

    if (mode === 1 || mode === 2) {
      const findC = mode === 1;
      const subStr = findC ? m2 : cStr;
      const subCMixed = findC ? c2Mixed : c3Mixed;
      const ansStr = findC ? cStr : m2;
      const ansUnreduced = findC ? unreducedAns : c2Mixed;

      answer = ansStr;
      acceptedAnswers = [answer];
      askText = isStructure
        ? findC
          ? `STORY: ${names[0]} has ${m1} of a quantity (e.g., flour, ribbon, water, or ${item}) and uses ${m2} of it. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much is left, expressed in its simplest form.`
          : `STORY: ${names[0]} starts with ${m1} of a quantity (e.g., flour, ribbon, water, or ${item}), uses some of it, and has ${cStr} left. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much was used, expressed in its simplest form.`
        : findC
          ? `Subtract ${m1} - ${m2}. Express your answer in its simplest form.`
          : `Find the missing mixed number: ${m1} - ? = ${cStr}. Express your answer in its simplest form.`;

      visualEngineObj = {
        componentToRender: 'BAR_MODEL',
        componentData: {
          modelType: 'PART_WHOLE',
          totalLabel: 'Whole',
          whole: m1,
          wholeLayoutSize: w1 * lcm + c1,
          parts: findC
            ? [
                { name: 'Used', layoutSize: w2 * lcm + c2, displayValue: m2 },
                { name: 'Left', layoutSize: diffW * lcm + diffNum, displayValue: '?' }
              ]
            : [
                { name: 'Used', layoutSize: w2 * lcm + c2, displayValue: '?' },
                { name: 'Left', layoutSize: diffW * lcm + diffNum, displayValue: cStr }
              ]
        }
      };

      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Convert the starting mixed number to a common denominator:', expectedAnswer: c1Mixed, acceptedAnswers: [c1Mixed] },
            { label: 'Borrow 1 whole and rewrite it with an improper numerator:', expectedAnswer: borrowedMixed, acceptedAnswers: [borrowedMixed] },
            { label: 'Write the working equation to subtract:', expectedAnswer: `${borrowedMixed} - ${subCMixed} = ${ansUnreduced}`, acceptedAnswers: makeFracSubEq(borrowedMixed, subCMixed, ansUnreduced, answer) }
          ]
        };
      } else if (isMCQ) {
        const subW = findC ? w2 : diffW;
        const subFracC = findC ? c2 : diffNum;
        const ansW = findC ? diffW : w2;
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${w1 - subW} ${formatMixed(Math.abs(subFracC - c1) || 1, lcm)}`, defect: 'REVERSED_FRACTION_SUBTRACTION' },
          { value: `${w1 - subW} ${formatMixed(borrowedNum - subFracC, lcm)}`, defect: 'FORGOT_TO_DECREMENT_WHOLE_AFTER_BORROW' },
          { value: `${w1 + subW} ${formatMixed(c1 + subFracC, lcm)}`, defect: 'ADDED_INSTEAD_OF_SUBTRACTED' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${m1} = ${c1Mixed}, ${subStr} = ${subCMixed}.\\nStep 2: Borrow 1 whole: ${c1Mixed} = ${borrowedMixed}.\\nStep 3: Subtract: ${borrowedMixed} - ${subCMixed} = ${ansUnreduced}${answer !== ansUnreduced ? ` = ${answer}` : ''}.`;
      hint = `Convert both fractions to denominator ${lcm} first. Borrow 1 whole from ${w1} before subtracting!`;
    } else {
      // mode === 3: ? - B = C (find A = B + C with regrouping)
      answer = m1;
      acceptedAnswers = [answer];
      askText = isStructure
        ? `STORY: ${names[0]} uses ${m2} of a quantity (e.g., flour, ribbon, water, or ${item}) and has ${cStr} left. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much there was at first, expressed in its simplest form.`
        : `Find the missing mixed number: ? - ${m2} = ${cStr}. Express your answer in its simplest form.`;

      visualEngineObj = {
        componentToRender: 'BAR_MODEL',
        componentData: {
          modelType: 'PART_WHOLE',
          totalLabel: 'Whole',
          whole: '?',
          wholeLayoutSize: w1 * lcm + c1,
          parts: [
            { name: 'Used', layoutSize: w2 * lcm + c2, displayValue: m2 },
            { name: 'Left', layoutSize: diffW * lcm + diffNum, displayValue: cStr }
          ]
        }
      };

      if (isStructure) {
        inputRequirementObj = {
          inputType: 'MULTI_STEP_INPUT',
          steps: [
            { label: 'Write the working equation to add both mixed numbers using a common denominator:', expectedAnswer: `${c2Mixed} + ${c3Mixed} = ${borrowedMixed}`, acceptedAnswers: makeFracAddEq(c2Mixed, c3Mixed, borrowedMixed, m1) },
            { label: 'Final Answer (Regroup the improper fraction and simplify):', expectedAnswer: answer, acceptedAnswers }
          ]
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${w2 + diffW} ${formatMixed(c2 + diffNum, lcm)}`, defect: 'CARELESS_MIXED_ADDITION' },
          { value: `${w1 - 1} ${formatMixed(c1, lcm)}`, defect: 'FORGOT_CARRY_FROM_FRACTIONS' },
          { value: formatMixed(Math.abs((w2 * lcm + c2) - (diffW * lcm + diffNum)) || lcm, lcm), defect: 'SUBTRACTED_INSTEAD_OF_ADDED' }
        ]);
      }
      solutionSteps = `Step 1: Add using denominator ${lcm}: ${c2Mixed} + ${c3Mixed} = ${borrowedMixed}.\\nStep 2: Regroup ${borrowedNum}/${lcm} into 1 ${c1}/${lcm} and simplify: ${answer}.`;
      hint = `Add ${m2} and ${cStr} using a common denominator of ${lcm}, then regroup the improper fraction into a whole!`;
    }

  } else if (variant === 'standard_comparative_more_less') {
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 === c2);

    const wA = getRandomInt(2, 5);
    const isMore = Math.random() > 0.4;
    const mode = getRandomInt(1, 3); // 1: find Total (A + B), 2: find B, 3: find Difference (|A - B|)
    const aStr = `${wA} ${n1}/${d1}`;
    const offsetStr = `${n2}/${d2}`;
    const unit = Math.random() > 0.5 ? 'kg' : 'L';

    const aTotalNum = wA * lcm + c1;
    const bTotalNum = isMore ? aTotalNum + c2 : aTotalNum - c2;
    const bStr = formatMixed(bTotalNum, lcm);
    const bUnreduced = formatUnreducedMixed(bTotalNum, lcm);
    const grandTotalNum = aTotalNum + bTotalNum;
    const grandStr = formatMixed(grandTotalNum, lcm);

    const aC = `${wA} ${c1}/${lcm}`;
    const bC = formatUnreducedMixed(bTotalNum, lcm);
    const offC = `${c2}/${lcm}`;
    const eqStep1 = isMore
      ? makeFracAddEq(aC, offC, bUnreduced, bStr)
      : makeFracSubEq(aC, offC, bUnreduced, bStr);

    if (mode === 1 || mode === 2) {
      const findTotal = mode === 1;
      answer = findTotal ? grandStr : bStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];

      askText = isShort
        ? `A = ${aStr}. B is ${offsetStr} ${isMore ? 'more' : 'less'} than A. ${findTotal ? 'Find A + B' : 'Find B'} in its simplest form.`
        : `STORY: ${names[0]} has ${aStr} ${unit} of an item (such as flour, juice, or ${item}). ${names[1]} has ${offsetStr} ${unit} ${isMore ? 'more' : 'less'} than ${names[0]}. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask ${findTotal ? `for the total amount they have altogether in ${unit}` : `how much ${names[1]} has in ${unit}`}, expressed in its simplest form.`;

      if (isStructure) {
        const steps = findTotal
          ? [
              { label: `Write the working equation to find ${names[1]}'s amount:`, expectedAnswer: `${aC} ${isMore ? '+' : '-'} ${offC} = ${bStr}`, acceptedAnswers: eqStep1 },
              { label: 'Write the working equation to find the total amount:', expectedAnswer: `${aC} + ${bStr} = ${grandStr}`, acceptedAnswers: makeFracAddEq(aC, bStr, grandStr, formatUnreducedMixed(grandTotalNum, lcm)) }
            ]
          : [
              { label: `Write the working equation to find ${names[1]}'s amount using a common denominator:`, expectedAnswer: `${aC} ${isMore ? '+' : '-'} ${offC} = ${bUnreduced}`, acceptedAnswers: eqStep1 },
              { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
            ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'COMPARISON_FRACTIONAL_OFFSET',
            correctModelType: 'COMPARISON',
            modelOptions: ALL_MODEL_OPTIONS,
            entities: isMore
              ? [
                  { id: 'A', name: names[0], value: aStr, displayValue: aStr, relation: 'BASE' },
                  { id: 'B', name: names[1], value: '?', displayValue: '?', relativeTo: names[0], relation: 'MORE', difference: offsetStr }
                ]
              : [
                  { id: 'A', name: names[0], value: aStr, displayValue: aStr, relation: 'BASE', difference: offsetStr },
                  { id: 'B', name: names[1], value: '?', displayValue: '?', relativeTo: names[0], relation: 'FEWER' }
                ],
            target: { type: findTotal ? 'TOTAL' : 'ENTITY', label: findTotal ? `Total (${unit})` : names[1] },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: findTotal ? bStr : grandStr, defect: findTotal ? 'STOPPED_AT_SECOND_ENTITY' : 'FOUND_TOTAL_INSTEAD' },
          { value: formatMixed(isMore ? aTotalNum - c2 : aTotalNum + c2, lcm), defect: 'USED_OPPOSITE_OPERATION' },
          { value: formatMixed(findTotal ? grandTotalNum + c2 : bTotalNum + c1, lcm), defect: 'CARELESS_FRACTION_ADDITION' }
        ]);
      }
      solutionSteps = `Step 1: ${names[1]} = ${aC} ${isMore ? '+' : '-'} ${offC} = ${bStr}.${findTotal ? `\\nStep 2: Total = ${aC} + ${bStr} = ${grandStr} ${unit}.` : ''}`;
      hint = `Convert to denominator ${lcm} to find ${names[1]}'s amount first${findTotal ? ', then add both amounts together' : ''}!`;
    } else {
      // mode === 3: Given A and B, find Difference
      answer = offsetStr;
      acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];
      const bigC = isMore ? bC : aC;
      const smallC = isMore ? aC : bC;

      askText = isShort
        ? `A = ${aStr} and B = ${bStr}. Find the difference between A and B in its simplest form.`
        : `STORY: ${names[0]} has ${aStr} ${unit} of an item (such as flour, juice, or ${item}) and ${names[1]} has ${bStr} ${unit}. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how much ${isMore ? `more ${names[1]} has than ${names[0]}` : `more ${names[0]} has than ${names[1]}`} in ${unit}, expressed in its simplest form.`;

      if (isStructure) {
        const steps = [
          { label: 'Write the working equation to find the difference using a common denominator:', expectedAnswer: `${bigC} - ${smallC} = ${offC}`, acceptedAnswers: makeFracSubEq(bigC, smallC, offC, answer) },
          { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
        ];
        inputRequirementObj = {
          inputType: 'INTERACTIVE_BAR_BUILDER',
          steps,
          barBuilderConfig: {
            problemType: 'COMPARISON_FRACTIONAL_DIFFERENCE',
            correctModelType: 'COMPARISON',
            modelOptions: ALL_MODEL_OPTIONS,
            entities: isMore
              ? [
                  { id: 'A', name: names[0], value: aStr, displayValue: aStr, relation: 'BASE' },
                  { id: 'B', name: names[1], value: bStr, displayValue: bStr, relativeTo: names[0], relation: 'MORE', difference: '?' }
                ]
              : [
                  { id: 'A', name: names[0], value: aStr, displayValue: aStr, relation: 'BASE', difference: '?' },
                  { id: 'B', name: names[1], value: bStr, displayValue: bStr, relativeTo: names[0], relation: 'FEWER' }
                ],
            target: { type: 'DIFFERENCE', label: `Difference (${unit})` },
            steps
          }
        };
      } else if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: grandStr, defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: formatMixed(Math.abs(n1 - n2) || 1, lcm), defect: 'FORGOT_TO_SCALE_NUMERATORS' },
          { value: formatMixed(c2 + 1, lcm), defect: 'CARELESS_SUBTRACTION' }
        ]);
      }
      solutionSteps = `Step 1: Convert to denominator ${lcm}: ${bigC} - ${smallC} = ${offC}${answer !== offC ? ` = ${answer}` : ''} ${unit}.`;
      hint = `Convert both amounts to a common denominator of ${lcm}, then subtract the smaller amount from the larger amount!`;
    }

  } else if (variant === 'standard_three_term_sequential') {
    const addFirst = Math.random() > 0.5;
    let d1, d2, lcm, n1, n2, n3, c1, c2, c3;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(lcm);
      n2 = pickProperFracForDen(d1);
      n3 = pickProperFracForDen(d2);
      c1 = n1;
      c2 = n2 * (lcm / d1);
      c3 = n3 * (lcm / d2);
    } while (
      addFirst
        ? (c1 + c2 <= c3 || c1 + c2 >= lcm * 2)
        : (c1 <= c2 || c1 - c2 + c3 >= lcm * 2)
    );

    const startStr = `${n1}/${lcm}`;
    const secondStr = `${n2}/${d1}`;
    const thirdStr = `${n3}/${d2}`;
    const midNum = addFirst ? c1 + c2 : c1 - c2;
    const endNum = addFirst ? midNum - c3 : midNum + c3;
    const midUnreduced = `${midNum}/${lcm}`;
    const midMixed = formatMixed(midNum, lcm);
    const endUnreduced = `${endNum}/${lcm}`;
    answer = formatMixed(endNum, lcm);
    acceptedAnswers = [answer];

    askText = isStructure
      ? addFirst
        ? `STORY: ${names[0]} starts with ${startStr} kg of an ingredient, gets another ${secondStr} kg, and then uses ${thirdStr} kg. Invent a creative, varied Primary 4 baking, cooking, or craft story.\n\nCRITICAL INSTRUCTION: Ask how many kg are left, expressed in its simplest form.`
        : `STORY: ${names[0]} starts with ${startStr} kg of an ingredient, uses ${secondStr} kg, and then gets another ${thirdStr} kg. Invent a creative, varied Primary 4 baking, cooking, or craft story.\n\nCRITICAL INSTRUCTION: Ask how many kg there are at the end, expressed in its simplest form.`
      : addFirst
        ? `Calculate ${startStr} + ${secondStr} - ${thirdStr}. Express your answer in its simplest form.`
        : `Calculate ${startStr} - ${secondStr} + ${thirdStr}. Express your answer in its simplest form.`;

    if (isStructure) {
      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: addFirst
          ? [
              { label: 'Write the working equation to find the total after adding (using a common denominator):', expectedAnswer: `${c1}/${lcm} + ${c2}/${lcm} = ${midUnreduced}`, acceptedAnswers: makeFracAddEq(`${c1}/${lcm}`, `${c2}/${lcm}`, midUnreduced, midMixed) },
              { label: 'Write the working equation to subtract the amount used:', expectedAnswer: `${midUnreduced} - ${c3}/${lcm} = ${endUnreduced}`, acceptedAnswers: [...makeFracSubEq(midUnreduced, `${c3}/${lcm}`, endUnreduced, answer), ...makeFracSubEq(midMixed, `${c3}/${lcm}`, endUnreduced, answer)] },
              { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
            ]
          : [
              { label: 'Write the working equation to subtract the amount used (using a common denominator):', expectedAnswer: `${c1}/${lcm} - ${c2}/${lcm} = ${midUnreduced}`, acceptedAnswers: makeFracSubEq(`${c1}/${lcm}`, `${c2}/${lcm}`, midUnreduced, midMixed) },
              { label: 'Write the working equation to add the amount received:', expectedAnswer: `${midUnreduced} + ${c3}/${lcm} = ${endUnreduced}`, acceptedAnswers: makeFracAddEq(midUnreduced, `${c3}/${lcm}`, endUnreduced, answer) },
              { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
            ]
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: formatMixed(addFirst ? midNum + c3 : Math.abs(midNum - c3) || 1, lcm), defect: addFirst ? 'ADDED_THIRD_TERM_INSTEAD' : 'SUBTRACTED_THIRD_TERM_INSTEAD' },
        { value: midMixed, defect: 'STOPPED_AFTER_FIRST_STEP' },
        { value: `${Math.abs(addFirst ? n1 + n2 - n3 : n1 - n2 + n3) || 1}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' }
      ]);
    }
    solutionSteps = addFirst
      ? `Step 1: Add using denominator ${lcm}: ${c1}/${lcm} + ${c2}/${lcm} = ${midUnreduced}.\\nStep 2: Subtract: ${midUnreduced} - ${c3}/${lcm} = ${endUnreduced}${answer !== endUnreduced ? ` = ${answer}` : ''}.`
      : `Step 1: Subtract using denominator ${lcm}: ${c1}/${lcm} - ${c2}/${lcm} = ${midUnreduced}.\\nStep 2: Add: ${midUnreduced} + ${c3}/${lcm} = ${endUnreduced}${answer !== endUnreduced ? ` = ${answer}` : ''}.`;
    hint = `Convert all fractions to a common denominator of ${lcm} first, then ${addFirst ? 'add and subtract' : 'subtract and add'} from left to right!`;

  } else if (variant === 'standard_target_shortfall') {
    let d1, d2, lcm, n1, n2, c1, c2;
    [d1, d2] = pickDenomPair();
    lcm = getLCM(d1, d2);
    n1 = pickProperFracForDen(d1);
    n2 = pickProperFracForDen(d2);
    c1 = n1 * (lcm / d1);
    c2 = n2 * (lcm / d2);

    const w1 = getRandomInt(1, 3);
    const w2 = getRandomInt(1, 3);
    const sumNum = (w1 + w2) * lcm + c1 + c2;
    const targetWhole = Math.ceil(sumNum / lcm) + getRandomInt(1, 2);
    const shortfallNum = targetWhole * lcm - sumNum;

    const p1Str = `${w1} ${n1}/${d1}`;
    const p2Str = `${w2} ${n2}/${d2}`;
    const haveStr = formatMixed(sumNum, lcm);
    const haveUnreduced = formatUnreducedMixed(sumNum, lcm);
    answer = formatMixed(shortfallNum, lcm);
    const unit = Math.random() > 0.5 ? 'kg' : 'm';
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];

    askText = isShort
      ? `Add ${p1Str} and ${p2Str}, then subtract the sum from ${targetWhole}. Express your answer in its simplest form.`
      : `STORY: ${names[0]} needs ${targetWhole} ${unit} of a material or ingredient. ${names[0]} currently has ${p1Str} ${unit} and ${p2Str} ${unit}. Invent a creative, varied Primary 4 story fitting ${unit}.\n\nCRITICAL INSTRUCTION: Ask how much more is needed to reach ${targetWhole} ${unit}, expressed in its simplest form.`;

    const p1C = `${w1} ${c1}/${lcm}`;
    const p2C = `${w2} ${c2}/${lcm}`;
    if (isStructure) {
      const steps = [
        { label: 'Write the working equation to find the total amount already available:', expectedAnswer: `${p1C} + ${p2C} = ${haveStr}`, acceptedAnswers: makeFracAddEq(p1C, p2C, haveStr, haveUnreduced) },
        { label: 'Write the working equation to find the shortfall needed to reach the target:', expectedAnswer: `${targetWhole} - ${haveStr} = ${answer}`, acceptedAnswers: makeFracSubEq(String(targetWhole), haveStr, answer, formatUnreducedMixed(shortfallNum, lcm)) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'PART_WHOLE_TARGET_SHORTFALL',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Piece A', value: p1Str, displayValue: p1Str },
            { name: 'Piece B', value: p2Str, displayValue: p2Str },
            { name: 'Still Needed', value: '?', displayValue: '?', isShortfall: true }
          ],
          whole: { label: `Target (${unit})`, value: targetWhole, displayValue: String(targetWhole), isTarget: false },
          target: { type: 'PART', label: 'Still Needed' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: haveStr, defect: 'STOPPED_AT_COMBINED_AMOUNT' },
        { value: formatMixed(shortfallNum + lcm, lcm), defect: 'FORGOT_TO_BORROW_FROM_TARGET' },
        { value: formatMixed(Math.abs(targetWhole * lcm - (w1 * lcm + c1)), lcm), defect: 'FORGOT_SECOND_PIECE' }
      ]);
    }
    solutionSteps = `Step 1: Combined amount = ${p1C} + ${p2C} = ${haveStr}.\\nStep 2: Shortfall = ${targetWhole} - ${haveStr} = ${answer} ${unit}.`;
    hint = `Add ${p1Str} and ${p2Str} together first, then subtract from ${targetWhole}!`;

  } else {
    // standard_fraction_of_whole_spending
    let d1, d2, lcm, n1, n2, c1, c2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      n1 = pickProperFracForDen(d1);
      n2 = pickProperFracForDen(d2);
      c1 = n1 * (lcm / d1);
      c2 = n2 * (lcm / d2);
    } while (c1 + c2 >= lcm);

    const f1Str = `${n1}/${d1}`;
    const f2Str = `${n2}/${d2}`;
    const spentNum = c1 + c2;
    const leftNum = lcm - spentNum;
    const spentUnreduced = `${spentNum}/${lcm}`;
    const leftUnreduced = `${leftNum}/${lcm}`;
    answer = formatMixed(leftNum, lcm);
    acceptedAnswers = [answer];

    askText = isShort
      ? `Add ${f1Str} and ${f2Str}, then subtract the sum from 1 whole. Express your answer in its simplest form.`
      : `STORY: ${names[0]} uses ${f1Str} of a whole budget, time, or quantity on Category 1 and ${f2Str} of it on Category 2. Invent a creative, varied Primary 4 story replacing Category 1 and Category 2 with realistic activities or expenses.\n\nCRITICAL INSTRUCTION: Ask what fraction is left, expressed in its simplest form.`;

    if (isStructure) {
      const steps = [
        { label: 'Write the working equation to find the total fraction used (with a common denominator):', expectedAnswer: `${c1}/${lcm} + ${c2}/${lcm} = ${spentUnreduced}`, acceptedAnswers: makeFracAddEq(`${c1}/${lcm}`, `${c2}/${lcm}`, spentUnreduced, formatMixed(spentNum, lcm)) },
        { label: 'Write the working equation to find the remaining fraction (subtract from 1 whole):', expectedAnswer: `${lcm}/${lcm} - ${spentUnreduced} = ${answer}`, acceptedAnswers: [...makeFracSubEq(`${lcm}/${lcm}`, spentUnreduced, answer, leftUnreduced), ...makeFracSubEq('1', spentUnreduced, answer, leftUnreduced)] }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'PART_WHOLE_FRACTION_OF_ONE',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Category 1', value: f1Str, displayValue: f1Str },
            { name: 'Category 2', value: f2Str, displayValue: f2Str },
            { name: 'Left', value: '?', displayValue: '?' }
          ],
          whole: { label: '1 Whole', value: 1, displayValue: '1 Whole', isTarget: false },
          target: { type: 'PART', label: 'Left' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: formatMixed(spentNum, lcm), defect: 'FOUND_SPENT_FRACTION_INSTEAD' },
        { value: `${lcm - (n1 + n2)}/${lcm}`, defect: 'FORGOT_TO_SCALE_NUMERATORS' },
        { value: `${Math.abs(d1 + d2 - n1 - n2)}/${d1 + d2}`, defect: 'ADDED_DENOMINATORS' }
      ]);
    }
    solutionSteps = `Step 1: Total used = ${c1}/${lcm} + ${c2}/${lcm} = ${spentUnreduced}.\\nStep 2: Remaining = ${lcm}/${lcm} - ${spentUnreduced} = ${leftUnreduced}${answer !== leftUnreduced ? ` = ${answer}` : ''}.`;
    hint = `Add ${f1Str} and ${f2Str} using a common denominator of ${lcm}, then subtract from 1 whole (${lcm}/${lcm})!`;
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
