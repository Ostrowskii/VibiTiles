// Bordered tile types definition (clockwise order: top → right → bottom → left)
const borderedTileTypes = [
  { id: 'center', name: 'Center', draw: (ctx, s) => { ctx.fillRect(0, 0, s, s); } },
  // Edges (clockwise)
  { id: 'edge_top', name: 'Top Edge', draw: (ctx, s) => { ctx.fillRect(0, s/2, s, s/2); } },
  { id: 'edge_rgt', name: 'Right Edge', draw: (ctx, s) => { ctx.fillRect(0, 0, s/2, s); } },
  { id: 'edge_bot', name: 'Bottom Edge', draw: (ctx, s) => { ctx.fillRect(0, 0, s, s/2); } },
  { id: 'edge_lft', name: 'Left Edge', draw: (ctx, s) => { ctx.fillRect(s/2, 0, s/2, s); } },
  // Outer corners (clockwise from top-left)
  { id: 'outer_top_lft', name: 'Outer Top-Left', draw: (ctx, s) => { ctx.fillRect(s/2, s/2, s/2, s/2); } },
  { id: 'outer_top_rgt', name: 'Outer Top-Right', draw: (ctx, s) => { ctx.fillRect(0, s/2, s/2, s/2); } },
  { id: 'outer_bot_rgt', name: 'Outer Bottom-Right', draw: (ctx, s) => { ctx.fillRect(0, 0, s/2, s/2); } },
  { id: 'outer_bot_lft', name: 'Outer Bottom-Left', draw: (ctx, s) => { ctx.fillRect(s/2, 0, s/2, s/2); } },
  // Inner corners (clockwise from bottom-right)
  { id: 'inner_bot_rgt', name: 'Inner Bottom-Right', draw: (ctx, s) => {
    ctx.fillRect(0, 0, s, s);
    ctx.clearRect(s/2, s/2, s/2, s/2);
  }},
  { id: 'inner_bot_lft', name: 'Inner Bottom-Left', draw: (ctx, s) => {
    ctx.fillRect(0, 0, s, s);
    ctx.clearRect(0, s/2, s/2, s/2);
  }},
  { id: 'inner_top_lft', name: 'Inner Top-Left', draw: (ctx, s) => {
    ctx.fillRect(0, 0, s, s);
    ctx.clearRect(0, 0, s/2, s/2);
  }},
  { id: 'inner_top_rgt', name: 'Inner Top-Right', draw: (ctx, s) => {
    ctx.fillRect(0, 0, s, s);
    ctx.clearRect(s/2, 0, s/2, s/2);
  }}
];

// State
const state = {
  image: null,
  zoom: 2,
  sliceDim: { width: 1, height: 1 },
  pan: { x: 0, y: 0 },
  isDragging: false,
  dragStart: { x: 0, y: 0 },
  mousePos: { x: 0, y: 0 },
  isMouseOverImage: false,
  offset: { x: 0, y: 0 },
  spacing: 0,
  tileSize: { width: 16, height: 16 },
  backgroundTile: null, // Canvas containing the background tile pixels
  backgroundTileCoords: null, // { x, y } in image coordinates
  // Bordered mode state
  borderedMode: false,
  borderedStep: 0,
  borderedTiles: [] // Array of canvas elements for each collected tile
};

const COLOR_GROUP_STEP = 8;

// DOM Elements
const mainCanvas = document.getElementById('main-canvas');
const overlayCanvas = document.getElementById('overlay-canvas');
const mainCtx = mainCanvas.getContext('2d');
const overlayCtx = overlayCanvas.getContext('2d');
const container = document.getElementById('canvas-container');
const fileInput = document.getElementById('file-input');
const loadBtn = document.getElementById('load-btn');
const sliceDimInput = document.getElementById('slice-dim');
const tileSpacingInput = document.getElementById('tile-spacing');
const tileSizeInput = document.getElementById('tile-size');
const offsetXInput = document.getElementById('offset-x');
const offsetYInput = document.getElementById('offset-y');
const bwToggle = document.getElementById('bw-toggle');
const zoomButtons = document.querySelectorAll('.zoom-btn');
const dropZone = document.getElementById('drop-zone');
const statusBar = document.getElementById('status-bar');
const borderedBtn = document.getElementById('bordered-btn');
const borderedUI = document.getElementById('bordered-ui');
const borderedPreview = document.getElementById('bordered-preview');
const borderedPreviewCtx = borderedPreview.getContext('2d');
const borderedInstruction = document.getElementById('bordered-instruction');
const borderedCancel = document.getElementById('bordered-cancel');

