// NexusAI - Interactive Application Engine

// --- Application State ---
let allTools = [...AI_TOOLS_DATA];
let searchQuery = '';
let activeCategory = 'all';
let activePricing = 'all';
let activeSort = 'popular';
let viewMode = localStorage.getItem('nexus_view_mode') || 'grid';
let showOnlyFavorites = false;

// Saved Bookmarks from LocalStorage
let favorites = new Set(JSON.parse(localStorage.getItem('nexus_favorites') || '[]'));

// Comparison List (Max 3 Tools)
let comparisonList = [];

// Custom User-Submitted Tools
const storedCustomTools = JSON.parse(localStorage.getItem('nexus_custom_tools') || '[]');
if (storedCustomTools.length > 0) {
  allTools = [...storedCustomTools, ...allTools];
}

// --- DOM Elements ---
const searchInput = document.getElementById('search-input');
const clearSearchBtn = document.getElementById('clear-search-btn');
const categoryPillsContainer = document.getElementById('category-pills-container');
const toolsContainer = document.getElementById('tools-container');
const emptyState = document.getElementById('empty-state');
const featuredToolsGrid = document.getElementById('featured-tools-grid');
const displayedToolsCount = document.getElementById('displayed-tools-count');
const totalToolsCount = document.getElementById('total-tools-count');
const activeFilterIndicator = document.getElementById('active-filter-indicator');
const resetAllBtn = document.getElementById('reset-all-btn');
const savedCountBadge = document.getElementById('saved-count-badge');
const navFavBtn = document.getElementById('nav-fav-btn');
const favoritesFilterToggle = document.getElementById('favorites-filter-toggle');
const themeToggle = document.getElementById('theme-toggle');
const themeIcon = document.getElementById('theme-icon');
const viewGridBtn = document.getElementById('view-grid-btn');
const viewListBtn = document.getElementById('view-list-btn');

// Floating Compare Dock Elements
const compareDock = document.getElementById('compare-dock');
const compareCount = document.getElementById('compare-count');
const comparePills = document.getElementById('compare-pills');

// Modals
const toolDetailModal = document.getElementById('tool-detail-modal');
const detailModalBody = document.getElementById('detail-modal-body');
const compareModal = document.getElementById('compare-modal');
const compareModalTableContainer = document.getElementById('compare-modal-table-container');
const submitModal = document.getElementById('submit-modal');
const quizModal = document.getElementById('quiz-modal');
const quizContainer = document.getElementById('quiz-container');

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initViewMode();
  renderCategoryPills();
  renderFeaturedTools();
  renderTools();
  updateFavoritesCount();
  updateCompareDock();

  // Keyboard shortcut '/' to search
  window.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement !== searchInput) {
      e.preventDefault();
      searchInput.focus();
    }
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // Search input listeners
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    clearSearchBtn.classList.toggle('hidden', searchQuery.length === 0);
    renderTools();
  });

  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    clearSearchBtn.classList.add('hidden');
    renderTools();
    searchInput.focus();
  });

  // Theme Toggle Listener
  themeToggle.addEventListener('click', toggleTheme);

  // Initialize Lucide Icons
  if (window.lucide) {
    lucide.createIcons();
  }
});

// --- Theme Management ---
function initTheme() {
  const savedTheme = localStorage.getItem('nexus_theme');
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    updateThemeIcon(true);
  } else {
    updateThemeIcon(false);
  }
}

function toggleTheme() {
  const isLight = document.body.classList.toggle('light-theme');
  localStorage.setItem('nexus_theme', isLight ? 'light' : 'dark');
  updateThemeIcon(isLight);
  showToast(isLight ? 'Switched to Light Mode' : 'Switched to Dark Mode', 'info');
}

function updateThemeIcon(isLight) {
  themeIcon.setAttribute('data-lucide', isLight ? 'moon' : 'sun');
  if (window.lucide) lucide.createIcons();
}

// --- View Mode Management ---
function initViewMode() {
  setViewMode(viewMode, false);
}

function setViewMode(mode, triggerRender = true) {
  viewMode = mode;
  localStorage.setItem('nexus_view_mode', mode);

  if (mode === 'grid') {
    toolsContainer.className = "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6";
    viewGridBtn.className = "p-1 rounded text-white bg-brand-600 transition-colors";
    viewListBtn.className = "p-1 rounded text-slate-400 hover:text-white transition-colors";
  } else {
    toolsContainer.className = "flex flex-col space-y-4";
    viewGridBtn.className = "p-1 rounded text-slate-400 hover:text-white transition-colors";
    viewListBtn.className = "p-1 rounded text-white bg-brand-600 transition-colors";
  }

  if (triggerRender) {
    renderTools();
  }
}

