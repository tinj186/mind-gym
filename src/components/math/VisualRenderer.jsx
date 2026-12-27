"use client";

import React, { lazy, Suspense } from 'react';
import IconGrid from '@/components/math/modules/IconGrid';

// Core context blocks
export const ESSENTIAL_VISUALS = [
  "ORDINAL_LINE", "GROUPING_WORKSPACE", "NUMBER_CARDS", 
  "NUMBER_BOND", "NUMBER_PATTERN", "BASE_TEN_BLOCKS", 
  "SINGAPORE_MONEY", "MEASUREMENT_UNIT", "MEASUREMENT_RULER", "CLOCK_DISPLAY",
  "SHAPE_DISPLAY", "SHAPE_3D", "SHAPE_3D_PATTERN", "PLACE_VALUE_CHART", "VERTICAL_ALGORITHM", "VERTICAL_ALGORITHM_GRID", "AREA_MODEL_MULTIPLICATION", "AREA_MODEL_DIVISION", "LONG_DIVISION", "LONG_DIVISION_GRID",
  "GRID_DISPLAY", "GRID_DRAWING_CANVAS", "FRACTION_DISPLAY", "FRACTION_PIZZA_VISUALIZER", "FRACTION_BAR_VISUALIZER",
  "MASS_SCALE", "VOLUME_BEAKER", "STATIC_IMAGE", "HTML_CONTENT", "BAR_MODEL", "FACT_TRIANGLE",
  "SQUARE_GRID_SHAPE", "GEOMETRY_POLYGON", "AREA_PERIMETER_EXPLORER", "ANGLE_VISUALIZER", "LINE_AND_POLYGON",
  "BAR_GRAPH", "BAR_GRAPH_VISUALIZER", "NUMBER_LINE", "DECIMAL_NUMBER_LINE", "NUMBER_SEQUENCE_BLOCKS", "TABLE_PATTERN_VISUALIZER",
  "GRID_ARRAY", "GRID_ARRAY_VISUALIZER", "FACTOR_RAINBOW", "FACTOR_RAINBOW_VISUALIZER",
  "VENN_DIAGRAM", "VENN_DIAGRAM_VISUALIZER", "REPEATING_PATTERN", "REPEATING_PATTERN_VISUALIZER",
  "PLACE_VALUE_DISK_GRID", "THOUSANDTHS_GRID_10X10", "DECIMAL_PLACE_VALUE_ALIGNER"
  // "PICTURE_GRAPH_DISPLAY" // Not essential, lazy-loaded
];