// Initialize
function init() {
  resizeCanvas();
  setupEventListeners();
  render();
}

function resizeCanvas() {
  const rect = container.getBoundingClientRect();
  mainCanvas.width = rect.width;
  mainCanvas.height = rect.height;
  overlayCanvas.width = rect.width;
  overlayCanvas.height = rect.height;
}

function setupEventListeners() {
  window.addEventListener('resize', () => {
    resizeCanvas();
    render();
  });

  // File loading
  loadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', handleFileSelect);

  // Drag and drop
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    container.style.background = '#1a2a4a';
  });
  container.addEventListener('dragleave', () => {
    container.style.background = '';
  });
  container.addEventListener('drop', handleDrop);

  // Slice dimension input
  sliceDimInput.addEventListener('input', parseSliceDim);
  sliceDimInput.addEventListener('change', parseSliceDim);

  // Tile spacing input
  tileSpacingInput.addEventListener('input', parseTileSpacing);
  tileSpacingInput.addEventListener('change', parseTileSpacing);

  // Tile size input
  tileSizeInput.addEventListener('input', parseTileSize);
  tileSizeInput.addEventListener('change', parseTileSize);

  // Offset inputs
  offsetXInput.addEventListener('input', parseOffset);
  offsetXInput.addEventListener('change', parseOffset);
  offsetYInput.addEventListener('input', parseOffset);
  offsetYInput.addEventListener('change', parseOffset);

  bwToggle.addEventListener('change', updateStatus);

  // Zoom buttons
  zoomButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      state.zoom = parseInt(btn.dataset.zoom);
      zoomButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });

  // Mouse events for panning and preview
  mainCanvas.addEventListener('mousedown', handleMouseDown);
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);
  mainCanvas.addEventListener('mouseleave', handleMouseLeave);

  // Right-click to select background tile
  mainCanvas.addEventListener('contextmenu', handleRightClick);

  // Keyboard events
  window.addEventListener('keydown', handleKeyDown);

  // Bordered mode buttons
  borderedBtn.addEventListener('click', startBorderedMode);
  borderedCancel.addEventListener('click', cancelBorderedMode);
}

function handleFileSelect(e) {
  const file = e.target.files[0];
  if (file) loadImage(file);
}

function handleDrop(e) {
  e.preventDefault();
  container.style.background = '';
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    loadImage(file);
  }
}

