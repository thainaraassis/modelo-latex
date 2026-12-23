/* Modos de visualização e conferência dos slides.
   ?so=<id>    mostra só um slide, sem margens (para capturas)
   ?pdf        sem ajuste de zoom (para impressão)
   ?conferir   mede transbordo e letra mínima e grava o resultado em <pre id="conferencia"> */
(function () {
  const p = new URLSearchParams(location.search);
  const so = p.get('so');

  if (so) {
    document.body.classList.add('unico');
    const alvo = document.getElementById(so);
    if (alvo) alvo.classList.add('alvo');
  } else if (!p.has('pdf') && !p.has('conferir')) {
    const ajustar = () => { document.body.style.zoom = Math.min(1, innerWidth / 2000); };
    ajustar();
    addEventListener('resize', ajustar);
  }

  if (!p.has('conferir')) return;

  const PISO = 24, PISO_MENOR = 20;
  const MENOR = '.rotulo, .nota, .mini-arquitetura, .apoio table, .apoio .matriz, .apoio .grafico, .apoio figcaption, .apoio small, sup.ref, .tecs b, .passo-tela, .proc small, .kappa sub, .kappa .escala-nome, .kappa .faixa span, .capa .repo b';
  const CAIXAS = '.passo, .etapa, .caixa, td, th';

  function descrever(el) {
    const c = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '';
    const t = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return el.tagName.toLowerCase() + c + (t ? ' «' + t + '»' : '');
  }

  function escalaSvg(el) {
    const svg = el.ownerSVGElement;
    if (!svg || !svg.viewBox || !svg.viewBox.baseVal || !svg.viewBox.baseVal.width) return 1;
    return svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
  }

  function medir() {
    const transbordo = [], letra = [];
    document.querySelectorAll('section.slide').forEach(slide => {
      const q = slide.getBoundingClientRect();
      slide.querySelectorAll('*').forEach(el => {
        if (el.closest('defs, symbol') || el.hasAttribute('data-sangra')) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) return;
        if (r.left < q.left - 1 || r.top < q.top - 1 || r.right > q.right + 1 || r.bottom > q.bottom + 1) {
          transbordo.push(slide.id + ': sai do quadro: ' + descrever(el));
        }
        if (!slide.classList.contains('capa') && r.bottom > q.bottom - 88 && (el.textContent || '').trim() && !el.children.length) {
          transbordo.push(slide.id + ': invade a faixa dos logos do rodapé: ' + descrever(el));
        }
        if (el.ownerSVGElement && el.tagName.toLowerCase() === 'text') {
          const g = el.ownerSVGElement.getBoundingClientRect();
          if (r.left < g.left - 1 || r.top < g.top - 1 || r.right > g.right + 1 || r.bottom > g.bottom + 1) {
            transbordo.push(slide.id + ': texto cortado pelo desenho: ' + descrever(el));
          }
        }
        if (el.matches(CAIXAS) && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) {
          transbordo.push(slide.id + ': conteúdo maior que a caixa: ' + descrever(el));
        }
      });
      const andar = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      const vistos = new Set();
      for (let n = andar.nextNode(); n; n = andar.nextNode()) {
        if (!n.nodeValue.trim()) continue;
        const el = n.parentElement;
        if (!el || vistos.has(el) || el.closest('defs, symbol, title, desc')) continue;
        vistos.add(el);
        const px = parseFloat(getComputedStyle(el).fontSize) * escalaSvg(el);
        const piso = el.closest(MENOR) ? PISO_MENOR : PISO;
        if (px < piso - 0.05) {
          letra.push(slide.id + ': ' + px.toFixed(1) + ' px (mínimo ' + piso + '): ' + descrever(el));
        }
      }
    });
    const pre = document.createElement('pre');
    pre.id = 'conferencia';
    pre.hidden = true;
    pre.textContent = JSON.stringify({ transbordo, letra });
    document.body.appendChild(pre);
  }

  const pronto = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  pronto.then(() => {
    if (document.readyState === 'complete') medir();
    else addEventListener('load', medir);
  });
})();
