/* resume-nlp.js
   Lightweight client-side NLP heuristics to extract structured resume data
   from plain text. Exposes `window.ResumeNLP.parse(text)` which returns
   { fullName, title, contact, skills, experience, education, summary, rawText }

   NOTE: This is heuristic/rule-based not ML; it works best on selectable text
   extracted from PDFs or plain-text resumes.
*/
(function () {
  const COMMON_SKILLS = [
    'javascript','html','css','react','node','express','mongodb','mysql','postgres','sql','python','java','c++','git','docker','aws','firebase','typescript','sass','less','figma','photoshop','illustrator','redux'
  ];

  function normalizeLines(text) {
    return String(text || '')
      .replace(/\r/g, '\n')
      .split(/\n+/)
      .map(l => l.trim())
      .filter(Boolean);
  }

  function findSectionIndex(lines, patterns) {
    const lower = lines.map(l => l.toLowerCase());
    for (let i = 0; i < lower.length; i++) {
      for (const p of patterns) {
        if (lower[i].includes(p)) return i;
      }
    }
    return -1;
  }

  function getSectionLines(lines, startIdx) {
    if (startIdx < 0) return [];
    const out = [];
    for (let i = startIdx + 1; i < lines.length; i++) {
      const l = lines[i];
      // break on likely new section header: short all-caps or ends with ':'
      if (/^[A-Z\s]{2,}$/.test(l) && l.length < 40) break;
      if (/[:\-]{1}$/.test(l)) break;
      // if next line looks like a new section keyword, stop
      const low = l.toLowerCase();
      if (/^(skills|experience|education|contact|summary|projects)[:\s]/i.test(low)) break;
      out.push(l);
    }
    return out;
  }

  function extractContact(text) {
    const email = (text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i) || [null])[0] || '';
    const phone = (text.match(/\+?\d[\d\s().-]{7,}\d/) || [null])[0] || '';
    const linkedin = (text.match(/linkedin\.com\/[A-z0-9_\-/.]+/i) || [null])[0] || '';
    const github = (text.match(/github\.com\/[A-z0-9_\-/.]+/i) || [null])[0] || '';
    return { email, phone, linkedin, github };
  }

  function matchSkills(text) {
    const found = new Set();
    const lower = text.toLowerCase();
    for (const s of COMMON_SKILLS) {
      if (lower.includes(s)) found.add(s);
    }
    // also capture comma separated lists after 'skills' heading
    const skillsSection = (lower.match(/skills[:\s]*([\s\S]{0,200})/i) || [])[1] || '';
    if (skillsSection) {
      skillsSection.split(/[;,|•]/).forEach(tok => {
        const t = tok.trim();
        if (!t) return;
        // keep short tokens
        if (t.length < 64) found.add(t.toLowerCase());
      });
    }
    return Array.from(found);
  }

  function parseExperience(lines) {
    // Heuristic: group contiguous non-empty lines until blank line
    const sections = [];
    let buf = [];
    for (const l of lines) {
      if (!l.trim()) {
        if (buf.length) { sections.push(buf.slice()); buf = []; }
      } else {
        buf.push(l);
      }
    }
    if (buf.length) sections.push(buf);

    const items = sections.map(block => {
      const first = block[0] || '';
      // try to parse date pattern from block
      const dateMatch = block.join(' ').match(/(\b\d{4}\b[\s\-–to]*)?(\b\d{4}\b|present|current)/i);
      const period = dateMatch ? dateMatch[0] : '';
      // try to split title and company: 'Title at Company' or 'Company — Title'
      let title = first;
      let company = '';
      const atMatch = first.match(/(.+)\s+at\s+(.+)/i);
      if (atMatch) { title = atMatch[1].trim(); company = atMatch[2].trim(); }
      else {
        // if next line looks like company
        if (block.length > 1 && /\b(inc|llc|ltd|company|corp|co\.|university|college)\b/i.test(block[1])) {
          company = block[1];
        }
      }
      const desc = block.slice(1).join(' ');
      return { title: title.trim(), company: company.trim(), period: period.trim(), description: desc.trim() };
    });
    return items;
  }

  function parseEducation(lines) {
    return lines.map(l => ({ raw: l }));
  }

  /**
   * parse(text) -> structured object
   */
  function parse(text) {
    const raw = String(text || '');
    const lines = normalizeLines(raw);

    const contact = extractContact(raw);

    // name heuristics: first line that is not 'resume' and has >1 capitalized words
    let fullName = '';
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      const l = lines[i];
      if (/resume/i.test(l)) continue;
      // candidate: has at least two words and not an email/phone
      if (l.split(/\s+/).length <= 5 && !/[@\d]/.test(l)) { fullName = l; break; }
    }

    const title = lines[1] || '';

    const summaryIdx = findSectionIndex(lines, ['summary', 'about']);
    const summary = summaryIdx >= 0 ? getSectionLines(lines, summaryIdx).join(' ') : lines.slice(2,5).join(' ');

    const skillsIdx = findSectionIndex(lines, ['skills', 'technical skills']);
    const skillsLines = skillsIdx >= 0 ? getSectionLines(lines, skillsIdx) : [];
    const skills = skillsLines.length ? skillsLines.join(' ') : matchSkills(raw);

    const expIdx = findSectionIndex(lines, ['experience', 'work experience', 'professional experience']);
    const expLines = expIdx >= 0 ? getSectionLines(lines, expIdx) : [];
    const experience = expLines.length ? parseExperience(expLines) : [];

    const eduIdx = findSectionIndex(lines, ['education']);
    const eduLines = eduIdx >= 0 ? getSectionLines(lines, eduIdx) : [];
    const education = eduLines.length ? parseEducation(eduLines) : [];

    return {
      fullName: fullName || '',
      title: title || '',
      contact,
      skills: Array.isArray(skills) ? skills : (typeof skills === 'string' ? skills.split(/[;,|•]/).map(s=>s.trim()).filter(Boolean) : []),
      experience,
      education,
      summary: summary || '',
      rawText: raw
    };
  }

  // expose
  if (!window.ResumeNLP) window.ResumeNLP = {};
  window.ResumeNLP.parse = parse;
  window.ResumeNLP._COMMON_SKILLS = COMMON_SKILLS;
})();
