import React, { useMemo, useRef, useState } from "react";
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import type {
  CellMark,
  HintStep,
  StarBattlePuzzle,
} from "@seorilabs/product-core";
import type { StargapPalette } from "../theme/tokens";

interface PuzzleBoardProps {
  puzzle: StarBattlePuzzle;
  marks: readonly CellMark[];
  conflictCells: readonly number[];
  highlightConflicts: boolean;
  activeHint: HintStep | null;
  availableWidth?: number;
  availableHeight?: number;
  palette: StargapPalette;
  onCellTap: (index: number) => void;
  onDragCross: (indices: number[], paint: "cross" | "empty") => void;
  getCellA11yLabel: (row: number, col: number, mark: CellMark) => string;
}

export function PuzzleBoard({
  puzzle,
  marks,
  conflictCells,
  highlightConflicts,
  activeHint,
  availableWidth,
  availableHeight,
  palette,
  onCellTap,
  onDragCross,
  getCellA11yLabel,
}: PuzzleBoardProps) {
  const { width, height } = useWindowDimensions();
  const { size, regions } = puzzle;

  // Dynamically fit exact measured board container (never overflows 360x640 even with HintBanner open)
  const boardPx = useMemo(() => {
    const maxByWidth =
      availableWidth && availableWidth > 120
        ? Math.floor(availableWidth - 28)
        : Math.floor(width - 28);
    const maxByHeight =
      availableHeight && availableHeight > 120
        ? Math.floor(availableHeight - 30)
        : Math.floor(height - (activeHint ? 415 : 320));
    const maxFit = Math.min(maxByWidth, Math.max(120, maxByHeight), 416);
    const snapped = Math.floor(maxFit / size) * size;
    return Math.max(size * 12, snapped);
  }, [activeHint, availableHeight, availableWidth, height, size, width]);

  const cellPx = boardPx / size;
  const conflictSet = useMemo(
    () => (highlightConflicts ? new Set(conflictCells) : new Set<number>()),
    [conflictCells, highlightConflicts],
  );
  const hintHighlightSet = useMemo(
    () => new Set(activeHint?.highlightCells ?? []),
    [activeHint],
  );
  const hintTargetSet = useMemo(
    () => new Set(activeHint?.targetCells ?? []),
    [activeHint],
  );

  const [dragPreview, setDragPreview] = useState<number[]>([]);
  const dragCellsRef = useRef<Set<number>>(new Set());
  const dragPaintRef = useRef<"cross" | "empty">("cross");
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const boardOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const boardViewRef = useRef<React.ComponentRef<typeof View>>(null);

  const cellFromPagePoint = (pageX: number, pageY: number): number | null => {
    const relX = pageX - boardOriginRef.current.x;
    const relY = pageY - boardOriginRef.current.y;
    if (relX < 0 || relY < 0 || relX >= boardPx || relY >= boardPx) return null;
    const col = Math.floor(relX / cellPx);
    const row = Math.floor(relY / cellPx);
    if (row < 0 || row >= size || col < 0 || col >= size) return null;
    return row * size + col;
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponderCapture: (evt) => {
          touchStartRef.current = {
            x: evt.nativeEvent.pageX,
            y: evt.nativeEvent.pageY,
          };
          return false;
        },
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_evt, gesture) =>
          Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8,
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          Math.abs(gesture.dx) > 8 || Math.abs(gesture.dy) > 8,
        onPanResponderGrant: (evt, gesture) => {
          const origin = touchStartRef.current;
          const startPageX = origin ? origin.x : gesture.x0;
          const startPageY = origin ? origin.y : gesture.y0;
          const curPageX = evt.nativeEvent.pageX;
          const curPageY = evt.nativeEvent.pageY;
          const recordPoints = () => {
            const startIdx = cellFromPagePoint(startPageX, startPageY);
            const curIdx = cellFromPagePoint(curPageX, curPageY);
            dragCellsRef.current = new Set();
            const anchorIdx = startIdx ?? curIdx;
            if (anchorIdx !== null) {
              dragPaintRef.current = marks[anchorIdx] === "cross" ? "empty" : "cross";
            }
            if (startIdx !== null) {
              dragCellsRef.current.add(startIdx);
            }
            if (curIdx !== null) {
              dragCellsRef.current.add(curIdx);
            }
            setDragPreview(Array.from(dragCellsRef.current));
          };
          if (boardViewRef.current?.measureInWindow) {
            boardViewRef.current.measureInWindow((x: number, y: number) => {
              boardOriginRef.current = { x, y };
              recordPoints();
            });
          } else {
            recordPoints();
          }
        },
        onPanResponderMove: (evt) => {
          const idx = cellFromPagePoint(evt.nativeEvent.pageX, evt.nativeEvent.pageY);
          if (idx !== null && !dragCellsRef.current.has(idx)) {
            dragCellsRef.current.add(idx);
            setDragPreview(Array.from(dragCellsRef.current));
          }
        },
        onPanResponderRelease: () => {
          const cells = Array.from(dragCellsRef.current);
          dragCellsRef.current = new Set();
          setDragPreview([]);
          if (cells.length > 0) {
            onDragCross(cells, dragPaintRef.current);
          }
        },
        onPanResponderTerminate: () => {
          dragCellsRef.current = new Set();
          setDragPreview([]);
        },
      }),
    [boardPx, cellPx, marks, onDragCross, size],
  );

  const dragPreviewSet = useMemo(() => new Set(dragPreview), [dragPreview]);

  const starFontSize = Math.max(14, Math.round(cellPx * 0.56));
  const crossFontSize = Math.max(12, Math.round(cellPx * 0.44));
  const autoCrossFontSize = Math.max(11, Math.round(cellPx * 0.38));

  return (
    <View
      style={[
        styles.outerFrame,
        {
          borderColor: palette.regionBorder,
          backgroundColor: palette.surface,
          width: boardPx + 6,
          height: boardPx + 6,
        },
      ]}
    >
      <View
        ref={boardViewRef}
        testID="stargap-board"
        style={[styles.grid, { width: boardPx, height: boardPx }]}
        {...panResponder.panHandlers}
      >
        {Array.from({ length: size }, (_, row) => (
          <View key={row} style={styles.row}>
            {Array.from({ length: size }, (_, col) => {
              const idx = row * size + col;
              const reg = regions[idx] ?? 0;
              const mark = marks[idx] ?? "empty";
              const isConflict = conflictSet.has(idx);
              const isHintTarget = hintTargetSet.has(idx);
              const isHintHighlight = hintHighlightSet.has(idx);
              const isDragged = dragPreviewSet.has(idx);

              const sameTop = row === 0 || regions[(row - 1) * size + col] === reg;
              const sameLeft = col === 0 || regions[row * size + (col - 1)] === reg;

              const tint = palette.regionTints[reg % palette.regionTints.length] ?? palette.surface;
              const bgColor = isConflict
                ? palette.dangerSoft
                : isHintTarget
                  ? palette.hintTargetBg
                  : isDragged
                    ? palette.goldSoft
                    : tint;

              const showGhostStar =
                isHintTarget && mark === "empty" && activeHint?.action === "place_star";
              const showGhostCross =
                isHintTarget && mark === "empty" && activeHint?.action === "mark_cross";

              return (
                <Pressable
                  key={idx}
                  testID={`cell-${idx}`}
                  onPress={() => onCellTap(idx)}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={getCellA11yLabel(row + 1, col + 1, mark)}
                  style={[
                    styles.cell,
                    {
                      width: cellPx,
                      height: cellPx,
                      backgroundColor: bgColor,
                      borderTopWidth: row === 0 ? 0 : sameTop ? 0.75 : 2.5,
                      borderLeftWidth: col === 0 ? 0 : sameLeft ? 0.75 : 2.5,
                      borderTopColor: sameTop ? palette.cellBorder : palette.regionBorder,
                      borderLeftColor: sameLeft ? palette.cellBorder : palette.regionBorder,
                    },
                  ]}
                >
                  {isHintHighlight && !isHintTarget ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.hintHighlightOverlay,
                        { borderColor: palette.hintBorder },
                      ]}
                    />
                  ) : null}

                  {isHintTarget ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.hintTargetRing,
                        { borderColor: palette.hintBorder },
                      ]}
                    />
                  ) : null}

                  {isConflict ? (
                    <View
                      pointerEvents="none"
                      testID={`cell-conflict-${idx}`}
                      style={[
                        styles.conflictRing,
                        { borderColor: palette.danger },
                      ]}
                    >
                      <View
                        style={[
                          styles.conflictBadge,
                          { backgroundColor: palette.dangerActionBg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.conflictBang,
                            { color: palette.onDanger },
                          ]}
                        >
                          !
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {mark === "star" ? (
                    <View
                      style={[
                        styles.starHalo,
                        {
                          width: Math.round(cellPx * 0.74),
                          height: Math.round(cellPx * 0.74),
                          borderRadius: Math.round(cellPx * 0.37),
                          backgroundColor: isConflict ? "transparent" : palette.starHalo,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.starGlyph,
                          {
                            fontSize: starFontSize,
                            color: isConflict ? palette.danger : palette.starFill,
                          },
                        ]}
                      >
                        ★
                      </Text>
                    </View>
                  ) : mark === "cross" ? (
                    <Text
                      style={[
                        styles.crossGlyph,
                        { fontSize: crossFontSize, color: palette.crossInk },
                      ]}
                    >
                      ×
                    </Text>
                  ) : mark === "auto_cross" ? (
                    <Text
                      style={[
                        styles.autoCrossGlyph,
                        { fontSize: autoCrossFontSize, color: palette.autoCrossInk },
                      ]}
                    >
                      ×
                    </Text>
                  ) : showGhostStar ? (
                    <Text
                      style={[
                        styles.ghostGlyph,
                        { fontSize: starFontSize, color: palette.hintBorder },
                      ]}
                    >
                      ★
                    </Text>
                  ) : showGhostCross ? (
                    <Text
                      style={[
                        styles.ghostGlyph,
                        { fontSize: crossFontSize, color: palette.hintBorder },
                      ]}
                    >
                      ×
                    </Text>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerFrame: {
    borderWidth: 3,
    borderRadius: 12,
    overflow: "hidden",
    alignSelf: "center",
    shadowColor: "#0E1526",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  grid: {
    flexDirection: "column",
  },
  row: {
    flexDirection: "row",
  },
  cell: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  starHalo: {
    alignItems: "center",
    justifyContent: "center",
  },
  starGlyph: {
    fontWeight: "800",
    includeFontPadding: false,
  },
  crossGlyph: {
    fontWeight: "700",
    includeFontPadding: false,
  },
  autoCrossGlyph: {
    fontWeight: "500",
    opacity: 0.85,
    includeFontPadding: false,
  },
  ghostGlyph: {
    fontWeight: "800",
    opacity: 0.45,
    includeFontPadding: false,
  },
  conflictRing: {
    position: "absolute",
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderWidth: 2,
    borderRadius: 3,
  },
  conflictBadge: {
    position: "absolute",
    top: 1,
    right: 1,
    width: 12,
    height: 12,
    borderRadius: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  conflictBang: {
    fontSize: 9,
    fontWeight: "900",
    lineHeight: 11,
  },
  hintHighlightOverlay: {
    position: "absolute",
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderWidth: 1.5,
    opacity: 0.55,
    borderRadius: 2,
  },
  hintTargetRing: {
    position: "absolute",
    top: 1.5,
    left: 1.5,
    right: 1.5,
    bottom: 1.5,
    borderWidth: 2.5,
    borderRadius: 4,
  },
});
