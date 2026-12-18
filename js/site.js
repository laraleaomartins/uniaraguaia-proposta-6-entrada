/* Interações das páginas do site da UniAraguaia (a inicial e as internas).
   Cada bloco cuida de uma parte da tela. Os textos mostrados vêm do arquivo de recursos
   (Textos.resx), enviados pela página no bloco <script id="textos-script">. */

const buscar = (seletor, dentro = document) => dentro.querySelector(seletor);
const buscarTodos = (seletor, dentro = document) => [...dentro.querySelectorAll(seletor)];
const preferePoucoMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const jeitoDeRolar = () => {
  if (preferePoucoMovimento()) {
    return 'auto';
  }
  return 'smooth';
};
const formatar = (modelo, ...valores) => valores.reduce((texto, valor, posicao) => texto.replace(`{${posicao}}`, valor), modelo);
const semAcento = texto => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();


/* Faz a ação uma única vez para cada elemento, quando ele entra na tela. */
function quandoAparecer(elementos, acao, opcoes) {
  const observador = new IntersectionObserver(entradas => entradas.forEach(entrada => {
    if (!entrada.isIntersecting) {
      return;
    }
    observador.unobserve(entrada.target);
    acao(entrada.target);
  }), opcoes);
  elementos.forEach(elemento => observador.observe(elemento));
}

/* Motor comum dos carrosséis: anda de um em um, dá a volta no fim, passa sozinho a cada 6 segundos
   (menos para quem pediu pouco movimento) e avisa qual item está na vez. */

/* ---------- entradas suaves e números que contam ---------- */
function prepararAnimacoes() {
  quandoAparecer(buscarTodos('.a,.a-pop,.a-rev'), elemento => elemento.classList.add('vis'), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

  const contarAte = (elemento, fim) => {
    if (preferePoucoMovimento()) {
      elemento.textContent = fim;
      return;
    }
    let inicio = 0;
    if (fim > 1000) {
      inicio = fim - 40;
    }
    const comeco = performance.now();
    const passo = agora => {
      const progresso = Math.min(1, (agora - comeco) / 1100);
      elemento.textContent = Math.round(inicio + (fim - inicio) * (1 - Math.pow(1 - progresso, 3)));
      if (progresso < 1) {
        requestAnimationFrame(passo);
      }
    };
    requestAnimationFrame(passo);
  };
  const numerosDoCartao = buscarTodos('[data-n9]').filter(elemento => Number(elemento.dataset.n9) < 1000);
  numerosDoCartao.forEach(elemento => { elemento.textContent = '0'; });
  quandoAparecer(
    [...buscarTodos('[data-num]'), ...numerosDoCartao],
    elemento => contarAte(elemento, Number(elemento.dataset.num ?? elemento.dataset.n9)),
    { threshold: 0.6 });
}

/* ---------- título do topo entra palavra por palavra ---------- */
function prepararTituloPorPalavras() {
  if (preferePoucoMovimento()) {
    return;
  }
  buscarTodos('.heroi h1,.pi-heroi h1').forEach(titulo => {
    titulo.setAttribute('aria-label', titulo.textContent.trim());
    const pedacosDeTexto = [];
    const caminhante = document.createTreeWalker(titulo, NodeFilter.SHOW_TEXT);
    while (caminhante.nextNode()) {
      pedacosDeTexto.push(caminhante.currentNode);
    }
    let posicao = 0;
    pedacosDeTexto.forEach(pedaco => {
      const novo = document.createDocumentFragment();
      pedaco.textContent.split(/(\s+)/).forEach(parte => {
        if (!parte) {
          return;
        }
        if (/^\s+$/.test(parte)) {
          novo.append(parte);
          return;
        }
        novo.append(criarPalavra(parte, posicao));
        posicao += 1;
      });
      pedaco.replaceWith(novo);
    });
    titulo.classList.add('h-split');
  });
}

function criarPalavra(texto, posicao) {
  const caixa = document.createElement('span');
  const palavra = document.createElement('span');
  caixa.className = 'w';
  caixa.setAttribute('aria-hidden', 'true');
  palavra.textContent = texto;
  palavra.style.setProperty('--i', posicao);
  caixa.append(palavra);
  return caixa;
}

/* ---------- cabeçalho ganha sombra quando a página rola ---------- */
function prepararSombraDoCabecalho() {
  const cabecalho = buscar('.cab');
  if (!cabecalho) {
    return;
  }
  /* Encolher o cabeçalho muda a altura da página e o navegador recua a rolagem;
     com um limite só, ele encolhia e crescia sem parar (tremia ao recarregar).
     Dois limites, com folga maior que a diferença de altura, deixam o estado estável. */
  const atualizar = () => {
    if (scrollY > 48) {
      cabecalho.classList.add('rolou');
      return;
    }
    if (scrollY < 8) {
      cabecalho.classList.remove('rolou');
    }
  };
  addEventListener('scroll', atualizar, { passive: true });
  atualizar();
}

/* ---------- voltar ao topo, aviso de cookies e VLibras ---------- */
function prepararExtras() {
  const voltar = buscar('[data-topo]');
  if (voltar) {
    voltar.hidden = false;
    const mostrar = () => voltar.classList.toggle('on', scrollY > 900);
    addEventListener('scroll', mostrar, { passive: true });
    mostrar();
    voltar.addEventListener('click', () => scrollTo({ top: 0, behavior: jeitoDeRolar() }));
  }

  const cookies = buscar('[data-cookies]');
  /* as propostas dividem o mesmo endereço; a chave leva a pasta de cada uma para o aceite não valer nas outras */
  const chaveDosCookies = `cookies-ok ${new URL('.', document.baseURI).pathname}`;
  let jaAceitou = false;
  try {
    jaAceitou = localStorage.getItem(chaveDosCookies) === '1';
  } catch {
    jaAceitou = false;
  }
  if (cookies && !jaAceitou) {
    setTimeout(() => { cookies.hidden = false; }, 1800);
    buscar('[data-cookies-ok]', cookies).addEventListener('click', () => {
      cookies.hidden = true;
      try {
        localStorage.setItem(chaveDosCookies, '1');
      } catch {
        /* navegador sem armazenamento: o aviso volta na próxima visita */
      }
    });
  }

  const carregarLibras = () => {
    const script = document.createElement('script');
    script.src = 'https://vlibras.gov.br/app/vlibras-plugin.js';
    script.onload = () => new window.VLibras.Widget('https://vlibras.gov.br/app');
    document.body.appendChild(script);
  };
  addEventListener('load', () => setTimeout(carregarLibras, 2500));
}

prepararTituloPorPalavras();
prepararSombraDoCabecalho();
prepararAnimacoes();
prepararExtras();
