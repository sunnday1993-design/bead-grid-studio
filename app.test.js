import test from "node:test";
import assert from "node:assert/strict";

// 提供最小 DOM 桩，让浏览器模块可在 Node 中加载并测试纯函数。
const stub = () => ({
  addEventListener() {},
  classList: { add() {}, remove() {} },
  style: {},
});
globalThis.document = {
  querySelector: () => stub(),
  querySelectorAll: () => [],
};
globalThis.window = { addEventListener() {} };

const {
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
} = await import("./app.js");

test("预览和下载优先使用人工校对后的目标矩阵", () => {
  const target = { columns: 38, rows: 40, marker: "auto" };
  const edited = { columns: 38, rows: 40, marker: "edited" };
  assert.equal(selectFinalPattern(target, null), target);
  assert.equal(selectFinalPattern(target, edited), edited);
});

test("5×5 画笔在边缘只返回有效格子", () => {
  const cells = getBrushCells(0, 0, 5, 4, 4);
  assert.equal(cells.length, 9);
  assert.ok(cells.every(cell => cell.row >= 0 && cell.row < 4 && cell.column >= 0 && cell.column < 4));
  assert.deepEqual(cells.at(-1), { row: 2, column: 2 });
});

test("矩形工具分别生成填充区域和一格宽边框", () => {
  const start = { row: 1, column: 2 };
  const end = { row: 3, column: 5 };
  assert.equal(getRectangleCells(start, end, "fill").length, 12);
  const border = getRectangleCells(start, end, "border");
  assert.equal(border.length, 10);
  assert.ok(border.every(cell => cell.row === 1 || cell.row === 3 || cell.column === 2 || cell.column === 5));
});

test("油漆桶只填充上下左右连续的同色区域", () => {
  const pattern = [
    [1, 1, 2, 1],
    [1, 2, 2, 1],
    [2, 2, 1, 1],
  ];
  assert.deepEqual(getFloodFillCells(pattern, 0, 0), [
    { row: 0, column: 0 },
    { row: 1, column: 0 },
    { row: 0, column: 1 },
  ]);
});

test("拖动画笔在快速移动时补齐经过的连续格子", () => {
  const line = getLineCells({ row: 1, column: 1 }, { row: 4, column: 7 });
  assert.deepEqual(line[0], { row: 1, column: 1 });
  assert.deepEqual(line.at(-1), { row: 4, column: 7 });
  for (let index = 1; index < line.length; index += 1) {
    assert.ok(Math.abs(line[index].row - line[index - 1].row) <= 1);
    assert.ok(Math.abs(line[index].column - line[index - 1].column) <= 1);
  }
});

function makeImageData(width, height, colorAt) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * 4;
      const color = colorAt(x, y);
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = 255;
    }
  }
  return data;
}

test("支持规定的图片格式并限制文件大小", () => {
  assert.equal(validateFile({ type: "image/png", size: 1024 }), "");
  assert.match(validateFile({ type: "application/pdf", size: 1024 }), /不支持/);
  assert.match(validateFile({ type: "image/jpeg", size: 11 * 1024 * 1024 }), /10MB/);
  assert.match(validateFile(), /先选择/);
});

test("长边尺寸固定且按原图比例计算短边", () => {
  assert.deepEqual(getOutputDimensions({ naturalWidth: 1600, naturalHeight: 900 }, 32), { columns: 32, rows: 18 });
  assert.deepEqual(getOutputDimensions({ naturalWidth: 900, naturalHeight: 1600 }, 40), { columns: 23, rows: 40 });
  assert.deepEqual(getOutputDimensions({ naturalWidth: 800, naturalHeight: 800 }, 24), { columns: 24, rows: 24 });
  assert.deepEqual(getOutputDimensions({ naturalWidth: 1600, naturalHeight: 900 }, 120), { columns: 48, rows: 27 });
});

test("文件大小展示易读", () => {
  assert.equal(formatBytes(1024), "1 KB");
  assert.equal(formatBytes(1572864), "1.5 MB");
});

test("下载文件名包含原文件名和实际网格尺寸", () => {
  assert.equal(getDownloadFilename("旅行照片.jpg", 48, 36), "拼豆图纸_旅行照片_48x36.png");
  assert.equal(getDownloadFilename("猫咪:夏天.webp", 36, 48), "拼豆图纸_猫咪_夏天_36x48.png");
});

test("中文文件名规范化后保留扩展名", () => {
  assert.equal(normalizeFileName("人像照片 01.PNG"), "人像照片 01.PNG");
  assert.equal(normalizeFileName("猫咪\u0000照片.webp"), "猫咪照片.webp");
});

