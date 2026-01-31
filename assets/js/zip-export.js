/* ZIP export module extracted from original assets/app.js
   Exports initZip(downloadBtn) which performs the packaging and download. */

export async function initZip(downloadBtn){
  if(!downloadBtn) return;
  downloadBtn.disabled = true;

  // dynamic import of JSZip
  const { default: JSZip } = await import('https://esm.sh/jszip@3.10.1');

  const zip = new JSZip();
  const toAdd = new Map();

  // Gather same-origin assets used on the page
  const selectors = [
    'link[rel="stylesheet"][href]',
    'script[src]',
    'img[src]',
    'img[data-src]',
    'iframe[src]',
    'a[href^="/"]'
  ];
  document.querySelectorAll(selectors.join(',')).forEach(el=>{
    const attr = el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('data-src');
    if(attr){
      try{
        const u = new URL(attr, location.href);
        if(u.origin === location.origin){
          const path = u.pathname + (u.search || '');
          toAdd.set(path, u.href);
        }
      }catch(e){}
    }
  });

  // Ensure core files are included
  const explicitFiles = [
    '/index.html',
    '/assets/styles.css',
    '/assets/app.js',
    '/partials/header.html',
    '/partials/hero.html',
    '/partials/produtos.html',
    '/partials/sobre.html',
    '/partials/localizacao.html',
    '/partials/footer.html',
    '/ChatGPT Image 31 de jan. de 2026, 13_25_43.png',
    '/323313314_1263115374235609_4388108159567751570_n (1).jpg',
    '/43bcd2dca009c70e8699af009a724e66.jpg',
    '/Gemini_Generated_Image_5djh7n5djh7n5djh (1) - Editado.png'
  ];
  explicitFiles.forEach(p => toAdd.set(p, new URL(p, location.href).href));

  const entries = Array.from(toAdd.entries());
  for(const [path, href] of entries){
    try{
      const res = await fetch(href);
      if(!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if(contentType.includes('text') || contentType.includes('json') || contentType.includes('javascript') || contentType.includes('css') || contentType.includes('html')){
        const txt = await res.text();
        zip.file(path.replace(/^\//,''), txt);
      }else{
        const buf = await res.arrayBuffer();
        zip.file(path.replace(/^\//,''), buf);
      }
    }catch(err){
      console.warn('skip', href, err);
    }
  }

  try{
    const blob = await zip.generateAsync({type:'blob'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'mariabunita-site.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(a.href);
  }catch(e){
    alert('Erro ao gerar ZIP: ' + (e.message || e));
  }finally{
    downloadBtn.disabled = false;
  }
}