// 🚀 Lazy-loaded modules (Only downloaded by the browser if the question requires it)
const BarGraphVisualizer = lazy(() => import('./modules/BarGraphVisualizer'));
const VennDiagramVisualizer = lazy(() => import('./modules/VennDiagramVisualizer'));
const RepeatingPatternVisualizer = lazy(() => import('./modules/RepeatingPatternVisualizer'));
const AreaModelMultiplication = lazy(() => import('./modules/AreaModelMultiplication'));
const AreaModelDivision = lazy(() => import('./modules/AreaModelDivision'));
const MeasurementUnit = lazy(() => import('./modules/MeasurementUnit'));
const MeasurementRuler = lazy(() => import('./modules/MeasurementRuler'));
const MassScale = lazy(() => import('./modules/MassScale'));
const VolumeBeaker = lazy(() => import('./modules/VolumeBeaker'));
const SingaporeMoney = lazy(() => import('./modules/SingaporeMoney'));
const CountingObjects = lazy(() => import('./modules/CountingObjects'));
const NumberCards = lazy(() => import('./modules/NumberCards'));
const NumberPattern = lazy(() => import('./modules/NumberPattern'));
const EqualGroups = lazy(() => import('./modules/EqualGroups'));
const GroupingWorkspaceModule = lazy(() => import('./modules/GroupingWorkspace'));
const OrdinalLine = lazy(() => import('./modules/OrdinalLine'));
const BaseTenBlocks = lazy(() => import('./modules/BaseTenBlocks'));
const NumberBond = lazy(() => import('./modules/NumberBond'));
const FactTriangle = lazy(() => import('./modules/FactTriangle'));
const Shape = lazy(() => import('./modules/Shape'));
const PlaceValueChart = lazy(() => import('./modules/PlaceValueChart'));
const ThousandthsGrid = lazy(() => import('./modules/ThousandthsGrid'));
const DecimalPlaceValueAligner = lazy(() => import('./modules/DecimalPlaceValueAligner'));
const ClockDisplay = lazy(() => import('./modules/ClockDisplay'));
const ShapeDisplay = lazy(() => import('./modules/ShapeDisplay'));
const Shape3D = lazy(() => import('./modules/Shape3D'));
const Shape3DPattern = lazy(() => import('./modules/Shape3DPattern'));
const CompositeShape3D = lazy(() => import('./modules/CompositeShape3D'));
const PictureGraphDisplay = lazy(() => import('./modules/PictureGraphDisplay'));
const CrossOutGroup = lazy(() => import('./modules/CrossOutGroup'));
const TwoSetComparison = lazy(() => import('./modules/TwoSetComparison'));
const TFMatrixTable = lazy(() => import('./modules/TFMatrixTable'));
const VerticalAlgorithm = lazy(() => import('./modules/VerticalAlgorithm'));
const LongDivision = lazy(() => import('./modules/LongDivision'));
const DiagramRenderer = lazy(() => import('./modules/DiagramRenderer'));
const BarModelRenderer = lazy(() => import('./modules/BarModelRenderer'));
const FractionEquivalence = lazy(() => import('./modules/FractionEquivalence'));
const GridDisplay = lazy(() => import('./modules/GridDisplay'));
const GridDrawingCanvas = lazy(() => import('./modules/GridDrawingCanvas'));
const FractionDisplay = lazy(() => import('./modules/FractionDisplay'));
const SquareGridShape = lazy(() => import('./modules/SquareGridShape'));
const GeometryPolygon = lazy(() => import('./modules/GeometryPolygon'));
const TimeLine = lazy(() => import('./modules/TimeLine'));
const Timetable = lazy(() => import('./modules/Timetable'));
const AreaPerimeterExplorer = lazy(() => import('./modules/AreaPerimeterExplorer'));
const AngleVisualizer = lazy(() => import('./modules/AngleVisualizer'));
const LineAndPolygonVisualizer = lazy(() => import('./modules/LineAndPolygonVisualizer'));
const NumberLine = lazy(() => import('./modules/NumberLine'));
const NumberSequenceBlocks = lazy(() => import('./modules/NumberSequenceBlocks'));
const TablePatternVisualizer = lazy(() => import('./modules/TablePatternVisualizer'));
const FactorRainbow = lazy(() => import('./modules/FactorRainbow'));
const GridArrayVisualizer = lazy(() => import('./modules/GridArrayVisualizer'));
const InteractiveScribbleCanvas = lazy(() => import('./modules/InteractiveScribbleCanvas'));

