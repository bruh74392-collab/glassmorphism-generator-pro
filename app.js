// App State
let state = {
  layers: [
    { id: 1, x: 40, y: 50, blur: 12, opacity: 15, borderOpacity: 20, radius: 16, color: '#ffffff' },
    { id: 2, x: 200, y: 120, blur: 8, opacity: 25, borderOpacity: 15, radius: 12, color: '#ffffff' }
  ],
  selectedId: 1,
  activeTab: 'css',
  backdropTheme: 'mesh-rainbow'
};

// DOM Elements
const layersTabsContainer = document.getElementById('layers-tabs-container');
const layerControlsPanel = document.getElementById('layer-controls-panel');
const cardBlur = document.getElementById('card-blur');
const valBlur = document.getElementById('val-blur');
const cardOpacity = document.getElementById('card-opacity');
const valOpacity = document.getElementById('val-opacity');
const cardBorderOpacity = document.getElementById('card-border-opacity');
const valBorderOpacity = document.getElementById('val-border-opacity');
const cardRadius = document.getElementById('card-radius');
const valRadius = document.getElementById('val-radius');
const cardColor = document.getElementById('card-color');
const valColor = document.getElementById('val-color');

const selBackdrop = document.getElementById('sel-backdrop');
const previewViewport = document.getElementById('preview-viewport');
const cardsCanvas = document.getElementById('cards-canvas');

const codeOutput = document.getElementById('code-output');
const btnCopy = document.getElementById('btn-copy');
const tabBtns = document.querySelectorAll('.tab-btn');
const btnAddLayer = document.getElementById('btn-add-layer');

const copyToast = document.getElementById('copy-toast');
const githubLink = document.getElementById('github-link');

// Set GitHub Link dynamically
if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
  const parts = window.location.pathname.split('/');
  if (parts.length >= 2) {
    const repoName = parts[1];
    githubLink.href = `https://github.com/${window.location.hostname.split('.')[0]}/${repoName}`;
  }
}

// Initialize
initListeners();
rebuildAll();

function initListeners() {
  // Add Layer
  btnAddLayer.addEventListener('click', () => {
    const nextId = state.layers.length > 0 ? Math.max(...state.layers.map(l => l.id)) + 1 : 1;
    // Stagger layout offsets
    const offset = 40 + (nextId * 20) % 150;
    state.layers.push({
      id: nextId,
      x: offset,
      y: offset,
      blur: 10,
      opacity: 18,
      borderOpacity: 25,
      radius: 14,
      color: '#ffffff'
    });
    state.selectedId = nextId;
    rebuildAll();
  });

  // Backdrop selection Theme changes
  selBackdrop.addEventListener('change', (e) => {
    state.backdropTheme = e.target.value;
    
    // Clear theme classes
    previewViewport.className = 'visual-viewport';
    
    if (state.backdropTheme === 'mesh-sunset') {
      previewViewport.classList.add('sunset-theme');
    } else if (state.backdropTheme === 'image-abstract') {
      previewViewport.classList.add('abstract-theme');
    } else if (state.backdropTheme === 'grid-dark') {
      previewViewport.classList.add('grid-theme');
    }
  });

  // Slide controls changes
  cardBlur.addEventListener('input', (e) => {
    updateSelectedLayerProp('blur', parseInt(e.target.value));
    valBlur.textContent = `${e.target.value}px`;
  });

  cardOpacity.addEventListener('input', (e) => {
    updateSelectedLayerProp('opacity', parseInt(e.target.value));
    valOpacity.textContent = (e.target.value / 100).toFixed(2);
  });

  cardBorderOpacity.addEventListener('input', (e) => {
    updateSelectedLayerProp('border-opacity', parseInt(e.target.value));
    valBorderOpacity.textContent = (e.target.value / 100).toFixed(2);
  });

  cardRadius.addEventListener('input', (e) => {
    updateSelectedLayerProp('radius', parseInt(e.target.value));
    valRadius.textContent = `${e.target.value}px`;
  });

  cardColor.addEventListener('input', (e) => {
    updateSelectedLayerProp('color', e.target.value);
    valColor.textContent = e.target.value;
  });

  // Tab Exporters
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTab = btn.dataset.tab;
      compileSnippet();
    });
  });

  btnCopy.addEventListener('click', copySnippetCode);
}

function updateSelectedLayerProp(prop, val) {
  const layer = state.layers.find(l => l.id === state.selectedId);
  if (layer) {
    if (prop === 'border-opacity') {
      layer.borderOpacity = val;
    } else {
      layer[prop] = val;
    }
    
    // Apply styling live to DOM card element
    const el = document.getElementById(`card-layer-${state.selectedId}`);
    if (el) {
      applyStylesToCardElement(el, layer);
    }
    compileSnippet();
  }
}

// Complete Workspace builder
function rebuildAll() {
  renderTabs();
  renderCards();
  updateControlsPanel();
  compileSnippet();
}

function renderTabs() {
  layersTabsContainer.innerHTML = '';
  
  state.layers.forEach((l) => {
    const tab = document.createElement('button');
    tab.className = `layer-tab ${state.selectedId === l.id ? 'active' : ''}`;
    tab.innerHTML = `
      <span>Layer #${l.id}</span>
      <span class="btn-tab-close" data-id="${l.id}">✖</span>
    `;
    
    tab.addEventListener('click', (e) => {
      // If closing tab
      if (e.target.classList.contains('btn-tab-close')) {
        e.stopPropagation();
        deleteLayer(l.id);
        return;
      }
      state.selectedId = l.id;
      rebuildAll();
    });
    
    layersTabsContainer.appendChild(tab);
  });
}

