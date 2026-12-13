// Utility to generate and trigger real browser downloads of valid PDF documents
// Works inside sandboxed iframes without window.open or external dependencies.

const sanitizePdfText = (text: string): string => {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/₹/g, 'Rs. ')
    .replace(/•/g, '-')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/’/g, "'")
    .replace(/‘/g, "'")
    .replace(/“/g, '"')
    .replace(/”/g, '"')
    .replace(/Δ/g, 'Delta ')
    .replace(/η/g, 'eta ')
    .replace(/∫/g, 'Integral ')
    .replace(/[^\x20-\x7E]/g, '');
};

const wrapText = (text: string, maxChars: number): string[] => {
  const words = text.split(' ');
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    if ((currentLine + (currentLine ? ' ' : '') + word).length <= maxChars) {
      currentLine += (currentLine ? ' ' : '') + word;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines;
};

const buildPdfBlob = (contentStream: string): Blob => {
  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /MediaBox [0 0 612 792] /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (const offset of offsets) {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
};

export const triggerBlobDownload = (blob: Blob, fileName: string): void => {
  const cleanName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = cleanName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, 300);
};

const getSubjectNotesContent = (subject: string, unitTopic?: string): {
  overview: string;
  keyConcepts: string[];
  formulasOrRules: string[];
  practiceQuestions: string[];
} => {
  const s = subject.toLowerCase();

  if (s.includes('calculus') || s.includes('math')) {
    return {
      overview:
        unitTopic ||
        'Integration by Parts, Definite Integrals, and Differential Equations for Grade 9B Honors Mathematics.',
      keyConcepts: [
        '1. Integration by Parts derives from the product rule for derivatives.',
        '2. LIATE Rule for choosing u: Logarithmic, Inverse trig, Algebraic, Trigonometric, Exponential.',
        '3. Fundamental Theorem of Calculus connects differentiation with definite integration.',
        '4. Area between curves is computed by integrating (Upper Function - Lower Function) over [a, b].',
      ],
      formulasOrRules: [
        'Formula 1: Integral(u dv) = u * v - Integral(v du)',
        'Formula 2: Integral from a to b of f(x) dx = F(b) - F(a)',
        'Formula 3: d/dx [sin(x)] = cos(x)  |  Integral[cos(x) dx] = sin(x) + C',
        'Formula 4: Quadratic Roots: x = (-b +/- sqrt(b^2 - 4ac)) / (2a)',
      ],
      practiceQuestions: [
        'Q1. Evaluate the indefinite integral of x * e^(2x) dx using integration by parts.',
        'Q2. Find the area bounded by y = x^2 and y = 2x + 3 on the interval [-1, 3].',
        'Q3. Solve the initial value differential equation dy/dx = 3x^2 * y with y(0) = 4.',
      ],
    };
  }

  if (s.includes('physics')) {
    return {
      overview:
        unitTopic ||
        'Unit 4: Laws of Thermodynamics, Heat Engines, Carnot Cycle Efficiency, and Entropy Systems.',
      keyConcepts: [
        '1. Zeroth Law: Thermal equilibrium is transitive across connected thermodynamic systems.',
        '2. First Law (Conservation of Energy): Internal energy change equals heat added minus work done.',
        '3. Second Law: Heat cannot spontaneously flow from a colder body to a hotter reservoir.',
        '4. Isothermal vs Adiabatic Processes: Constant temperature (Delta U = 0) vs zero heat transfer (Q = 0).',
      ],
      formulasOrRules: [
        'First Law Equation: Delta U = Q - W   (where W = Integral P dV)',
        'Ideal Gas Law: P * V = n * R * T   (R = 8.314 J/mol*K)',
        'Heat Engine Efficiency: eta = W_net / Q_hot = 1 - (Q_cold / Q_hot)',
        'Carnot Maximum Efficiency: eta_max = 1 - (T_cold / T_hot)  [Temperatures in Kelvin]',
      ],
      practiceQuestions: [
        'Q1. A Carnot engine operates between 600 K and 300 K. Calculate its maximum thermal efficiency.',
        'Q2. During an isothermal expansion at 400 K, an ideal gas absorbs 2,400 J of heat. Find Delta U and W.',
        'Q3. Sketch the 4 stages of the Carnot cycle on a P-V diagram and label heat exchange stages.',
      ],
    };
  }

  if (s.includes('chemistry')) {
    return {
      overview:
        unitTopic ||
        'Chemical Bonding, Molecular Orbital Theory, Hybridization (sp, sp2, sp3), and VSEPR Geometry.',
      keyConcepts: [
        '1. Ionic vs Covalent Bonding: Electrostatic attraction of ions vs orbital overlap and electron sharing.',
        '2. VSEPR Theory: Electron pairs (bonding and lone pairs) arrange to minimize mutual repulsion.',
        '3. Hybridization: Mixing of atomic orbitals to form degenerate hybrid orbitals (sp3 = 109.5 deg).',
        '4. Intermolecular Forces: London dispersion < Dipole-dipole < Hydrogen bonding (N, O, F).',
      ],
      formulasOrRules: [
        'Formal Charge = Valence Electrons - (Non-bonding Electrons + 0.5 * Bonding Electrons)',
        'Bond Order = 0.5 * (Bonding MO Electrons - Antibonding MO Electrons)',
        'Gibbs Free Energy: Delta G = Delta H - T * Delta S  (Spontaneous when Delta G < 0)',
        'pH Calculation: pH = -log10[H+]  |  pH + pOH = 14.0 at 298 K',
      ],
      practiceQuestions: [
        'Q1. Determine the hybridization, molecular geometry, and bond angles of NH3, H2O, and SF6.',
        'Q2. Calculate the formal charge on each oxygen atom in the ozone (O3) resonance structures.',
        'Q3. Explain why H2O has a significantly higher boiling point (100 C) than H2S (-60 C).',
      ],
    };
  }

  if (s.includes('english') || s.includes('literature')) {
    return {
      overview:
        unitTopic ||
        'Shakespearean Tragedy: Thematic & Character Analysis of Hamlet, Soliloquies, and Dramatic Irony.',
      keyConcepts: [
        '1. Tragic Flaw (Hamartia): Hamlet’s philosophical hesitation and moral perfectionism delay action.',
        '2. Appearance vs Reality: Deception, spying (Polonius, Rosencrantz), and the Mousetrap play-within-a-play.',
        '3. Soliloquy Structure: Iambic pentameter ("To be, or not to be") revealing inner psychological conflict.',
        '4. Foil Characters: Laertes and Fortinbras act as decisive contrasts to Hamlet’s contemplative nature.',
      ],
      formulasOrRules: [
        'Essay Thesis Framework: [Author] uses [Literary Device] in [Scene] to reveal [Universal Theme].',
        'Iambic Pentameter Meter: 5 iambic feet per line (da-DUM x 5 = 10 syllables total).',
        'PEEL Paragraph Method: Point -> Evidence (Direct Quote) -> Explanation -> Link to Thesis.',
      ],
      practiceQuestions: [
        'Q1. Analyze how imagery of disease and corruption functions throughout Act 1 and Act 3 of Hamlet.',
        'Q2. Compare Hamlet’s reaction to his father’s murder with Laertes’ reaction in Act 4.',
        'Q3. Write a 300-word critical commentary on the dramatic purpose of the "Mousetrap" scene (Act 3, Scene 2).',
      ],
    };
  }

  if (s.includes('computer') || s.includes('coding') || s.includes('robotics') || s.includes('ai')) {
    return {
      overview:
        unitTopic ||
        'Algorithms, Recursion, Data Structures, Time Complexity (Big-O), and Autonomous Robotics Control.',
      keyConcepts: [
        '1. Recursion requires a terminating Base Case and a Recursive Step that reduces problem size.',
        '2. Stack Memory: Each recursive call pushes a new activation frame onto the call stack.',
        '3. Binary Search divides a sorted array in half each step, achieving O(log n) time complexity.',
        '4. PID Controller in Robotics: Proportional, Integral, and Derivative error correction loop.',
      ],
      formulasOrRules: [
        'Binary Search Complexity: Time = O(log2 N), Space = O(1) iterative / O(log N) recursive',
        'Merge Sort Complexity: Time = O(N log N) in all cases, Space = O(N)',
        'PID Control Output: u(t) = Kp * e(t) + Ki * Integral(e dt) + Kd * (de/dt)',
      ],
      practiceQuestions: [
        'Q1. Trace the recursion tree and call stack depth for fibonacci(5).',
        'Q2. Write a clean function to detect a cycle in a singly linked list in O(1) auxiliary space.',
        'Q3. Explain why Merge Sort is preferred over Quick Sort for linked list structures.',
      ],
    };
  }

  return {
    overview:
      unitTopic ||
      `Comprehensive lecture notes, core principles, and revision guide for ${subject}.`,
    keyConcepts: [
      `1. Foundational principles and curriculum objectives for ${subject}.`,
      '2. Critical analysis of case studies and real-world applications covered in class.',
      '3. Key terminology, structured definitions, and historical/theoretical context.',
      '4. Summary of classroom discussions and practical demonstrations.',
    ],
    formulasOrRules: [
      'Rule 1: Always structure responses with clear definitions, diagrams, and supporting evidence.',
      'Rule 2: Review unit learning checkpoints prior to weekly formative assessments.',
      'Rule 3: Cross-reference textbook chapters with annotated classroom slides.',
    ],
    practiceQuestions: [
      `Q1. Summarize the three primary learning outcomes from today's ${subject} session.`,
      'Q2. Provide two real-world examples illustrating the unit topic discussed in class.',
      'Q3. Complete the end-of-chapter review exercises for next week’s tutorial.',
    ],
  };
};

export interface ClassNotesDownloadParams {
  subject: string;
  periodNumber: number;
  teacher: string;
  room: string;
  timeRange: string;
  unitTopic?: string;
  studentName?: string;
  grade?: string;
  day?: string;
  isAiGenerated?: boolean;
}

export const downloadClassNotesPdf = (params: ClassNotesDownloadParams): void => {
  const {
    subject,
    periodNumber,
    teacher,
    room,
    timeRange,
    unitTopic,
    studentName = 'Elena Vance',
    grade = 'Grade 9B',
    day = 'Wednesday',
    isAiGenerated = false,
  } = params;

  const content = getSubjectNotesContent(subject, unitTopic);
  const commands: string[] = [];

  // Header Banner (Navy/Teal bar at top)
  commands.push('0.09 0.42 0.53 rg');
  commands.push('36 705 540 55 re f');

  // White text inside banner
  commands.push('BT /F2 15 Tf 1 1 1 rg 50 737 Td (' + sanitizePdfText(`CASPA ACADEMIC PORTAL - ${isAiGenerated ? 'AI SMART REVISION NOTES' : 'OFFICIAL CLASS NOTES'}`) + ') Tj ET');
  commands.push('BT /F1 10 Tf 0.9 0.96 0.98 rg 50 718 Td (' + sanitizePdfText(`Period ${periodNumber}: ${subject}  |  Instructor: ${teacher}  |  Room: ${room}`) + ') Tj ET');

  // Metadata Box
  commands.push('0.95 0.97 0.98 rg');
  commands.push('36 648 540 46 re f');
  commands.push('0.82 0.86 0.90 RG 1 w 36 648 540 46 re S');

  commands.push('BT /F2 10 Tf 0.08 0.15 0.28 rg 48 676 Td (' + sanitizePdfText(`Student: ${studentName} (${grade})`) + ') Tj ET');
  commands.push('BT /F1 10 Tf 0.25 0.32 0.42 rg 320 676 Td (' + sanitizePdfText(`Schedule: ${day}, ${timeRange}`) + ') Tj ET');
  commands.push('BT /F2 10 Tf 0.09 0.42 0.53 rg 48 658 Td (' + sanitizePdfText(`Topic: ${content.overview.slice(0, 82)}`) + ') Tj ET');

  let y = 620;

  const drawSectionHeader = (title: string) => {
    commands.push('0.09 0.42 0.53 rg');
    commands.push(`36 ${y - 4} 4 16 re f`);
    commands.push(`BT /F2 12 Tf 0.08 0.15 0.28 rg 46 ${y} Td (${sanitizePdfText(title)}) Tj ET`);
    y -= 20;
  };

  const drawParagraphLines = (lines: string[], font: 'F1' | 'F2' = 'F1', fontSize = 10) => {
    for (const rawLine of lines) {
      const wrapped = wrapText(rawLine, 88);
      for (const wLine of wrapped) {
        if (y < 65) break;
        commands.push(`BT /${font} ${fontSize} Tf 0.18 0.23 0.30 rg 46 ${y} Td (${sanitizePdfText(wLine)}) Tj ET`);
        y -= 15;
      }
    }
    y -= 8;
  };

  drawSectionHeader('1. UNIT OVERVIEW & LEARNING OBJECTIVES');
  drawParagraphLines([content.overview]);

  drawSectionHeader('2. KEY CONCEPTS & LECTURE SUMMARY');
  drawParagraphLines(content.keyConcepts);

  drawSectionHeader('3. ESSENTIAL FORMULAS, RULES & FRAMEWORKS');
  drawParagraphLines(content.formulasOrRules, 'F2', 10);

  drawSectionHeader('4. PRACTICE PROBLEMS & EXAM PREPARATION');
  drawParagraphLines(content.practiceQuestions);

  // Footer
  commands.push('0.85 0.88 0.92 RG 0.8 w 36 48 540 0 re S');
  commands.push(
    `BT /F1 8 Tf 0.45 0.50 0.58 rg 36 34 Td (${sanitizePdfText(
      `Generated by CASPA Education LMS for ${studentName} • Verified Course Material • Page 1 of 1`
    )}) Tj ET`
  );

  const blob = buildPdfBlob(commands.join('\n'));
  const prefix = isAiGenerated ? 'AI_Revision_Notes' : 'Class_Notes';
  triggerBlobDownload(blob, `Period_${periodNumber}_${subject}_${prefix}.pdf`);
};

export interface CertificateDownloadParams {
  title: string;
  subtitle: string;
  category: string;
  ranking: string;
  awardYear: string;
  studentName?: string;
  studentId?: string;
  grade?: string;
  rollNo?: string | number;
  certificateId?: string;
  issuedDate?: string;
  schoolName?: string;
  principalName?: string;
  principalTitle?: string;
  teacherName?: string;
  teacherTitle?: string;
}

const buildImagePdfBlob = (
  jpegBytes: Uint8Array,
  pixelWidth: number,
  pixelHeight: number,
  pageWidthPt = 792,
  pageHeightPt = 612
): Blob => {
  const enc = new TextEncoder();
  const contentStreamStr = `q\n${pageWidthPt} 0 0 ${pageHeightPt} 0 0 cm\n/Im1 Do\nQ\n`;
  const contentStreamBytes = enc.encode(contentStreamStr);

  const header = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, // %PDF-1.4\n
    0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, // binary comment
  ]);

  const obj1 = enc.encode('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  const obj2 = enc.encode('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');
  const obj3 = enc.encode(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im1 4 0 R >> >> /MediaBox [0 0 ${pageWidthPt} ${pageHeightPt}] /Contents 5 0 R >>\nendobj\n`
  );
  const obj4Head = enc.encode(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pixelWidth} /Height ${pixelHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  const obj4Tail = enc.encode('\nendstream\nendobj\n');
  const obj5 = enc.encode(
    `5 0 obj\n<< /Length ${contentStreamBytes.length} >>\nstream\n${contentStreamStr}endstream\nendobj\n`
  );

  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let cursor = 0;

  const pushChunk = (chunk: Uint8Array) => {
    chunks.push(chunk);
    cursor += chunk.length;
  };

  pushChunk(header);

  offsets.push(cursor);
  pushChunk(obj1);

  offsets.push(cursor);
  pushChunk(obj2);

  offsets.push(cursor);
  pushChunk(obj3);

  offsets.push(cursor);
  pushChunk(obj4Head);
  pushChunk(jpegBytes);
  pushChunk(obj4Tail);

  offsets.push(cursor);
  pushChunk(obj5);

  const xrefOffset = cursor;
  let xref = `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  xref += `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  pushChunk(enc.encode(xref));

  const combined = new Uint8Array(cursor);
  let writePos = 0;
  for (const ch of chunks) {
    combined.set(ch, writePos);
    writePos += ch.length;
  }
  return new Blob([combined], { type: 'application/pdf' });
};

const loadImageWithTimeout = (src: string, timeoutMs = 1500): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => {
      resolve(null);
    }, timeoutMs);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
};

const drawCalligraphicSignature = (
  ctx: CanvasRenderingContext2D,
  name: string,
  centerX: number,
  baselineY: number,
  variant: 'PRINCIPAL' | 'TEACHER'
) => {
  ctx.save();
  ctx.strokeStyle = '#0F2B46';
  ctx.fillStyle = '#0F2B46';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Deterministic pseudo-random helper based on signer's name
  const seed = name.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 17);
  const w = 310;
  const startX = centerX - w / 2;

  ctx.beginPath();
  if (variant === 'PRINCIPAL') {
    // Bold sweeping "Dr. Mehta" calligraphic flourish
    ctx.lineWidth = 4.6;
    ctx.moveTo(startX + 18, baselineY - 12);
    ctx.bezierCurveTo(startX + 4, baselineY - 64, startX + 74, baselineY - 76, startX + 66, baselineY - 18);
    ctx.bezierCurveTo(startX + 62, baselineY + 4, startX + 26, baselineY - 2, startX + 44, baselineY - 26);
    ctx.quadraticCurveTo(startX + 78, baselineY - 40, startX + 94, baselineY - 16);
    ctx.quadraticCurveTo(startX + 104, baselineY - 28, startX + 118, baselineY - 16);
    // Rising 'M' stem
    ctx.moveTo(startX + 132, baselineY - 8);
    ctx.bezierCurveTo(startX + 144, baselineY - 78, startX + 162, baselineY - 66, startX + 166, baselineY - 16);
    ctx.bezierCurveTo(startX + 174, baselineY - 64, startX + 194, baselineY - 62, startX + 198, baselineY - 14);
    ctx.bezierCurveTo(startX + 214, baselineY - 38, startX + 226, baselineY - 10, startX + 238, baselineY - 28);
    ctx.bezierCurveTo(startX + 250, baselineY - 46, startX + 262, baselineY - 12, startX + 286, baselineY - 22);
    ctx.stroke();

    // Signature underline swoosh
    ctx.beginPath();
    ctx.lineWidth = 3.2;
    ctx.moveTo(startX + 24, baselineY + 4);
    ctx.quadraticCurveTo(centerX + 10, baselineY - 6, startX + 292, baselineY - 2);
    ctx.stroke();

    // Initial dot flourish
    ctx.beginPath();
    ctx.arc(startX + 114, baselineY - 12, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Distinct cursive teacher signature seeded from teacherName
    const amp = 26 + (seed % 18);
    const slant = (seed % 15) - 7;
    ctx.lineWidth = 4.2;
    ctx.moveTo(startX + 16, baselineY - 16);
    ctx.bezierCurveTo(
      startX + 18 + slant,
      baselineY - 66,
      startX + 68,
      baselineY - 68,
      startX + 58,
      baselineY - 14
    );
    ctx.quadraticCurveTo(startX + 76, baselineY - amp - 12, startX + 94, baselineY - 16);
    ctx.quadraticCurveTo(startX + 112, baselineY - 36, startX + 128, baselineY - 14);
    ctx.bezierCurveTo(
      startX + 142,
      baselineY - 58,
      startX + 168,
      baselineY - 52,
      startX + 174,
      baselineY - 14
    );
    ctx.quadraticCurveTo(startX + 196, baselineY - 34, startX + 216, baselineY - 18);
    ctx.quadraticCurveTo(startX + 236, baselineY - 38, startX + 258, baselineY - 16);
    ctx.quadraticCurveTo(startX + 276, baselineY - 24, startX + 296, baselineY - 30);
    ctx.stroke();

    ctx.beginPath();
    ctx.lineWidth = 2.8;
    ctx.moveTo(startX + 40, baselineY + 3);
    ctx.quadraticCurveTo(centerX, baselineY - 5, startX + 286, baselineY - 4);
    ctx.stroke();
  }
  ctx.restore();
};

const drawGoldSeal = (ctx: CanvasRenderingContext2D, cx: number, cy: number) => {
  ctx.save();

  // Dual Navy & Gold Ribbon Tails below seal
  ctx.fillStyle = '#0E2C48';
  ctx.beginPath();
  ctx.moveTo(cx - 42, cy + 48);
  ctx.lineTo(cx - 70, cy + 146);
  ctx.lineTo(cx - 34, cy + 124);
  ctx.lineTo(cx - 10, cy + 148);
  ctx.lineTo(cx - 6, cy + 54);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#176B87';
  ctx.beginPath();
  ctx.moveTo(cx + 6, cy + 54);
  ctx.lineTo(cx + 10, cy + 148);
  ctx.lineTo(cx + 34, cy + 124);
  ctx.lineTo(cx + 70, cy + 146);
  ctx.lineTo(cx + 42, cy + 48);
  ctx.closePath();
  ctx.fill();

  // Gold ribbon edge trim
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Scalloped 24-point Gold Rosette
  const outerR = 92;
  const innerR = 80;
  const points = 24;
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - 22, cy - 24, 10, cx, cy, outerR);
  grad.addColorStop(0, '#FFF1A8');
  grad.addColorStop(0.45, '#E2B842');
  grad.addColorStop(1, '#A67812');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8B6209';
  ctx.stroke();

  // Inner embossed circles
  ctx.beginPath();
  ctx.arc(cx, cy, 66, 0, Math.PI * 2);
  ctx.fillStyle = '#0E2C48';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#F7DF88';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#D4AF37';
  ctx.stroke();

  // Seal typography
  ctx.fillStyle = '#FBE69B';
  ctx.textAlign = 'center';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('CASPA ACADEMY', cx, cy - 22);
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText('OFFICIAL SEAL', cx, cy + 5);
  ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillStyle = '#FBE69B';
  ctx.fillText('★ EST. 1998 ★', cx, cy + 28);

  ctx.restore();
};

const drawWrappedCanvasText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): number => {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
    } else {
      if (line) lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);

  let y = startY;
  for (const l of lines.slice(0, 3)) {
    ctx.fillText(l, centerX, y);
    y += lineHeight;
  }
  return y;
};

export const downloadCertificatePdf = async (params: CertificateDownloadParams): Promise<void> => {
  const {
    title,
    subtitle,
    category,
    ranking,
    awardYear,
    studentName = 'Elena Vance',
    studentId = 'CASPA-2026-0891',
    grade = 'Grade 9B',
    rollNo,
    certificateId,
    issuedDate = 'Academic Session ' + awardYear,
    schoolName = 'CASPA INTERNATIONAL ACADEMY',
    principalName = 'Dr. Mehta',
    principalTitle = 'Principal & Executive Head',
    teacherName = 'Mrs. Eleanor Oswald',
    teacherTitle = 'Class Teacher & Faculty Mentor',
  } = params;

  const credentialId =
    certificateId ||
    `CASPA-CERT-${awardYear.replace(/[^0-9]/g, '') || '2025'}-${Math.abs(
      (title + studentName).split('').reduce((acc, c) => acc + c.charCodeAt(0), 1041)
    )}`;

  // High-DPI Landscape Canvas (US Letter Landscape 792x612 @ 3x = 2376x1836)
  const width = 2376;
  const height = 1836;
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas ? canvas.getContext('2d') : null;

  if (canvas && ctx) {
    canvas.width = width;
    canvas.height = height;

    const logoImg = await loadImageWithTimeout('/assets/aistudio/caspa_logo_7f187f6a.png');

    // 1. Warm Ivory Parchment Base + Soft Center Glow
    ctx.fillStyle = '#FCF9F0';
    ctx.fillRect(0, 0, width, height);

    const bgGrad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      120,
      width / 2,
      height / 2,
      width * 0.65
    );
    bgGrad.addColorStop(0, '#FFFFFF');
    bgGrad.addColorStop(0.65, '#FCF9F0');
    bgGrad.addColorStop(1, '#F3EBD8');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle Security Watermark Pattern
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 10);
    ctx.fillStyle = 'rgba(14, 44, 72, 0.025)';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    for (let wy = -900; wy <= 900; wy += 190) {
      for (let wx = -1200; wx <= 1200; wx += 740) {
        ctx.fillText('CASPA INTERNATIONAL ACADEMY • VERIFIED HONOR', wx, wy);
      }
    }
    ctx.restore();

    // Ghosted Center Crest Watermark
    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.055;
      ctx.drawImage(logoImg, width / 2 - 340, height / 2 - 300, 680, 680);
      ctx.restore();
    }

    // 2. Triple Regal Borders (Outer Navy, Middle Antique Gold, Inner Teal/Navy Filigree)
    ctx.strokeStyle = '#0E2C48';
    ctx.lineWidth = 22;
    ctx.strokeRect(48, 48, width - 96, height - 96);

    ctx.strokeStyle = '#C89E2B';
    ctx.lineWidth = 7;
    ctx.strokeRect(76, 76, width - 152, height - 152);

    ctx.strokeStyle = '#176B87';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(94, 94, width - 188, height - 188);

    // Ornate Corner Medallions
    const corners: [number, number, number, number][] = [
      [94, 94, 1, 1],
      [width - 94, 94, -1, 1],
      [94, height - 94, 1, -1],
      [width - 94, height - 94, -1, -1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.save();
      ctx.strokeStyle = '#C89E2B';
      ctx.fillStyle = '#0E2C48';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * 92);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * 92, cy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + dx * 24, cy + dy * 24, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#C89E2B';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0E2C48';
      ctx.stroke();
      ctx.restore();
    }

    // 3. Top Corner Official IDs (Certificate ID & Student ID)
    ctx.save();
    // Top-Left Certificate ID Pill
    ctx.fillStyle = '#F3F7FA';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.fillRect(138, 128, 490, 74);
    ctx.strokeRect(138, 128, 490, 74);
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('OFFICIAL CERTIFICATE ID', 162, 155);
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(credentialId, 162, 188);

    // Top-Right Student ID & Issue Date Pill
    ctx.fillStyle = '#F3F7FA';
    ctx.fillRect(width - 628, 128, 490, 74);
    ctx.strokeRect(width - 628, 128, 490, 74);
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`ISSUED: ${issuedDate.toUpperCase()}`, width - 162, 155);
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(`STUDENT ID: ${studentId}`, width - 162, 188);
    ctx.restore();

    // 4. School Logo Above + School Name Header
    const logoCenterY = 226;
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, logoCenterY, 96, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#C89E2B';
    ctx.stroke();

    if (logoImg) {
      ctx.beginPath();
      ctx.arc(width / 2, logoCenterY, 88, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, width / 2 - 84, logoCenterY - 84, 168, 168);
    } else {
      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CASPA', width / 2, logoCenterY + 14);
    }
    ctx.restore();

    // School Title directly below Logo
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 54px Georgia, "Times New Roman", serif';
    ctx.fillText(schoolName.toUpperCase(), width / 2, 384);

    ctx.fillStyle = '#475569';
    ctx.font = '600 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      'CASPA CENTRAL CAMPUS (MAIN)  •  AFFILIATED TO CENTRAL ACADEMIC & HONORS BOARD  •  EST. 1998',
      width / 2,
      422
    );

    // Decorative Gold Divider Bar
    ctx.fillStyle = '#C89E2B';
    ctx.fillRect(width / 2 - 420, 444, 840, 4);
    ctx.save();
    ctx.translate(width / 2, 446);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.restore();

    // 5. Main Certificate Title
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 74px Georgia, "Times New Roman", serif';
    ctx.fillText('CERTIFICATE OF ACHIEVEMENT', width / 2, 540);

    // Category Ribbon Badge
    const ribbonText = `★  ${category.toUpperCase()} HONORS & MERIT DISTINCTION  ★`;
    ctx.font = 'bold 24px "Helvetica Neue", Arial, sans-serif';
    const ribbonW = Math.max(540, ctx.measureText(ribbonText).width + 90);
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(width / 2 - ribbonW / 2, 566, ribbonW, 50);
    ctx.strokeStyle = '#C89E2B';
    ctx.lineWidth = 3;
    ctx.strokeRect(width / 2 - ribbonW / 2, 566, ribbonW, 50);
    ctx.fillStyle = '#FCE8A6';
    ctx.fillText(ribbonText, width / 2, 599);

    // 6. Citation & Student Spotlight
    ctx.fillStyle = '#475569';
    ctx.font = 'italic 30px Georgia, serif';
    ctx.fillText('This is to proudly certify that', width / 2, 682);

    ctx.fillStyle = '#125870';
    ctx.font = 'italic bold 86px Georgia, "Times New Roman", serif';
    ctx.fillText(studentName, width / 2, 782);

    // Gold flourish rule under student name
    ctx.fillStyle = '#C89E2B';
    ctx.fillRect(width / 2 - 410, 804, 820, 3);

    const rollText = rollNo ? `   •   Roll No.: ${rollNo}` : '';
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 25px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `Student ID: ${studentId}   •   Class / Grade: ${grade}${rollText}`,
      width / 2,
      850
    );

    ctx.fillStyle = '#475569';
    ctx.font = '30px Georgia, serif';
    ctx.fillText(
      'has been conferred this honor in recognition of exemplary dedication and distinction in',
      width / 2,
      914
    );

    // Honor Title & Citation Panel
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(240, 948, width - 480, 224);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(240, 948, width - 480, 224);

    // Accent left & right gold strips on citation panel
    ctx.fillStyle = '#C89E2B';
    ctx.fillRect(240, 948, 12, 224);
    ctx.fillRect(width - 252, 948, 12, 224);

    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 50px Georgia, "Times New Roman", serif';
    ctx.fillText(title, width / 2, 1018);

    ctx.fillStyle = '#334155';
    ctx.font = '28px Georgia, serif';
    drawWrappedCanvasText(ctx, subtitle, width / 2, 1068, width - 580, 36);

    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 26px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `Distinction / Standing: ${ranking}   |   Academic Session: ${awardYear}`,
      width / 2,
      1144
    );

    // 7. Bottom Signatories & Gold Seal Row
    const sigLineY = 1485;
    const leftSigX = 485;
    const centerSealX = width / 2;
    const rightSigX = width - 485;

    // Left: Particular Teacher Name & Signature
    drawCalligraphicSignature(ctx, teacherName, leftSigX, sigLineY - 22, 'TEACHER');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(leftSigX - 240, sigLineY);
    ctx.lineTo(leftSigX + 240, sigLineY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText(teacherName, leftSigX, sigLineY + 46);
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(teacherTitle, leftSigX, sigLineY + 82);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('VERIFIED TEACHER SIGNATORY', leftSigX, sigLineY + 114);

    // Center: Gold Embossed School Seal
    drawGoldSeal(ctx, centerSealX, sigLineY - 25);

    // Right: Principal Name & Signature (Dr. Mehta)
    drawCalligraphicSignature(ctx, principalName, rightSigX, sigLineY - 22, 'PRINCIPAL');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rightSigX - 240, sigLineY);
    ctx.lineTo(rightSigX + 240, sigLineY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 31px Georgia, serif';
    ctx.fillText(principalName, rightSigX, sigLineY + 46);
    ctx.fillStyle = '#475569';
    ctx.font = '600 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(principalTitle, rightSigX, sigLineY + 82);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('HEAD OF INSTITUTION', rightSigX, sigLineY + 114);

    // 8. Bottom Verification Footer
    ctx.fillStyle = '#64748B';
    ctx.font = '600 20px "Courier New", monospace';
    ctx.fillText(
      `CREDENTIAL ID: ${credentialId}  •  STUDENT ID: ${studentId}  •  AUTHENTICATED BY CASPA HONORS REGISTRY`,
      width / 2,
      1702
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64Part = dataUrl.split(',')[1];
    if (base64Part) {
      const binaryStr = atob(base64Part);
      const jpegBytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        jpegBytes[i] = binaryStr.charCodeAt(i);
      }
      const pdfBlob = buildImagePdfBlob(jpegBytes, width, height, 792, 612);
      triggerBlobDownload(pdfBlob, `Certificate_${title}_${studentName}.pdf`);
      return;
    }
  }

  // Fallback portrait PDF vector stream if canvas is unavailable
  const commands: string[] = [];
  commands.push('0.08 0.16 0.30 RG 4 w 28 28 556 736 re S');
  commands.push('0.85 0.65 0.13 RG 1.5 w 36 36 540 720 re S');
  commands.push('0.09 0.42 0.53 rg 36 666 540 90 re f');
  commands.push(`BT /F2 18 Tf 1 1 1 rg 125 720 Td (${sanitizePdfText(schoolName)}) Tj ET`);
  commands.push(`BT /F2 9 Tf 0.98 0.84 0.35 rg 170 680 Td (${sanitizePdfText(`CERTIFICATE ID: ${credentialId}  |  STUDENT ID: ${studentId}`)}) Tj ET`);
  commands.push('BT /F2 24 Tf 0.08 0.16 0.30 rg 110 605 Td (CERTIFICATE OF ACHIEVEMENT) Tj ET');
  commands.push(`BT /F2 24 Tf 0.09 0.42 0.53 rg 160 510 Td (${sanitizePdfText(studentName.toUpperCase())}) Tj ET`);
  commands.push(`BT /F1 11 Tf 0.35 0.42 0.50 rg 190 486 Td (${sanitizePdfText(`Class: ${grade} | ID: ${studentId}`)}) Tj ET`);
  commands.push(`BT /F2 16 Tf 0.08 0.16 0.30 rg 90 412 Td (${sanitizePdfText(title)}) Tj ET`);
  commands.push(`BT /F1 11 Tf 0.15 0.25 0.35 rg 90 388 Td (${sanitizePdfText(subtitle)}) Tj ET`);
  commands.push(`BT /F2 11 Tf 0.09 0.42 0.53 rg 90 364 Td (${sanitizePdfText(`${ranking} | ${category} | ${awardYear}`)}) Tj ET`);
  commands.push('0.40 0.45 0.52 RG 1 w 80 155 180 0 re S');
  commands.push(`BT /F2 11 Tf 0.08 0.16 0.30 rg 100 138 Td (${sanitizePdfText(teacherName)}) Tj ET`);
  commands.push(`BT /F1 9 Tf 0.40 0.45 0.52 rg 100 124 Td (${sanitizePdfText(teacherTitle)}) Tj ET`);
  commands.push('0.40 0.45 0.52 RG 1 w 352 155 180 0 re S');
  commands.push(`BT /F2 11 Tf 0.08 0.16 0.30 rg 390 138 Td (${sanitizePdfText(principalName)}) Tj ET`);
  commands.push(`BT /F1 9 Tf 0.40 0.45 0.52 rg 382 124 Td (${sanitizePdfText(principalTitle)}) Tj ET`);

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(blob, `Certificate_${title}_${studentName}.pdf`);
};

export interface SubjectMarkRow {
  subject: string;
  teacher: string;
  score: number;
  total: number;
  grade: string;
  feedback: string;
}

export interface ReportCardOptions {
  studentId?: string;
  className?: string;
  division?: string;
  rollNo?: string | number;
  classTeacherName?: string;
  principalName?: string;
  schoolName?: string;
  academicYear?: string;
  termLabel?: string;
  attendancePercent?: string;
  gpa?: string;
  rank?: string;
  reportCardId?: string;
  issuedDate?: string;
  guardianName?: string;
}

const parseClassAndDivision = (
  gradeStr: string,
  explicitClass?: string,
  explicitDivision?: string
): { className: string; division: string } => {
  if (explicitClass && explicitDivision) {
    return { className: explicitClass, division: explicitDivision };
  }
  const numMatch = gradeStr.match(/(?:Grade|Class)?\s*(\d{1,2})/i);
  const className = explicitClass || (numMatch ? `Grade ${numMatch[1]}` : gradeStr.split('•')[0].trim());
  const divMatch =
    gradeStr.match(/Division\s*[:\-]?\s*([A-Za-z]+)/i) ||
    gradeStr.match(/\b\d{1,2}\s*[-\s]?\s*([A-Za-z]+)\b/);
  const division = explicitDivision || (divMatch ? divMatch[1].toUpperCase() : 'B');
  return { className, division };
};

export const downloadReportCardPdf = async (
  studentName: string,
  grade: string,
  subjectMarks: SubjectMarkRow[],
  options: ReportCardOptions = {}
): Promise<void> => {
  const { className, division } = parseClassAndDivision(
    grade,
    options.className,
    options.division
  );

  const rollMatch = grade.match(/Roll\s*(?:No\.?)?\s*[:#]?\s*(\d+)/i);
  const rollNo = options.rollNo ?? (rollMatch ? rollMatch[1] : '14');
  const studentId = options.studentId || `CASPA-2026-${String(rollNo).padStart(4, '0')}`;
  const classTeacherName = options.classTeacherName || 'Mrs. Eleanor Oswald';
  const principalName = options.principalName || 'Dr. Mehta';
  const schoolName = options.schoolName || 'CASPA INTERNATIONAL ACADEMY';
  const academicYear = options.academicYear || '2025 – 2026';
  const termLabel = options.termLabel || 'Term 2 / Fall Semester Examination';
  const attendancePercent = options.attendancePercent || '96.8%';
  const gpa = options.gpa || '3.90 / 4.00';
  const rank = options.rank || '#2 in Class';
  const issuedDate = options.issuedDate || 'Dec 11, 2026';
  const guardianName = options.guardianName || 'Registered Parent / Guardian';
  const reportCardId =
    options.reportCardId ||
    `CASPA-RC-2026-${String(rollNo).padStart(2, '0')}-${division}`;

  const totalObtained = subjectMarks.reduce((sum, r) => sum + r.score, 0);
  const totalMax = subjectMarks.reduce((sum, r) => sum + r.total, 0) || 100;
  const aggregatePct = ((totalObtained / totalMax) * 100).toFixed(1);
  const overallGrade =
    Number(aggregatePct) >= 90
      ? 'A+ (DISTINCTION)'
      : Number(aggregatePct) >= 80
      ? 'A (FIRST CLASS)'
      : Number(aggregatePct) >= 70
      ? 'B+ (MERIT)'
      : 'B (PASS)';

  // High-DPI US Letter Portrait (612x792 pt @ 3x = 1836x2376 px)
  const width = 1836;
  const height = 2376;
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas ? canvas.getContext('2d') : null;

  if (canvas && ctx) {
    canvas.width = width;
    canvas.height = height;

    const logoImg = await loadImageWithTimeout('/assets/aistudio/caspa_logo_7f187f6a.png');

    // 1. Crisp Official Ivory/White Paper Background
    ctx.fillStyle = '#FDFBF7';
    ctx.fillRect(0, 0, width, height);

    // Subtle Center Crest Watermark
    if (logoImg) {
      ctx.save();
      ctx.globalAlpha = 0.045;
      ctx.drawImage(logoImg, width / 2 - 340, height / 2 - 220, 680, 680);
      ctx.restore();
    }

    // 2. Formal Double Borders (Navy + Antique Gold)
    ctx.strokeStyle = '#0E2C48';
    ctx.lineWidth = 18;
    ctx.strokeRect(42, 42, width - 84, height - 84);

    ctx.strokeStyle = '#C89E2B';
    ctx.lineWidth = 5;
    ctx.strokeRect(66, 66, width - 132, height - 132);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(80, 80, width - 160, height - 160);

    // 3. Top Header Band (Logo Above School Name)
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(80, 80, width - 160, 352);

    // Gold Accent Trim under header
    ctx.fillStyle = '#C89E2B';
    ctx.fillRect(80, 432, width - 160, 8);

    // Top-left & Top-right Document IDs inside header
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`REPORT ID: ${reportCardId}`, 114, 122);
    ctx.textAlign = 'right';
    ctx.fillText(`ISSUED: ${issuedDate.toUpperCase()}`, width - 114, 122);

    // Circular White Emblem with School Logo Above School Name
    const logoY = 178;
    ctx.save();
    ctx.beginPath();
    ctx.arc(width / 2, logoY, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#C89E2B';
    ctx.stroke();

    if (logoImg) {
      ctx.beginPath();
      ctx.arc(width / 2, logoY, 68, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, width / 2 - 66, logoY - 66, 132, 132);
    } else {
      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 34px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CASPA', width / 2, logoY + 12);
    }
    ctx.restore();

    // School Name directly below Logo
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 48px Georgia, "Times New Roman", serif';
    ctx.fillText(schoolName.toUpperCase(), width / 2, 306);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      'CASPA CENTRAL CAMPUS (MAIN)  •  AFFILIATED TO CENTRAL ACADEMIC & EXAMINATION BOARD  •  EST. 1998',
      width / 2,
      342
    );

    // Report Card Banner Strip
    ctx.fillStyle = '#176B87';
    ctx.fillRect(280, 366, width - 560, 48);
    ctx.strokeStyle = '#C89E2B';
    ctx.lineWidth = 2;
    ctx.strokeRect(280, 366, width - 560, 48);
    ctx.fillStyle = '#FCE8A6';
    ctx.font = 'bold 24px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(`OFFICIAL ACADEMIC REPORT CARD  •  ${academicYear}`, width / 2, 398);

    // Term sub-header strip
    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(108, 462, width - 216, 46);
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      `${termLabel.toUpperCase()}   |   STREAM: SENIOR SECONDARY & HONORS`,
      width / 2,
      493
    );

    // 4. Student Profile Metadata Box (Explicitly showing Class & Division A/B/C)
    const boxX = 108;
    const boxY = 532;
    const boxW = width - 216;
    const boxH = 216;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(boxX, boxY, boxW, boxH);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);

    // Left accent bar
    ctx.fillStyle = '#176B87';
    ctx.fillRect(boxX, boxY, 10, boxH);

    const drawField = (label: string, value: string, fx: number, fy: number, highlight = false) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 18px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(label.toUpperCase(), fx, fy);
      ctx.fillStyle = highlight ? '#125870' : '#0E2C48';
      ctx.font = highlight
        ? 'bold 27px Georgia, serif'
        : 'bold 24px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(value, fx, fy + 33);
    };

    // Row 1 inside Student Card
    drawField('Student Full Name', studentName, boxX + 36, boxY + 42, true);
    drawField('Student Admission ID', studentId, boxX + 590, boxY + 42);
    drawField('Class & Division', `${className}  —  Division ${division}`, boxX + 1090, boxY + 42, true);

    // Divider between rows
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(boxX + 32, boxY + 106);
    ctx.lineTo(boxX + boxW - 32, boxY + 106);
    ctx.stroke();

    // Row 2 inside Student Card
    drawField('Roll Number', `Roll No. ${rollNo}`, boxX + 36, boxY + 144);
    drawField('Class Teacher', classTeacherName, boxX + 340, boxY + 144);
    drawField('Parent / Guardian', guardianName, boxX + 780, boxY + 144);
    drawField('Attendance', attendancePercent, boxX + 1290, boxY + 144);

    // 5. Subject Marks & Evaluation Table
    const tableX = 108;
    let tableY = 782;
    const tableW = width - 216;

    // Column X offsets
    const colSubject = tableX + 26;
    const colTeacher = tableX + 430;
    const colMax = tableX + 820;
    const colScore = tableX + 985;
    const colPct = tableX + 1155;
    const colGrade = tableX + 1340;
    const colStatus = tableX + 1475;

    // Table Header Bar
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(tableX, tableY, tableW, 56);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('SUBJECT', colSubject, tableY + 36);
    ctx.fillText('SUBJECT TEACHER', colTeacher, tableY + 36);
    ctx.fillText('MAX', colMax, tableY + 36);
    ctx.fillText('MARKS', colScore, tableY + 36);
    ctx.fillText('PERCENT', colPct, tableY + 36);
    ctx.fillText('GRADE', colGrade, tableY + 36);
    ctx.fillText('STATUS', colStatus, tableY + 36);

    tableY += 56;
    const rowH = 122;

    subjectMarks.forEach((row, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(tableX, tableY, tableW, rowH);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(tableX, tableY, tableW, rowH);

      const pct = ((row.score / (row.total || 100)) * 100).toFixed(0);

      // Primary row text
      ctx.textAlign = 'left';
      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 24px Georgia, serif';
      ctx.fillText(row.subject, colSubject, tableY + 46);

      ctx.fillStyle = '#334155';
      ctx.font = '600 22px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(row.teacher, colTeacher, tableY + 46);

      ctx.fillStyle = '#475569';
      ctx.font = '600 22px "Courier New", monospace';
      ctx.fillText(String(row.total), colMax + 10, tableY + 46);

      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 25px "Courier New", monospace';
      ctx.fillText(String(row.score), colScore + 12, tableY + 46);

      ctx.fillStyle = '#176B87';
      ctx.font = 'bold 23px "Courier New", monospace';
      ctx.fillText(`${pct}%`, colPct + 14, tableY + 46);

      // Grade pill
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(colGrade, tableY + 18, 86, 40);
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(colGrade, tableY + 18, 86, 40);
      ctx.fillStyle = '#0369A1';
      ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(row.grade, colGrade + 43, tableY + 46);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#047857';
      ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText('PASS', colStatus, tableY + 46);

      // Teacher Evaluation Remark Sub-line
      ctx.fillStyle = '#64748B';
      ctx.font = 'italic 20px Georgia, serif';
      ctx.fillText(`Faculty Remark: "${row.feedback}"`, colSubject, tableY + 92);

      tableY += rowH;
    });

    // 6. Grand Total & Result Strip
    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(tableX, tableY, tableW, 82);
    ctx.strokeStyle = '#0E2C48';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(tableX, tableY, tableW, 82);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 23px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(`GRAND TOTAL: ${totalObtained} / ${totalMax}`, tableX + 26, tableY + 50);
    ctx.fillStyle = '#176B87';
    ctx.fillText(`AGGREGATE: ${aggregatePct}%`, tableX + 410, tableY + 50);
    ctx.fillText(`GPA: ${gpa}  (${rank})`, tableX + 730, tableY + 50);
    ctx.fillStyle = '#047857';
    ctx.fillText(`RESULT: ${overallGrade}`, tableX + 1140, tableY + 50);

    // 7. Co-Scholastic Remarks & Official Grading Scale Key
    const remarkBoxY = tableY + 110;
    const leftBoxW = 940;
    const rightBoxW = tableW - leftBoxW - 30;

    // Left: Class Teacher General Remark & Conduct
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tableX, remarkBoxY, leftBoxW, 185);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(tableX, remarkBoxY, leftBoxW, 185);

    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('CLASS TEACHER OBSERVATION & CO-SCHOLASTIC STANDING', tableX + 24, remarkBoxY + 38);

    ctx.fillStyle = '#334155';
    ctx.font = '21px Georgia, serif';
    ctx.fillText(
      `• Conduct & Discipline: Exemplary (A+)   •   Class Participation: Outstanding`,
      tableX + 24,
      remarkBoxY + 80
    );
    ctx.fillText(
      `• Remarks (${className} Div. ${division}): "${studentName.split(' ')[0]} has demonstrated remarkable analytical rigor`,
      tableX + 24,
      remarkBoxY + 120
    );
    ctx.fillText(
      `  and consistent excellence across Term 2 assessments. Promoted / Distinction Standing."`,
      tableX + 24,
      remarkBoxY + 154
    );

    // Right: Grading Scale Legend
    const legendX = tableX + leftBoxW + 30;
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(legendX, remarkBoxY, rightBoxW, 185);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(legendX, remarkBoxY, rightBoxW, 185);

    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('INSTITUTIONAL GRADING SCALE', legendX + 24, remarkBoxY + 38);

    ctx.fillStyle = '#334155';
    ctx.font = '600 19px "Courier New", monospace';
    ctx.fillText('A+ : 95% – 100%   (Distinction)', legendX + 24, remarkBoxY + 76);
    ctx.fillText('A  : 85% – 94%    (Exemplary)', legendX + 24, remarkBoxY + 106);
    ctx.fillText('B+ : 75% – 84%    (Merit)', legendX + 24, remarkBoxY + 136);
    ctx.fillText('B  : 60% – 74%    (Proficient)', legendX + 24, remarkBoxY + 166);

    // 8. Official Signatories & Gold Seal Row
    const sigY = 2050;
    const leftSigX = 365;
    const centerSealX = width / 2;
    const rightSigX = width - 365;

    // Class Teacher Signature (Left)
    drawCalligraphicSignature(ctx, classTeacherName, leftSigX, sigY - 18, 'TEACHER');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftSigX - 210, sigY);
    ctx.lineTo(leftSigX + 210, sigY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(classTeacherName, leftSigX, sigY + 42);
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(`Class Teacher • ${className} (Div. ${division})`, leftSigX, sigY + 74);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 17px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('VERIFIED CLASS TEACHER SIGNATURE', leftSigX, sigY + 102);

    // Official School Seal (Center)
    drawGoldSeal(ctx, centerSealX, sigY - 22);

    // Principal Signature (Right)
    drawCalligraphicSignature(ctx, principalName, rightSigX, sigY - 18, 'PRINCIPAL');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rightSigX - 210, sigY);
    ctx.lineTo(rightSigX + 210, sigY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText(principalName, rightSigX, sigY + 42);
    ctx.fillStyle = '#475569';
    ctx.font = '600 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('Principal & Executive Head', rightSigX, sigY + 74);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 17px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('CASPA INTERNATIONAL ACADEMY', rightSigX, sigY + 102);

    // 9. Bottom Verification Strip
    ctx.fillStyle = '#64748B';
    ctx.font = '600 18px "Courier New", monospace';
    ctx.fillText(
      `OFFICIAL REPORT CARD ID: ${reportCardId}  •  STUDENT ID: ${studentId}  •  ${className.toUpperCase()} DIV ${division}  •  CONTROLLER OF EXAMINATIONS`,
      width / 2,
      2252
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64Part = dataUrl.split(',')[1];
    if (base64Part) {
      const binaryStr = atob(base64Part);
      const jpegBytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        jpegBytes[i] = binaryStr.charCodeAt(i);
      }
      const pdfBlob = buildImagePdfBlob(jpegBytes, width, height, 612, 792);
      triggerBlobDownload(pdfBlob, `Official_Report_Card_${className}_Div_${division}_${studentName}.pdf`);
      return;
    }
  }

  // Pure PDF vector fallback
  const commands: string[] = [];
  commands.push('0.09 0.42 0.53 rg 36 700 540 58 re f');
  commands.push(`BT /F2 16 Tf 1 1 1 rg 48 734 Td (${sanitizePdfText(`${schoolName} - OFFICIAL REPORT CARD`)}) Tj ET`);
  commands.push(`BT /F1 10 Tf 0.90 0.96 0.98 rg 48 714 Td (${sanitizePdfText(`${termLabel} | ${academicYear} | ID: ${reportCardId}`)}) Tj ET`);
  commands.push('0.95 0.97 0.98 rg 36 632 540 56 re f');
  commands.push('0.82 0.86 0.90 RG 1 w 36 632 540 56 re S');
  commands.push(`BT /F2 11 Tf 0.08 0.16 0.30 rg 48 668 Td (${sanitizePdfText(`Student: ${studentName} (${studentId})`)}) Tj ET`);
  commands.push(`BT /F1 10 Tf 0.25 0.32 0.42 rg 48 648 Td (${sanitizePdfText(`Class: ${className} | Division: ${division} | Roll No.: ${rollNo}`)}) Tj ET`);
  commands.push(`BT /F2 11 Tf 0.08 0.48 0.28 rg 340 668 Td (${sanitizePdfText(`GPA: ${gpa} (${rank})`)}) Tj ET`);
  commands.push(`BT /F2 10 Tf 0.09 0.42 0.53 rg 340 648 Td (${sanitizePdfText(`Total: ${totalObtained}/${totalMax} (${aggregatePct}%)`)}) Tj ET`);

  let y = 574;
  for (const row of subjectMarks) {
    commands.push('0.90 0.92 0.95 RG 0.7 w 36 ' + (y - 12) + ' 540 36 re S');
    commands.push(`BT /F2 10 Tf 0.08 0.16 0.30 rg 46 ${y + 6} Td (${sanitizePdfText(row.subject)}) Tj ET`);
    commands.push(`BT /F1 9 Tf 0.30 0.36 0.44 rg 185 ${y + 6} Td (${sanitizePdfText(row.teacher)}) Tj ET`);
    commands.push(`BT /F2 10 Tf 0.08 0.16 0.30 rg 305 ${y + 6} Td (${row.score}/${row.total}) Tj ET`);
    commands.push(`BT /F2 10 Tf 0.09 0.42 0.53 rg 375 ${y + 6} Td (${sanitizePdfText(row.grade)}) Tj ET`);
    commands.push(`BT /F1 8 Tf 0.35 0.40 0.48 rg 46 ${y - 6} Td (${sanitizePdfText(`Feedback: ${row.feedback}`)}) Tj ET`);
    y -= 42;
  }

  commands.push('0.40 0.45 0.52 RG 1 w 60 130 160 0 re S');
  commands.push(`BT /F2 10 Tf 0.08 0.16 0.30 rg 65 114 Td (${sanitizePdfText(classTeacherName)}) Tj ET`);
  commands.push(`BT /F1 8 Tf 0.40 0.45 0.52 rg 65 102 Td (${sanitizePdfText(`Class Teacher (${className} Div. ${division})`)}) Tj ET`);
  commands.push('0.40 0.45 0.52 RG 1 w 380 130 160 0 re S');
  commands.push(`BT /F2 10 Tf 0.08 0.16 0.30 rg 410 114 Td (${sanitizePdfText(principalName)}) Tj ET`);
  commands.push('BT /F1 8 Tf 0.40 0.45 0.52 rg 390 102 Td (Principal & Executive Head) Tj ET');

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(blob, `Official_Report_Card_${className}_Div_${division}_${studentName}.pdf`);
};

