/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Format currency standard BRL R$
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
}

// Convert YYYY-MM-DD date into DD/MM/YYYY
export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length < 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

// Convert timestamp (ms) to dynamic Portuguese string
export function formatDateTime(timestamp: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium'
  }).format(new Date(timestamp));
}

// Custom UTF-8 BOM CSV exporter (100% compliant with MS Excel accents)
export function exportToCSV(headers: string[], rows: any[][], fileName: string) {
  const csvContent = [
    headers.join(';'),
    ...rows.map(row => 
      row.map(value => {
        if (value === null || value === undefined) return '';
        // Escape semicolons and double quotes
        const stringified = String(value);
        if (stringified.includes(';') || stringified.includes('"') || stringified.includes('\n')) {
          return `"${stringified.replace(/"/g, '""')}"`;
        }
        return stringified;
      }).join(';')
    )
  ].join('\n');

  // Add UTF-8 BOM byte sequence so Excel opens accents correctly
  const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
  const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileName}_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// Full page styled document print layout (renders high-fidelity financial statement)
export function printDocument(title: string, description: string, headers: string[], rows: any[][], summaryCards?: { label: string; value: string }[]) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Por favor, autorize pop-ups para gerar a impressão.');
    return;
  }

  const currentDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());

  const summaryHtml = summaryCards && summaryCards.length > 0 
    ? `<div style="display: flex; gap: 15px; margin-bottom: 25px; flex-wrap: wrap;">
        ${summaryCards.map(c => `
          <div style="flex: 1; min-width: 150px; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; background: #f8fafc;">
            <div style="font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 600;">${c.label}</div>
            <div style="font-size: 18px; font-weight: bold; color: #0f172a; margin-top: 4px;">${c.value}</div>
          </div>
        `).join('')}
       </div>`
    : '';

  const tableHeadersHtml = headers.map(h => `<th style="text-align: left; padding: 10px; border-bottom: 2px solid #cbd5e1; background-color: #f1f5f9; color: #334155; font-size: 12px; font-weight: 600;">${h}</th>`).join('');
  const tableRowsHtml = rows.map((row, idx) => `
    <tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
      ${row.map(val => `<td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #475569; font-size: 11px; white-space: pre-wrap;">${val !== null && val !== undefined ? val : ''}</td>`).join('')}
    </tr>
  `).join('');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${title}</title>
      <style>
        body { 
          font-family: 'Inter', system-ui, -apple-system, sans-serif; 
          color: #1e293b; 
          margin: 40px; 
          line-height: 1.5; 
        }
        .header { 
          display: flex; 
          justify-content: space-between; 
          align-items: center; 
          border-bottom: 2px solid #0f172a; 
          padding-bottom: 15px; 
          margin-bottom: 25px; 
        }
        .header-logo { 
          font-weight: 800; 
          font-size: 20px; 
          color: #0f172a; 
          letter-spacing: -0.5px;
        }
        .header-meta { 
          text-align: right; 
          font-size: 11px; 
          color: #64748b; 
        }
        .title-h1 { 
          font-size: 24px; 
          font-weight: 700; 
          color: #0d9488; 
          margin: 0 0 5px 0; 
        }
        .subtitle { 
          font-size: 13px; 
          color: #475569; 
          margin: 0; 
        }
        table { 
          width: 100%; 
          border-collapse: collapse; 
          margin-bottom: 40px; 
        }
        .footer { 
          margin-top: 60px; 
          border-top: 1px solid #e2e8f0; 
          padding-top: 15px; 
          font-size: 10px; 
          color: #94a3b8; 
          text-align: center; 
        }
        .signatures { 
          display: flex; 
          justify-content: space-around; 
          margin-top: 80px; 
          margin-bottom: 40px;
        }
        .signature-line { 
          width: 200px; 
          border-top: 1px solid #475569; 
          text-align: center; 
          font-size: 11px; 
          color: #475569; 
          padding-top: 5px; 
        }
        @media print {
          body { margin: 20px; }
          button { display: none; }
        }
      </style>
    </head>
    <body onload="window.print()">
      <div class="header">
        <div>
          <div class="header-logo">⛪ Ministério Casal Finanças</div>
          <div style="font-size: 11px; color: #475569; margin-top: 3px;">Conselho de Administração e Contabilidade Eclesiástica</div>
        </div>
        <div class="header-meta">
          <div>Emissão: ${currentDate}</div>
          <div>Sistema de Auditoria Ativo</div>
        </div>
      </div>

      <div style="margin-bottom: 25px;">
        <h1 class="title-h1">${title}</h1>
        <p class="subtitle">${description}</p>
      </div>

      ${summaryHtml}

      <table>
        <thead>
          <tr>${tableHeadersHtml}</tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <div class="signatures">
        <div class="signature-line">
          <strong>Tesouraria Geral</strong><br>Casal Finanças
        </div>
        <div class="signature-line">
          <strong>Conselho Administrativo</strong><br>Administrador da Igreja
        </div>
      </div>

      <div class="footer font-mono">
        Este documento foi gerado pelo software de Controle Financeiro e Patrimonial Casal Finanças.<br>
        Todos os dados são auditados em tempo real e estão em conformidade com as diretrizes eclesiásticas.
      </div>
    </body>
    </html>
  `);
  printWindow.document.close();
}
