/* Main site script (modular). Handles partial injection, UI behaviors, lazy loading, reveal-on-scroll,
   and delegates ZIP export initialization to /assets/js/zip-export.js when requested. */

const partials = [
  '/partials/header.html',
  '/partials/hero.html',
  '/partials/produtos.html',
  '/partials/sobre.html',
  '/partials/localizacao.html',
  '/partials/footer.html'
];

// FALLBACK content preserved from original app.js for offline/file:// environments
const FALLBACK = {
  '/partials/header.html': `<header class="sticky top-0 z-40 backdrop-blur bg-black/50">
  <div class="max-w-[1400px] mx-auto px-6 md:px-8 lg:px-12 py-4 flex items-center justify-between">
    <a href="#" class="flex items-center gap-3">
      <span class="text-primary font-playfair text-2xl md:text-3xl font-bold">Maria Bunita</span>
      <span class="text-xs text-pink-200 hidden md:inline-block">Unhas de Cristal</span>
    </a>

    <nav class="hidden md:flex items-center gap-6 text-sm font-medium">
      <a href="#home" class="hover:underline">Home</a>
      <a href="#produtos" class="hover:underline">Produtos</a>
      <a href="#sobre" class="hover:underline">Sobre</a>
      <a href="#localizacao" class="hover:underline">Contato</a>
    </nav>

    <!-- Mobile hamburger -->
    <div class="md:hidden">
      <button id="btnHamb" aria-label="Abrir menu" class="p-2 rounded-md border border-transparent hover:border-primary/40">
        <svg width="24" height="24" fill="none" stroke="currentColor" class="text-white"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
    </div>
  </div>

  <!-- Mobile menu -->
  <div id="mobileMenu" class="md:hidden hidden bg-black/80">
    <div class="px-6 py-4 flex flex-col gap-3">
      <a href="#home" class="py-2">Home</a>
      <a href="#produtos" class="py-2">Produtos</a>
      <a href="#sobre" class="py-2">Sobre</a>
      <a href="#localizacao" class="py-2">Contato</a>
    </div>
  </div>
</header>`,
  // (other partial fallbacks omitted for brevity in this file but kept at build time if needed)
};

// Inject partials (uses FALLBACK on fetch failure)
async function loadPartials(){
  await Promise.all(partials.map(async (path) => {
    const containers = Array.from(document.querySelectorAll(`[data-include="${path}"]`));
    if(containers.length === 0) return;
    try{
      const res = await fetch(path);
      if(res.ok){
        const html = await res.text();
        containers.forEach(el => el.innerHTML = html);
        return;
      }
      console.warn('Partial fetch returned non-ok:', path, res.status);
    }catch(err){
      console.warn('Partial fetch error, using fallback for', path, err);
    }
    if(FALLBACK[path]){
      containers.forEach(el => el.innerHTML = FALLBACK[path]);
    }
  }));
}

// Initialize interactive behaviors after partials are present
function initUI(){
  // Mobile menu toggle
  const btn = document.getElementById('btnHamb');
  const mobileMenu = document.getElementById('mobileMenu');
  btn?.addEventListener('click', ()=> mobileMenu?.classList.toggle('hidden'));

  // Smooth internal links - sticky header offset
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    a.addEventListener('click', (e)=>{
      const targetId = a.getAttribute('href').slice(1);
      if(!targetId) return;
      e.preventDefault();
      const el = document.getElementById(targetId);
      if(!el) return;
      const headerOffset = 80;
      const rect = el.getBoundingClientRect();
      const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
      const targetPos = rect.top + scrollTop - headerOffset;
      window.scrollTo({ top: targetPos, behavior: 'smooth' });
      if(mobileMenu && !mobileMenu.classList.contains('hidden')) mobileMenu.classList.add('hidden');
    });
  });

  // Reveal on scroll
  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('show');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: 0.12});
  document.querySelectorAll('.reveal').forEach((el)=>observer.observe(el));

  // Lazy load images
  const initLazy = ()=>{
    const lazyImages = document.querySelectorAll('img.lazy');
    const imgObserver = new IntersectionObserver((entries, obs)=>{
      entries.forEach(entry=>{
        if(entry.isIntersecting){
          const img = entry.target;
          const src = img.getAttribute('data-src');
          if(src){ img.src = src; img.removeAttribute('data-src'); }
          img.classList.remove('lazy');
          obs.unobserve(img);
        }
      });
    }, {rootMargin: "200px"});
    lazyImages.forEach(i=>imgObserver.observe(i));
  };
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', initLazy);
  }else{
    initLazy();
  }

  // Keyboard focus visible
  document.addEventListener('keyup', (e)=>{
    if(e.key === 'Tab') document.body.classList.add('user-is-tabbing');
  });

  // "Como chegar" button
  const btnDirections = document.getElementById('btn-directions');
  if(btnDirections){
    const addressQuery = encodeURIComponent('Rua Jean Emile Favre, 116 G, Ipsep, Recife, PE, 51190-450');
    btnDirections.addEventListener('click', ()=>{
      const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${addressQuery}&travelmode=driving`;
      window.open(mapsUrl, '_blank');
    });
  }

  // Responsive iframe zoom
  const gIframe = document.getElementById('gmaps-iframe');
  if(gIframe){
    const setIframeSrc = ()=>{
      const base = 'https://maps.google.com/maps?q=Maria%20Bunita%20Unhas%20Recife%20Rua%20Jean%20Emile%20Favre%20116%20G%20Ipsep%20Recife%20PE%2051190-450&output=embed';
      const zoom = window.innerWidth > 768 ? '&z=17' : '&z=16';
      gIframe.src = base + zoom;
    };
    setIframeSrc();
    window.addEventListener('resize', setIframeSrc);
  }

  // Product cards open WhatsApp with a dynamic message
  document.querySelectorAll('.card-glass[data-product]').forEach(card=>{
    card.addEventListener('click', (e)=>{
      const product = card.getAttribute('data-product') || 'produto';
      const message = `Oi, vim pelo site e queria saber sobre ${product}`;
      const url = `https://wa.me/5581996431021?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');
    });
    // make keyboard accessible
    card.setAttribute('tabindex','0');
    card.addEventListener('keydown', (e)=>{
      if(e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
  });


}

// Boot
(async function boot(){
  await loadPartials();
  initUI();
})();