function loadImage(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      state.image = img;
      state.pan = { x: 0, y: 0 };
      dropZone.classList.add('hidden');
      updateStatus();
      render();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function parseSliceDim() {
  const value = sliceDimInput.value.trim().toLowerCase();
  const match = value.match(/^(\d+)\s*x\s*(\d+)$/);
  if (match) {
    state.sliceDim.width = Math.max(1, parseInt(match[1]));
    state.sliceDim.height = Math.max(1, parseInt(match[2]));
    sliceDimInput.style.borderColor = '';
  } else {
    sliceDimInput.style.borderColor = '#e94560';
  }
  updateStatus();
  renderOverlay();
}

function parseTileSpacing() {
  const value = parseInt(tileSpacingInput.value.trim(), 10);
  const valid = Number.isFinite(value) && value >= 0;
  state.spacing = valid ? value : 0;
  tileSpacingInput.style.borderColor = valid ? '' : '#e94560';
  updateStatus();
  renderOverlay();
}

function parseTileSize() {
  const value = tileSizeInput.value.trim().toLowerCase();
  const match = value.match(/^(\d+)\s*x\s*(\d+)$/);
  if (match) {
    state.tileSize.width = Math.max(1, parseInt(match[1]));
    state.tileSize.height = Math.max(1, parseInt(match[2]));
    tileSizeInput.style.borderColor = '';
  } else {
    tileSizeInput.style.borderColor = '#e94560';
  }
  updateStatus();
  renderOverlay();
}
function parseOffset() {
  const xVal = parseInt(offsetXInput.value.trim(), 10);
  const yVal = parseInt(offsetYInput.value.trim(), 10);
  const xValid = Number.isFinite(xVal);
  const yValid = Number.isFinite(yVal);

  state.offset.x = xValid ? xVal : 0;
  state.offset.y = yValid ? yVal : 0;

  offsetXInput.style.borderColor = xValid ? '' : '#e94560';
  offsetYInput.style.borderColor = yValid ? '' : '#e94560';

  updateStatus();
  renderOverlay();
}

function handleMouseDown(e) {
  if (!state.image) return;

  // In bordered mode, clicks capture tiles instead of panning
  if (state.borderedMode && state.isMouseOverImage) {
    handleBorderedClick();
    return;
  }

  state.isDragging = true;
  state.dragStart = { x: e.clientX - state.pan.x, y: e.clientY - state.pan.y };
  mainCanvas.classList.add('grabbing');
}

function handleMouseMove(e) {
  const rect = mainCanvas.getBoundingClientRect();
  state.mousePos = { x: e.clientX - rect.left, y: e.clientY - rect.top };

  if (state.isDragging) {
    state.pan = {
      x: e.clientX - state.dragStart.x,
      y: e.clientY - state.dragStart.y
    };
    render();
  } else {
    checkMouseOverImage();
    renderOverlay();
  }
}

function handleMouseUp() {
  state.isDragging = false;
  mainCanvas.classList.remove('grabbing');
}

function handleMouseLeave() {
  state.isMouseOverImage = false;
  renderOverlay();
}

function handleRightClick(e) {
  e.preventDefault();
  if (!state.image || !state.isMouseOverImage) return;

  const { tileWidth, tileHeight } = getTileMetrics();
  const imgPos = getImagePosition();

  // Calculate which tile the mouse is over in original image coordinates
  const imgX = (state.mousePos.x - imgPos.x) / state.zoom;
  const imgY = (state.mousePos.y - imgPos.y) / state.zoom;

  // Snap to tile grid
  const { tileX, tileY } = getSnappedTileCoords(imgX, imgY, tileWidth, tileHeight, state.spacing);

  // Create a canvas to store the background tile
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = tileWidth;
  bgCanvas.height = tileHeight;
  const bgCtx = bgCanvas.getContext('2d');

  // Draw the tile from the image
  bgCtx.drawImage(
    state.image,
    tileX, tileY, tileWidth, tileHeight,
    0, 0, tileWidth, tileHeight
  );

  state.backgroundTile = bgCanvas;
  state.backgroundTileCoords = { x: tileX, y: tileY };

  updateStatus(`Background tile selected at (${tileX}, ${tileY})`);
  render();
}

function checkMouseOverImage() {
  if (!state.image) {
    state.isMouseOverImage = false;
    return;
  }

  const imgPos = getImagePosition();
  const scaledWidth = state.image.width * state.zoom;
  const scaledHeight = state.image.height * state.zoom;

  state.isMouseOverImage =
    state.mousePos.x >= imgPos.x &&
    state.mousePos.x < imgPos.x + scaledWidth &&
    state.mousePos.y >= imgPos.y &&
    state.mousePos.y < imgPos.y + scaledHeight;
}

function getImagePosition() {
  if (!state.image) return { x: 0, y: 0 };
  const scaledWidth = state.image.width * state.zoom;
  const scaledHeight = state.image.height * state.zoom;
  return {
    x: (mainCanvas.width - scaledWidth) / 2 + state.pan.x,
    y: (mainCanvas.height - scaledHeight) / 2 + state.pan.y
  };
}

function handleKeyDown(e) {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) {
    return;
  }

  if (e.code.startsWith('Arrow')) {
    e.preventDefault();
    if (e.code === 'ArrowLeft') state.offset.x -= 1;
    if (e.code === 'ArrowRight') state.offset.x += 1;
    if (e.code === 'ArrowUp') state.offset.y -= 1;
    if (e.code === 'ArrowDown') state.offset.y += 1;

    offsetXInput.value = String(state.offset.x);
    offsetYInput.value = String(state.offset.y);
    parseOffset();
    return;
  }

  if (e.code === 'Space' && state.isMouseOverImage && !state.isDragging) {
    e.preventDefault();
    sliceRegion();
  }
}