// --- Category Pills ---
function renderCategoryPills() {
  categoryPillsContainer.innerHTML = '';
  
  // Calculate dynamic category counts
  const categoryCounts = {};
  AI_CATEGORIES.forEach(cat => categoryCounts[cat.id] = 0);
  
  allTools.forEach(tool => {
    if (categoryCounts[tool.category] !== undefined) {
      categoryCounts[tool.category]++;
    }
  });
  categoryCounts['all'] = allTools.length;

  AI_CATEGORIES.forEach(cat => {
    const isActive = activeCategory === cat.id;
    const count = categoryCounts[cat.id] || 0;
    
    const pill = document.createElement('button');
    pill.className = `flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border shrink-0 ${
      isActive 
        ? 'bg-brand-600 text-white border-brand-500 shadow-md shadow-brand-600/30' 
        : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/10'
    }`;
    pill.innerHTML = `
      <span>${cat.icon}</span>
      <span>${cat.name}</span>
      <span class="px-1.5 py-0.2 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-400'} font-bold">${count}</span>
    `;
    pill.onclick = () => setCategoryFilter(cat.id);
    categoryPillsContainer.appendChild(pill);
  });
}

function setCategoryFilter(catId) {
  activeCategory = catId;
  renderCategoryPills();
  renderTools();
}

function resetCategory() {
  activeCategory = 'all';
  renderCategoryPills();
  renderTools();
}

// --- Pricing Filter ---
function setPricingFilter(pricing) {
  activePricing = pricing;
  document.querySelectorAll('.price-filter-btn').forEach(btn => {
    if (btn.getAttribute('data-price') === pricing) {
      btn.className = "price-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-brand-600 text-white shadow-sm";
    } else {
      btn.className = "price-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-white/5 hover:bg-white/10 text-slate-300";
    }
  });
  renderTools();
}

// --- Sorting ---
function handleSortChange(sortVal) {
  activeSort = sortVal;
  renderTools();
}

// --- Favorites / Bookmarks ---
function toggleFavorite(toolId) {
  if (favorites.has(toolId)) {
    favorites.delete(toolId);
    showToast('Removed from saved tools', 'info');
  } else {
    favorites.add(toolId);
    showToast('Saved to your favorites!', 'success');
  }
  localStorage.setItem('nexus_favorites', JSON.stringify([...favorites]));
  updateFavoritesCount();
  renderTools();
}

function updateFavoritesCount() {
  const count = favorites.size;
  savedCountBadge.textContent = count;
  savedCountBadge.classList.toggle('hidden', count === 0);
}

function toggleFavoritesFilter() {
  showOnlyFavorites = !showOnlyFavorites;
  favoritesFilterToggle.classList.toggle('bg-rose-500', showOnlyFavorites);
  favoritesFilterToggle.classList.toggle('text-white', showOnlyFavorites);
  favoritesFilterToggle.classList.toggle('bg-white/5', !showOnlyFavorites);
  favoritesFilterToggle.classList.toggle('text-slate-300', !showOnlyFavorites);
  
  if (showOnlyFavorites) {
    showToast(`Showing ${favorites.size} saved tools`, 'info');
  }
  renderTools();
}

// --- Quick Search Tag Helper ---
function setSearchQuery(query) {
  searchInput.value = query;
  searchQuery = query.toLowerCase();
  clearSearchBtn.classList.remove('hidden');
  renderTools();
  document.getElementById('directory').scrollIntoView({ behavior: 'smooth' });
}

// --- Reset Filters ---
function resetAllFilters() {
  searchQuery = '';
  searchInput.value = '';
  clearSearchBtn.classList.add('hidden');
  activeCategory = 'all';
  activePricing = 'all';
  showOnlyFavorites = false;
  favoritesFilterToggle.className = "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-white/5 hover:bg-white/10 text-slate-300 flex items-center gap-1.5";
  
  document.querySelectorAll('.price-filter-btn').forEach(btn => {
    btn.className = btn.getAttribute('data-price') === 'all'
      ? "price-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-brand-600 text-white"
      : "price-filter-btn px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-white/5 hover:bg-white/10 text-slate-300";
  });

  renderCategoryPills();
  renderTools();
  showToast('Filters cleared', 'info');
}

