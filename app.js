const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ANALYSIS_LONG_EDGE = 280;
const CROPPED_SOURCE_LONG_EDGE = 1800;
const SAMPLES_PER_CELL = 6;
const MAX_PHOTO_GRID_SIZE = 48;
const PALETTE_SIZE_BY_GRID = { 24: 16, 32: 20, 40: 26, 48: 32 };
const IS_DEVELOPMENT = typeof location !== "undefined" && ["127.0.0.1", "localhost"].includes(location.hostname);

const elements = {
  photoModeButton: document.querySelector("#photoModeButton"),
  resizeModeButton: document.querySelector("#resizeModeButton"),
  photoModeControls: document.querySelector("#photoModeControls"),
  resizeModeControls: document.querySelector("#resizeModeControls"),
  input: document.querySelector("#fileInput"),
  uploadBox: document.querySelector("#uploadBox"),
  fileCard: document.querySelector("#fileCard"),
  fileThumb: document.querySelector("#fileThumb"),
  fileName: document.querySelector("#fileName"),
  fileMeta: document.querySelector("#fileMeta"),
  adjustCropButton: document.querySelector("#adjustCropButton"),
  replaceButton: document.querySelector("#replaceButton"),
  error: document.querySelector("#errorMessage"),
  downloadButton: document.querySelector("#downloadButton"),
  previewStage: document.querySelector("#previewStage"),
  emptyState: document.querySelector("#emptyState"),
  loadingState: document.querySelector("#loadingState"),
  loadingText: document.querySelector("#loadingText"),
  previewError: document.querySelector("#previewError"),
  canvas: document.querySelector("#beadCanvas"),
  previewHint: document.querySelector("#previewHint"),
  gridBadge: document.querySelector("#gridBadge"),
  cropModal: document.querySelector("#cropModal"),
  cropFrame: document.querySelector("#cropFrame"),
  cropImage: document.querySelector("#cropImage"),
  cropAspect: document.querySelector("#cropAspect"),
  cropZoom: document.querySelector("#cropZoom"),
  zoomOutButton: document.querySelector("#zoomOutButton"),
  zoomInButton: document.querySelector("#zoomInButton"),
  closeCropButton: document.querySelector("#closeCropButton"),
  cancelCropButton: document.querySelector("#cancelCropButton"),
  applyCropButton: document.querySelector("#applyCropButton"),
  cropModalTitle: document.querySelector("#cropModalTitle"),
  cropModalDescription: document.querySelector("#cropModalDescription"),
  resizeInput: document.querySelector("#resizeFileInput"),
  resizeUploadBox: document.querySelector("#resizeUploadBox"),
  resizeFileCard: document.querySelector("#resizeFileCard"),
  resizeFileThumb: document.querySelector("#resizeFileThumb"),
  resizeFileName: document.querySelector("#resizeFileName"),
  resizeFileMeta: document.querySelector("#resizeFileMeta"),
  resizeReplaceButton: document.querySelector("#resizeReplaceButton"),
  selectPatternAreaButton: document.querySelector("#selectPatternAreaButton"),
  resizeError: document.querySelector("#resizeErrorMessage"),
  sourceGridWidth: document.querySelector("#sourceGridWidth"),
  sourceGridHeight: document.querySelector("#sourceGridHeight"),
  targetGridWidth: document.querySelector("#targetGridWidth"),
  targetGridHeight: document.querySelector("#targetGridHeight"),
  resizeGenerateButton: document.querySelector("#resizeGenerateButton"),
  resizeDownloadButton: document.querySelector("#resizeDownloadButton"),
  useCurrentPatternButton: document.querySelector("#useCurrentPatternButton"),
  reviewImportedPatternButton: document.querySelector("#reviewImportedPatternButton"),
  lockAspectRatio: document.querySelector("#lockAspectRatio"),
  ratioWarning: document.querySelector("#ratioWarning"),
  resizeScaleWarning: document.querySelector("#resizeScaleWarning"),
  resizeShrinkWarning: document.querySelector("#resizeShrinkWarning"),
  resizeRecommendation: document.querySelector("#resizeRecommendation"),
  resizeStrategy: document.querySelector("#resizeStrategy"),
  reviewResultButton: document.querySelector("#reviewResultButton"),
  manualReviewStatus: document.querySelector("#manualReviewStatus"),
  importReviewModal: document.querySelector("#importReviewModal"),
  importReviewTitle: document.querySelector("#importReviewTitle"),
  importReviewDescription: document.querySelector("#importReviewDescription"),
  importPalette: document.querySelector("#importPalette"),
  importReviewCanvas: document.querySelector("#importReviewCanvas"),
  importReviewOverlay: document.querySelector("#importReviewOverlay"),
  importCanvasShell: document.querySelector("#importCanvasShell"),
  importReviewStage: document.querySelector("#importReviewStage"),
  importCellInfo: document.querySelector("#importCellInfo"),
  importReviewSummary: document.querySelector("#importReviewSummary"),
  customImportColor: document.querySelector("#customImportColor"),
  addCustomImportColorButton: document.querySelector("#addCustomImportColorButton"),
  closeImportReviewButton: document.querySelector("#closeImportReviewButton"),
  cancelImportReviewButton: document.querySelector("#cancelImportReviewButton"),
  confirmImportReviewButton: document.querySelector("#confirmImportReviewButton"),
  importBrushSize: document.querySelector("#importBrushSize"),
  importRectangleMode: document.querySelector("#importRectangleMode"),
  undoImportButton: document.querySelector("#undoImportButton"),
  redoImportButton: document.querySelector("#redoImportButton"),
  zoomOutImportButton: document.querySelector("#zoomOutImportButton"),
  zoomInImportButton: document.querySelector("#zoomInImportButton"),
  fitImportButton: document.querySelector("#fitImportButton"),
  actualSizeImportButton: document.querySelector("#actualSizeImportButton"),
  importZoomLabel: document.querySelector("#importZoomLabel"),
  clearImportSelectionButton: document.querySelector("#clearImportSelectionButton"),
  restoreImportInitialButton: document.querySelector("#restoreImportInitialButton"),
  undoAllImportButton: document.querySelector("#undoAllImportButton"),
  resetImportConfirm: document.querySelector("#resetImportConfirm"),
  resetImportConfirmTitle: document.querySelector("#resetImportConfirmTitle"),
  resetImportConfirmDescription: document.querySelector("#resetImportConfirmDescription"),
  cancelResetImportButton: document.querySelector("#cancelResetImportButton"),
  confirmResetImportButton: document.querySelector("#confirmResetImportButton"),
  overwriteConfirmModal: document.querySelector("#overwriteConfirmModal"),
  cancelOverwriteButton: document.querySelector("#cancelOverwriteButton"),
  confirmOverwriteButton: document.querySelector("#confirmOverwriteButton"),
};

let currentMode = "photo";
let selectedImage = null;
let selectedFile = null;
let selectedFileUrl = null;
let hasGenerated = false;
let renderVersion = 0;
let loadVersion = 0;
let currentPattern = null;
let cropRect = null;
let cropMode = "auto";
let croppedCanvas = null;
let cropEditor = null;
let cropDragStart = null;
let cropEditorTarget = "photo";
let resizeImage = null;
let resizeFile = null;
let resizeFileUrl = null;
let sourcePattern = null;
let targetPattern = null;
let editedTargetPattern = null;
let resizeCropRect = null;
let resizeCropMode = "unselected";
let resizeCroppedCanvas = null;
let resizeLoadVersion = 0;
let resizeRenderVersion = 0;
let resizeSourceKind = "external";
let importReviewDocument = null;
let selectedImportPaletteIndex = -1;
let importReviewInitialDocument = null;
let importReviewTarget = "source";
let importEditor = null;
let pendingOverwriteAction = null;

function showError(message) {
  elements.error.textContent = message;
  elements.error.hidden = false;
}

function clearError() {
  elements.error.hidden = true;
  elements.error.textContent = "";
}

function validateFile(file) {
  if (!file) return "请先选择一张图片，再生成拼豆图纸。";
  if (!ACCEPTED_TYPES.has(file.type)) return "不支持该文件格式，请上传 JPG、PNG 或 WEBP 图片。";
  if (file.size > MAX_FILE_SIZE) return "图片大小超过 10MB，请选择更小的图片。";
  return "";
}

function formatBytes(bytes) {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

async function loadFile(file) {
  clearError();
  const error = validateFile(file);
  if (error) {
    showError(error);
    elements.input.value = "";
    return;
  }

  const version = ++loadVersion;
  setLoadingState("正在读取图片…");
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  } catch {
    URL.revokeObjectURL(url);
    if (version !== loadVersion) return;
    resetPreviewAfterFailure();
    showError("无法读取这张图片，请尝试换一张图片。 ");
    return;
  }

  if (version !== loadVersion) {
    URL.revokeObjectURL(url);
    return;
  }

  if (selectedFileUrl) URL.revokeObjectURL(selectedFileUrl);
  selectedFileUrl = url;
  selectedImage = image;
  selectedFile = file;
  cropMode = "auto";
  croppedCanvas = null;
  try {
    const detectedCrop = detectCropRegion(image);
    cropRect = normalizeCropRegion(detectedCrop, image.naturalWidth, image.naturalHeight);
  } catch (error) {
    console.warn("Automatic crop detection was skipped", error);
    cropRect = { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
  }
  elements.fileThumb.src = url;
  const displayName = normalizeFileName(file.name);
  elements.fileName.textContent = displayName;
  elements.fileName.title = displayName;
  elements.fileMeta.textContent = `${image.naturalWidth} × ${image.naturalHeight} · ${formatBytes(file.size)}`;
  elements.uploadBox.hidden = true;
  elements.fileCard.hidden = false;
  await renderBeadPattern();
}

function getGridSize() {
  return Number(document.querySelector('input[name="gridSize"]:checked').value);
}

function getOutputDimensions(image, longEdge) {
  const boundedLongEdge = Math.min(MAX_PHOTO_GRID_SIZE, Math.max(1, Math.round(Number(longEdge) || 1)));
  const ratio = image.naturalWidth / image.naturalHeight;
  if (ratio >= 1) return { columns: boundedLongEdge, rows: Math.max(1, Math.round(boundedLongEdge / ratio)) };
  return { columns: Math.max(1, Math.round(boundedLongEdge * ratio)), rows: boundedLongEdge };
}

function getDownloadFilename(fileName, columns, rows) {
  const baseName = normalizeFileName(fileName || "图片").replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]/g, "_");
  return `拼豆图纸_${baseName}_${columns}x${rows}.png`;
}

function normalizeFileName(fileName) {
  return String(fileName || "图片").normalize("NFC").replace(/[\u0000-\u001f\u007f]/g, "");
}

function validateGridDimensions(sourceWidth, sourceHeight, targetWidth, targetHeight) {
  const values = [sourceWidth, sourceHeight, targetWidth, targetHeight];
  if (values.some(value => value === "" || value === null || value === undefined)) return "请填写完整的原始格数和目标格数。";
  const numbers = values.map(Number);
  if (numbers.some(value => !Number.isInteger(value) || value < 1)) return "格数必须是大于 0 的整数。";
  if (numbers.some(value => value > 200)) return "单边格数暂时不能超过 200 格。";
  return "";
}

function extractGridCellColors(data, imageWidth, imageHeight, columns, rows) {
  const result = new Uint8ClampedArray(columns * rows * 4);
  const patchDefinitions = [
    [0.17, 0.17, 0.39, 0.39],
    [0.61, 0.17, 0.83, 0.39],
    [0.17, 0.61, 0.39, 0.83],
    [0.61, 0.61, 0.83, 0.83],
  ];

  const analyzeRegion = (cellLeft, cellTop, cellWidth, cellHeight, definition) => {
    const startX = clamp(Math.floor(cellLeft + cellWidth * definition[0]), 0, imageWidth - 1);
    const endX = clamp(Math.ceil(cellLeft + cellWidth * definition[2]), startX + 1, imageWidth);
    const startY = clamp(Math.floor(cellTop + cellHeight * definition[1]), 0, imageHeight - 1);
    const endY = clamp(Math.ceil(cellTop + cellHeight * definition[3]), startY + 1, imageHeight);
    const buckets = new Map();
    let darkCount = 0;
    let totalCount = 0;
    let luminanceSum = 0;
    let luminanceSquaredSum = 0;
    for (let y = startY; y < endY; y += 1) {
      for (let x = startX; x < endX; x += 1) {
        const sourceIndex = (y * imageWidth + x) * 4;
        const red = data[sourceIndex];
        const green = data[sourceIndex + 1];
        const blue = data[sourceIndex + 2];
        const luminance = red * 0.299 + green * 0.587 + blue * 0.114;
        totalCount += 1;
        luminanceSum += luminance;
        luminanceSquaredSum += luminance * luminance;
        if (luminance < 75) darkCount += 1;
        const key = `${red >> 4},${green >> 4},${blue >> 4}`;
        const bucket = buckets.get(key) || { count: 0, red: 0, green: 0, blue: 0, samples: [] };
        bucket.count += 1;
        bucket.red += red;
        bucket.green += green;
        bucket.blue += blue;
        bucket.samples.push([red, green, blue]);
        buckets.set(key, bucket);
      }
    }
    const dominant = Array.from(buckets.values()).sort((a, b) => b.count - a.count)[0];
    const mean = [dominant.red / dominant.count, dominant.green / dominant.count, dominant.blue / dominant.count];
    const color = dominant.samples.reduce((closest, sample) => (
      colorDistanceSquared(sample, mean) < colorDistanceSquared(closest, mean) ? sample : closest
    ));
    const luminanceMean = luminanceSum / totalCount;
    return {
      color,
      coverage: dominant.count / totalCount,
      darkRatio: darkCount / totalCount,
      luminanceVariance: luminanceSquaredSum / totalCount - luminanceMean * luminanceMean,
    };
  };

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const cellLeft = column * imageWidth / columns;
      const cellRight = (column + 1) * imageWidth / columns;
      const cellTop = row * imageHeight / rows;
      const cellBottom = (row + 1) * imageHeight / rows;
      const cellWidth = cellRight - cellLeft;
      const cellHeight = cellBottom - cellTop;
      const patchResults = patchDefinitions.map(definition => analyzeRegion(cellLeft, cellTop, cellWidth, cellHeight, definition));
      const interiorStats = analyzeRegion(cellLeft, cellTop, cellWidth, cellHeight, [0.15, 0.15, 0.85, 0.85]);
      const centerStats = analyzeRegion(cellLeft, cellTop, cellWidth, cellHeight, [0.36, 0.36, 0.64, 0.64]);

      const colorGroups = [];
      for (const patch of patchResults) {
        let group = colorGroups.find(candidate => colorDistanceSquared(candidate.seed, patch.color) <= 30 * 30 * 3);
        if (!group) {
          group = { seed: patch.color, patches: [], coverage: 0 };
          colorGroups.push(group);
        }
        group.patches.push(patch);
        group.coverage += patch.coverage;
      }
      colorGroups.forEach(group => {
        const centroid = [0, 1, 2].map(channel => (
          group.patches.reduce((sum, patch) => sum + patch.color[channel] * patch.coverage, 0) / group.coverage
        ));
        group.color = group.patches
          .map(patch => patch.color)
          .reduce((closest, color) => (
            colorDistanceSquared(color, centroid) < colorDistanceSquared(closest, centroid) ? color : closest
          ));
        group.dark = group.color[0] * 0.299 + group.color[1] * 0.587 + group.color[2] * 0.114 < 75;
        const darkPenalty = group.dark && interiorStats.darkRatio < 0.6
          ? interiorStats.darkRatio < 0.3 ? 0.28 : 0.65
          : 1;
        group.score = (group.patches.length * 1.5 + group.coverage) * darkPenalty;
      });

      const blackRegions = patchResults.filter(patch => (
        patch.color[0] * 0.299 + patch.color[1] * 0.587 + patch.color[2] * 0.114 < 75
      )).length;
      const blackGroup = colorGroups.filter(group => group.dark).sort((a, b) => b.score - a.score)[0];
      const trueBlackBean = blackRegions >= 3 && interiorStats.darkRatio >= 0.58;
      const selectedGroup = trueBlackBean && blackGroup
        ? blackGroup
        : colorGroups.sort((a, b) => b.score - a.score)[0];
      const sampledColor = selectedGroup.color;
      const targetIndex = (row * columns + column) * 4;
      result[targetIndex] = sampledColor[0];
      result[targetIndex + 1] = sampledColor[1];
      result[targetIndex + 2] = sampledColor[2];
      const maximumChannel = Math.max(result[targetIndex], result[targetIndex + 1], result[targetIndex + 2]);
      const minimumChannel = Math.min(result[targetIndex], result[targetIndex + 1], result[targetIndex + 2]);
      const nearWhite = minimumChannel >= 235 && maximumChannel - minimumChannel <= 18;
      const hasPrintedMark = centerStats.darkRatio >= 0.025 || interiorStats.darkRatio >= 0.035;
      const uniformWhite = nearWhite && interiorStats.luminanceVariance < 70;
      result[targetIndex + 3] = uniformWhite && !hasPrintedMark ? 0 : 255;
    }
  }
  return result;
}