function deleteLayer(id) {
  if (state.layers.length > 1) {
    state.layers = state.layers.filter(l => l.id !== id);
    // If selected was deleted, choose another active layer ID
    if (state.selectedId === id) {
      state.selectedId = state.layers[0].id;
    }
    rebuildAll();
  }
}

function renderCards() {
  cardsCanvas.innerHTML = '';
  
  state.layers.forEach((l) => {
    const card = document.createElement('div');
    card.id = `card-layer-${l.id}`;
    card.className = `glass-layer-card ${state.selectedId === l.id ? 'active' : ''}`;
    card.innerHTML = `
      <div class="mock-title"></div>
      <div class="mock-bar"></div>
      <span style="font-size: 0.7rem; opacity: 0.4; font-family: monospace;">#${l.id}</span>
    `;
    
    applyStylesToCardElement(card, l);
    
    // Attach draggable triggers
    card.addEventListener('mousedown', (e) => handleMouseDown(e, card, l));
    
    cardsCanvas.appendChild(card);
  });
}

function applyStylesToCardElement(el, l) {
  const rgb = hexToRgb(l.color);
  el.style.left = `${l.x}px`;
  el.style.top = `${l.y}px`;
  el.style.borderRadius = `${l.radius}px`;
  el.style.backdropFilter = `blur(${l.blur}px)`;
  el.style.webkitBackdropFilter = `blur(${l.blur}px)`;
  el.style.background = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${l.opacity / 100})`;
  el.style.border = `1px solid rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${l.borderOpacity / 100})`;
}

// Draggable engine
function handleMouseDown(e, card, layer) {
  // Bring clicked card to top visually by setting higher z-index dynamically
  const cards = cardsCanvas.querySelectorAll('.glass-layer-card');
  cards.forEach(c => c.style.zIndex = '5');
  card.style.zIndex = '10';
  
  if (state.selectedId !== layer.id) {
    state.selectedId = layer.id;
    rebuildAll();
  }
  
  const startX = e.clientX - layer.x;
  const startY = e.clientY - layer.y;
  
  function handleMouseMove(ev) {
    layer.x = ev.clientX - startX;
    layer.y = ev.clientY - startY;
    
    card.style.left = `${layer.x}px`;
    card.style.top = `${layer.y}px`;
    
    compileSnippet();
  }
  
  function handleMouseUp() {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }
  
  window.addEventListener('mousemove', handleMouseMove);
  window.addEventListener('mouseup', handleMouseUp);
}

// Update settings sliders properties values
function updateControlsPanel() {
  const layer = state.layers.find(l => l.id === state.selectedId);
  if (!layer) return;
  
  cardBlur.value = layer.blur;
  valBlur.textContent = `${layer.blur}px`;
  
  cardOpacity.value = layer.opacity;
  valOpacity.textContent = (layer.opacity / 100).toFixed(2);
  
  cardBorderOpacity.value = layer.borderOpacity;
  valBorderOpacity.textContent = (layer.borderOpacity / 100).toFixed(2);
  
  cardRadius.value = layer.radius;
  valRadius.textContent = `${layer.radius}px`;
  
  cardColor.value = layer.color;
  valColor.textContent = layer.color;
}

// Code Exporter
function compileSnippet() {
  let code = '';
  
  if (state.activeTab === 'css') {
    code = `/* CSS Styles for Multi-layered Glassmorphism cards */`;
    state.layers.forEach(l => {
      const rgb = hexToRgb(l.color);
      code += `\n\n.glass-card-layer-${l.id} {
  position: absolute;
  left: ${l.x}px;
  top: ${l.y}px;
  backdrop-filter: blur(${l.blur}px);
  -webkit-backdrop-filter: blur(${l.blur}px);
  background: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(l.opacity / 100).toFixed(2)});
  border: 1px solid rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${(l.borderOpacity / 100).toFixed(2)});
  border-radius: ${l.radius}px;
}`;
    });
  } else {
    // Tailwind export formatting comments
    code = `<!-- Tailwind classes configurations -->`;
    state.layers.forEach(l => {
      const op = (l.opacity / 100).toFixed(2);
      const borderOp = (l.borderOpacity / 100).toFixed(2);
      code += `\n\n<!-- Layer #${l.id} -->
<div class="absolute left-[${l.x}px] top-[${l.y}px] backdrop-blur-[${l.blur}px] bg-white/[${op}] border border-white/[${borderOp}] rounded-[${l.radius}px] p-6 shadow-lg">
  <!-- Card contents -->
</div>`;
    });
  }
  
  codeOutput.textContent = code;
}

// Convert Hex to RGB object
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

// Copy snippet
function copySnippetCode() {
  const code = codeOutput.textContent;
  if (code && !code.startsWith('Gen')) {
    navigator.clipboard.writeText(code).then(() => {
      copyToast.classList.add('show');
      setTimeout(() => {
        copyToast.classList.remove('show');
      }, 2500);
    });
  }
}
