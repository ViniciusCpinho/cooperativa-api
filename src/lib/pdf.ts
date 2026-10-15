import PDFDocument from "pdfkit";

export type ListaProdutorPdf = {
  ciclo: { id: string; nome: string; inicio: Date; fim: Date };
  produtor: { id: string; nome: string };
  escolas: Array<{
    escolaId: string;
    escolaNome: string;
    itens: Array<{
      conteudoNome: string;
      quantidade: number;
      unidadeSigla: string;
      unidadeNome: string;
    }>;
  }>;
};

export type ReciboPdf = {
  produtorNome: string;
  data: Date;
  itens: Array<{
    conteudoNome: string;
    quantidade: number;
    unidadeSigla: string;
    peso: number | null;
    valorUnitario: number;
    valorTotal: number;
  }>;
  totalGeral: number;
};

export type RelatorioPdf = {
  de: Date;
  ate: Date;
  totais: Array<{
    conteudoNome: string;
    unidadeSigla: string;
    quantidade: number;
  }>;
};

export function listaProdutor(lista: ListaProdutorPdf) {
  return render((doc) => {
    doc.font("Helvetica");
    doc.fontSize(16).text(`Entregas da semana - ${lista.produtor.nome}`, {
      align: "center",
    });
    doc.moveDown(0.4);
    doc.fontSize(10).text(
      `Ciclo: ${lista.ciclo.nome}  |  ${fmtDate(lista.ciclo.inicio)} a ${fmtDate(lista.ciclo.fim)}`,
      { align: "center" },
    );
    doc.moveDown(1);

    if (lista.escolas.length === 0) {
      doc.fontSize(12).text("Nenhum item atribuído a este produtor neste ciclo.");
      return;
    }

    for (const escola of lista.escolas) {
      doc.fontSize(13).text(escola.escolaNome);
      doc.moveDown(0.3);
      doc.fontSize(10);
      for (const item of escola.itens) {
        doc.text(
          `  ${fmtQtd(item.quantidade)} ${item.unidadeSigla}  ${item.conteudoNome}`,
        );
      }
      doc.moveDown(0.8);
    }

    doc.moveDown(1);
    doc
      .fontSize(8)
      .fillColor("#555")
      .text("Documento gerado para envio ao produtor (WhatsApp).", {
        align: "center",
      });
  });
}

export function reciboDuasVias(recibo: ReciboPdf) {
  return render((doc) => {
    doc.font("Helvetica");
    const pageWidth = doc.page.width;
    const margin = 40;
    const midY = doc.page.height / 2;

    desenharRecibo(doc, recibo, margin, margin, pageWidth - margin * 2, midY - margin - 10);

    doc
      .save()
      .dash(4, { space: 4 })
      .moveTo(margin, midY)
      .lineTo(pageWidth - margin, midY)
      .strokeColor("#999")
      .stroke()
      .undash()
      .restore();

    desenharRecibo(
      doc,
      recibo,
      margin,
      midY + 10,
      pageWidth - margin * 2,
      midY - margin - 10,
    );
  });
}

export function relatorioEntregas(relatorio: RelatorioPdf) {
  return render((doc) => {
    doc.font("Helvetica");
    doc.fontSize(16).text("Relatório de entregas realizadas", { align: "center" });
    doc.moveDown(0.4);
    doc
      .fontSize(10)
      .text(`Período: ${fmtDate(relatorio.de)} a ${fmtDate(relatorio.ate)}`, {
        align: "center",
      });
    doc.moveDown(1);

    if (relatorio.totais.length === 0) {
      doc.fontSize(12).text("Nenhuma entrega confirmada no período.");
      return;
    }

    doc.fontSize(11);
    for (const linha of relatorio.totais) {
      doc.text(
        `${linha.conteudoNome}: ${fmtQtd(linha.quantidade)} ${linha.unidadeSigla}`,
      );
    }
  });
}

function desenharRecibo(
  doc: PDFKit.PDFDocument,
  recibo: ReciboPdf,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  doc.save();
  doc.rect(x, y, width, height).strokeColor("#333").stroke();

  let cursor = y + 12;
  doc.fontSize(12).fillColor("#000").text("RECIBO DE ENTREGA", x + 8, cursor, {
    width: width - 16,
    align: "center",
  });
  cursor += 22;
  doc.fontSize(9).text("Cooperativa - via para recorte (A4, duas vias iguais)", x + 8, cursor, {
    width: width - 16,
    align: "center",
  });
  cursor += 18;
  doc.fontSize(10);
  doc.text(`Produtor: ${recibo.produtorNome}`, x + 12, cursor);
  cursor += 14;
  doc.text(`Data: ${fmtDate(recibo.data)}`, x + 12, cursor);
  cursor += 18;

  const colProduto = x + 12;
  const colQtd = x + width - 250;
  const colPeso = x + width - 180;
  const colUnit = x + width - 120;
  const colTotal = x + width - 60;

  doc.fontSize(8).fillColor("#333");
  doc.text("Produto", colProduto, cursor);
  doc.text("Qtd", colQtd, cursor);
  doc.text("Peso", colPeso, cursor);
  doc.text("R$ un.", colUnit, cursor);
  doc.text("Total", colTotal, cursor);
  cursor += 12;
  doc
    .moveTo(x + 10, cursor)
    .lineTo(x + width - 10, cursor)
    .stroke();
  cursor += 8;

  for (const item of recibo.itens) {
    if (cursor > y + height - 70) {
      break;
    }
    doc.fontSize(8).fillColor("#000");
    doc.text(item.conteudoNome, colProduto, cursor, { width: 160 });
    doc.text(`${fmtQtd(item.quantidade)} ${item.unidadeSigla}`, colQtd, cursor);
    doc.text(item.peso !== null ? fmtQtd(item.peso) : "-", colPeso, cursor);
    doc.text(fmtMoney(item.valorUnitario), colUnit, cursor);
    doc.text(fmtMoney(item.valorTotal), colTotal, cursor);
    cursor += 14;
  }

  cursor += 6;
  doc.fontSize(10).text(`Total geral: ${fmtMoney(recibo.totalGeral)}`, x + 12, cursor, {
    width: width - 24,
    align: "right",
  });

  const assinaturaY = y + height - 40;
  doc
    .fontSize(9)
    .text("Assinatura do produtor: _______________________________", x + 12, assinaturaY);
  doc.text(
    "Assinatura da cooperativa: ____________________________",
    x + 12,
    assinaturaY + 16,
  );
  doc.restore();
}

function render(build: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40 });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    build(doc);
    doc.end();
  });
}

function fmtDate(value: Date) {
  return new Date(value).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function fmtQtd(value: number) {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
}

function fmtMoney(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