function resizeGridNearest(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows) {
  const result = new Uint8ClampedArray(targetColumns * targetRows * 4);
  for (let row = 0; row < targetRows; row += 1) {
    const sourceRow = Math.min(sourceRows - 1, Math.floor(row * sourceRows / targetRows));
    for (let column = 0; column < targetColumns; column += 1) {
      const sourceColumn = Math.min(sourceColumns - 1, Math.floor(column * sourceColumns / targetColumns));
      const sourceIndex = (sourceRow * sourceColumns + sourceColumn) * 4;
      const targetIndex = (row * targetColumns + column) * 4;
      result[targetIndex] = sourcePixels[sourceIndex];
      result[targetIndex + 1] = sourcePixels[sourceIndex + 1];
      result[targetIndex + 2] = sourcePixels[sourceIndex + 2];
      result[targetIndex + 3] = sourcePixels[sourceIndex + 3];
    }
  }
  return result;
}

function isOutlineDarkColor(color) {
  const luminance = color[0] * 0.299 + color[1] * 0.587 + color[2] * 0.114;
  const channelSpread = Math.max(color[0], color[1], color[2]) - Math.min(color[0], color[1], color[2]);
  return luminance < 58 || (luminance < 105 && channelSpread < 55);
}

function analyzeGridStructure(sourcePixels, columns, rows) {
  const cells = new Array(columns * rows);
  const colorGroups = [];
  const components = [];
  for (let index = 0; index < cells.length; index += 1) {
    if (sourcePixels[index * 4 + 3] === 0) {
      cells[index] = { empty: true, groupId: -1, color: [255, 255, 255], componentSize: 0, weight: 1 };
      continue;
    }
    const color = [sourcePixels[index * 4], sourcePixels[index * 4 + 1], sourcePixels[index * 4 + 2]];
    let groupId = colorGroups.findIndex(group => colorDistanceSquared(group.seed, color) <= 34 * 34 * 3);
    if (groupId < 0) {
      groupId = colorGroups.length;
      colorGroups.push({ seed: color, members: [] });
    }
    colorGroups[groupId].members.push(index);
    cells[index] = { empty: false, groupId, color, componentSize: 0, weight: 1 };
  }

  const visited = new Uint8Array(cells.length);
  const cardinalOffsets = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  let componentId = 0;
  for (let startIndex = 0; startIndex < cells.length; startIndex += 1) {
    if (visited[startIndex] || cells[startIndex].empty) continue;
    const component = [];
    const queue = [startIndex];
    visited[startIndex] = 1;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const index = queue[cursor];
      component.push(index);
      const x = index % columns;
      const y = Math.floor(index / columns);
      for (const [offsetX, offsetY] of cardinalOffsets) {
        const nextX = x + offsetX;
        const nextY = y + offsetY;
        if (nextX < 0 || nextX >= columns || nextY < 0 || nextY >= rows) continue;
        const nextIndex = nextY * columns + nextX;
        if (!visited[nextIndex] && !cells[nextIndex].empty && cells[nextIndex].groupId === cells[index].groupId) {
          visited[nextIndex] = 1;
          queue.push(nextIndex);
        }
      }
    }
    component.forEach(index => {
      cells[index].componentSize = component.length;
      cells[index].componentId = componentId;
    });
    components.push({ id: componentId, indexes: component, groupId: cells[startIndex].groupId });
    componentId += 1;
  }

  const smallComponentLimit = Math.max(6, Math.round(cells.length * 0.012));
  for (let index = 0; index < cells.length; index += 1) {
    const cell = cells[index];
    if (cell.empty) continue;
    const x = index % columns;
    const y = Math.floor(index / columns);
    let differentNeighbors = 0;
    let sameNeighbors = 0;
    let adjacentEmpty = false;
    let maximumContrast = 0;
    const sameDirections = { left: false, right: false, up: false, down: false };
    for (const [offsetX, offsetY] of cardinalOffsets) {
      const nextX = x + offsetX;
      const nextY = y + offsetY;
      if (nextX < 0 || nextX >= columns || nextY < 0 || nextY >= rows) {
        adjacentEmpty = true;
        continue;
      }
      const neighbor = cells[nextY * columns + nextX];
      if (neighbor.empty) {
        adjacentEmpty = true;
        differentNeighbors += 1;
        continue;
      }
      maximumContrast = Math.max(maximumContrast, colorDistanceSquared(cell.color, neighbor.color));
      if (neighbor.groupId === cell.groupId) {
        sameNeighbors += 1;
        if (offsetX === -1) sameDirections.left = true;
        if (offsetX === 1) sameDirections.right = true;
        if (offsetY === -1) sameDirections.up = true;
        if (offsetY === 1) sameDirections.down = true;
      } else {
        differentNeighbors += 1;
      }
    }

    const highContrast = maximumContrast > 52 * 52 * 3;
    const boundary = adjacentEmpty || differentNeighbors >= 1 || highContrast;
    const dark = isOutlineDarkColor(cell.color);
    const continuousLine = boundary && (sameDirections.left && sameDirections.right || sameDirections.up && sameDirections.down || sameNeighbors >= 1);
    const smallStructure = cell.componentSize <= smallComponentLimit && (continuousLine || highContrast);
    const tinyAccent = cell.componentSize <= 4 && highContrast;
    let weight = 1;
    if (boundary) weight += 1.25;
    if (adjacentEmpty) weight += 0.85;
    if (highContrast) weight += 0.8;
    if (continuousLine) weight += 0.9;
    if (smallStructure) weight += 1.2;
    if (tinyAccent) weight += 6;
    if (dark && boundary) weight += 2.35;
    cell.weight = weight;
    cell.boundary = boundary;
    cell.dark = dark;
    cell.outline = dark && boundary && sameNeighbors <= 2;
    cell.adjacentEmpty = adjacentEmpty;
    cell.highContrast = highContrast;
    cell.continuousLine = continuousLine;
    cell.structurePriority = tinyAccent ? 3 : dark && boundary ? 2 : smallStructure ? 1 : 0;
  }
  return { cells, colorGroups, components, smallComponentLimit };
}

function resizeGridStructureWeightedLegacy(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows) {
  const result = new Uint8ClampedArray(targetColumns * targetRows * 4);
  const structure = analyzeGridStructure(sourcePixels, sourceColumns, sourceRows);
  for (let targetY = 0; targetY < targetRows; targetY += 1) {
    const startY = Math.floor(targetY * sourceRows / targetRows);
    const endY = Math.max(startY + 1, Math.ceil((targetY + 1) * sourceRows / targetRows));
    for (let targetX = 0; targetX < targetColumns; targetX += 1) {
      const startX = Math.floor(targetX * sourceColumns / targetColumns);
      const endX = Math.max(startX + 1, Math.ceil((targetX + 1) * sourceColumns / targetColumns));
      const votes = new Map();
      let emptyWeight = 0;
      for (let sourceY = startY; sourceY < Math.min(endY, sourceRows); sourceY += 1) {
        for (let sourceX = startX; sourceX < Math.min(endX, sourceColumns); sourceX += 1) {
          const cellIndex = sourceY * sourceColumns + sourceX;
          const cell = structure.cells[cellIndex];
          if (cell.empty) {
            emptyWeight += 1.05;
            continue;
          }
          const vote = votes.get(cell.groupId) || { score: 0, actualColors: new Map(), structurePriority: 0 };
          vote.score += cell.weight;
          vote.structurePriority = Math.max(vote.structurePriority, cell.structurePriority);
          const colorKey = cell.color.join(",");
          const actualColor = vote.actualColors.get(colorKey) || { color: cell.color, score: 0 };
          actualColor.score += cell.weight;
          vote.actualColors.set(colorKey, actualColor);
          votes.set(cell.groupId, vote);
        }
      }

      const rankedVotes = Array.from(votes.values()).sort((a, b) => b.score - a.score);
      const strongestVote = rankedVotes[0];
      const strongestStructureVote = rankedVotes
        .filter(vote => vote.structurePriority > 0)
        .sort((a, b) => b.structurePriority - a.structurePriority || b.score - a.score)[0];
      const winningVote = strongestStructureVote && strongestVote && strongestStructureVote.score >= strongestVote.score * 0.7
        ? strongestStructureVote
        : strongestVote;
      const preserveImportantStructure = winningVote?.structurePriority > 0 && winningVote.score >= emptyWeight * 0.62;
      const selected = winningVote && (winningVote.score > emptyWeight || preserveImportantStructure)
        ? Array.from(winningVote.actualColors.values()).sort((a, b) => b.score - a.score)[0]
        : null;

      const targetIndex = (targetY * targetColumns + targetX) * 4;
      if (selected) {
        result[targetIndex] = selected.color[0];
        result[targetIndex + 1] = selected.color[1];
        result[targetIndex + 2] = selected.color[2];
        result[targetIndex + 3] = 255;
      } else {
        result[targetIndex] = 255;
        result[targetIndex + 1] = 255;
        result[targetIndex + 2] = 255;
        result[targetIndex + 3] = 0;
      }
    }
  }
  return result;
}

function getDarkCellRatio(pixels) {
  let occupied = 0;
  let dark = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] === 0) continue;
    occupied += 1;
    if (isOutlineDarkColor([pixels[index], pixels[index + 1], pixels[index + 2]])) dark += 1;
  }
  return occupied ? dark / occupied : 0;
}

function summarizeGridPixels(pixels) {
  const colors = new Map();
  let occupied = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] === 0) continue;
    occupied += 1;
    const key = `${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`;
    colors.set(key, (colors.get(key) || 0) + 1);
  }
  return {
    occupied,
    darkRatio: Number((getDarkCellRatio(pixels) * 100).toFixed(2)),
    topColors: Array.from(colors.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([rgb, count]) => ({ rgb, cells: count, occupiedRatio: Number((count / Math.max(1, occupied) * 100).toFixed(2)) })),
  };
}

function resizeGridByArea(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows) {
  const structure = analyzeGridStructure(sourcePixels, sourceColumns, sourceRows);
  const result = new Uint8ClampedArray(targetColumns * targetRows * 4);
  const occupiedMask = new Uint8Array(targetColumns * targetRows);
  const anchorMask = new Uint8Array(targetColumns * targetRows);
  const fillFallbackColors = new Array(targetColumns * targetRows).fill(null);

  // 第一层：先缩放图案占用区域，再只用非描边颜色建立内部填色层。
  for (let targetY = 0; targetY < targetRows; targetY += 1) {
    const startY = Math.floor(targetY * sourceRows / targetRows);
    const endY = Math.max(startY + 1, Math.ceil((targetY + 1) * sourceRows / targetRows));
    for (let targetX = 0; targetX < targetColumns; targetX += 1) {
      const startX = Math.floor(targetX * sourceColumns / targetColumns);
      const endX = Math.max(startX + 1, Math.ceil((targetX + 1) * sourceColumns / targetColumns));
      const fillVotes = new Map();
      let occupiedCount = 0;
      let totalCount = 0;
      for (let sourceY = startY; sourceY < Math.min(endY, sourceRows); sourceY += 1) {
        for (let sourceX = startX; sourceX < Math.min(endX, sourceColumns); sourceX += 1) {
          const cell = structure.cells[sourceY * sourceColumns + sourceX];
          totalCount += 1;
          if (cell.empty) continue;
          occupiedCount += 1;
          if (cell.outline) continue;
          const vote = fillVotes.get(cell.groupId) || { count: 0, colors: new Map() };
          vote.count += 1;
          const colorKey = cell.color.join(",");
          const colorVote = vote.colors.get(colorKey) || { color: cell.color, count: 0 };
          colorVote.count += 1;
          vote.colors.set(colorKey, colorVote);
          fillVotes.set(cell.groupId, vote);
        }
      }
      const targetIndex = targetY * targetColumns + targetX;
      const occupied = occupiedCount / totalCount >= 0.34;
      occupiedMask[targetIndex] = occupied ? 1 : 0;
      const fillWinner = Array.from(fillVotes.values()).sort((a, b) => b.count - a.count)[0];
      const targetPixelIndex = targetIndex * 4;
      if (occupied && fillWinner) {
        const actualColor = Array.from(fillWinner.colors.values()).sort((a, b) => b.count - a.count)[0].color;
        fillFallbackColors[targetIndex] = actualColor;
        result[targetPixelIndex] = actualColor[0];
        result[targetPixelIndex + 1] = actualColor[1];
        result[targetPixelIndex + 2] = actualColor[2];
        result[targetPixelIndex + 3] = 255;
      } else {
        result[targetPixelIndex] = 255;
        result[targetPixelIndex + 1] = 255;
        result[targetPixelIndex + 2] = 255;
        result[targetPixelIndex + 3] = 0;
      }
    }
  }

  // 第二层：每个原始描边格只前向映射到一个目标格，防止描边覆盖整个采样区域而膨胀。
  const outlineCandidates = new Map();
  for (let sourceY = 0; sourceY < sourceRows; sourceY += 1) {
    for (let sourceX = 0; sourceX < sourceColumns; sourceX += 1) {
      const cell = structure.cells[sourceY * sourceColumns + sourceX];
      if (cell.empty || !cell.outline) continue;
      const targetX = Math.min(targetColumns - 1, Math.floor((sourceX + 0.5) * targetColumns / sourceColumns));
      const targetY = Math.min(targetRows - 1, Math.floor((sourceY + 0.5) * targetRows / sourceRows));
      const targetIndex = targetY * targetColumns + targetX;
      const candidate = outlineCandidates.get(targetIndex) || { score: 0, colors: new Map(), anchor: false, neighborCount: 0 };
      const score = 1 + (cell.continuousLine ? 0.85 : 0) + (cell.adjacentEmpty ? 0.45 : 0) + (cell.highContrast ? 0.35 : 0);
      candidate.score += score;
      candidate.anchor ||= cell.componentSize <= 4;
      const colorKey = cell.color.join(",");
      const colorVote = candidate.colors.get(colorKey) || { color: cell.color, score: 0 };
      colorVote.score += score;
      candidate.colors.set(colorKey, colorVote);
      outlineCandidates.set(targetIndex, candidate);
      occupiedMask[targetIndex] = 1;
    }
  }

  for (const [targetIndex, candidate] of outlineCandidates) {
    const x = targetIndex % targetColumns;
    const y = Math.floor(targetIndex / targetColumns);
    for (const [offsetX, offsetY] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const nextX = x + offsetX;
      const nextY = y + offsetY;
      if (nextX >= 0 && nextX < targetColumns && nextY >= 0 && nextY < targetRows && outlineCandidates.has(nextY * targetColumns + nextX)) {
        candidate.neighborCount += 1;
      }
    }
    candidate.score += candidate.neighborCount * 0.38;
  }

  const originalDarkRatio = getDarkCellRatio(sourcePixels);
  const occupiedTargetCount = occupiedMask.reduce((sum, value) => sum + value, 0);
  const maximumDarkRatio = Math.min(1, originalDarkRatio + 0.02);
  const maximumOutlineCells = Math.max(1, Math.floor(occupiedTargetCount * maximumDarkRatio));
  const rankedOutlineCandidates = Array.from(outlineCandidates.entries()).sort((a, b) => b[1].score - a[1].score);
  const defaultOutlineColor = rankedOutlineCandidates.length
    ? Array.from(rankedOutlineCandidates[0][1].colors.values()).sort((a, b) => b.score - a.score)[0].color
    : null;
  const selectedOutline = new Uint8Array(targetColumns * targetRows);
  let selectedOutlineCount = 0;
  for (const [targetIndex, candidate] of rankedOutlineCandidates) {
    if (selectedOutlineCount >= maximumOutlineCells) break;
    if (candidate.neighborCount === 0 && !candidate.anchor && candidate.score < 2.3) continue;
    selectedOutline[targetIndex] = 1;
    selectedOutlineCount += 1;
  }

  // 仅补一格宽的水平或竖直断点，不向线条两侧扩张。
  for (let y = 0; y < targetRows && selectedOutlineCount < maximumOutlineCells; y += 1) {
    for (let x = 0; x < targetColumns && selectedOutlineCount < maximumOutlineCells; x += 1) {
      const index = y * targetColumns + x;
      if (selectedOutline[index] || !occupiedMask[index]) continue;
      const horizontalGap = x > 0 && x < targetColumns - 1 && selectedOutline[index - 1] && selectedOutline[index + 1];
      const verticalGap = y > 0 && y < targetRows - 1 && selectedOutline[index - targetColumns] && selectedOutline[index + targetColumns];
      if (horizontalGap || verticalGap) {
        selectedOutline[index] = 1;
        selectedOutlineCount += 1;
      }
    }
  }

  // 第三层：小型高对比非黑连通块作为 anchor，至少恢复到一个合理的目标位置。
  for (const component of structure.components) {
    if (targetColumns * targetRows < 4) continue;
    if (component.indexes.length > structure.smallComponentLimit) continue;
    const componentCells = component.indexes.map(index => structure.cells[index]);
    if (!componentCells.some(cell => cell.structurePriority > 0) || componentCells.every(cell => cell.dark)) continue;
    const touchesOuterEdge = component.indexes.some(index => {
      const x = index % sourceColumns;
      const y = Math.floor(index / sourceColumns);
      return x === 0 || x === sourceColumns - 1 || y === 0 || y === sourceRows - 1;
    });
    if (touchesOuterEdge) continue;
    const centerX = component.indexes.reduce((sum, index) => sum + index % sourceColumns + 0.5, 0) / component.indexes.length;
    const centerY = component.indexes.reduce((sum, index) => sum + Math.floor(index / sourceColumns) + 0.5, 0) / component.indexes.length;
    const targetX = Math.min(targetColumns - 1, Math.floor(centerX * targetColumns / sourceColumns));
    const targetY = Math.min(targetRows - 1, Math.floor(centerY * targetRows / sourceRows));
    const targetIndex = targetY * targetColumns + targetX;
    if (selectedOutline[targetIndex]) continue;
    const componentColorCounts = new Map();
    for (const cell of componentCells) {
      const key = cell.color.join(",");
      const entry = componentColorCounts.get(key) || { color: cell.color, count: 0 };
      entry.count += 1;
      componentColorCounts.set(key, entry);
    }
    const representative = Array.from(componentColorCounts.values()).sort((a, b) => b.count - a.count)[0].color;
    const pixelIndex = targetIndex * 4;
    result[pixelIndex] = representative[0];
    result[pixelIndex + 1] = representative[1];
    result[pixelIndex + 2] = representative[2];
    result[pixelIndex + 3] = 255;
    anchorMask[targetIndex] = 1;
    occupiedMask[targetIndex] = 1;
  }

  // 最后合并描边；配饰 anchor 不被弱描边重新覆盖。
  for (let targetIndex = 0; targetIndex < selectedOutline.length; targetIndex += 1) {
    if (!selectedOutline[targetIndex] || anchorMask[targetIndex]) continue;
    const candidate = outlineCandidates.get(targetIndex);
    let color;
    if (candidate) {
      color = Array.from(candidate.colors.values()).sort((a, b) => b.score - a.score)[0].color;
    } else {
      const neighborIndexes = [targetIndex - 1, targetIndex + 1, targetIndex - targetColumns, targetIndex + targetColumns];
      const neighborCandidate = neighborIndexes.map(index => outlineCandidates.get(index)).find(Boolean);
      color = neighborCandidate ? Array.from(neighborCandidate.colors.values())[0].color : defaultOutlineColor;
    }
    if (!color) continue;
    const pixelIndex = targetIndex * 4;
    result[pixelIndex] = color[0];
    result[pixelIndex + 1] = color[1];
    result[pixelIndex + 2] = color[2];
    result[pixelIndex + 3] = 255;
  }

  // 合并后仅在有真实填色候选时回退最弱的描边，限制描边面积膨胀。
  const occupiedCount = Array.from({ length: targetColumns * targetRows }, (_, index) => result[index * 4 + 3] ? 1 : 0)
    .reduce((sum, value) => sum + value, 0);
  const maximumDarkCells = Math.max(1, Math.floor(occupiedCount * maximumDarkRatio));
  let currentDarkCells = Math.round(getDarkCellRatio(result) * occupiedCount);
  if (currentDarkCells > maximumDarkCells) {
    const weakestOutlines = rankedOutlineCandidates
      .filter(([index]) => selectedOutline[index] && fillFallbackColors[index] && !anchorMask[index])
      .sort((a, b) => a[1].score - b[1].score);
    for (const [targetIndex] of weakestOutlines) {
      if (currentDarkCells <= maximumDarkCells) break;
      const fallback = fillFallbackColors[targetIndex];
      const pixelIndex = targetIndex * 4;
      result[pixelIndex] = fallback[0];
      result[pixelIndex + 1] = fallback[1];
      result[pixelIndex + 2] = fallback[2];
      result[pixelIndex + 3] = 255;
      currentDarkCells -= 1;
    }
  }
  return result;
}

