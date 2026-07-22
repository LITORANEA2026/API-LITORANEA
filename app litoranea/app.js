let db = {
  clientes: JSON.parse(localStorage.getItem('clientes')) || [],
  produtos: JSON.parse(localStorage.getItem('produtos')) || [],
  pedidos: JSON.parse(localStorage.getItem('pedidos')) || []
};
let clienteSelecionado = null;
let itensPedido = [];

function mostrar(tela) {
  document.querySelectorAll('.tela').forEach(t => t.classList.remove('ativa'));
  document.getElementById(tela).classList.add('ativa');
  if(tela == 'historico') carregarHistorico();
}

function login() {
  mostrar('menu');
}

function salvarCliente() {
  let cliente = { id: Date.now(), nome: c_nome.value, empresa: c_empresa.value, cnpj: c_cnpj.value, tel: c_tel.value, end: c_end.value };
  db.clientes.push(cliente); localStorage.setItem('clientes', JSON.stringify(db.clientes));
  alert('Cliente salvo!'); document.querySelectorAll('#clientes input').forEach(i => i.value = '');
}

function buscarCliente() {
  let termo = buscaCliente.value.toLowerCase();
  if(termo.length < 3) { resultadoCliente.innerHTML = ''; return; }
  let resultado = db.clientes.filter(c => c.nome.toLowerCase().includes(termo));
  resultadoCliente.innerHTML = resultado.map(c => `<p onclick="selecionarCliente(${c.id})">${c.nome} - ${c.empresa}</p>`).join('');
}

function selecionarCliente(id) { clienteSelecionado = db.clientes.find(c => c.id == id); buscaCliente.value = clienteSelecionado.nome; resultadoCliente.innerHTML = ''; }

function salvarProduto() {
  let produto = { id: Date.now(), nome: p_nome.value, preco: parseFloat(p_preco.value), unid: p_unid.value };
  db.produtos.push(produto); localStorage.setItem('produtos', JSON.stringify(db.produtos));
  alert('Produto salvo!'); document.querySelectorAll('#produtos input').forEach(i => i.value = '');
}

function buscarProduto() {
  let termo = buscaProduto.value.toLowerCase();
  if(termo.length < 3) { resultadoProduto.innerHTML = ''; return; }
  let resultado = db.produtos.filter(p => p.nome.toLowerCase().includes(termo));
  resultadoProduto.innerHTML = resultado.map(p => `<p onclick="selecionarProduto('${p.nome}')">${p.nome} - R$ ${p.preco.toFixed(2)}/${p.unid}</p>`).join('');
}

function selecionarProduto(nome) { buscaProduto.value = nome; resultadoProduto.innerHTML = ''; }

function addProduto() {
  let produto = db.produtos.find(p => p.nome == buscaProduto.value);
  if(!produto || !p_qtd.value) { alert('Selecione produto e digite quantidade'); return; }
  itensPedido.push({...produto, qtd: parseInt(p_qtd.value)});
  atualizarTabela();
  buscaProduto.value = ''; p_qtd.value = '';
}

function atualizarTabela() {
  let html = `<table width="100%"><tr><th>Produto</th><th>Qtd</th><th>Un</th><th>V.Unit</th><th>V.Total</th></tr>`;
  let totalGeral = 0;
  itensPedido.forEach((item, i) => {
    let vTotal = item.preco * item.qtd;
    totalGeral += vTotal;
    html += `<tr><td>${item.nome}</td><td>${item.qtd}</td><td>${item.unid}</td><td>R$ ${item.preco.toFixed(2)}</td><td>R$ ${vTotal.toFixed(2)}</td></tr>`;
  });
  html += `</table>`;
  tabelaItens.innerHTML = html;
  totalGeralSpan.innerText = `Total: R$ ${totalGeral.toFixed(2)}`;
}

function finalizarPedido(){
  if(!clienteSelecionado||itensPedido.length==0){alert('Preencha cliente e produtos');return;}
  let pedido={id:Date.now(),data:new Date().toLocaleString(),cliente:clienteSelecionado,itens:itensPedido,total:itensPedido.reduce((s,i)=>s+(i.preco*i.qtd),0),vendedor:usuario.value};
  db.pedidos.push(pedido);localStorage.setItem('pedidos',JSON.stringify(db.pedidos));
  
  gerarPDF(pedido); // Gera e baixa o PDF
  
  // Pergunta se quer enviar no WhatsApp
  if(confirm('PDF gerado! Deseja enviar para o WhatsApp do cliente agora?')){
    enviarWhatsApp(pedido);
  }
  
  alert('Pedido salvo!');
  itensPedido=[];atualizarTabela();clienteSelecionado=null;buscaCliente.value='';
}

