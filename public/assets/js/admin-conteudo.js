import { supabase, chamarServidor } from './supabase.js';
import { sair } from './auth.js';
import { iniciarPagina, avisar, montarTrilha } from './ui.js';
import { SITUACOES, LIMITE_LEGENDA, dataHora, parametro, problemaDasMidias } from './conteudos.js';
import {
  iniciarMidias,
  carregarMidias,
  definirFormato,
  definirDrive,
  definirTrello,
  definirDestinoDrive,
  midiasAtuais,
  enviandoArquivos,
  excluirTodas,
} from './editor-midias.js';
import { criarPrevia } from './previa-instagram.js';
import { montarTelaDoConteudo } from './tela-conteudo.js';
import { limparArquivosDaConversa } from './upload.js';

const form = document.getElementById('form-conteudo');
const aviso = document.getElementById('aviso');
const botoes = {
  salvar: document.getElementById('salvar'),
  enviar: document.getElementById('enviar'),
  retirar: document.getElementById('retirar'),
  excluir: document.getElementById('excluir'),
};

let conteudo = null; // linha de `conteudos` (null enquanto é novo)
let cliente = null; // { id, nome, prazo_padrao_dias, instagram, foto_perfil, contato_nome, contato_foto_url }
let temNotaInterna = false;

iniciarPagina('admin', async () => {
  document.getElementById('sair').addEventListener('click', sair);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    executar(botoes.salvar, salvar);
  });
  botoes.enviar.addEventListener('click', () => executar(botoes.enviar, enviarParaAprovacao));
  botoes.retirar.addEventListener('click', () => executar(botoes.retirar, voltarParaRascunho));
  botoes.excluir.addEventListener('click', excluirRascunho);
  form.legenda.addEventListener('input', () => {
    atualizarContador();
    atualizarPrevia();
  });
  form.data_prevista.addEventListener('change', () => atualizarPrevia());
  form.querySelectorAll('input[name="formato"]').forEach((r) => r.addEventListener('change', () => definirFormato(form.formato.value)));
  form.drive_url.addEventListener('input', () => {
    definirDrive(form.drive_url.value.trim());
    mostrarLinksExternos();
  });
  form.titulo.addEventListener('input', () => definirDestinoDrive({ titulo: form.titulo.value.trim() }));
  iniciarMidias({
    // Arquivo precisa de um conteúdo salvo: cria o rascunho na hora, se for novo.
    garantirConteudo: async () => {
      if (!conteudo) await salvar({ silencioso: true });
      return conteudo.id;
    },
    aoErro: mostrarErro,
    aoMudar: () => atualizarPrevia(),
  });

  const id = parametro('id');
  const clienteId = parametro('cliente');
  if (id) await carregarConteudo(id);
  else if (clienteId) await carregarCliente(clienteId);
  if (!cliente) {
    window.location.replace('/admin/');
    return;
  }
  desenhar();
  if (conteudo) await montarConversa();
});

// ---------------------------------------------------------------- carregar

async function carregarCliente(id) {
  const { data, error } = await supabase
    .from('clientes')
    .select('id, nome, prazo_padrao_dias, instagram, whatsapp, foto_perfil, contato_nome, contato_foto_url, drive_pasta_url')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  cliente = data;
}

async function carregarConteudo(id) {
  const { data, error } = await supabase.from('conteudos').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!data) return;
  conteudo = data;

  const [nota] = await Promise.all([
    supabase
      .from('conteudos_internos')
      .select('observacao_interna, trello_url, trello_etiquetas, trello_aviso')
      .eq('conteudo_id', id)
      .maybeSingle(),
    carregarMidias(data),
    carregarCliente(data.cliente_id),
  ]);
  if (nota.error) throw nota.error;
  temNotaInterna = Boolean(nota.data?.observacao_interna);
  form.observacao_interna.value = nota.data?.observacao_interna ?? '';
  mostrarTrello(nota.data);
}

// Já postado (etiqueta POSTADO no Trello, de antes do sistema): fica só como registro no
// calendário, sem envio ao cliente.
let postadoNoTrello = false;