function resizeGridColorBlocks(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows) {
  const result = new Uint8ClampedArray(targetColumns * targetRows * 4);
  for (let targetY = 0; targetY < targetRows; targetY += 1) {
    const startY = Math.floor(targetY * sourceRows / targetRows);
    const endY = Math.max(startY + 1, Math.ceil((targetY + 1) * sourceRows / targetRows));
    for (let targetX = 0; targetX < targetColumns; targetX += 1) {
      const startX = Math.floor(targetX * sourceColumns / targetColumns);
      const endX = Math.max(startX + 1, Math.ceil((targetX + 1) * sourceColumns / targetColumns));
      const colors = new Map();
      let emptyCount = 0;
      let occupiedCount = 0;
      for (let sourceY = startY; sourceY < Math.min(endY, sourceRows); sourceY += 1) {
        for (let sourceX = startX; sourceX < Math.min(endX, sourceColumns); sourceX += 1) {
          const sourceIndex = (sourceY * sourceColumns + sourceX) * 4;
          if (sourcePixels[sourceIndex + 3] === 0) {
            emptyCount += 1;
            continue;
          }
          occupiedCount += 1;
          const color = [sourcePixels[sourceIndex], sourcePixels[sourceIndex + 1], sourcePixels[sourceIndex + 2]];
          const key = color.join(",");
          const entry = colors.get(key) || { color, count: 0 };
          entry.count += 1;
          colors.set(key, entry);
        }
      }
      const targetIndex = (targetY * targetColumns + targetX) * 4;
      const winner = Array.from(colors.values()).sort((a, b) => b.count - a.count)[0];
      if (winner && occupiedCount >= emptyCount) {
        result[targetIndex] = winner.color[0];
        result[targetIndex + 1] = winner.color[1];
        result[targetIndex + 2] = winner.color[2];
        result[targetIndex + 3] = 255;
      } else {
        result[targetIndex] = 255;
        result[targetIndex + 1] = 255;
        result[targetIndex + 2] = 255;
        result[targetIndex + 3] = 0;
      }
    }
  }
  return result;
}

function resizeGridMatrix(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows, strategy = "outline") {
  const enlargingBothAxes = targetColumns >= sourceColumns && targetRows >= sourceRows;
  if (enlargingBothAxes || strategy === "nearest") {
    return resizeGridNearest(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows);
  }
  return strategy === "color-block"
    ? resizeGridColorBlocks(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows)
    : resizeGridByArea(sourcePixels, sourceColumns, sourceRows, targetColumns, targetRows);
}

function countGridColors(pixels) {
  const colors = new Set();
  for (let index = 0; index < pixels.length; index += 4) {
    if (pixels[index + 3] === 0) continue;
    colors.add(`${pixels[index]},${pixels[index + 1]},${pixels[index + 2]}`);
  }
  return colors.size;
}

const PATTERN_FORMAT = "bead-grid-studio-pattern";
const PATTERN_VERSION = 1;
const PATTERN_PNG_CHUNK = "bpAt";

function createPatternDocument(pixels, columns, rows, mergeTolerance = 0) {
  if (!(pixels instanceof Uint8ClampedArray || pixels instanceof Uint8Array) || pixels.length !== columns * rows * 4) {
    throw new Error("Pattern pixels do not match the declared dimensions");
  }
  const palette = [];
  const pattern = Array.from({ length: rows }, () => new Array(columns).fill(-1));
  const threshold = mergeTolerance * mergeTolerance * 3;
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const pixelIndex = (row * columns + column) * 4;
      if (pixels[pixelIndex + 3] === 0) continue;
      const color = [pixels[pixelIndex], pixels[pixelIndex + 1], pixels[pixelIndex + 2]];
      let paletteIndex = palette.findIndex(entry => (
        mergeTolerance === 0
          ? entry[0] === color[0] && entry[1] === color[1] && entry[2] === color[2]
          : colorDistanceSquared(entry, color) <= threshold
      ));
      if (paletteIndex < 0) {
        paletteIndex = palette.length;
        palette.push(color);
      }
      pattern[row][column] = paletteIndex;
    }
  }
  return { format: PATTERN_FORMAT, version: PATTERN_VERSION, columns, rows, palette, pattern };
}

function normalizePatternDocument(candidate) {
  if (!candidate || candidate.format !== PATTERN_FORMAT || candidate.version !== PATTERN_VERSION) return null;
  const columns = Number(candidate.columns);
  const rows = Number(candidate.rows);
  if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns > 200 || rows > 200) return null;
  if (!Array.isArray(candidate.palette) || candidate.palette.length > 512) return null;
  const palette = candidate.palette.map(color => {
    if (!Array.isArray(color) || color.length !== 3 || color.some(channel => !Number.isInteger(channel) || channel < 0 || channel > 255)) {
      throw new Error("Invalid palette color");
    }
    return color.slice();
  });
  if (!Array.isArray(candidate.pattern) || candidate.pattern.length !== rows) return null;
  const pattern = candidate.pattern.map(row => {
    if (!Array.isArray(row) || row.length !== columns) throw new Error("Invalid pattern row");
    return row.map(value => {
      if (!Number.isInteger(value) || value < -1 || value >= palette.length) throw new Error("Invalid palette index");
      return value;
    });
  });
  return { format: PATTERN_FORMAT, version: PATTERN_VERSION, columns, rows, palette, pattern };
}

function patternDocumentToPixels(patternDocument) {
  const normalized = normalizePatternDocument(patternDocument);
  if (!normalized) throw new Error("Invalid bead pattern document");
  const pixels = new Uint8ClampedArray(normalized.columns * normalized.rows * 4);
  for (let row = 0; row < normalized.rows; row += 1) {
    for (let column = 0; column < normalized.columns; column += 1) {
      const paletteIndex = normalized.pattern[row][column];
      const pixelIndex = (row * normalized.columns + column) * 4;
      if (paletteIndex < 0) {
        pixels[pixelIndex] = 255;
        pixels[pixelIndex + 1] = 255;
        pixels[pixelIndex + 2] = 255;
        pixels[pixelIndex + 3] = 0;
      } else {
        const color = normalized.palette[paletteIndex];
        pixels[pixelIndex] = color[0];
        pixels[pixelIndex + 1] = color[1];
        pixels[pixelIndex + 2] = color[2];
        pixels[pixelIndex + 3] = 255;
      }
    }
  }
  return pixels;
}

let crcTable = null;

function getCrcTable() {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ value >>> 1 : value >>> 1;
    crcTable[index] = value >>> 0;
  }
  return crcTable;
}

function crc32(bytes) {
  const table = getCrcTable();
  let value = 0xffffffff;
  for (const byte of bytes) value = table[(value ^ byte) & 0xff] ^ value >>> 8;
  return (value ^ 0xffffffff) >>> 0;
}

function writeUint32(target, offset, value) {
  new DataView(target.buffer, target.byteOffset, target.byteLength).setUint32(offset, value >>> 0, false);
}

function createPngChunk(type, data) {
  const typeBytes = new TextEncoder().encode(type);
  const chunk = new Uint8Array(12 + data.length);
  writeUint32(chunk, 0, data.length);
  chunk.set(typeBytes, 4);
  chunk.set(data, 8);
  const checksumInput = new Uint8Array(typeBytes.length + data.length);
  checksumInput.set(typeBytes);
  checksumInput.set(data, typeBytes.length);
  writeUint32(chunk, 8 + data.length, crc32(checksumInput));
  return chunk;
}

function embedPatternDocumentInPng(pngBytes, patternDocument) {
  const normalized = normalizePatternDocument(patternDocument);
  if (!normalized) throw new Error("Cannot embed an invalid pattern document");
  const bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  if (bytes.length < 20 || !signature.every((value, index) => bytes[index] === value)) throw new Error("Not a PNG file");
  const metadataChunk = createPngChunk(PATTERN_PNG_CHUNK, new TextEncoder().encode(JSON.stringify(normalized)));
  const parts = [bytes.slice(0, 8)];
  let offset = 8;
  let inserted = false;
  while (offset + 12 <= bytes.length) {
    const length = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0, false);
    const end = offset + 12 + length;
    if (end > bytes.length) throw new Error("Invalid PNG chunk length");
    const type = new TextDecoder("ascii").decode(bytes.slice(offset + 4, offset + 8));
    if (type === "IEND" && !inserted) {
      parts.push(metadataChunk);
      inserted = true;
    }
    if (type !== PATTERN_PNG_CHUNK) parts.push(bytes.slice(offset, end));
    offset = end;
    if (type === "IEND") break;
  }
  if (!inserted) throw new Error("PNG has no IEND chunk");
  const totalLength = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(totalLength);
  let writeOffset = 0;
  for (const part of parts) {
    result.set(part, writeOffset);
    writeOffset += part.length;
  }
  return result;
}

function extractPatternDocumentFromPng(pngBytes) {
  try {
    const bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
    const signature = [137, 80, 78, 71, 13, 10, 26, 10];
    if (bytes.length < 20 || !signature.every((value, index) => bytes[index] === value)) return null;
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = new DataView(bytes.buffer, bytes.byteOffset + offset, 4).getUint32(0, false);
      const end = offset + 12 + length;
      if (end > bytes.length) return null;
      const type = new TextDecoder("ascii").decode(bytes.slice(offset + 4, offset + 8));
      if (type === PATTERN_PNG_CHUNK) {
        const parsed = JSON.parse(new TextDecoder().decode(bytes.slice(offset + 8, offset + 8 + length)));
        return normalizePatternDocument(parsed);
      }
      offset = end;
      if (type === "IEND") break;
    }
  } catch (error) {
    console.warn("Pattern metadata could not be read", error);
  }
  return null;
}