function resetFiltersAndHome() {
  resetAllFilters();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Filter and Sort Tools ---
function getFilteredAndSortedTools() {
  let list = allTools.filter(tool => {
    // 1. Search Query Filter
    if (searchQuery) {
      const matchName = tool.name.toLowerCase().includes(searchQuery);
      const matchCreator = tool.creator.toLowerCase().includes(searchQuery);
      const matchTagline = tool.tagline.toLowerCase().includes(searchQuery);
      const matchDesc = tool.description.toLowerCase().includes(searchQuery);
      const matchTags = tool.tags.some(tag => tag.toLowerCase().includes(searchQuery));
      if (!matchName && !matchCreator && !matchTagline && !matchDesc && !matchTags) {
        return false;
      }
    }

    // 2. Category Filter
    if (activeCategory !== 'all' && tool.category !== activeCategory) {
      return false;
    }

    // 3. Pricing Filter
    if (activePricing !== 'all' && tool.pricing !== activePricing) {
      return false;
    }

    // 4. Favorites Only
    if (showOnlyFavorites && !favorites.has(tool.id)) {
      return false;
    }

    return true;
  });

  // Sort
  list.sort((a, b) => {
    if (activeSort === 'rating') return b.rating - a.rating;
    if (activeSort === 'reviews') return b.reviews - a.reviews;
    if (activeSort === 'alpha') return a.name.localeCompare(b.name);
    // default 'popular' (featured first, then reviews)
    if (a.featured && !b.featured) return -1;
    if (!a.featured && b.featured) return 1;
    return b.reviews - a.reviews;
  });

  return list;
}

// --- Render Featured Tools Spotlight ---
function renderFeaturedTools() {
  const featured = allTools.filter(t => t.featured).slice(0, 3);
  featuredToolsGrid.innerHTML = '';

  featured.forEach(tool => {
    const isSaved = favorites.has(tool.id);
    const card = document.createElement('div');
    card.className = "glass-panel p-6 rounded-2xl border border-brand-500/30 flex flex-col justify-between relative overflow-hidden group hover:border-brand-500 hover:shadow-brand-500/20";
    
    card.innerHTML = `
      <div class="absolute -right-12 -top-12 w-32 h-32 bg-brand-500/10 rounded-full blur-2xl group-hover:bg-brand-500/20 transition-all"></div>
      
      <div>
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center space-x-3">
            <div class="w-12 h-12 rounded-xl bg-gradient-to-tr ${tool.iconBg} flex items-center justify-center text-white font-extrabold text-sm shadow-md">
              ${tool.iconLetter}
            </div>
            <div>
              <div class="flex items-center gap-1.5">
                <h3 class="font-extrabold text-lg text-white group-hover:text-brand-300 transition-colors">${tool.name}</h3>
                ${tool.verified ? '<i data-lucide="badge-check" class="w-4 h-4 text-cyan-400"></i>' : ''}
              </div>
              <span class="text-xs text-slate-400 font-medium">by ${tool.creator}</span>
            </div>
          </div>
          <span class="px-2.5 py-1 text-[11px] font-bold rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 uppercase tracking-wide">
            ${tool.badge || 'Spotlight'}
          </span>
        </div>

        <p class="text-sm text-slate-300 mb-4 line-clamp-2 leading-relaxed">
          ${tool.tagline}
        </p>

        <!-- Tags -->
        <div class="flex flex-wrap gap-1.5 mb-6">
          ${tool.tags.slice(0, 3).map(tag => `<span class="px-2 py-0.5 rounded-md bg-white/5 text-slate-400 text-[10px] font-semibold border border-white/5">#${tag}</span>`).join('')}
        </div>
      </div>

      <div class="pt-4 border-t border-white/10 flex items-center justify-between">
        <div class="flex items-center gap-1.5 text-xs text-amber-400 font-bold">
          <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i>
          <span>${tool.rating}</span>
          <span class="text-slate-400 font-normal">(${tool.reviews.toLocaleString()})</span>
        </div>

        <div class="flex items-center gap-2">
          <button onclick="toggleFavorite('${tool.id}')" class="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-rose-400 transition-colors" title="Bookmark">
            <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}"></i>
          </button>
          <button onclick="openDetailModal('${tool.id}')" class="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/30">
            View Details
          </button>
        </div>
      </div>
    `;
    featuredToolsGrid.appendChild(card);
  });
}

// --- Render Tools List / Grid ---
function renderTools() {
  const tools = getFilteredAndSortedTools();
  
  // Counters
  displayedToolsCount.textContent = tools.length;
  totalToolsCount.textContent = allTools.length;

  // Active filter indicators
  const activeFilters = [];
  if (searchQuery) activeFilters.push(`"${searchQuery}"`);
  if (activeCategory !== 'all') activeFilters.push(activeCategory);
  if (activePricing !== 'all') activeFilters.push(activePricing);
  if (showOnlyFavorites) activeFilters.push('Favorites Only');

  if (activeFilters.length > 0) {
    activeFilterIndicator.textContent = `(Filtering by: ${activeFilters.join(', ')})`;
    resetAllBtn.classList.remove('hidden');
  } else {
    activeFilterIndicator.textContent = '';
    resetAllBtn.classList.add('hidden');
  }

  // Handle empty state
  if (tools.length === 0) {
    toolsContainer.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  // Render cards
  toolsContainer.innerHTML = '';
  tools.forEach(tool => {
    const cardEl = renderToolCard(tool, viewMode);
    toolsContainer.appendChild(cardEl);
  });

  if (window.lucide) {
    lucide.createIcons();
  }
}

// --- Render Single Tool Card ---
function renderToolCard(tool, mode) {
  const isSaved = favorites.has(tool.id);
  const isCompared = comparisonList.includes(tool.id);

  let pricingBadgeClass = 'badge-freemium';
  let pricingText = 'Freemium';
  if (tool.pricing === 'free') {
    pricingBadgeClass = 'badge-free';
    pricingText = '100% Free';
  } else if (tool.pricing === 'paid') {
    pricingBadgeClass = 'badge-paid';
    pricingText = 'Paid';
  } else if (tool.pricing === 'opensource') {
    pricingBadgeClass = 'badge-opensource';
    pricingText = 'Open Source';
  }

  const card = document.createElement('div');

  // GRID VIEW CARD
  if (mode === 'grid') {
    card.className = "tool-card glass-panel p-6 rounded-2xl flex flex-col justify-between border border-white/10 hover:border-brand-500/50 relative group bg-[#0d1322]/80";
    card.innerHTML = `
      <div>
        <!-- Top Row: Icon, Title, Pricing Badge -->
        <div class="flex items-start justify-between gap-3 mb-4">
          <div class="flex items-center space-x-3">
            <div class="w-12 h-12 rounded-xl bg-gradient-to-tr ${tool.iconBg} flex items-center justify-center text-white font-extrabold text-base shadow-md shrink-0">
              ${tool.iconLetter}
            </div>
            <div>
              <div class="flex items-center gap-1.5">
                <h3 class="font-bold text-base text-white group-hover:text-brand-300 transition-colors">${tool.name}</h3>
                ${tool.verified ? '<i data-lucide="badge-check" class="w-4 h-4 text-cyan-400" title="Verified AI Tool"></i>' : ''}
              </div>
              <span class="text-xs text-slate-400 font-medium">${tool.creator}</span>
            </div>
          </div>
          
          <span class="px-2.5 py-1 text-[11px] font-bold rounded-lg ${pricingBadgeClass} uppercase tracking-wide shrink-0">
            ${pricingText}
          </span>
        </div>

        <!-- Tagline -->
        <p class="text-sm text-slate-300 mb-4 line-clamp-2 leading-relaxed">
          ${tool.tagline}
        </p>

        <!-- Feature Tags -->
        <div class="flex flex-wrap gap-1.5 mb-5">
          ${tool.tags.slice(0, 3).map(tag => `<span class="px-2 py-0.5 rounded-md bg-white/5 text-slate-400 text-[10px] font-semibold border border-white/5">#${tag}</span>`).join('')}
        </div>
      </div>

      <!-- Bottom Actions -->
      <div class="pt-4 border-t border-white/10 flex items-center justify-between">
        <!-- Rating -->
        <div class="flex items-center gap-1 text-xs text-amber-400 font-bold">
          <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i>
          <span>${tool.rating}</span>
          <span class="text-slate-400 font-normal">(${tool.reviews.toLocaleString()})</span>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center gap-1.5">
          <!-- Compare Toggle -->
          <button onclick="toggleCompare('${tool.id}')" class="p-2 rounded-lg ${isCompared ? 'bg-brand-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white'} transition-colors" title="${isCompared ? 'Remove from comparison' : 'Add to compare'}">
            <i data-lucide="git-compare" class="w-4 h-4"></i>
          </button>
          
          <!-- Bookmark Toggle -->
          <button onclick="toggleFavorite('${tool.id}')" class="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-rose-400 transition-colors" title="Bookmark">
            <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}"></i>
          </button>

          <!-- Detail Button -->
          <button onclick="openDetailModal('${tool.id}')" class="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-brand-600 text-white text-xs font-bold transition-all">
            Details
          </button>
        </div>
      </div>
    `;
    return card;
  }

  // LIST VIEW CARD
  card.className = "tool-card glass-panel p-4 sm:p-5 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-white/10 hover:border-brand-500/50 bg-[#0d1322]/80 group";
  card.innerHTML = `
    <div class="flex items-center space-x-4 min-w-0">
      <div class="w-12 h-12 rounded-xl bg-gradient-to-tr ${tool.iconBg} flex items-center justify-center text-white font-extrabold text-base shadow-md shrink-0">
        ${tool.iconLetter}
      </div>
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h3 class="font-bold text-base text-white group-hover:text-brand-300 transition-colors">${tool.name}</h3>
          ${tool.verified ? '<i data-lucide="badge-check" class="w-4 h-4 text-cyan-400"></i>' : ''}
          <span class="px-2 py-0.5 text-[10px] font-bold rounded ${pricingBadgeClass}">
            ${pricingText}
          </span>
          <span class="text-xs text-slate-400">by ${tool.creator}</span>
        </div>
        <p class="text-xs text-slate-300 truncate max-w-xl mt-1">
          ${tool.tagline}
        </p>
      </div>
    </div>

    <div class="flex items-center justify-between md:justify-end gap-4 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/10">
      <div class="flex items-center gap-1 text-xs text-amber-400 font-bold">
        <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i>
        <span>${tool.rating}</span>
        <span class="text-slate-400 font-normal">(${tool.reviews.toLocaleString()})</span>
      </div>

      <div class="flex items-center gap-2">
        <button onclick="toggleCompare('${tool.id}')" class="p-2 rounded-lg ${isCompared ? 'bg-brand-600 text-white' : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white'} transition-colors" title="Compare">
          <i data-lucide="git-compare" class="w-4 h-4"></i>
        </button>
        <button onclick="toggleFavorite('${tool.id}')" class="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-rose-400 transition-colors" title="Bookmark">
          <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}"></i>
        </button>
        <button onclick="openDetailModal('${tool.id}')" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-all shadow-md">
          Explore
        </button>
      </div>
    </div>
  `;
  return card;
}

// --- Comparison System ---
function toggleCompare(toolId) {
  const index = comparisonList.indexOf(toolId);
  if (index > -1) {
    comparisonList.splice(index, 1);
    showToast('Removed from comparison', 'info');
  } else {
    if (comparisonList.length >= 3) {
      showToast('You can compare a maximum of 3 tools at once.', 'warning');
      return;
    }
    comparisonList.push(toolId);
    showToast(`Added to compare dock (${comparisonList.length}/3)`, 'success');
  }
  updateCompareDock();
  renderTools();
}

function updateCompareDock() {
  const count = comparisonList.length;
  compareCount.textContent = count;
  
  if (count > 0) {
    compareDock.classList.add('active');
  } else {
    compareDock.classList.remove('active');
  }

  // Render pills inside dock
  comparePills.innerHTML = '';
  comparisonList.forEach(id => {
    const tool = allTools.find(t => t.id === id);
    if (!tool) return;
    const pill = document.createElement('div');
    pill.className = "flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 text-white text-xs font-medium border border-white/15";
    pill.innerHTML = `
      <span>${tool.name}</span>
      <button onclick="toggleCompare('${tool.id}')" class="text-slate-400 hover:text-white">
        <i data-lucide="x" class="w-3 h-3"></i>
      </button>
    `;
    comparePills.appendChild(pill);
  });

  if (window.lucide) lucide.createIcons();
}

function clearComparison() {
  comparisonList = [];
  updateCompareDock();
  renderTools();
  showToast('Comparison dock cleared', 'info');
}

function openCompareModal() {
  if (comparisonList.length === 0) {
    showToast('Select at least 1 or 2 tools to compare first.', 'warning');
    return;
  }

  const selectedTools = comparisonList.map(id => allTools.find(t => t.id === id)).filter(Boolean);

  let html = `
    <table class="w-full text-left border-collapse text-xs sm:text-sm">
      <thead>
        <tr class="border-b border-white/10">
          <th class="p-3 text-slate-400 font-bold uppercase tracking-wider w-36">Metric</th>
          ${selectedTools.map(t => `
            <th class="p-3 text-white font-extrabold text-base">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 rounded-lg bg-gradient-to-tr ${t.iconBg} flex items-center justify-center text-xs font-bold">
                  ${t.iconLetter}
                </div>
                <span>${t.name}</span>
              </div>
            </th>
          `).join('')}
        </tr>
      </thead>
      <tbody class="divide-y divide-white/5">
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Category</td>
          ${selectedTools.map(t => `<td class="p-3 text-slate-200 capitalize">${t.category}</td>`).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Pricing Model</td>
          ${selectedTools.map(t => `<td class="p-3 text-brand-300 font-bold uppercase text-xs">${t.pricing}</td>`).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Price Breakdown</td>
          ${selectedTools.map(t => `<td class="p-3 text-slate-300">${t.priceDetails || 'N/A'}</td>`).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">User Rating</td>
          ${selectedTools.map(t => `
            <td class="p-3 text-amber-400 font-bold">
              ★ ${t.rating} / 5.0 <span class="text-slate-400 font-normal">(${t.reviews.toLocaleString()} reviews)</span>
            </td>
          `).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Core Strengths</td>
          ${selectedTools.map(t => `
            <td class="p-3 text-slate-300">
              <ul class="list-disc list-inside space-y-1 text-xs">
                ${t.features.slice(0, 3).map(f => `<li>${f}</li>`).join('')}
              </ul>
            </td>
          `).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Key Advantage</td>
          ${selectedTools.map(t => `<td class="p-3 text-emerald-400 font-medium">${t.pros ? t.pros[0] : 'High performance'}</td>`).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Best Suited For</td>
          ${selectedTools.map(t => `<td class="p-3 text-slate-300 text-xs">${t.bestFor || 'General AI tasks'}</td>`).join('')}
        </tr>
        <tr>
          <td class="p-3 text-slate-400 font-semibold">Website</td>
          ${selectedTools.map(t => `
            <td class="p-3">
              <a href="${t.url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs">
                Visit Site <i data-lucide="external-link" class="w-3 h-3"></i>
              </a>
            </td>
          `).join('')}
        </tr>
      </tbody>
    </table>
  `;

  compareModalTableContainer.innerHTML = html;
  compareModal.classList.add('active');
  if (window.lucide) lucide.createIcons();
}

function closeCompareModal() {
  compareModal.classList.remove('active');
}

// --- Tool Detail Modal ---
function openDetailModal(toolId) {
  const tool = allTools.find(t => t.id === toolId);
  if (!tool) return;

  const isSaved = favorites.has(tool.id);

  let pricingBadgeClass = 'badge-freemium';
  if (tool.pricing === 'free') pricingBadgeClass = 'badge-free';
  if (tool.pricing === 'paid') pricingBadgeClass = 'badge-paid';
  if (tool.pricing === 'opensource') pricingBadgeClass = 'badge-opensource';

  let html = `
    <!-- Header -->
    <div class="flex items-start justify-between gap-4 mb-6">
      <div class="flex items-center space-x-4">
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr ${tool.iconBg} flex items-center justify-center text-white font-extrabold text-2xl shadow-xl">
          ${tool.iconLetter}
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-2xl font-extrabold text-white">${tool.name}</h2>
            ${tool.verified ? '<i data-lucide="badge-check" class="w-5 h-5 text-cyan-400"></i>' : ''}
            <span class="px-2.5 py-1 text-xs font-bold rounded-lg ${pricingBadgeClass} uppercase">
              ${tool.pricing}
            </span>
          </div>
          <div class="text-sm text-slate-400 mt-0.5">Created by <span class="text-slate-200 font-medium">${tool.creator}</span></div>
        </div>
      </div>
    </div>

    <!-- Rating & Pricing Details -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white/5 border border-white/10 mb-6">
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
          <i data-lucide="star" class="w-5 h-5 fill-amber-400"></i>
        </div>
        <div>
          <div class="text-sm font-bold text-white">${tool.rating} / 5.0 Rating</div>
          <div class="text-xs text-slate-400">Based on ${tool.reviews.toLocaleString()} community reviews</div>
        </div>
      </div>
      <div class="flex items-center space-x-3">
        <div class="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
          <i data-lucide="tag" class="w-5 h-5"></i>
        </div>
        <div>
          <div class="text-sm font-bold text-white">Pricing Model</div>
          <div class="text-xs text-slate-400">${tool.priceDetails || 'See official site for details'}</div>
        </div>
      </div>
    </div>

    <!-- Overview -->
    <div class="mb-6">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Overview</h3>
      <p class="text-slate-300 text-sm leading-relaxed">${tool.description}</p>
    </div>

    <!-- Key Features List -->
    <div class="mb-6">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Key Features & Capabilities</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        ${tool.features.map(f => `
          <div class="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/5 border border-white/5 text-xs text-slate-200">
            <i data-lucide="check-circle" class="w-4 h-4 text-emerald-400 shrink-0 mt-0.5"></i>
            <span>${f}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Pros & Cons Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
      <!-- Pros -->
      <div class="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/20">
        <div class="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-wider mb-2">
          <i data-lucide="thumbs-up" class="w-4 h-4"></i> What Users Love
        </div>
        <ul class="space-y-1.5 text-xs text-slate-300">
          ${tool.pros ? tool.pros.map(p => `<li>• ${p}</li>`).join('') : '<li>• High quality and reliable outputs</li>'}
        </ul>
      </div>

      <!-- Cons -->
      <div class="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/20">
        <div class="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-wider mb-2">
          <i data-lucide="alert-circle" class="w-4 h-4"></i> Considerations
        </div>
        <ul class="space-y-1.5 text-xs text-slate-300">
          ${tool.cons ? tool.cons.map(c => `<li>• ${c}</li>`).join('') : '<li>• Subscription required for advanced features</li>'}
        </ul>
      </div>
    </div>

    <!-- Best For -->
    <div class="p-4 rounded-2xl bg-brand-950/30 border border-brand-500/30 mb-8 flex items-start gap-3">
      <i data-lucide="zap" class="w-5 h-5 text-brand-400 shrink-0 mt-0.5"></i>
      <div>
        <div class="text-xs font-bold uppercase tracking-wider text-brand-300">Best Recommended For</div>
        <div class="text-xs text-slate-300 mt-1">${tool.bestFor || 'General artificial intelligence workflows.'}</div>
      </div>
    </div>

    <!-- Action Buttons -->
    <div class="flex items-center justify-between pt-4 border-t border-white/10">
      <div class="flex items-center gap-2">
        <button onclick="toggleFavorite('${tool.id}')" class="px-4 py-2.5 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-2">
          <i data-lucide="bookmark" class="w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}"></i>
          <span>${isSaved ? 'Saved' : 'Save to Favorites'}</span>
        </button>
        <button onclick="toggleCompare('${tool.id}')" class="px-4 py-2.5 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-2">
          <i data-lucide="git-compare" class="w-4 h-4"></i>
          <span>Compare</span>
        </button>
      </div>

      <a href="${tool.url}" target="_blank" rel="noopener noreferrer" class="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-brand-600/30">
        <span>Visit Official Website</span>
        <i data-lucide="external-link" class="w-4 h-4"></i>
      </a>
    </div>
  `;

  detailModalBody.innerHTML = html;
  toolDetailModal.classList.add('active');
  if (window.lucide) lucide.createIcons();
}

function closeDetailModal() {
  toolDetailModal.classList.remove('active');
}

// --- Submit Tool Modal ---
function openSubmitModal() {
  submitModal.classList.add('active');
}

function closeSubmitModal() {
  submitModal.classList.remove('active');
}

function handleToolSubmit(event) {
  event.preventDefault();

  const name = document.getElementById('submit-name').value.trim();
  const category = document.getElementById('submit-category').value;
  const pricing = document.getElementById('submit-pricing').value;
  const url = document.getElementById('submit-url').value.trim();
  const tagline = document.getElementById('submit-tagline').value.trim();
  const featuresRaw = document.getElementById('submit-features').value.trim();
  const desc = document.getElementById('submit-desc').value.trim();

  const features = featuresRaw ? featuresRaw.split(',').map(f => f.trim()) : ["AI Powered", "Modern UI", "Cloud Hosted"];
  const newId = 'custom-' + Date.now();

  const newTool = {
    id: newId,
    name: name,
    creator: "Community Member",
    category: category,
    pricing: pricing,
    priceDetails: pricing === 'free' ? 'Completely Free' : (pricing === 'opensource' ? 'Open Source Weights' : 'Freemium / Paid Tier'),
    rating: 5.0,
    reviews: 1,
    featured: false,
    trending: true,
    verified: false,
    badge: "New Addition",
    iconBg: "from-cyan-600 to-indigo-800",
    iconLetter: name.substring(0, 2).toUpperCase(),
    url: url,
    tagline: tagline,
    description: desc || tagline,
    tags: ["New", category.toUpperCase(), pricing.toUpperCase()],
    features: features,
    pros: ["Newly submitted tool", "Fast modern workflow"],
    cons: ["Under community review"],
    bestFor: "Early adopters and community testing."
  };

  // Add to state and persistence
  allTools.unshift(newTool);
  const userTools = JSON.parse(localStorage.getItem('nexus_custom_tools') || '[]');
  userTools.unshift(newTool);
  localStorage.setItem('nexus_custom_tools', JSON.stringify(userTools));

  closeSubmitModal();
  document.getElementById('submit-tool-form').reset();
  renderCategoryPills();
  renderTools();
  showToast(`"${name}" submitted and added to directory!`, 'success');
  
  // Highlight new tool
  openDetailModal(newId);
}

// --- Interactive AI Finder Quiz Modal ---
let quizStep = 1;
let quizAnswers = {
  goal: '',
  budget: '',
  skill: ''
};

function openQuizModal() {
  quizStep = 1;
  quizAnswers = { goal: '', budget: '', skill: '' };
  renderQuizStep();
  quizModal.classList.add('active');
}

function closeQuizModal() {
  quizModal.classList.remove('active');
}

function renderQuizStep() {
  if (quizStep === 1) {
    quizContainer.innerHTML = `
      <div class="mb-6">
        <span class="text-xs font-bold text-brand-400 uppercase tracking-wider">Step 1 of 3</span>
        <h3 class="text-2xl font-bold text-white mt-1">What is your primary project goal?</h3>
        <p class="text-xs text-slate-400 mt-1">Select what you want to achieve today</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        <button onclick="selectQuizAnswer('goal', 'coding')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">💻</div>
          <div class="font-bold text-white text-sm">Code Software & Apps</div>
          <div class="text-xs text-slate-400 mt-0.5">Write frontend/backend, refactor, IDEs</div>
        </button>

        <button onclick="selectQuizAnswer('goal', 'image')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">🎨</div>
          <div class="font-bold text-white text-sm">Generate Images & Art</div>
          <div class="text-xs text-slate-400 mt-0.5">Photorealism, vector graphics, logos</div>
        </button>

        <button onclick="selectQuizAnswer('goal', 'video')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">🎬</div>
          <div class="font-bold text-white text-sm">Create & Edit Videos</div>
          <div class="text-xs text-slate-400 mt-0.5">Avatars, cinematic video, text edits</div>
        </button>

        <button onclick="selectQuizAnswer('goal', 'audio')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">🎙️</div>
          <div class="font-bold text-white text-sm">Voice, Music & Sound</div>
          <div class="text-xs text-slate-400 mt-0.5">Voice cloning, music creation, TTS</div>
        </button>

        <button onclick="selectQuizAnswer('goal', 'productivity')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">⚡</div>
          <div class="font-bold text-white text-sm">Productivity & Notes</div>
          <div class="text-xs text-slate-400 mt-0.5">Meetings, presentations, databases</div>
        </button>

        <button onclick="selectQuizAnswer('goal', 'chatbots')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="text-xl mb-1">🧠</div>
          <div class="font-bold text-white text-sm">Research & Deep Thinking</div>
          <div class="text-xs text-slate-400 mt-0.5">Complex reasoning, science papers, LLMs</div>
        </button>
      </div>
    `;
  } else if (quizStep === 2) {
    quizContainer.innerHTML = `
      <div class="mb-6">
        <span class="text-xs font-bold text-brand-400 uppercase tracking-wider">Step 2 of 3</span>
        <h3 class="text-2xl font-bold text-white mt-1">What is your budget preference?</h3>
        <p class="text-xs text-slate-400 mt-1">Select your pricing comfort level</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        <button onclick="selectQuizAnswer('budget', 'free')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="font-bold text-emerald-400 text-sm mb-1">100% Free / Open Source</div>
          <div class="text-xs text-slate-400">Zero subscription fees, local weights or free limits</div>
        </button>

        <button onclick="selectQuizAnswer('budget', 'freemium')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="font-bold text-brand-400 text-sm mb-1">Freemium Tier</div>
          <div class="text-xs text-slate-400">Generous free usage, optional upgrade if I love it</div>
        </button>

        <button onclick="selectQuizAnswer('budget', 'any')" class="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 hover:border-brand-500 text-left transition-all">
          <div class="font-bold text-amber-400 text-sm mb-1">Quality First (Any Price)</div>
          <div class="text-xs text-slate-400">Best results matter most, happy to pay for pro power</div>
        </button>
      </div>
    `;
  } else if (quizStep === 3) {
    // Show personalized results
    const matches = allTools.filter(t => {
      if (quizAnswers.goal && t.category !== quizAnswers.goal) return false;
      if (quizAnswers.budget === 'free' && t.pricing !== 'free' && t.pricing !== 'opensource') return false;
      if (quizAnswers.budget === 'freemium' && t.pricing === 'paid') return false;
      return true;
    }).slice(0, 3);

    const fallbackMatches = matches.length > 0 ? matches : allTools.filter(t => t.category === quizAnswers.goal).slice(0, 3);

    quizContainer.innerHTML = `
      <div class="text-center mb-8">
        <div class="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-brand-600 to-cyan-400 flex items-center justify-center text-white shadow-lg">
          <i data-lucide="sparkles" class="w-7 h-7"></i>
        </div>
        <h3 class="text-2xl font-extrabold text-white">Your Perfect AI Match</h3>
        <p class="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Based on your goals and preferences, these are your top recommended tools:</p>
      </div>

      <div class="space-y-4 mb-6">
        ${fallbackMatches.map(t => `
          <div class="glass-panel p-4 rounded-2xl border border-brand-500/30 flex items-center justify-between gap-4 bg-[#0d1322]">
            <div class="flex items-center space-x-3">
              <div class="w-12 h-12 rounded-xl bg-gradient-to-tr ${t.iconBg} flex items-center justify-center text-white font-extrabold text-base">
                ${t.iconLetter}
              </div>
              <div>
                <div class="flex items-center gap-2">
                  <h4 class="font-bold text-white text-base">${t.name}</h4>
                  <span class="px-2 py-0.5 text-[10px] font-bold rounded bg-brand-500/20 text-brand-300 uppercase">${t.pricing}</span>
                </div>
                <p class="text-xs text-slate-300 mt-0.5 line-clamp-1">${t.tagline}</p>
              </div>
            </div>
            <button onclick="closeQuizModal(); openDetailModal('${t.id}')" class="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shrink-0 shadow-md">
              View Tool
            </button>
          </div>
        `).join('')}
      </div>

      <div class="flex items-center justify-between pt-4 border-t border-white/10">
        <button onclick="openQuizModal()" class="text-xs text-slate-400 hover:text-white font-medium">
          Restart Quiz
        </button>
        <button onclick="closeQuizModal()" class="px-5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold">
          Close & Browse All
        </button>
      </div>
    `;
  }

  if (window.lucide) lucide.createIcons();
}

function selectQuizAnswer(key, value) {
  quizAnswers[key] = value;
  quizStep++;
  renderQuizStep();
}

// --- Close All Modals Helper ---
function closeAllModals() {
  closeDetailModal();
  closeCompareModal();
  closeSubmitModal();
  closeQuizModal();
}

// Close modals when clicking backdrop
[toolDetailModal, compareModal, submitModal, quizModal].forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      modal.classList.remove('active');
    }
  });
});

// --- Toast Notifications ---
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  
  let bgClass = 'bg-[#121826] border-brand-500/40 text-white';
  let iconName = 'info';

  if (type === 'success') {
    bgClass = 'bg-[#0f1f18] border-emerald-500/50 text-emerald-200';
    iconName = 'check-circle-2';
  } else if (type === 'warning') {
    bgClass = 'bg-[#261e10] border-amber-500/50 text-amber-200';
    iconName = 'alert-triangle';
  }

  toast.className = `toast px-4 py-3 rounded-2xl border shadow-2xl flex items-center gap-2.5 text-xs font-semibold backdrop-blur-xl ${bgClass}`;
  toast.innerHTML = `
    <i data-lucide="${iconName}" class="w-4 h-4 shrink-0"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  if (window.lucide) lucide.createIcons();

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// --- Newsletter Subscription Mock ---
function handleNewsletterSubmit(event) {
  event.preventDefault();
  showToast('Subscribed! You will receive the weekly top 5 AI digest.', 'success');
  event.target.reset();
}