test("纯色外围中的主体会被安全裁切并保留边距", () => {
  const width = 100;
  const height = 120;
  const data = makeImageData(width, height, (x, y) => (
    x >= 30 && x <= 69 && y >= 20 && y <= 99 ? [165, 72, 62] : [246, 243, 238]
  ));
  const bounds = findForegroundBounds(data, width, height);
  assert.equal(bounds.cropped, true);
  assert.ok(bounds.x < 30 && bounds.y < 20, "主体顶部和左侧应保留安全边距");
  assert.ok(bounds.x + bounds.width > 69 && bounds.y + bounds.height > 99, "主体底部和右侧应保留安全边距");
  assert.ok(bounds.width < width && bounds.height < height, "大面积背景应被移除");
});

test("四角颜色不一致时保留完整图片", () => {
  const width = 80;
  const height = 80;
  const data = makeImageData(width, height, (x, y) => [x < 40 ? 40 : 220, y < 40 ? 50 : 210, (x + y) % 180]);
  assert.deepEqual(findForegroundBounds(data, width, height), { x: 0, y: 0, width, height, cropped: false });
});

test("颜色量化结果不超过指定调色板数量", () => {
  const pixels = new Uint8ClampedArray(40 * 4);
  for (let index = 0; index < 40; index += 1) {
    pixels[index * 4] = (index * 37) % 256;
    pixels[index * 4 + 1] = (index * 71) % 256;
    pixels[index * 4 + 2] = (index * 113) % 256;
    pixels[index * 4 + 3] = 255;
  }
  const result = quantizeColors(pixels, 16);
  const colors = new Set();
  for (let index = 0; index < result.pixels.length; index += 4) {
    colors.add(`${result.pixels[index]},${result.pixels[index + 1]},${result.pixels[index + 2]}`);
  }
  assert.ok(colors.size <= 16);
  assert.equal(result.paletteSize, 16);
});

test("裁切框位置能够准确换算回原图自然坐标", () => {
  const editor = {
    baseScale: 0.25,
    zoom: 2,
    frameWidth: 400,
    frameHeight: 500,
    left: -100,
    top: -200,
  };
  assert.deepEqual(calculateCropRegion(editor, 1200, 2000), {
    x: 200,
    y: 400,
    width: 800,
    height: 1000,
    cropped: true,
  });
});

test("裁切数据按原图自然尺寸规范化并去除展示状态", () => {
  assert.deepEqual(
    normalizeCropRegion({ x: 120.4, y: 300.6, width: 700.2, height: 1000.1, cropped: true }, 1200, 2000),
    { x: 120, y: 301, width: 701, height: 1000 },
  );
  assert.deepEqual(
    normalizeCropRegion({ x: -20, y: -10, width: 1400, height: 2300 }, 1200, 2000),
    { x: 0, y: 0, width: 1200, height: 2000 },
  );
});

test("网格中心存在稳定细节色时不会被外围颜色平均掉", () => {
  const samplesPerCell = 6;
  const data = new Uint8ClampedArray(samplesPerCell * samplesPerCell * 4);
  for (let y = 0; y < samplesPerCell; y += 1) {
    for (let x = 0; x < samplesPerCell; x += 1) {
      const index = (y * samplesPerCell + x) * 4;
      const isCenter = (x === 2 || x === 3) && (y === 2 || y === 3);
      const color = isCenter ? [126, 58, 68] : [225, 181, 159];
      data[index] = color[0];
      data[index + 1] = color[1];
      data[index + 2] = color[2];
      data[index + 3] = 255;
    }
  }
  const result = getRegionRepresentativePixels(data, 1, 1, samplesPerCell);
  assert.deepEqual(Array.from(result.slice(0, 4)), [126, 58, 68, 255]);
});

test("已有图纸模式校验原始和目标格数", () => {
  assert.equal(validateGridDimensions("25", "40", "20", "32"), "");
  assert.match(validateGridDimensions("", "40", "20", "32"), /填写完整/);
  assert.match(validateGridDimensions("25.5", "40", "20", "32"), /整数/);
  assert.match(validateGridDimensions("25", "40", "201", "32"), /200/);
});

test("推荐目标尺寸按原始比例动态计算且不写死测试图", () => {
  assert.deepEqual(getRecommendedTargetDimensions(58, 61), { width: 50, height: 53 });
  assert.deepEqual(getRecommendedTargetDimensions(32, 40), { width: 28, height: 35 });
});

