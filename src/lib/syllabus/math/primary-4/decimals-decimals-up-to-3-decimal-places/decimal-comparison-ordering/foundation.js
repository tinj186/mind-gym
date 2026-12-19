import { getRandomNames, getPackingAndShoppingItems, getRandomLocations } from '../../../../../utils/variable-bank.js';
import {
  ALL_MODEL_OPTIONS,
  getRandomInt,
  fmtDec,
  makeDecimalAddEq,
  makeDecimalSubEq,
  buildFourUniqueOptions,
  buildComparisonPromptPayload,
  listVariants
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
  const variant = !activeVariant || activeVariant === 'foundation_default'
    ? 'foundation_mixed_length_pair'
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

  if (variant === 'foundation_mixed_length_pair') {
    const w = getRandomInt(1, 8);
    const t = getRandomInt(2, 8);
    const h = getRandomInt(1, 8);
    const th = getRandomInt(1, 9);
    const shorter = `${w}.${t}`;
    const longer = `${w}.${t - 1}${h}${th}`;
    const shorterPadded = `${w}.${t}00`;
    const diffStr = fmtDec(Number(shorter) - Number(longer), 3);

    if (isStructure) {
      answer = diffStr;
      acceptedAnswers = [diffStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: ${shorter} and ${longer}. Invent a creative story where ${names[0]} compares ${shorter} and ${longer}, pads the shorter decimal to 3 decimal places, identifies which is greater, and finds their difference. Final question: What is the difference between the greater and smaller decimal?`;
      solutionSteps = `Step 1: Rewrite ${shorter} to 3 decimal places: ${shorterPadded}.\\nStep 2: Compare tenths: ${t} > ${t - 1}, so ${shorter} is greater.\\nStep 3: Difference = ${shorterPadded} - ${longer} = ${diffStr}.`;
      hint = `Add trailing zeros to ${shorter} so both decimals have 3 decimal places, then compare from left to right.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Rewrite the shorter decimal to 3 decimal places:', expectedAnswer: shorterPadded, acceptedAnswers: [shorterPadded] },
          { label: 'State which decimal is greater:', expectedAnswer: shorter, acceptedAnswers: [shorter, shorterPadded] },
          { label: 'Write the equation to find the difference between them:', expectedAnswer: `${shorterPadded} - ${longer} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(shorterPadded, longer, diffStr) },
          { label: 'Final Answer:', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      const mode = getRandomInt(0, 2); // 0: greater, 1: smaller, 2: symbol (>, <, =)
      const isEqualCase = mode === 2 && getRandomInt(0, 2) === 0;
      const valA = shorter;
      const valB = isEqualCase ? shorterPadded : longer;

      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: { decimals: [valA, valB], highlightColumn: 'tenths', padZeros: false }
      };

      if (mode === 0) {
        answer = valA;
        acceptedAnswers = [valA, shorterPadded];
        askText = `Which decimal is greater: ${valA} or ${valB}?`;
        solutionSteps = `Step 1: Rewrite ${valA} as ${shorterPadded}.\\nStep 2: Comparing tenths, ${t} > ${t - 1}, so ${valA} is greater.`;
        hint = `Compare digits from left to right, starting with Ones, then Tenths.`;
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(answer, [
            { value: valB, defect: 'LONGER_DECIMAL_IS_LARGER' },
            { value: `${w}.${t}0`, defect: 'EQUIVALENT_CONFUSION' },
            { value: `${w}.${t + 1}`, defect: 'CARELESS_READING' }
          ]);
        }
      } else if (mode === 1) {
        answer = valB;
        acceptedAnswers = [valB];
        askText = `Which decimal is smaller: ${valA} or ${valB}?`;
        solutionSteps = `Step 1: Rewrite ${valA} as ${shorterPadded}.\\nStep 2: Comparing tenths, ${t - 1} < ${t}, so ${valB} is smaller.`;
        hint = `Compare the tenths place first; ${t - 1} tenths is smaller than ${t} tenths.`;
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(answer, [
            { value: valA, defect: 'SHORTER_DECIMAL_IS_SMALLER' },
            { value: `${w}.${t - 1}`, defect: 'TRUNCATED_DIGITS' },
            { value: `${w}.${t}0`, defect: 'CARELESS_READING' }
          ]);
        }
      } else {
        const sym = isEqualCase ? '=' : '>';
        answer = sym;
        acceptedAnswers = [sym];
        askText = `Compare ${valA} ____ ${valB}. Choose >, <, or =.`;
        solutionSteps = isEqualCase
          ? `Step 1: Trailing zeros after the decimal point do not change the value, so ${valA} = ${valB}.`
          : `Step 1: ${valA} = ${shorterPadded}. Since ${t} tenths > ${t - 1} tenths, ${valA} > ${valB}.`;
        hint = `Align the decimal points and pad with trailing zeros to compare.`;
        if (isMCQ) {
          mcqData = buildFourUniqueOptions(sym, [
            { value: '<', defect: 'LONGER_DECIMAL_IS_LARGER' },
            { value: '=', defect: 'IGNORED_PLACE_VALUE' },
            { value: '>', defect: 'REVERSED_INEQUALITY' }
          ]);
        }
      }
    }
  } else if (variant === 'foundation_ordering_four_decimals') {
    const w = getRandomInt(1, 7);
    const dSmall = getRandomInt(1, 4);
    const dLarge = dSmall + getRandomInt(2, 4);
    const a = `${w}.00${dSmall}`; // smallest
    const b = `${w}.0${dSmall}`;  // 2nd smallest
    const c = `${w}.${dSmall}`;   // 3rd smallest
    const d = `${w}.${dLarge}0${dSmall}`; // greatest
    const ascList = [a, b, c, d];
    const descList = [...ascList].reverse();
    const shuffled = [...ascList].sort(() => Math.random() - 0.5);

    if (isStructure) {
      const rankLabels = ['smallest', '2nd smallest', '3rd smallest', 'greatest'];
      const pairs = [
        [3, 0], [3, 1], [3, 2],
        [2, 0], [2, 1], [1, 0]
      ];
      const [hiIdx, loIdx] = pairs[getRandomInt(0, pairs.length - 1)];
      const hiVal = ascList[hiIdx];
      const loVal = ascList[loIdx];
      const hiLabel = rankLabels[hiIdx];
      const loLabel = rankLabels[loIdx];
      const diffStr = fmtDec(Number(hiVal) - Number(loVal), 3);

      const isAsc = getRandomInt(0, 1) === 0;
      const orderedList = isAsc ? ascList : descList;
      const orderText = isAsc ? 'smallest to greatest' : 'greatest to smallest';

      answer = diffStr;
      acceptedAnswers = [diffStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Decimals: ${shuffled.join(', ')}. Invent a creative story where ${names[0]} records these four decimals and compares them. CRITICAL: You MUST end questionText with this exact final question sentence: "What is the difference between the ${hiLabel} and ${loLabel} decimals?"`;
      solutionSteps = `Step 1: Ordered from ${orderText}: ${orderedList.join(', ')}.\\nStep 2: Identify the ${hiLabel} (${hiVal}) and ${loLabel} (${loVal}) decimals.\\nStep 3: Difference = ${hiVal} - ${loVal} = ${diffStr}.`;
      hint = `Align all decimal points and order the four decimals first, then subtract the ${loLabel} from the ${hiLabel}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: `Arrange the decimals from ${orderText} (separated by commas):`, expectedAnswer: orderedList.join(', '), acceptedAnswers: listVariants(orderedList) },
          { label: `Write the equation to find the difference between the ${hiLabel} and ${loLabel} decimals:`, expectedAnswer: `${hiVal} - ${loVal} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(hiVal, loVal, diffStr) },
          { label: 'Final Answer:', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      const isAsc = getRandomInt(0, 1) === 0;
      const targetList = isAsc ? ascList : descList;
      answer = targetList.join(', ');
      acceptedAnswers = listVariants(targetList);
      askText = `Arrange the following decimals from ${isAsc ? 'smallest to greatest' : 'greatest to smallest'}: ${shuffled.join(', ')}`;
      solutionSteps = `Step 1: Align the decimal points: ${a}, ${b}, ${c}, ${d}.\\nStep 2: Ordered ${isAsc ? 'ascending' : 'descending'}: ${answer}.`;
      hint = `Compare the tenths digit first, then hundredths, then thousandths.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: { decimals: shuffled, highlightColumn: 'tenths', padZeros: false }
      };
      if (isMCQ) {
        const w1 = [...targetList].reverse().join(', ');
        const w2 = [c, b, a, d].join(', ');
        const w3 = [a, c, b, d].join(', ');
        mcqData = buildFourUniqueOptions(answer, [
          { value: w1, defect: 'REVERSED_ORDER' },
          { value: w2, defect: 'LONGER_DECIMAL_IS_LARGER' },
          { value: w3, defect: 'PLACE_VALUE_ALIGNMENT_ERROR' }
        ]);
      }
    }
  } else if (variant === 'foundation_number_line_comparison') {
    const w = getRandomInt(1, 5);
    const t = getRandomInt(1, 7);
    const startVal = Number((w + t * 0.1).toFixed(2));
    const endVal = Number((startVal + 0.15).toFixed(2));
    const idxA = getRandomInt(2, 4);
    const idxB = getRandomInt(6, 9);
    const idxC = getRandomInt(11, 13);
    const valA = Number((startVal + idxA * 0.01).toFixed(2));
    const valB = Number((startVal + idxB * 0.01).toFixed(2));
    const valC = Number((startVal + idxC * 0.01).toFixed(2));

    if (isStructure) {
      const offB = fmtDec(valB - valA, 2);
      const offC = fmtDec(endVal - valC, 2);
      const isAsc = getRandomInt(0, 1) === 0;
      const ordered = isAsc ? [valA, valB, valC] : [valC, valB, valA];
      const orderText = isAsc ? 'smallest to greatest' : 'greatest to smallest';

      answer = ordered.join(', ');
      acceptedAnswers = listVariants(ordered.map(String));
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Number line from ${startVal} to ${endVal}: Pin A is at ${valA}, Pin B is ${offB} to the right of Pin A, and Pin C is ${offC} to the left of ${endVal}. Invent a creative story around locating and ordering these three pins. CRITICAL: You MUST end questionText with this exact final question sentence: "Order the values of the three pins from ${orderText}."`;
      solutionSteps = `Step 1: Pin B = ${valA} + ${offB} = ${valB}.\\nStep 2: Pin C = ${endVal} - ${offC} = ${valC}.\\nStep 3: Ordered from ${orderText}: ${answer}.`;
      hint = `Add ${offB} to ${valA} for Pin B, subtract ${offC} from ${endVal} for Pin C, then order all three values.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the value of Pin B:', expectedAnswer: `${valA} + ${offB} = ${valB}`, acceptedAnswers: makeDecimalAddEq(valA, offB, valB) },
          { label: 'Write the equation to find the value of Pin C:', expectedAnswer: `${endVal} - ${offC} = ${valC}`, acceptedAnswers: makeDecimalSubEq(endVal, offC, valC) },
          { label: `Final Answer (Order from ${orderText}, separated by commas):`, expectedAnswer: answer, acceptedAnswers: acceptedAnswers }
        ]
      };
    } else {
      const askGreatest = getRandomInt(0, 1) === 0;
      answer = askGreatest ? String(valC) : String(valA);
      acceptedAnswers = [answer];
      askText = `Pins A (${valA}), B (${valB}), and C (${valC}) are shown on the number line. What is the value of the ${askGreatest ? 'greatest' : 'smallest'} pin?`;
      solutionSteps = `Step 1: Numbers increase from left to right on a number line.\\nStep 2: The ${askGreatest ? 'rightmost (greatest)' : 'leftmost (smallest)'} pin is ${answer}.`;
      hint = `On a horizontal number line, values increase as you move to the right.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: {
          startVal,
          endVal,
          divisions: 15,
          markers: [
            { label: `A (${valA})`, value: valA, isHidden: false },
            { label: `B (${valB})`, value: valB, isHidden: false },
            { label: `C (${valC})`, value: valC, isHidden: false }
          ]
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: String(valB), defect: 'PICKED_MIDDLE_VALUE' },
          { value: askGreatest ? String(valA) : String(valC), defect: 'CONFUSED_GREATEST_AND_SMALLEST' },
          { value: String(startVal), defect: 'PICKED_ENDPOINT' }
        ]);
      }
    }
  } else if (variant === 'foundation_three_measurement_extrema') {
    const w = getRandomInt(1, 5);
    const d1 = getRandomInt(1, 4);
    const d2 = d1 + getRandomInt(1, 3);
    const unit = ['kg', 'm', 'L'][getRandomInt(0, 2)];
    const minVal = `${w}.0${d1}${d2}`;
    const midVal = `${w}.${d1}0${d2}`;
    const maxVal = `${w}.${d2}${d1}`;
    const vals = [maxVal, midVal, minVal].sort(() => Math.random() - 0.5);
    const diffStr = fmtDec(Number(maxVal) - Number(minVal), 3);

    answer = diffStr;
    acceptedAnswers = [diffStr, `${diffStr} ${unit}`];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Three measurements: ${vals.map(v => `${v} ${unit}`).join(', ')}. Invent a creative story where ${names[0]} compares these three measurements and finds the difference between the greatest and least measurements. Final question: What is the difference between the greatest and least measurements?`;
      solutionSteps = `Step 1: Greatest = ${maxVal} ${unit}, Least = ${minVal} ${unit}.\\nStep 2: Difference = ${maxVal} - ${minVal} = ${diffStr} ${unit}.`;
      hint = `Compare the tenths digits first to identify the greatest and least measurements.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Identify the greatest and least measurements (separated by a comma):', expectedAnswer: `${maxVal}, ${minVal}`, acceptedAnswers: listVariants([maxVal, minVal]) },
          { label: 'Write the equation to find the difference between them:', expectedAnswer: `${maxVal} - ${minVal} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(maxVal, minVal, diffStr) },
          { label: `Final Answer (${unit}):`, expectedAnswer: diffStr, acceptedAnswers: acceptedAnswers }
        ]
      };
    } else {
      askText = `Given the measurements ${vals.map(v => `${v} ${unit}`).join(', ')}, find the difference between the greatest and the least measurements.`;
      solutionSteps = `Step 1: Greatest = ${maxVal} ${unit}, Least = ${minVal} ${unit}.\\nStep 2: ${maxVal} - ${minVal} = ${diffStr} ${unit}.`;
      hint = `Align the decimal points to spot the largest and smallest values.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: { decimals: vals, highlightColumn: 'tenths', padZeros: false }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(diffStr, [
          { value: fmtDec(Number(maxVal) - Number(midVal), 3), defect: 'COMPARED_WRONG_PAIR' },
          { value: fmtDec(Number(midVal) - Number(minVal), 3), defect: 'COMPARED_WRONG_PAIR' },
          { value: fmtDec(Number(diffStr) + 0.01, 3), defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else {
    // foundation_missing_digit_inequality
    const w = getRandomInt(2, 8);
    const t = getRandomInt(2, 7);
    const hRef = getRandomInt(2, 7);
    const thA = getRandomInt(1, 4);
    const thB = thA + getRandomInt(2, 4); // thA < thB
    const smallestDigit = hRef + 1;
    const validDec = `${w}.${t}${smallestDigit}${thA}`;
    const refDec = `${w}.${t}${hRef}${thB}`;
    const diffStr = fmtDec(Number(validDec) - Number(refDec), 3);

    if (isStructure) {
      answer = diffStr;
      acceptedAnswers = [diffStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Inequality: ${w}.${t}?${thA} > ${refDec}. Invent a creative story where ${names[0]} finds the smallest possible digit for "?" in the hundredths place and then finds the difference between the resulting decimal and ${refDec}. Final question: What is the difference between the two decimals?`;
      solutionSteps = `Step 1: Since ${thA} < ${thB}, the hundredths digit must be greater than ${hRef}. The smallest valid digit is ${smallestDigit}.\\nStep 2: Difference = ${validDec} - ${refDec} = ${diffStr}.`;
      hint = `Because ${thA} thousandths < ${thB} thousandths, the hundredths digit cannot equal ${hRef}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'State the smallest possible digit for the hundredths place:', expectedAnswer: String(smallestDigit), acceptedAnswers: [String(smallestDigit)] },
          { label: 'Write the equation to find the difference between the two decimals:', expectedAnswer: `${validDec} - ${refDec} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(validDec, refDec, diffStr) },
          { label: 'Final Answer:', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      answer = String(smallestDigit);
      acceptedAnswers = [answer];
      askText = `What is the smallest possible digit for "?" so that ${w}.${t}?${thA} > ${refDec}?`;
      solutionSteps = `Step 1: Ones (${w}) and tenths (${t}) are equal.\\nStep 2: Since thousandths ${thA} < ${thB}, "?" must be > ${hRef}, so the smallest digit is ${smallestDigit}.`;
      hint = `Check whether the thousandths digit on the left is larger or smaller than on the right.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: {
          decimals: [validDec, refDec],
          highlightColumn: 'hundredths',
          padZeros: false,
          hiddenCells: [[0, 'hundredths']]
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: String(hRef), defect: 'IGNORED_THOUSANDTHS_TIEBREAKER' },
          { value: String(Math.min(9, smallestDigit + 1)), defect: 'NOT_SMALLEST_VALID_DIGIT' },
          { value: '9', defect: 'PICKED_GREATEST_INSTEAD' }
        ]);
      }
    }
  }

  return buildComparisonPromptPayload({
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
