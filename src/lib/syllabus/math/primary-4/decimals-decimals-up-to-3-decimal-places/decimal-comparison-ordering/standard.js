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
    ? 'standard_decimal_fraction_ordering'
    : activeVariant;

  const names = getRandomNames(4);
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

  if (variant === 'standard_decimal_fraction_ordering') {
    const w = getRandomInt(1, 4);
    const fracChoices = [
      { str: `${w} 3/8`, dec: Number((w + 0.375).toFixed(3)) },
      { str: `${w} 2/5`, dec: Number((w + 0.4).toFixed(3)) },
      { str: `${w} 3/4`, dec: Number((w + 0.75).toFixed(3)) },
      { str: `${w} 1/8`, dec: Number((w + 0.125).toFixed(3)) },
      { str: `${w} 7/20`, dec: Number((w + 0.35).toFixed(3)) }
    ];
    const picked = fracChoices[getRandomInt(0, fracChoices.length - 1)];
    const smallerDec = fmtDec(picked.dec - 0.07, 3);
    const midDec = fmtDec(picked.dec - 0.025, 3);
    const largerDec = fmtDec(picked.dec + 0.03, 3);

    const orderedThree = [
      { orig: smallerDec, val: Number(smallerDec) },
      { orig: midDec, val: Number(midDec) },
      { orig: picked.str, val: picked.dec }
    ].sort((a, b) => a.val - b.val).map(x => x.orig);

    if (isStructure) {
      answer = orderedThree.join(', ');
      acceptedAnswers = listVariants(orderedThree);
      const decStr = String(picked.dec);
      const inputPool = [midDec, picked.str, smallerDec];
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Values: ${inputPool.join(', ')}. Invent a creative story where ${names[0]} converts ${picked.str} to a decimal and orders all three values from smallest to greatest. Final question: Arrange the three values in their original form from smallest to greatest.`;
      solutionSteps = `Step 1: Convert ${picked.str} to a decimal: ${decStr}.\\nStep 2: Compare ${smallerDec}, ${midDec}, ${decStr} -> ordered: ${answer}.`;
      hint = `Convert the mixed number to a decimal first, then compare all three decimals.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Convert the mixed number to a decimal:', expectedAnswer: decStr, acceptedAnswers: [decStr] },
          { label: 'Arrange the three values in their original form from smallest to greatest (separated by commas):', expectedAnswer: answer, acceptedAnswers: acceptedAnswers }
        ]
      };
    } else {
      const items4 = [
        { orig: smallerDec, val: Number(smallerDec) },
        { orig: midDec, val: Number(midDec) },
        { orig: picked.str, val: picked.dec },
        { orig: largerDec, val: Number(largerDec) }
      ];
      const isAsc = getRandomInt(0, 1) === 0;
      const sorted4 = [...items4].sort((a, b) => (isAsc ? a.val - b.val : b.val - a.val)).map(x => x.orig);
      const shuffled4 = [...items4].sort(() => Math.random() - 0.5).map(x => x.orig);
      answer = sorted4.join(', ');
      acceptedAnswers = listVariants(sorted4);

      askText = `Arrange the following from ${isAsc ? 'smallest to greatest' : 'greatest to smallest'}: ${shuffled4.join(', ')}`;
      solutionSteps = `Step 1: Convert ${picked.str} = ${picked.dec}.\\nStep 2: Ordered ${isAsc ? 'ascending' : 'descending'}: ${answer}.`;
      hint = `Convert ${picked.str} to a decimal first, then align all decimal points.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(answer, [
          { value: [...sorted4].reverse().join(', '), defect: 'REVERSED_ORDER' },
          { value: [picked.str, smallerDec, midDec, largerDec].join(', '), defect: 'FRACTION_COMPARISON_ERROR' },
          { value: [smallerDec, picked.str, midDec, largerDec].join(', '), defect: 'PLACE_VALUE_ALIGNMENT_ERROR' }
        ]);
      }
    }
  } else if (variant === 'standard_strictly_between_bounds') {
    const w = getRandomInt(1, 6);
    const t = getRandomInt(1, 8);
    const h = getRandomInt(1, 7);
    const low = Number((w + t * 0.1 + h * 0.01).toFixed(2));
    const high = Number((low + 0.01).toFixed(2));
    const mid = Number((low + 0.005).toFixed(3));
    const lowStr = String(low);
    const highStr = String(high);
    const midStr = String(mid);

    answer = midStr;
    acceptedAnswers = [midStr];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Bounds: ${lowStr} and ${highStr}. Invent a creative story where ${names[0]} finds the exact halfway decimal between ${lowStr} and ${highStr}. Final question: What decimal is exactly halfway between ${lowStr} and ${highStr}?`;
      solutionSteps = `Step 1: Difference = ${highStr} - ${lowStr} = 0.01.\\nStep 2: Half of 0.01 is 0.005. Midpoint = ${lowStr} + 0.005 = ${midStr}.`;
      hint = `Think of ${lowStr} as ${low.toFixed(3)} and ${highStr} as ${high.toFixed(3)}.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the difference between the two bounds:', expectedAnswer: `${highStr} - ${lowStr} = 0.01`, acceptedAnswers: makeDecimalSubEq(highStr, lowStr, '0.01') },
          { label: 'Write the equation to find the midpoint (halfway between them):', expectedAnswer: `${lowStr} + 0.005 = ${midStr}`, acceptedAnswers: makeDecimalAddEq(lowStr, '0.005', midStr) },
          { label: 'Final Answer:', expectedAnswer: midStr, acceptedAnswers: [midStr] }
        ]
      };
    } else {
      askText = `Find the decimal that is halfway between ${lowStr} and ${highStr}.`;
      solutionSteps = `Step 1: Rewrite with 3 d.p.: ${low.toFixed(3)} and ${high.toFixed(3)}.\\nStep 2: Halfway between them is ${midStr}.`;
      hint = `Half of 0.01 (10 thousandths) is 0.005 (5 thousandths).`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: {
          startVal: low,
          endVal: high,
          divisions: 10,
          targetIndex: 5,
          highlightRange: { start: low, end: high }
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(midStr, [
          { value: fmtDec(low + 0.05, 3), defect: 'DECIMAL_PLACE_SHIFT' },
          { value: fmtDec(low + 0.001, 3), defect: 'NOT_MIDPOINT' },
          { value: fmtDec(high + 0.005, 3), defect: 'OUTSIDE_BOUNDS' }
        ]);
      }
    }
  } else if (variant === 'standard_race_time_ordering') {
    const baseSec = getRandomInt(11, 18);
    const t = getRandomInt(2, 6);
    const fastest = `${baseSec}.0${t + 2}`;
    const second = `${baseSec}.${t}`;
    const third = `${baseSec}.${t}05`;
    const fourth = `${baseSec}.${t + 1}5`;
    const orderedAsc = [fastest, second, third, fourth];
    const shuffled = [...orderedAsc].sort(() => Math.random() - 0.5);
    const marginStr = fmtDec(Number(second) - Number(fastest), 3);

    if (isStructure) {
      answer = marginStr;
      acceptedAnswers = [marginStr, `${marginStr} s`];
      askText = `STORY: Characters: ${names.join(', ')}, Setting: ${setting}. Race times (seconds): ${shuffled.join(', ')}. Invent a creative race/timed-event story where smaller times mean faster ranks. Final question: How many seconds faster was 1st place than 2nd place?`;
      solutionSteps = `Step 1: Ordered fastest to slowest: ${orderedAsc.join(', ')}.\\nStep 2: 1st place (${fastest} s) vs 2nd place (${second} s): ${second} - ${fastest} = ${marginStr} s.`;
      hint = `In a race, the smallest decimal time is 1st place (fastest).`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Order the values from smallest to greatest (separated by commas):', expectedAnswer: orderedAsc.join(', '), acceptedAnswers: listVariants(orderedAsc) },
          { label: 'Write the equation to find the difference between the two target values:', expectedAnswer: `${second} - ${fastest} = ${marginStr}`, acceptedAnswers: makeDecimalSubEq(second, fastest, marginStr) },
          { label: 'Final Answer:', expectedAnswer: marginStr, acceptedAnswers: acceptedAnswers }
        ]
      };
    } else {
      answer = fastest;
      acceptedAnswers = [fastest, `${fastest} s`];
      askText = `Four runners recorded times of ${shuffled.map(x => `${x} s`).join(', ')}. Which time won 1st place (fastest)?`;
      solutionSteps = `Step 1: Fastest means the smallest time.\\nStep 2: Comparing tenths, ${fastest} s is the smallest.`;
      hint = `Look for the smallest decimal — smaller time means faster!`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_PLACE_VALUE_ALIGNER',
        componentData: { decimals: shuffled, highlightColumn: 'tenths', padZeros: false }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(fastest, [
          { value: fourth, defect: 'PICKED_LARGEST_AS_FASTEST' },
          { value: second, defect: 'PLACE_VALUE_ALIGNMENT_ERROR' },
          { value: third, defect: 'LONGER_DECIMAL_IS_SMALLER' }
        ]);
      }
    }
  } else if (variant === 'standard_closest_to_benchmark') {
    const bench = getRandomInt(3, 8);
    const benchStr = `${bench}.0`;
    const candA = fmtDec(bench - 0.08, 2);
    const candB = fmtDec(bench + 0.065, 3);
    const candC = fmtDec(bench + 0.09, 2);
    const cands = [candA, candB, candC].sort(() => Math.random() - 0.5);

    answer = candB;
    acceptedAnswers = [candB];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Target benchmark: ${benchStr}. Candidates: ${cands.join(', ')}. Invent a creative story where ${names[0]} tests which value is closest to ${benchStr}. Final question: Which decimal is closest to ${benchStr}?`;
      solutionSteps = `Step 1: Distance of ${candA} from ${benchStr}: ${benchStr} - ${candA} = 0.08.\\nStep 2: Distance of ${candB} from ${benchStr}: ${candB} - ${benchStr} = 0.065.\\nStep 3: Since 0.065 < 0.08 < 0.09, ${candB} is closest.`;
      hint = `Find the positive distance of each candidate from ${benchStr} and pick the smallest distance.`;

      inputRequirementObj = {
        inputType: 'MULTI_STEP_INPUT',
        steps: [
          { label: 'Write the equation to find the distance from the target for the smaller candidate:', expectedAnswer: `${benchStr} - ${candA} = 0.08`, acceptedAnswers: makeDecimalSubEq(benchStr, candA, '0.08') },
          { label: 'Write the equation to find the distance from the target for the closest larger candidate:', expectedAnswer: `${candB} - ${benchStr} = 0.065`, acceptedAnswers: makeDecimalSubEq(candB, benchStr, '0.065') },
          { label: 'Final Answer (Closest decimal):', expectedAnswer: candB, acceptedAnswers: [candB] }
        ]
      };
    } else {
      askText = `Which decimal is closest to ${benchStr}: ${cands.join(', ')}?`;
      solutionSteps = `Step 1: Distances from ${benchStr}: |${candA} - ${benchStr}| = 0.08, |${candB} - ${benchStr}| = 0.065, |${candC} - ${benchStr}| = 0.09.\\nStep 2: ${candB} has the smallest distance (0.065).`;
      hint = `Compare how far each number is from ${benchStr}.`;
      visualEngineObj = {
        componentToRender: 'DECIMAL_NUMBER_LINE',
        componentData: {
          startVal: Number((bench - 0.1).toFixed(1)),
          endVal: Number((bench + 0.1).toFixed(1)),
          divisions: 20,
          midLabel: benchStr,
          markers: [
            { label: candA, value: Number(candA) },
            { label: candB, value: Number(candB) },
            { label: candC, value: Number(candC) }
          ]
        }
      };
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(candB, [
          { value: candA, defect: 'DISTANCE_COMPARISON_ERROR' },
          { value: candC, defect: 'PICKED_LARGEST' },
          { value: benchStr, defect: 'PICKED_BENCHMARK' }
        ]);
      }
    }
  } else {
    // standard_comparative_chain_ordering
    const valA = Number((getRandomInt(3, 7) + getRandomInt(20, 45) / 100).toFixed(2));
    const offsetB = Number((getRandomInt(25, 48) / 100).toFixed(2));
    const offsetC = Number((offsetB + getRandomInt(10, 22) / 100).toFixed(2));
    const valB = Number((valA - offsetB).toFixed(2));
    const valC = Number((valB + offsetC).toFixed(2));
    const orderStr = 'B, A, C';

    answer = orderStr;
    acceptedAnswers = [orderStr, 'B,A,C', `${valB}, ${valA}, ${valC}`];

    if (isStructure) {
      askText = `STORY: Character: ${names[0]}, Setting: ${setting}, Context item: ${item}. Quantities A, B, and C: A = ${valA}, B is ${offsetB} less than A, and C is ${offsetC} more than B. Invent a creative story comparing A, B, and C. Final question: Order A, B, and C from smallest to greatest.`;
      solutionSteps = `Step 1: B = ${valA} - ${offsetB} = ${valB}.\\nStep 2: C = ${valB} + ${offsetC} = ${valC}.\\nStep 3: Since ${valB} < ${valA} < ${valC}, the order is B, A, C.`;
      hint = `Find B first, then find C, and compare all three values.`;

      const steps = [
        { label: 'Write the equation to find Entity B:', expectedAnswer: `${valA} - ${offsetB} = ${valB}`, acceptedAnswers: makeDecimalSubEq(valA, offsetB, valB) },
        { label: 'Write the equation to find Entity C:', expectedAnswer: `${valB} + ${offsetC} = ${valC}`, acceptedAnswers: makeDecimalAddEq(valB, offsetC, valC) },
        { label: 'Order A, B, and C from smallest to greatest:', expectedAnswer: orderStr, acceptedAnswers: acceptedAnswers }
      ];
      inputRequirementObj = {
        inputType: 'INTERACTIVE_BAR_BUILDER',
        barBuilderConfig: {
          problemType: 'COMPARISON_CHAIN_3_ENTITIES',
          correctModelType: 'COMPARISON',
          modelOptions: ALL_MODEL_OPTIONS,
          entities: [
            { id: 'A', name: 'A', value: String(valA), displayValue: String(valA), relation: 'BASE' },
            { id: 'B', name: 'B', value: '?', displayValue: '?', relativeTo: 'A', relation: 'FEWER', difference: String(offsetB) },
            { id: 'C', name: 'C', value: '?', displayValue: '?', relativeTo: 'B', relation: 'MORE', difference: String(offsetC) }
          ],
          target: { type: 'ORDER', label: 'Smallest to Greatest' },
          steps
        },
        steps
      };
    } else {
      askText = `A = ${valA}. B is ${offsetB} less than A. C is ${offsetC} more than B. Order A, B, and C from smallest to greatest.`;
      solutionSteps = `Step 1: B = ${valA} - ${offsetB} = ${valB}.\\nStep 2: C = ${valB} + ${offsetC} = ${valC}.\\nStep 3: Order: B, A, C.`;
      hint = `Calculate B and C first before ordering.`;
      if (isMCQ) {
        mcqData = buildFourUniqueOptions(orderStr, [
          { value: 'C, A, B', defect: 'REVERSED_ORDER' },
          { value: 'B, C, A', defect: 'COMPARISON_ERROR' },
          { value: 'A, B, C', defect: 'ASSUMED_INITIAL_ORDER' }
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