test("最近邻放大保持原始色块边界", () => {
  const source = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255,
    0, 0, 255, 255, 255, 255, 255, 255,
  ]);
  const enlarged = resizeGridNearest(source, 2, 2, 4, 4);
  const colorAt = (x, y) => Array.from(enlarged.slice((y * 4 + x) * 4, (y * 4 + x) * 4 + 3));
  assert.deepEqual(colorAt(0, 0), [255, 0, 0]);
  assert.deepEqual(colorAt(1, 1), [255, 0, 0]);
  assert.deepEqual(colorAt(3, 0), [0, 255, 0]);
  assert.deepEqual(colorAt(0, 3), [0, 0, 255]);
  assert.deepEqual(colorAt(3, 3), [255, 255, 255]);
});

test("最近邻缩小按目标格中心选择原始网格", () => {
  const source = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) {
      const index = (y * 4 + x) * 4;
      source[index] = x * 50;
      source[index + 1] = y * 50;
      source[index + 3] = 255;
    }
  }
  const reduced = resizeGridNearest(source, 4, 4, 2, 2);
  assert.deepEqual(Array.from(reduced.slice(0, 4)), [0, 0, 0, 255]);
  assert.deepEqual(Array.from(reduced.slice(12, 16)), [100, 100, 0, 255]);
});

test("本工具图纸文档保存二维 pattern 与 palette 并可无损恢复", () => {
  const red = [220, 50, 60, 255];
  const blue = [50, 90, 210, 255];
  const blank = [255, 255, 255, 0];
  const pixels = new Uint8ClampedArray([...red, ...blue, ...blank, ...red]);
  const patternDocument = createPatternDocument(pixels, 2, 2);
  assert.deepEqual(patternDocument.pattern, [[0, 1], [-1, 0]]);
  assert.deepEqual(patternDocument.palette, [[220, 50, 60], [50, 90, 210]]);
  assert.deepEqual(Array.from(patternDocumentToPixels(patternDocument)), Array.from(pixels));
});

test("下载 PNG 可内嵌并重新读取原始图纸矩阵", () => {
  const minimalPng = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    0, 0, 0, 0, 73, 69, 78, 68, 0, 0, 0, 0,
  ]);
  const pixels = new Uint8ClampedArray([240, 180, 60, 255, 255, 255, 255, 0]);
  const patternDocument = createPatternDocument(pixels, 2, 1);
  const embedded = embedPatternDocumentInPng(minimalPng, patternDocument);
  assert.deepEqual(extractPatternDocumentFromPng(embedded), patternDocument);
});

test("缩小策略可在最近邻与色块优先之间明确选择", () => {
  const red = [220, 50, 60, 255];
  const blue = [50, 90, 210, 255];
  const source = new Uint8ClampedArray([...red, ...blue, ...blue]);
  assert.deepEqual(Array.from(resizeGridMatrix(source, 3, 1, 1, 1, "nearest")), red);
  assert.deepEqual(Array.from(resizeGridMatrix(source, 3, 1, 1, 1, "color-block")), blue);
  assert.deepEqual(Array.from(resizeGridColorBlocks(source, 3, 1, 1, 1)), blue);
});

test("放大时无论选择哪种缩小策略都固定使用最近邻", () => {
  const red = [220, 50, 60, 255];
  const blue = [50, 90, 210, 255];
  const source = new Uint8ClampedArray([...red, ...blue]);
  const expected = resizeGridNearest(source, 2, 1, 4, 2);
  for (const strategy of ["nearest", "outline", "color-block"]) {
    assert.deepEqual(Array.from(resizeGridMatrix(source, 2, 1, 4, 2, strategy)), Array.from(expected));
  }
});

test("提取已有图纸色块时忽略格子边缘网格线", () => {
  const width = 20;
  const height = 10;
  const data = makeImageData(width, height, (x, y) => {
    if (x === 0 || x === 9 || x === 10 || x === 19 || y === 0 || y === 9) return [40, 40, 40];
    return x < 10 ? [230, 80, 90] : [70, 150, 220];
  });
  const colors = extractGridCellColors(data, width, height, 2, 1);
  assert.deepEqual(Array.from(colors.slice(0, 4)), [230, 80, 90, 255]);
  assert.deepEqual(Array.from(colors.slice(4, 8)), [70, 150, 220, 255]);
});

