// Lecture Reader adapted from the provided Study Space project.
const byId = id => document.getElementById(id);
const readerText = byId('reader-text');
const readerSpeed = byId('reader-speed');
const readerStatus = byId('reader-status');
const readerKey = 'arcticguardian-lecture-reader-v1';
try {
  const saved = JSON.parse(localStorage.getItem(readerKey) || '{}');
  if (typeof saved.text === 'string') readerText.value = saved.text;
  if (['0.75', '1', '1.25', '1.5', '2'].includes(saved.speed)) readerSpeed.value = saved.speed;
} catch { /* Storage may be unavailable in private browsing. */ }
function saveReader() {
  try { localStorage.setItem(readerKey, JSON.stringify({ text: readerText.value, speed: readerSpeed.value })); }
  catch { readerStatus.textContent = 'Lecture text could not be saved locally. Keep a separate copy.'; }
}

// Load the bundled PDF.js modules only when a PDF is opened.
let pdfLibrary;
function loadPDFLibrary() {
  if (!pdfLibrary) {
    pdfLibrary = import('./vendor/pdf.mjs').then(library => {
      library.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.mjs', import.meta.url).href;
      return library;
    }).catch(error => { pdfLibrary = null; throw error; });
  }
  return pdfLibrary;
}

    let speechChunks = [];
    let speechIndex = 0;
    let queuedIndex = 0;
    let speechState = 'stopped';
    let speechRun = 0;
    let activeUtterance = null;
    const followText = byId('follow-text');
    const followScroll = byId('follow-scroll');
    let followNodes = [];
    let currentPassage = null;
    function clearFollowHighlight() {
      if (currentPassage) currentPassage.classList.remove('current-passage');
      currentPassage = null;
      if (window.CSS?.highlights) {
        window.CSS.highlights.delete('study-line');
        window.CSS.highlights.delete('study-word');
      }
    }
    // Render the same chunks sent to speech so character offsets stay aligned.
    function renderFollowAlong(chunks = splitLecture(readerText.value)) {
      clearFollowHighlight();
      followText.replaceChildren();
      followNodes = [];
      if (!chunks.length) { followText.textContent = 'Paste text or open a PDF to see it here.'; return; }
      const fragment = document.createDocumentFragment();
      chunks.forEach((chunk, index) => {
        if (index) fragment.append(document.createTextNode(' '));
        const span = document.createElement('span');
        span.textContent = chunk;
        followNodes.push(span);
        fragment.append(span);
      });
      followText.append(fragment);
      followText.scrollTop = 0;
    }
    function scrollFollowTo(rect) {
      if (!followScroll.checked || !rect || !rect.height) return;
      const viewport = followText.getBoundingClientRect();
      if (!viewport.height) return;
      if (rect.top < viewport.top + 8 || rect.bottom > viewport.bottom - 8) {
        followText.scrollTop += rect.top - viewport.top - viewport.height / 3;
      }
    }
    function showPassage(index) {
      clearFollowHighlight();
      currentPassage = followNodes[index];
      if (!currentPassage) return;
      currentPassage.classList.add('current-passage');
      scrollFollowTo(currentPassage.getClientRects()[0]);
    }
    // Use speech character timing to find the word and its rendered visual line.
    function highlightSpokenWord(index, charIndex, charLength) {
      const span = followNodes[index];
      const node = span?.firstChild;
      if (!node || !window.CSS?.highlights || typeof Highlight === 'undefined') return;
      const length = node.textContent.length;
      if (charIndex < 0 || charIndex >= length) return;
      const range = document.createRange();
      function rectAt(offset) {
        range.setStart(node, offset); range.setEnd(node, offset + 1);
        return range.getBoundingClientRect();
      }
      const rect = rectAt(charIndex);
      if (!rect.height) return;
      // Find the first and last character on this wrapped line.
      function lineEdge(after) {
        let low = 0, high = length;
        while (low < high) {
          const mid = Math.floor((low + high) / 2);
          const top = rectAt(mid).top;
          if (after ? top <= rect.top + 1 : top < rect.top - 1) low = mid + 1;
          else high = mid;
        }
        return low;
      }
      const start = lineEdge(false), end = lineEdge(true);
      const lineRange = document.createRange();
      lineRange.setStart(node, start); lineRange.setEnd(node, Math.max(start + 1, end));
      const wordRange = document.createRange();
      const wordSize = charLength || (node.textContent.slice(charIndex).match(/^\S+/)?.[0].length || 1);
      wordRange.setStart(node, charIndex); wordRange.setEnd(node, Math.min(length, charIndex + wordSize));
      if (currentPassage) currentPassage.classList.remove('current-passage');
      window.CSS.highlights.set('study-line', new Highlight(lineRange));
      window.CSS.highlights.set('study-word', new Highlight(wordRange));
      scrollFollowTo(rect);
    }
    function stopReading() {
      speechRun++;
      speechState = 'stopped';
      activeUtterance = null;
      clearFollowHighlight();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      byId('reader-pause').textContent = 'Pause';
    }
    function splitLecture(text) {
      const chunks = [];
      // PDF line endings are often visual wraps. Remove them for smoother speech.
      let rest = text.replace(/\u00ad/g, '')
        .replace(/(\p{L})-[ \t]*[\r\n]+[ \t]*(\p{Ll})/gu, '$1$2')
        .replace(/\s+/g, ' ').trim();
      // Expand common note shorthand so speech reads the intended words aloud.
      const spokenForms = { yr: 'year', yrs: 'years', min: 'minute', mins: 'minutes', sec: 'second', secs: 'seconds', approx: 'approximately' };
      rest = rest.replace(/\b(yrs?|mins?|secs?|approx)\b/gi, match => {
        const expanded = spokenForms[match.toLowerCase()];
        return match[0] === match[0].toUpperCase()
          ? expanded[0].toUpperCase() + expanded.slice(1)
          : expanded;
      });
      // Expand common slash shorthand when it stands alone as a word.
      rest = rest.replace(/(^|[^\p{L}\p{N}])w\/(?![\p{L}\p{N}])/giu, '$1with');
      while (rest.length) {
        let end = Math.min(260, rest.length);
        if (end < rest.length) {
          // Prefer a sentence boundary near the end, then a word boundary.
          const segment = rest.slice(0, end + 1);
          const boundaries = [...segment.matchAll(/[.!?;:]\s/g)];
          const last = boundaries[boundaries.length - 1];
          if (last && last.index > 110) end = last.index + 1;
          else {
            const space = segment.lastIndexOf(' ');
            if (space > 0) end = space;
          }
        }
        chunks.push(rest.slice(0, end).trim());
        rest = rest.slice(end).trimStart();
      }
      return chunks.filter(Boolean);
    }
    // Voice metadata has no standard gender field. Prefer familiar feminine voice
    // names and enhanced variants when the device exposes them, then fall back.
    function chooseReadingVoice(voices) {
      const local = voices.filter(voice => voice.localService);
      const preferredLanguage = (navigator.language || document.documentElement.lang || 'en').toLowerCase();
      const language = preferredLanguage.split('-')[0];
      const feminineName = /\b(samantha|karen|moira|tessa|victoria|susan|zira|aria|jenny|ava|allison|sara|sarah|emma|olivia|sophie|sonia|hazel|susan|catherine|kristin|salli|joanna|ivy|kimberly|kendra)\b/i;
      function score(voice) {
        const locale = (voice.lang || '').toLowerCase();
        const name = voice.name || '';
        return (locale.split('-')[0] === language ? 100 : 0)
          + (locale === preferredLanguage ? 12 : 0)
          + (feminineName.test(name) ? 30 : 0)
          + (/natural|enhanced|premium|neural/i.test(name) ? 8 : 0)
          + (voice.default ? 1 : 0);
      }
      return local.sort((a, b) => score(b) - score(a))[0];
    }
    function speakNext(run) {
      if (run !== speechRun || speechState !== 'playing') return;
      if (speechIndex >= speechChunks.length) {
        speechState = 'stopped'; activeUtterance = null; clearFollowHighlight(); readerStatus.textContent = 'Reading finished.'; return;
      }
      const voice = chooseReadingVoice(window.speechSynthesis.getVoices());
      if (!voice) {
        speechState = 'stopped';
        readerStatus.textContent = 'No on-device voice is available. Enable a system speech voice and try again.';
        return;
      }
      // Queue one section ahead to reduce the gap between speech requests.
      while (queuedIndex < Math.min(speechIndex + 2, speechChunks.length)) {
        const index = queuedIndex++;
        const utterance = new SpeechSynthesisUtterance(speechChunks[index]);
        utterance.voice = voice;
        utterance.pitch = 1.05;
        utterance.rate = Number(readerSpeed.value);
        utterance.onstart = () => {
          if (run !== speechRun) return;
          activeUtterance = utterance;
          showPassage(index);
          readerStatus.textContent = `Reading section ${index + 1} of ${speechChunks.length}.`;
        };
        utterance.onboundary = event => {
          if (run === speechRun && (!event.name || event.name === 'word')) {
            highlightSpokenWord(index, event.charIndex, event.charLength);
          }
        };
        utterance.onend = () => {
          if (run !== speechRun) return;
          speechIndex = index + 1;
          if (activeUtterance === utterance) activeUtterance = null;
          speakNext(run);
        };
        utterance.onerror = () => {
          if (run !== speechRun) return;
          stopReading(); readerStatus.textContent = 'Playback stopped. Check your browser speech settings.';
        };
        window.speechSynthesis.speak(utterance);
      }
    }
    byId('reader-play').addEventListener('click', () => {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        readerStatus.textContent = 'Read aloud is unavailable in this browser.'; return;
      }
      if (speechState === 'paused') {
        speechState = 'playing'; byId('reader-pause').textContent = 'Pause';
        window.speechSynthesis.resume();
        speakNext(speechRun);
        return;
      }
      if (speechState === 'playing') return;
      if (!readerText.value.trim()) { readerStatus.textContent = 'Paste some lecture text or open a PDF first.'; return; }
      stopReading(); speechChunks = splitLecture(readerText.value); speechIndex = 0; queuedIndex = 0;
      renderFollowAlong(speechChunks);
      speechState = 'playing'; speakNext(speechRun);
    });
    byId('reader-pause').addEventListener('click', () => {
      if (speechState === 'playing') {
        speechState = 'paused'; window.speechSynthesis.pause();
        byId('reader-pause').textContent = 'Resume'; readerStatus.textContent = 'Reading paused.';
      } else if (speechState === 'paused') {
        speechState = 'playing'; window.speechSynthesis.resume();
        byId('reader-pause').textContent = 'Pause'; readerStatus.textContent = 'Reading resumed.';
        speakNext(speechRun);
      }
    });
    byId('reader-stop').addEventListener('click', () => { stopReading(); readerStatus.textContent = 'Reading stopped.'; });
    readerText.addEventListener('input', () => { pdfRequest++; stopReading(); saveReader(); renderFollowAlong(); });
    readerSpeed.addEventListener('change', saveReader);
    byId('reader-clear').addEventListener('click', () => {
      if (readerText.value && !window.confirm('Clear the lecture text?')) return;
      pdfRequest++; stopReading(); readerText.value = ''; saveReader(); renderFollowAlong(); readerStatus.textContent = 'Lecture text cleared.';
    });
    renderFollowAlong();


    let pdfRequest = 0;
    byId('reader-pdf').addEventListener('change', async event => {
      const file = event.target.files[0];
      if (!file) return;
      if (readerText.value && !window.confirm('Replace the current lecture text with this PDF?')) { event.target.value = ''; return; }
      const request = ++pdfRequest;
      stopReading(); readerStatus.textContent = 'Extracting PDF text…';
      let pdfTask;
      try {
        const library = await loadPDFLibrary();
        pdfTask = library.getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true });
        const pdf = await pdfTask.promise;
        const pages = [];
        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
          if (request !== pdfRequest) return;
          const page = await pdf.getPage(pageNumber);
          const content = await page.getTextContent();
          pages.push(content.items.filter(item => typeof item.str === 'string').map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim());
          readerStatus.textContent = `Extracted page ${pageNumber} of ${pdf.numPages}…`;
          if (pageNumber % 5 === 0) await new Promise(resolve => setTimeout(resolve, 0));
        }
        if (request !== pdfRequest) return;
        const text = pages.join('\n\n').trim();
        if (!text) { readerStatus.textContent = 'No selectable text found. This PDF may need OCR first.'; return; }
        readerText.value = text; saveReader(); renderFollowAlong();
        readerStatus.textContent = `Loaded ${pdf.numPages} page${pdf.numPages === 1 ? '' : 's'}. Review the text, then select Read aloud.`;
      } catch (error) {
        readerStatus.textContent = error.name === 'PasswordException' ? 'This PDF is password protected. Open an unlocked copy first.' : 'Could not read this PDF. Try another file or paste its text.';
      } finally {
        if (pdfTask) await pdfTask.destroy();
        if (request === pdfRequest) event.target.value = '';
      }
    });