function gerarPDF(pedido){
  const {jsPDF}=window.jspdf;let doc=new jsPDF();
  doc.setFontSize(16); doc.setFont(undefined, 'bold');
  doc.text("DISTRIBUIDORA LITORANEA",105,15,{align:"center"});
  doc.setFontSize(10); doc.setFont(undefined, 'normal');
  doc.text("N: " + pedido.id, 14, 25); doc.text("Data: " + pedido.data, 150, 25);
  doc.text("Vendedor: " + pedido.vendedor, 14, 31);
  
  doc.setFont(undefined, 'bold'); doc.text("DADOS DO CLIENTE", 14, 42);
  doc.setFont(undefined, 'normal');
  doc.text("Empresa: " + pedido.cliente.empresa, 14, 48);
  doc.text("Contato: " + pedido.cliente.nome, 14, 54);
  doc.text("CNPJ: " + pedido.cliente.cnpj, 14, 60);
  doc.text("Tel: " + pedido.cliente.tel, 14, 66);
  doc.text("Endereço: " + pedido.cliente.end, 14, 72);
  
  doc.setFont(undefined, 'bold'); doc.text("ITENS DO PEDIDO", 14, 84);
  let y = 90;
  pedido.itens.forEach(item=>{
    doc.setFont(undefined, 'bold'); doc.text("*PRODUTO*:", 14, y); doc.setFont(undefined, 'normal'); doc.text(item.nome, 40, y); y+=6;
    doc.setFont(undefined, 'bold'); doc.text("*QUANTIDADE*:", 14, y); doc.setFont(undefined, 'normal'); doc.text(item.qtd + " + item.unid, 50, y); y+=6;
    doc.setFont(undefined, 'bold'); doc.text("*V. UNIT*:", 14, y); doc.setFont(undefined, 'normal'); doc.text("R$ " + item.preco.toFixed(2), 40, y); y+=6;
    doc.setFont(undefined, 'bold'); doc.text("*V. TOTAL*:", 14, y); doc.setFont(undefined, 'normal'); doc.text("R$ " + (item.preco*item.qtd).toFixed(2), 45, y); y+=10;
  });
  doc.setFont(undefined, 'bold'); doc.setFontSize(14);
  doc.text("TOTAL GERAL DO PEDIDO: R$ " + pedido.total.toFixed(2), 14, y+5);
  doc.save("Pedido_"+pedido.id+"_"+pedido.cliente.empresa+".pdf"); // Salva com nome da empresa
}

function enviarWhatsApp(pedido){
  let numero = pedido.cliente.tel.replace(/\D/g,''); // tira tudo que não é número
  if(numero.length < 10){ alert('Cadastre um WhatsApp válido no cliente'); return; }
  if(numero.length == 10){ numero = '55' + numero; } // adiciona DDD Brasil
  if(numero.length == 11){ numero = '55' + numero; }
  
  let mensagem = `Olá ${pedido.cliente.nome} da ${pedido.cliente.empresa}!%0A%0A`
                +`Segue seu *Pedido N: ${pedido.id}* da DISTRIBUIDORA LITORANEA%0A`
                +`Data: ${pedido.data}%0A`
                +`Total: *R$ ${pedido.total.toFixed(2)}*%0A%0A`
                +`O PDF com os detalhes está em anexo. Qualquer dúvida estamos à disposição!`;
  
  let url = `https://wa.me/${numero}?text=${mensagem}`;
  window.open(url, '_blank'); // Abre WhatsApp Web ou App
}

function carregarHistorico() {
  listaHistorico.innerHTML = db.pedidos.map(p => `<div><b>Pedido ${p.id}</b><br>${p.data}<br>${p.cliente.nome}<br>R$ ${p.total.toFixed(2)}<br><button onclick='gerarPDF(${JSON.stringify(p)})'>Baixar PDF</button></div><hr>`).join('');
}