test("色块中央的深色编号不会覆盖占比更高的底色", () => {
  const width = 20;
  const height = 20;
  const data = makeImageData(width, height, (x, y) => (
    x >= 9 && x <= 10 && y >= 9 && y <= 10 ? [25, 25, 25] : [242, 196, 52]
  ));
  const colors = extractGridCellColors(data, width, height, 1, 1);
  assert.deepEqual(Array.from(colors.slice(0, 4)), [242, 196, 52, 255]);
});

test("无标记白色空格与带深色标记的白色豆子使用不同透明度", () => {
  const width = 40;
  const height = 20;
  const data = makeImageData(width, height, (x, y) => {
    const whiteBeanMark = x >= 29 && x <= 30 && y >= 9 && y <= 10;
    return whiteBeanMark ? [20, 20, 20] : [250, 250, 250];
  });
  const colors = extractGridCellColors(data, width, height, 2, 1);
  assert.equal(colors[3], 0, "无标记白格应识别为空格");
  assert.equal(colors[7], 255, "带深色编号的白格应保留为白色豆子");
});

test("缩小使用原格颜色多数投票且不产生混合色", () => {
  const red = [220, 50, 60, 255];
  const blue = [50, 90, 210, 255];
  const source = new Uint8ClampedArray([...red, ...red, ...blue, ...red]);
  const reduced = resizeGridByArea(source, 2, 2, 1, 1);
  assert.deepEqual(Array.from(reduced), red);
});

test("进入矩阵的连续黑色与彩色数量接近时优先保留描边", () => {
  const red = [220, 50, 60, 255];
  const black = [30, 30, 30, 255];
  const source = new Uint8ClampedArray([...red, ...red, ...black, ...black]);
  const reduced = resizeGridMatrix(source, 2, 2, 1, 1);
  assert.deepEqual(Array.from(reduced), black);
});

test("缩小时真正占明显多数的黑色轮廓仍会保留", () => {
  const red = [220, 50, 60, 255];
  const black = [30, 30, 30, 255];
  const source = new Uint8ClampedArray([...black, ...black, ...black, ...red]);
  const reduced = resizeGridMatrix(source, 2, 2, 1, 1);
  assert.deepEqual(Array.from(reduced), black);
});

test("多个内部角区为黑色时识别为真实黑色豆子", () => {
  const data = makeImageData(24, 24, () => [28, 28, 30]);
  const colors = extractGridCellColors(data, 24, 24, 1, 1);
  assert.deepEqual(Array.from(colors.slice(0, 4)), [28, 28, 30, 255]);
});

test("黑色文字侵入单个角区时仍选择一致的彩色底色", () => {
  const data = makeImageData(30, 30, (x, y) => {
    const topLeftInk = x >= 5 && x <= 10 && y >= 5 && y <= 10;
    const centerInk = x >= 13 && x <= 17 && y >= 12 && y <= 18;
    return topLeftInk || centerInk ? [25, 25, 25] : [245, 174, 66];
  });
  const colors = extractGridCellColors(data, 30, 30, 1, 1);
  assert.deepEqual(Array.from(colors.slice(0, 4)), [245, 174, 66, 255]);
});

test("深蓝色填色不会被误归为黑色描边", () => {
  assert.equal(isOutlineDarkColor([18, 105, 158]), false);
  assert.equal(isOutlineDarkColor([28, 28, 30]), true);
});

test("结构优先缩小会保留连续的黑色竖向描边", () => {
  const skin = [232, 177, 151, 255];
  const black = [28, 28, 30, 255];
  const source = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) source.set(x === 1 ? black : skin, (y * 4 + x) * 4);
  }
  const reduced = resizeGridMatrix(source, 4, 4, 2, 2);
  const blackCells = Array.from({ length: 4 }, (_, index) => Array.from(reduced.slice(index * 4, index * 4 + 4)))
    .filter(color => color.every((value, channel) => value === black[channel]));
  assert.equal(blackCells.length, 1, "极小目标中保留描边，但不让一格线膨胀成目标图的一半");
});

test("结构优先缩小会保护连续两格的小配饰", () => {
  const yellow = [242, 190, 58, 255];
  const blue = [55, 118, 215, 255];
  const source = new Uint8ClampedArray(4 * 4 * 4);
  for (let y = 0; y < 4; y += 1) {
    for (let x = 0; x < 4; x += 1) source.set(x === 1 && (y === 1 || y === 2) ? blue : yellow, (y * 4 + x) * 4);
  }
  const reduced = resizeGridMatrix(source, 4, 4, 2, 2);
  const colors = Array.from({ length: 4 }, (_, index) => Array.from(reduced.slice(index * 4, index * 4 + 4)));
  assert.ok(colors.some(color => color.every((value, channel) => value === blue[channel])), "小配饰至少保留一个合理位置");
});