async function downloadPatternPng(targetCanvas, pattern, fileName) {
  const blob = await new Promise((resolve, reject) => targetCanvas.toBlob(value => value ? resolve(value) : reject(new Error("PNG export failed")), "image/png"));
  const pngBytes = new Uint8Array(await blob.arrayBuffer());
  const documentData = createPatternDocument(pattern.pixels, pattern.columns, pattern.rows);
  const embedded = embedPatternDocumentInPng(pngBytes, documentData);
  const url = URL.createObjectURL(new Blob([embedded], { type: "image/png" }));
  const link = document.createElement("a");
  link.download = fileName;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeCropRegion(region, naturalWidth, naturalHeight) {
  const source = region || { x: 0, y: 0, width: naturalWidth, height: naturalHeight };
  const x = clamp(Math.round(source.x), 0, naturalWidth - 1);
  const y = clamp(Math.round(source.y), 0, naturalHeight - 1);
  const right = clamp(Math.round(source.x + source.width), x + 1, naturalWidth);
  const bottom = clamp(Math.round(source.y + source.height), y + 1, naturalHeight);
  return { x, y, width: right - x, height: bottom - y };
}

function colorDistanceSquared(a, b) {
  const red = a[0] - b[0];
  const green = a[1] - b[1];
  const blue = a[2] - b[2];
  return red * red * 2 + green * green * 4 + blue * blue * 3;
}

function median(values) {
  const sorted = values.slice().sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function fullImageBounds(width, height) {
  return { x: 0, y: 0, width, height, cropped: false };
}

/**
 * 根据四角与外边缘的颜色一致性寻找前景范围。只有背景足够稳定且裁切收益明确时才裁切，
 * 否则返回整图，避免在人像贴边、复杂场景或渐变背景中误裁主体。
 */
function findForegroundBounds(data, width, height) {
  if (!data || width < 12 || height < 12) return fullImageBounds(width, height);

  const cornerSize = Math.max(2, Math.round(Math.min(width, height) * 0.08));
  const cornerPatches = [[], [], [], []];
  const addPixel = (x, y, target) => {
    const index = (y * width + x) * 4;
    target.push([data[index], data[index + 1], data[index + 2]]);
  };

  for (let offsetY = 0; offsetY < cornerSize; offsetY += 1) {
    for (let offsetX = 0; offsetX < cornerSize; offsetX += 1) {
      addPixel(offsetX, offsetY, cornerPatches[0]);
      addPixel(width - 1 - offsetX, offsetY, cornerPatches[1]);
      addPixel(offsetX, height - 1 - offsetY, cornerPatches[2]);
      addPixel(width - 1 - offsetX, height - 1 - offsetY, cornerPatches[3]);
    }
  }

  const cornerMedians = cornerPatches.map(patch => (
    [0, 1, 2].map(channel => median(patch.map(color => color[channel])))
  ));
  let matchingCornerIndexes = [];
  cornerMedians.forEach((candidate, candidateIndex) => {
    const matches = cornerMedians
      .map((color, index) => ({ color, index }))
      .filter(item => colorDistanceSquared(candidate, item.color) <= 30 * 30 * 3)
      .map(item => item.index);
    if (matches.length > matchingCornerIndexes.length) matchingCornerIndexes = matches;
  });
  if (matchingCornerIndexes.length < 2) return fullImageBounds(width, height);

  const cornerColors = matchingCornerIndexes.flatMap(index => cornerPatches[index]);
  const background = [0, 1, 2].map(channel => median(cornerColors.map(color => color[channel])));
  const cornerDistances = cornerColors.map(color => colorDistanceSquared(color, background));
  const stableCornerRatio = cornerDistances.filter(distance => distance <= 32 * 32 * 3).length / cornerDistances.length;
  if (stableCornerRatio < 0.78) return fullImageBounds(width, height);

  const borderColors = [];
  const borderDepth = Math.max(1, Math.round(Math.min(width, height) * 0.025));
  for (let depth = 0; depth < borderDepth; depth += 1) {
    for (let x = 0; x < width; x += 1) {
      addPixel(x, depth, borderColors);
      addPixel(x, height - 1 - depth, borderColors);
    }
    for (let y = borderDepth; y < height - borderDepth; y += 1) {
      addPixel(depth, y, borderColors);
      addPixel(width - 1 - depth, y, borderColors);
    }
  }

  const sortedCornerDistances = cornerDistances.slice().sort((a, b) => a - b);
  const cornerNoise = Math.sqrt(sortedCornerDistances[Math.floor(sortedCornerDistances.length * 0.9)] / 3);
  const foregroundThreshold = Math.max(34, Math.min(58, cornerNoise * 2.2 + 18));
  const thresholdSquared = foregroundThreshold * foregroundThreshold * 3;
  const stableBorderRatio = borderColors.filter(color => colorDistanceSquared(color, background) <= thresholdSquared).length / borderColors.length;
  const requiredBorderRatio = matchingCornerIndexes.length >= 4 ? 0.62 : matchingCornerIndexes.length === 3 ? 0.46 : 0.3;
  if (stableBorderRatio < requiredBorderRatio) return fullImageBounds(width, height);

  const rowCounts = new Uint16Array(height);
  const columnCounts = new Uint16Array(width);
  let foregroundCount = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const color = [data[index], data[index + 1], data[index + 2]];
      if (colorDistanceSquared(color, background) > thresholdSquared) {
        rowCounts[y] += 1;
        columnCounts[x] += 1;
        foregroundCount += 1;
      }
    }
  }

  const foregroundRatio = foregroundCount / (width * height);
  if (foregroundRatio < 0.025 || foregroundRatio > 0.82) return fullImageBounds(width, height);

  // 忽略纯色背景中的少量压缩噪点；真正的头发、身体或手部通常会形成连续且更宽的前景带。
  const minimumRowPixels = Math.max(2, Math.round(width * 0.02));
  const minimumColumnPixels = Math.max(2, Math.round(height * 0.02));
  let top = rowCounts.findIndex(count => count >= minimumRowPixels);
  let bottom = height - 1;
  while (bottom >= 0 && rowCounts[bottom] < minimumRowPixels) bottom -= 1;
  let left = columnCounts.findIndex(count => count >= minimumColumnPixels);
  let right = width - 1;
  while (right >= 0 && columnCounts[right] < minimumColumnPixels) right -= 1;
  if (top < 0 || left < 0 || right <= left || bottom <= top) return fullImageBounds(width, height);

  const subjectWidth = right - left + 1;
  const subjectHeight = bottom - top + 1;
  const padding = Math.max(3, Math.round(Math.max(subjectWidth, subjectHeight) * 0.07));
  left = Math.max(0, left - padding);
  right = Math.min(width - 1, right + padding);
  top = Math.max(0, top - padding);
  bottom = Math.min(height - 1, bottom + padding);

  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;
  const cropRatio = (cropWidth * cropHeight) / (width * height);
  if (cropRatio > 0.9 || cropRatio < 0.045) return fullImageBounds(width, height);
  return { x: left, y: top, width: cropWidth, height: cropHeight, cropped: true };
}

function detectCropRegion(image) {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  const scale = Math.min(1, ANALYSIS_LONG_EDGE / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not supported");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const bounds = findForegroundBounds(context.getImageData(0, 0, width, height).data, width, height);
  const x = Math.max(0, Math.floor(bounds.x / width * naturalWidth));
  const y = Math.max(0, Math.floor(bounds.y / height * naturalHeight));
  return {
    x,
    y,
    width: Math.min(naturalWidth - x, Math.ceil(bounds.width / width * naturalWidth)),
    height: Math.min(naturalHeight - y, Math.ceil(bounds.height / height * naturalHeight)),
    cropped: bounds.cropped,
  };
}

function createCroppedSourceCanvas(image, region) {
  const normalizedRegion = normalizeCropRegion(region, image.naturalWidth, image.naturalHeight);
  const scale = Math.min(1, CROPPED_SOURCE_LONG_EDGE / Math.max(normalizedRegion.width, normalizedRegion.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(normalizedRegion.width * scale));
  canvas.height = Math.max(1, Math.round(normalizedRegion.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    image,
    normalizedRegion.x,
    normalizedRegion.y,
    normalizedRegion.width,
    normalizedRegion.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}

function getRegionRepresentativePixels(data, columns, rows, samplesPerCell) {
  const result = new Uint8ClampedArray(columns * rows * 4);
  const sourceWidth = columns * samplesPerCell;

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const buckets = new Map();
      for (let sampleY = 0; sampleY < samplesPerCell; sampleY += 1) {
        for (let sampleX = 0; sampleX < samplesPerCell; sampleX += 1) {
          const sourceIndex = ((row * samplesPerCell + sampleY) * sourceWidth + column * samplesPerCell + sampleX) * 4;
          const red = data[sourceIndex];
          const green = data[sourceIndex + 1];
          const blue = data[sourceIndex + 2];
          const key = `${red >> 5},${green >> 5},${blue >> 5}`;
          const center = (samplesPerCell - 1) / 2;
          const distanceFromCenter = Math.max(Math.abs(sampleX - center), Math.abs(sampleY - center));
          const centralWeight = 1 + 3 * (1 - distanceFromCenter / Math.max(1, center));
          const isCenterSample = Math.abs(sampleX - center) <= 0.5 && Math.abs(sampleY - center) <= 0.5;
          const bucket = buckets.get(key) || { count: 0, centerCount: 0, weight: 0, red: 0, green: 0, blue: 0, samples: [] };
          bucket.count += 1;
          if (isCenterSample) bucket.centerCount += 1;
          bucket.weight += centralWeight;
          bucket.red += red * centralWeight;
          bucket.green += green * centralWeight;
          bucket.blue += blue * centralWeight;
          bucket.samples.push([red, green, blue]);
          buckets.set(key, bucket);
        }
      }

      let representative = null;
      for (const bucket of buckets.values()) {
        if (!representative || bucket.weight > representative.weight) representative = bucket;
      }
      const centerBucket = Array.from(buckets.values()).sort((a, b) => b.centerCount - a.centerCount)[0];
      if (centerBucket.centerCount >= 3 && centerBucket !== representative) {
        const dominantMean = [
          representative.red / representative.weight,
          representative.green / representative.weight,
          representative.blue / representative.weight,
        ];
        const centerMean = [
          centerBucket.red / centerBucket.weight,
          centerBucket.green / centerBucket.weight,
          centerBucket.blue / centerBucket.weight,
        ];
        if (colorDistanceSquared(centerMean, dominantMean) > 28 * 28 * 3) representative = centerBucket;
      }
      const weightedMean = [
        representative.red / representative.weight,
        representative.green / representative.weight,
        representative.blue / representative.weight,
      ];
      const representativeColor = representative.samples.reduce((closest, sample) => (
        colorDistanceSquared(sample, weightedMean) < colorDistanceSquared(closest, weightedMean) ? sample : closest
      ));
      const targetIndex = (row * columns + column) * 4;
      result[targetIndex] = representativeColor[0];
      result[targetIndex + 1] = representativeColor[1];
      result[targetIndex + 2] = representativeColor[2];
      result[targetIndex + 3] = 255;
    }
  }
  return result;
}

function quantizeColors(pixels, requestedPaletteSize) {
  const histogram = new Map();
  for (let index = 0; index < pixels.length; index += 4) {
    const red = pixels[index];
    const green = pixels[index + 1];
    const blue = pixels[index + 2];
    const key = `${red >> 3},${green >> 3},${blue >> 3}`;
    const item = histogram.get(key) || { count: 0, red: 0, green: 0, blue: 0 };
    item.count += 1;
    item.red += red;
    item.green += green;
    item.blue += blue;
    histogram.set(key, item);
  }

  const colors = Array.from(histogram.values()).map(item => ({
    count: item.count,
    color: [item.red / item.count, item.green / item.count, item.blue / item.count],
  }));
  const paletteSize = Math.min(requestedPaletteSize, colors.length);
  if (!paletteSize) return { pixels: pixels.slice(), paletteSize: 0 };

  colors.sort((a, b) => b.count - a.count);
  const centroids = [colors[0].color.slice()];
  while (centroids.length < paletteSize) {
    let candidate = colors[0];
    let candidateScore = -1;
    for (const item of colors) {
      const nearestDistance = Math.min(...centroids.map(centroid => colorDistanceSquared(item.color, centroid)));
      const score = nearestDistance * Math.sqrt(item.count);
      if (score > candidateScore) {
        candidate = item;
        candidateScore = score;
      }
    }
    centroids.push(candidate.color.slice());
  }

  for (let iteration = 0; iteration < 8; iteration += 1) {
    const sums = centroids.map(() => ({ weight: 0, red: 0, green: 0, blue: 0 }));
    for (const item of colors) {
      let nearestIndex = 0;
      let nearestDistance = Infinity;
      centroids.forEach((centroid, index) => {
        const distance = colorDistanceSquared(item.color, centroid);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });
      const sum = sums[nearestIndex];
      sum.weight += item.count;
      sum.red += item.color[0] * item.count;
      sum.green += item.color[1] * item.count;
      sum.blue += item.color[2] * item.count;
    }
    sums.forEach((sum, index) => {
      if (sum.weight) centroids[index] = [sum.red / sum.weight, sum.green / sum.weight, sum.blue / sum.weight];
    });
  }

  const result = new Uint8ClampedArray(pixels.length);
  for (let index = 0; index < pixels.length; index += 4) {
    const color = [pixels[index], pixels[index + 1], pixels[index + 2]];
    let nearest = centroids[0];
    let nearestDistance = colorDistanceSquared(color, nearest);
    for (let paletteIndex = 1; paletteIndex < centroids.length; paletteIndex += 1) {
      const distance = colorDistanceSquared(color, centroids[paletteIndex]);
      if (distance < nearestDistance) {
        nearest = centroids[paletteIndex];
        nearestDistance = distance;
      }
    }
    result[index] = Math.round(nearest[0]);
    result[index + 1] = Math.round(nearest[1]);
    result[index + 2] = Math.round(nearest[2]);
    result[index + 3] = 255;
  }
  return { pixels: result, paletteSize: centroids.length };
}

function setLoadingState(message) {
  elements.downloadButton.disabled = true;
  elements.resizeDownloadButton.disabled = true;
  elements.previewStage.setAttribute("aria-busy", "true");
  elements.emptyState.hidden = true;
  elements.previewError.hidden = true;
  elements.canvas.style.display = "none";
  elements.previewStage.classList.remove("has-result", "empty");
  elements.loadingText.textContent = message;
  elements.loadingState.hidden = false;
}

function resetPreviewAfterFailure() {
  elements.loadingState.hidden = true;
  elements.previewStage.removeAttribute("aria-busy");
  elements.downloadButton.disabled = true;
  if (hasGenerated && currentPattern) {
    elements.canvas.style.display = "";
    elements.previewStage.classList.add("has-result");
  } else {
    elements.emptyState.hidden = false;
    elements.previewStage.classList.add("empty");
  }
}

function showGenerationError() {
  hasGenerated = false;
  currentPattern = null;
  elements.downloadButton.disabled = true;
  if (currentMode !== "photo") return;
  elements.loadingState.hidden = true;
  elements.canvas.style.display = "none";
  elements.previewStage.removeAttribute("aria-busy");
  elements.previewStage.classList.remove("has-result", "empty");
  elements.previewError.querySelector("p").textContent = "暂时没能生成图纸，请更换图片后再试。";
  elements.previewError.hidden = false;
  elements.previewHint.textContent = "图纸生成遇到问题";
  elements.gridBadge.hidden = true;
}

function drawPattern(targetCanvas, pattern, beadSize) {
  const { columns, rows, pixels } = pattern;
  targetCanvas.width = columns * beadSize + 1;
  targetCanvas.height = rows * beadSize + 1;
  const context = targetCanvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");
  // 先铺一层细灰色底，再绘制内缩色块，保证浅色区域和导出图中也能看清完整网格线。
  context.fillStyle = "#d8d5d0";
  context.fillRect(0, 0, targetCanvas.width, targetCanvas.height);

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = (row * columns + column) * 4;
      const x = column * beadSize + 1;
      const y = row * beadSize + 1;
      const emptyCell = pixels[index + 3] === 0;
      context.fillStyle = emptyCell ? "#fffefd" : `rgb(${pixels[index]}, ${pixels[index + 1]}, ${pixels[index + 2]})`;
      context.fillRect(x, y, beadSize - 1, beadSize - 1);
      if (!emptyCell) {
        context.fillStyle = "rgba(255,255,255,.13)";
        context.fillRect(x, y, beadSize - 1, Math.max(2, Math.round(beadSize / 8)));
      }
    }
  }
}

function fitPreviewCanvas() {
  if (!elements.previewStage.classList.contains("has-result")) return;
  const horizontalPadding = 28;
  const verticalPadding = 28;
  const availableWidth = Math.max(1, elements.previewStage.clientWidth - horizontalPadding);
  const availableHeight = Math.max(1, elements.previewStage.clientHeight - verticalPadding);
  const scale = Math.min(availableWidth / elements.canvas.width, availableHeight / elements.canvas.height);
  elements.canvas.style.width = `${Math.round(elements.canvas.width * scale)}px`;
  elements.canvas.style.height = `${Math.round(elements.canvas.height * scale)}px`;
}

function showEmptyPreview(title, description) {
  elements.loadingState.hidden = true;
  elements.previewError.hidden = true;
  elements.canvas.style.display = "none";
  elements.previewStage.removeAttribute("aria-busy");
  elements.previewStage.classList.remove("has-result");
  elements.previewStage.classList.add("empty");
  elements.emptyState.hidden = false;
  elements.emptyState.querySelector("strong").textContent = title;
  elements.emptyState.querySelector("p").textContent = description;
  elements.previewHint.textContent = "生成后可在这里查看效果";
  elements.gridBadge.hidden = true;
}

function showPatternInPreview(pattern, hint) {
  drawPattern(elements.canvas, pattern, 16);
  elements.emptyState.hidden = true;
  elements.loadingState.hidden = true;
  elements.previewError.hidden = true;
  elements.previewStage.removeAttribute("aria-busy");
  elements.canvas.style.display = "";
  elements.previewStage.classList.remove("empty");
  elements.previewStage.classList.add("has-result");
  elements.previewHint.textContent = hint;
  elements.gridBadge.textContent = `${pattern.columns} × ${pattern.rows} 格`;
  elements.gridBadge.hidden = false;
  requestAnimationFrame(fitPreviewCanvas);
}

function showResizePreviewError(message) {
  elements.loadingState.hidden = true;
  elements.canvas.style.display = "none";
  elements.previewStage.removeAttribute("aria-busy");
  elements.previewStage.classList.remove("has-result", "empty");
  elements.previewError.querySelector("p").textContent = message;
  elements.previewError.hidden = false;
  elements.previewHint.textContent = "尺寸调整遇到问题";
  elements.gridBadge.hidden = true;
  elements.resizeDownloadButton.disabled = true;
}

function selectFinalPattern(target, edited) {
  return edited ?? target;
}

function getFinalTargetPattern() {
  return selectFinalPattern(targetPattern, editedTargetPattern);
}

function getResizePreviewHint(pattern) {
  const reviewLabel = editedTargetPattern ? " · 已人工校对" : "";
  return `${pattern.strategyLabel} · ${pattern.sourceColumns}×${pattern.sourceRows} → ${pattern.columns}×${pattern.rows}${reviewLabel}`;
}