async function sliceRegion() {
  if (!state.image) return;

  const name = prompt('Enter a name for the sliced tiles (e.g., grass):');
  if (!name || !name.trim()) return;

  const tileName = name.trim().replace(/[^a-zA-Z0-9_-]/g, '_');
  const { tileWidth, tileHeight, tilesX, tilesY, stepX, stepY, regionWidth, regionHeight } = getTileMetrics();

  // Calculate which tile the mouse is over in original image coordinates
  const imgPos = getImagePosition();
  const imgX = (state.mousePos.x - imgPos.x) / state.zoom;
  const imgY = (state.mousePos.y - imgPos.y) / state.zoom;

  // Snap to tile grid (not region size)
  const { tileX: startX, tileY: startY } = getSnappedTileCoords(imgX, imgY, tileWidth, tileHeight, state.spacing);

  let bwMap = null;
  if (bwToggle.checked) {
    const regionCanvas = document.createElement('canvas');
    regionCanvas.width = regionWidth;
    regionCanvas.height = regionHeight;
    const regionCtx = regionCanvas.getContext('2d');
    regionCtx.imageSmoothingEnabled = false;

    if (state.backgroundTile) {
      for (let ty = 0; ty < tilesY; ty++) {
        for (let tx = 0; tx < tilesX; tx++) {
          regionCtx.drawImage(state.backgroundTile, tx * stepX, ty * stepY);
        }
      }
    }

    regionCtx.drawImage(
      state.image,
      startX, startY, regionWidth, regionHeight,
      0, 0, regionWidth, regionHeight
    );

    bwMap = getBlackAndWhiteMapFromCanvas(regionCanvas);
    if (!bwMap) return;
  }

  // Create zip
  const zip = new JSZip();

  // Create a temporary canvas for slicing
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = tileWidth;
  tempCanvas.height = tileHeight;
  const tempCtx = tempCanvas.getContext('2d');

  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const srcX = startX + tx * stepX;
      const srcY = startY + ty * stepY;

      // Clear the temp canvas
      tempCtx.clearRect(0, 0, tileWidth, tileHeight);

      // If a background tile is selected, draw it first as the base layer
      if (state.backgroundTile) {
        tempCtx.drawImage(state.backgroundTile, 0, 0, tileWidth, tileHeight);
      }

      // Draw the tile on top (transparent areas will show background)
      tempCtx.drawImage(
        state.image,
        srcX, srcY, tileWidth, tileHeight,
        0, 0, tileWidth, tileHeight
      );

      if (bwMap) {
        applyBlackAndWhiteToCanvas(tempCanvas, bwMap);
      }

      // Convert to blob and add to zip
      const dataUrl = tempCanvas.toDataURL('image/png');
      const base64Data = dataUrl.split(',')[1];
      const xStr = String(tx).padStart(2, '0');
      const yStr = String(ty).padStart(2, '0');
      zip.file(`${tileName}_${xStr}_${yStr}.png`, base64Data, { base64: true });
    }
  }

  // Generate and download zip
  const content = await zip.generateAsync({ type: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = `${tileName}_tiles.zip`;
  link.click();
  URL.revokeObjectURL(link.href);

  const bgNote = state.backgroundTile ? ' (with background)' : '';
  updateStatus(`Exported ${tilesX * tilesY} tiles as ${tileName}_tiles.zip${bgNote}`);
}

function render() {
  renderMain();
  renderOverlay();
}

function renderMain() {
  mainCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);

  if (!state.image) return;

  const imgPos = getImagePosition();
  const scaledWidth = state.image.width * state.zoom;
  const scaledHeight = state.image.height * state.zoom;

  // Disable smoothing for pixel-perfect rendering
  mainCtx.imageSmoothingEnabled = false;

  mainCtx.drawImage(
    state.image,
    imgPos.x, imgPos.y,
    scaledWidth, scaledHeight
  );
}

