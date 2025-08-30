// Lightweight form -> JSON preview + card UI binding with Mustache.js templating
const fields = [
  'title','author','source','date','image','excerpt','content','tags','category','readTime','published'
];

const form = document.getElementById('articleForm');
const jsonPreview = document.getElementById('jsonPreview');
const cardContainer = document.getElementById('cardContainer');

const themeButtons = document.querySelectorAll('.theme-btn');
const mobileThemeButtons = document.querySelectorAll('.mobile-theme-btn');
const accentColorPicker = document.getElementById('accentColorPicker');
const mobileAccentColorPicker = document.getElementById('mobileAccentColorPicker');
const copyBtn = document.getElementById('copyJson');
const downloadBtn = document.getElementById('downloadJson');
const mobileCopyBtn = document.getElementById('mobileCopyJson');
const mobileDownloadBtn = document.getElementById('mobileDownloadJson');
const hamburgerMenu = document.getElementById('hamburgerMenu');
const mobileMenu = document.getElementById('mobileMenu');

// Get Mustache template
const cardTemplate = document.getElementById('cardTemplate').innerHTML;

function readForm(){
  const data = {};
  for(const name of fields){
    const el = document.getElementById(name);
    if(!el) continue;
    if(el.type === 'checkbox') data[name] = el.checked;
    else data[name] = el.value || null;
  }
  // Normalize tags -> array
  if(data.tags){
    data.tags = data.tags.split(',').map(s=>s.trim()).filter(Boolean);
  } else data.tags = [];
  // readTime to number when present
  if(data.readTime) data.readTime = Number(data.readTime);
  // date -> ISO or null
  if(data.date) data.date = new Date(data.date).toISOString();
  return data;
}

function updateJson(){
  const data = readForm();
  jsonPreview.textContent = JSON.stringify(data, null, 2);
}

function updateCard(){
  const data = readForm();
  
  // Parse date for card display
  let dateDay = '12';
  let dateMonth = 'Aug';
  let dateYear = '2024';
  
  if (data.date) {
    const date = new Date(data.date);
    dateDay = date.getDate().toString();
    dateMonth = date.toLocaleDateString('en-US', { month: 'short' });
    dateYear = date.getFullYear().toString();
  }
  
  // Prepare data for Mustache template
  const templateData = {
    title: data.title || '(Title will appear here)',
    author: data.author || '—',
    dateDay: dateDay,
    dateMonth: dateMonth,
    dateYear: dateYear,
    source: data.source || '—',
    excerpt: data.excerpt || 'Summary will appear here.',
    category: data.category || null,
    readTime: data.readTime || null,
    image: data.image && data.image.trim() ? data.image : null,
    tags: data.tags || []
  };
  
  // Build card HTML manually (no templating dependency)
  const buildCardHtml = (tpl) => {
    // helper to escape HTML in text fields
    const esc = s => (s === null || s === undefined) ? '' : String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
    const imageHtml = templateData.image ? `<div class="image-wrap"><img src="${esc(templateData.image)}" alt="${esc(templateData.title)}" /></div>` : '';
    return `
      <div class="row">
        <div class="example-1 card">
          <div class="wrapper" style="background-image: ${templateData.image ? `url('${esc(templateData.image)}')` : 'none'};">
            ${imageHtml}
            <div class="date">
              <span class="day">${esc(templateData.dateDay)}</span>
              <span class="month">${esc(templateData.dateMonth)}</span>
              <span class="year">${esc(templateData.dateYear)}</span>
            </div>
            <div class="data">
              <div class="content">
                <span class="author">${esc(templateData.author)}</span>
                <h1 class="title"><a href="#">${esc(templateData.title)}</a></h1>
                <p class="text">${esc(templateData.excerpt)}</p>
                <label for="show-menu" class="menu-button"><span></span></label>
              </div>
              <input type="checkbox" id="show-menu" />
              <ul class="menu-content">
                <li><a href="#" class="fa fa-bookmark-o"></a></li>
                <li><a href="#" class="fa fa-heart-o"><span>47</span></a></li>
                <li><a href="#" class="fa fa-comment-o"><span>8</span></a></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  cardContainer.innerHTML = buildCardHtml(templateData);
  // Ensure images load reliably; show placeholder on error
  const imgs = cardContainer.querySelectorAll('img');
  imgs.forEach(img => {
    try{ img.crossOrigin = 'anonymous'; }catch(e){}
    img.style.opacity = '0';
    img.style.transition = 'opacity 220ms ease';
    img.onload = () => {
      img.style.opacity = '1';
      // dynamic sizing: set parent .wrapper height to preserve aspect ratio
      try{
        const wrapper = img.closest('.wrapper');
        if(wrapper && img.naturalWidth && img.naturalHeight){
          const ratio = img.naturalHeight / img.naturalWidth;
          const targetWidth = wrapper.clientWidth || wrapper.offsetWidth || wrapper.getBoundingClientRect().width;
          const newHeight = Math.max(80, Math.round(targetWidth * ratio));
          wrapper.style.height = newHeight + 'px';
        }
      }catch(e){}
    };
    img.onerror = () => {
      console.warn('Image failed to load for preview, replacing with placeholder:', img.src);
      // If the URL uses an unknown scheme (like brave:), log an extra hint
      try{
        const urlProto = new URL(img.src).protocol;
        if(!['http:','https:','data:','blob:'].includes(urlProto)){
          console.warn('Image URL has unsupported scheme for fetch:', urlProto);
        }
      }catch(e){}
      const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='600'><rect width='100%' height='100%' fill='%23e2e8f0'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23626b76' font-family='Arial' font-size='28'>Image not available</text></svg>`;
      img.src = 'data:image/svg+xml;utf8,' + svg;
      img.style.opacity = '1';
    };
    if (img.complete && img.naturalWidth !== 0) img.style.opacity = '1';
  });

  // Recompute wrapper heights on window resize to maintain aspect
  const recomputeWrappers = () => {
    const wrappers = cardContainer.querySelectorAll('.wrapper');
    wrappers.forEach(wrap => {
      const img = wrap.querySelector('img');
      if(img && img.naturalWidth && img.naturalHeight){
        const ratio = img.naturalHeight / img.naturalWidth;
        const targetWidth = wrap.clientWidth || wrap.getBoundingClientRect().width;
        const newHeight = Math.max(80, Math.round(targetWidth * ratio));
        wrap.style.height = newHeight + 'px';
      } else {
        // fallback height when no image
        wrap.style.height = '';
      }
    });
  };
  window.addEventListener('resize', recomputeWrappers);
}

