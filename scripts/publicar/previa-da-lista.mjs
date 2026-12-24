// A prévia pronta da aba Blocos (veja app/src/app/previa/fatias.ts), depois do `ng build`.
// Roda dentro de app/: node ../scripts/publicar/previa-da-lista.mjs dist/app/browser
// 1. De cada página pronta previa/<fatia>/index.html, tira a lista (o miolo do .conforme-o-dia) e os
//    estilos que a página do início não tem, e grava previa/<fatia>.html. Fatias seguidas iguais viram uma.
// 2. Apaga as páginas previa/<fatia>/: não são endereços do site (e ficam fora do mapa do site).
// 3. Põe na página do início (index.html) o script que pede a fatia de agora e a mostra no lugar da lista,
//    antes de o app entrar, e acerta o hash dela no ngsw.json (o service worker confere).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pasta = process.argv[2];
if (!pasta) {
  throw new Error('Uso: node ../scripts/publicar/previa-da-lista.mjs dist/app/browser');
}
const pastaDasFatias = join(pasta, 'previa');
const nomes = existsSync(pastaDasFatias)
  ? readdirSync(pastaDasFatias, { withFileTypes: true })
      .filter((item) => item.isDirectory() && /^\d{4}-\d{2}-\d{2}-\d{4}$/.test(item.name))
      .map((item) => item.name)
      .sort()
  : [];
if (nomes.length === 0) {
  // Com uma data de demonstração, o app não usa o relógio: não tem prévia.
  console.log('Prévia da lista: nenhuma fatia (data de demonstração?).');
  process.exit(0);
}

const caminhoDoInicio = join(pasta, 'index.html');
let inicio = readFileSync(caminhoDoInicio, 'utf8');
if (inicio.includes('previaDaLista')) {
  throw new Error('A página do início já tem a prévia: rode o ng build de novo antes deste script.');
}

