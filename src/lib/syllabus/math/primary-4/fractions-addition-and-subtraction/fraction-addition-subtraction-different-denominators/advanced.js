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

export const advancedLogic = (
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
  const variant = activeVariant === 'advanced_default' ? 'advanced_multi_tiered_comparison' : activeVariant;
  const names = getRandomNames(3);
  const items = getPackingAndShoppingItems(1);
  const item = items[0].item;

  let askText = '';
  let answer = '';
  let acceptedAnswers = [];
  let mcqData = null;
  let solutionSteps = '';
  let hint = '';
  const visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
  let inputRequirementObj = null;

  if (variant === 'advanced_multi_tiered_comparison') {
    let d1, d2, lcm, nA, nOff1, nOff2, cA, cOff1, cOff2;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      nA = pickProperFracForDen(d1);
      nOff1 = pickProperFracForDen(d2);
      nOff2 = pickProperFracForDen(d2);
      cA = nA * (lcm / d1);
      cOff1 = nOff1 * (lcm / d2);
      cOff2 = nOff2 * (lcm / d2);
    } while (cOff1 === cOff2);

    const wA = getRandomInt(2, 4);
    const aNum = wA * lcm + cA;
    const bMore = Math.random() > 0.35;
    const cMore = Math.random() > 0.65;
    const bNum = bMore ? aNum + cOff1 : aNum - cOff1;
    const cNum = cMore ? bNum + cOff2 : bNum - cOff2;
    const findTotal = Math.random() > 0.55;
    const totalNum = aNum + bNum + cNum;

    const aStr = `${wA} ${nA}/${d1}`;
    const off1Str = `${nOff1}/${d2}`;
    const off2Str = `${nOff2}/${d2}`;
    const bStr = formatMixed(bNum, lcm);
    const cStr = formatMixed(cNum, lcm);
    const totalStr = formatMixed(totalNum, lcm);
    const unit = Math.random() > 0.5 ? 'kg' : 'L';

    answer = findTotal ? totalStr : cStr;
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} ${unit}`];

    askText = isShort
      ? `A = ${aStr}. B is ${off1Str} ${bMore ? 'more' : 'less'} than A. C is ${off2Str} ${cMore ? 'more' : 'less'} than B. ${findTotal ? 'Find A + B + C' : 'Find C'} in its simplest form.`
      : `STORY: ${names[0]} has ${aStr} ${unit} of an item. ${names[1]} has ${off1Str} ${unit} ${bMore ? 'more' : 'less'} than ${names[0]}. ${names[2]} has ${off2Str} ${unit} ${cMore ? 'more' : 'less'} than ${names[1]}. Invent a creative, varied Primary 4 story fitting ${unit}.\n\nCRITICAL INSTRUCTION: Ask ${findTotal ? `for the total amount all three have altogether in ${unit}` : `how much ${names[2]} has in ${unit}`}, expressed in its simplest form.`;

    const aC = formatUnreducedMixed(aNum, lcm);
    const bC = formatUnreducedMixed(bNum, lcm);
    const c1Str = `${cOff1}/${lcm}`;
    const c2Str = `${cOff2}/${lcm}`;

    if (isStructure) {
      const steps = [
        {
          label: `Write the working equation to find ${names[1]}'s amount:`,
          expectedAnswer: `${aC} ${bMore ? '+' : '-'} ${c1Str} = ${bStr}`,
          acceptedAnswers: bMore ? makeFracAddEq(aC, c1Str, bStr, bC) : makeFracSubEq(aC, c1Str, bStr, bC)
        },
        {
          label: `Write the working equation to find ${names[2]}'s amount:`,
          expectedAnswer: `${bStr} ${cMore ? '+' : '-'} ${c2Str} = ${cStr}`,
          acceptedAnswers: cMore ? makeFracAddEq(bStr, c2Str, cStr, formatUnreducedMixed(cNum, lcm)) : makeFracSubEq(bStr, c2Str, cStr, formatUnreducedMixed(cNum, lcm))
        }
      ];
      if (findTotal) {
        steps.push({
          label: 'Write the working equation to find the total amount for all three:',
          expectedAnswer: `${aC} + ${bStr} + ${cStr} = ${totalStr}`,
          acceptedAnswers: [`${aC} + ${bStr} + ${cStr} = ${totalStr}`, `${aC}+${bStr}+${cStr}=${totalStr}`, totalStr]
        });
      }
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'COMPARISON_THREE_ENTITIES',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: names[0], value: aStr, displayValue: aStr, relation: 'BASE' },
            { id: 'B', name: names[1], value: '?', displayValue: '?', relativeTo: names[0], relation: bMore ? 'MORE' : 'FEWER', difference: off1Str },
            { id: 'C', name: names[2], value: '?', displayValue: '?', relativeTo: names[1], relation: cMore ? 'MORE' : 'FEWER', difference: off2Str }
          ],
          target: { type: findTotal ? 'TOTAL' : 'ENTITY', label: findTotal ? `Total (${unit})` : names[2] },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: findTotal ? cStr : totalStr, defect: findTotal ? 'STOPPED_AT_ENTITY_C' : 'FOUND_TOTAL_INSTEAD' },
        { value: bStr, defect: 'STOPPED_AT_ENTITY_B' },
        { value: formatMixed(cMore ? bNum - cOff2 : bNum + cOff2, lcm), defect: 'USED_OPPOSITE_OPERATION' }
      ]);
    }
    solutionSteps = `Step 1: ${names[1]} = ${aC} ${bMore ? '+' : '-'} ${c1Str} = ${bStr}.\\nStep 2: ${names[2]} = ${bStr} ${cMore ? '+' : '-'} ${c2Str} = ${cStr}.${findTotal ? `\\nStep 3: Total = ${aC} + ${bStr} + ${cStr} = ${totalStr} ${unit}.` : ''}`;
    hint = `Find ${names[1]}'s amount first using denominator ${lcm}, then find ${names[2]}'s amount!`;

  } else if (variant === 'advanced_fractional_transfer') {
    let d1, d2, lcm, nA, nB, nT, cA, cB, cT;
    do {
      [d1, d2] = pickDenomPair();
      lcm = getLCM(d1, d2);
      nA = pickProperFracForDen(d1);
      nB = pickProperFracForDen(d2);
      nT = pickProperFracForDen(d2);
      cA = nA * (lcm / d1);
      cB = nB * (lcm / d2);
      cT = nT * (lcm / d2);
    } while (cA === cB);

    const wA = getRandomInt(5, 8);
    const wB = getRandomInt(2, wA - 2);
    const wT = getRandomInt(1, 2);
    const aStart = wA * lcm + cA;
    const bStart = wB * lcm + cB;
    const tAmt = wT * lcm + cT;
    const aNew = aStart - tAmt;
    const bNew = bStart + tAmt;
    if (aNew <= 0) return advancedLogic(activeVariant, difficulty, type, isMCQ, isShort, isStructure, zodType, zodDiff, level, topic, getFormatInstructions);

    const diffNew = Math.abs(aNew - bNew);
    const aStr = `${wA} ${nA}/${d1}`;
    const bStr = `${wB} ${nB}/${d2}`;
    const tStr = `${wT} ${nT}/${d2}`;
    const aNewStr = formatMixed(aNew, lcm);
    const bNewStr = formatMixed(bNew, lcm);
    answer = formatMixed(diffNew, lcm);
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} L`];

    askText = isShort
      ? `A = ${aStr} and B = ${bStr}. If ${tStr} is subtracted from A and added to B, find the difference between A and B now, expressed in its simplest form.`
      : `STORY: Container A has ${aStr} L of liquid and Container B has ${bStr} L. ${names[0]} pours ${tStr} L from Container A into Container B. Invent a creative, varied Primary 4 story (e.g., juice dispensers, water tanks, or science beakers).\n\nCRITICAL INSTRUCTION: Ask for the difference in volume between the two containers now in litres, expressed in its simplest form.`;

    const aC = formatUnreducedMixed(aStart, lcm);
    const bC = formatUnreducedMixed(bStart, lcm);
    const tC = formatUnreducedMixed(tAmt, lcm);
    const bigNewStr = aNew >= bNew ? aNewStr : bNewStr;
    const smallNewStr = aNew >= bNew ? bNewStr : aNewStr;

    if (isStructure) {
      const steps = [
        { label: "Write the working equation to find Container A's new volume:", expectedAnswer: `${aC} - ${tC} = ${aNewStr}`, acceptedAnswers: makeFracSubEq(aC, tC, aNewStr, formatUnreducedMixed(aNew, lcm)) },
        { label: "Write the working equation to find Container B's new volume:", expectedAnswer: `${bC} + ${tC} = ${bNewStr}`, acceptedAnswers: makeFracAddEq(bC, tC, bNewStr, formatUnreducedMixed(bNew, lcm)) },
        { label: 'Write the working equation to find the new difference in volume:', expectedAnswer: `${bigNewStr} - ${smallNewStr} = ${answer}`, acceptedAnswers: makeFracSubEq(bigNewStr, smallNewStr, answer, formatUnreducedMixed(diffNew, lcm)) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'BEFORE_AFTER_FRACTIONAL_TRANSFER',
          correctModelType: 'BEFORE_AFTER',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: 'Container A', value: aStr, displayValue: `${aStr} L` },
            { id: 'B', name: 'Container B', value: bStr, displayValue: `${bStr} L` }
          ],
          transfer: { from: 'Container A', to: 'Container B', amount: `${tStr} L` },
          target: { type: 'DIFFERENCE', label: 'New Difference (L)' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: formatMixed(Math.abs(aStart - bStart), lcm), defect: 'FORGOT_TRANSFER' },
        { value: aNewStr, defect: 'ANSWERED_CONTAINER_A_NEW' },
        { value: bNewStr, defect: 'ANSWERED_CONTAINER_B_NEW' }
      ]);
    }
    solutionSteps = `Step 1: Container A = ${aC} - ${tC} = ${aNewStr} L.\\nStep 2: Container B = ${bC} + ${tC} = ${bNewStr} L.\\nStep 3: New difference = ${bigNewStr} - ${smallNewStr} = ${answer} L.`;
    hint = `Subtract ${tStr} from Container A and add ${tStr} to Container B first, then find the difference!`;

  } else if (variant === 'advanced_working_backwards') {
    let d1, d2, lcm, nAdd, nUse, nEnd, cAdd, cUse, cEnd;
    [d1, d2] = pickDenomPair();
    lcm = getLCM(d1, d2);
    nAdd = pickProperFracForDen(d1);
    nUse = pickProperFracForDen(lcm);
    nEnd = pickProperFracForDen(d2);
    cAdd = nAdd * (lcm / d1);
    cUse = nUse;
    cEnd = nEnd * (lcm / d2);

    const wAdd = getRandomInt(1, 3);
    const wUse = getRandomInt(3, 5);
    const wEnd = getRandomInt(3, 6);
    const addNum = wAdd * lcm + cAdd;
    const useNum = wUse * lcm + cUse;
    const endNum = wEnd * lcm + cEnd;
    const midNum = endNum + useNum;
    const startNum = midNum - addNum;

    const addStr = `${wAdd} ${nAdd}/${d1}`;
    const useStr = `${wUse} ${nUse}/${lcm}`;
    const endStr = `${wEnd} ${nEnd}/${d2}`;
    const midUnreduced = formatUnreducedMixed(midNum, lcm);
    const midStr = formatMixed(midNum, lcm);
    const startUnreduced = formatUnreducedMixed(startNum, lcm);
    answer = formatMixed(startNum, lcm);
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} kg`];

    askText = isShort
      ? `Find the missing starting number '?': ? + ${addStr} - ${useStr} = ${endStr}. Express your answer in its simplest form.`
      : `STORY: A container had some mass of an ingredient (e.g., rice, flour, sugar, or sand). ${names[0]} added ${addStr} kg, then used ${useStr} kg, and now ${endStr} kg is left. Invent a creative, varied Primary 4 story from scratch.\n\nCRITICAL INSTRUCTION: Ask how many kg were in the container at first, expressed in its simplest form.`;

    const endC = formatUnreducedMixed(endNum, lcm);
    const useC = formatUnreducedMixed(useNum, lcm);
    const addC = formatUnreducedMixed(addNum, lcm);

    if (isStructure) {
      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the working equation to add back the amount that was used:', expectedAnswer: `${endC} + ${useC} = ${midUnreduced}`, acceptedAnswers: makeFracAddEq(endC, useC, midUnreduced, midStr) },
          { label: 'Write the working equation to subtract the amount that was added:', expectedAnswer: `${midUnreduced} - ${addC} = ${startUnreduced}`, acceptedAnswers: [...makeFracSubEq(midUnreduced, addC, startUnreduced, answer), ...makeFracSubEq(midStr, addC, startUnreduced, answer)] },
          { label: 'Final Answer (Simplify):', expectedAnswer: answer, acceptedAnswers }
        ]
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: formatMixed(endNum + addNum - useNum, lcm), defect: 'DID_NOT_REVERSE_OPERATIONS' },
        { value: midStr, defect: 'STOPPED_AFTER_FIRST_STEP' },
        { value: formatMixed(startNum + lcm, lcm), defect: 'CARELESS_WHOLE_SUBTRACTION' }
      ]);
    }
    solutionSteps = `Step 1: Work backwards—add back ${useStr}: ${endC} + ${useC} = ${midUnreduced}.\\nStep 2: Subtract the ${addStr} that was added: ${midUnreduced} - ${addC} = ${startUnreduced}${answer !== startUnreduced ? ` = ${answer}` : ''} kg.`;
    hint = `Work backwards from ${endStr} kg: add back the ${useStr} kg that was used, then subtract the ${addStr} kg that was added!`;

  } else if (variant === 'advanced_perimeter_deduction') {
    let d1, d2, lcm, n1, n2, c1, c2;
    [d1, d2] = pickDenomPair();
    lcm = getLCM(d1, d2);
    n1 = pickProperFracForDen(d1);
    n2 = pickProperFracForDen(d2);
    c1 = n1 * (lcm / d1);
    c2 = n2 * (lcm / d2);

    const w1 = getRandomInt(2, 4);
    const w2 = getRandomInt(2, 4);
    const s1Num = w1 * lcm + c1;
    const s2Num = w2 * lcm + c2;
    const knownSum = s1Num + s2Num;
    const perim = Math.ceil(knownSum / lcm) + getRandomInt(2, 4);
    const thirdNum = perim * lcm - knownSum;

    const s1Str = `${w1} ${n1}/${d1}`;
    const s2Str = `${w2} ${n2}/${d2}`;
    const knownStr = formatMixed(knownSum, lcm);
    answer = formatMixed(thirdNum, lcm);
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} m`];

    askText = isShort
      ? `Add ${s1Str} and ${s2Str}, then subtract the sum from ${perim}. Express your answer in its simplest form.`
      : `STORY: ${names[0]} designs a triangular sign/garden bed with a perimeter of ${perim} m. Two of its sides measure ${s1Str} m and ${s2Str} m. Invent a creative, varied Primary 4 geometry story.\n\nCRITICAL INSTRUCTION: Ask for the length of the third side in metres, expressed in its simplest form.`;

    const s1C = formatUnreducedMixed(s1Num, lcm);
    const s2C = formatUnreducedMixed(s2Num, lcm);
    if (isStructure) {
      const steps = [
        { label: 'Write the working equation to find the total length of the two known sides:', expectedAnswer: `${s1C} + ${s2C} = ${knownStr}`, acceptedAnswers: makeFracAddEq(s1C, s2C, knownStr, formatUnreducedMixed(knownSum, lcm)) },
        { label: 'Write the working equation to find the length of the third side:', expectedAnswer: `${perim} - ${knownStr} = ${answer}`, acceptedAnswers: makeFracSubEq(String(perim), knownStr, answer, formatUnreducedMixed(thirdNum, lcm)) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'PART_WHOLE_PERIMETER',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Side 1 (m)', value: s1Str, displayValue: s1Str },
            { name: 'Side 2 (m)', value: s2Str, displayValue: s2Str },
            { name: 'Side 3 (m)', value: '?', displayValue: '?' }
          ],
          whole: { label: 'Perimeter (m)', value: perim, displayValue: String(perim), isTarget: false },
          target: { type: 'PART', label: 'Side 3 (m)' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: knownStr, defect: 'STOPPED_AT_TWO_SIDES_SUM' },
        { value: formatMixed(thirdNum + lcm, lcm), defect: 'FORGOT_TO_BORROW_FROM_PERIMETER' },
        { value: formatMixed(Math.abs(perim * lcm - s1Num), lcm), defect: 'FORGOT_SECOND_SIDE' }
      ]);
    }
    solutionSteps = `Step 1: Sum of two sides = ${s1C} + ${s2C} = ${knownStr}.\\nStep 2: Third side = ${perim} - ${knownStr} = ${answer} m.`;
    hint = `Add the two known sides together first, then subtract from the perimeter (${perim} m)!`;

  } else {
    // advanced_repeated_addition
    const den = getRandomInt(3, 8);
    const num = pickProperFracForDen(den);
    const w = getRandomInt(1, 3);
    const nContainers = Math.random() > 0.5 ? 3 : 4;
    const eachStr = `${w} ${num}/${den}`;
    const wSum = w * nContainers;
    const fSum = num * nContainers;
    const fMixed = formatMixed(fSum, den);
    const totalNum = (w * den + num) * nContainers;
    answer = formatMixed(totalNum, den);
    acceptedAnswers = isShort ? [answer] : [answer, `${answer} L`];

    askText = isShort
      ? `Calculate ${Array(nContainers).fill(eachStr).join(' + ')}. Express your answer in its simplest form.`
      : `STORY: A container holds ${eachStr} L of a drink or liquid. ${names[0]} pours ${nContainers} identical containers into an empty tank. Invent a creative, varied Primary 4 story.\n\nCRITICAL INSTRUCTION: Ask for the total volume in the tank in litres, expressed in its simplest form.`;

    const wEq = Array(nContainers).fill(w).join(' + ') + ` = ${wSum}`;
    const fEq = Array(nContainers).fill(`${num}/${den}`).join(' + ') + ` = ${fSum}/${den}`;
    const partsArr = Array.from({ length: nContainers }, (_, i) => ({
      name: `Container ${i + 1}`,
      value: eachStr,
      displayValue: `${eachStr} L`
    }));

    if (isStructure) {
      const steps = [
        { label: 'Write the repeated addition equation for the whole numbers:', expectedAnswer: wEq, acceptedAnswers: [wEq, wEq.replace(/\s+/g, ''), String(wSum)] },
        { label: 'Write the repeated addition equation for the fractions:', expectedAnswer: fEq, acceptedAnswers: [fEq, fEq.replace(/\s+/g, ''), `${fSum}/${den}`, fMixed] },
        { label: 'Write the working equation to combine and simplify for the final total:', expectedAnswer: `${wSum} + ${fMixed} = ${answer}`, acceptedAnswers: makeFracAddEq(String(wSum), fMixed, answer) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        steps,
        barBuilderConfig: {
          problemType: 'PART_WHOLE_REPEATED_ADDITION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: partsArr,
          whole: { label: 'Total Volume (L)', value: '?', displayValue: '?', isTarget: true },
          target: { type: 'WHOLE', label: 'Total Volume (L)' },
          steps
        }
      };
    } else if (isMCQ) {
      mcqData = buildFourUniqueOptions(answer, [
        { value: `${wSum} ${num}/${den}`, defect: 'DID_NOT_ADD_FRACTIONS' },
        { value: formatMixed(wSum * den + num + nContainers, den), defect: 'CARELESS_FRACTION_ADDITION' },
        { value: formatMixed(totalNum - den, den), defect: 'FORGOT_CARRY_FROM_FRACTIONS' }
      ]);
    }
    solutionSteps = `Step 1: Add whole numbers: ${wEq}.\\nStep 2: Add fractions: ${fEq} = ${fMixed}.\\nStep 3: Total = ${wSum} + ${fMixed} = ${answer} L.`;
    hint = `Add the whole numbers ${nContainers} times and the fractions ${nContainers} times, then convert the improper fraction and combine!`;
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