export const downloadStudyMaterialPdf = (params: {
  title: string;
  subject: string;
  teacher: string;
  format: string;
  studentName?: string;
}): void => {
  downloadClassNotesPdf({
    subject: params.subject,
    periodNumber: 1,
    teacher: params.teacher,
    room: 'Digital Library',
    timeRange: 'Self-Paced Study Resource',
    unitTopic: params.title,
    studentName: params.studentName || 'Elena Vance',
    grade: 'Grade 9B',
    day: 'Fall Term',
    isAiGenerated: false,
  });
};

export interface InstituteFinancePdfParams {
  fiscalYear?: string;
  principalName?: string;
  collectedMtd?: string;
  outstanding?: string;
  overdue?: string;
  collectionRate?: string;
  totalPayrollMtd?: string;
  defaulters?: {
    studentName: string;
    gradeSection: string;
    amount: string;
    status: string;
    noticeLevel: string;
  }[];
  payrollRecords?: {
    employeeId: string;
    staffName: string;
    designation: string;
    monthlySalaryFormatted: string;
    bankName: string;
    accountNumberMasked: string;
    status: string;
    utrNumber?: string;
  }[];
}

export const downloadInstituteFinancePdf = (params: InstituteFinancePdfParams = {}): void => {
  const {
    fiscalYear = 'FY 2025-2026',
    principalName = 'Dr. Mehta',
    collectedMtd = 'Rs. 18.2L (84% of Target)',
    outstanding = 'Rs. 4.6L (142 Accounts)',
    overdue = 'Rs. 1.2L (38 Accounts)',
    collectionRate = '87% (+2.4% vs Term 1)',
    totalPayrollMtd = 'Rs. 42.0L',
    defaulters = [],
    payrollRecords = [],
  } = params;

  const commands: string[] = [];

  // Header Banner
  commands.push('0.05 0.17 0.28 rg 36 698 540 60 re f');
  commands.push(
    `BT /F2 15 Tf 1 1 1 rg 48 734 Td (${sanitizePdfText(
      `CASPA INSTITUTIONAL FINANCE & PAYROLL AUDIT LEDGER (${fiscalYear})`
    )}) Tj ET`
  );
  commands.push(
    `BT /F1 9.5 Tf 0.85 0.94 0.98 rg 48 714 Td (${sanitizePdfText(
      `Authorized by: ${principalName} (Principal & Executive Head)  |  ISO 27001 Financial Governance`
    )}) Tj ET`
  );

  // Executive Summary Box
  commands.push('0.95 0.97 0.99 rg 36 624 540 62 re f');
  commands.push('0.80 0.85 0.90 RG 1 w 36 624 540 62 re S');
  commands.push('BT /F2 11 Tf 0.05 0.17 0.28 rg 48 668 Td (1. EXECUTIVE REVENUE & COLLECTION METRICS) Tj ET');
  commands.push(`BT /F1 9.5 Tf 0.15 0.25 0.35 rg 48 650 Td (${sanitizePdfText(`Collected MTD: ${collectedMtd}`)}) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.15 0.25 0.35 rg 305 650 Td (${sanitizePdfText(`Collection Rate: ${collectionRate}`)}) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.15 0.25 0.35 rg 48 634 Td (${sanitizePdfText(`Outstanding Balance: ${outstanding}`)}) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.65 0.15 0.20 rg 305 634 Td (${sanitizePdfText(`Overdue Arrears: ${overdue}  |  Payroll MTD: ${totalPayrollMtd}`)}) Tj ET`);

  let y = 598;

  // Cohort Breakdown Section
  commands.push('0.09 0.42 0.53 rg 36 ' + (y - 4) + ' 4 16 re f');
  commands.push(`BT /F2 11 Tf 0.05 0.17 0.28 rg 46 ${y} Td (2. COHORT FEE COLLECTION VELOCITY) Tj ET`);
  y -= 18;
  const cohorts = [
    'Grade 11 Cohort: 88 / 99 Scholars Paid (89% Completion) - On Track',
    'Grade 10 Cohort: 92 / 107 Scholars Paid (86% Completion) - On Track',
    'Grade 9 Cohort:  88 / 109 Scholars Paid (81% Completion) - 21 Reminders Dispatched',
    'Operating Expenses (OPEX): Utilities Rs. 3,40,000 | Science Labs Rs. 1,20,000 | Security AMC Rs. 85,000',
  ];
  for (const line of cohorts) {
    commands.push(`BT /F1 9.5 Tf 0.20 0.26 0.34 rg 48 ${y} Td (${sanitizePdfText(line)}) Tj ET`);
    y -= 14;
  }

  y -= 8;

  // Defaulters Section
  commands.push('0.09 0.42 0.53 rg 36 ' + (y - 4) + ' 4 16 re f');
  commands.push(`BT /F2 11 Tf 0.05 0.17 0.28 rg 46 ${y} Td (3. OVERDUE FEE ACCOUNTS & NOTICE LEDGER) Tj ET`);
  y -= 18;
  if (defaulters.length > 0) {
    for (const d of defaulters) {
      commands.push(
        `BT /F1 9.5 Tf 0.20 0.26 0.34 rg 48 ${y} Td (${sanitizePdfText(
          `- ${d.studentName} (${d.gradeSection}) | Due: ${d.amount} | Status: ${d.status} | Action: ${d.noticeLevel}`
        )}) Tj ET`
      );
      y -= 14;
    }
  } else {
    commands.push(`BT /F1 9.5 Tf 0.20 0.26 0.34 rg 48 ${y} Td (- All overdue accounts have been reconciled.) Tj ET`);
    y -= 14;
  }

  y -= 10;

  // Staff Payroll Summary Table
  commands.push('0.09 0.42 0.53 rg 36 ' + (y - 4) + ' 4 16 re f');
  commands.push(`BT /F2 11 Tf 0.05 0.17 0.28 rg 46 ${y} Td (4. STAFF PAYROLL SUMMARY & BANK DISBURSEMENT LEDGER) Tj ET`);
  y -= 22;

  commands.push(`0.05 0.17 0.28 rg 36 ${y - 5} 540 20 re f`);
  commands.push(`BT /F2 9 Tf 1 1 1 rg 44 ${y} Td (EMP ID & FACULTY NAME) Tj ET`);
  commands.push(`BT /F2 9 Tf 1 1 1 rg 215 ${y} Td (SALARY) Tj ET`);
  commands.push(`BT /F2 9 Tf 1 1 1 rg 290 ${y} Td (BANK ACCOUNT) Tj ET`);
  commands.push(`BT /F2 9 Tf 1 1 1 rg 435 ${y} Td (STATUS / UTR REF) Tj ET`);
  y -= 20;

  for (const p of payrollRecords) {
    if (y < 75) break;
    commands.push(`0.90 0.92 0.95 RG 0.6 w 36 ${y - 6} 540 19 re S`);
    commands.push(
      `BT /F2 8.5 Tf 0.05 0.17 0.28 rg 44 ${y} Td (${sanitizePdfText(
        `${p.employeeId} - ${p.staffName}`
      ).slice(0, 32)}) Tj ET`
    );
    commands.push(`BT /F2 8.5 Tf 0.09 0.42 0.53 rg 215 ${y} Td (${sanitizePdfText(p.monthlySalaryFormatted)}) Tj ET`);
    commands.push(
      `BT /F1 8.5 Tf 0.25 0.32 0.42 rg 290 ${y} Td (${sanitizePdfText(
        `${p.bankName} ${p.accountNumberMasked}`
      ).slice(0, 26)}) Tj ET`
    );
    const statusLabel =
      p.status === 'PAID_TO_BANK'
        ? `CREDITED (${p.utrNumber || 'NEFT'})`
        : 'PENDING DISBURSEMENT';
    commands.push(`BT /F2 8 Tf 0.08 0.45 0.28 rg 435 ${y} Td (${sanitizePdfText(statusLabel).slice(0, 24)}) Tj ET`);
    y -= 20;
  }

  // Footer
  commands.push('0.80 0.85 0.90 RG 0.8 w 36 52 540 0 re S');
  commands.push(
    `BT /F1 8 Tf 0.40 0.46 0.54 rg 36 38 Td (${sanitizePdfText(
      `Digitally Signed by ${principalName} • CASPA Institutional Finance & Bursar Office • Official PDF Export`
    )}) Tj ET`
  );

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(blob, `CASPA_Institutional_Finance_and_Payroll_${fiscalYear.replace(/\s+/g, '_')}.pdf`);
};

