import { getRandomNames, getPackingAndShoppingItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  makeDecimalAddEq,
  makeDecimalSubEq,
  buildFourUniqueOptions,
  buildDecimalPromptPayload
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
  const variant = !activeVariant || activeVariant === 'standard_default'
    ? 'standard_place_value_exchange'
    : activeVariant;

  const names = getRandomNames(2);
  const items = getPackingAndShoppingItems(1);
  const item = items[0].item;
  const setting = getRandomLocations(1)[0];

  let askText = '';
  let answer = '';
  let acceptedAnswers = [];
  let mcqData = null;
  let solutionSteps = '';
  let hint = '';
  let visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
  let inputRequirementObj = null;

  if (variant === 'standard_place_value_exchange') {
    if (isStructure) {
      const ones = getRandomInt(2, 7);
      const t = getRandomInt(1, 5);
      const h = getRandomInt(1, 9);
      const targetT = t + getRandomInt(2, 3);
      const startDec = `${ones}.${t}${h}`;
      const targetDec = `${ones}.${targetT}`;
      const startHund = ones * 100 + t * 10 + h;
      const targetHund = ones * 100 + targetT * 10;
      const diffHund = targetHund - startHund;

      answer = String(diffHund);
      acceptedAnswers = [answer];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: starting ${startDec}, target ${targetDec}. Invent a creative story where ${names[0]} starts with ${startDec} and wants to reach ${targetDec}. Final question: How many more hundredths are needed to reach ${targetDec}?`;
      solutionSteps = `Step 1: ${startDec} = ${startHund} hundredths.\\nStep 2: ${targetDec} = ${targetHund} hundredths. Needed: ${targetHund} - ${startHund} = ${diffHund} hundredths.`;
      hint = `1 whole = 100 hundredths and 1 tenth = 10 hundredths.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Find the total number of hundredths in the starting decimal:', expectedAnswer: String(startHund), acceptedAnswers: [String(startHund)] },
          { label: 'Write the equation to find how many more hundredths are needed:', expectedAnswer: `${targetHund} - ${startHund} = ${diffHund}`, acceptedAnswers: makeDecimalSubEq(targetHund, startHund, diffHund) },
          { label: 'Final Answer (More hundredths needed):', expectedAnswer: String(diffHund), acceptedAnswers: [String(diffHund)] }
        ]
      };
    } else {
      const ones = getRandomInt(1, 6);
      const t = getRandomInt(1, 9);
      const h = getRandomInt(1, 9);
      const th = getRandomInt(1, 9);
      const mode = getRandomInt(0, 1);

      if (mode === 0) {
        // How many hundredths in ones.th?
        const decStr = `${ones}.${t}${h}`;
        const totalHund = ones * 100 + t * 10 + h;
        answer = String(totalHund);
        acceptedAnswers = [answer];
        askText = `How many hundredths are there in ${decStr}?`;
        solutionSteps = `Step 1: ${ones} = ${ones * 100} hundredths, ${t} tenths = ${t * 10} hundredths, plus ${h} hundredths.\\nStep 2: Total = ${totalHund} hundredths.`;
        hint = `Multiply ${decStr} by 100 (or shift the decimal point 2 places right).`;
        visualEngineObj = {
          componentToRender: 'PLACE_VALUE_DISK_GRID',
          componentData: { ones, tenths: t, hundredths: h, showDecimals: true, showFractions: true }
        };
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(answer, [
            { value: String(h), defect: 'IGNORED_HIGHER_PLACES' },
            { value: String(ones * 10 + t), defect: 'DECIMAL_PLACE_SHIFT' },
            { value: String(totalHund * 10), defect: 'DECIMAL_PLACE_SHIFT' }
          ]);
        }
      } else {
        // Regrouped slot: ones.t0th = ones + ? hundredths + th thousandths
        const decStr = `${ones}.${t}${h}${th}`;
        const regHund = t * 10 + h;
        answer = String(regHund);
        acceptedAnswers = [answer];
        askText = `Fill in the missing value: ${decStr} = ${ones} + ? hundredths + ${th} thousandths`;
        solutionSteps = `Step 1: ${t} tenths = ${t * 10} hundredths.\\nStep 2: Combine with ${h} hundredths: ${t * 10} + ${h} = ${regHund} hundredths.`;
        hint = `1 tenth is equal to 10 hundredths.`;
        visualEngineObj = {
          componentToRender: 'PLACE_VALUE_DISK_GRID',
          componentData: { ones, tenths: t, hundredths: '?', thousandths: th, showDecimals: true, showFractions: true, totalLabel: decStr }
        };
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(answer, [
            { value: String(h), defect: 'FORGOT_TENTHS_EXCHANGE' },
            { value: String(t + h), defect: 'ADDED_DIGITS_INSTEAD_OF_PLACE' },
            { value: String(regHund * 10), defect: 'DECIMAL_PLACE_SHIFT' }
          ]);
        }
      }
    }
  } else if (variant === 'standard_equivalent_fraction_decimal') {
    const denOptions = [
      { den: 4, scale: 25, target: 100, nums: [1, 3] },
      { den: 5, scale: 20, target: 100, nums: [1, 2, 3, 4] },
      { den: 20, scale: 5, target: 100, nums: [3, 7, 9, 11, 13] },
      { den: 25, scale: 4, target: 100, nums: [3, 7, 9, 12, 17] },
      { den: 40, scale: 25, target: 1000, nums: [1, 3, 7, 9, 11] },
      { den: 50, scale: 2, target: 100, nums: [3, 7, 9, 13, 19] },
      { den: 125, scale: 8, target: 1000, nums: [1, 3, 7, 9, 11] },
      { den: 200, scale: 5, target: 1000, nums: [3, 7, 9, 13, 17] },
      { den: 250, scale: 4, target: 1000, nums: [3, 7, 13, 19, 27] },
      { den: 500, scale: 2, target: 1000, nums: [7, 9, 13, 21, 37] }
    ];
    const picked = denOptions[getRandomInt(0, denOptions.length - 1)];
    const num = picked.nums[getRandomInt(0, picked.nums.length - 1)];
    const whole = getRandomInt(0, 3);
    const scaledNum = num * picked.scale;
    const decVal = Number((whole + scaledNum / picked.target).toFixed(3));
    const decStr = String(decVal);
    const fracPartStr = `${num}/${picked.den}`;
    const fracDisplay = whole === 0 ? fracPartStr : `${whole} ${fracPartStr}`;

    if (isStructure) {
      const stWhole = whole === 0 ? getRandomInt(1, 3) : whole;
      const stPicked = denOptions.filter(d => d.target === 1000)[getRandomInt(0, 4)];
      const stNum = stPicked.nums[getRandomInt(0, stPicked.nums.length - 1)];
      const stScaled = stNum * stPicked.scale;
      const stDecPart = fmtDec(stScaled / 1000, 3);
      const stAns = fmtDec(stWhole + stScaled / 1000, 3);
      answer = stAns;
      acceptedAnswers = [stAns];

      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${stWhole} ${stNum}/${stPicked.den} kg. Invent an original story involving ${stWhole} ${stNum}/${stPicked.den} kg of ${item}. Final question: Express this total mass as a decimal.`;
      solutionSteps = `Step 1: Convert ${stNum}/${stPicked.den} to thousandths: ${stNum} x ${stPicked.scale} = ${stScaled}, so ${stScaled}/1000 = ${stDecPart}.\\nStep 2: Combine: ${stWhole} + ${stDecPart} = ${stAns}.`;
      hint = `Multiply both numerator and denominator by ${stPicked.scale} to make a denominator of 1000.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to scale the numerator to thousandths:', expectedAnswer: `${stNum} * ${stPicked.scale} = ${stScaled}`, acceptedAnswers: [`${stNum} * ${stPicked.scale} = ${stScaled}`, `${stNum} x ${stPicked.scale} = ${stScaled}`, `${stScaled}/1000`, stDecPart] },
          { label: 'Write the equation to combine the whole number and decimal part:', expectedAnswer: `${stWhole} + ${stDecPart} = ${stAns}`, acceptedAnswers: makeDecimalAddEq(stWhole, stDecPart, stAns) },
          { label: 'Final Answer (Decimal):', expectedAnswer: stAns, acceptedAnswers: [stAns] }
        ]
      };
    } else {
      answer = decStr;
      acceptedAnswers = [decStr];
      askText = `Express ${fracDisplay} as a decimal.`;
      solutionSteps = `Step 1: Scale ${fracPartStr} to denominator ${picked.target}: ${scaledNum}/${picked.target}.\\nStep 2: Write as a decimal: ${decStr}.`;
      hint = `Multiply numerator and denominator by ${picked.scale} to get a denominator of ${picked.target}.`;

      const decPartThousandths = Math.round((scaledNum / picked.target) * 1000);
      visualEngineObj = {
        componentToRender: 'THOUSANDTHS_GRID_10X10',
        componentData: {
          wholeCount: whole,
          shadedTenths: Math.floor(decPartThousandths / 100),
          shadedHundredths: Math.floor((decPartThousandths % 100) / 10),
          shadedThousandths: decPartThousandths % 10,
          viewMode: 'grid'
        }
      };

      if (isMCQ) {
        const w1 = fmtDec(whole + num / 100, 3);
        const w2 = fmtDec(whole + num / 1000, 3);
        const w3 = fmtDec(whole + scaledNum / (picked.target === 1000 ? 100 : 1000), 3);
        mcqData = buildFourUniqueOptions(decStr, [
          { value: w1, defect: 'DID_NOT_SCALE_DENOMINATOR' },
          { value: w2, defect: 'DID_NOT_SCALE_DENOMINATOR' },
          { value: w3, defect: 'DECIMAL_PLACE_SHIFT' }
        ]);
      }
    }
  } else if (variant === 'standard_digit_swap_shift') {
    const ones = getRandomInt(2, 8);
    const t = getRandomInt(1, 5);
    const h = getRandomInt(1, 8);
    const th = getRandomInt(t + 2, 9);
    const origStr = `${ones}.${t}${h}${th}`;
    const newStr = `${ones}.${th}${h}${t}`;
    const diffStr = fmtDec(Number(newStr) - Number(origStr), 3);

    if (isStructure) {
      answer = diffStr;
      acceptedAnswers = [diffStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${origStr}. Invent a creative story where ${names[0]} swaps the tenths and thousandths digits of ${origStr}. Final question: What is the difference between the new decimal and ${origStr}?`;
      solutionSteps = `Step 1: Swapping tenths (${t}) and thousandths (${th}) in ${origStr} gives ${newStr}.\\nStep 2: Subtract: ${newStr} - ${origStr} = ${diffStr}.`;
      hint = `Swap the 1st and 3rd digits after the decimal point, then subtract the smaller decimal from the larger one.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the new decimal formed after swapping the digits:', expectedAnswer: newStr, acceptedAnswers: [newStr] },
          { label: 'Write the equation to find the difference between the two decimals:', expectedAnswer: `${newStr} - ${origStr} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(newStr, origStr, diffStr) },
          { label: 'Final Answer (Difference):', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      const askDiff = getRandomInt(0, 1) === 1;
      answer = askDiff ? diffStr : newStr;
      acceptedAnswers = [answer];
      askText = askDiff
        ? `In ${origStr}, the tenths digit and thousandths digit are swapped. What is the difference between the new decimal and ${origStr}?`
        : `In ${origStr}, the tenths digit and thousandths digit are swapped. What is the new decimal formed?`;
      solutionSteps = `Step 1: Swapping tenths (${t}) and thousandths (${th}) gives ${newStr}.` + (askDiff ? `\\nStep 2: Difference = ${newStr} - ${origStr} = ${diffStr}.` : '');
      hint = `Identify the 1st decimal place (tenths) and 3rd decimal place (thousandths) and swap them.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones, tenths: t, hundredths: h, thousandths: th, showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: askDiff ? fmtDec((th - t) * 0.09, 3) : `${ones}.${h}${t}${th}`, defect: 'WRONG_PLACE_SWAPPED' },
          { value: askDiff ? fmtDec((th - t) * 0.1, 3) : `${th}.${t}${h}${ones}`, defect: 'WRONG_PLACE_SWAPPED' },
          { value: askDiff ? newStr : origStr, defect: 'INCOMPLETE_STEP' }
        ]);
      }
    }
  } else if (variant === 'standard_comparative_difference') {
    const whole = getRandomInt(3, 9);
    const baseT = getRandomInt(2, 7);
    const largerDec = Number((whole + baseT * 0.1 + 0.005).toFixed(3));
    const smallerDec = Number((largerDec - 0.01 * getRandomInt(1, 3)).toFixed(3));
    const largerStr = largerDec.toFixed(3);
    const smallerStr = smallerDec.toFixed(3);
    const diffStr = fmtDec(largerDec - smallerDec, 3);
    const largerTh = Math.round((largerDec - whole) * 1000);
    const smallerTh = Math.round((smallerDec - whole) * 1000);
    const diffTh = largerTh - smallerTh;

    answer = diffStr;
    acceptedAnswers = [diffStr];

    if (isStructure) {
      askText = `STORY: Characters: ${names[0]} and ${names[1]}, Setting: ${setting}, Context item: ${item}. Values: ${largerStr} m and ${smallerStr} m. Invent a creative comparison story where ${names[0]} has ${largerStr} m and ${names[1]} has ${smallerStr} m. Final question: How many metres longer is ${names[0]}'s than ${names[1]}'s (as a decimal)?`;
      solutionSteps = `Step 1: Difference in thousandths: ${largerTh} - ${smallerTh} = ${diffTh} thousandths.\\nStep 2: Difference in metres: ${largerStr} - ${smallerStr} = ${diffStr} m.`;
      hint = `Compare the decimal parts in thousandths first, then write the difference as a decimal.`;

      visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
      const steps = [
        { label: 'Write the equation to find the difference in thousandths:', expectedAnswer: `${largerTh} - ${smallerTh} = ${diffTh}`, acceptedAnswers: makeDecimalSubEq(largerTh, smallerTh, diffTh) },
        { label: 'Write the equation to express this difference as a decimal:', expectedAnswer: `${largerStr} - ${smallerStr} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(largerStr, smallerStr, diffStr) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'COMPARISON_DECIMAL_DIFFERENCE',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: names[0], value: largerStr, displayValue: largerStr, relation: 'BASE', difference: '?' },
            { id: 'B', name: names[1], value: smallerStr, displayValue: smallerStr, relativeTo: names[0], relation: 'FEWER' }
          ],
          target: { type: 'DIFFERENCE', label: 'Difference (m)' },
          steps
        },
        steps
      };
    } else {
      askText = `What is the difference between ${largerStr} and ${smallerStr}?`;
      solutionSteps = `Step 1: Align the decimal places and subtract: ${largerStr} - ${smallerStr} = ${diffStr}.`;
      hint = `Convert the fractional parts to thousandths (${largerTh} and ${smallerTh}) and subtract.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(diffStr, [
          { value: fmtDec(Number(diffStr) * 10, 3), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: fmtDec(Number(diffStr) / 10, 4), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: fmtDec(Number(diffStr) + 0.01, 3), defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else {
    // standard_number_line_step_deduction
    const divisions = [4, 5][getRandomInt(0, 1)];
    const stepVal = divisions === 5 ? 0.01 : 0.005;
    const baseWhole = getRandomInt(2, 8);
    const baseT = getRandomInt(1, 8);
    const startVal = Number((baseWhole + baseT * 0.1).toFixed(2));
    const endVal = Number((startVal + divisions * stepVal).toFixed(3));
    const targetIdx = getRandomInt(1, divisions - 1);
    const targetVal = Number((startVal + targetIdx * stepVal).toFixed(3));
    const targetStr = String(targetVal);

    answer = targetStr;
    acceptedAnswers = [targetStr];

    if (isStructure) {
      const rangeStr = fmtDec(endVal - startVal, 3);
      const offsetStr = fmtDec(targetIdx * stepVal, 3);
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Scale: ${divisions} equal steps between ${startVal} and ${endVal}, target at mark ${targetIdx}. Invent a creative story around finding this mark. Final question: What is the value at the ${targetIdx}${targetIdx === 1 ? 'st' : targetIdx === 2 ? 'nd' : targetIdx === 3 ? 'rd' : 'th'} mark after ${startVal}?`;
      solutionSteps = `Step 1: Total range = ${endVal} - ${startVal} = ${rangeStr}.\\nStep 2: 1 step = ${rangeStr} / ${divisions} = ${stepVal}.\\nStep 3: Value at mark ${targetIdx}: ${startVal} + ${offsetStr} = ${targetStr}.`;
      hint = `Subtract ${startVal} from ${endVal} first, then divide by ${divisions} equal steps.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the total range between the two endpoints:', expectedAnswer: `${endVal} - ${startVal} = ${rangeStr}`, acceptedAnswers: makeDecimalSubEq(endVal, startVal, rangeStr) },
          { label: 'Write the equation to find the value of 1 step:', expectedAnswer: `${rangeStr} / ${divisions} = ${stepVal}`, acceptedAnswers: [`${rangeStr} / ${divisions} = ${stepVal}`, `${rangeStr}/${divisions}=${stepVal}`, String(stepVal)] },
          { label: 'Write the equation to find the value at the target mark:', expectedAnswer: `${startVal} + ${offsetStr} = ${targetStr}`, acceptedAnswers: makeDecimalAddEq(startVal, offsetStr, targetStr) },
          { label: 'Final Answer:', expectedAnswer: targetStr, acceptedAnswers: [targetStr] }
        ]
      };
    } else {
      askText = `The number line between ${startVal} and ${endVal} is divided into ${divisions} equal intervals. What is the value marked by "?"?`;
      solutionSteps = `Step 1: Each interval = (${endVal} - ${startVal}) / ${divisions} = ${stepVal}.\\nStep 2: ${startVal} + ${targetIdx} x ${stepVal} = ${targetStr}.`;
      hint = `Find the size of one interval by dividing (${endVal} - ${startVal}) by ${divisions}.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: { startVal, endVal, divisions, targetIndex: targetIdx, highlightedTicks: [targetIdx] }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(targetStr, [
          { value: String(Number((startVal + (targetIdx + 1) * stepVal).toFixed(3))), defect: 'COUNTING_ERROR' },
          { value: String(Number((startVal + targetIdx * 0.001).toFixed(3))), defect: 'ASSUMED_THOUSANDTHS_STEP' },
          { value: String(Number((startVal + targetIdx * 0.1).toFixed(3))), defect: 'ASSUMED_TENTHS_STEP' }
        ]);
      }
    }
  }

  return buildDecimalPromptPayload({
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