function renderOverlay() {
  overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);

  if (!state.image) return;

  const imgPos = getImagePosition();
  const { tileWidth, tileHeight, tilesX, tilesY, stepX, stepY, regionWidth, regionHeight } = getTileMetrics();

  // Draw orange highlight on selected background tile (always visible)
  if (state.backgroundTileCoords) {
    const bgScreenX = imgPos.x + state.backgroundTileCoords.x * state.zoom;
    const bgScreenY = imgPos.y + state.backgroundTileCoords.y * state.zoom;
    const bgScreenWidth = tileWidth * state.zoom;
    const bgScreenHeight = tileHeight * state.zoom;

    // Draw 30% orange overlay
    overlayCtx.fillStyle = 'rgba(255, 165, 0, 0.3)';
    overlayCtx.fillRect(bgScreenX, bgScreenY, bgScreenWidth, bgScreenHeight);

    // Draw orange border
    overlayCtx.strokeStyle = 'rgba(255, 165, 0, 0.8)';
    overlayCtx.lineWidth = 2;
    overlayCtx.strokeRect(bgScreenX, bgScreenY, bgScreenWidth, bgScreenHeight);
  }

  // Draw hover preview (only when mouse is over image and not dragging)
  if (!state.isMouseOverImage || state.isDragging) return;

  // Calculate which tile the mouse is over (snap to tile grid, not region size)
  const imgX = (state.mousePos.x - imgPos.x) / state.zoom;
  const imgY = (state.mousePos.y - imgPos.y) / state.zoom;

  const { tileX: gridX, tileY: gridY } = getSnappedTileCoords(imgX, imgY, tileWidth, tileHeight, state.spacing);

  // Convert back to screen coordinates
  const screenX = imgPos.x + gridX * state.zoom;
  const screenY = imgPos.y + gridY * state.zoom;
  const screenWidth = regionWidth * state.zoom;
  const screenHeight = regionHeight * state.zoom;

  // Draw tile previews with visible gaps
  overlayCtx.fillStyle = 'rgba(233, 69, 96, 0.7)';
  overlayCtx.strokeStyle = 'rgba(139, 30, 50, 0.9)';
  overlayCtx.lineWidth = 1;

  const cellWidth = tileWidth * state.zoom;
  const cellHeight = tileHeight * state.zoom;
  const stepScreenX = stepX * state.zoom;
  const stepScreenY = stepY * state.zoom;

  for (let ty = 0; ty < tilesY; ty++) {
    for (let tx = 0; tx < tilesX; tx++) {
      const x = screenX + tx * stepScreenX;
      const y = screenY + ty * stepScreenY;
      overlayCtx.fillRect(x, y, cellWidth, cellHeight);
      overlayCtx.strokeRect(x, y, cellWidth, cellHeight);
    }
  }

  if (state.spacing > 0) {
    overlayCtx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    for (let ty = 0; ty < tilesY; ty++) {
      for (let tx = 0; tx < tilesX - 1; tx++) {
        const gapX = screenX + tx * stepScreenX + cellWidth;
        const gapY = screenY + ty * stepScreenY;
        const gapW = state.spacing * state.zoom;
        overlayCtx.fillRect(gapX, gapY, gapW, cellHeight);
      }
    }
    for (let ty = 0; ty < tilesY - 1; ty++) {
      for (let tx = 0; tx < tilesX; tx++) {
        const gapX = screenX + tx * stepScreenX;
        const gapY = screenY + ty * stepScreenY + cellHeight;
        const gapH = state.spacing * state.zoom;
        overlayCtx.fillRect(gapX, gapY, cellWidth, gapH);
      }
    }
  }

  // Draw outer border
  overlayCtx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  overlayCtx.lineWidth = 2;
  overlayCtx.strokeRect(screenX, screenY, screenWidth, screenHeight);
}