// "Trello: Gravado · Abrir no Trello", e o aviso da sincronização quando houver.
let urlDoTrello = null; // cartão do conteúdo, para o botão "Abrir no Trello"

function mostrarTrello(internos) {
  postadoNoTrello = Boolean(internos?.trello_etiquetas?.includes('POSTADO'));
  // "Enviar pro Trello" nos arquivos só aparece com o conteúdo ligado a um cartão.
  definirTrello({ cartao: conteudo?.trello_card_id, url: internos?.trello_url });
  urlDoTrello = internos?.trello_url ?? null;
  const info = document.getElementById('trello-info');
  const etapa = internos?.trello_etiquetas?.at(-1);
  info.replaceChildren(...(etapa ? [`Etapa no Trello: ${etapa.charAt(0)}${etapa.slice(1).toLowerCase()}`] : []));
  if (internos?.trello_aviso) {
    const aviso = document.createElement('span');
    aviso.className = 'editor-trello-aviso';
    aviso.textContent = internos.trello_aviso;
    info.append(aviso);
  }
  info.hidden = !info.childNodes.length;
  mostrarLinksExternos();
}

// "Abrir no Trello" (cartão ligado) e "Abrir no Drive" (link do Drive do conteúdo), com os
// ícones oficiais, no mesmo estilo dos botões de integração dos arquivos.
function mostrarLinksExternos() {
  const caixa = document.getElementById('editor-links');
  const drive = form.drive_url.value.trim();
  const botao = (href, icone, texto) => {
    const a = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noopener', className: 'botao-integracao' });
    const img = Object.assign(document.createElement('img'), { src: icone, alt: '', width: 20, height: 20, className: 'integ-icone' });
    const span = Object.assign(document.createElement('span'), { className: 'integ-texto', textContent: texto });
    a.append(img, span);
    return a;
  };
  caixa.replaceChildren(
    ...(urlDoTrello ? [botao(urlDoTrello, '/assets/img/marcas/trello.svg', 'Abrir no Trello')] : []),
    ...(/^https:\/\//.test(drive) ? [botao(drive, '/assets/img/marcas/google-drive.png', 'Abrir no Drive')] : []),
  );
  caixa.hidden = !caixa.childElementCount;
}

// Conversa com o cliente sobre este conteúdo, na aba "Conversa" (a mesma da aba Mensagens,
// só a parte deste conteúdo). Se o cliente aprovar ou pedir ajuste com a tela aberta, a
// situação atualiza sozinha.
let tela = null;

async function montarConversa() {
  const nome = cliente.contato_nome || cliente.nome;
  document.querySelector('.tc-abas').hidden = false;
  document.getElementById('painel-conversa').hidden = false;
  document.getElementById('conversa-nome').textContent = nome;
  document.getElementById('conversa-tudo').href = `/admin/mensagens/?cliente=${cliente.id}`;
  const foto = document.getElementById('conversa-foto');
  foto.textContent = nome.charAt(0).toUpperCase();
  const fotoUrl = cliente.contato_foto_url || cliente.foto_perfil;
  if (fotoUrl) {
    const img = Object.assign(document.createElement('img'), { src: fotoUrl, alt: '' });
    img.addEventListener('load', () => foto.replaceChildren(img), { once: true });
  }

  tela = montarTelaDoConteudo({
    pagina: document.querySelector('.tela-conteudo'),
    abaInicial: 'editar',
    voltar: `/admin/cliente/?id=${cliente.id}`,
    conversa: {
      clienteId: cliente.id,
      conteudoId: conteudo.id,
      eu: 'bea',
      perfilDoOutro: { nome: cliente.contato_nome || cliente.nome, foto_url: cliente.contato_foto_url || null },
      linkDoConteudo: (id) => `/admin/conteudo/?id=${id}`,
      textoVazio: 'Nenhuma mensagem sobre este conteúdo ainda. Escreva para o cliente por aqui.',
    },
    aoChegar: async (m) => {
      if (m.tipo !== 'aprovacao' && !m.pedido_ajuste) return;
      const { data, error } = await supabase.from('conteudos').select('*').eq('id', conteudo.id).single();
      if (error) return console.error(error);
      conteudo = data;
      atualizarSituacao();
      avisar(m.tipo === 'aprovacao' ? 'O cliente aprovou este conteúdo.' : 'O cliente pediu ajuste.');
    },
  });
  atualizarMini();
  await tela.carregar();
}

// Miniatura fixa em cima da conversa (celular): primeira mídia, título e situação.
function atualizarMini() {
  tela?.atualizarMini({
    titulo: form.titulo.value.trim() || conteudo?.titulo || '',
    situacao: conteudo && SITUACOES[conteudo.status],
    midias: midiasAtuais(),
  });
  const rascunho = document.getElementById('conversa-rascunho');
  rascunho.hidden = conteudo?.status !== 'rascunho';
}

// ---------------------------------------------------------------- tela

function desenhar() {
  montarTrilha([
    { texto: 'Clientes', href: '/admin/' },
    { texto: cliente.nome, href: `/admin/cliente/?id=${cliente.id}` },
    { texto: conteudo?.titulo || 'Novo conteúdo' },
  ]);

  if (conteudo) {
    document.title = `${conteudo.titulo} · BeaCreative`;
    document.getElementById('titulo-pagina').textContent = conteudo.titulo;
    document.getElementById('titulo-conversa').textContent = `Conversa sobre ${conteudo.titulo}`;
    form.formato.value = conteudo.formato;
    form.titulo.value = conteudo.titulo;
    form.data_prevista.value = conteudo.data_prevista ?? '';
    form.drive_url.value = conteudo.drive_url ?? '';
    form.legenda.value = conteudo.legenda ?? '';
  } else {
    document.title = `Novo conteúdo · ${cliente.nome}`;
  }

  definirFormato(form.formato.value);
  definirDrive(form.drive_url.value.trim());
  mostrarLinksExternos();
  // "Enviar pro Drive": pasta do cadastro do cliente; o título vira o nome do arquivo.
  definirDestinoDrive({ pastaUrl: cliente.drive_pasta_url ?? '', nomeCliente: cliente.nome, titulo: form.titulo.value.trim() });
  atualizarContador();
  atualizarSituacao();
  atualizarPrevia();
}

// ---------------------------------------------------------------- prévia

let previa;
function atualizarPrevia() {
  if (!cliente) return; // a lista de mídias pode avisar antes do cliente carregar
  previa ??= criarPrevia(document.getElementById('previa'), {
    guias: true,
    aoPedirArquivos: () => document.getElementById('arquivos').click(), // mesma escolha da área de arquivos
  });
  previa.atualizar({
    formato: form.formato.value,
    midias: midiasAtuais(),
    legenda: form.legenda.value,
    data: form.data_prevista.value || null,
    cliente,
    drive: form.drive_url.value.trim(),
  });
  atualizarMini();
}

function atualizarSituacao() {
  const status = conteudo?.status;
  const situacao = document.getElementById('situacao-atual');
  const prazo = document.getElementById('prazo-info');

  situacao.className = 'situacao';
  situacao.hidden = !status;
  if (status) {
    situacao.textContent = SITUACOES[status].texto;
    situacao.classList.add(SITUACOES[status].classe);
  }

  atualizarMini();

  botoes.salvar.textContent = conteudo ? 'Salvar alterações' : 'Criar rascunho';
  botoes.enviar.hidden = !['rascunho', 'ajuste_solicitado'].includes(status) || (postadoNoTrello && status === 'rascunho');
  botoes.enviar.textContent = status === 'ajuste_solicitado' ? 'Reenviar para aprovação' : 'Enviar para aprovação';
  botoes.retirar.hidden = status !== 'em_aprovacao';
  atualizarAvisoWhatsapp(status);
  botoes.excluir.hidden = status !== 'rascunho';

  prazo.hidden = true;
  if (status === 'em_aprovacao' && conteudo.prazo_aprovacao) {
    prazo.textContent = `O cliente tem até ${dataHora(conteudo.prazo_aprovacao)} para aprovar. Alterações salvas aparecem para ele na hora.`;
    prazo.hidden = false;
  }
  if (postadoNoTrello && status === 'rascunho') {
    prazo.textContent = 'Já está como postado no Trello: fica no calendário como registro e não vai para o cliente.';
    prazo.hidden = false;
  }
  if (status === 'aprovado') {
    const quem = conteudo.aprovado_por === 'prazo' ? 'pelo prazo' : 'pelo cliente';
    prazo.textContent = `Aprovado ${quem} em ${dataHora(conteudo.aprovado_em)}.`;
    prazo.hidden = false;
  }
}

// "Avisar no WhatsApp": abre a conversa com o cliente com a mensagem pronta e o link.
// Sem número no cadastro, o WhatsApp abre para a Bea escolher o contato.
function atualizarAvisoWhatsapp(status) {
  const link = document.getElementById('avisar-whatsapp');
  link.hidden = status !== 'em_aprovacao';
  if (link.hidden) return;
  const nome = (cliente.contato_nome || cliente.nome).trim().split(/\s+/)[0];
  const endereco = `${location.origin}/cliente/conteudo/?id=${conteudo.id}`;
  const novidade =
    conteudo.versao_atual > 1
      ? `Tem uma nova versão de “${conteudo.titulo}” pra você aprovar.`
      : `Tem conteúdo novo pra você aprovar: “${conteudo.titulo}”.`;
  const texto = `Oi, ${nome}! ${novidade}\nDá uma olhada aqui: ${endereco}`;
  const numero = numeroWhatsapp(cliente.whatsapp);
  link.href = `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
  link.title = numero ? '' : 'O cliente não tem WhatsApp no cadastro: escolha o contato no WhatsApp.';
}

// "(11) 98765-4321" → "5511987654321". Sem DDI, é Brasil. Número estranho: vazio (escolher contato).
function numeroWhatsapp(texto) {
  const digitos = (texto || '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if (digitos.length >= 12 && digitos.length <= 13) return digitos;
  return '';
}

function atualizarContador() {
  const total = form.legenda.value.length;
  const contador = document.getElementById('contador-legenda');
  contador.textContent = `${total.toLocaleString('pt-BR')} de ${LIMITE_LEGENDA.toLocaleString('pt-BR')}`;
  contador.classList.toggle('passou', total > LIMITE_LEGENDA);
}

function mostrarErro(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  aviso.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// Desabilita o botão enquanto a ação roda e mostra erros de forma uniforme.
async function executar(botao, acao) {
  aviso.hidden = true;
  botao.disabled = true;
  try {
    await acao();
  } catch (err) {
    console.error(err);
    mostrarErro(err.message || 'Algo deu errado. Tente de novo.');
  } finally {
    botao.disabled = false;
  }
}

// ---------------------------------------------------------------- ações

function lerFormulario() {
  const texto = (campo) => form[campo].value.trim() || null;
  return {
    formato: form.formato.value,
    titulo: texto('titulo'),
    data_prevista: texto('data_prevista'),
    drive_url: texto('drive_url'),
    legenda: form.legenda.value.trim() || null,
  };
}

function validar(dados) {
  if (!dados.titulo) return 'Dê um título para o conteúdo.';
  if (dados.drive_url && !/^https:\/\//.test(dados.drive_url)) return 'O link do Drive precisa começar com https://';
  if ((dados.legenda?.length ?? 0) > LIMITE_LEGENDA)
    return `A legenda passou do limite do Instagram (${LIMITE_LEGENDA.toLocaleString('pt-BR')} caracteres).`;
  return null;
}

async function salvar({ silencioso = false } = {}) {
  const dados = lerFormulario();
  const problema = validar(dados);
  if (problema) throw new Error(problema);

  const consulta = conteudo
    ? supabase.from('conteudos').update(dados).eq('id', conteudo.id)
    : supabase.from('conteudos').insert({ ...dados, cliente_id: cliente.id });
  const { data, error } = await consulta.select().single();
  if (error) throw new Error('Não foi possível salvar o conteúdo.');
  const eraNovo = !conteudo;
  conteudo = data;

  await salvarNotaInterna();

  if (eraNovo) history.replaceState(null, '', `/admin/conteudo/?id=${conteudo.id}`);
  document.title = `${conteudo.titulo} · BeaCreative`;
  document.getElementById('titulo-pagina').textContent = conteudo.titulo;
  document.getElementById('titulo-conversa').textContent = `Conversa sobre ${conteudo.titulo}`;
  atualizarSituacao();
  // Conteúdo criado agora: a aba "Conversa" aparece.
  if (eraNovo) montarConversa().catch(console.error);
  if (!silencioso) avisar(eraNovo ? 'Rascunho criado.' : 'Alterações salvas.');
}

async function salvarNotaInterna() {
  const texto = form.observacao_interna.value.trim();
  if (texto) {
    const { error } = await supabase.from('conteudos_internos').upsert({ conteudo_id: conteudo.id, observacao_interna: texto });
    if (error) throw new Error('O conteúdo foi salvo, mas a observação interna não.');
    temNotaInterna = true;
  } else if (temNotaInterna) {
    // Só limpa a observação: a mesma linha guarda o vínculo com o Trello.
    const { error } = await supabase.from('conteudos_internos').update({ observacao_interna: null }).eq('conteudo_id', conteudo.id);
    if (error) throw new Error('O conteúdo foi salvo, mas a observação interna não foi apagada.');
    temNotaInterna = false;
  }
}

async function enviarParaAprovacao() {
  if (enviandoArquivos()) throw new Error('Espere os arquivos terminarem de subir.');
  await salvar({ silencioso: true });
  const problema = problemaDasMidias(conteudo.formato, midiasAtuais());
  if (problema) throw new Error(problema);

  const dias = cliente.prazo_padrao_dias ?? 2;
  const prazo = new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from('conteudos')
    .update({ status: 'em_aprovacao', prazo_aprovacao: prazo })
    .eq('id', conteudo.id)
    .select()
    .single();
  if (error) throw new Error('Não foi possível enviar para aprovação.');
  conteudo = data;
  atualizarSituacao();
  avisar('Enviado para aprovação.');
  organizarDepois(conteudo.id);
}

async function voltarParaRascunho() {
  const { data, error } = await supabase
    .from('conteudos')
    .update({ status: 'rascunho', prazo_aprovacao: null })
    .eq('id', conteudo.id)
    .select()
    .single();
  if (error) throw new Error('Não foi possível voltar para rascunho.');
  conteudo = data;
  atualizarSituacao();
  avisar('Voltou para rascunho. O cliente não vê mais este conteúdo.');
  organizarDepois(conteudo.id);
}

// Depois de mudar a situação, o servidor acerta o que fica fora do banco: a pasta dos arquivos
// no armazenamento (ex.: aprovados/, apagados 30 dias depois) e o cartão do Trello. Não trava a
// tela: se falhar, a ação no sistema já valeu e a próxima chamada acerta o resto.
function organizarDepois(id) {
  chamarServidor('/api/conteudo/organizar', { metodo: 'POST', corpo: { conteudo_id: id } }).catch(console.error);
}

// Dois cliques: o primeiro pede confirmação, o segundo exclui.
let timerExcluir;
async function excluirRascunho() {
  const botao = botoes.excluir;
  if (!botao.dataset.confirmar) {
    botao.dataset.confirmar = '1';
    botao.textContent = 'Clique de novo para excluir';
    timerExcluir = setTimeout(() => {
      delete botao.dataset.confirmar;
      botao.textContent = 'Excluir rascunho';
    }, 4000);
    return;
  }
  clearTimeout(timerExcluir);
  await executar(botao, async () => {
    if (enviandoArquivos()) throw new Error('Espere os arquivos terminarem de subir.');
    await excluirTodas(); // apaga os arquivos do R2 antes (o banco só apagaria as linhas)
    await limparArquivosDaConversa(conteudo.id);
    const { error } = await supabase.from('conteudos').delete().eq('id', conteudo.id);
    if (error) throw new Error('Não foi possível excluir.');
    window.location.replace(`/admin/cliente/?id=${cliente.id}`);
  });
}