function switchMode(mode) {
  currentMode = mode;
  const photoMode = mode === "photo";
  elements.photoModeControls.hidden = !photoMode;
  elements.resizeModeControls.hidden = photoMode;
  elements.photoModeButton.classList.toggle("active", photoMode);
  elements.resizeModeButton.classList.toggle("active", !photoMode);
  elements.photoModeButton.setAttribute("aria-selected", String(photoMode));
  elements.resizeModeButton.setAttribute("aria-selected", String(!photoMode));
  updateResizeSourceControls();

  if (photoMode && hasGenerated && currentPattern) {
    showPatternInPreview(currentPattern, cropMode === "manual"
      ? `已应用主体范围 · ${currentPattern.paletteSize} 种颜色`
      : `已智能聚焦主体 · ${currentPattern.paletteSize} 种颜色`);
    elements.downloadButton.disabled = false;
  } else if (!photoMode && getFinalTargetPattern()) {
    const finalPattern = getFinalTargetPattern();
    showPatternInPreview(finalPattern, getResizePreviewHint(finalPattern));
    elements.resizeDownloadButton.disabled = false;
  } else if (!photoMode && sourcePattern) {
    showPatternInPreview({
      columns: sourcePattern.columns,
      rows: sourcePattern.rows,
      pixels: patternDocumentToPixels(sourcePattern),
    }, resizeSourceKind === "external" ? "外部导入 Beta · 原始矩阵已解析" : "本工具原始矩阵已读取");
    elements.resizeDownloadButton.disabled = true;
  } else if (photoMode) {
    showEmptyPreview("你的拼豆图纸会出现在这里", "先选择一张喜欢的图片吧");
  } else {
    showEmptyPreview("调整后的图纸会出现在这里", resizeFile ? "设置目标尺寸后生成" : "先上传本工具图纸或导入外部图纸");
  }
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function calculateCropRegion(editor, naturalWidth, naturalHeight) {
  const scale = editor.baseScale * editor.zoom;
  const width = Math.min(editor.frameWidth / scale, naturalWidth);
  const height = Math.min(editor.frameHeight / scale, naturalHeight);
  const x = clamp(-editor.left / scale, 0, naturalWidth - width);
  const y = clamp(-editor.top / scale, 0, naturalHeight - height);
  return { x, y, width, height, cropped: true };
}

function getCropTargetImage() {
  return cropEditorTarget === "resize" ? resizeImage : selectedImage;
}

function getCropTargetRect() {
  return cropEditorTarget === "resize" ? resizeCropRect : cropRect;
}

function getCropTargetUrl() {
  return cropEditorTarget === "resize" ? resizeFileUrl : selectedFileUrl;
}

function getEditorCropRegion() {
  const image = getCropTargetImage();
  if (!cropEditor) return getCropTargetRect();
  return calculateCropRegion(cropEditor, image.naturalWidth, image.naturalHeight);
}

function layoutCropFrame(aspectRatio) {
  const workspace = elements.cropFrame.parentElement;
  const maximumWidth = Math.max(220, workspace.clientWidth - 24);
  const maximumHeight = Math.max(220, workspace.clientHeight - 24);
  let frameWidth;
  let frameHeight;
  if (maximumWidth / maximumHeight > aspectRatio) {
    frameHeight = maximumHeight;
    frameWidth = frameHeight * aspectRatio;
  } else {
    frameWidth = maximumWidth;
    frameHeight = frameWidth / aspectRatio;
  }
  elements.cropFrame.style.width = `${Math.round(frameWidth)}px`;
  elements.cropFrame.style.height = `${Math.round(frameHeight)}px`;
  return { frameWidth, frameHeight };
}

function renderCropEditor() {
  if (!cropEditor) return;
  const image = getCropTargetImage();
  const scale = cropEditor.baseScale * cropEditor.zoom;
  const imageWidth = image.naturalWidth * scale;
  const imageHeight = image.naturalHeight * scale;
  cropEditor.left = clamp(cropEditor.left, cropEditor.frameWidth - imageWidth, 0);
  cropEditor.top = clamp(cropEditor.top, cropEditor.frameHeight - imageHeight, 0);
  elements.cropImage.style.width = `${imageWidth}px`;
  elements.cropImage.style.height = `${imageHeight}px`;
  elements.cropImage.style.left = `${cropEditor.left}px`;
  elements.cropImage.style.top = `${cropEditor.top}px`;
  elements.cropZoom.value = String(cropEditor.zoom);
}

function initializeCropEditor(region, aspectRatio) {
  const image = getCropTargetImage();
  const { frameWidth, frameHeight } = layoutCropFrame(aspectRatio);
  const baseScale = Math.max(frameWidth / image.naturalWidth, frameHeight / image.naturalHeight);
  const desiredScale = Math.max(frameWidth / region.width, frameHeight / region.height);
  const zoom = clamp(desiredScale / baseScale, 1, 6);
  const scale = baseScale * zoom;
  const centerX = region.x + region.width / 2;
  const centerY = region.y + region.height / 2;
  cropEditor = {
    aspectRatio,
    baseScale,
    frameWidth,
    frameHeight,
    zoom,
    left: frameWidth / 2 - centerX * scale,
    top: frameHeight / 2 - centerY * scale,
  };
  renderCropEditor();
}

function updateCropZoom(nextZoom) {
  if (!cropEditor) return;
  const previousScale = cropEditor.baseScale * cropEditor.zoom;
  const centerX = (cropEditor.frameWidth / 2 - cropEditor.left) / previousScale;
  const centerY = (cropEditor.frameHeight / 2 - cropEditor.top) / previousScale;
  cropEditor.zoom = clamp(Number(nextZoom), 1, 6);
  const nextScale = cropEditor.baseScale * cropEditor.zoom;
  cropEditor.left = cropEditor.frameWidth / 2 - centerX * nextScale;
  cropEditor.top = cropEditor.frameHeight / 2 - centerY * nextScale;
  renderCropEditor();
}

function getSelectedAspectRatio() {
  const image = getCropTargetImage();
  const rect = getCropTargetRect();
  const value = elements.cropAspect.value;
  if (value === "original") return image.naturalWidth / image.naturalHeight;
  if (value === "current") return rect.width / rect.height;
  return Number(value);
}

function openCropEditor(target = "photo") {
  cropEditorTarget = target;
  const image = getCropTargetImage();
  const rect = getCropTargetRect();
  if (!image || !rect) return;
  elements.cropImage.src = getCropTargetUrl();
  elements.cropModal.hidden = false;
  document.body.classList.add("crop-open");
  elements.cropAspect.value = "current";
  elements.cropAspect.disabled = target === "resize";
  elements.cropModalTitle.textContent = target === "resize" ? "选择图纸区域" : "调整主体范围";
  elements.cropModalDescription.textContent = target === "resize"
    ? "只保留正式拼豆网格，排除编号、图例、水印和外围空白"
    : "拖动图片并缩放，让重要轮廓完整出现在框内";
  const currentOption = elements.cropAspect.querySelector('option[value="current"]');
  const sourceColumns = Number(elements.sourceGridWidth.value);
  const sourceRows = Number(elements.sourceGridHeight.value);
  const resizeAspect = target === "resize" && Number.isInteger(sourceColumns) && sourceColumns > 0 && Number.isInteger(sourceRows) && sourceRows > 0
    ? sourceColumns / sourceRows
    : rect.width / rect.height;
  currentOption.textContent = target === "resize" && resizeAspect !== rect.width / rect.height
    ? `按原始格数 ${sourceColumns}:${sourceRows}`
    : `当前范围 ${Math.round(rect.width)}×${Math.round(rect.height)}`;
  requestAnimationFrame(() => {
    initializeCropEditor(rect, resizeAspect);
    elements.applyCropButton.focus();
  });
}

function closeCropEditor() {
  elements.cropModal.hidden = true;
  document.body.classList.remove("crop-open");
  cropEditor = null;
  elements.cropAspect.disabled = false;
  (cropEditorTarget === "resize" ? elements.selectPatternAreaButton : elements.adjustCropButton).focus();
}

function applyResizeCropRegion(region) {
  resizeCropRect = normalizeCropRegion(region, resizeImage.naturalWidth, resizeImage.naturalHeight);
  resizeCropMode = "manual";
  resizeCroppedCanvas = null;
  resetExternalImportConfirmation();
  elements.resizeDownloadButton.disabled = true;
  closeCropEditor();
  showEmptyPreview("图纸区域已确认", "填写原始格数，然后生成调整后图纸");
}

async function applyCropRegion() {
  const region = getEditorCropRegion();
  if (!region) return;
  if (cropEditorTarget === "resize") {
    requestOverwriteConfirmation(() => applyResizeCropRegion(region));
  } else {
    cropRect = normalizeCropRegion(region, selectedImage.naturalWidth, selectedImage.naturalHeight);
    cropMode = "manual";
    croppedCanvas = null;
    closeCropEditor();
    await renderBeadPattern();
  }
}

function generatePixelArt(sourceCroppedCanvas, gridSize) {
  if (!(sourceCroppedCanvas instanceof HTMLCanvasElement)) throw new Error("generatePixelArt requires a cropped Canvas");
  const { columns, rows } = getOutputDimensions({
    naturalWidth: sourceCroppedCanvas.width,
    naturalHeight: sourceCroppedCanvas.height,
  }, gridSize);
  const sampleCanvas = document.createElement("canvas");
  sampleCanvas.width = columns * SAMPLES_PER_CELL;
  sampleCanvas.height = rows * SAMPLES_PER_CELL;
  const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!sampleContext) throw new Error("Canvas is not supported");
  sampleContext.imageSmoothingEnabled = true;
  sampleContext.imageSmoothingQuality = "high";
  sampleContext.fillStyle = "#ffffff";
  sampleContext.fillRect(0, 0, sampleCanvas.width, sampleCanvas.height);
  sampleContext.drawImage(sourceCroppedCanvas, 0, 0, sampleCanvas.width, sampleCanvas.height);
  const sampledPixels = sampleContext.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height).data;
  const representativePixels = getRegionRepresentativePixels(sampledPixels, columns, rows, SAMPLES_PER_CELL);
  const quantized = quantizeColors(representativePixels, PALETTE_SIZE_BY_GRID[gridSize]);
  return { columns, rows, pixels: quantized.pixels, paletteSize: quantized.paletteSize, gridSize };
}

function logCropDebug(sourceCroppedCanvas, pattern) {
  if (!IS_DEVELOPMENT) return;
  console.debug("[拼豆裁切]", {
    mode: cropMode,
    original: { width: selectedImage.naturalWidth, height: selectedImage.naturalHeight },
    cropRect: { ...cropRect },
    croppedCanvas: { width: sourceCroppedCanvas.width, height: sourceCroppedCanvas.height },
    grid: { columns: pattern.columns, rows: pattern.rows },
    paletteSize: pattern.paletteSize,
  });
}

async function renderBeadPattern() {
  if (!selectedImage) {
    showError("请先选择一张图片，再生成拼豆图纸。");
    return;
  }

  clearError();
  const version = ++renderVersion;
  setLoadingState("正在排列每一颗拼豆…");
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 80)));
  if (version !== renderVersion) return;

  try {
    const gridSize = getGridSize();
    cropRect = normalizeCropRegion(cropRect, selectedImage.naturalWidth, selectedImage.naturalHeight);
    if (!croppedCanvas) croppedCanvas = createCroppedSourceCanvas(selectedImage, cropRect);
    const generated = generatePixelArt(croppedCanvas, gridSize);
    if (version !== renderVersion) return;

    const patternDocument = createPatternDocument(generated.pixels, generated.columns, generated.rows);
    currentPattern = {
      ...generated,
      crop: { ...cropRect },
      sourceCanvas: croppedCanvas,
      patternDocument,
      pattern: patternDocument.pattern,
      palette: patternDocument.palette,
    };
    logCropDebug(croppedCanvas, currentPattern);
    elements.downloadButton.disabled = false;
    hasGenerated = true;
    if (currentMode === "photo") {
      showPatternInPreview(currentPattern, cropMode === "manual"
        ? `已应用主体范围 · ${currentPattern.paletteSize} 种颜色`
        : `已智能聚焦主体 · ${currentPattern.paletteSize} 种颜色`);
    }
  } catch (error) {
    console.error("Failed to generate bead pattern", error);
    if (version === renderVersion) showGenerationError();
  }
}

async function downloadPattern() {
  if (!hasGenerated || !currentPattern || !selectedFile) return;
  try {
    const downloadCanvas = document.createElement("canvas");
    // 直接复用预览已经生成的像素结果，不重新读取原图，也不运行另一套裁切或量化。
    drawPattern(downloadCanvas, currentPattern, 32);
    await downloadPatternPng(
      downloadCanvas,
      currentPattern,
      getDownloadFilename(selectedFile.name, currentPattern.columns, currentPattern.rows),
    );
  } catch (error) {
    console.error("Failed to download bead pattern", error);
    showError("下载没有成功，请稍后再试。当前图纸仍可继续预览。");
  }
}

function showResizeError(message) {
  elements.resizeError.textContent = message;
  elements.resizeError.hidden = false;
}

function clearResizeError() {
  elements.resizeError.textContent = "";
  elements.resizeError.hidden = true;
}

function openResizeFilePicker() {
  elements.resizeInput.value = "";
  elements.resizeInput.click();
}

function closeOverwriteConfirmation() {
  elements.overwriteConfirmModal.hidden = true;
  if (elements.cropModal.hidden && elements.importReviewModal.hidden) document.body.classList.remove("crop-open");
}

function requestOverwriteConfirmation(action) {
  if (!editedTargetPattern) {
    action();
    return;
  }
  pendingOverwriteAction = action;
  elements.overwriteConfirmModal.hidden = false;
  document.body.classList.add("crop-open");
  elements.confirmOverwriteButton.focus();
}

function cancelOverwriteConfirmation() {
  pendingOverwriteAction = null;
  closeOverwriteConfirmation();
}

function confirmOverwrite() {
  const action = pendingOverwriteAction;
  pendingOverwriteAction = null;
  editedTargetPattern = null;
  closeOverwriteConfirmation();
  updateResizeSourceControls();
  if (currentMode === "resize" && targetPattern) {
    showPatternInPreview(targetPattern, getResizePreviewHint(targetPattern));
    elements.resizeDownloadButton.disabled = false;
  }
  action?.();
}

function requestResizeFileLoad(file) {
  if (!file) return;
  requestOverwriteConfirmation(() => loadResizeFile(file));
}

function updateResizeSourceControls() {
  const nativeSource = resizeSourceKind === "native" || resizeSourceKind === "current";
  elements.sourceGridWidth.disabled = nativeSource;
  elements.sourceGridHeight.disabled = nativeSource;
  elements.selectPatternAreaButton.hidden = nativeSource;
  elements.reviewImportedPatternButton.hidden = resizeSourceKind !== "external" || !sourcePattern;
  elements.reviewResultButton.hidden = currentMode !== "resize"
    || !targetPattern;
  elements.manualReviewStatus.hidden = currentMode !== "resize" || !editedTargetPattern;
  elements.resizeGenerateButton.textContent = "生成调整后图纸";
  elements.useCurrentPatternButton.hidden = !currentPattern;
}

function setResizeDocumentDimensions(patternDocument, resetTarget = false) {
  elements.sourceGridWidth.value = String(patternDocument.columns);
  elements.sourceGridHeight.value = String(patternDocument.rows);
  if (resetTarget || !elements.targetGridWidth.value || !elements.targetGridHeight.value) {
    elements.targetGridWidth.value = String(patternDocument.columns);
    elements.targetGridHeight.value = String(patternDocument.rows);
  } else if (elements.lockAspectRatio.checked) {
    handleTargetDimensionInput("width");
  }
  updateResizeScaleWarning();
}

function resetExternalImportConfirmation() {
  if (resizeSourceKind !== "external") return;
  const hadSource = Boolean(sourcePattern) || Boolean(targetPattern) || Boolean(editedTargetPattern);
  sourcePattern = null;
  importReviewDocument = null;
  importReviewInitialDocument = null;
  targetPattern = null;
  editedTargetPattern = null;
  elements.resizeDownloadButton.disabled = true;
  if (resizeFile && resizeImage) {
    elements.resizeFileMeta.textContent = `外部图纸导入 Beta · ${resizeImage.naturalWidth} × ${resizeImage.naturalHeight} · 等待自动解析`;
  }
  updateResizeSourceControls();
  if (hadSource && currentMode === "resize") showEmptyPreview("原始矩阵需要重新解析", "点击生成调整后图纸继续");
}

function useCurrentPatternForResize() {
  if (!currentPattern) return;
  sourcePattern = createPatternDocument(currentPattern.pixels, currentPattern.columns, currentPattern.rows);
  resizeSourceKind = "current";
  targetPattern = null;
  editedTargetPattern = null;
  resizeImage = null;
  resizeFile = selectedFile || { name: "本工具图纸.png" };
  resizeCropRect = null;
  resizeCropMode = "native";
  resizeCroppedCanvas = null;
  elements.resizeFileThumb.src = elements.canvas.toDataURL("image/png");
  elements.resizeFileName.textContent = "刚生成的本工具图纸";
  elements.resizeFileName.title = "刚生成的本工具图纸";
  elements.resizeFileMeta.textContent = `原始矩阵 ${currentPattern.columns} × ${currentPattern.rows} · ${sourcePattern.palette.length} 种颜色`;
  elements.resizeUploadBox.hidden = true;
  elements.resizeFileCard.hidden = false;
  elements.resizeDownloadButton.disabled = true;
  setResizeDocumentDimensions(sourcePattern, true);
  updateResizeSourceControls();
  if (currentMode === "resize") showEmptyPreview("原始矩阵已就绪", "设置目标尺寸和缩小策略后生成");
}

