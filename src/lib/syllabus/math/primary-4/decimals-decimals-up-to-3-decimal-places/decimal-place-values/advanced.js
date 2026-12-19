import { getRandomNames, getPackingAndShoppingItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  makeDecimalAddEq,
  makeDecimalSubEq,
  makeDecimalMulEq,
  buildFourUniqueOptions,
  buildDecimalPromptPayload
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
  const variant = !activeVariant || activeVariant === 'advanced_default'
    ? 'advanced_non_standard_expansion'
    : activeVariant;

  const names = getRandomNames(1);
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

  if (variant === 'advanced_non_standard_expansion') {
    const whole = getRandomInt(1, 5);
    const tenthsCount = getRandomInt(11, 18); // >= 10 to force regrouping
    const thCount = getRandomInt(15, 48); // >= 10 to force regrouping
    const tenthsDec = fmtDec(tenthsCount * 0.1, 1);
    const thDec = fmtDec(thCount * 0.001, 3);
    const totalDec = fmtDec(whole + tenthsCount * 0.1 + thCount * 0.001, 3);

    answer = totalDec;
    acceptedAnswers = [totalDec];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Parts: ${whole} wholes, ${tenthsCount} tenths, ${thCount} thousandths. Invent a creative story where ${names[0]} combines these parts. Final question: What is the resulting decimal?`;
      solutionSteps = `Step 1: ${tenthsCount} tenths = ${tenthsCount} x 0.1 = ${tenthsDec}.\\nStep 2: ${thCount} thousandths = ${thCount} x 0.001 = ${thDec}.\\nStep 3: Combine: ${whole} + ${tenthsDec} + ${thDec} = ${totalDec}.`;
      hint = `Regroup ${tenthsCount} tenths into wholes and tenths, and ${thCount} thousandths into hundredths and thousandths.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to convert the tenths into a decimal:', expectedAnswer: `${tenthsCount} * 0.1 = ${tenthsDec}`, acceptedAnswers: makeDecimalMulEq(tenthsCount, '0.1', tenthsDec) },
          { label: 'Write the equation to convert the thousandths into a decimal:', expectedAnswer: `${thCount} * 0.001 = ${thDec}`, acceptedAnswers: makeDecimalMulEq(thCount, '0.001', thDec) },
          { label: 'Write the equation to combine all parts into the final decimal:', expectedAnswer: `${whole} + ${tenthsDec} + ${thDec} = ${totalDec}`, acceptedAnswers: [`${whole} + ${tenthsDec} + ${thDec} = ${totalDec}`, totalDec] }
        ]
      };
    } else {
      askText = `What decimal is equal to ${whole} + ${tenthsCount} tenths + ${thCount} thousandths?`;
      solutionSteps = `Step 1: ${tenthsCount} tenths = ${tenthsDec}, ${thCount} thousandths = ${thDec}.\\nStep 2: ${whole} + ${tenthsDec} + ${thDec} = ${totalDec}.`;
      hint = `10 tenths = 1 whole and 10 thousandths = 1 hundredth.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones: whole, tenths: Math.min(18, tenthsCount), hundredths: 0, thousandths: Math.min(18, thCount), showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(totalDec, [
          { value: `${whole}.${tenthsCount}${thCount}`, defect: 'NO_REGROUPING_CONCATENATION' },
          { value: fmtDec(whole + tenthsCount * 0.1 + thCount * 0.01, 3), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: fmtDec(whole + tenthsCount * 0.01 + thCount * 0.001, 3), defect: 'DECIMAL_PLACE_SHIFT' }
        ]);
      }
    }
  } else if (variant === 'advanced_constraint_construction') {
    // 4 distinct digits including 0, e.g. [0, 3, 6, 9] or [2, 5, 8, 9]
    const d1 = getRandomInt(1, 3);
    const d2 = d1 + getRandomInt(1, 2);
    const d3 = d2 + getRandomInt(1, 2);
    const d4 = d3 + getRandomInt(1, 2);
    const digits = [d1, d2, d3, d4];

    if (isStructure) {
      // Greatest decimal less than 1 using 4 digits -> 0.d4 d3 d2, minus its tenths value
      const greatestLt1 = `0.${d4}${d3}${d2}`;
      const tenthsVal = `0.${d4}`;
      const diffVal = fmtDec(Number(greatestLt1) - Number(tenthsVal), 3);
      answer = diffVal;
      acceptedAnswers = [diffVal];

      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Digits: ${digits.join(', ')}. Invent a creative story where ${names[0]} forms the greatest 3-decimal-place number less than 1 without repeating digits, then subtracts its tenths value. Final question: What is the difference?`;
      solutionSteps = `Step 1: Greatest decimal less than 1 is ${greatestLt1} (putting 0 in ones, then largest digits ${d4}, ${d3}, ${d2}).\\nStep 2: Subtract its tenths value (${tenthsVal}): ${greatestLt1} - ${tenthsVal} = ${diffVal}.`;
      hint = `Start with 0 before the decimal point, then place the largest digits from tenths to thousandths.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the greatest 3-decimal-place number less than 1 using those digits:', expectedAnswer: greatestLt1, acceptedAnswers: [greatestLt1] },
          { label: 'Write the equation to find the difference between that decimal and its tenths value:', expectedAnswer: `${greatestLt1} - ${tenthsVal} = ${diffVal}`, acceptedAnswers: makeDecimalSubEq(greatestLt1, tenthsVal, diffVal) },
          { label: 'Final Answer:', expectedAnswer: diffVal, acceptedAnswers: [diffVal] }
        ]
      };
    } else {
      // Smallest decimal > d2 with d3 in hundredths place using [0, d2, d3, d4]
      const pool = [0, d2, d3, d4];
      const ansDec = `${d2}.0${d3}${d4}`;
      answer = ansDec;
      acceptedAnswers = [ansDec];
      askText = `Using the digits ${pool.join(', ')} once each, form the smallest 3-decimal-place number greater than ${d2} with ${d3} in the hundredths place.`;
      solutionSteps = `Step 1: Put ${d2} in the ones place (smallest digit > 0 to be > ${d2}) and ${d3} in the hundredths place.\\nStep 2: Put the remaining smaller digit 0 in tenths and ${d4} in thousandths: ${ansDec}.`;
      hint = `Place ${d2} in the ones place and ${d3} in the hundredths place first, then minimize tenths.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones: '?', tenths: '?', hundredths: d3, thousandths: '?', showDecimals: true, showFractions: false }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(ansDec, [
          { value: `${d2}.${d4}${d3}0`, defect: 'NOT_MINIMIZED' },
          { value: `0.${d2}${d3}${d4}`, defect: 'VIOLATED_GREATER_THAN_BOUND' },
          { value: `${d2}.${d3}0${d4}`, defect: 'WRONG_HUNDREDTHS_PLACE' }
        ]);
      }
    }
  } else if (variant === 'advanced_place_value_shift_across_units') {
    const ones = getRandomInt(1, 7);
    const t = getRandomInt(2, 8);
    const shiftDigit = getRandomInt(2, 9);
    const origStr = `${ones}.${t}0${shiftDigit}`;
    const shiftedStr = `${ones}.${t}${shiftDigit}`;
    const diffStr = fmtDec(Number(shiftedStr) - Number(origStr), 3);

    answer = diffStr;
    acceptedAnswers = [diffStr];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Value: ${origStr}, digit ${shiftDigit} shifts from thousandths to hundredths. Invent a creative story around this mistake or change. Final question: By how much does the value increase?`;
      solutionSteps = `Step 1: Moving ${shiftDigit} from thousandths to hundredths gives ${shiftedStr}.\\nStep 2: Increase = ${shiftedStr} - ${origStr} = ${diffStr}.`;
      hint = `Compare the original number ${origStr} and the shifted number ${shiftedStr}.`;

      visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the new decimal formed after shifting the digit:', expectedAnswer: shiftedStr, acceptedAnswers: [shiftedStr] },
          { label: 'Write the equation to find the increase in value:', expectedAnswer: `${shiftedStr} - ${origStr} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(shiftedStr, origStr, diffStr) },
          { label: 'Final Answer (Increase in value):', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      askText = `In ${origStr}, if the digit ${shiftDigit} is moved from the thousandths place to the hundredths place, by how much does the value of the number increase?`;
      solutionSteps = `Step 1: New decimal = ${shiftedStr}.\\nStep 2: Increase = ${shiftedStr} - ${origStr} = ${diffStr}.`;
      hint = `Moving ${shiftDigit} from thousandths (${fmtDec(shiftDigit * 0.001, 3)}) to hundredths (${fmtDec(shiftDigit * 0.01, 2)}) increases it by 9 thousandths per unit.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones, tenths: t, hundredths: 0, thousandths: shiftDigit, showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(diffStr, [
          { value: fmtDec(shiftDigit * 0.01, 3), defect: 'USED_NEW_PLACE_VALUE' },
          { value: fmtDec(shiftDigit * 0.001, 3), defect: 'USED_OLD_PLACE_VALUE' },
          { value: shiftedStr, defect: 'INCOMPLETE_STEP' }
        ]);
      }
    }
  } else if (variant === 'advanced_missing_digit_deduction') {
    const ones = getRandomInt(2, 7);
    const missingT = getRandomInt(2, 8);
    const h = getRandomInt(3, 8);
    const th = getRandomInt(1, 7);
    const digitSum = ones + missingT + h + th;
    const maskedStr = `${ones}.?${h}${th}`;
    const combinedVal = fmtDec(missingT * 0.1 + th * 0.001, 3);

    if (isStructure) {
      const knownSum = ones + h + th;
      answer = combinedVal;
      acceptedAnswers = [combinedVal];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Clues: ${maskedStr} with digit sum ${digitSum}. Invent a creative mystery/puzzle story where ${names[0]} deduces the missing tenths digit and adds the values of the tenths and thousandths places. Final question: What is their combined value?`;
      solutionSteps = `Step 1: Sum of known digits = ${ones} + ${h} + ${th} = ${knownSum}.\\nStep 2: Missing tenths digit = ${digitSum} - ${knownSum} = ${missingT}.\\nStep 3: Combined value of tenths (${missingT}) and thousandths (${th}) = ${fmtDec(missingT * 0.1, 1)} + ${fmtDec(th * 0.001, 3)} = ${combinedVal}.`;
      hint = `Add the known digits first, subtract from ${digitSum}, then add the two place values.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the sum of the known digits:', expectedAnswer: `${ones} + ${h} + ${th} = ${knownSum}`, acceptedAnswers: [`${ones} + ${h} + ${th} = ${knownSum}`, `${ones}+${h}+${th}=${knownSum}`, String(knownSum)] },
          { label: 'Write the equation to find the missing digit:', expectedAnswer: `${digitSum} - ${knownSum} = ${missingT}`, acceptedAnswers: makeDecimalSubEq(digitSum, knownSum, missingT) },
          { label: 'Write the equation to find the combined value of the tenths and thousandths digits:', expectedAnswer: `${fmtDec(missingT * 0.1, 1)} + ${fmtDec(th * 0.001, 3)} = ${combinedVal}`, acceptedAnswers: makeDecimalAddEq(fmtDec(missingT * 0.1, 1), fmtDec(th * 0.001, 3), combinedVal) },
          { label: 'Final Answer:', expectedAnswer: combinedVal, acceptedAnswers: [combinedVal] }
        ]
      };
    } else {
      answer = String(missingT);
      acceptedAnswers = [answer];
      askText = `In the decimal ${maskedStr}, the sum of all four digits is ${digitSum}. What is the missing digit "?"?`;
      solutionSteps = `Step 1: Sum of known digits = ${ones} + ${h} + ${th} = ${ones + h + th}.\\nStep 2: Missing digit = ${digitSum} - ${ones + h + th} = ${missingT}.`;
      hint = `Subtract the sum of the visible digits from ${digitSum}.`;
      visualEngineObj = {
        componentToRender: 'PLACE_VALUE_DISK_GRID',
        componentData: { ones, tenths: '?', hundredths: h, thousandths: th, showDecimals: true, showFractions: true }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: String((missingT + 1) % 10), defect: 'CARELESS_CALCULATION' },
          { value: fmtDec(missingT * 0.1, 1), defect: 'CONFUSED_DIGIT_WITH_VALUE' },
          { value: String(Math.max(1, missingT - 1)), defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else {
    // advanced_whole_to_thousandths_partition
    const totalL = [2.5, 3.2, 4.5, 5.4][getRandomInt(0, 3)];
    const fracChoices = [
      { num: 3, den: 20, dec: 0.15 },
      { num: 3, den: 8, dec: 0.375 },
      { num: 7, den: 125, dec: 0.056 },
      { num: 9, den: 40, dec: 0.225 }
    ];
    const picked = fracChoices[getRandomInt(0, fracChoices.length - 1)];
    const leftDec = Number((totalL - picked.dec).toFixed(3));
    const leftDecStr = String(leftDec);
    const leftThousandths = Math.round(leftDec * 1000);

    if (isStructure) {
      answer = String(leftThousandths);
      acceptedAnswers = [answer];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: total ${totalL} L, used ${picked.dec} L. Invent a creative story where ${names[0]} pours out ${picked.dec} L from ${totalL} L. Final question: How many thousandths of a litre are left?`;
      solutionSteps = `Step 1: Volume left = ${totalL} - ${picked.dec} = ${leftDecStr} L.\\nStep 2: In thousandths: ${leftDecStr} x 1000 = ${leftThousandths} thousandths.`;
      hint = `Subtract ${picked.dec} from ${totalL}, then multiply by 1000 to convert to thousandths.`;

      visualEngineObj = { componentToRender: 'NONE', componentData: { hideVisual: true } };
      const steps = [
        { label: 'Write the equation to find the volume left in litres:', expectedAnswer: `${totalL} - ${picked.dec} = ${leftDecStr}`, acceptedAnswers: makeDecimalSubEq(totalL, picked.dec, leftDecStr) },
        { label: 'Write the equation to find how many thousandths of a litre are left:', expectedAnswer: `${leftDecStr} * 1000 = ${leftThousandths}`, acceptedAnswers: makeDecimalMulEq(leftDecStr, 1000, leftThousandths) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'PART_WHOLE_DECIMAL_CONSUMPTION',
          correctModelType: 'PART_WHOLE',
          modelOptions: ALL_MODEL_OPTIONS,
          parts: [
            { name: 'Poured Out', value: String(picked.dec), displayValue: String(picked.dec) },
            { name: 'Left', value: '?', displayValue: '?' }
          ],
          whole: { label: 'Total (L)', value: String(totalL), displayValue: String(totalL), isTarget: false },
          target: { type: 'PART', label: 'Left' },
          steps
        },
        steps
      };
    } else {
      answer = leftDecStr;
      acceptedAnswers = [leftDecStr];
      askText = `From ${totalL}, subtract ${picked.num}/${picked.den}. Express your answer as a decimal.`;
      solutionSteps = `Step 1: Convert ${picked.num}/${picked.den} to a decimal: ${picked.dec}.\\nStep 2: Subtract: ${totalL} - ${picked.dec} = ${leftDecStr}.`;
      hint = `Convert ${picked.num}/${picked.den} to an equivalent fraction out of 100 or 1000 first.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(leftDecStr, [
          { value: fmtDec(totalL + picked.dec, 3), defect: 'ADDED_INSTEAD_OF_SUBTRACTED' },
          { value: fmtDec(totalL - picked.num / 100, 3), defect: 'DID_NOT_SCALE_DENOMINATOR' },
          { value: fmtDec(leftDec + 0.1, 3), defect: 'CARELESS_CALCULATION' }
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