export interface StaffPayrollSlipParams {
  employeeId: string;
  staffName: string;
  designation: string;
  department: string;
  salaryGrade: string;
  monthlySalaryFormatted: string;
  monthlySalaryNumeric?: number;
  bankName: string;
  accountNumberMasked: string;
  ifscCode: string;
  branchName?: string;
  accountType?: string;
  micrCode?: string;
  panNumber?: string;
  uanNumber?: string;
  paidDays?: number;
  lopDays?: number;
  monthYear: string;
  status: string;
  utrNumber?: string;
  disbursedAt?: string;
}

const formatInrNumber = (amount: number): string => {
  return Math.round(amount).toLocaleString('en-IN');
};

const numberToIndianWords = (num: number): string => {
  const n = Math.round(num);
  if (n <= 0) return 'Zero Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x < 20) return ones[x];
    return `${tens[Math.floor(x / 10)]}${x % 10 ? ' ' + ones[x % 10] : ''}`;
  };

  const threeDigits = (x: number): string => {
    if (x === 0) return '';
    const h = Math.floor(x / 100);
    const rem = x % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? twoDigits(rem) : ''}`;
  };

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `Rupees ${parts.join(' ')} Only`;
};

const getBankMetadataDefaults = (bankName: string, ifscCode: string, employeeId: string) => {
  const b = bankName.toLowerCase();
  const branchMap: Record<string, { branch: string; micr: string; clearingCode: string }> = {
    hdfc: {
      branch: 'Koramangala Corporate Banking Branch, Bengaluru - 560034',
      micr: '560240012',
      clearingCode: 'HDFC-RBI-NEFT-01',
    },
    icici: {
      branch: 'M.G. Road Institutional Treasury Branch, Bengaluru - 560001',
      micr: '560229004',
      clearingCode: 'ICIC-RBI-NEFT-04',
    },
    state: {
      branch: 'Indiranagar Main Treasury Branch, Bengaluru - 560038',
      micr: '560002019',
      clearingCode: 'SBIN-RBI-NEFT-09',
    },
    axis: {
      branch: 'Residency Road Priority Banking Branch, Bengaluru - 560025',
      micr: '560211008',
      clearingCode: 'UTIB-RBI-NEFT-11',
    },
    kotak: {
      branch: 'Lavelle Road Corporate Branch, Bengaluru - 560001',
      micr: '560485003',
      clearingCode: 'KKBK-RBI-NEFT-07',
    },
  };

  const matchedKey = Object.keys(branchMap).find((k) => b.includes(k));
  const bankMeta = matchedKey
    ? branchMap[matchedKey]
    : {
        branch: `${bankName} Main Clearing Branch`,
        micr: '560000018',
        clearingCode: `${ifscCode.slice(0, 4)}-NEFT`,
      };

  const hash = employeeId.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 7), 101);
  const panSuffix = String(1000 + (hash % 8999));
  const uan = `1009${String(40000000 + (hash * 7919) % 59999999)}`;

  return {
    branch: bankMeta.branch,
    micr: bankMeta.micr,
    clearingCode: bankMeta.clearingCode,
    pan: `AAJCP${panSuffix}K`,
    uan,
  };
};

const drawBankClearingStamp = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  bankName: string,
  isPaid: boolean
) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.12);

  const primary = isPaid ? '#047857' : '#B45309';
  const fillBg = isPaid ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)';

  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.fillStyle = fillBg;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = primary;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = primary;
  ctx.stroke();

  ctx.fillStyle = primary;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(bankName.toUpperCase().slice(0, 18), 0, -40);

  ctx.font = 'bold 21px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText(isPaid ? 'NEFT CREDITED' : 'BANK QUEUED', 0, 6);

  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.fillText(isPaid ? 'VERIFIED CLEARING' : 'BATCH SCHEDULED', 0, 34);

  ctx.font = 'bold 13px "Helvetica Neue", Arial, sans-serif';
  ctx.fillText('★ CORPORATE PAY ★', 0, 56);

  ctx.restore();
};

export const downloadStaffPayrollSlipPdf = async (params: StaffPayrollSlipParams): Promise<void> => {
  const numericDigits = Number(params.monthlySalaryFormatted.replace(/[^0-9]/g, ''));
  const netPay = params.monthlySalaryNumeric && params.monthlySalaryNumeric > 0
    ? params.monthlySalaryNumeric
    : numericDigits > 0
    ? numericDigits
    : 125000;

  const isPaid = params.status === 'PAID_TO_BANK';
  const defaults = getBankMetadataDefaults(params.bankName, params.ifscCode, params.employeeId);
  const branchName = params.branchName || defaults.branch;
  const accountType = params.accountType || 'Salary Savings Account (Corporate Mandate)';
  const micrCode = params.micrCode || defaults.micr;
  const panNumber = params.panNumber || defaults.pan;
  const uanNumber = params.uanNumber || defaults.uan;
  const paidDays = params.paidDays ?? 30;
  const lopDays = params.lopDays ?? 0;

  // Exact balanced salary breakup so Gross - Deductions === Net Credited Pay
  const epfEmployee = 1800;
  const profTax = 200;
  const tdsTax = Math.round((netPay * 0.08) / 100) * 100;
  const totalDeductions = epfEmployee + profTax + tdsTax;
  const grossEarnings = netPay + totalDeductions;

  const basicPay = Math.round((grossEarnings * 0.5) / 10) * 10;
  const hraPay = Math.round((grossEarnings * 0.25) / 10) * 10;
  const academicAllowance = Math.round((grossEarnings * 0.15) / 10) * 10;
  const specialAllowance = grossEarnings - (basicPay + hraPay + academicAllowance);

  const slipId = `BSLP-${params.employeeId}-${params.monthYear.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}`;
  const utrDisplay = params.utrNumber || 'NEFT-BATCH-SCHEDULED';
  const settlementTime = params.disbursedAt || 'Scheduled for Batch Release';
  const amountWords = numberToIndianWords(netPay);

  // High-DPI US Letter Portrait Canvas (612x792 pt @ 3x = 1836x2376 px)
  const width = 1836;
  const height = 2376;
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  const ctx = canvas ? canvas.getContext('2d') : null;

  if (canvas && ctx) {
    canvas.width = width;
    canvas.height = height;

    const logoImg = await loadImageWithTimeout('/assets/aistudio/caspa_logo_7f187f6a.png');

    // 1. Crisp Bank Security Paper Background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(54, 54, width - 108, height - 108);

    // Subtle Bank Microprint Watermark
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-Math.PI / 12);
    ctx.fillStyle = 'rgba(14, 44, 72, 0.024)';
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.textAlign = 'center';
    for (let wy = -1000; wy <= 1000; wy += 190) {
      for (let wx = -1000; wx <= 1000; wx += 820) {
        ctx.fillText(`${params.bankName.toUpperCase()} • CASPA SALARY REMITTANCE ADVICE`, wx, wy);
      }
    }
    ctx.restore();

    // Outer & Inner Security Border
    ctx.strokeStyle = '#0E2C48';
    ctx.lineWidth = 10;
    ctx.strokeRect(54, 54, width - 108, height - 108);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(72, 72, width - 144, height - 144);

    // 2. Top Institutional & Bank Header Band
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(72, 72, width - 144, 240);
    ctx.fillStyle = '#176B87';
    ctx.fillRect(72, 312, width - 144, 12);

    // Left Logo Circle inside Bank Header
    const logoCx = 176;
    const logoCy = 192;
    ctx.save();
    ctx.beginPath();
    ctx.arc(logoCx, logoCy, 66, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#C89E2B';
    ctx.stroke();

    if (logoImg) {
      ctx.beginPath();
      ctx.arc(logoCx, logoCy, 60, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(logoImg, logoCx - 58, logoCy - 58, 116, 116);
    } else {
      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('CASPA', logoCx, logoCy + 10);
    }
    ctx.restore();

    // School + Bank Advice Title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.fillText('CASPA INTERNATIONAL ACADEMY', 274, 156);

    ctx.fillStyle = '#93C5FD';
    ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('PAYROLL TREASURY & BANK SALARY REMITTANCE ADVICE (FORM-16B / NEFT SLIP)', 274, 198);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '19px "Courier New", monospace';
    ctx.fillText(`SLIP REF: ${slipId}   |   PAY PERIOD: ${params.monthYear.toUpperCase()}`, 274, 236);
    ctx.fillText(`CORPORATE REMITTER: CASPA BURSAR TREASURY • ${defaults.clearingCode}`, 274, 270);

    // Top-Right Settlement Status Pill inside Header
    ctx.fillStyle = isPaid ? '#065F46' : '#92400E';
    ctx.fillRect(width - 420, 120, 312, 66);
    ctx.strokeStyle = isPaid ? '#34D399' : '#FBBF24';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(width - 420, 120, 312, 66);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(isPaid ? '✓ CREDITED TO BANK' : '⏳ PENDING RELEASE', width - 264, 161);

    // Helper for clean labeled fields
    const drawCell = (
      x: number,
      y: number,
      label: string,
      value: string,
      highlight = false,
      mono = false
    ) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#64748B';
      ctx.font = 'bold 17px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(label.toUpperCase(), x, y);
      ctx.fillStyle = highlight ? '#047857' : '#0E2C48';
      ctx.font = mono
        ? 'bold 22px "Courier New", monospace'
        : 'bold 22px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(value, x, y + 30);
    };

    // 3. Section A: Employee & Statutory Particulars
    const secAX = 104;
    const secAY = 356;
    const boxW = width - 208;

    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(secAX, secAY, boxW, 44);
    ctx.strokeStyle = '#BFDBFE';
    ctx.lineWidth = 2;
    ctx.strokeRect(secAX, secAY, boxW, 44);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('SECTION A  •  EMPLOYEE & STATUTORY PARTICULARS', secAX + 20, secAY + 29);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(secAX, secAY + 44, boxW, 210);
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(secAX, secAY + 44, boxW, 210);

    drawCell(secAX + 24, secAY + 82, 'Employee / Faculty Name', params.staffName);
    drawCell(secAX + 580, secAY + 82, 'Employee Code', params.employeeId, false, true);
    drawCell(secAX + 980, secAY + 82, 'Department', params.department);
    drawCell(secAX + 1320, secAY + 82, 'Pay Month', params.monthYear);

    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(secAX + 20, secAY + 148);
    ctx.lineTo(secAX + boxW - 20, secAY + 148);
    ctx.stroke();

    drawCell(secAX + 24, secAY + 182, 'Designation / Pay Grade', `${params.designation.slice(0, 34)} (${params.salaryGrade.split(' ')[0]} ${params.salaryGrade.split(' ')[1] || ''})`);
    drawCell(secAX + 660, secAY + 182, 'Tax PAN Number', panNumber, false, true);
    drawCell(secAX + 980, secAY + 182, 'EPF / UAN Number', uanNumber, false, true);
    drawCell(secAX + 1320, secAY + 182, 'Paid Days / LOP', `${paidDays} Days  /  ${lopDays} LOP`);

    // 4. Section B: Complete Banking & Remittance Advice (Looks like a real Bank Advice Slip)
    const secBY = 636;
    ctx.fillStyle = '#0E2C48';
    ctx.fillRect(secAX, secBY, boxW, 44);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('SECTION B  •  BENEFICIARY BANKING & NEFT / RTGS REMITTANCE ADVICE', secAX + 20, secBY + 29);

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(secAX, secBY + 44, boxW, 290);
    ctx.strokeStyle = '#0E2C48';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(secAX, secBY + 44, boxW, 290);

    // Row 1: Beneficiary Bank, Account No, IFSC, MICR
    drawCell(secAX + 24, secBY + 84, 'Beneficiary Bank Name', params.bankName);
    drawCell(secAX + 480, secBY + 84, 'Beneficiary Account Number', params.accountNumberMasked, false, true);
    drawCell(secAX + 960, secBY + 84, 'IFSC Code', params.ifscCode, false, true);
    drawCell(secAX + 1300, secBY + 84, 'MICR Clearing Code', micrCode, false, true);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(secAX + 20, secBY + 146);
    ctx.lineTo(secAX + boxW - 20, secBY + 146);
    ctx.stroke();

    // Row 2: Branch, Account Type, Mode
    drawCell(secAX + 24, secBY + 180, 'Beneficiary Bank Branch', branchName);
    drawCell(secAX + 960, secBY + 180, 'Account Type', accountType);

    ctx.beginPath();
    ctx.moveTo(secAX + 20, secBY + 242);
    ctx.lineTo(secAX + boxW - 20, secBY + 242);
    ctx.stroke();

    // Row 3: Remitter Account, Payment Mode, UTR Reference, Timestamp
    drawCell(secAX + 24, secBY + 276, 'Remitting Corporate A/C', 'HDFC Treasury •••• 9901');
    drawCell(secAX + 480, secBY + 276, 'Transfer Channel', 'RBI NEFT / Direct Mandate');
    drawCell(secAX + 960, secBY + 276, 'UTR / Bank Reference No.', utrDisplay, isPaid, true);
    drawCell(secAX + 1340, secBY + 276, 'Settlement Time', settlementTime.slice(0, 22));

    // 5. Section C: Itemized Earnings & Statutory Deductions Table
    const secCY = 1002;
    const halfW = (boxW - 24) / 2;
    const rightColX = secAX + halfW + 24;

    // Left Header: EARNINGS
    ctx.fillStyle = '#065F46';
    ctx.fillRect(secAX, secCY, halfW, 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 20px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('EARNINGS HEAD', secAX + 22, secCY + 31);
    ctx.textAlign = 'right';
    ctx.fillText('AMOUNT (INR)', secAX + halfW - 22, secCY + 31);

    // Right Header: DEDUCTIONS
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(rightColX, secCY, halfW, 48);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('STATUTORY DEDUCTIONS', rightColX + 22, secCY + 31);
    ctx.textAlign = 'right';
    ctx.fillText('AMOUNT (INR)', rightColX + halfW - 22, secCY + 31);

    const earningsRows = [
      { label: 'Basic Salary (50% of Gross)', amount: basicPay },
      { label: 'House Rent Allowance (HRA)', amount: hraPay },
      { label: 'Academic & Teaching Allowance', amount: academicAllowance },
      { label: 'Special & Conveyance Allowance', amount: specialAllowance },
    ];

    const deductionRows = [
      { label: 'Employee Provident Fund (EPF)', amount: epfEmployee },
      { label: 'Professional Tax (State Slab)', amount: profTax },
      { label: 'Income Tax Deducted at Source (TDS)', amount: tdsTax },
      { label: 'Other Advances / Loan Recovery', amount: 0 },
    ];

    let rowY = secCY + 48;
    const rowH = 74;

    for (let i = 0; i < 4; i++) {
      const eRow = earningsRows[i];
      const dRow = deductionRows[i];

      // Left cell
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(secAX, rowY, halfW, rowH);
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(secAX, rowY, halfW, rowH);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 21px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(eRow.label, secAX + 22, rowY + 44);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#0E2C48';
      ctx.font = 'bold 23px "Courier New", monospace';
      ctx.fillText(`Rs. ${formatInrNumber(eRow.amount)}.00`, secAX + halfW - 22, rowY + 44);

      // Right cell
      ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#F8FAFC';
      ctx.fillRect(rightColX, rowY, halfW, rowH);
      ctx.strokeStyle = '#CBD5E1';
      ctx.strokeRect(rightColX, rowY, halfW, rowH);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#1E293B';
      ctx.font = '600 21px "Helvetica Neue", Arial, sans-serif';
      ctx.fillText(dRow.label, rightColX + 22, rowY + 44);
      ctx.textAlign = 'right';
      ctx.fillStyle = dRow.amount > 0 ? '#991B1B' : '#64748B';
      ctx.font = 'bold 23px "Courier New", monospace';
      ctx.fillText(`Rs. ${formatInrNumber(dRow.amount)}.00`, rightColX + halfW - 22, rowY + 44);

      rowY += rowH;
    }

    // Gross & Total Deductions Summary Row
    ctx.fillStyle = '#ECFDF5';
    ctx.fillRect(secAX, rowY, halfW, 64);
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 2;
    ctx.strokeRect(secAX, rowY, halfW, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#065F46';
    ctx.font = 'bold 21px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('TOTAL GROSS EARNINGS (A)', secAX + 22, rowY + 40);
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(`Rs. ${formatInrNumber(grossEarnings)}.00`, secAX + halfW - 22, rowY + 40);

    ctx.fillStyle = '#FEF2F2';
    ctx.fillRect(rightColX, rowY, halfW, 64);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 2;
    ctx.strokeRect(rightColX, rowY, halfW, 64);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#991B1B';
    ctx.font = 'bold 21px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('TOTAL DEDUCTIONS (B)', rightColX + 22, rowY + 40);
    ctx.textAlign = 'right';
    ctx.font = 'bold 24px "Courier New", monospace';
    ctx.fillText(`Rs. ${formatInrNumber(totalDeductions)}.00`, rightColX + halfW - 22, rowY + 40);

    // 6. Highlighted Net Bank Transfer & Amount in Words Box
    const netBoxY = rowY + 96;
    ctx.fillStyle = isPaid ? '#ECFDF5' : '#FFFBEB';
    ctx.fillRect(secAX, netBoxY, boxW, 206);
    ctx.strokeStyle = isPaid ? '#059669' : '#D97706';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(secAX, netBoxY, boxW, 206);

    ctx.textAlign = 'left';
    ctx.fillStyle = isPaid ? '#065F46' : '#92400E';
    ctx.font = 'bold 22px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(
      isPaid
        ? 'NET SALARY TRANSFERRED TO BANK ACCOUNT (A - B)  •  NEFT SETTLED'
        : 'NET SALARY PAYABLE TO BANK ACCOUNT (A - B)  •  SCHEDULED MANDATE',
      secAX + 28,
      netBoxY + 44
    );

    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 54px "Courier New", monospace';
    ctx.fillText(`Rs. ${formatInrNumber(netPay)}.00`, secAX + 28, netBoxY + 112);

    ctx.fillStyle = '#334155';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(`In Words: ${amountWords}`, secAX + 28, netBoxY + 152);

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px "Courier New", monospace';
    ctx.fillText(
      `Credited To: ${params.bankName} (${params.accountNumberMasked})  •  IFSC: ${params.ifscCode}  •  UTR: ${utrDisplay}`,
      secAX + 28,
      netBoxY + 186
    );

    // Bank Clearing Stamp on right side of Net Box
    drawBankClearingStamp(ctx, secAX + boxW - 148, netBoxY + 104, params.bankName, isPaid);

    // 7. Authorization & Signatories Row
    const sigY = 2030;
    const leftSigX = 365;
    const centerSealX = width / 2;
    const rightSigX = width - 365;

    // Left: Bursar / Payroll Controller Signature
    drawCalligraphicSignature(ctx, 'A. Kulkarni Bursar', leftSigX, sigY - 18, 'TEACHER');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(leftSigX - 200, sigY);
    ctx.lineTo(leftSigX + 200, sigY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Bursar & Payroll Controller', leftSigX, sigY + 40);
    ctx.fillStyle = '#475569';
    ctx.font = '600 19px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('CASPA Institutional Finance & Treasury', leftSigX, sigY + 70);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 16px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('VERIFIED BANK MANDATE SIGNATORY', leftSigX, sigY + 98);

    // Center Official CASPA Gold Seal
    drawGoldSeal(ctx, centerSealX, sigY - 22);

    // Right: Principal Signature
    drawCalligraphicSignature(ctx, 'Dr. Mehta', rightSigX, sigY - 18, 'PRINCIPAL');
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(rightSigX - 200, sigY);
    ctx.lineTo(rightSigX + 200, sigY);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0E2C48';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('Dr. Mehta', rightSigX, sigY + 40);
    ctx.fillStyle = '#475569';
    ctx.font = '600 19px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('Principal & Executive Head', rightSigX, sigY + 70);
    ctx.fillStyle = '#176B87';
    ctx.font = 'bold 16px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText('CASPA INTERNATIONAL ACADEMY', rightSigX, sigY + 98);

    // 8. Bottom Verification Footer Strip
    ctx.fillStyle = '#64748B';
    ctx.font = '600 17px "Courier New", monospace';
    ctx.fillText(
      `BANK ADVICE ID: ${slipId}  •  IFSC: ${params.ifscCode}  •  MICR: ${micrCode}  •  SYSTEM-VERIFIED ELECTRONIC PAYSLIP`,
      width / 2,
      2248
    );

    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    const base64Part = dataUrl.split(',')[1];
    if (base64Part) {
      const binaryStr = atob(base64Part);
      const jpegBytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        jpegBytes[i] = binaryStr.charCodeAt(i);
      }
      const pdfBlob = buildImagePdfBlob(jpegBytes, width, height, 612, 792);
      triggerBlobDownload(
        pdfBlob,
        `Bank_Payslip_${params.staffName.replace(/\s+/g, '_')}_${params.monthYear.replace(/\s+/g, '_')}.pdf`
      );
      return;
    }
  }

  // Vector fallback
  const commands: string[] = [];
  commands.push('0.05 0.17 0.28 rg 36 695 540 62 re f');
  commands.push('BT /F2 15 Tf 1 1 1 rg 48 732 Td (CASPA INTERNATIONAL ACADEMY - BANK SALARY ADVICE & PAYSLIP) Tj ET');
  commands.push(
    `BT /F1 9.5 Tf 0.85 0.94 0.98 rg 48 712 Td (${sanitizePdfText(
      `Pay Period: ${params.monthYear} | Slip Ref: ${slipId} | NEFT Mandate`
    )}) Tj ET`
  );
  commands.push(`BT /F2 10.5 Tf 0.05 0.17 0.28 rg 48 665 Td (${sanitizePdfText(`Employee: ${params.staffName} (${params.employeeId}) | PAN: ${panNumber} | UAN: ${uanNumber}`)}) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.20 0.26 0.34 rg 48 647 Td (${sanitizePdfText(`Bank: ${params.bankName} | ${params.accountNumberMasked} | IFSC: ${params.ifscCode} | MICR: ${micrCode}`)}) Tj ET`);
  commands.push(`BT /F1 9 Tf 0.25 0.32 0.42 rg 48 630 Td (${sanitizePdfText(`Branch: ${branchName} | UTR: ${utrDisplay}`)}) Tj ET`);
  commands.push(`BT /F2 12 Tf 0.08 0.48 0.28 rg 48 585 Td (${sanitizePdfText(`Gross Earnings: Rs. ${formatInrNumber(grossEarnings)} | Deductions: Rs. ${formatInrNumber(totalDeductions)} | Net Credited: Rs. ${formatInrNumber(netPay)}`)}) Tj ET`);
  commands.push(`BT /F1 9.5 Tf 0.15 0.35 0.25 rg 48 565 Td (${sanitizePdfText(`Amount in Words: ${amountWords}`)}) Tj ET`);

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(
    blob,
    `Bank_Payslip_${params.staffName.replace(/\s+/g, '_')}_${params.monthYear.replace(/\s+/g, '_')}.pdf`
  );
};

export const downloadSafeguardingCasePdf = (caseData: {
  caseNo: string;
  title: string;
  category: string;
  severity: string;
  studentMaskedId: string;
  assignedTo: string;
  currentStep: number;
  notesCount: string;
  details?: string;
}): void => {
  const commands: string[] = [];
  commands.push('0.55 0.10 0.18 rg 36 695 540 62 re f');
  commands.push(`BT /F2 15 Tf 1 1 1 rg 48 732 Td (${sanitizePdfText(`CASPA SAFEGUARDING & CHILD PROTECTION DOSSIER - ${caseData.caseNo}`)}) Tj ET`);
  commands.push(`BT /F1 10 Tf 0.98 0.88 0.90 rg 48 712 Td (${sanitizePdfText(`Classification: ${caseData.category} | Severity: ${caseData.severity} | ISO 27001 Confidential`)}) Tj ET`);

  let y = 660;
  const lines = [
    `Case Reference: ${caseData.caseNo} (${caseData.studentMaskedId})`,
    `Incident Headline: ${caseData.title}`,
    `Lead Investigator: ${caseData.assignedTo}`,
    `Current Resolution Stage: Stage ${caseData.currentStep} of 4 (${caseData.currentStep === 4 ? 'FORMALLY RESOLVED' : 'ACTIVE INVESTIGATION'})`,
    `Evidence Logged: ${caseData.notesCount}`,
    '',
    'OFFICIAL CASE NARRATIVE & EXECUTIVE DIRECTIVES:',
    ...(caseData.details || 'Initial triage completed. Both parents summoned for joint executive conference.').split('\n'),
  ];

  for (const rawLine of lines) {
    const wrapped = wrapText(rawLine || ' ', 85);
    for (const w of wrapped) {
      if (y < 70) break;
      commands.push(`BT /F1 10 Tf 0.15 0.20 0.28 rg 48 ${y} Td (${sanitizePdfText(w)}) Tj ET`);
      y -= 16;
    }
  }

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(blob, `Safeguarding_${caseData.caseNo.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`);
};

export const downloadTextAsPdf = (fileName: string, headerTitle: string, bodyLines: string[]): void => {
  const commands: string[] = [];
  commands.push('0.07 0.23 0.36 rg 36 698 540 58 re f');
  commands.push(`BT /F2 14 Tf 1 1 1 rg 48 730 Td (${sanitizePdfText(headerTitle.slice(0, 72))}) Tj ET`);
  commands.push('BT /F1 9.5 Tf 0.85 0.94 0.98 rg 48 712 Td (CASPA School OS • Official Enterprise Export • Verified & Watermarked) Tj ET');

  let y = 668;
  for (const rawLine of bodyLines) {
    const wrapped = wrapText(rawLine || ' ', 86);
    for (const w of wrapped) {
      if (y < 60) break;
      commands.push(`BT /F1 9.5 Tf 0.15 0.20 0.28 rg 48 ${y} Td (${sanitizePdfText(w)}) Tj ET`);
      y -= 15;
    }
  }

  const blob = buildPdfBlob(commands.join('\n'));
  triggerBlobDownload(blob, fileName);
};

export interface StaffLeaveReportEntry {
  staffName: string;
  leaveType: string;
  durationDates: string;
  totalCalendarDays: number;
  excludedSundays: number;
  excludedBankHolidays: number;
  countedSaturdays: number;
  deductedLeaveDays: number;
  status: string;
  note?: string;
}

export interface StaffLeaveReportParams {
  reportTitle: string;
  generatedFor: string;
  generatedBy?: string;
  leaveBalances?: {
    casualRemaining: number;
    casualTotal: number;
    medicalRemaining: number;
    medicalTotal: number;
    dutyRemaining: number;
    dutyTotal?: number;
    lopDays?: number;
  };
  bankHolidaysCount: number;
  entries: StaffLeaveReportEntry[];
}

export const downloadStaffLeaveReportPdf = (params: StaffLeaveReportParams): void => {
  const {
    reportTitle,
    generatedFor,
    generatedBy = 'Dr. S. K. Mehta (Principal)',
    leaveBalances,
    bankHolidaysCount,
    entries,
  } = params;

  const commands: string[] = [];

  // Header Banner
  commands.push('0.05 0.17 0.28 rg 36 698 540 60 re f');
  commands.push(
    `BT /F2 14 Tf 1 1 1 rg 48 734 Td (${sanitizePdfText(
      `CASPA SCHOOL OS - ${reportTitle.toUpperCase()}`
    ).slice(0, 74)}) Tj ET`
  );
  commands.push(
    `BT /F1 9 Tf 0.85 0.94 0.98 rg 48 714 Td (${sanitizePdfText(
      `Scope: ${generatedFor}  |  Authorized: ${generatedBy}  |  Bank Holidays Active: ${bankHolidaysCount}`
    ).slice(0, 96)}) Tj ET`
  );

  // Policy Rule Box
  commands.push('0.94 0.97 0.99 rg 36 634 540 54 re f');
  commands.push('0.78 0.86 0.92 RG 1 w 36 634 540 54 re S');
  commands.push('BT /F2 10 Tf 0.05 0.17 0.28 rg 48 672 Td (LEAVE CALCULATION POLICY APPLIED) Tj ET');
  commands.push(
    'BT /F1 8.8 Tf 0.18 0.25 0.34 rg 48 656 Td (Excludes ONLY Sundays and configured Official Bank Holidays. Saturdays and all other weekdays are counted.) Tj ET'
  );
  commands.push(
    'BT /F1 8.8 Tf 0.18 0.25 0.34 rg 48 642 Td (Both Start Date and End Date are included in the leave period calculation.) Tj ET'
  );

  let y = 610;

  if (leaveBalances) {
    commands.push('0.09 0.42 0.53 rg 36 ' + (y - 4) + ' 4 15 re f');
    commands.push(`BT /F2 10.5 Tf 0.05 0.17 0.28 rg 46 ${y} Td (1. CURRENT LEAVE BALANCE SUMMARY) Tj ET`);
    y -= 18;
    const summaryLine = `Casual Leave: ${leaveBalances.casualRemaining}/${leaveBalances.casualTotal}d left   |   Medical Leave: ${leaveBalances.medicalRemaining}/${leaveBalances.medicalTotal}d left   |   Duty Leave: ${leaveBalances.dutyRemaining}/${leaveBalances.dutyTotal ?? 6}d left   |   LOP Days: ${leaveBalances.lopDays ?? 0}d`;
    commands.push(`BT /F2 9 Tf 0.09 0.42 0.53 rg 48 ${y} Td (${sanitizePdfText(summaryLine)}) Tj ET`);
    y -= 24;
  }

  // Table Header
  commands.push('0.09 0.42 0.53 rg 36 ' + (y - 4) + ' 4 15 re f');
  commands.push(`BT /F2 10.5 Tf 0.05 0.17 0.28 rg 46 ${y} Td (LEAVE APPLICATIONS & WORKING-DAY DEDUCTION LEDGER) Tj ET`);
  y -= 22;

  commands.push(`0.05 0.17 0.28 rg 36 ${y - 5} 540 20 re f`);
  commands.push(`BT /F2 8 Tf 1 1 1 rg 42 ${y} Td (STAFF & TYPE) Tj ET`);
  commands.push(`BT /F2 8 Tf 1 1 1 rg 180 ${y} Td (DATES) Tj ET`);
  commands.push(`BT /F2 8 Tf 1 1 1 rg 305 ${y} Td (CAL / SUN / BH / SAT) Tj ET`);
  commands.push(`BT /F2 8 Tf 1 1 1 rg 430 ${y} Td (DEDUCTED) Tj ET`);
  commands.push(`BT /F2 8 Tf 1 1 1 rg 495 ${y} Td (STATUS) Tj ET`);
  y -= 20;

  for (const item of entries) {
    if (y < 70) break;
    commands.push(`0.90 0.92 0.95 RG 0.6 w 36 ${y - 6} 540 19 re S`);
    commands.push(
      `BT /F2 8 Tf 0.05 0.17 0.28 rg 42 ${y} Td (${sanitizePdfText(
        `${item.staffName} (${item.leaveType})`
      ).slice(0, 26)}) Tj ET`
    );
    commands.push(
      `BT /F1 8 Tf 0.20 0.26 0.34 rg 180 ${y} Td (${sanitizePdfText(item.durationDates).slice(0, 24)}) Tj ET`
    );
    commands.push(
      `BT /F1 8 Tf 0.20 0.26 0.34 rg 305 ${y} Td (${sanitizePdfText(
        `${item.totalCalendarDays}d / -${item.excludedSundays} Sun / -${item.excludedBankHolidays} BH / ${item.countedSaturdays} Sat`
      ).slice(0, 26)}) Tj ET`
    );
    commands.push(
      `BT /F2 8.5 Tf 0.09 0.42 0.53 rg 430 ${y} Td (${sanitizePdfText(`${item.deductedLeaveDays} days`)}) Tj ET`
    );
    commands.push(
      `BT /F2 8 Tf 0.10 0.38 0.24 rg 495 ${y} Td (${sanitizePdfText(item.status).slice(0, 12)}) Tj ET`
    );
    y -= 20;
  }

  // Footer
  commands.push('0.80 0.85 0.90 RG 0.8 w 36 52 540 0 re S');
  commands.push(
    `BT /F1 8 Tf 0.40 0.46 0.54 rg 36 38 Td (${sanitizePdfText(
      `CASPA School OS Leave & Payroll Audit Report  •  Generated ${new Date().toLocaleDateString()}  •  Official Export`
    )}) Tj ET`
  );

  const blob = buildPdfBlob(commands.join('\n'));
  const cleanName = `CASPA_Leave_Report_${generatedFor.replace(/[^a-zA-Z0-9_-]+/g, '_')}.pdf`;
  triggerBlobDownload(blob, cleanName);
};



