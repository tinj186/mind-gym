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
    ? 'advanced_digit_card_ordering'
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

  if (variant === 'advanced_digit_card_ordering') {
    const d1 = getRandomInt(1, 3);
    const d2 = d1 + getRandomInt(1, 2);
    const d3 = d2 + getRandomInt(2, 3);
    const cards = [0, d1, d2, d3, '.'];
    // Greatest < d3 -> d2 . d3 d1 0 (or d2.d3d1)
    const greatest = `${d2}.${d3}${d1}0`;
    const greatestTrim = `${d2}.${d3}${d1}`;
    // Smallest > d1 -> d1 . 0 d2 d3
    const smallest = `${d1}.0${d2}${d3}`;
    const diffStr = fmtDec(Number(greatest) - Number(smallest), 3);

    answer = diffStr;
    acceptedAnswers = [diffStr];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Digit cards: 0, ${d1}, ${d2}, ${d3} and a decimal point card. Invent a creative story where ${names[0]} forms the greatest 3-d.p. number less than ${d3} and the smallest 3-d.p. number greater than ${d1}, then finds their difference. Final question: What is the difference between the two numbers?`;
      solutionSteps = `Step 1: Greatest < ${d3}: ${greatestTrim} (from ${d2}.${d3}${d1}0).\\nStep 2: Smallest > ${d1}: ${smallest}.\\nStep 3: Difference = ${greatestTrim} - ${smallest} = ${diffStr}.`;
      hint = `Use ${d2} in the ones place for the greatest number < ${d3}, and ${d1} in the ones place for the smallest number > ${d1}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the greatest constrained decimal:', expectedAnswer: greatestTrim, acceptedAnswers: [greatestTrim, greatest] },
          { label: 'Write the smallest constrained decimal:', expectedAnswer: smallest, acceptedAnswers: [smallest] },
          { label: 'Write the equation to find the difference between them:', expectedAnswer: `${greatestTrim} - ${smallest} = ${diffStr}`, acceptedAnswers: [...makeDecimalSubEq(greatestTrim, smallest, diffStr), ...makeDecimalSubEq(greatest, smallest, diffStr)] },
          { label: 'Final Answer:', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      askText = `Using the cards 0, ${d1}, ${d2}, ${d3} and ".", find the difference between the greatest decimal less than ${d3} and the smallest 3-decimal-place number greater than ${d1}.`;
      solutionSteps = `Step 1: Greatest < ${d3} is ${greatestTrim}.\\nStep 2: Smallest > ${d1} is ${smallest}.\\nStep 3: ${greatestTrim} - ${smallest} = ${diffStr}.`;
      hint = `Construct both constrained decimals first, then subtract.`;
      visualEngineObj = {
        componentToRender: 'DIGIT_CARD_SORTER',
        componentData: { cards, condition: `Greatest < ${d3} & Smallest > ${d1}` }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(diffStr, [
          { value: fmtDec(Number(`${d3}.${d2}${d1}`) - Number(smallest), 3), defect: 'VIOLATED_LESS_THAN_BOUND' },
          { value: fmtDec(Number(greatestTrim) - Number(`0.${d1}${d2}${d3}`), 3), defect: 'VIOLATED_GREATER_THAN_BOUND' },
          { value: fmtDec(Number(diffStr) + 0.1, 3), defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else if (variant === 'advanced_double_inequality_digit') {
    const w = getRandomInt(2, 7);
    const t = getRandomInt(2, 6);
    const hMin = getRandomInt(6, 7); // valid digits: hMin, hMin+1 (or up to 9)
    const valid1 = hMin;
    const valid2 = hMin + 1;
    const lowBound = `${w}.${t}${hMin}2`;
    const highBound = `${w}.${t}${valid2}8`;
    const maskedMid = `${w}.${t}?5`;
    const dec1 = `${w}.${t}${valid1}5`;
    const dec2 = `${w}.${t}${valid2}5`;
    const diffStr = fmtDec(Number(dec2) - Number(dec1), 3);

    if (isStructure) {
      answer = diffStr;
      acceptedAnswers = [diffStr];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Double inequality: ${lowBound} < ${maskedMid} < ${highBound}. Invent a creative story where ${names[0]} finds all valid digits for "?" in the hundredths place and calculates the difference between the largest and smallest valid decimals formed. Final question: What is the difference between the largest and smallest valid decimals?`;
      solutionSteps = `Step 1: Since ${w}.${t}?5 must lie strictly between ${lowBound} and ${highBound}, "?" can be ${valid1} or ${valid2}.\\nStep 2: Difference = ${dec2} - ${dec1} = ${diffStr}.`;
      hint = `Check the hundredths and thousandths digits at both bounds.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'List all possible digits for the hundredths place (separated by a comma):', expectedAnswer: `${valid1}, ${valid2}`, acceptedAnswers: listVariants([String(valid1), String(valid2)]) },
          { label: 'Write the equation to find the difference between the largest and smallest valid decimals:', expectedAnswer: `${dec2} - ${dec1} = ${diffStr}`, acceptedAnswers: makeDecimalSubEq(dec2, dec1, diffStr) },
          { label: 'Final Answer:', expectedAnswer: diffStr, acceptedAnswers: [diffStr] }
        ]
      };
    } else {
      answer = `${valid1}, ${valid2}`;
      acceptedAnswers = listVariants([String(valid1), String(valid2)]);
      askText = `Find all possible digits for "?" such that ${lowBound} < ${maskedMid} < ${highBound}.`;
      solutionSteps = `Step 1: Test ${valid1}: ${lowBound} < ${dec1} < ${highBound} (true).\\nStep 2: Test ${valid2}: ${lowBound} < ${dec2} < ${highBound} (true).`;
      hint = `Compare the thousandths digit 5 against the lower and upper bounds.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: { decimals: [lowBound, dec1, highBound], highlightColumn: 'hundredths', padZeros: false, hiddenCells: [[1, 'hundredths']] }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: `${valid1}`, defect: 'MISSED_SECOND_VALID_DIGIT' },
          { value: `${valid1 - 1}, ${valid1}, ${valid2}`, defect: 'LOWER_BOUND_ERROR' },
          { value: `${valid1}, ${valid2}, ${Math.min(9, valid2 + 1)}`, defect: 'UPPER_BOUND_ERROR' }
        ]);
      }
    }
  } else if (variant === 'advanced_unequal_unit_ordering') {
    const w = getRandomInt(2, 5);
    const grams = [400, 500, 600][getRandomInt(0, 2)];
    const compoundStr = `${w} kg ${grams} g`;
    const compoundDec = fmtDec(w + grams / 1000, 3);
    const fracChoices = [
      { str: `${w} 1/4 kg`, dec: `${w}.25` },
      { str: `${w} 1/5 kg`, dec: `${w}.2` },
      { str: `${w} 3/4 kg`, dec: `${w}.75` }
    ];
    const pickedFrac = fracChoices[getRandomInt(0, fracChoices.length - 1)];
    const smallDec = `${w}.085`;
    const midDec = `${w}.355`;

    const allFour = [
      { orig: `${smallDec} kg`, dec: smallDec, val: Number(smallDec) },
      { orig: pickedFrac.str, dec: pickedFrac.dec, val: Number(pickedFrac.dec) },
      { orig: `${midDec} kg`, dec: midDec, val: Number(midDec) },
      { orig: compoundStr, dec: compoundDec, val: Number(compoundDec) }
    ].sort((a, b) => a.val - b.val);

    const orderedDecs = allFour.map(x => x.dec);
    answer = orderedDecs.join(', ');
    acceptedAnswers = [...listVariants(orderedDecs), ...listVariants(allFour.map(x => x.orig))];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Four masses: ${smallDec} kg, ${compoundStr}, ${pickedFrac.str}, ${midDec} kg. Invent a creative story where ${names[0]} converts all masses to decimals in kg and orders them from smallest to greatest. Final question: Order all four masses in kg (as decimals) from smallest to greatest.`;
      solutionSteps = `Step 1: ${compoundStr} = ${compoundDec} kg, ${pickedFrac.str} = ${pickedFrac.dec} kg.\\nStep 2: Ordered from smallest to greatest: ${answer}.`;
      hint = `1 kg = 1000 g, and convert the fraction to a decimal out of 100.`;

      const steps = [
        { label: 'Convert the compound and fractional measurements to decimals in kg (separated by a comma):', expectedAnswer: `${compoundDec}, ${pickedFrac.dec}`, acceptedAnswers: listVariants([compoundDec, pickedFrac.dec]) },
        { label: 'Order all four measurements in kg from smallest to greatest (as decimals):', expectedAnswer: answer, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'COMPARISON_UNIT_ORDERING',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: 'Compound', value: compoundDec, displayValue: compoundStr, relation: 'BASE' },
            { id: 'B', name: 'Mixed Frac', value: pickedFrac.dec, displayValue: pickedFrac.str, relativeTo: 'Compound', relation: 'FEWER' }
          ],
          target: { type: 'ORDER', label: 'Order (kg)' },
          steps
        },
        steps
      };
    } else {
      const shuffledOrig = [...allFour].sort(() => Math.random() - 0.5).map(x => x.orig);
      askText = `Arrange the following masses from smallest to greatest (write in kg decimals): ${shuffledOrig.join(', ')}`;
      solutionSteps = `Step 1: Convert all to kg decimals: ${compoundDec}, ${pickedFrac.dec}, ${smallDec}, ${midDec}.\\nStep 2: Ordered: ${answer}.`;
      hint = `Convert grams and fractions to decimals in kg first.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: [...orderedDecs].reverse().join(', '), defect: 'REVERSED_ORDER' },
          { value: [smallDec, midDec, pickedFrac.dec, compoundDec].join(', '), defect: 'FRACTION_CONVERSION_ERROR' },
          { value: [pickedFrac.dec, smallDec, midDec, compoundDec].join(', '), defect: 'PLACE_VALUE_ALIGNMENT_ERROR' }
        ]);
      }
    }
  } else if (variant === 'advanced_transfer_before_after') {
    const aStart = Number((getRandomInt(3, 5) + getRandomInt(35, 65) / 100).toFixed(2));
    const bStart = Number((aStart - getRandomInt(30, 50) / 100).toFixed(2));
    const transfer = Number((getRandomInt(30, 45) / 100).toFixed(2));
    const aEnd = Number((aStart - transfer).toFixed(2));
    const bEnd = Number((bStart + transfer).toFixed(2));
    const diffEnd = fmtDec(Math.abs(bEnd - aEnd), 2);

    answer = diffEnd;
    acceptedAnswers = [diffEnd, `${diffEnd} L`];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Container A has ${aStart} L and Container B has ${bStart} L. ${transfer} L is poured from A into B. Invent a creative story around this transfer. Final question: What is the difference between the two containers after the transfer?`;
      solutionSteps = `Step 1: A after = ${aStart} - ${transfer} = ${aEnd} L.\\nStep 2: B after = ${bStart} + ${transfer} = ${bEnd} L.\\nStep 3: Difference = ${Math.max(aEnd, bEnd)} - ${Math.min(aEnd, bEnd)} = ${diffEnd} L.`;
      hint = `Subtract ${transfer} from A and add ${transfer} to B, then find the difference.`;

      const maxAfter = Math.max(aEnd, bEnd);
      const minAfter = Math.min(aEnd, bEnd);
      const steps = [
        { label: "Write the equation to find Container A's new volume:", expectedAnswer: `${aStart} - ${transfer} = ${aEnd}`, acceptedAnswers: makeDecimalSubEq(aStart, transfer, aEnd) },
        { label: "Write the equation to find Container B's new volume:", expectedAnswer: `${bStart} + ${transfer} = ${bEnd}`, acceptedAnswers: makeDecimalAddEq(bStart, transfer, bEnd) },
        { label: 'Write the equation to find the new difference between the two containers:', expectedAnswer: `${maxAfter} - ${minAfter} = ${diffEnd}`, acceptedAnswers: makeDecimalSubEq(maxAfter, minAfter, diffEnd) }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'BEFORE_AFTER_TRANSFER',
          correctModelType: 'BEFORE_AFTER',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: 'Container A', initialValue: String(aStart), finalValue: '?' },
            { id: 'B', name: 'Container B', initialValue: String(bStart), finalValue: '?' }
          ],
          transferAmount: String(transfer),
          transferFrom: 'Container A',
          transferTo: 'Container B',
          target: { type: 'DIFFERENCE', label: 'New Difference (L)' },
          steps
        },
        steps
      };
    } else {
      askText = `Container A holds ${aStart} L and Container B holds ${bStart} L. If ${transfer} L is poured from A to B, what is the difference between their volumes now?`;
      solutionSteps = `Step 1: A = ${aEnd} L, B = ${bEnd} L.\\nStep 2: Difference = ${diffEnd} L.`;
      hint = `Update both containers first before finding the difference.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(diffEnd, [
          { value: fmtDec(aStart - bStart, 2), defect: 'USED_INITIAL_DIFFERENCE' },
          { value: fmtDec(transfer, 2), defect: 'USED_TRANSFER_AMOUNT' },
          { value: fmtDec(Number(diffEnd) + 0.1, 2), defect: 'CARELESS_CALCULATION' }
        ]);
      }
    }
  } else {
    // advanced_deductive_ranking
    const qVal = Number((getRandomInt(1, 5) + getRandomInt(2, 6) * 0.1).toFixed(1));
    const pOff = Number((getRandomInt(12, 24) * 0.01).toFixed(2));
    const halfOff = Number((pOff / 2).toFixed(3));
    const sOff = Number((getRandomInt(15, 35) * 0.001).toFixed(3));
    const pVal = Number((qVal + pOff).toFixed(3));
    const rVal = Number((qVal + halfOff).toFixed(3));
    const sVal = Number((qVal - sOff).toFixed(3));
    const orderStr = 'P, R, Q, S';

    answer = orderStr;
    acceptedAnswers = [orderStr, 'P,R,Q,S'];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values P, Q, R, S: Q = ${qVal}, P is ${pOff} more than Q, R is halfway between P and Q, S is ${sOff} less than Q. Invent a creative clue-deduction story. Final question: Order P, Q, R, and S from greatest to smallest.`;
      solutionSteps = `Step 1: P = ${qVal} + ${pOff} = ${pVal}.\\nStep 2: R = ${qVal} + ${halfOff} = ${rVal}.\\nStep 3: S = ${qVal} - ${sOff} = ${sVal}.\\nStep 4: Order greatest to smallest: P, R, Q, S.`;
      hint = `Find P, R, and S from Q = ${qVal}, then rank them from greatest to smallest.`;

      const steps = [
        { label: 'Write the equation to find P:', expectedAnswer: `${qVal} + ${pOff} = ${pVal}`, acceptedAnswers: makeDecimalAddEq(qVal, pOff, pVal) },
        { label: 'Write the equation to find R (halfway between P and Q):', expectedAnswer: `${qVal} + ${halfOff} = ${rVal}`, acceptedAnswers: makeDecimalAddEq(qVal, halfOff, rVal) },
        { label: 'Write the equation to find S:', expectedAnswer: `${qVal} - ${sOff} = ${sVal}`, acceptedAnswers: makeDecimalSubEq(qVal, sOff, sVal) },
        { label: 'Order P, Q, R, and S from greatest to smallest:', expectedAnswer: orderStr, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'COMPARISON_DEDUCTIVE_RANKING',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'Q', name: 'Q', value: String(qVal), displayValue: String(qVal), relation: 'BASE' },
            { id: 'P', name: 'P', value: '?', displayValue: '?', relativeTo: 'Q', relation: 'MORE', difference: String(pOff) }
          ],
          target: { type: 'ORDER', label: 'Greatest to Smallest' },
          steps
        },
        steps
      };
    } else {
      askText = `Q = ${qVal}. P is ${pOff} more than Q. R is halfway between P and Q. S is ${sOff} less than Q. Order P, Q, R, and S from greatest to smallest.`;
      solutionSteps = `Step 1: P = ${pVal}, R = ${rVal}, Q = ${qVal}, S = ${sVal}.\\nStep 2: Greatest to smallest: P, R, Q, S.`;
      hint = `Calculate P, R, and S first.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(orderStr, [
          { value: 'S, Q, R, P', defect: 'REVERSED_ORDER' },
          { value: 'P, Q, R, S', defect: 'PLACED_R_OUT_OF_ORDER' },
          { value: 'R, P, Q, S', defect: 'MISREAD_HALFWAY_CLUE' }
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