async function loadResizeFile(file) {
  clearResizeError();
  const validationError = validateFile(file);
  if (validationError) {
    showResizeError(validationError.replace("再生成拼豆图纸", "再调整图纸尺寸"));
    elements.resizeInput.value = "";
    return;
  }

  const version = ++resizeLoadVersion;
  if (currentMode === "resize") setLoadingState("正在读取已有图纸…");
  let embeddedDocument = null;
  if (file.type === "image/png" || /\.png$/i.test(file.name)) {
    embeddedDocument = extractPatternDocumentFromPng(new Uint8Array(await file.arrayBuffer()));
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
  } catch {
    URL.revokeObjectURL(url);
    if (version !== resizeLoadVersion) return;
    showResizeError("无法读取这张图纸，请尝试换一张图片。");
    if (currentMode === "resize") showEmptyPreview("调整后的图纸会出现在这里", "请换一张可读取的图纸");
    return;
  }
  if (version !== resizeLoadVersion) {
    URL.revokeObjectURL(url);
    return;
  }

  if (resizeFileUrl) URL.revokeObjectURL(resizeFileUrl);
  resizeFileUrl = url;
  resizeImage = image;
  resizeFile = file;
  targetPattern = null;
  editedTargetPattern = null;
  sourcePattern = embeddedDocument;
  resizeSourceKind = embeddedDocument ? "native" : "external";
  importReviewDocument = null;
  importReviewInitialDocument = null;
  resizeCropRect = embeddedDocument ? null : { x: 0, y: 0, width: image.naturalWidth, height: image.naturalHeight };
  resizeCropMode = embeddedDocument ? "native" : "unselected";
  resizeCroppedCanvas = null;
  elements.resizeDownloadButton.disabled = true;
  elements.resizeFileThumb.src = url;
  const displayName = normalizeFileName(file.name);
  elements.resizeFileName.textContent = displayName;
  elements.resizeFileName.title = displayName;
  elements.resizeFileMeta.textContent = embeddedDocument
    ? `本工具图纸 · 原始矩阵 ${embeddedDocument.columns} × ${embeddedDocument.rows} · ${embeddedDocument.palette.length} 种颜色`
    : `外部图纸导入 Beta · ${image.naturalWidth} × ${image.naturalHeight} · 等待自动解析`;
  elements.resizeUploadBox.hidden = true;
  elements.resizeFileCard.hidden = false;
  if (embeddedDocument) setResizeDocumentDimensions(embeddedDocument, true);
  updateResizeSourceControls();
  if (currentMode === "resize") {
    showEmptyPreview(
      embeddedDocument ? "已读取本工具原始矩阵" : "外部图纸导入 Beta",
      embeddedDocument ? "设置目标尺寸和缩小策略后生成" : "先选择图纸区域、填写原始格数，再生成调整后的图纸",
    );
  }
}