export default function VisualRenderer({ type, ...props }) {
  const activeType = (
    type || 
    props.visualEngine?.componentToRender || 
    props.data?.type || 
    "").toString().toUpperCase().trim().replace(/[\s-]/g, '_');

  if (!activeType || activeType === "NONE" || activeType === "") return null;

  return (
    <div data-math-visual="true" className="text-slate-900 dark:bg-slate-100 dark:rounded-2xl dark:p-2">
      <Suspense fallback={
        <div className="text-center text-[10px] font-black uppercase text-slate-300 tracking-widest animate-pulse py-6">
          Loading Layout Engine Component...
        </div>
      }>
      {(() => {
        switch (activeType) {
          case 'TIMETABLE': return <Timetable data={props.visualEngine?.componentData || props.data} />;
          case 'AREA_PERIMETER_EXPLORER': return <AreaPerimeterExplorer {...props} data={props.visualEngine?.componentData || props.data} />;
          case 'TIMELINE': return <TimeLine data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'MEASUREMENT_UNIT': return <MeasurementUnit {...props} />;
          case 'MEASUREMENT_RULER': return <MeasurementRuler {...props} />;
          case 'MASS_SCALE': return <MassScale {...props} />;
          case 'VOLUME_BEAKER': return <VolumeBeaker {...props} />;
          case 'CLOCK_DISPLAY': return <ClockDisplay {...props} />;
          case 'SINGAPORE_MONEY': return <SingaporeMoney {...props} />;
          case 'COUNTING_OBJECTS': 
            return <CountingObjects {...props} isQuestion={props.attempts === 0} />;
          case 'RENDER_ICON_GRID':
          case 'ICON_GRID':
            return <IconGrid data={props.data} modelData={props.modelData} visualProps={props.visualProps} />;
          case 'MULTI_COMPONENT': {
            const data = props.visualEngine?.componentData || props.data || {};
            return (
              <div className={`flex flex-col sm:flex-row gap-6 md:gap-12 justify-center items-center flex-wrap ${data.className || ''}`}>
                {data.components?.map((comp, idx) => (
                  <div key={idx} className={comp.componentData?.className || ""}>
                    <VisualRenderer 
                      {...props} 
                      visualEngine={comp} 
                      data={comp.componentData} 
                      hideCardStyles={comp.componentData?.hideCardStyles ?? props.hideCardStyles} 
                    />
                  </div>
                ))}
              </div>
            );
          }
          case 'NUMBER_CARDS':
          case 'DIGIT_CARD_SORTER': return <NumberCards {...props} data={props.visualEngine?.componentData || props.data} />;
          case 'NUMBER_PATTERN': return <NumberPattern {...props} />;
          case 'NUMBER_SEQUENCE_BLOCKS': return <NumberSequenceBlocks data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'TABLE_PATTERN_VISUALIZER': return <TablePatternVisualizer data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'NUMBER_LINE':
          case 'NUMBER_LINE_ADVANCED':
          case 'DECIMAL_NUMBER_LINE': return <NumberLine data={props.visualEngine?.componentData || props.data} />;
          case 'EQUAL_GROUPS': return <EqualGroups {...props} />;
          case 'GROUPING_WORKSPACE': return <GroupingWorkspaceModule {...props} />;
          case 'ORDINAL_LINE': return <OrdinalLine {...props} />;
          case 'BASE_TEN_BLOCKS': return <BaseTenBlocks {...props} />;
          case 'NUMBER_BOND': return <NumberBond {...props} />;
          case 'FACT_TRIANGLE': return <FactTriangle data={props.visualEngine?.componentData || props.data} />;
          case 'FACTOR_RAINBOW':
          case 'FACTOR_RAINBOW_VISUALIZER': return <FactorRainbow data={props.visualEngine?.componentData || props.data} />;
          case 'VENN_DIAGRAM':
          case 'VENN_DIAGRAM_VISUALIZER': return <VennDiagramVisualizer data={props.visualEngine?.componentData || props.data} />;
          case 'REPEATING_PATTERN':
          case 'REPEATING_PATTERN_VISUALIZER': return <RepeatingPatternVisualizer data={props.visualEngine?.componentData || props.data} />;
          case 'GRID_ARRAY':
          case 'GRID_ARRAY_VISUALIZER': return <GridArrayVisualizer data={props.visualEngine?.componentData || props.data} />;
          case 'PLACE_VALUE_CHART':
          case 'PLACE_VALUE_DISK_GRID': return <PlaceValueChart data={props.visualEngine?.componentData || props.data} />;
          case 'THOUSANDTHS_GRID_10X10': return <ThousandthsGrid data={props.visualEngine?.componentData || props.data} />;
          case 'DECIMAL_PLACE_VALUE_ALIGNER': return <DecimalPlaceValueAligner data={props.visualEngine?.componentData || props.data} />;
          case 'SHAPE': return <Shape {...props} />;
          case 'SHAPE_3D': return <Shape3D data={props.visualEngine?.componentData || props.data} />;
          case 'SHAPE_3D_PATTERN': return <Shape3DPattern data={props.visualEngine?.componentData || props.data} />;
          case 'COMPOSITE_SHAPE_3D': return <CompositeShape3D data={props.visualEngine?.componentData || props.data} />;
          case 'SHAPE_DISPLAY': return <ShapeDisplay data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'GRID_DISPLAY': return <GridDisplay data={props.visualEngine?.componentData || props.data} />;
          case 'GRID_DRAWING_CANVAS': return <GridDrawingCanvas data={props.visualEngine?.componentData || props.data} onSubmit={props.onSubmitGrid} onChange={props.onChangeGrid} disabled={props.disabled} />;
          case 'INTERACTIVE_SCRIBBLE_CANVAS':
          case 'SCRIBBLE_CANVAS': return <InteractiveScribbleCanvas data={props.visualEngine?.componentData || props.data} disabled={props.disabled} />;
          case 'PICTURE_GRAPH_DISPLAY': return <PictureGraphDisplay data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'CROSS_OUT_GROUP': {
            const data = props.visualEngine?.componentData || props.data || {};
            return <CrossOutGroup totalItems={data.totalItems} crossedItems={data.crossedItems} selectedIcon={data.icon} />;
          }
          case 'TWO_SET_COMPARISON': {
            const data = props.visualEngine?.componentData || props.data || {};
            return <TwoSetComparison setA={data.setA} setB={data.setB} />;
          }
          case 'TF_MATRIX_TABLE': {
            const data = props.visualEngine?.componentData || props.data || {};
            return <TFMatrixTable statements={data.statements} entities={data.entities} />;
          }
          case 'VERTICAL_ALGORITHM':
          case 'VERTICAL_ALGORITHM_GRID': return <VerticalAlgorithm data={props.visualEngine?.componentData || props.data} />;
          case 'AREA_MODEL_MULTIPLICATION': return <AreaModelMultiplication data={props.visualEngine?.componentData || props.data} />;
          case 'AREA_MODEL_DIVISION': return <AreaModelDivision data={props.visualEngine?.componentData || props.data} />;
          case 'LONG_DIVISION':
          case 'LONG_DIVISION_GRID': return <LongDivision data={props.visualEngine?.componentData || props.data} />;
          case 'DIAGRAM_RENDERER': return <DiagramRenderer data={props.visualEngine?.componentData || props.data} />;
          case 'BAR_MODEL':
          case 'BAR_MODEL_COMPARISON': return <BarModelRenderer data={props.visualEngine?.componentData || props.data} toolState={props.toolState} />;
          case 'FRACTION_EQUIVALENCE':
          case 'DECIMAL_TO_FRACTION_BRIDGE': return <FractionEquivalence data={props.visualEngine?.componentData || props.data} />;
          case 'FRACTION_DISPLAY':
          case 'FRACTION_PIZZA_VISUALIZER':
          case 'FRACTION_BAR_VISUALIZER': return <FractionDisplay data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'SQUARE_GRID_SHAPE': return <SquareGridShape data={props.visualEngine?.componentData || props.data} />;
          case 'GEOMETRY_POLYGON': return <GeometryPolygon data={props.visualEngine?.componentData || props.data} />;
          case 'ANGLE_VISUALIZER': return <AngleVisualizer data={props.visualEngine?.componentData || props.data} />;
          case 'LINE_AND_POLYGON': return <LineAndPolygonVisualizer data={props.visualEngine?.componentData || props.data} />;
          case 'BAR_GRAPH':
          case 'BAR_GRAPH_VISUALIZER': return <BarGraphVisualizer data={props.visualEngine?.componentData || props.data} hideCardStyles={props.hideCardStyles} />;
          case 'STATIC_IMAGE': {
            const data = props.visualEngine?.componentData || props.data || {};
            return (
              <div className="flex justify-center items-center p-4">
                <img src={data.src} alt={data.alt} className={data.className || "max-h-48 object-contain"} />
              </div>
            );
          }
          case 'HTML_CONTENT': {
            const data = props.visualEngine?.componentData || props.data || {};
            return (
              <div 
                className={data.className || "flex justify-center items-center p-4"}
                dangerouslySetInnerHTML={{ __html: data.html || "" }}
              />
            );
          }
          
          default:
            return (
              <div className="text-center space-y-2 py-4">
                <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Unknown Visual Signature</p>
                <code className="text-[10px] bg-white p-2 rounded-lg text-slate-400 block max-w-xs mx-auto overflow-x-auto">
                  {JSON.stringify(props.data)}
                </code>
              </div>
            );
        }
      })()}
      </Suspense>
    </div>
  );
}