function updateStatus(message) {
  if (message) {
    statusBar.textContent = message;
    return;
  }

  if (!state.image) {
    statusBar.textContent = 'No image loaded';
    return;
  }

  const { tileWidth, tileHeight, tilesX, tilesY, regionWidth, regionHeight } = getTileMetrics();
  const bgInfo = state.backgroundTileCoords
    ? ` | BG: (${state.backgroundTileCoords.x}, ${state.backgroundTileCoords.y})`
    : '';
  const bwInfo = bwToggle.checked ? ' | BW: on' : '';
  const spacingInfo = state.spacing ? ` | Spacing: ${state.spacing}px` : '';
  const sizeInfo = (tileWidth !== 16 || tileHeight !== 16) ? ` | Tile: ${tileWidth}x${tileHeight}px` : '';
  statusBar.textContent = `Image: ${state.image.width}x${state.image.height}px | Zoom: ${state.zoom}x | Selection: ${Math.round(regionWidth)}x${Math.round(regionHeight)}px (${tilesX}x${tilesY} tiles) | Offset: (${state.offset.x}, ${state.offset.y})${sizeInfo}${spacingInfo}${bwInfo}${bgInfo}`;
}

// Bordered Mode Functions
function startBorderedMode() {
  if (!state.image) {
    updateStatus('Please load an image first');
    return;
  }

  state.borderedMode = true;
  state.borderedStep = 0;
  state.borderedTiles = [];

  // Set slice dimensions to 1x1
  sliceDimInput.value = '1x1';
  parseSliceDim();

  // Show bordered UI
  borderedUI.style.display = 'block';
  updateBorderedPreview();
  updateStatus('Bordered mode: Click on each tile type');
}

function cancelBorderedMode() {
  state.borderedMode = false;
  state.borderedStep = 0;
  state.borderedTiles = [];
  borderedUI.style.display = 'none';
  updateStatus();
}

function updateBorderedPreview() {
  const tileType = borderedTileTypes[state.borderedStep];
  const s = borderedPreview.width;

  // Clear with black (outside)
  borderedPreviewCtx.fillStyle = '#000';
  borderedPreviewCtx.fillRect(0, 0, s, s);

  // Draw red (inside) pattern
  borderedPreviewCtx.fillStyle = '#e94560';
  tileType.draw(borderedPreviewCtx, s);

  // Update instruction text
  borderedInstruction.innerHTML = `Click on: <strong>${tileType.name}</strong>`;
}

function handleBorderedClick() {
  const { tileWidth, tileHeight } = getTileMetrics();
  const imgPos = getImagePosition();

  // Calculate which tile the mouse is over in original image coordinates
  const imgX = (state.mousePos.x - imgPos.x) / state.zoom;
  const imgY = (state.mousePos.y - imgPos.y) / state.zoom;

  // Snap to tile grid
  const { tileX, tileY } = getSnappedTileCoords(imgX, imgY, tileWidth, tileHeight, state.spacing);

  // Create a canvas to store this tile
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = tileWidth;
  tileCanvas.height = tileHeight;
  const tileCtx = tileCanvas.getContext('2d');

  // If a background tile is selected, draw it first
  if (state.backgroundTile) {
    tileCtx.drawImage(state.backgroundTile, 0, 0);
  }

  // Draw the tile from the image
  tileCtx.drawImage(
    state.image,
    tileX, tileY, tileWidth, tileHeight,
    0, 0, tileWidth, tileHeight
  );

  // Store this tile
  state.borderedTiles.push(tileCanvas);
  state.borderedStep++;

  // Check if we've collected all tiles
  if (state.borderedStep >= borderedTileTypes.length) {
    finishBorderedMode();
  } else {
    updateBorderedPreview();
    updateStatus(`Bordered mode: ${state.borderedStep}/${borderedTileTypes.length} tiles collected`);
  }
}

