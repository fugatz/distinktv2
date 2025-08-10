// Create a real PDF using a simple approach
const fs = require('fs');

// Create a minimal valid PDF file
const pdfContent = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 500 >>
stream
BT
/F1 24 Tf
50 750 Td
(Inspire Sleep Brand Campaign) Tj
0 -30 Td
/F1 16 Tf
(Fast-turn brand campaign for Inspire Sleep) Tj
0 -20 Td
(featuring comedic dialogue-driven spots) Tj
0 -30 Td
/F1 14 Tf
(Client: Inspire Sleep) Tj
0 -20 Td
(Agency: BarkleyOKRP KC) Tj
0 -20 Td
(Producer: Shawn Wallace) Tj
0 -30 Td
(Creative Concept:) Tj
0 -20 Td
(Comedic dream sequences with VFX) Tj
0 -20 Td
(Visual comedy and relatable moments) Tj
0 -30 Td
(Budget: Healthy range TBD) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000274 00000 n
trailer
<< /Size 5 /Root 1 0 R >>
startxref
826
%%EOF`;

fs.writeFileSync('inspire-sleep-brief.pdf', pdfContent);
console.log('Created real PDF file: inspire-sleep-brief.pdf');