function createResizeCroppedCanvas(image, region) {
  const normalizedRegion = normalizeCropRegion(region, image.naturalWidth, image.naturalHeight);
  const scale = Math.min(1, 2400 / Math.max(normalizedRegion.width, normalizedRegion.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(normalizedRegion.width * scale));
  canvas.height = Math.max(1, Math.round(normalizedRegion.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not supported");
  context.imageSmoothingEnabled = false;
  context.drawImage(
    image,
    normalizedRegion.x,
    normalizedRegion.y,
    normalizedRegion.width,
    normalizedRegion.height,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  return canvas;
}

const IMPORT_REVIEW_CELL_SIZE = 16;
const IMPORT_HISTORY_LIMIT = 50;

function getBrushCells(centerRow, centerColumn, brushSize, rows, columns) {
  const startOffset = -Math.floor(brushSize / 2);
  const cells = [];
  for (let rowOffset = startOffset; rowOffset < startOffset + brushSize; rowOffset += 1) {
    for (let columnOffset = startOffset; columnOffset < startOffset + brushSize; columnOffset += 1) {
      const row = centerRow + rowOffset;
      const column = centerColumn + columnOffset;
      if (row >= 0 && row < rows && column >= 0 && column < columns) cells.push({ row, column });
    }
  }
  return cells;
}

function getRectangleCells(startCell, endCell, mode = "fill") {
  const minimumRow = Math.min(startCell.row, endCell.row);
  const maximumRow = Math.max(startCell.row, endCell.row);
  const minimumColumn = Math.min(startCell.column, endCell.column);
  const maximumColumn = Math.max(startCell.column, endCell.column);
  const cells = [];
  for (let row = minimumRow; row <= maximumRow; row += 1) {
    for (let column = minimumColumn; column <= maximumColumn; column += 1) {
      if (mode === "fill" || row === minimumRow || row === maximumRow || column === minimumColumn || column === maximumColumn) {
        cells.push({ row, column });
      }
    }
  }
  return cells;
}

function getFloodFillCells(pattern, startRow, startColumn) {
  const rows = pattern.length;
  const columns = pattern[0]?.length || 0;
  if (startRow < 0 || startRow >= rows || startColumn < 0 || startColumn >= columns) return [];
  const targetValue = pattern[startRow][startColumn];
  const visited = new Uint8Array(rows * columns);
  const queue = [{ row: startRow, column: startColumn }];
  const cells = [];
  visited[startRow * columns + startColumn] = 1;
  for (let cursor = 0; cursor < queue.length; cursor += 1) {
    const cell = queue[cursor];
    cells.push(cell);
    for (const [rowOffset, columnOffset] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const row = cell.row + rowOffset;
      const column = cell.column + columnOffset;
      if (row < 0 || row >= rows || column < 0 || column >= columns) continue;
      const index = row * columns + column;
      if (visited[index] || pattern[row][column] !== targetValue) continue;
      visited[index] = 1;
      queue.push({ row, column });
    }
  }
  return cells;
}

function getLineCells(startCell, endCell) {
  const cells = [];
  let column = startCell.column;
  let row = startCell.row;
  const deltaColumn = Math.abs(endCell.column - column);
  const deltaRow = Math.abs(endCell.row - row);
  const stepColumn = column < endCell.column ? 1 : -1;
  const stepRow = row < endCell.row ? 1 : -1;
  let error = deltaColumn - deltaRow;
  while (true) {
    cells.push({ row, column });
    if (column === endCell.column && row === endCell.row) break;
    const doubledError = error * 2;
    if (doubledError > -deltaRow) {
      error -= deltaRow;
      column += stepColumn;
    }
    if (doubledError < deltaColumn) {
      error += deltaColumn;
      row += stepRow;
    }
  }
  return cells;
}

function updateImportReviewSummary() {
  if (!importReviewDocument) return;
  const occupied = importReviewDocument.pattern.flat().filter(value => value >= 0).length;
  const action = importReviewTarget === "target" ? "应用后预览和下载会立即更新。" : "应用后会重新生成调整后的图纸。";
  elements.importReviewSummary.textContent = `${importReviewDocument.columns} × ${importReviewDocument.rows} 格 · ${importReviewDocument.palette.length} 种候选颜色 · ${occupied} 个图案格。${action}`;
}

function drawImportReviewCell(row, column) {
  if (!importReviewDocument) return;
  const context = elements.importReviewCanvas.getContext("2d");
  const x = column * IMPORT_REVIEW_CELL_SIZE;
  const y = row * IMPORT_REVIEW_CELL_SIZE;
  const paletteIndex = importReviewDocument.pattern[row][column];
  const color = paletteIndex < 0 ? null : importReviewDocument.palette[paletteIndex];
  context.fillStyle = "#d8d5d0";
  context.fillRect(x, y, IMPORT_REVIEW_CELL_SIZE + 1, IMPORT_REVIEW_CELL_SIZE + 1);
  context.fillStyle = color ? `rgb(${color.join(",")})` : "#fffefd";
  context.fillRect(x + 1, y + 1, IMPORT_REVIEW_CELL_SIZE - 1, IMPORT_REVIEW_CELL_SIZE - 1);
}

function applyImportZoom(nextZoom) {
  if (!importEditor || !importReviewDocument) return;
  const stage = elements.importReviewStage;
  const previousZoom = importEditor.zoom;
  const centerRatioX = (stage.scrollLeft + stage.clientWidth / 2) / Math.max(1, stage.scrollWidth);
  const centerRatioY = (stage.scrollTop + stage.clientHeight / 2) / Math.max(1, stage.scrollHeight);
  importEditor.zoom = clamp(Number(nextZoom), 0.5, 4);
  const displayWidth = elements.importReviewCanvas.width * importEditor.zoom;
  const displayHeight = elements.importReviewCanvas.height * importEditor.zoom;
  elements.importCanvasShell.style.width = `${displayWidth}px`;
  elements.importCanvasShell.style.height = `${displayHeight}px`;
  elements.importCanvasShell.style.margin = displayWidth < stage.clientWidth - 28 ? "0 auto" : "0";
  elements.importZoomLabel.value = `${Math.round(importEditor.zoom * 100)}%`;
  if (previousZoom !== importEditor.zoom) {
    requestAnimationFrame(() => {
      stage.scrollLeft = Math.max(0, centerRatioX * stage.scrollWidth - stage.clientWidth / 2);
      stage.scrollTop = Math.max(0, centerRatioY * stage.scrollHeight - stage.clientHeight / 2);
    });
  }
}

function fitImportReviewCanvas() {
  if (!importEditor) return;
  const stage = elements.importReviewStage;
  const zoom = Math.min(
    (stage.clientWidth - 28) / elements.importReviewCanvas.width,
    (stage.clientHeight - 28) / elements.importReviewCanvas.height,
  );
  applyImportZoom(clamp(zoom, 0.5, 4));
}

function renderImportReviewCanvas() {
  if (!importReviewDocument) return;
  const width = importReviewDocument.columns * IMPORT_REVIEW_CELL_SIZE + 1;
  const height = importReviewDocument.rows * IMPORT_REVIEW_CELL_SIZE + 1;
  elements.importReviewCanvas.width = width;
  elements.importReviewCanvas.height = height;
  elements.importReviewOverlay.width = width;
  elements.importReviewOverlay.height = height;
  for (let row = 0; row < importReviewDocument.rows; row += 1) {
    for (let column = 0; column < importReviewDocument.columns; column += 1) drawImportReviewCell(row, column);
  }
  updateImportReviewSummary();
  applyImportZoom(importEditor?.zoom || 1);
}

function clearImportOverlay() {
  const context = elements.importReviewOverlay.getContext("2d");
  context.clearRect(0, 0, elements.importReviewOverlay.width, elements.importReviewOverlay.height);
}

function drawImportOverlayCells(cells, fill = "rgba(49, 92, 79, .2)", stroke = "rgba(49, 92, 79, .9)") {
  clearImportOverlay();
  const context = elements.importReviewOverlay.getContext("2d");
  context.fillStyle = fill;
  context.strokeStyle = stroke;
  context.lineWidth = 2;
  for (const cell of cells) {
    const x = cell.column * IMPORT_REVIEW_CELL_SIZE;
    const y = cell.row * IMPORT_REVIEW_CELL_SIZE;
    context.fillRect(x + 1, y + 1, IMPORT_REVIEW_CELL_SIZE - 1, IMPORT_REVIEW_CELL_SIZE - 1);
    context.strokeRect(x + 1, y + 1, IMPORT_REVIEW_CELL_SIZE - 2, IMPORT_REVIEW_CELL_SIZE - 2);
  }
}

function getImportCellFromPointer(event) {
  if (!importReviewDocument) return null;
  const rect = elements.importReviewOverlay.getBoundingClientRect();
  const x = (event.clientX - rect.left) * elements.importReviewOverlay.width / rect.width;
  const y = (event.clientY - rect.top) * elements.importReviewOverlay.height / rect.height;
  const column = Math.floor(x / IMPORT_REVIEW_CELL_SIZE);
  const row = Math.floor(y / IMPORT_REVIEW_CELL_SIZE);
  if (row < 0 || row >= importReviewDocument.rows || column < 0 || column >= importReviewDocument.columns) return null;
  return { row, column };
}

function updateImportCellInfo(cell) {
  if (!cell || !importReviewDocument) {
    elements.importCellInfo.textContent = "移动到格子上查看行列和颜色";
    return;
  }
  const paletteIndex = importReviewDocument.pattern[cell.row][cell.column];
  const colorLabel = paletteIndex < 0 ? "空白" : `内部颜色 ${paletteIndex + 1}`;
  elements.importCellInfo.textContent = `第${cell.row + 1}行，第${cell.column + 1}列，${colorLabel}`;
}

function setImportTool(tool) {
  if (!importEditor) return;
  importEditor.tool = tool;
  document.querySelectorAll("[data-import-tool]").forEach(button => {
    button.classList.toggle("selected", button.dataset.importTool === tool);
  });
  elements.importReviewOverlay.style.cursor = tool === "pan" ? "grab" : tool === "eyedropper" ? "copy" : "crosshair";
  clearImportOverlay();
}

function updateImportHistoryButtons() {
  if (!importEditor) return;
  elements.undoImportButton.disabled = importEditor.history.length === 0;
  elements.redoImportButton.disabled = importEditor.redo.length === 0;
  elements.undoAllImportButton.disabled = importEditor.history.length === 0;
  elements.clearImportSelectionButton.disabled = !importEditor.selection;
}

function beginImportOperation(label) {
  importEditor.activeOperation = { label, changes: new Map(), visited: new Set() };
}

function applyImportCells(cells, value) {
  const operation = importEditor.activeOperation;
  if (!operation) return;
  for (const { row, column } of cells) {
    const index = row * importReviewDocument.columns + column;
    if (operation.visited.has(index)) continue;
    operation.visited.add(index);
    const before = importReviewDocument.pattern[row][column];
    if (before === value) continue;
    operation.changes.set(index, { row, column, before, after: value });
    importReviewDocument.pattern[row][column] = value;
    drawImportReviewCell(row, column);
  }
}

function commitImportOperation() {
  const operation = importEditor.activeOperation;
  importEditor.activeOperation = null;
  if (!operation || operation.changes.size === 0) return;
  importEditor.history.push({ label: operation.label, changes: Array.from(operation.changes.values()) });
  if (importEditor.history.length > IMPORT_HISTORY_LIMIT) importEditor.history.shift();
  importEditor.redo = [];
  updateImportHistoryButtons();
  updateImportReviewSummary();
}

function applyImportHistoryEntry(entry, direction) {
  for (const change of entry.changes) {
    importReviewDocument.pattern[change.row][change.column] = direction === "undo" ? change.before : change.after;
    drawImportReviewCell(change.row, change.column);
  }
  updateImportReviewSummary();
}

function undoImportEdit() {
  if (!importEditor?.history.length) return;
  const entry = importEditor.history.pop();
  applyImportHistoryEntry(entry, "undo");
  importEditor.redo.push(entry);
  updateImportHistoryButtons();
}

function redoImportEdit() {
  if (!importEditor?.redo.length) return;
  const entry = importEditor.redo.pop();
  applyImportHistoryEntry(entry, "redo");
  importEditor.history.push(entry);
  updateImportHistoryButtons();
}

function undoAllImportEdits() {
  if (!importEditor) return;
  while (importEditor.history.length) {
    const entry = importEditor.history.pop();
    applyImportHistoryEntry(entry, "undo");
    importEditor.redo.push(entry);
  }
  updateImportHistoryButtons();
}

function drawImportRectanglePreview(startCell, endCell) {
  clearImportOverlay();
  const minimumRow = Math.min(startCell.row, endCell.row);
  const maximumRow = Math.max(startCell.row, endCell.row);
  const minimumColumn = Math.min(startCell.column, endCell.column);
  const maximumColumn = Math.max(startCell.column, endCell.column);
  const x = minimumColumn * IMPORT_REVIEW_CELL_SIZE;
  const y = minimumRow * IMPORT_REVIEW_CELL_SIZE;
  const width = (maximumColumn - minimumColumn + 1) * IMPORT_REVIEW_CELL_SIZE;
  const height = (maximumRow - minimumRow + 1) * IMPORT_REVIEW_CELL_SIZE;
  const context = elements.importReviewOverlay.getContext("2d");
  context.fillStyle = "rgba(49, 92, 79, .16)";
  context.strokeStyle = "rgba(49, 92, 79, .95)";
  context.lineWidth = 2;
  context.fillRect(x + 1, y + 1, width - 1, height - 1);
  context.strokeRect(x + 1, y + 1, width - 2, height - 2);
}

function showImportHover(cell) {
  updateImportCellInfo(cell);
  if (!cell || !importEditor || importEditor.pointerMode) return;
  const tool = importEditor.tool;
  const cells = tool === "brush" || tool === "eraser"
    ? getBrushCells(cell.row, cell.column, importEditor.brushSize, importReviewDocument.rows, importReviewDocument.columns)
    : [cell];
  drawImportOverlayCells(cells, tool === "eraser" ? "rgba(223, 117, 101, .18)" : "rgba(49, 92, 79, .18)");
}

function pickImportColor(cell) {
  if (!cell) return;
  selectImportPalette(importReviewDocument.pattern[cell.row][cell.column]);
  setImportTool("brush");
  showImportHover(cell);
}

function paintImportBrushLine(fromCell, toCell) {
  const value = importEditor.tool === "eraser" ? -1 : selectedImportPaletteIndex;
  for (const lineCell of getLineCells(fromCell, toCell)) {
    const cells = getBrushCells(
      lineCell.row,
      lineCell.column,
      importEditor.brushSize,
      importReviewDocument.rows,
      importReviewDocument.columns,
    );
    applyImportCells(cells, value);
  }
}

function beginImportPointer(event) {
  if (!importEditor || event.button !== 0) return;
  const cell = getImportCellFromPointer(event);
  if ((event.altKey || importEditor.tool === "eyedropper") && cell) {
    event.preventDefault();
    pickImportColor(cell);
    return;
  }
  const panMode = importEditor.spacePressed || importEditor.tool === "pan";
  if (!panMode && !cell) return;
  event.preventDefault();
  elements.importReviewOverlay.setPointerCapture(event.pointerId);
  if (panMode) {
    importEditor.pointerMode = "pan";
    importEditor.panStart = {
      x: event.clientX,
      y: event.clientY,
      scrollLeft: elements.importReviewStage.scrollLeft,
      scrollTop: elements.importReviewStage.scrollTop,
    };
    elements.importReviewOverlay.style.cursor = "grabbing";
    return;
  }
  if (importEditor.tool === "bucket") {
    beginImportOperation("油漆桶填充");
    applyImportCells(getFloodFillCells(importReviewDocument.pattern, cell.row, cell.column), selectedImportPaletteIndex);
    commitImportOperation();
    if (elements.importReviewOverlay.hasPointerCapture?.(event.pointerId)) elements.importReviewOverlay.releasePointerCapture(event.pointerId);
    showImportHover(cell);
    return;
  }
  if (importEditor.tool === "rectangle") {
    importEditor.pointerMode = "rectangle";
    importEditor.rectangleStart = cell;
    importEditor.rectangleCurrent = cell;
    drawImportRectanglePreview(cell, cell);
    return;
  }
  if (importEditor.tool === "brush" || importEditor.tool === "eraser") {
    importEditor.pointerMode = "brush";
    importEditor.lastCell = cell;
    beginImportOperation(importEditor.tool === "eraser" ? "橡皮擦" : "画笔");
    paintImportBrushLine(cell, cell);
    showImportHover(cell);
  }
}

function moveImportPointer(event) {
  if (!importEditor) return;
  if (importEditor.pointerMode === "pan") {
    event.preventDefault();
    elements.importReviewStage.scrollLeft = importEditor.panStart.scrollLeft - (event.clientX - importEditor.panStart.x);
    elements.importReviewStage.scrollTop = importEditor.panStart.scrollTop - (event.clientY - importEditor.panStart.y);
    return;
  }
  const cell = getImportCellFromPointer(event);
  if (importEditor.pointerMode === "brush") {
    if (!cell) return;
    event.preventDefault();
    paintImportBrushLine(importEditor.lastCell, cell);
    importEditor.lastCell = cell;
    updateImportCellInfo(cell);
    const hoverCells = getBrushCells(cell.row, cell.column, importEditor.brushSize, importReviewDocument.rows, importReviewDocument.columns);
    drawImportOverlayCells(hoverCells, importEditor.tool === "eraser" ? "rgba(223, 117, 101, .18)" : "rgba(49, 92, 79, .18)");
    return;
  }
  if (importEditor.pointerMode === "rectangle") {
    if (!cell) return;
    event.preventDefault();
    importEditor.rectangleCurrent = cell;
    updateImportCellInfo(cell);
    drawImportRectanglePreview(importEditor.rectangleStart, cell);
    return;
  }
  showImportHover(cell);
}

function finishImportPointer(event, cancelled = false) {
  if (!importEditor?.pointerMode) return;
  const pointerMode = importEditor.pointerMode;
  const cell = getImportCellFromPointer(event) || importEditor.rectangleCurrent || importEditor.lastCell;
  if (pointerMode === "brush") {
    commitImportOperation();
  } else if (pointerMode === "rectangle" && !cancelled && cell) {
    const startCell = importEditor.rectangleStart;
    const endCell = cell;
    const rectangleMode = importEditor.rectangleMode;
    beginImportOperation(rectangleMode === "border" ? "矩形边框" : "矩形填充");
    applyImportCells(getRectangleCells(startCell, endCell, rectangleMode), selectedImportPaletteIndex);
    commitImportOperation();
    importEditor.selection = { startCell, endCell };
  }
  importEditor.pointerMode = null;
  importEditor.lastCell = null;
  importEditor.rectangleStart = null;
  importEditor.rectangleCurrent = null;
  importEditor.panStart = null;
  updateImportHistoryButtons();
  if (importEditor.tool === "pan") elements.importReviewOverlay.style.cursor = "grab";
  if (importEditor.selection) drawImportRectanglePreview(importEditor.selection.startCell, importEditor.selection.endCell);
  else showImportHover(cell);
  if (elements.importReviewOverlay.hasPointerCapture?.(event.pointerId)) elements.importReviewOverlay.releasePointerCapture(event.pointerId);
}

function clearImportSelection() {
  if (!importEditor?.selection) return;
  beginImportOperation("清空选中区域");
  applyImportCells(getRectangleCells(importEditor.selection.startCell, importEditor.selection.endCell, "fill"), -1);
  commitImportOperation();
  drawImportRectanglePreview(importEditor.selection.startCell, importEditor.selection.endCell);
}

function restoreImportInitialResult() {
  if (!importEditor || !importReviewInitialDocument) return;
  beginImportOperation("恢复打开编辑器时的结果");
  const cells = [];
  for (let row = 0; row < importReviewDocument.rows; row += 1) {
    for (let column = 0; column < importReviewDocument.columns; column += 1) {
      if (importReviewDocument.pattern[row][column] !== importReviewInitialDocument.pattern[row][column]) cells.push({ row, column });
    }
  }
  for (const cell of cells) applyImportCells([cell], importReviewInitialDocument.pattern[cell.row][cell.column]);
  commitImportOperation();
  importEditor.selection = null;
  clearImportOverlay();
  updateImportHistoryButtons();
  elements.resetImportConfirm.hidden = true;
}

function selectImportPalette(paletteIndex) {
  selectedImportPaletteIndex = paletteIndex;
  elements.importPalette.querySelectorAll("button").forEach(button => {
    button.classList.toggle("selected", Number(button.dataset.paletteIndex) === paletteIndex);
  });
}

function renderImportPalette() {
  elements.importPalette.textContent = "";
  const blankButton = document.createElement("button");
  blankButton.type = "button";
  blankButton.textContent = "空白";
  blankButton.dataset.paletteIndex = "-1";
  blankButton.style.setProperty("--swatch", "#fffefd");
  blankButton.addEventListener("click", () => selectImportPalette(-1));
  elements.importPalette.appendChild(blankButton);
  importReviewDocument.palette.forEach((color, paletteIndex) => {
    const button = document.createElement("button");
    button.type = "button";
    button.title = `颜色 ${paletteIndex + 1}：rgb(${color.join(", ")})`;
    button.setAttribute("aria-label", button.title);
    button.dataset.paletteIndex = String(paletteIndex);
    button.style.setProperty("--swatch", `rgb(${color.join(",")})`);
    const luminance = color[0] * 0.299 + color[1] * 0.587 + color[2] * 0.114;
    button.style.setProperty("--swatch-text", luminance < 120 ? "white" : "#263932");
    button.textContent = String(paletteIndex + 1);
    button.addEventListener("click", () => selectImportPalette(paletteIndex));
    elements.importPalette.appendChild(button);
  });
  selectImportPalette(-1);
}

function addCustomImportColor() {
  if (!importReviewDocument) return;
  const hex = elements.customImportColor.value.replace("#", "");
  const color = [0, 2, 4].map(offset => Number.parseInt(hex.slice(offset, offset + 2), 16));
  let paletteIndex = importReviewDocument.palette.findIndex(entry => entry.every((channel, index) => channel === color[index]));
  if (paletteIndex < 0) {
    paletteIndex = importReviewDocument.palette.length;
    importReviewDocument.palette.push(color);
  }
  renderImportPalette();
  selectImportPalette(paletteIndex);
  updateImportReviewSummary();
}

function openImportReview(patternDocument, target = "source") {
  importReviewDocument = normalizePatternDocument(patternDocument);
  if (!importReviewDocument) throw new Error("Cannot review an invalid pattern document");
  importReviewTarget = target;
  importReviewInitialDocument = normalizePatternDocument(patternDocument);
  elements.importReviewTitle.textContent = target === "target" ? "校对调整结果" : "校对原始图纸";
  elements.importReviewDescription.textContent = target === "target"
    ? "直接修改最终目标矩阵，应用后不会重新解析或缩放"
    : "原始矩阵修改后会重新执行当前尺寸和缩放策略";
  elements.confirmImportReviewButton.textContent = target === "target" ? "应用修改" : "应用并重新生成";
  elements.restoreImportInitialButton.textContent = "恢复打开时的结果";
  elements.resetImportConfirmTitle.textContent = target === "target" ? "恢复打开时的调整结果？" : "恢复打开时的原始结果？";
  elements.resetImportConfirmDescription.textContent = "当前未应用的校对修改会被清除，此操作仍可通过“撤销”恢复。";
  importEditor = {
    tool: "brush",
    brushSize: Number(elements.importBrushSize.value) || 1,
    rectangleMode: elements.importRectangleMode.value || "fill",
    zoom: 1,
    history: [],
    redo: [],
    activeOperation: null,
    pointerMode: null,
    lastCell: null,
    rectangleStart: null,
    rectangleCurrent: null,
    selection: null,
    spacePressed: false,
  };
  renderImportPalette();
  renderImportReviewCanvas();
  setImportTool("brush");
  updateImportHistoryButtons();
  elements.resetImportConfirm.hidden = true;
  elements.importReviewModal.hidden = false;
  document.body.classList.add("crop-open");
  requestAnimationFrame(fitImportReviewCanvas);
  elements.confirmImportReviewButton.focus();
}

function closeImportReview() {
  elements.importReviewModal.hidden = true;
  elements.resetImportConfirm.hidden = true;
  if (elements.cropModal.hidden) document.body.classList.remove("crop-open");
  importEditor = null;
  (importReviewTarget === "target" ? elements.reviewResultButton : elements.resizeGenerateButton).focus();
}

async function confirmImportReview() {
  if (!importReviewDocument) return;
  const correctedDocument = normalizePatternDocument(importReviewDocument);
  if (importReviewTarget === "target") {
    if (!targetPattern) return;
    editedTargetPattern = {
      ...targetPattern,
      pixels: patternDocumentToPixels(correctedDocument),
      paletteSize: correctedDocument.palette.length,
      patternDocument: correctedDocument,
      manuallyReviewed: true,
    };
    updateResizeSourceControls();
    closeImportReview();
    elements.resizeDownloadButton.disabled = false;
    if (currentMode === "resize") showPatternInPreview(editedTargetPattern, getResizePreviewHint(editedTargetPattern));
    return;
  }
  sourcePattern = correctedDocument;
  targetPattern = null;
  editedTargetPattern = null;
  elements.resizeDownloadButton.disabled = true;
  elements.resizeFileMeta.textContent = `外部导入 Beta · 已校对原始图纸 ${sourcePattern.columns} × ${sourcePattern.rows} · ${sourcePattern.palette.length} 种颜色`;
  updateResizeSourceControls();
  closeImportReview();
  await generateResizedPattern();
}

async function parseExternalPatternForReview(sourceColumns, sourceRows) {
  if (!resizeImage || resizeCropMode !== "manual" || !resizeCropRect) {
    throw new Error("External import needs a selected grid area");
  }
  if (!resizeCroppedCanvas) resizeCroppedCanvas = createResizeCroppedCanvas(resizeImage, resizeCropRect);
  if (sourceColumns > resizeCroppedCanvas.width || sourceRows > resizeCroppedCanvas.height) {
    throw new Error("The selected grid area has fewer pixels than source cells");
  }
  const sourceContext = resizeCroppedCanvas.getContext("2d", { willReadFrequently: true });
  const imageData = sourceContext.getImageData(0, 0, resizeCroppedCanvas.width, resizeCroppedCanvas.height).data;
  const sourcePixels = extractGridCellColors(imageData, resizeCroppedCanvas.width, resizeCroppedCanvas.height, sourceColumns, sourceRows);
  return createPatternDocument(sourcePixels, sourceColumns, sourceRows, 34);
}

async function generateResizedPattern() {
  clearResizeError();
  if (!resizeFile && !sourcePattern) {
    showResizeError("请先上传一张已有拼豆图纸。");
    return;
  }
  if (resizeSourceKind === "external" && !sourcePattern && (resizeCropMode !== "manual" || !resizeCropRect)) {
    showResizeError("请先点击“选择图纸区域”，框选正式拼豆网格。");
    return;
  }
  const sourceColumns = Number(elements.sourceGridWidth.value);
  const sourceRows = Number(elements.sourceGridHeight.value);
  const targetColumns = Number(elements.targetGridWidth.value);
  const targetRows = Number(elements.targetGridHeight.value);
  const dimensionError = validateGridDimensions(
    elements.sourceGridWidth.value,
    elements.sourceGridHeight.value,
    elements.targetGridWidth.value,
    elements.targetGridHeight.value,
  );
  if (dimensionError) {
    showResizeError(dimensionError);
    return;
  }
  if (resizeSourceKind === "external" && !sourcePattern && (sourceColumns > resizeImage.naturalWidth || sourceRows > resizeImage.naturalHeight)) {
    showResizeError("原始格数不能超过上传图片的像素尺寸。");
    return;
  }
  if (resizeSourceKind === "external" && !sourcePattern) {
    const cropAspect = resizeCropRect.width / resizeCropRect.height;
    const gridAspect = sourceColumns / sourceRows;
    if (Math.abs(cropAspect - gridAspect) / gridAspect > 0.06) {
      showResizeError("图纸区域比例与原始格数不一致，请按原始格数重新选择图纸区域。");
      return;
    }
  }

  const version = ++resizeRenderVersion;
  elements.resizeGenerateButton.disabled = true;
  setLoadingState(resizeSourceKind === "external" && !sourcePattern ? "正在解析原始矩阵并调整尺寸…" : "正在按矩阵调整尺寸…");
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 80)));
  try {
    if (resizeSourceKind === "external" && !sourcePattern) {
      const parsedDocument = await parseExternalPatternForReview(sourceColumns, sourceRows);
      if (version !== resizeRenderVersion) return;
      sourcePattern = parsedDocument;
      elements.resizeFileMeta.textContent = `外部导入 Beta · 已自动解析 ${sourcePattern.columns} × ${sourcePattern.rows} · ${sourcePattern.palette.length} 种颜色`;
      updateResizeSourceControls();
    }
    if (!sourcePattern) throw new Error("The original matrix has not been parsed");
    const actualSourceColumns = sourcePattern.columns;
    const actualSourceRows = sourcePattern.rows;
    const sourcePixels = patternDocumentToPixels(sourcePattern);
    const strategy = elements.resizeStrategy.value;
    const pixels = resizeGridMatrix(sourcePixels, actualSourceColumns, actualSourceRows, targetColumns, targetRows, strategy);
    if (version !== resizeRenderVersion) return;
    const outputDocument = createPatternDocument(pixels, targetColumns, targetRows);
    const strategyLabels = { nearest: "最近邻", outline: "轮廓优先", "color-block": "色块优先" };
    const enlarging = targetColumns >= actualSourceColumns && targetRows >= actualSourceRows;
    const strategyLabel = enlarging ? "最近邻放大" : strategyLabels[strategy];
    targetPattern = {
      columns: targetColumns,
      rows: targetRows,
      pixels,
      paletteSize: outputDocument.palette.length,
      sourceColumns: actualSourceColumns,
      sourceRows: actualSourceRows,
      patternDocument: outputDocument,
      strategy,
      strategyLabel,
    };
    editedTargetPattern = null;
    updateResizeSourceControls();
    if (IS_DEVELOPMENT) {
      console.debug("[图纸矩阵缩放]", {
        sourceKind: resizeSourceKind,
        source: `${actualSourceColumns}×${actualSourceRows}`,
        target: `${targetColumns}×${targetRows}`,
        strategy: strategyLabel,
        palette: outputDocument.palette.length,
      });
    }
    elements.resizeDownloadButton.disabled = false;
    if (currentMode === "resize") {
      showPatternInPreview(targetPattern, getResizePreviewHint(targetPattern));
    }
  } catch (error) {
    console.error("Failed to resize existing pattern", error);
    targetPattern = null;
    editedTargetPattern = null;
    updateResizeSourceControls();
    showResizeError("暂时没能处理这张图纸，请检查图纸区域和原始格数后再试。");
    if (currentMode === "resize") showResizePreviewError("请检查图纸区域和原始格数后重试。");
  } finally {
    if (version === resizeRenderVersion) elements.resizeGenerateButton.disabled = false;
  }
}

async function downloadResizedPattern() {
  const finalPattern = getFinalTargetPattern();
  if (!finalPattern || !resizeFile) return;
  try {
    const downloadCanvas = document.createElement("canvas");
    drawPattern(downloadCanvas, finalPattern, 32);
    await downloadPatternPng(
      downloadCanvas,
      finalPattern,
      getDownloadFilename(resizeFile.name, finalPattern.columns, finalPattern.rows),
    );
  } catch (error) {
    console.error("Failed to download resized pattern", error);
    showResizeError("下载没有成功，请稍后再试。");
  }
}

function invalidateResizePattern() {
  if (!targetPattern && !editedTargetPattern) return;
  targetPattern = null;
  editedTargetPattern = null;
  elements.resizeDownloadButton.disabled = true;
  updateResizeSourceControls();
  if (currentMode === "resize") showEmptyPreview("尺寸已修改", "点击生成调整后图纸");
}

let syncingResizeRatio = false;

function getValidSourceRatio() {
  const width = Number(elements.sourceGridWidth.value);
  const height = Number(elements.sourceGridHeight.value);
  return Number.isInteger(width) && width > 0 && Number.isInteger(height) && height > 0 ? width / height : null;
}

function getRecommendedTargetDimensions(sourceWidth, sourceHeight) {
  return {
    width: Math.max(1, Math.ceil(sourceWidth * 0.86)),
    height: Math.max(1, Math.ceil(sourceHeight * 0.86)),
  };
}

function updateResizeScaleWarning() {
  const sourceWidth = Number(elements.sourceGridWidth.value);
  const sourceHeight = Number(elements.sourceGridHeight.value);
  const targetWidth = Number(elements.targetGridWidth.value);
  const targetHeight = Number(elements.targetGridHeight.value);
  const validSource = [sourceWidth, sourceHeight].every(value => Number.isFinite(value) && value > 0);
  const validTarget = [targetWidth, targetHeight].every(value => Number.isFinite(value) && value > 0);
  const valid = validSource && validTarget;
  const isReduction = valid && (targetWidth < sourceWidth || targetHeight < sourceHeight);
  const isLargeReduction = isReduction && Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight) < 0.75;
  if (validSource) {
    const recommended = getRecommendedTargetDimensions(sourceWidth, sourceHeight);
    elements.resizeRecommendation.textContent = `推荐目标尺寸：${recommended.width}×${recommended.height}以上；更小尺寸会明显简化细节。`;
  }
  elements.resizeRecommendation.hidden = !validSource;
  elements.resizeShrinkWarning.hidden = !isReduction;
  elements.resizeScaleWarning.hidden = !isLargeReduction;
}