// wire inputs
for(const name of fields){
  const el = document.getElementById(name);
  if(!el) continue;
  el.addEventListener('input', ()=>{ updateJson(); updateCard(); });
  if(el.type === 'checkbox') el.addEventListener('change', ()=>{ updateJson(); updateCard(); });
}

// theme & accent
function applyTheme(theme){
  document.body.classList.remove('light', 'dark', 'pixel');
  document.body.classList.add(theme);
  
  // Update active button state for desktop
  themeButtons.forEach(btn => {
    btn.classList.remove('active');
    if(btn.dataset.theme === theme) {
      btn.classList.add('active');
    }
  });
  
  // Update active button state for mobile
  mobileThemeButtons.forEach(btn => {
    btn.classList.remove('active');
    if(btn.dataset.theme === theme) {
      btn.classList.add('active');
    }
  });
  
  // Add pixel theme specific behaviors
  if(theme === 'pixel') {
    document.body.style.fontFamily = 'Courier New, monospace';
    // Add pixel animation effects
    addPixelEffects();
  } else {
    document.body.style.fontFamily = '';
    removePixelEffects();
  }
}

function applyAccent(color){
  document.body.style.setProperty('--accent', color);
  document.body.setAttribute('data-accent', color);
  accentColorPicker.value = color;
  mobileAccentColorPicker.value = color;
  
  // Update color preview background for desktop
  const colorPreview = document.querySelector('.color-preview');
  if(colorPreview) {
    colorPreview.style.background = color;
  }
  
  // Update color preview background for mobile
  const mobileColorPreview = document.querySelector('.mobile-color-preview');
  if(mobileColorPreview) {
    mobileColorPreview.style.background = color;
  }
}