async function finishBorderedMode() {
  const name = prompt('Enter a name for the bordered tiles (e.g., water):');
  if (!name || !name.trim()) {
    cancelBorderedMode();
    return;
  }

  const tileName = name.trim().replace(/[^a-zA-Z0-9_-]/g, '_');

  // Create zip
  const zip = new JSZip();

  // Add each tile to the zip
  let bwMaps = null;
  if (bwToggle.checked) {
    bwMaps = [];
    for (let i = 0; i < borderedTileTypes.length; i++) {
      const tileCanvas = state.borderedTiles[i];
      const map = getBlackAndWhiteMapFromCanvas(tileCanvas);
      if (!map) return;
      bwMaps.push(map);
    }
  }

  for (let i = 0; i < borderedTileTypes.length; i++) {
    const tileType = borderedTileTypes[i];
    const tileCanvas = state.borderedTiles[i];

    if (bwMaps) {
      applyBlackAndWhiteToCanvas(tileCanvas, bwMaps[i]);
    }

    const dataUrl = tileCanvas.toDataURL('image/png');
    const base64Data = dataUrl.split(',')[1];
    zip.file(`${tileName}_${tileType.id}.png`, base64Data, { base64: true });
  }

  // Generate and download zip
  const content = await zip.generateAsync({ type: 'blob' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(content);
  link.download = `${tileName}_bordered.zip`;
  link.click();
  URL.revokeObjectURL(link.href);

  const bgNote = state.backgroundTile ? ' (with background)' : '';
  updateStatus(`Exported 13 bordered tiles as ${tileName}_bordered.zip${bgNote}`);

  // Exit bordered mode
  state.borderedMode = false;
  state.borderedStep = 0;
  state.borderedTiles = [];
  borderedUI.style.display = 'none';
}

function getSnappedTileCoords(imgX, imgY, tileWidth, tileHeight, spacing) {
  const stepX = tileWidth + spacing;
  const stepY = tileHeight + spacing;
  const offsetX = state.offset.x;
  const offsetY = state.offset.y;
  const tileX = Math.floor((imgX - offsetX) / stepX) * stepX + offsetX;
  const tileY = Math.floor((imgY - offsetY) / stepY) * stepY + offsetY;
  return { tileX, tileY };
}

function getTileMetrics() {
  const tileWidth = state.tileSize.width;
  const tileHeight = state.tileSize.height;
  const tilesX = Math.max(1, state.sliceDim.width);
  const tilesY = Math.max(1, state.sliceDim.height);
  const stepX = tileWidth + state.spacing;
  const stepY = tileHeight + state.spacing;
  const regionWidth = tilesX * tileWidth + (tilesX - 1) * state.spacing;
  const regionHeight = tilesY * tileHeight + (tilesY - 1) * state.spacing;
  return { tileWidth, tileHeight, tilesX, tilesY, stepX, stepY, regionWidth, regionHeight };
}

function getBlackAndWhiteMapFromCanvas(canvas) {
  const colors = getCanvasColors(canvas);
  if (colors.length !== 4) {
    const preview = colors.slice(0, 8).map(c => `rgb(${c.r},${c.g},${c.b})`);
    const suffix = colors.length > 8 ? ', etc' : '';
    const message = `Preto e branco disponivel para imagens com 4 cores. A sua imagem tem ${colors.length} cores e elas sao: ${preview.join(', ')}${suffix}`;
    alert(message);
    return null;
  }

  colors.sort((a, b) => getLuminance(a) - getLuminance(b));
  const targets = [
    { r: 0, g: 0, b: 0 },
    { r: 85, g: 85, b: 85 },
    { r: 170, g: 170, b: 170 },
    { r: 255, g: 255, b: 255 }
  ];

  const map = new Map();
  colors.forEach((color, idx) => {
    map.set(`${color.r},${color.g},${color.b}`, targets[idx]);
  });
  return map;
}

function getCanvasColors(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  const colors = new Map();

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const r = quantizeColor(data[i]);
    const g = quantizeColor(data[i + 1]);
    const b = quantizeColor(data[i + 2]);
    const key = `${r},${g},${b}`;
    if (!colors.has(key)) {
      colors.set(key, { r, g, b });
    }
  }

  return Array.from(colors.values());
}

function quantizeColor(value) {
  return Math.max(0, Math.min(255, Math.round(value / COLOR_GROUP_STEP) * COLOR_GROUP_STEP));
}

function getLuminance(color) {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b;
}

function applyBlackAndWhiteToCanvas(canvas, colorMap) {
  const ctx = canvas.getContext('2d');
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3];
    if (a === 0) continue;
    const r = quantizeColor(data[i]);
    const g = quantizeColor(data[i + 1]);
    const b = quantizeColor(data[i + 2]);
    const key = `${r},${g},${b}`;
    const target = colorMap.get(key);
    if (!target) continue;
    data[i] = target.r;
    data[i + 1] = target.g;
    data[i + 2] = target.b;
  }

  ctx.putImageData(imageData, 0, 0);
}

// Start
init();
parseSliceDim();
parseTileSpacing();
parseTileSize();
parseOffset();