test("分层缩小限制描边占比且不生成源矩阵以外的颜色", () => {
  const empty = [255, 255, 255, 0];
  const skin = [232, 177, 151, 255];
  const yellow = [242, 190, 58, 255];
  const black = [28, 28, 30, 255];
  const blue = [55, 118, 215, 255];
  const source = new Uint8ClampedArray(12 * 12 * 4);
  for (let y = 0; y < 12; y += 1) {
    for (let x = 0; x < 12; x += 1) {
      let color = empty;
      if (x >= 2 && x <= 9 && y >= 1 && y <= 10) color = y < 4 ? yellow : skin;
      if ((x === 2 || x === 9 || y === 1 || y === 10) && x >= 2 && x <= 9 && y >= 1 && y <= 10) color = black;
      if ((x === 5 || x === 6) && y === 5) color = blue;
      source.set(color, (y * 12 + x) * 4);
    }
  }
  const reduced = resizeGridMatrix(source, 12, 12, 8, 8);
  const sourceColors = new Set(Array.from({ length: 144 }, (_, index) => Array.from(source.slice(index * 4, index * 4 + 4)).join(",")));
  const targetColors = Array.from({ length: 64 }, (_, index) => Array.from(reduced.slice(index * 4, index * 4 + 4)).join(","));
  assert.ok(targetColors.every(color => sourceColors.has(color)), "输出只复用原图已有颜色");
  const occupied = targetColors.filter(color => !color.endsWith(",0"));
  const darkCount = occupied.filter(color => color === black.join(",")).length;
  assert.ok(darkCount / occupied.length <= 0.45, "描边占比只允许小幅离散误差，不会因结构保护而无上限扩张");
  assert.ok(targetColors.includes(yellow.join(",")), "黄色填色仍被保留");
  assert.ok(targetColors.includes(skin.join(",")), "肤色填色仍被保留");
  assert.ok(targetColors.includes(blue.join(",")), "蓝色小配饰仍被保留");
});

test("58×61 到 38×40 的分层缩小保留主填色和配饰并降低旧算法的黑色扩张", () => {
  const empty = [255, 255, 255, 0];
  const skin = [232, 177, 151, 255];
  const yellow = [242, 190, 58, 255];
  const black = [28, 28, 30, 255];
  const blue = [55, 118, 215, 255];
  const pink = [225, 92, 154, 255];
  const source = new Uint8ClampedArray(58 * 61 * 4);
  for (let y = 0; y < 61; y += 1) {
    for (let x = 0; x < 58; x += 1) {
      let color = empty;
      const inside = x >= 10 && x <= 47 && y >= 5 && y <= 55;
      if (inside) color = y <= 24 ? yellow : y <= 38 ? skin : blue;
      if (inside && (x === 10 || x === 47 || y === 5 || y === 55)) color = black;
      if (inside && y === 24 && x >= 15 && x <= 42) color = black;
      if (inside && y === 38 && x >= 13 && x <= 44) color = black;
      if ((x === 23 || x === 34) && y === 29) color = black;
      if (x >= 42 && x <= 44 && y >= 10 && y <= 12) color = pink;
      source.set(color, (y * 58 + x) * 4);
    }
  }
  const previous = resizeGridStructureWeightedLegacy(source, 58, 61, 38, 40);
  const layered = resizeGridMatrix(source, 58, 61, 38, 40);
  const cells = pixels => Array.from({ length: pixels.length / 4 }, (_, index) => Array.from(pixels.slice(index * 4, index * 4 + 4)));
  const darkRatio = pixels => {
    const occupied = cells(pixels).filter(color => color[3] > 0);
    return occupied.filter(color => color[0] * 0.299 + color[1] * 0.587 + color[2] * 0.114 < 90).length / occupied.length;
  };
  const targetColors = new Set(cells(layered).map(color => color.join(",")));
  assert.ok(darkRatio(layered) < darkRatio(previous), "分层结果的黑色占比应低于旧结构加权结果");
  assert.ok(targetColors.has(yellow.join(",")), "黄色头发区域保留");
  assert.ok(targetColors.has(skin.join(",")), "肤色区域保留");
  assert.ok(targetColors.has(blue.join(",")), "蓝色服装区域保留");
  assert.ok(targetColors.has(pink.join(",")), "粉色小配饰 anchor 保留");
});
