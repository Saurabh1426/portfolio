// resume-loader.js
// Loads PDF.js from CDN, extracts text from a PDF, heuristically parses resume fields,
// populates `window.resumeData` and registers a 'getResume' command on `SiteCommands`.
(function () {
  const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.min.js';

  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PDFJS_CDN;
      s.onload = () => {
        // eslint-disable-next-line no-undef
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function extractTextFromPDF(url) {
    return loadPdfJs().then(() => {
      const loadingTask = window.pdfjsLib.getDocument(url);
      return loadingTask.promise.then(pdf => {
        const pagePromises = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          pagePromises.push(pdf.getPage(i).then(page => page.getTextContent().then(tc => tc.items.map(i => i.str).join('\n'))));
        }
        return Promise.all(pagePromises).then(pages => pages.join('\n'));
      });
    });
  }

  function parseResumeText(text) {
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const joined = lines.join('\n');
    const emailMatch = joined.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const phoneMatch = joined.match(/\+?\d[\d\s().-]{7,}\d/);

    function extractSection(titlePatterns) {
      const idx = lines.findIndex(l => titlePatterns.some(p => l.toLowerCase().includes(p)));
      if (idx === -1) return null;
      const out = [];
      for (let i = idx + 1; i < lines.length; i++) {
        const l = lines[i];
        // stop on new section header (all-caps or ends with ':')
        if (/^[A-Z\s]{3,}$/.test(l) || /:$/.test(l)) break;
        out.push(l);
      }
      return out.join('\n');
    }

    const skills = extractSection(['skills', 'technical skills']) || '';
    const experience = extractSection(['experience', 'work experience']) || '';
    const education = extractSection(['education']) || '';

    // Heuristics: first non-empty line is name, second maybe title
    const fullName = lines[0] || '';
    const professionalTitle = lines[1] || '';

    return {
      fullName,
      professionalTitle,
      aboutText: '',
      skills: skills ? skills.split(/[;,\|\n]+/).map(s => s.trim()).filter(Boolean) : [],
      experience: experience ? experience.split(/\n{1,}/).slice(0,10).map(s => ({ title: s })) : [],
      education,
      contact: {
        email: emailMatch ? emailMatch[0] : '',
        phone: phoneMatch ? phoneMatch[0] : '',
        location: ''
      }
    };
  }

  function loadResumeFromPDF(path) {
    return extractTextFromPDF(path).then(text => {
      const parsed = parseResumeText(text || '');
      window.resumeData = Object.assign(window.resumeData || {}, parsed);
      // update about page if it exposes populateAboutPage
      if (typeof window.populateAboutPage === 'function') {
        try { window.populateAboutPage(); } catch (e) { /* ignore */ }
      }
      // register getResume command
      if (window.SiteCommands && typeof window.SiteCommands.registerCommand === 'function') {
        try { window.SiteCommands.registerCommand('getResume', () => window.resumeData); } catch (e) {}
      }
      // attach helper to SiteCommands if available
      if (window.SiteCommands) window.SiteCommands.fetchResumeFromPDF = (p) => loadResumeFromPDF(p || path);
      return window.resumeData;
    });
  }

  // expose
  window.loadResumeFromPDF = loadResumeFromPDF;
})();
