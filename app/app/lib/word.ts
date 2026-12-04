/** Document downloaden als Word-bestand (.docx), in de browser gemaakt. */
export async function downloadWord(fileName: string, text: string) {
  const { Document, Packer, Paragraph, TextRun } = await import('docx');
  const doc = new Document({
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ children: text.split('\n').map((line) => new Paragraph({ children: [new TextRun(line)], spacing: { after: 80 } })) }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.replace(/[\\/:*?"<>|]/g, '') + '.docx';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