function handleSourceDimensionInput() {
  if (syncingResizeRatio) return;
  resetExternalImportConfirmation();
  const ratio = getValidSourceRatio();
  if (elements.lockAspectRatio.checked && ratio) {
    syncingResizeRatio = true;
    if (elements.targetGridWidth.value) {
      elements.targetGridHeight.value = String(Math.max(1, Math.round(Number(elements.targetGridWidth.value) / ratio)));
    } else if (elements.targetGridHeight.value) {
      elements.targetGridWidth.value = String(Math.max(1, Math.round(Number(elements.targetGridHeight.value) * ratio)));
    } else {
      elements.targetGridWidth.value = elements.sourceGridWidth.value;
      elements.targetGridHeight.value = elements.sourceGridHeight.value;
    }
    syncingResizeRatio = false;
  }
  updateResizeScaleWarning();
  invalidateResizePattern();
}

function handleTargetDimensionInput(changedAxis) {
  if (syncingResizeRatio) return;
  const ratio = getValidSourceRatio();
  if (elements.lockAspectRatio.checked && ratio) {
    syncingResizeRatio = true;
    if (changedAxis === "width" && elements.targetGridWidth.value) {
      elements.targetGridHeight.value = String(Math.max(1, Math.round(Number(elements.targetGridWidth.value) / ratio)));
    } else if (changedAxis === "height" && elements.targetGridHeight.value) {
      elements.targetGridWidth.value = String(Math.max(1, Math.round(Number(elements.targetGridHeight.value) * ratio)));
    }
    syncingResizeRatio = false;
  }
  updateResizeScaleWarning();
  invalidateResizePattern();
}

function handleRatioLockChange() {
  elements.ratioWarning.hidden = elements.lockAspectRatio.checked;
  if (elements.lockAspectRatio.checked) handleTargetDimensionInput(elements.targetGridWidth.value ? "width" : "height");
}

function handleGuardedSourceDimensionInput(event) {
  if (!editedTargetPattern) {
    handleSourceDimensionInput();
    return;
  }
  const proposedValue = event.target.value;
  const previousValue = event.target === elements.sourceGridWidth ? sourcePattern?.columns : sourcePattern?.rows;
  event.target.value = previousValue ? String(previousValue) : "";
  requestOverwriteConfirmation(() => {
    event.target.value = proposedValue;
    handleSourceDimensionInput();
  });
}

function handleGuardedTargetDimensionInput(axis, event) {
  if (!editedTargetPattern) {
    handleTargetDimensionInput(axis);
    return;
  }
  const proposedValue = event.target.value;
  event.target.value = String(axis === "width" ? targetPattern.columns : targetPattern.rows);
  requestOverwriteConfirmation(() => {
    event.target.value = proposedValue;
    handleTargetDimensionInput(axis);
  });
}

function handleGuardedRatioLockChange(event) {
  if (!editedTargetPattern || !event.target.checked) {
    handleRatioLockChange();
    return;
  }
  const proposedValue = event.target.checked;
  event.target.checked = !proposedValue;
  requestOverwriteConfirmation(() => {
    event.target.checked = proposedValue;
    handleRatioLockChange();
  });
}

function handleGuardedStrategyChange(event) {
  if (!editedTargetPattern) {
    invalidateResizePattern();
    return;
  }
  const proposedValue = event.target.value;
  event.target.value = targetPattern.strategy;
  requestOverwriteConfirmation(() => {
    event.target.value = proposedValue;
    invalidateResizePattern();
  });
}

function openFilePicker() {
  elements.input.value = "";
  elements.input.click();
}

elements.uploadBox.addEventListener("click", openFilePicker);
elements.replaceButton.addEventListener("click", openFilePicker);
elements.input.addEventListener("change", event => loadFile(event.target.files[0]));
elements.downloadButton.addEventListener("click", downloadPattern);
elements.photoModeButton.addEventListener("click", () => switchMode("photo"));
elements.resizeModeButton.addEventListener("click", () => switchMode("resize"));
elements.resizeUploadBox.addEventListener("click", openResizeFilePicker);
elements.resizeReplaceButton.addEventListener("click", openResizeFilePicker);
elements.resizeInput.addEventListener("change", event => requestResizeFileLoad(event.target.files[0]));
elements.resizeGenerateButton.addEventListener("click", () => requestOverwriteConfirmation(generateResizedPattern));
elements.resizeDownloadButton.addEventListener("click", downloadResizedPattern);
elements.useCurrentPatternButton.addEventListener("click", () => requestOverwriteConfirmation(useCurrentPatternForResize));
elements.reviewImportedPatternButton.addEventListener("click", () => {
  if (sourcePattern) requestOverwriteConfirmation(() => openImportReview(sourcePattern, "source"));
});
elements.reviewResultButton.addEventListener("click", () => {
  const finalPattern = getFinalTargetPattern();
  if (finalPattern?.patternDocument) openImportReview(finalPattern.patternDocument, "target");
});
elements.sourceGridWidth.addEventListener("input", handleGuardedSourceDimensionInput);
elements.sourceGridHeight.addEventListener("input", handleGuardedSourceDimensionInput);
elements.targetGridWidth.addEventListener("input", event => handleGuardedTargetDimensionInput("width", event));
elements.targetGridHeight.addEventListener("input", event => handleGuardedTargetDimensionInput("height", event));
elements.lockAspectRatio.addEventListener("change", handleGuardedRatioLockChange);
elements.resizeStrategy.addEventListener("change", handleGuardedStrategyChange);
elements.adjustCropButton.addEventListener("click", () => openCropEditor("photo"));
elements.selectPatternAreaButton.addEventListener("click", () => openCropEditor("resize"));
elements.closeCropButton.addEventListener("click", closeCropEditor);
elements.cancelCropButton.addEventListener("click", closeCropEditor);
elements.applyCropButton.addEventListener("click", applyCropRegion);
document.querySelector("[data-close-crop]").addEventListener("click", closeCropEditor);
elements.closeImportReviewButton.addEventListener("click", closeImportReview);
elements.cancelImportReviewButton.addEventListener("click", closeImportReview);
elements.confirmImportReviewButton.addEventListener("click", confirmImportReview);
elements.addCustomImportColorButton.addEventListener("click", addCustomImportColor);
document.querySelector("[data-close-import-review]").addEventListener("click", closeImportReview);
document.querySelectorAll("[data-import-tool]").forEach(button => {
  button.addEventListener("click", () => setImportTool(button.dataset.importTool));
});
elements.importBrushSize.addEventListener("change", () => {
  if (importEditor) importEditor.brushSize = Number(elements.importBrushSize.value);
});
elements.importRectangleMode.addEventListener("change", () => {
  if (importEditor) importEditor.rectangleMode = elements.importRectangleMode.value;
});
elements.undoImportButton.addEventListener("click", undoImportEdit);
elements.redoImportButton.addEventListener("click", redoImportEdit);
elements.undoAllImportButton.addEventListener("click", undoAllImportEdits);
elements.clearImportSelectionButton.addEventListener("click", clearImportSelection);
elements.restoreImportInitialButton.addEventListener("click", () => {
  elements.resetImportConfirm.hidden = false;
  elements.confirmResetImportButton.focus();
});
elements.cancelResetImportButton.addEventListener("click", () => {
  elements.resetImportConfirm.hidden = true;
});
elements.confirmResetImportButton.addEventListener("click", restoreImportInitialResult);
elements.cancelOverwriteButton.addEventListener("click", cancelOverwriteConfirmation);
elements.confirmOverwriteButton.addEventListener("click", confirmOverwrite);
document.querySelector("[data-cancel-overwrite]").addEventListener("click", cancelOverwriteConfirmation);
elements.zoomOutImportButton.addEventListener("click", () => applyImportZoom((importEditor?.zoom || 1) - 0.25));
elements.zoomInImportButton.addEventListener("click", () => applyImportZoom((importEditor?.zoom || 1) + 0.25));
elements.fitImportButton.addEventListener("click", fitImportReviewCanvas);
elements.actualSizeImportButton.addEventListener("click", () => applyImportZoom(1));
elements.importReviewOverlay.addEventListener("pointerdown", beginImportPointer);
elements.importReviewOverlay.addEventListener("pointermove", moveImportPointer);
elements.importReviewOverlay.addEventListener("pointerup", event => finishImportPointer(event));
elements.importReviewOverlay.addEventListener("pointercancel", event => finishImportPointer(event, true));
elements.importReviewOverlay.addEventListener("pointerleave", () => {
  if (!importEditor?.pointerMode) updateImportCellInfo(null);
});
elements.importReviewOverlay.addEventListener("wheel", event => {
  if (!event.ctrlKey || !importEditor) return;
  event.preventDefault();
  applyImportZoom(importEditor.zoom + (event.deltaY < 0 ? 0.15 : -0.15));
}, { passive: false });
elements.cropZoom.addEventListener("input", event => updateCropZoom(event.target.value));
elements.zoomOutButton.addEventListener("click", () => updateCropZoom((cropEditor?.zoom || 1) - 0.15));
elements.zoomInButton.addEventListener("click", () => updateCropZoom((cropEditor?.zoom || 1) + 0.15));
elements.cropAspect.addEventListener("change", () => {
  if (!cropEditor) return;
  const visibleRegion = getEditorCropRegion();
  initializeCropEditor(visibleRegion, getSelectedAspectRatio());
});

elements.cropFrame.addEventListener("pointerdown", event => {
  if (!cropEditor) return;
  cropDragStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: cropEditor.left, top: cropEditor.top };
  elements.cropFrame.classList.add("dragging");
  elements.cropFrame.setPointerCapture(event.pointerId);
});
elements.cropFrame.addEventListener("pointermove", event => {
  if (!cropEditor || !cropDragStart || cropDragStart.pointerId !== event.pointerId) return;
  cropEditor.left = cropDragStart.left + event.clientX - cropDragStart.x;
  cropEditor.top = cropDragStart.top + event.clientY - cropDragStart.y;
  renderCropEditor();
});
const finishCropDrag = event => {
  if (!cropDragStart || cropDragStart.pointerId !== event.pointerId) return;
  cropDragStart = null;
  elements.cropFrame.classList.remove("dragging");
};
elements.cropFrame.addEventListener("pointerup", finishCropDrag);
elements.cropFrame.addEventListener("pointercancel", finishCropDrag);

for (const eventName of ["dragenter", "dragover"]) {
  elements.uploadBox.addEventListener(eventName, event => {
    event.preventDefault();
    elements.uploadBox.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  elements.uploadBox.addEventListener(eventName, event => {
    event.preventDefault();
    elements.uploadBox.classList.remove("dragging");
  });
}
elements.uploadBox.addEventListener("drop", event => loadFile(event.dataTransfer.files[0]));

for (const eventName of ["dragenter", "dragover"]) {
  elements.resizeUploadBox.addEventListener(eventName, event => {
    event.preventDefault();
    elements.resizeUploadBox.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  elements.resizeUploadBox.addEventListener(eventName, event => {
    event.preventDefault();
    elements.resizeUploadBox.classList.remove("dragging");
  });
}
elements.resizeUploadBox.addEventListener("drop", event => requestResizeFileLoad(event.dataTransfer.files[0]));

document.querySelectorAll('input[name="gridSize"]').forEach(input => {
  input.addEventListener("change", () => {
    if (selectedImage) renderBeadPattern();
  });
});

window.addEventListener("beforeunload", () => {
  if (selectedFileUrl) URL.revokeObjectURL(selectedFileUrl);
  if (resizeFileUrl) URL.revokeObjectURL(resizeFileUrl);
});

window.addEventListener("resize", fitPreviewCanvas);
window.addEventListener("keydown", event => {
  if (event.key === "Escape" && !elements.overwriteConfirmModal.hidden) {
    cancelOverwriteConfirmation();
    return;
  }
  if (!elements.importReviewModal.hidden && importEditor) {
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (modifier && key === "z") {
      event.preventDefault();
      if (event.shiftKey) redoImportEdit();
      else undoImportEdit();
      return;
    }
    if (modifier && key === "y") {
      event.preventDefault();
      redoImportEdit();
      return;
    }
    if (event.code === "Space" && !event.target.matches?.("input, select, textarea, button")) {
      event.preventDefault();
      importEditor.spacePressed = true;
      elements.importReviewOverlay.style.cursor = "grab";
      return;
    }
    if (event.key === "Escape") {
      if (!elements.resetImportConfirm.hidden) elements.resetImportConfirm.hidden = true;
      else closeImportReview();
      return;
    }
  }
  if (event.key === "Escape" && !elements.cropModal.hidden) closeCropEditor();
});
window.addEventListener("keyup", event => {
  if (event.code !== "Space" || !importEditor) return;
  importEditor.spacePressed = false;
  if (!importEditor.pointerMode) elements.importReviewOverlay.style.cursor = importEditor.tool === "pan" ? "grab" : "crosshair";
});

export {
  calculateCropRegion,
  createPatternDocument,
  embedPatternDocumentInPng,
  extractPatternDocumentFromPng,
  extractGridCellColors,
  findForegroundBounds,
  formatBytes,
  getBrushCells,
  getDownloadFilename,
  getFloodFillCells,
  getLineCells,
  getOutputDimensions,
  getRectangleCells,
  getRecommendedTargetDimensions,
  getRegionRepresentativePixels,
  normalizeCropRegion,
  normalizeFileName,
  normalizePatternDocument,
  patternDocumentToPixels,
  quantizeColors,
  isOutlineDarkColor,
  resizeGridByArea,
  resizeGridColorBlocks,
  resizeGridMatrix,
  resizeGridNearest,
  resizeGridStructureWeightedLegacy,
  selectFinalPattern,
  validateGridDimensions,
  validateFile,
};