// Pixel theme effects
function addPixelEffects() {
  // Add glitch effect to buttons
  const buttons = document.querySelectorAll('.btn');
  buttons.forEach(btn => {
    btn.addEventListener('mouseenter', () => {
      btn.style.textShadow = '0 0 10px var(--accent)';
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.textShadow = '';
    });
  });
  
  // Add scanline effect
  const scanline = document.createElement('div');
  scanline.className = 'scanline';
  scanline.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 2px;
    background: var(--accent);
    opacity: 0.3;
    pointer-events: none;
    z-index: 9999;
    animation: scanline 2s linear infinite;
  `;
  document.body.appendChild(scanline);
  
  // Add scanline animation
  const style = document.createElement('style');
  style.textContent = `
    @keyframes scanline {
      0% { transform: translateY(-100vh); }
      100% { transform: translateY(100vh); }
    }
  `;
  document.head.appendChild(style);
}

function removePixelEffects() {
  // Remove scanline
  const scanline = document.querySelector('.scanline');
  if(scanline) scanline.remove();
  
  // Remove text shadow effects
  const buttons = document.querySelectorAll('.btn');
  buttons.forEach(btn => {
    btn.style.textShadow = '';
  });
}

// Theme button event listeners
themeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const theme = btn.dataset.theme;
    applyTheme(theme);
    try{ localStorage.setItem('article_editor_theme', theme);}catch(e){}
  });
});

// Mobile theme button event listeners
mobileThemeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const theme = btn.dataset.theme;
    applyTheme(theme);
    try{ localStorage.setItem('article_editor_theme', theme);}catch(e){}
  });
});

// Color picker event listener
accentColorPicker.addEventListener('change', e => {
  applyAccent(e.target.value);
  try{ localStorage.setItem('article_editor_accent', e.target.value);}catch(e){}
});

// Mobile color picker event listener
mobileAccentColorPicker.addEventListener('change', e => {
  applyAccent(e.target.value);
  try{ localStorage.setItem('article_editor_accent', e.target.value);}catch(e){}
});

// Hamburger menu functionality
hamburgerMenu.addEventListener('click', () => {
  hamburgerMenu.classList.toggle('active');
  mobileMenu.classList.toggle('active');
});

// Close mobile menu when clicking outside
mobileMenu.addEventListener('click', (e) => {
  if (e.target === mobileMenu) {
    hamburgerMenu.classList.remove('active');
    mobileMenu.classList.remove('active');
  }
});

// Enhanced copy functionality with better feedback
copyBtn.addEventListener('click', async ()=>{
  try{
    await navigator.clipboard.writeText(jsonPreview.textContent);
    copyBtn.innerHTML = '<i class="fas fa-check"></i><span class="btn-text">Copied!</span>';
    copyBtn.classList.add('btn-success');
    setTimeout(()=> {
      copyBtn.innerHTML = '<i class="fas fa-copy"></i><span class="btn-text">Copy JSON</span>';
      copyBtn.classList.remove('btn-success');
    }, 2000);
  }catch(e){
    copyBtn.innerHTML = '<i class="fas fa-times"></i><span class="btn-text">Copy Failed</span>';
    copyBtn.classList.add('btn-error');
    setTimeout(()=> {
      copyBtn.innerHTML = '<i class="fas fa-copy"></i><span class="btn-text">Copy JSON</span>';
      copyBtn.classList.remove('btn-error');
    }, 2000);
  }
});

// Enhanced download functionality
downloadBtn.addEventListener('click', ()=>{
  const data = readForm();
  const fileName = (data.title || 'article').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const blob = new Blob([jsonPreview.textContent], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; 
  a.download = `${fileName}.json`;
  document.body.appendChild(a); 
  a.click(); 
  a.remove(); 
  URL.revokeObjectURL(url);
  
  // Show feedback
  downloadBtn.innerHTML = '<i class="fas fa-check"></i><span class="btn-text">Downloaded!</span>';
  setTimeout(()=> {
    downloadBtn.innerHTML = '<i class="fas fa-download"></i><span class="btn-text">Download</span>';
  }, 2000);
});

// Mobile copy functionality
mobileCopyBtn.addEventListener('click', async ()=>{
  try{
    await navigator.clipboard.writeText(jsonPreview.textContent);
    mobileCopyBtn.innerHTML = '<i class="fas fa-check"></i><span>Copied!</span>';
    mobileCopyBtn.classList.add('mobile-btn-success');
    setTimeout(()=> {
      mobileCopyBtn.innerHTML = '<i class="fas fa-copy"></i><span>Copy JSON</span>';
      mobileCopyBtn.classList.remove('mobile-btn-success');
    }, 2000);
  }catch(e){
    mobileCopyBtn.innerHTML = '<i class="fas fa-times"></i><span>Copy Failed</span>';
    mobileCopyBtn.classList.add('mobile-btn-error');
    setTimeout(()=> {
      mobileCopyBtn.innerHTML = '<i class="fas fa-copy"></i><span>Copy JSON</span>';
      mobileCopyBtn.classList.remove('mobile-btn-error');
    }, 2000);
  }
});

// Mobile download functionality
mobileDownloadBtn.addEventListener('click', ()=>{
  const data = readForm();
  const fileName = (data.title || 'article').replace(/[^a-z0-9]/gi, '_').toLowerCase();
  const blob = new Blob([jsonPreview.textContent], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; 
  a.download = `${fileName}.json`;
  document.body.appendChild(a); 
  a.click(); 
  a.remove(); 
  URL.revokeObjectURL(url);
  
  // Show feedback
  mobileDownloadBtn.innerHTML = '<i class="fas fa-check"></i><span>Downloaded!</span>';
  setTimeout(()=> {
    mobileDownloadBtn.innerHTML = '<i class="fas fa-download"></i><span>Download</span>';
  }, 2000);
});

// Responsive utilities
function handleResize() {
  const width = window.innerWidth;
  const container = document.querySelector('.container');
  
  // Adjust container max-width based on screen size
  if(width < 480) {
    container.style.maxWidth = '100%';
  } else if(width < 768) {
    container.style.maxWidth = '100%';
  } else if(width < 1024) {
    container.style.maxWidth = '100%';
  } else {
    container.style.maxWidth = '1400px';
  }
  
  // Handle button text visibility
  const btnTexts = document.querySelectorAll('.btn-text');
  btnTexts.forEach(text => {
    if(width < 480) {
      text.style.display = 'none';
    } else {
      text.style.display = 'inline';
    }
  });
}

// Initialize
function initialize() {
  // Restore saved preferences
  const savedTheme = (()=>{ try{ return localStorage.getItem('article_editor_theme'); }catch(e){ return null; }})();
  const savedAccent = (()=>{ try{ return localStorage.getItem('article_editor_accent'); }catch(e){ return null; }})();
  
  applyTheme(savedTheme || 'light');
  applyAccent(savedAccent || '#0ea5a4');
  
  // Initial updates
  updateJson();
  updateCard();
  
  // Handle responsive behavior
  handleResize();
  window.addEventListener('resize', handleResize);
  
  // Add smooth transitions for better UX
  const panels = document.querySelectorAll('.panel');
  panels.forEach((panel, index) => {
    panel.style.opacity = '0';
    panel.style.transform = 'translateY(20px)';
    setTimeout(() => {
      panel.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      panel.style.opacity = '1';
      panel.style.transform = 'translateY(0)';
    }, index * 100);
  });
}

// Enhanced example content loader
window.addEventListener('keydown', (e)=>{
  if(e.altKey && e.key.toLowerCase() === 'e'){
    // fill sample with more realistic content
    document.getElementById('title').value = 'Rising sea levels reshape coastal cities worldwide';
    document.getElementById('author').value = 'Dr. Sarah Chen';
    document.getElementById('source').value = 'Global Climate Report';
    document.getElementById('date').value = new Date().toISOString().slice(0,10);
    document.getElementById('excerpt').value = 'New research shows unprecedented changes in coastal infrastructure as cities adapt to climate change challenges.';
    document.getElementById('content').value = 'The comprehensive study analyzed data from over 200 coastal cities worldwide, revealing significant infrastructure adaptations in response to rising sea levels. Urban planners and environmental scientists collaborated to develop sustainable solutions for vulnerable communities.';
    document.getElementById('tags').value = 'climate,environment,urban-planning,research';
    document.getElementById('category').value = 'Environment';
    document.getElementById('readTime').value = '8';
    document.getElementById('image').value = '';
    document.getElementById('published').checked = true;
    updateJson(); 
    updateCard();
  }
});

// Add loading states and better error handling
function showLoading(element, text = 'Loading...') {
  const originalContent = element.innerHTML;
  element.innerHTML = `<i class="fas fa-spinner fa-spin"></i><span class="btn-text">${text}</span>`;
  element.disabled = true;
  return () => {
    element.innerHTML = originalContent;
    element.disabled = false;
  };
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initialize);
} else {
  initialize();
}