/** Os estilos (<style>) do <head> de uma página. */
function estilos(html) {
  const cabeca = html.slice(0, html.indexOf('</head>'));
  return [...cabeca.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((achado) => achado[1]);
}

/** O miolo do <div class="conforme-o-dia">: a lista, como o app monta naquele momento. */
function lista(html, nome) {
  const abertura = /<div\b[^>]*\bclass="conforme-o-dia"[^>]*>/.exec(html);
  if (!abertura) {
    throw new Error(`A fatia ${nome} não tem a lista (.conforme-o-dia sem esperar o dia).`);
  }
  const comeco = abertura.index + abertura[0].length;
  const etiquetas = /<div\b|<\/div>/g;
  etiquetas.lastIndex = comeco;
  let fundura = 1;
  for (let achado = etiquetas.exec(html); achado; achado = etiquetas.exec(html)) {
    fundura += achado[0] === '</div>' ? -1 : 1;
    if (fundura === 0) {
      return (
        html
          .slice(comeco, achado.index)
          // O que é do app (a hidratação e os toques guardados para depois) não vale na prévia, que é só para ver.
          .replace(/ ngh="[^"]*"/g, '')
          .replace(/ jsaction="[^"]*"/g, '')
      );
    }
  }
  throw new Error(`A lista da fatia ${nome} não fecha.`);
}

const estilosDoInicio = new Set(estilos(inicio));
/** As horas de cada dia em que começa uma fatia: { "2027-02-06": ["0000", "1400"] }. */
const fatias = {};
let anterior = null;
let gravadas = 0;
for (const nome of nomes) {
  const pagina = readFileSync(join(pastaDasFatias, nome, 'index.html'), 'utf8');
  const novos = estilos(pagina).filter((estilo) => !estilosDoInicio.has(estilo));
  const fragmento = novos.map((estilo) => `<style>${estilo}</style>`).join('') + lista(pagina, nome);
  rmSync(join(pastaDasFatias, nome), { recursive: true });
  if (fragmento === anterior) {
    continue;
  }
  anterior = fragmento;
  writeFileSync(join(pastaDasFatias, `${nome}.html`), fragmento);
  gravadas++;
  const [dia, hora] = [nome.slice(0, 10), nome.slice(11)];
  (fatias[dia] ??= []).push(hora);
}

// Na cabeça: pede a fatia de agora (na hora de São Paulo, ou na data de teste do endereço, como o
// relógio do app: relogio/relogio.ts). Logo depois da lista: mostra a fatia, se o app ainda não entrou.
const pedirAFatia = `<script>
      // A prévia pronta da aba Blocos (veja app/previa/fatias.ts): pede já a lista de agora.
      (function () {
        var fatias = ${JSON.stringify(fatias)};
        try {
          if (!window.fetch || !window.Intl || new URL(document.baseURI).pathname !== location.pathname) {
            return;
          }
          var pedido = new URLSearchParams(location.search).get('hoje');
          var teste = pedido && /^(\\d{4}-\\d{2}-\\d{2})(?:[T ](\\d{2}):(\\d{2}))?$/.exec(pedido.trim());
          var dia, hora;
          if (teste) {
            dia = teste[1];
            hora = teste[2] ? teste[2] + teste[3] : '1200';
          } else {
            var partes = {};
            new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
              .formatToParts(new Date())
              .forEach(function (parte) { partes[parte.type] = parte.value; });
            dia = partes.year + '-' + partes.month + '-' + partes.day;
            hora = partes.hour + partes.minute;
          }
          // A última fatia que já começou (depois do último dia, a do "acabou").
          var dias = Object.keys(fatias).sort();
          var escolhida = null;
          for (var i = dias.length - 1; i >= 0 && !escolhida; i--) {
            for (var j = fatias[dias[i]].length - 1; j >= 0 && dias[i] <= dia; j--) {
              if (dias[i] < dia || fatias[dias[i]][j] <= hora) {
                escolhida = dias[i] + '-' + fatias[dias[i]][j];
                break;
              }
            }
          }
          // Sem o ".html": a Cloudflare entrega previa/<fatia>.html nesse endereço e, com ele, desvia antes.
          if (escolhida) {
            window.previaDaLista = fetch('previa/' + escolhida)
              .then(function (resposta) { return resposta.ok ? resposta.text() : null; })
              .catch(function () { return null; });
          }
        } catch (erro) {}
      })();
    </script>`;
const mostrarAFatia = `<script>
      // A prévia pronta: põe a lista de agora no lugar da lista, enquanto o app não entra.
      (function () {
        if (!window.previaDaLista) {
          return;
        }
        window.previaDaLista.then(function (html) {
          var lugar = document.querySelector('.lugar-da-lista');
          if (html && lugar && !window.appNoAr && document.querySelector('.esperando-o-dia')) {
            lugar.innerHTML = html;
            lugar.classList.add('com-previa');
          }
        });
      })();
    </script>`;

const charset = /<meta charset="utf-8"\s*\/?>/i.exec(inicio);
if (!charset || !inicio.includes('</app-root>')) {
  throw new Error('Não achei o <meta charset> ou o </app-root> na página do início.');
}
inicio = inicio.replace(charset[0], `${charset[0]}${pedirAFatia}`).replace('</app-root>', `</app-root>${mostrarAFatia}`);
writeFileSync(caminhoDoInicio, inicio);

// O service worker confere o hash de cada arquivo que ele guarda, e a página do início é um deles.
const caminhoDoNgsw = join(pasta, 'ngsw.json');
if (existsSync(caminhoDoNgsw)) {
  const base = /<base href="([^"]*)"/.exec(inicio)?.[1] ?? '/';
  const ngsw = JSON.parse(readFileSync(caminhoDoNgsw, 'utf8'));
  const chave = `${base}index.html`;
  if (!(chave in ngsw.hashTable)) {
    throw new Error(`O ngsw.json não tem ${chave}.`);
  }
  ngsw.hashTable[chave] = createHash('sha1').update(readFileSync(caminhoDoInicio)).digest('hex');
  writeFileSync(caminhoDoNgsw, JSON.stringify(ngsw, null, 2));
}

console.log(`Prévia da lista: ${gravadas} fatias (de ${nomes.length} momentos).`);
