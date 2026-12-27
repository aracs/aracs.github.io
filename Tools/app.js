const { PDFDocument, StandardFonts, rgb, degrees } = PDFLib;
pdfjsLib.GlobalWorkerOptions.workerSrc = './vendor/pdf.worker.min.js';

let mergeFiles = [];
let imgToPDFFiles = [];
let reorderPageImages = [];
let reorderPageOrder = [];
let extractedTextContent = '';
let extractedImages = [];
let signatureImageData = null;
let signatureCanvasData = null;

//  NAVIGATION 
function showTool(name) {
    var dashboard = document.getElementById('dashboard');
    var panel = document.getElementById('tool-' + name);

    /* Track recently used */
    trackRecent(name);
    if (typeof refreshRecentUI === 'function') refreshRecentUI();

    /* Page transition: fade dashboard out, slide panel in */
    dashboard.classList.add('fade-out');
    document.querySelectorAll('.tool-panel').forEach(function (p) {
        p.classList.add('hidden');
        p.classList.remove('slide-in');
    });

    setTimeout(function () {
        dashboard.classList.add('hidden');
        dashboard.classList.remove('fade-out');
        panel.classList.remove('hidden');
        panel.classList.add('slide-in');
        window.scrollTo(0, 0);

        /* Clean up animation class after it completes */
        panel.addEventListener('animationend', function handler() {
            panel.classList.remove('slide-in');
            panel.removeEventListener('animationend', handler);
        });
    }, 200);
}

function showDashboard() {
    var dashboard = document.getElementById('dashboard');
    var activePanel = document.querySelector('.tool-panel:not(.hidden)');

    /* Slide active panel out, then show dashboard */
    if (activePanel) {
        activePanel.classList.add('slide-out');
        activePanel.addEventListener('animationend', function handler() {
            activePanel.classList.remove('slide-out');
            activePanel.classList.add('hidden');
            activePanel.removeEventListener('animationend', handler);

            dashboard.classList.remove('hidden');
            window.scrollTo(0, 0);
        });
    } else {
        document.querySelectorAll('.tool-panel').forEach(function (p) { p.classList.add('hidden'); });
        dashboard.classList.remove('hidden');
        window.scrollTo(0, 0);
    }
}

//  UTILITIES 
function showLoading() { document.getElementById('loading-overlay').classList.remove('hidden'); }
function hideLoading() { document.getElementById('loading-overlay').classList.add('hidden'); }

function showToast(msg, type = 'success') {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast ' + type;
    setTimeout(() => { t.classList.add('hidden'); }, 3000);
}

function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1048576).toFixed(1) + ' MB';
}

function parsePageRanges(str, max) {
    const pages = new Set();
    str.split(',').forEach(part => {
        part = part.trim();
        if (part.includes('-')) {
            const [a, b] = part.split('-').map(Number);
            for (let i = Math.max(1, a); i <= Math.min(max, b); i++) pages.add(i);
        } else {
            const n = parseInt(part);
            if (n >= 1 && n <= max) pages.add(n);
        }
    });
    return [...pages].sort((a, b) => a - b);
}

function hexToRgb(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return rgb(r, g, b);
}

async function renderPDFThumbnails(pdfBytes, containerId, maxPages = 50) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    const doc = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
    const count = Math.min(doc.numPages, maxPages);
    for (let i = 1; i <= count; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 0.3 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        const thumb = document.createElement('div');
        thumb.className = 'page-thumb';
        thumb.innerHTML = '';
        thumb.appendChild(canvas);
        const num = document.createElement('div');
        num.className = 'page-num';
        num.textContent = 'Page ' + i;
        thumb.appendChild(num);
        container.appendChild(thumb);
    }
    return doc.numPages;
}

function setupDragDrop(elementId, callback, multiple = false) {
    const el = document.getElementById(elementId);
    el.addEventListener('dragover', e => { e.preventDefault(); el.classList.add('dragover'); });
    el.addEventListener('dragleave', () => el.classList.remove('dragover'));
    el.addEventListener('drop', e => {
        e.preventDefault();
        el.classList.remove('dragover');
        callback(e.dataTransfer.files);
    });
}

//  MERGE 
setupDragDrop('merge-upload', files => addMergeFiles(files), true);
document.getElementById('merge-input').addEventListener('change', e => addMergeFiles(e.target.files));

function addMergeFiles(fileList) {
    for (const f of fileList) {
        if (f.type === 'application/pdf') mergeFiles.push(f);
    }
    renderMergeFiles();
}

function renderMergeFiles() {
    const container = document.getElementById('merge-files');
    container.innerHTML = '';
    mergeFiles.forEach((f, i) => {
        container.innerHTML += `<div class="file-item"><span class="file-name">${escapeHTML(f.name)}</span><span class="file-size">${formatSize(f.size)}</span><button class="file-remove" onclick="removeMergeFile(${i})">&times;</button></div>`;
    });
    document.getElementById('merge-btn').disabled = mergeFiles.length < 2;
}

function removeMergeFile(i) {
    mergeFiles.splice(i, 1);
    renderMergeFiles();
}

async function executeMerge() {
    if (mergeFiles.length < 2) return;
    showLoading();
    try {
        const merged = await PDFDocument.create();
        for (const file of mergeFiles) {
            const bytes = await file.arrayBuffer();
            const doc = await PDFDocument.load(bytes);
            const pages = await merged.copyPages(doc, doc.getPageIndices());
            pages.forEach(p => merged.addPage(p));
        }
        const pdfBytes = await merged.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'merged.pdf');
        showToast('PDFs merged successfully!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  SPLIT 
let splitFile = null;
let splitTotalPages = 0;

setupDragDrop('split-upload', files => { if (files[0]) loadSplitFile(files[0]); });
document.getElementById('split-input').addEventListener('change', e => { if (e.target.files[0]) loadSplitFile(e.target.files[0]); });

async function loadSplitFile(file) {
    splitFile = file;
    const bytes = await file.arrayBuffer();
    splitTotalPages = await renderPDFThumbnails(bytes, 'split-preview');
    document.getElementById('split-options').classList.remove('hidden');
    document.getElementById('split-btn').disabled = false;
}

async function executeSplit() {
    if (!splitFile) return;
    const ranges = document.getElementById('split-ranges').value.trim();
    if (!ranges) { showToast('Enter page ranges', 'error'); return; }
    showLoading();
    try {
        const bytes = await splitFile.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const pageNumbers = parsePageRanges(ranges, splitTotalPages);
        if (pageNumbers.length === 0) { showToast('Invalid page range', 'error'); hideLoading(); return; }
        const newDoc = await PDFDocument.create();
        const indices = pageNumbers.map(n => n - 1);
        const pages = await newDoc.copyPages(srcDoc, indices);
        pages.forEach(p => newDoc.addPage(p));
        const pdfBytes = await newDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'split.pdf');
        showToast('Pages extracted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  ROTATE 
let rotateFile = null;
let rotateTotalPages = 0;

setupDragDrop('rotate-upload', files => { if (files[0]) loadRotateFile(files[0]); });
document.getElementById('rotate-input').addEventListener('change', e => { if (e.target.files[0]) loadRotateFile(e.target.files[0]); });

async function loadRotateFile(file) {
    rotateFile = file;
    const bytes = await file.arrayBuffer();
    rotateTotalPages = await renderPDFThumbnails(bytes, 'rotate-preview');
    document.getElementById('rotate-options').classList.remove('hidden');
    document.getElementById('rotate-btn').disabled = false;
}

document.querySelectorAll('input[name="rotate-scope"]').forEach(r => {
    r.addEventListener('change', () => {
        document.getElementById('rotate-page-select').classList.toggle('hidden', r.value !== 'selected');
    });
});

async function executeRotate() {
    if (!rotateFile) return;
    showLoading();
    try {
        const degrees_val = parseInt(document.getElementById('rotate-degrees').value);
        const scope = document.querySelector('input[name="rotate-scope"]:checked').value;
        const bytes = await rotateFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        let pages;
        if (scope === 'all') {
            pages = doc.getPages();
        } else {
            const input = document.getElementById('rotate-pages').value.trim();
            if (!input) { showToast('Enter page numbers', 'error'); hideLoading(); return; }
            const nums = parsePageRanges(input, rotateTotalPages);
            pages = nums.map(n => doc.getPage(n - 1));
        }
        pages.forEach(p => {
            const current = p.getRotation().angle;
            p.setRotation(degrees((current + degrees_val) % 360));
        });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'rotated.pdf');
        showToast('Pages rotated!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  DELETE 
let deleteFile = null;
let deleteTotalPages = 0;

setupDragDrop('delete-upload', files => { if (files[0]) loadDeleteFile(files[0]); });
document.getElementById('delete-input').addEventListener('change', e => { if (e.target.files[0]) loadDeleteFile(e.target.files[0]); });

async function loadDeleteFile(file) {
    deleteFile = file;
    const bytes = await file.arrayBuffer();
    deleteTotalPages = await renderPDFThumbnails(bytes, 'delete-preview');
    document.getElementById('delete-options').classList.remove('hidden');
    document.getElementById('delete-btn').disabled = false;
}

async function executeDelete() {
    if (!deleteFile) return;
    const input = document.getElementById('delete-pages').value.trim();
    if (!input) { showToast('Enter page numbers to delete', 'error'); return; }
    showLoading();
    try {
        const bytes = await deleteFile.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const toDelete = parsePageRanges(input, deleteTotalPages);
        const keepIndices = [];
        for (let i = 0; i < srcDoc.getPageCount(); i++) {
            if (!toDelete.includes(i + 1)) keepIndices.push(i);
        }
        const newDoc = await PDFDocument.create();
        const pages = await newDoc.copyPages(srcDoc, keepIndices);
        pages.forEach(p => newDoc.addPage(p));
        const pdfBytes = await newDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'deleted.pdf');
        showToast(`${toDelete.length} page(s) removed!`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  REORDER 
let reorderFile = null;

setupDragDrop('reorder-upload', files => { if (files[0]) loadReorderFile(files[0]); });
document.getElementById('reorder-input').addEventListener('change', e => { if (e.target.files[0]) loadReorderFile(e.target.files[0]); });

async function loadReorderFile(file) {
    reorderFile = file;
    const container = document.getElementById('reorder-thumbs');
    container.innerHTML = '';
    reorderPageImages = [];
    reorderPageOrder = [];
    const bytes = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 0.3 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        reorderPageImages.push(canvas.toDataURL());
        reorderPageOrder.push(i - 1);
    }
    renderReorderGrid();
    document.getElementById('reorder-btn').disabled = false;
}

function renderReorderGrid() {
    const container = document.getElementById('reorder-thumbs');
    container.innerHTML = '';
    reorderPageOrder.forEach((origIdx, pos) => {
        const item = document.createElement('div');
        item.className = 'reorder-item';
        item.draggable = true;
        item.dataset.pos = pos;
        const img = document.createElement('img');
        img.src = reorderPageImages[origIdx];
        img.style.width = '100%';
        img.style.borderRadius = '4px';
        img.draggable = false;
        const num = document.createElement('div');
        num.className = 'page-num';
        num.textContent = 'Page ' + (origIdx + 1);
        item.appendChild(img);
        item.appendChild(num);

        item.addEventListener('dragstart', e => {
            e.dataTransfer.setData('text/plain', pos);
            item.style.opacity = '0.5';
        });
        item.addEventListener('dragend', () => { item.style.opacity = '1'; });
        item.addEventListener('dragover', e => {
            e.preventDefault();
            item.classList.add('drag-over');
        });
        item.addEventListener('dragleave', () => item.classList.remove('drag-over'));
        item.addEventListener('drop', e => {
            e.preventDefault();
            item.classList.remove('drag-over');
            const from = parseInt(e.dataTransfer.getData('text/plain'));
            const to = pos;
            if (from !== to) {
                const moved = reorderPageOrder.splice(from, 1)[0];
                reorderPageOrder.splice(to, 0, moved);
                renderReorderGrid();
            }
        });

        container.appendChild(item);
    });
}

async function executeReorder() {
    if (!reorderFile) return;
    showLoading();
    try {
        const bytes = await reorderFile.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const newDoc = await PDFDocument.create();
        const pages = await newDoc.copyPages(srcDoc, reorderPageOrder);
        pages.forEach(p => newDoc.addPage(p));
        const pdfBytes = await newDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'reordered.pdf');
        showToast('Pages reordered!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  ADD TEXT 
let addTextFile = null;
let addTextTotalPages = 0;

setupDragDrop('addtext-upload', files => { if (files[0]) loadAddTextFile(files[0]); });
document.getElementById('addtext-input').addEventListener('change', e => { if (e.target.files[0]) loadAddTextFile(e.target.files[0]); });

async function loadAddTextFile(file) {
    addTextFile = file;
    const bytes = await file.arrayBuffer();
    addTextTotalPages = await renderPDFThumbnails(bytes, 'addtext-preview');
    document.getElementById('addtext-options').classList.remove('hidden');
    document.getElementById('addtext-btn').disabled = false;
    document.getElementById('addtext-page').max = addTextTotalPages;
}

async function executeAddText() {
    if (!addTextFile) return;
    const text = document.getElementById('addtext-value').value.trim();
    if (!text) { showToast('Enter text to add', 'error'); return; }
    showLoading();
    try {
        const bytes = await addTextFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const pageNum = parseInt(document.getElementById('addtext-page').value);
        const x = parseInt(document.getElementById('addtext-x').value);
        const y = parseInt(document.getElementById('addtext-y').value);
        const size = parseInt(document.getElementById('addtext-size').value);
        const color = hexToRgb(document.getElementById('addtext-color').value);
        const page = doc.getPage(pageNum - 1);
        page.drawText(text, { x, y, font, size, color });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'text-added.pdf');
        showToast('Text added!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  WATERMARK 
let watermarkFile = null;

setupDragDrop('watermark-upload', files => { if (files[0]) loadWatermarkFile(files[0]); });
document.getElementById('watermark-input').addEventListener('change', e => { if (e.target.files[0]) loadWatermarkFile(e.target.files[0]); });

async function loadWatermarkFile(file) {
    watermarkFile = file;
    document.getElementById('watermark-options').classList.remove('hidden');
    document.getElementById('watermark-btn').disabled = false;
}

async function executeWatermark() {
    if (!watermarkFile) return;
    const text = document.getElementById('watermark-text').value.trim();
    if (!text) { showToast('Enter watermark text', 'error'); return; }
    showLoading();
    try {
        const bytes = await watermarkFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.HelveticaBold);
        const fontSize = parseInt(document.getElementById('watermark-size').value);
        const opacity = parseFloat(document.getElementById('watermark-opacity').value);
        const rotation = parseInt(document.getElementById('watermark-rotation').value);
        const colorWithOpacity = hexToRgb(document.getElementById('watermark-color').value);

        doc.getPages().forEach(page => {
            const { width, height } = page.getSize();
            const textWidth = font.widthOfTextAtSize(text, fontSize);
            const x = (width - textWidth) / 2;
            const y = height / 2;
            page.drawText(text, {
                x, y, font, size: fontSize,
                color: colorWithOpacity,
                rotate: degrees(rotation),
                opacity: opacity
            });
        });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'watermarked.pdf');
        showToast('Watermark added!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  PASSWORD PROTECT 
let protectFile = null;

setupDragDrop('protect-upload', files => { if (files[0]) loadProtectFile(files[0]); });
document.getElementById('protect-input').addEventListener('change', e => { if (e.target.files[0]) loadProtectFile(e.target.files[0]); });

function loadProtectFile(file) {
    protectFile = file;
    document.getElementById('protect-options').classList.remove('hidden');
    document.getElementById('protect-btn').disabled = false;
}

async function executeProtect() {
    if (!protectFile) return;
    const pass = document.getElementById('protect-pass').value;
    const confirm = document.getElementById('protect-pass-confirm').value;
    if (!pass) { showToast('Enter a password', 'error'); return; }
    if (pass !== confirm) { showToast('Passwords do not match', 'error'); return; }
    showLoading();
    try {
        const bytes = await protectFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pdfBytes = await doc.save({ userPassword: pass, ownerPassword: pass });
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'protected.pdf');
        showToast('PDF protected!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  UNLOCK 
let unlockFile = null;

setupDragDrop('unlock-upload', files => { if (files[0]) loadUnlockFile(files[0]); });
document.getElementById('unlock-input').addEventListener('change', e => { if (e.target.files[0]) loadUnlockFile(e.target.files[0]); });

function loadUnlockFile(file) {
    unlockFile = file;
    document.getElementById('unlock-options').classList.remove('hidden');
    document.getElementById('unlock-btn').disabled = false;
}

async function executeUnlock() {
    if (!unlockFile) return;
    const pass = document.getElementById('unlock-pass').value;
    if (!pass) { showToast('Enter the password', 'error'); return; }
    showLoading();
    try {
        const bytes = await unlockFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'unlocked.pdf');
        showToast('PDF saved! (Note: pdf-lib may not fully remove encryption. If the file still asks for a password, use an offline tool.)');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  IMAGES TO PDF 
setupDragDrop('imgtopdf-upload', files => addImgFiles(files), true);
document.getElementById('imgtopdf-input').addEventListener('change', e => addImgFiles(e.target.files));

function addImgFiles(fileList) {
    for (const f of fileList) {
        if (f.type.startsWith('image/')) imgToPDFFiles.push(f);
    }
    renderImgFiles();
}

function renderImgFiles() {
    const container = document.getElementById('imgtopdf-files');
    container.innerHTML = '';
    imgToPDFFiles.forEach((f, i) => {
        container.innerHTML += `<div class="file-item"><span class="file-name">${escapeHTML(f.name)}</span><span class="file-size">${formatSize(f.size)}</span><button class="file-remove" onclick="removeImgFile(${i})">&times;</button></div>`;
    });
    document.getElementById('imgtopdf-btn').disabled = imgToPDFFiles.length === 0;
    document.getElementById('imgtopdf-options').classList.toggle('hidden', imgToPDFFiles.length === 0);
}

function removeImgFile(i) {
    imgToPDFFiles.splice(i, 1);
    renderImgFiles();
}

async function executeImgToPDF() {
    if (imgToPDFFiles.length === 0) return;
    showLoading();
    try {
        const doc = await PDFDocument.create();
        const pageSize = document.getElementById('imgtopdf-pagesize').value;
        for (const file of imgToPDFFiles) {
            const bytes = await file.arrayBuffer();
            let img;
            if (file.type === 'image/png') {
                img = await doc.embedPng(bytes);
            } else if (file.type === 'image/jpeg' || file.type === 'image/jpg') {
                img = await doc.embedJpg(bytes);
            } else {
                const bitmap = await createImageBitmap(new Blob([bytes], { type: file.type }));
                const canvas = document.createElement('canvas');
                canvas.width = bitmap.width;
                canvas.height = bitmap.height;
                canvas.getContext('2d').drawImage(bitmap, 0, 0);
                const pngDataUrl = canvas.toDataURL('image/png');
                const pngBytes = Uint8Array.from(atob(pngDataUrl.split(',')[1]), c => c.charCodeAt(0));
                img = await doc.embedPng(pngBytes);
            }
            let w, h;
            if (pageSize === 'fit') {
                w = img.width;
                h = img.height;
            } else if (pageSize === 'a4') {
                w = 595.28; h = 841.89;
            } else {
                w = 612; h = 792;
            }
            const page = doc.addPage([w, h]);
            const scale = Math.min(w / img.width, h / img.height);
            const sw = img.width * scale;
            const sh = img.height * scale;
            page.drawImage(img, {
                x: (w - sw) / 2,
                y: (h - sh) / 2,
                width: sw,
                height: sh
            });
        }
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'images.pdf');
        showToast('PDF created from images!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  EXTRACT TEXT 
let extractTextFile = null;
let extractTextTotalPages = 0;

setupDragDrop('extracttext-upload', files => { if (files[0]) loadExtractTextFile(files[0]); });
document.getElementById('extracttext-input').addEventListener('change', e => { if (e.target.files[0]) loadExtractTextFile(e.target.files[0]); });

document.getElementById('extracttext-all').addEventListener('change', e => {
    document.getElementById('extracttext-range-wrap').classList.toggle('hidden', e.target.checked);
});

async function loadExtractTextFile(file) {
    extractTextFile = file;
    const bytes = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    extractTextTotalPages = doc.numPages;
    document.getElementById('extracttext-options').classList.remove('hidden');
    document.getElementById('extracttext-btn').disabled = false;
}

async function executeExtractText() {
    if (!extractTextFile) return;
    showLoading();
    try {
        const bytes = await extractTextFile.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
        let pages;
        if (document.getElementById('extracttext-all').checked) {
            pages = Array.from({ length: doc.numPages }, (_, i) => i + 1);
        } else {
            const input = document.getElementById('extracttext-pages').value.trim();
            if (!input) { showToast('Enter page numbers', 'error'); hideLoading(); return; }
            pages = parsePageRanges(input, doc.numPages);
        }
        let text = '';
        for (const n of pages) {
            const page = await doc.getPage(n);
            const content = await page.getTextContent();
            const pageText = content.items.map(item => item.str).join(' ');
            text += `--- Page ${n} ---\n${pageText}\n\n`;
        }
        extractedTextContent = text;
        document.getElementById('extracttext-result').value = text;
        document.getElementById('extracttext-output').classList.remove('hidden');
        showToast('Text extracted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

function copyExtractedText() {
    navigator.clipboard.writeText(extractedTextContent).then(() => showToast('Copied!')).catch(() => showToast('Copy failed', 'error'));
}

function downloadExtractedText() {
    const blob = new Blob([extractedTextContent], { type: 'text/plain' });
    downloadBlob(blob, 'extracted-text.txt');
}

//  COMPRESS 
let compressFile = null;

setupDragDrop('compress-upload', files => { if (files[0]) loadCompressFile(files[0]); });
document.getElementById('compress-input').addEventListener('change', e => { if (e.target.files[0]) loadCompressFile(e.target.files[0]); });

function loadCompressFile(file) {
    compressFile = file;
    document.getElementById('compress-original-size').textContent = formatSize(file.size);
    document.getElementById('compress-info').classList.remove('hidden');
    document.getElementById('compress-btn').disabled = false;
}

async function executeCompress() {
    if (!compressFile) return;
    showLoading();
    try {
        const bytes = await compressFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const pdfBytes = await doc.save({ useObjectStreams: true });
        const original = compressFile.size;
        const compressed = pdfBytes.byteLength;
        const ratio = ((1 - compressed / original) * 100).toFixed(1);
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'compressed.pdf');
        showToast(`Compressed! ${formatSize(original)} \u2192 ${formatSize(compressed)} (${ratio}% smaller)`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  PDF TO IMAGES 
let pdfToImagesFile = null;
let pdfToImagesTotalPages = 0;

setupDragDrop('pdftoimages-upload', files => { if (files[0]) loadPDFToImagesFile(files[0]); });
document.getElementById('pdftoimages-input').addEventListener('change', e => { if (e.target.files[0]) loadPDFToImagesFile(e.target.files[0]); });

document.getElementById('pdftoimages-pages').addEventListener('change', e => {
    document.getElementById('pdftoimages-range-wrap').classList.toggle('hidden', e.target.value !== 'range');
});

async function loadPDFToImagesFile(file) {
    pdfToImagesFile = file;
    const bytes = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    pdfToImagesTotalPages = doc.numPages;
    document.getElementById('pdftoimages-options').classList.remove('hidden');
    document.getElementById('pdftoimages-btn').disabled = false;
}

async function executePDFToImages() {
    if (!pdfToImagesFile) return;
    showLoading();
    try {
        const bytes = await pdfToImagesFile.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
        const format = document.getElementById('pdftoimages-format').value;
        const scale = parseInt(document.getElementById('pdftoimages-scale').value);
        let pages;
        if (document.getElementById('pdftoimages-pages').value === 'all') {
            pages = Array.from({ length: doc.numPages }, (_, i) => i + 1);
        } else {
            const input = document.getElementById('pdftoimages-range').value.trim();
            if (!input) { showToast('Enter page range', 'error'); hideLoading(); return; }
            pages = parsePageRanges(input, doc.numPages);
        }
        for (const n of pages) {
            const page = await doc.getPage(n);
            const viewport = page.getViewport({ scale });
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
            const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
            const quality = format === 'jpeg' ? 0.92 : undefined;
            const blob = await new Promise(r => canvas.toBlob(r, mimeType, quality));
            downloadBlob(blob, `page-${n}.${format === 'jpeg' ? 'jpg' : 'png'}`);
            await new Promise(r => setTimeout(r, 200));
        }
        showToast(`${pages.length} image(s) exported!`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  PAGE NUMBERS 
let pageNumFile = null;

setupDragDrop('pagenumbers-upload', files => { if (files[0]) loadPageNumFile(files[0]); });
document.getElementById('pagenumbers-input').addEventListener('change', e => { if (e.target.files[0]) loadPageNumFile(e.target.files[0]); });

function loadPageNumFile(file) {
    pageNumFile = file;
    document.getElementById('pagenumbers-options').classList.remove('hidden');
    document.getElementById('pagenumbers-btn').disabled = false;
}

async function executePageNumbers() {
    if (!pageNumFile) return;
    showLoading();
    try {
        const bytes = await pageNumFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const pos = document.getElementById('pagenumbers-pos').value;
        const startNum = parseInt(document.getElementById('pagenumbers-start').value);
        const fontSize = parseInt(document.getElementById('pagenumbers-size').value);
        const prefix = document.getElementById('pagenumbers-prefix').value;
        const suffix = document.getElementById('pagenumbers-suffix').value;
        const color = hexToRgb(document.getElementById('pagenumbers-color').value);
        const pages = doc.getPages();
        const totalPages = pages.length;

        pages.forEach((page, i) => {
            const { width, height } = page.getSize();
            const num = startNum + i;
            const text = prefix + num + (suffix ? suffix.replace(/\d+/g, totalPages) : '');
            const textWidth = font.widthOfTextAtSize(text, fontSize);
            let x, y;
            const margin = 36;
            if (pos.includes('bottom')) y = margin;
            else y = height - margin;
            if (pos.includes('left')) x = margin;
            else if (pos.includes('right')) x = width - textWidth - margin;
            else x = (width - textWidth) / 2;
            page.drawText(text, { x, y, font, size: fontSize, color });
        });

        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'numbered.pdf');
        showToast('Page numbers added!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  EXTRACT IMAGES 
let extractImagesFile = null;

setupDragDrop('extractimages-upload', files => { if (files[0]) loadExtractImagesFile(files[0]); });
document.getElementById('extractimages-input').addEventListener('change', e => { if (e.target.files[0]) loadExtractImagesFile(e.target.files[0]); });

async function loadExtractImagesFile(file) {
    extractImagesFile = file;
    document.getElementById('extractimages-btn').disabled = false;
}

async function executeExtractImages() {
    if (!extractImagesFile) return;
    showLoading();
    extractedImages = [];
    try {
        const bytes = await extractImagesFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pages = doc.getPages();
        let imageCount = 0;

        for (let i = 0; i < pages.length; i++) {
            const page = pages[i];
            const resources = page.node.get(PDFLib.PDFName.of('Resources'));
            if (!resources) continue;
            const xObject = resources.get(PDFLib.PDFName.of('XObject'));
            if (!xObject) continue;
            const xObjDict = xObject instanceof PDFLib.PDFDict ? xObject : null;
            if (!xObjDict) continue;

            for (const [key, ref] of xObjDict.entries()) {
                try {
                    const obj = ref instanceof PDFLib.PDFRef ? doc.context.lookup(ref) : ref;
                    // Embedded images are PDFRawStream objects whose properties live on obj.dict
                    const dict = obj instanceof PDFLib.PDFDict ? obj : (obj && obj.dict);
                    if (!dict || typeof dict.get !== 'function') continue;
                    const subtype = dict.get(PDFLib.PDFName.of('Subtype'));
                    if (subtype && subtype.toString() === '/Image') {
                        const w = dict.get(PDFLib.PDFName.of('Width'));
                        const h = dict.get(PDFLib.PDFName.of('Height'));
                        const filter = dict.get(PDFLib.PDFName.of('Filter'));
                        imageCount++;
                        extractedImages.push({
                            page: i + 1,
                            width: w ? w.value : '?',
                            height: h ? h.value : '?',
                            filter: filter ? filter.toString() : 'Unknown',
                            index: imageCount
                        });
                    }
                } catch (e) { /* skip unresolvable refs */ }
            }
        }

        if (extractedImages.length === 0) {
            showToast('No embedded images found in PDF', 'error');
            hideLoading();
            return;
        }

        const grid = document.getElementById('extractimages-grid');
        grid.innerHTML = '';
        extractedImages.forEach(img => {
            const item = document.createElement('div');
            item.className = 'reorder-item';
            item.style.cursor = 'default';
            item.innerHTML = `<div style="padding:10px;font-size:0.75rem;color:var(--text-secondary);"><strong style="color:var(--text-primary);">Image #${img.index}</strong><br>Page ${img.page}<br>${img.width} x ${img.height}<br><span style="font-size:0.65rem;">${img.filter}</span></div>`;
            grid.appendChild(item);
        });

        document.getElementById('extractimages-output').classList.remove('hidden');
        showToast(`${extractedImages.length} image(s) found! (Preview only -- embedded images cannot be reliably extracted client-side)`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

function downloadAllExtractedImages() {
    showToast('Note: Reliable image extraction requires server-side tools. This shows image metadata found in the PDF.', 'error');
}

//  CROP 
let cropFile = null;

setupDragDrop('crop-upload', files => { if (files[0]) loadCropFile(files[0]); });
document.getElementById('crop-input').addEventListener('change', e => { if (e.target.files[0]) loadCropFile(e.target.files[0]); });

function loadCropFile(file) {
    cropFile = file;
    document.getElementById('crop-options').classList.remove('hidden');
    document.getElementById('crop-btn').disabled = false;
}

async function executeCrop() {
    if (!cropFile) return;
    showLoading();
    try {
        const top = parseInt(document.getElementById('crop-top').value) || 0;
        const right = parseInt(document.getElementById('crop-right').value) || 0;
        const bottom = parseInt(document.getElementById('crop-bottom').value) || 0;
        const left = parseInt(document.getElementById('crop-left').value) || 0;
        if (top + right + bottom + left === 0) { showToast('Set at least one margin', 'error'); hideLoading(); return; }

        const bytes = await cropFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        doc.getPages().forEach(page => {
            const { width, height } = page.getSize();
            const newW = width - left - right;
            const newH = height - top - bottom;
            if (newW <= 0 || newH <= 0) {
                throw new Error(`Crop margins too large for page (${Math.round(width)}x${Math.round(height)} pt). Reduce margins.`);
            }
            page.setMediaBox(left, bottom, newW, newH);
        });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'cropped.pdf');
        showToast('Pages cropped!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  RESIZE 
let resizeFile = null;

const PAGE_SIZES = {
    a4: [595.28, 841.89],
    letter: [612, 792],
    legal: [612, 1008],
    a3: [841.89, 1190.55],
    a5: [419.53, 595.28]
};

setupDragDrop('resize-upload', files => { if (files[0]) loadResizeFile(files[0]); });
document.getElementById('resize-input').addEventListener('change', e => { if (e.target.files[0]) loadResizeFile(e.target.files[0]); });

document.getElementById('resize-target').addEventListener('change', e => {
    document.getElementById('resize-custom-wrap').classList.toggle('hidden', e.target.value !== 'custom');
});

function loadResizeFile(file) {
    resizeFile = file;
    document.getElementById('resize-options').classList.remove('hidden');
    document.getElementById('resize-btn').disabled = false;
}

async function executeResize() {
    if (!resizeFile) return;
    showLoading();
    try {
        const target = document.getElementById('resize-target').value;
        let newW, newH;
        if (target === 'custom') {
            newW = parseInt(document.getElementById('resize-custom-w').value);
            newH = parseInt(document.getElementById('resize-custom-h').value);
        } else {
            [newW, newH] = PAGE_SIZES[target];
        }
        const bytes = await resizeFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        doc.getPages().forEach(page => {
            const { width, height } = page.getSize();
            const scaleX = newW / width;
            const scaleY = newH / height;
            const scale = Math.min(scaleX, scaleY);
            page.setSize(newW, newH);
            page.scaleContent(scale, scale);
        });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'resized.pdf');
        showToast(`Pages resized to ${target === 'custom' ? newW + 'x' + newH : target.toUpperCase()}!`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  HEADER / FOOTER 
let headerFooterFile = null;

setupDragDrop('headerfooter-upload', files => { if (files[0]) loadHeaderFooterFile(files[0]); });
document.getElementById('headerfooter-input').addEventListener('change', e => { if (e.target.files[0]) loadHeaderFooterFile(e.target.files[0]); });

function loadHeaderFooterFile(file) {
    headerFooterFile = file;
    document.getElementById('headerfooter-options').classList.remove('hidden');
    document.getElementById('hf-btn').disabled = false;
}

async function executeHeaderFooter() {
    if (!headerFooterFile) return;
    const headerText = document.getElementById('hf-header').value;
    const footerText = document.getElementById('hf-footer').value;
    if (!headerText && !footerText) { showToast('Enter header or footer text', 'error'); return; }
    showLoading();
    try {
        const bytes = await headerFooterFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const font = await doc.embedFont(StandardFonts.Helvetica);
        const fontSize = parseInt(document.getElementById('hf-size').value);
        const color = hexToRgb(document.getElementById('hf-color').value);
        const offset = parseInt(document.getElementById('hf-offset').value);

        doc.getPages().forEach(page => {
            const { width, height } = page.getSize();
            if (headerText) {
                const hw = font.widthOfTextAtSize(headerText, fontSize);
                page.drawText(headerText, {
                    x: (width - hw) / 2,
                    y: height - offset,
                    font, size: fontSize, color
                });
            }
            if (footerText) {
                const fw = font.widthOfTextAtSize(footerText, fontSize);
                page.drawText(footerText, {
                    x: (width - fw) / 2,
                    y: offset - fontSize,
                    font, size: fontSize, color
                });
            }
        });
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'header-footer.pdf');
        showToast('Header & footer added!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  WHITEOUT 
let whiteoutFile = null;
let whiteoutRectCount = 0;

setupDragDrop('whiteout-upload', files => { if (files[0]) loadWhiteoutFile(files[0]); });
document.getElementById('whiteout-input').addEventListener('change', e => { if (e.target.files[0]) loadWhiteoutFile(e.target.files[0]); });

function loadWhiteoutFile(file) {
    whiteoutFile = file;
    document.getElementById('whiteout-options').classList.remove('hidden');
    document.getElementById('whiteout-btn').disabled = false;
    document.getElementById('whiteout-rects').innerHTML = '';
    whiteoutRectCount = 0;
    addWhiteoutRect();
}

function addWhiteoutRect() {
    whiteoutRectCount++;
    const container = document.getElementById('whiteout-rects');
    const row = document.createElement('div');
    row.className = 'form-row';
    row.style.alignItems = 'flex-end';
    row.innerHTML = `
        <div class="option-group"><label>X:</label><input type="number" class="wo-x" value="50"></div>
        <div class="option-group"><label>Y:</label><input type="number" class="wo-y" value="700"></div>
        <div class="option-group"><label>W:</label><input type="number" class="wo-w" value="200"></div>
        <div class="option-group"><label>H:</label><input type="number" class="wo-h" value="40"></div>
        <button class="file-remove" onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--error);cursor:pointer;font-size:1.2rem;padding-bottom:4px;">&times;</button>
    `;
    container.appendChild(row);
}

async function executeWhiteout() {
    if (!whiteoutFile) return;
    showLoading();
    try {
        const pageNum = parseInt(document.getElementById('wo-page').value);
        const bytes = await whiteoutFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const page = doc.getPage(pageNum - 1);
        if (!page) { showToast('Invalid page number', 'error'); hideLoading(); return; }

        const xInputs = document.querySelectorAll('.wo-x');
        const yInputs = document.querySelectorAll('.wo-y');
        const wInputs = document.querySelectorAll('.wo-w');
        const hInputs = document.querySelectorAll('.wo-h');

        for (let i = 0; i < xInputs.length; i++) {
            const x = parseInt(xInputs[i].value);
            const y = parseInt(yInputs[i].value);
            const w = parseInt(wInputs[i].value);
            const h = parseInt(hInputs[i].value);
            page.drawRectangle({
                x, y, width: w, height: h,
                color: rgb(1, 1, 1),
                borderWidth: 0
            });
        }

        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'whiteout.pdf');
        showToast('Whiteout applied!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  FILL FORMS 
let fillFormsFile = null;
let fillFormsFields = [];

setupDragDrop('fillforms-upload', files => { if (files[0]) loadFillFormsFile(files[0]); });
document.getElementById('fillforms-input').addEventListener('change', e => { if (e.target.files[0]) loadFillFormsFile(e.target.files[0]); });

async function loadFillFormsFile(file) {
    fillFormsFile = file;
    showLoading();
    try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const form = doc.getForm();
        const fields = form.getFields();
        fillFormsFields = [];
        const container = document.getElementById('fillforms-fields');
        container.innerHTML = '';

        if (fields.length === 0) {
            container.innerHTML = '<p style="color:var(--text-secondary);margin:1rem 0;">No form fields found in this PDF.</p>';
            hideLoading();
            return;
        }

        fields.forEach((field, i) => {
            const name = field.getName();
            const type = field.constructor.name;
            fillFormsFields.push({ name, type, index: i });
            const row = document.createElement('div');
            row.className = 'form-row';
            row.style.marginBottom = '0.5rem';
            row.innerHTML = `<div class="option-group" style="flex:2;"><label>${name} (${type})</label><input type="text" class="ff-val" data-index="${i}" placeholder="Value"></div>`;
            container.appendChild(row);
        });

        document.getElementById('fillforms-btn').disabled = false;
    } catch (e) {
        showToast('Error loading form: ' + e.message, 'error');
    }
    hideLoading();
}

async function executeFillForms() {
    if (!fillFormsFile) return;
    showLoading();
    try {
        const bytes = await fillFormsFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const form = doc.getForm();
        const fields = form.getFields();
        const inputs = document.querySelectorAll('.ff-val');

        inputs.forEach(input => {
            const idx = parseInt(input.dataset.index);
            const val = input.value.trim();
            if (!val) return;
            const field = fields[idx];
            if (!field) return;
            try {
                if (field instanceof PDFLib.PDFTextField) field.setText(val);
                else if (field instanceof PDFLib.PDFCheckBox) field.check();
                else if (field instanceof PDFLib.PDFDropdown) field.select(val);
            } catch (e) { /* skip invalid values */ }
        });

        form.flatten();
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'filled-form.pdf');
        showToast('Form filled & flattened!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  DIGITAL SIGNATURE 
let signatureFile = null;
let sigCanvas, sigCtx;
let isDrawing = false;
let sigCanvasInitialized = false;

setupDragDrop('signature-upload', files => { if (files[0]) loadSignatureFile(files[0]); });
document.getElementById('signature-pdf-input').addEventListener('change', e => { if (e.target.files[0]) loadSignatureFile(e.target.files[0]); });

function loadSignatureFile(file) {
    signatureFile = file;
    document.getElementById('signature-options').classList.remove('hidden');
    document.getElementById('sig-btn').disabled = false;
    initSignatureCanvas();
}

function initSignatureCanvas() {
    sigCanvas = document.getElementById('sig-canvas');
    sigCtx = sigCanvas.getContext('2d');
    sigCtx.strokeStyle = '#000';
    sigCtx.lineWidth = 2;
    sigCtx.lineCap = 'round';
    sigCtx.fillStyle = '#fff';
    sigCtx.fillRect(0, 0, sigCanvas.width, sigCanvas.height);

    if (sigCanvasInitialized) return;
    sigCanvasInitialized = true;

    sigCanvas.addEventListener('mousedown', e => {
        isDrawing = true;
        sigCtx.beginPath();
        sigCtx.moveTo(e.offsetX, e.offsetY);
    });
    sigCanvas.addEventListener('mousemove', e => {
        if (!isDrawing) return;
        sigCtx.lineTo(e.offsetX, e.offsetY);
        sigCtx.stroke();
    });
    sigCanvas.addEventListener('mouseup', () => { isDrawing = false; signatureCanvasData = sigCanvas.toDataURL(); });
    sigCanvas.addEventListener('mouseleave', () => { isDrawing = false; });
}

function clearSignatureCanvas() {
    if (sigCtx) {
        sigCtx.fillStyle = '#fff';
        sigCtx.fillRect(0, 0, sigCanvas.width, sigCanvas.height);
        signatureCanvasData = null;
    }
}

document.getElementById('sig-image-input').addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        signatureImageData = ev.target.result;
        showToast('Signature image loaded');
    };
    reader.readAsDataURL(file);
});

async function executeSignature() {
    if (!signatureFile) return;
    showLoading();
    try {
        const bytes = await signatureFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const pageNum = parseInt(document.getElementById('sig-page').value);
        const x = parseInt(document.getElementById('sig-x').value);
        const y = parseInt(document.getElementById('sig-y').value);
        const w = parseInt(document.getElementById('sig-w').value);

        const imgData = signatureImageData || signatureCanvasData;
        if (!imgData) { showToast('Draw or upload a signature first', 'error'); hideLoading(); return; }

        const imgBytes = Uint8Array.from(atob(imgData.split(',')[1]), c => c.charCodeAt(0));
        let img;
        if (imgData.includes('image/png')) {
            img = await doc.embedPng(imgBytes);
        } else {
            img = await doc.embedJpg(imgBytes);
        }

        const ratio = img.height / img.width;
        const page = doc.getPage(pageNum - 1);
        page.drawImage(img, { x, y, width: w, height: w * ratio });

        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'signed.pdf');
        showToast('Signature applied!');
        signatureImageData = null;
        signatureCanvasData = null;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  DUPLICATE PAGES 
let duplicateFile = null;
let duplicateTotalPages = 0;

setupDragDrop('duplicate-upload', files => { if (files[0]) loadDuplicateFile(files[0]); });
document.getElementById('duplicate-input').addEventListener('change', e => { if (e.target.files[0]) loadDuplicateFile(e.target.files[0]); });

async function loadDuplicateFile(file) {
    duplicateFile = file;
    const bytes = await file.arrayBuffer();
    duplicateTotalPages = await renderPDFThumbnails(bytes, 'duplicate-preview');
    document.getElementById('duplicate-options').classList.remove('hidden');
    document.getElementById('dup-btn').disabled = false;
}

async function executeDuplicate() {
    if (!duplicateFile) return;
    const input = document.getElementById('dup-pages').value.trim();
    if (!input) { showToast('Enter page numbers', 'error'); return; }
    showLoading();
    try {
        const count = parseInt(document.getElementById('dup-count').value);
        const position = document.querySelector('input[name="dup-position"]:checked').value;
        const pageNumbers = parsePageRanges(input, duplicateTotalPages);
        const bytes = await duplicateFile.arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const newDoc = await PDFDocument.create();
        const srcPages = srcDoc.getPageIndices();
        let pagesToCopy = [];

        if (position === 'after') {
            for (const idx of srcPages) {
                pagesToCopy.push(idx);
                if (pageNumbers.includes(idx + 1)) {
                    for (let c = 0; c < count; c++) pagesToCopy.push(idx);
                }
            }
        } else {
            for (const idx of srcPages) pagesToCopy.push(idx);
            for (const num of pageNumbers) {
                for (let c = 0; c < count; c++) pagesToCopy.push(num - 1);
            }
        }

        const pages = await newDoc.copyPages(srcDoc, pagesToCopy);
        pages.forEach(p => newDoc.addPage(p));
        const pdfBytes = await newDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'duplicated.pdf');
        showToast('Pages duplicated!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  OVERLAY PDFs 
let overlayBaseFile = null;
let overlayTopFile = null;

setupDragDrop('overlay-base-upload', files => { if (files[0]) { overlayBaseFile = files[0]; checkOverlayReady(); }});
document.getElementById('overlay-base-input').addEventListener('change', e => { if (e.target.files[0]) { overlayBaseFile = e.target.files[0]; checkOverlayReady(); }});

setupDragDrop('overlay-top-upload', files => { if (files[0]) { overlayTopFile = files[0]; checkOverlayReady(); }});
document.getElementById('overlay-top-input').addEventListener('change', e => { if (e.target.files[0]) { overlayTopFile = e.target.files[0]; checkOverlayReady(); }});

function checkOverlayReady() {
    const ready = overlayBaseFile && overlayTopFile;
    document.getElementById('overlay-options').classList.toggle('hidden', !ready);
    document.getElementById('overlay-btn').disabled = !ready;
}

async function executeOverlay() {
    if (!overlayBaseFile || !overlayTopFile) return;
    showLoading();
    try {
        const baseBytes = await overlayBaseFile.arrayBuffer();
        const topBytes = await overlayTopFile.arrayBuffer();
        const baseDoc = await PDFDocument.load(baseBytes);
        const topDoc = await PDFDocument.load(topBytes);
        const xOff = parseInt(document.getElementById('overlay-x').value) || 0;
        const yOff = parseInt(document.getElementById('overlay-y').value) || 0;
        const scaleVal = parseFloat(document.getElementById('overlay-scale').value) || 1;

        const topPages = topDoc.getPages();
        const basePages = baseDoc.getPages();

        for (let i = 0; i < Math.min(topPages.length, basePages.length); i++) {
            const topPage = topPages[i];
            const basePage = basePages[i];
            const topSize = topPage.getSize();
            const embeddedPage = await baseDoc.embedPage(topPage);
            basePage.drawPage(embeddedPage, {
                x: xOff,
                y: yOff,
                width: topSize.width * scaleVal,
                height: topSize.height * scaleVal
            });
        }

        const pdfBytes = await baseDoc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'overlaid.pdf');
        showToast('PDFs overlaid!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  EDIT METADATA 
let editMetadataFile = null;
let editMetadataCustomCount = 0;

setupDragDrop('editmetadata-upload', files => { if (files[0]) loadEditMetadataFile(files[0]); });
document.getElementById('editmetadata-input').addEventListener('change', e => { if (e.target.files[0]) loadEditMetadataFile(e.target.files[0]); });

async function loadEditMetadataFile(file) {
    editMetadataFile = file;
    showLoading();
    try {
        const bytes = await file.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        document.getElementById('emd-title').value = doc.getTitle() || '';
        document.getElementById('emd-author').value = doc.getAuthor() || '';
        document.getElementById('emd-subject').value = doc.getSubject() || '';
        document.getElementById('emd-creator').value = doc.getCreator() || '';
        document.getElementById('emd-producer').value = doc.getProducer() || '';
        const keywords = doc.getKeywords();
        document.getElementById('emd-keywords').value = keywords ? keywords.join(', ') : '';
        document.getElementById('emd-custom-fields').innerHTML = '';
        editMetadataCustomCount = 0;
        document.getElementById('editmetadata-fields').classList.remove('hidden');
        document.getElementById('emd-save-btn').disabled = false;
        document.getElementById('emd-clear-btn').disabled = false;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

function addCustomMetaField(key = '', value = '') {
    editMetadataCustomCount++;
    const container = document.getElementById('emd-custom-fields');
    const row = document.createElement('div');
    row.className = 'form-row';
    row.style.alignItems = 'flex-end';
    row.innerHTML = `
        <div class="option-group" style="flex:1;"><label>Key:</label><input type="text" class="emd-custom-key" value="${key}" placeholder="e.g. Category"></div>
        <div class="option-group" style="flex:1;"><label>Value:</label><input type="text" class="emd-custom-val" value="${value}" placeholder="Value"></div>
        <button class="file-remove" onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--error);cursor:pointer;font-size:1.2rem;padding-bottom:4px;">&times;</button>
    `;
    container.appendChild(row);
}

async function executeSaveMetadata() {
    if (!editMetadataFile) return;
    showLoading();
    try {
        const bytes = await editMetadataFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        doc.setTitle(document.getElementById('emd-title').value);
        doc.setAuthor(document.getElementById('emd-author').value);
        doc.setSubject(document.getElementById('emd-subject').value);
        doc.setCreator(document.getElementById('emd-creator').value);
        doc.setProducer(document.getElementById('emd-producer').value);
        doc.setModificationDate(new Date());

        const keywords = document.getElementById('emd-keywords').value;
        if (keywords) {
            doc.setKeywords(keywords.split(',').map(k => k.trim()).filter(Boolean));
        }

        const customKeys = document.querySelectorAll('.emd-custom-key');
        const customVals = document.querySelectorAll('.emd-custom-val');
        for (let i = 0; i < customKeys.length; i++) {
            const k = customKeys[i].value.trim();
            const v = customVals[i].value.trim();
            if (k) {
                try {
                    doc.addCustomMetadata(k, v);
                } catch (e) { /* pdf-lib may not support all custom fields */ }
            }
        }

        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'metadata-updated.pdf');
        showToast('Metadata saved!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

async function executeClearMetadata() {
    if (!editMetadataFile) return;
    showLoading();
    try {
        const bytes = await editMetadataFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        doc.setTitle('');
        doc.setAuthor('');
        doc.setSubject('');
        doc.setCreator('');
        doc.setProducer('');
        doc.setKeywords([]);
        doc.setCreationDate(new Date(0));
        doc.setModificationDate(new Date(0));
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'no-metadata.pdf');
        showToast('All metadata cleared!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  FLATTEN 
let flattenFile = null;

setupDragDrop('flatten-upload', files => { if (files[0]) loadFlattenFile(files[0]); });
document.getElementById('flatten-input').addEventListener('change', e => { if (e.target.files[0]) loadFlattenFile(e.target.files[0]); });

function loadFlattenFile(file) {
    flattenFile = file;
    document.getElementById('flatten-info').classList.remove('hidden');
    document.getElementById('flatten-btn').disabled = false;
}

async function executeFlatten() {
    if (!flattenFile) return;
    showLoading();
    try {
        const bytes = await flattenFile.arrayBuffer();
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        const form = doc.getForm();
        form.flatten();
        const pdfBytes = await doc.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'flattened.pdf');
        showToast('PDF flattened!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  PDF TO HTML 
let pdfToHTMLFile = null;
let pdfToHTMLTotalPages = 0;

setupDragDrop('pdftohtml-upload', files => { if (files[0]) loadPDFToHTMLFile(files[0]); });
document.getElementById('pdftohtml-input').addEventListener('change', e => { if (e.target.files[0]) loadPDFToHTMLFile(e.target.files[0]); });

document.getElementById('pdftohtml-all').addEventListener('change', e => {
    document.getElementById('pdftohtml-range-wrap').classList.toggle('hidden', e.target.checked);
});

async function loadPDFToHTMLFile(file) {
    pdfToHTMLFile = file;
    const bytes = await file.arrayBuffer();
    const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
    pdfToHTMLTotalPages = doc.numPages;
    document.getElementById('pdftohtml-options').classList.remove('hidden');
    document.getElementById('pdftohtml-btn').disabled = false;
}

async function executePDFToHTML() {
    if (!pdfToHTMLFile) return;
    showLoading();
    try {
        const bytes = await pdfToHTMLFile.arrayBuffer();
        const doc = await pdfjsLib.getDocument({ data: bytes }).promise;
        let pages;
        if (document.getElementById('pdftohtml-all').checked) {
            pages = Array.from({ length: doc.numPages }, (_, i) => i + 1);
        } else {
            const input = document.getElementById('pdftohtml-range').value.trim();
            if (!input) { showToast('Enter page range', 'error'); hideLoading(); return; }
            pages = parsePageRanges(input, doc.numPages);
        }

        let html = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>Converted PDF</title>\n<style>\nbody { font-family: sans-serif; max-width: 800px; margin: 2rem auto; color: #222; }\n.page { page-break-after: always; padding: 2rem 0; border-bottom: 1px solid #ccc; }\n.page:last-child { border-bottom: none; }\n.page-title { font-size: 0.8rem; color: #888; margin-bottom: 1rem; }\n.line { white-space: pre-wrap; font-size: 14px; line-height: 1.5; }\n</style>\n</head>\n<body>\n`;

        for (const n of pages) {
            const page = await doc.getPage(n);
            const content = await page.getTextContent();
            html += `<div class="page">\n<div class="page-title">Page ${n}</div>\n`;
            let lastY = null;
            let lineText = '';
            for (const item of content.items) {
                if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
                    html += `<div class="line">${escapeHTML(lineText.trim())}</div>\n`;
                    lineText = '';
                }
                lineText += item.str + ' ';
                lastY = item.transform[5];
            }
            if (lineText.trim()) html += `<div class="line">${escapeHTML(lineText.trim())}</div>\n`;
            html += `</div>\n`;
        }
        html += `</body>\n</html>`;

        const blob = new Blob([html], { type: 'text/html' });
        downloadBlob(blob, 'converted.html');
        showToast(`${pages.length} page(s) converted to HTML!`);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

function escapeHTML(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// 
// IMAGE TOOLS (100% offline  Canvas API)
// 

function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Failed to load image'));
            img.src = e.target.result;
        };
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
    });
}

function downloadCanvas(canvas, filename, mimeType, quality) {
    // Accept either a canvas or an HTMLImageElement
    let target = canvas;
    if (typeof canvas.toBlob !== 'function') {
        target = document.createElement('canvas');
        target.width = canvas.naturalWidth || canvas.width;
        target.height = canvas.naturalHeight || canvas.height;
        target.getContext('2d').drawImage(canvas, 0, 0);
    }
    target.toBlob(blob => {
        if (blob) downloadBlob(blob, filename);
    }, mimeType, quality);
}

function canvasToExportName(originalName, mime) {
    const base = originalName.replace(/\.[^.]+$/, '');
    const ext = mime === 'image/png' ? '.png' : mime === 'image/webp' ? '.webp' : '.jpg';
    return base + ext;
}

function gcd(a, b) { return b === 0 ? a : gcd(b, a % b); }

//  FORMAT CONVERT 
let imgFormatFile = null;

setupDragDrop('imgformat-upload', files => { if (files[0]) loadImgFormatFile(files[0]); });
document.getElementById('imgformat-input').addEventListener('change', e => { if (e.target.files[0]) loadImgFormatFile(e.target.files[0]); });

document.getElementById('imgformat-out').addEventListener('change', e => {
    const wrap = document.getElementById('imgformat-quality-wrap');
    wrap.classList.toggle('hidden', e.target.value === 'image/png');
});

async function loadImgFormatFile(file) {
    imgFormatFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgformat-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    const num = document.createElement('div');
    num.className = 'page-num';
    num.textContent = `${img.width} x ${img.height}`;
    thumb.appendChild(num);
    container.appendChild(thumb);
    document.getElementById('imgformat-options').classList.remove('hidden');
    document.getElementById('imgformat-btn').disabled = false;
}

async function executeImgFormat() {
    if (!imgFormatFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgFormatFile);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const mime = document.getElementById('imgformat-out').value;
        const quality = parseFloat(document.getElementById('imgformat-quality').value);
        const outName = canvasToExportName(imgFormatFile.name, mime);
        downloadCanvas(canvas, outName, mime, quality);
        showToast('Image converted!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  RESIZE 
let imgResizeFile = null;
let imgResizeAspect = 1;

setupDragDrop('imgresize-upload', files => { if (files[0]) loadImgResizeFile(files[0]); });
document.getElementById('imgresize-input').addEventListener('change', e => { if (e.target.files[0]) loadImgResizeFile(e.target.files[0]); });

document.getElementById('imgresize-lock').addEventListener('change', e => {
    if (e.target.checked) {
        const w = parseInt(document.getElementById('imgresize-w').value);
        document.getElementById('imgresize-h').value = Math.round(w / imgResizeAspect);
    }
});

document.getElementById('imgresize-w').addEventListener('input', e => {
    if (document.getElementById('imgresize-lock').checked) {
        document.getElementById('imgresize-h').value = Math.round(parseInt(e.target.value) / imgResizeAspect);
    }
});

document.getElementById('imgresize-h').addEventListener('input', e => {
    if (document.getElementById('imgresize-lock').checked) {
        document.getElementById('imgresize-w').value = Math.round(parseInt(e.target.value) * imgResizeAspect);
    }
});

async function loadImgResizeFile(file) {
    imgResizeFile = file;
    const img = await loadImageFromFile(file);
    imgResizeAspect = img.width / img.height;
    document.getElementById('imgresize-original').textContent = `${img.width} x ${img.height} px -- ${formatSize(file.size)}`;
    document.getElementById('imgresize-w').value = img.width;
    document.getElementById('imgresize-h').value = img.height;
    document.getElementById('imgresize-info').classList.remove('hidden');
    document.getElementById('imgresize-options').classList.remove('hidden');
    document.getElementById('imgresize-btn').disabled = false;
}

async function executeImgResize() {
    if (!imgResizeFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgResizeFile);
        const w = parseInt(document.getElementById('imgresize-w').value);
        const h = parseInt(document.getElementById('imgresize-h').value);
        if (!w || !h || w < 1 || h < 1) { showToast('Invalid dimensions', 'error'); hideLoading(); return; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        downloadCanvas(canvas, imgResizeFile.name.replace(/\.[^.]+$/, '') + '_' + w + 'x' + h + '.png', 'image/png');
        showToast(`Resized to ${w} x ${h}!`);
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  CROP 
let imgCropFile = null;
let imgCropW = 0, imgCropH = 0;

setupDragDrop('imgcrop-upload', files => { if (files[0]) loadImgCropFile(files[0]); });
document.getElementById('imgcrop-input').addEventListener('change', e => { if (e.target.files[0]) loadImgCropFile(e.target.files[0]); });

async function loadImgCropFile(file) {
    imgCropFile = file;
    const img = await loadImageFromFile(file);
    imgCropW = img.width; imgCropH = img.height;
    document.getElementById('imgcrop-original').textContent = `${img.width} x ${img.height} px`;
    document.getElementById('imgcrop-w').value = img.width;
    document.getElementById('imgcrop-h').value = img.height;
    document.getElementById('imgcrop-x').value = 0;
    document.getElementById('imgcrop-y').value = 0;
    document.getElementById('imgcrop-info').classList.remove('hidden');
    document.getElementById('imgcrop-options').classList.remove('hidden');
    document.getElementById('imgcrop-btn').disabled = false;
}

async function executeImgCrop() {
    if (!imgCropFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgCropFile);
        const x = parseInt(document.getElementById('imgcrop-x').value) || 0;
        const y = parseInt(document.getElementById('imgcrop-y').value) || 0;
        const w = parseInt(document.getElementById('imgcrop-w').value);
        const h = parseInt(document.getElementById('imgcrop-h').value);
        if (!w || !h || w < 1 || h < 1) { showToast('Invalid crop dimensions', 'error'); hideLoading(); return; }
        if (x + w > img.width || y + h > img.height) { showToast('Crop region exceeds image bounds', 'error'); hideLoading(); return; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
        downloadCanvas(canvas, imgCropFile.name.replace(/\.[^.]+$/, '') + '_cropped.png', 'image/png');
        showToast('Image cropped!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  ROTATE / FLIP 
let imgRotateFile = null;

setupDragDrop('imgrotate-upload', files => { if (files[0]) loadImgRotateFile(files[0]); });
document.getElementById('imgrotate-input').addEventListener('change', e => { if (e.target.files[0]) loadImgRotateFile(e.target.files[0]); });

async function loadImgRotateFile(file) {
    imgRotateFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgrotate-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    const num = document.createElement('div');
    num.className = 'page-num';
    num.textContent = `${img.width} x ${img.height}`;
    thumb.appendChild(num);
    container.appendChild(thumb);
    document.getElementById('imgrotate-options').classList.remove('hidden');
    document.getElementById('imgrotate-btn').disabled = false;
}

async function executeImgRotate() {
    if (!imgRotateFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgRotateFile);
        const rotateDeg = parseInt(document.getElementById('imgrotate-degrees').value);
        const flip = document.getElementById('imgrotate-flip').value;
        const isRot90 = rotateDeg === 90 || rotateDeg === 270;
        const rotW = isRot90 ? img.height : img.width;
        const rotH = isRot90 ? img.width : img.height;

        let source = img;
        let srcW = img.width, srcH = img.height;

        if (rotateDeg !== 0) {
            const rotCanvas = document.createElement('canvas');
            rotCanvas.width = rotW; rotCanvas.height = rotH;
            const rotCtx = rotCanvas.getContext('2d');
            rotCtx.translate(rotW / 2, rotH / 2);
            rotCtx.rotate(rotateDeg * Math.PI / 180);
            rotCtx.drawImage(img, -img.width / 2, -img.height / 2);
            source = rotCanvas;
            srcW = rotW; srcH = rotH;
        }

        if (flip !== 'none') {
            const flipCanvas = document.createElement('canvas');
            flipCanvas.width = srcW; flipCanvas.height = srcH;
            const flipCtx = flipCanvas.getContext('2d');
            if (flip === 'horizontal' || flip === 'both') {
                flipCtx.translate(srcW, 0);
                flipCtx.scale(-1, 1);
            }
            if (flip === 'vertical' || flip === 'both') {
                flipCtx.translate(0, srcH);
                flipCtx.scale(1, -1);
            }
            flipCtx.drawImage(source, 0, 0);
            source = flipCanvas;
        }

        downloadCanvas(source, imgRotateFile.name.replace(/\.[^.]+$/, '') + '_transformed.png', 'image/png');
        showToast('Image transformed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  COMPRESS 
let imgCompressFile = null;

setupDragDrop('imgcompress-upload', files => { if (files[0]) loadImgCompressFile(files[0]); });
document.getElementById('imgcompress-input').addEventListener('change', e => { if (e.target.files[0]) loadImgCompressFile(e.target.files[0]); });

async function loadImgCompressFile(file) {
    imgCompressFile = file;
    document.getElementById('imgcompress-original').textContent = formatSize(file.size);
    document.getElementById('imgcompress-info').classList.remove('hidden');
    document.getElementById('imgcompress-options').classList.remove('hidden');
    document.getElementById('imgcompress-btn').disabled = false;
}

async function executeImgCompress() {
    if (!imgCompressFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgCompressFile);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);
        const quality = parseFloat(document.getElementById('imgcompress-quality').value);
        const mime = document.getElementById('imgcompress-format').value;
        const ext = mime === 'image/webp' ? '.webp' : '.jpg';
        const outName = imgCompressFile.name.replace(/\.[^.]+$/, '') + '_compressed' + ext;
        canvas.toBlob(blob => {
            hideLoading();
            if (blob) {
                const ratio = ((1 - blob.size / imgCompressFile.size) * 100).toFixed(1);
                downloadBlob(blob, outName);
                showToast(`Compressed! ${formatSize(imgCompressFile.size)} \u2192 ${formatSize(blob.size)} (${ratio}% smaller)`);
            }
        }, mime, quality);
    } catch (e) { showToast('Error: ' + e.message, 'error'); hideLoading(); }
}

//  FILTERS 
let imgFiltersFile = null;

setupDragDrop('imgfilters-upload', files => { if (files[0]) loadImgFiltersFile(files[0]); });
document.getElementById('imgfilters-input').addEventListener('change', e => { if (e.target.files[0]) loadImgFiltersFile(e.target.files[0]); });

document.getElementById('imgfilters-type').addEventListener('change', e => {
    const amountWrap = document.getElementById('imgfilters-amount-wrap');
    const simpleFilters = ['none', 'grayscale', 'sepia', 'invert'];
    amountWrap.classList.toggle('hidden', simpleFilters.includes(e.target.value));
});

document.getElementById('imgfilters-amount').addEventListener('input', e => {
    document.getElementById('imgfilters-amount-val').textContent = e.target.value + '%';
});

async function loadImgFiltersFile(file) {
    imgFiltersFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgfilters-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    container.appendChild(thumb);
    document.getElementById('imgfilters-options').classList.remove('hidden');
    document.getElementById('imgfilters-btn').disabled = false;
}

function getFilterCSS(type, amount) {
    const a = amount / 100;
    switch (type) {
        case 'grayscale': return 'grayscale(1)';
        case 'sepia': return 'sepia(1)';
        case 'invert': return 'invert(1)';
        case 'blur': return `blur(${Math.round(a * 10)}px)`;
        case 'brightness': return `brightness(${a})`;
        case 'contrast': return `contrast(${a})`;
        case 'saturate': return `saturate(${a})`;
        default: return 'none';
    }
}

async function executeImgFilters() {
    if (!imgFiltersFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgFiltersFile);
        const type = document.getElementById('imgfilters-type').value;
        const amount = parseInt(document.getElementById('imgfilters-amount').value);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.filter = getFilterCSS(type, amount);
        ctx.drawImage(img, 0, 0);
        downloadCanvas(canvas, imgFiltersFile.name.replace(/\.[^.]+$/, '') + '_' + type + '.png', 'image/png');
        showToast('Filter applied!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  IMAGE INFO 
setupDragDrop('imginfo-upload', files => { if (files[0]) loadImgInfoFile(files[0]); });
document.getElementById('imginfo-input').addEventListener('change', e => { if (e.target.files[0]) loadImgInfoFile(e.target.files[0]); });

async function loadImgInfoFile(file) {
    showLoading();
    try {
        const img = await loadImageFromFile(file);
        const g = gcd(img.width, img.height);
        document.getElementById('imginfo-name').textContent = file.name;
        document.getElementById('imginfo-format').textContent = file.type || 'Unknown';
        document.getElementById('imginfo-size').textContent = formatSize(file.size);
        document.getElementById('imginfo-dims').textContent = `${img.width} x ${img.height} px`;
        document.getElementById('imginfo-ratio').textContent = `${img.width / g}:${img.height / g}`;
        document.getElementById('imginfo-result').classList.remove('hidden');
        showToast('Image info loaded');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  COMBINE IMAGES 
let imgCombineFiles = [];

setupDragDrop('imgcombine-upload', files => addImgCombineFiles(files), true);
document.getElementById('imgcombine-input').addEventListener('change', e => addImgCombineFiles(e.target.files));

function addImgCombineFiles(fileList) {
    for (const f of fileList) {
        if (f.type.startsWith('image/')) imgCombineFiles.push(f);
    }
    renderImgCombineFiles();
}

function renderImgCombineFiles() {
    const container = document.getElementById('imgcombine-files');
    container.innerHTML = '';
    imgCombineFiles.forEach((f, i) => {
        container.innerHTML += `<div class="file-item"><span class="file-name">${escapeHTML(f.name)}</span><span class="file-size">${formatSize(f.size)}</span><button class="file-remove" onclick="removeImgCombineFile(${i})">&times;</button></div>`;
    });
    document.getElementById('imgcombine-btn').disabled = imgCombineFiles.length < 2;
    document.getElementById('imgcombine-options').classList.toggle('hidden', imgCombineFiles.length < 2);
}

function removeImgCombineFile(i) {
    imgCombineFiles.splice(i, 1);
    renderImgCombineFiles();
}

async function executeImgCombine() {
    if (imgCombineFiles.length < 2) return;
    showLoading();
    try {
        const dir = document.getElementById('imgcombine-dir').value;
        const gap = parseInt(document.getElementById('imgcombine-gap').value) || 0;
        const images = [];
        for (const f of imgCombineFiles) images.push(await loadImageFromFile(f));

        if (dir === 'vertical') {
            const maxW = Math.max(...images.map(i => i.width));
            const totalH = images.reduce((s, i) => s + i.height, 0) + gap * (images.length - 1);
            const canvas = document.createElement('canvas');
            canvas.width = maxW; canvas.height = totalH;
            const ctx = canvas.getContext('2d');
            let y = 0;
            for (const img of images) {
                ctx.drawImage(img, (maxW - img.width) / 2, y);
                y += img.height + gap;
            }
            downloadCanvas(canvas, 'combined.png', 'image/png');
        } else {
            const maxH = Math.max(...images.map(i => i.height));
            const totalW = images.reduce((s, i) => s + i.width, 0) + gap * (images.length - 1);
            const canvas = document.createElement('canvas');
            canvas.width = totalW; canvas.height = maxH;
            const ctx = canvas.getContext('2d');
            let x = 0;
            for (const img of images) {
                ctx.drawImage(img, x, (maxH - img.height) / 2);
                x += img.width + gap;
            }
            downloadCanvas(canvas, 'combined.png', 'image/png');
        }
        showToast(`${images.length} images combined!`);
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  ADD TEXT 
let imgTextFile = null;

setupDragDrop('imgtext-upload', files => { if (files[0]) loadImgTextFile(files[0]); });
document.getElementById('imgtext-input').addEventListener('change', e => { if (e.target.files[0]) loadImgTextFile(e.target.files[0]); });

async function loadImgTextFile(file) {
    imgTextFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgtext-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    container.appendChild(thumb);
    document.getElementById('imgtext-options').classList.remove('hidden');
    document.getElementById('imgtext-btn').disabled = false;
}

async function executeImgText() {
    if (!imgTextFile) return;
    const text = document.getElementById('imgtext-value').value.trim();
    if (!text) { showToast('Enter text', 'error'); return; }
    showLoading();
    try {
        const img = await loadImageFromFile(imgTextFile);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const x = parseInt(document.getElementById('imgtext-x').value) || 0;
        const y = parseInt(document.getElementById('imgtext-y').value) || 40;
        const size = parseInt(document.getElementById('imgtext-size').value) || 32;
        const color = document.getElementById('imgtext-color').value;
        const font = document.getElementById('imgtext-font').value;
        const bold = document.getElementById('imgtext-bold').checked;
        ctx.font = `${bold ? 'bold ' : ''}${size}px "${font}"`;
        ctx.fillStyle = color;
        ctx.fillText(text, x, y);
        downloadCanvas(canvas, imgTextFile.name.replace(/\.[^.]+$/, '') + '_text.png', 'image/png');
        showToast('Text added!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  BORDER / FRAME 
let imgBorderFile = null;

setupDragDrop('imgborder-upload', files => { if (files[0]) loadImgBorderFile(files[0]); });
document.getElementById('imgborder-input').addEventListener('change', e => { if (e.target.files[0]) loadImgBorderFile(e.target.files[0]); });

async function loadImgBorderFile(file) {
    imgBorderFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgborder-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    container.appendChild(thumb);
    document.getElementById('imgborder-options').classList.remove('hidden');
    document.getElementById('imgborder-btn').disabled = false;
}

async function executeImgBorder() {
    if (!imgBorderFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgBorderFile);
        const borderW = parseInt(document.getElementById('imgborder-width').value) || 10;
        const color = document.getElementById('imgborder-color').value;
        const canvas = document.createElement('canvas');
        canvas.width = img.width + borderW * 2;
        canvas.height = img.height + borderW * 2;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, borderW, borderW);
        downloadCanvas(canvas, imgBorderFile.name.replace(/\.[^.]+$/, '') + '_border.png', 'image/png');
        showToast('Border added!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  TINT / COLORIZE 
let imgTintFile = null;

setupDragDrop('imgtint-upload', files => { if (files[0]) loadImgTintFile(files[0]); });
document.getElementById('imgtint-input').addEventListener('change', e => { if (e.target.files[0]) loadImgTintFile(e.target.files[0]); });

async function loadImgTintFile(file) {
    imgTintFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgtint-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    container.appendChild(thumb);
    document.getElementById('imgtint-options').classList.remove('hidden');
    document.getElementById('imgtint-btn').disabled = false;
}

async function executeImgTint() {
    if (!imgTintFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgTintFile);
        const hex = document.getElementById('imgtint-color').value;
        const intensity = parseInt(document.getElementById('imgtint-intensity').value) / 100;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.globalAlpha = intensity;
        ctx.drawImage(img, 0, 0);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        downloadCanvas(canvas, imgTintFile.name.replace(/\.[^.]+$/, '') + '_tinted.png', 'image/png');
        showToast('Tint applied!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  REMOVE BACKGROUND 
let imgBgRemoveFile = null;

setupDragDrop('imgbgremove-upload', files => { if (files[0]) loadImgBgRemoveFile(files[0]); });
document.getElementById('imgbgremove-input').addEventListener('change', e => { if (e.target.files[0]) loadImgBgRemoveFile(e.target.files[0]); });

async function loadImgBgRemoveFile(file) {
    imgBgRemoveFile = file;
    const img = await loadImageFromFile(file);
    const container = document.getElementById('imgbgremove-preview');
    container.innerHTML = '';
    const thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    const canvas = document.createElement('canvas');
    canvas.width = img.width; canvas.height = img.height;
    canvas.getContext('2d').drawImage(img, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    container.appendChild(thumb);
    document.getElementById('imgbgremove-options').classList.remove('hidden');
    document.getElementById('imgbgremove-btn').disabled = false;
}

async function executeImgBgRemove() {
    if (!imgBgRemoveFile) return;
    showLoading();
    try {
        const img = await loadImageFromFile(imgBgRemoveFile);
        const hex = document.getElementById('imgbgremove-color').value;
        const tolerance = parseInt(document.getElementById('imgbgremove-tolerance').value);
        const tr = parseInt(hex.slice(1, 3), 16);
        const tg = parseInt(hex.slice(3, 5), 16);
        const tb = parseInt(hex.slice(5, 7), 16);
        const canvas = document.createElement('canvas');
        canvas.width = img.width; canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
            const dr = Math.abs(data[i] - tr);
            const dg = Math.abs(data[i + 1] - tg);
            const db = Math.abs(data[i + 2] - tb);
            if (dr <= tolerance && dg <= tolerance && db <= tolerance) {
                data[i + 3] = 0;
            }
        }
        ctx.putImageData(imageData, 0, 0);
        downloadCanvas(canvas, imgBgRemoveFile.name.replace(/\.[^.]+$/, '') + '_nobg.png', 'image/png');
        showToast('Background removed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}

//  GIF ENCODER (INLINE) 
function encodeGIF(frames, width, height, delay) {
    const buf = [];
    function wByte(b) { buf.push(b & 0xff); }
    function wShort(v) { buf.push(v & 0xff); buf.push((v >> 8) & 0xff); }
    function wStr(s) { for (let i = 0; i < s.length; i++) buf.push(s.charCodeAt(i)); }
    function wBytes(arr) { for (let i = 0; i < arr.length; i++) buf.push(arr[i]); }

    const colorTableSize = 7;
    const numColors = 1 << (colorTableSize + 1);

    wStr('GIF89a');
    wShort(width); wShort(height);
    wByte(0xf7); wByte(0); wByte(0);

    const usedColors = new Map();
    const palette = [];
    const maxPalette = 256;
    function quantize(r, g, b) {
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        return [Math.min(qr, 255), Math.min(qg, 255), Math.min(qb, 255)];
    }
    frames.forEach(frame => {
        const d = frame.data;
        for (let i = 0; i < d.length; i += 4) {
            const key = quantize(d[i], d[i+1], d[i+2]);
            if (!usedColors.has(key.join(','))) {
                usedColors.set(key.join(','), key);
                if (palette.length < maxPalette) palette.push(key);
            }
        }
    });
    while (palette.length < numColors) palette.push([0, 0, 0]);
    for (let i = 0; i < numColors; i++) {
        wBytes(palette[i]);
    }

    const gctIndex = 0x80 | (colorTableSize << 4) | colorTableSize;
    wByte(gctIndex); wByte(0); wByte(0); wByte(0);

    wByte(0x21); wByte(0xff); wByte(11);
    wStr('NETSCAPE2.0');
    wByte(3); wByte(1); wShort(0); wByte(0);

    const colorMap = new Map();
    palette.forEach((c, i) => colorMap.set(c.join(','), i));

    frames.forEach(frame => {
        const d = frame.data;
        const pixels = new Uint8Array(width * height);
        for (let i = 0; i < pixels.length; i++) {
            const key = quantize(d[i*4], d[i*4+1], d[i*4+2]).join(',');
            pixels[i] = colorMap.get(key) || 0;
        }

        wByte(0x21); wByte(0xf9); wByte(4);
        wByte(0x00); wShort(Math.round(delay)); wByte(0); wByte(0);

        const minCode = 8;
        wByte(minCode);
        const data = lzwEncode(minCode, pixels);
        let offset = 0;
        while (offset < data.length) {
            const chunk = data.slice(offset, offset + 255);
            wByte(chunk.length);
            wBytes(chunk);
            offset += 255;
        }
        wByte(0);
    });
    wByte(0x3b);
    return new Uint8Array(buf);
}

function lzwEncode(minCodeSize, pixels) {
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let nextCode = eoiCode + 1;
    const table = new Map();
    for (let i = 0; i < clearCode; i++) table.set(String(i), i);

    const out = [];
    let bitBuf = 0, bitCount = 0;
    function writeBits(code, size) {
        bitBuf |= (code << bitCount);
        bitCount += size;
        while (bitCount >= 8) { out.push(bitBuf & 0xff); bitBuf >>= 8; bitCount -= 8; }
    }
    writeBits(clearCode, codeSize);
    let current = String(pixels[0]);
    for (let i = 1; i < pixels.length; i++) {
        const next = current + ',' + pixels[i];
        if (table.has(next)) {
            current = next;
        } else {
            writeBits(table.get(current), codeSize);
            if (nextCode < 4096) {
                table.set(next, nextCode++);
                if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
            } else {
                writeBits(clearCode, codeSize);
                table.clear();
                for (let j = 0; j < clearCode; j++) table.set(String(j), j);
                nextCode = eoiCode + 1;
                codeSize = minCodeSize + 1;
            }
            current = String(pixels[i]);
        }
    }
    writeBits(table.get(current), codeSize);
    writeBits(eoiCode, codeSize);
    if (bitCount > 0) out.push(bitBuf & 0xff);
    return out;
}

//  WAV ENCODER 
function encodeWAV(audioBuffer) {
    const numChannels = audioBuffer.numberOfChannels;
    const sampleRate = audioBuffer.sampleRate;
    const format = 1;
    const bitsPerSample = 16;
    const bytesPerSample = bitsPerSample / 8;
    const blockAlign = numChannels * bytesPerSample;
    const dataLength = audioBuffer.length * blockAlign;
    const buffer = new ArrayBuffer(44 + dataLength);
    const view = new DataView(buffer);

    function writeStr(offset, str) { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); }
    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + dataLength, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, format, true);
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);
    writeStr(36, 'data');
    view.setUint32(40, dataLength, true);

    const channels = [];
    for (let ch = 0; ch < numChannels; ch++) channels.push(audioBuffer.getChannelData(ch));

    let offset = 44;
    for (let i = 0; i < audioBuffer.length; i++) {
        for (let ch = 0; ch < numChannels; ch++) {
            const sample = Math.max(-1, Math.min(1, channels[ch][i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
            offset += 2;
        }
    }
    return new Blob([buffer], { type: 'audio/wav' });
}

//  AUDIO CONTEXT HELPER 
let sharedAudioCtx = null;
function getAudioCtx() {
    if (!sharedAudioCtx) sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return sharedAudioCtx;
}

async function loadAudioBufferFromFile(file) {
    const arrayBuffer = await file.arrayBuffer();
    const ctx = getAudioCtx();
    return await ctx.decodeAudioData(arrayBuffer);
}

//  VIDEO HELPERS 
function captureVideoFrame(video, time) {
    return new Promise((resolve) => {
        video.currentTime = time;
        const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            const canvas = document.createElement('canvas');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            canvas.getContext('2d').drawImage(video, 0, 0);
            resolve(canvas);
        };
        video.addEventListener('seeked', onSeeked);
    });
}

function processVideoWithCanvas(inputFile, opts) {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        video.muted = true;
        video.src = URL.createObjectURL(inputFile);
        video.onloadedmetadata = () => {
            let w = video.videoWidth;
            let h = video.videoHeight;
            if (opts.scale) { w = Math.round(w * opts.scale); h = Math.round(h * opts.scale); }
            if (opts.width && opts.height) { w = opts.width; h = opts.height; }
            if (opts.rotate === 90 || opts.rotate === 270) { const tmp = w; w = h; h = tmp; }
            w = w % 2 === 0 ? w : w + 1;
            h = h % 2 === 0 ? h : h + 1;

            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext('2d');

            const startTime = opts.startTime || 0;
            const endTime = opts.endTime || video.duration;
            video.currentTime = startTime;

            video.onseeked = function onReady() {
                video.onseeked = null;
                const stream = canvas.captureStream(opts.fps || 30);
                const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
                const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: opts.bitrate || 2500000 });
                const chunks = [];
                recorder.ondataavailable = e => { if (e.data.size > 0) chunks.push(e.data); };
                recorder.onstop = () => {
                    URL.revokeObjectURL(video.src);
                    resolve(new Blob(chunks, { type: 'video/webm' }));
                };
                recorder.start();
                video.play();

                function drawFrame() {
                    if (video.currentTime >= endTime || video.ended || video.paused) {
                        recorder.stop();
                        video.pause();
                        return;
                    }
                    ctx.save();
                    if (opts.rotate || (opts.flip && opts.flip !== 'none')) {
                        ctx.translate(w / 2, h / 2);
                        const rot = (opts.rotate || 0) * Math.PI / 180;
                        ctx.rotate(rot);
                        if (opts.flip === 'horizontal') ctx.scale(-1, 1);
                        else if (opts.flip === 'vertical') ctx.scale(1, -1);
                        ctx.drawImage(video, -w / 2, -h / 2, w, h);
                    } else {
                        ctx.drawImage(video, 0, 0, w, h);
                    }
                    ctx.restore();
                    requestAnimationFrame(drawFrame);
                }
                drawFrame();
            };
        };
        video.onerror = () => { URL.revokeObjectURL(video.src); reject(new Error('Failed to load video')); };
    });
}

//  VIDEO: INFO 
function setupVidInfoDragDrop() {
    const zone = document.getElementById('vidinfo-upload');
    const input = document.getElementById('vidinfo-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidInfoFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidInfoFile(e.target.files[0]); });
}
function loadVidInfoFile(file) {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const preview = document.getElementById('vidinfo-preview');
    preview.innerHTML = '';
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
        document.getElementById('vidinfo-name').textContent = file.name;
        document.getElementById('vidinfo-type').textContent = file.type || 'Unknown';
        document.getElementById('vidinfo-size').textContent = formatSize(file.size);
        document.getElementById('vidinfo-duration').textContent = video.duration.toFixed(2) + 's';
        document.getElementById('vidinfo-dims').textContent = video.videoWidth + ' \u00D7 ' + video.videoHeight + ' px';
        document.getElementById('vidinfo-result').classList.remove('hidden');

        const container = document.getElementById('vidinfo-preview');
        container.innerHTML = '';
        video.controls = true;
        video.style.maxWidth = '100%';
        video.style.maxHeight = '400px';
        video.style.borderRadius = '8px';
        container.appendChild(video);
        container.classList.remove('hidden');
    };
}
setupVidInfoDragDrop();

//  VIDEO: SCREENSHOT 
let vidScreenshotFile = null;
function setupVidScreenshotDragDrop() {
    const zone = document.getElementById('vidscreenshot-upload');
    const input = document.getElementById('vidscreenshot-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidScreenshotFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidScreenshotFile(e.target.files[0]); });
}
function loadVidScreenshotFile(file) {
    vidScreenshotFile = file;
    const v = document.getElementById('vidscreenshot-video');
    if (v.src) URL.revokeObjectURL(v.src);
    v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
        document.getElementById('vidscreenshot-time').max = v.duration;
        document.getElementById('vidscreenshot-time').value = Math.min(1, v.duration / 2);
        document.getElementById('vidscreenshot-player').classList.remove('hidden');
        document.getElementById('vidscreenshot-options').classList.remove('hidden');
        document.getElementById('vidscreenshot-btn').disabled = false;
    };
}
async function executeVidScreenshot() {
    if (!vidScreenshotFile) return;
    showLoading();
    try {
        const v = document.getElementById('vidscreenshot-video');
        const time = parseFloat(document.getElementById('vidscreenshot-time').value);
        const fmt = document.getElementById('vidscreenshot-format').value;
        const canvas = await captureVideoFrame(v, time);
        canvas.toBlob(blob => {
            downloadBlob(blob, vidScreenshotFile.name.replace(/\.[^.]+$/, '') + '_frame.' + (fmt.includes('png') ? 'png' : 'jpg'));
            showToast('Screenshot captured!');
            hideLoading();
        }, fmt, 0.95);
    } catch (e) { showToast('Error: ' + e.message, 'error'); hideLoading(); }
}
setupVidScreenshotDragDrop();

//  VIDEO: FRAME EXTRACTOR 
let vidFramesFile = null;
function setupVidFramesDragDrop() {
    const zone = document.getElementById('vidframes-upload');
    const input = document.getElementById('vidframes-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidFramesFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidFramesFile(e.target.files[0]); });
}
function loadVidFramesFile(file) {
    vidFramesFile = file;
    document.getElementById('vidframes-options').classList.remove('hidden');
    document.getElementById('vidframes-btn').disabled = false;
}
async function executeVidFrames() {
    if (!vidFramesFile) return;
    showLoading();
    try {
        const interval = parseFloat(document.getElementById('vidframes-interval').value);
        const fmt = document.getElementById('vidframes-format').value;
        const ext = fmt.includes('png') ? 'png' : 'jpg';
        const video = document.createElement('video');
        video.muted = true;
        video.src = URL.createObjectURL(vidFramesFile);
        await new Promise((resolve, reject) => {
            video.onloadedmetadata = resolve;
            video.onerror = () => { URL.revokeObjectURL(video.src); reject(new Error('Failed to load video')); };
        });
        const times = [];
        for (let t = 0; t < video.duration; t += interval) times.push(t);
        for (let i = 0; i < times.length; i++) {
            const canvas = await captureVideoFrame(video, times[i]);
            canvas.toBlob(blob => {
                downloadBlob(blob, vidFramesFile.name.replace(/\.[^.]+$/, '') + '_frame_' + (i + 1) + '.' + ext);
            }, fmt, 0.95);
        }
        URL.revokeObjectURL(video.src);
        showToast(times.length + ' frames extracted!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidFramesDragDrop();

//  VIDEO: TO GIF 
let vidGifFile = null;
function setupVidGifDragDrop() {
    const zone = document.getElementById('vidtogif-upload');
    const input = document.getElementById('vidtogif-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidGifFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidGifFile(e.target.files[0]); });
}
function loadVidGifFile(file) {
    vidGifFile = file;
    document.getElementById('vidtogif-options').classList.remove('hidden');
    document.getElementById('vidtogif-btn').disabled = false;
}
async function executeVidToGif() {
    if (!vidGifFile) return;
    showLoading();
    try {
        const startTime = parseFloat(document.getElementById('vidtogif-start').value);
        const duration = parseFloat(document.getElementById('vidtogif-duration').value);
        const fps = parseInt(document.getElementById('vidtogif-fps').value);
        const targetW = parseInt(document.getElementById('vidtogif-width').value);

        const video = document.createElement('video');
        video.muted = true;
        video.src = URL.createObjectURL(vidGifFile);
        await new Promise((resolve, reject) => {
            video.onloadedmetadata = resolve;
            video.onerror = () => { URL.revokeObjectURL(video.src); reject(new Error('Failed to load video')); };
        });

        const scale = targetW / video.videoWidth;
        const w = targetW;
        const h = Math.round(video.videoHeight * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');

        const endTime = Math.min(startTime + duration, video.duration);
        const frameDelay = 100 / fps;
        const frames = [];

        video.currentTime = startTime;
        await new Promise((resolve, reject) => {
            video.onseeked = resolve;
            setTimeout(() => reject(new Error('Video seek timed out')), 10000);
        });

        for (let t = startTime; t < endTime; t += 1 / fps) {
            video.currentTime = t;
            await new Promise((resolve, reject) => {
                video.onseeked = resolve;
                setTimeout(() => reject(new Error('Video seek timed out')), 10000);
            });
            ctx.drawImage(video, 0, 0, w, h);
            frames.push(ctx.getImageData(0, 0, w, h));
        }

        const gifData = encodeGIF(frames, w, h, frameDelay);
        downloadBlob(new Blob([gifData], { type: 'image/gif' }), vidGifFile.name.replace(/\.[^.]+$/, '') + '.gif');
        URL.revokeObjectURL(video.src);
        showToast('GIF created!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidGifDragDrop();

//  VIDEO: TRIMMER 
let vidTrimFile = null;
function setupVidTrimDragDrop() {
    const zone = document.getElementById('vidtrim-upload');
    const input = document.getElementById('vidtrim-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidTrimFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidTrimFile(e.target.files[0]); });
}
function loadVidTrimFile(file) {
    vidTrimFile = file;
    const v = document.getElementById('vidtrim-video');
    if (v.src) URL.revokeObjectURL(v.src);
    v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
        document.getElementById('vidtrim-end').value = Math.min(5, v.duration);
        document.getElementById('vidtrim-end').max = v.duration;
        document.getElementById('vidtrim-player').classList.remove('hidden');
        document.getElementById('vidtrim-options').classList.remove('hidden');
        document.getElementById('vidtrim-btn').disabled = false;
    };
}
async function executeVidTrim() {
    if (!vidTrimFile) return;
    showLoading();
    try {
        const start = parseFloat(document.getElementById('vidtrim-start').value);
        const end = parseFloat(document.getElementById('vidtrim-end').value);
        const blob = await processVideoWithCanvas(vidTrimFile, { startTime: start, endTime: end });
        downloadBlob(blob, vidTrimFile.name.replace(/\.[^.]+$/, '') + '_trimmed.webm');
        showToast('Video trimmed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidTrimDragDrop();

//  VIDEO: RESIZE 
let vidResizeFile = null;
let vidResizeOrigW = 0, vidResizeOrigH = 0;
function setupVidResizeDragDrop() {
    const zone = document.getElementById('vidresize-upload');
    const input = document.getElementById('vidresize-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidResizeFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidResizeFile(e.target.files[0]); });
}
function loadVidResizeFile(file) {
    vidResizeFile = file;
    const v = document.createElement('video');
    v.preload = 'metadata'; v.src = URL.createObjectURL(file);
    v.onloadedmetadata = () => {
        vidResizeOrigW = v.videoWidth; vidResizeOrigH = v.videoHeight;
        document.getElementById('vidresize-original').textContent = vidResizeOrigW + ' \u00D7 ' + vidResizeOrigH + ' px';
        document.getElementById('vidresize-w').value = vidResizeOrigW;
        document.getElementById('vidresize-h').value = vidResizeOrigH;
        document.getElementById('vidresize-info').classList.remove('hidden');
        document.getElementById('vidresize-options').classList.remove('hidden');
        document.getElementById('vidresize-btn').disabled = false;
    };
}
document.addEventListener('DOMContentLoaded', () => {
    const wInput = document.getElementById('vidresize-w');
    const hInput = document.getElementById('vidresize-h');
    const lock = document.getElementById('vidresize-lock');
    if (wInput) wInput.addEventListener('input', () => {
        if (lock.checked && vidResizeOrigW) hInput.value = Math.round(wInput.value * vidResizeOrigH / vidResizeOrigW);
    });
    if (hInput) hInput.addEventListener('input', () => {
        if (lock.checked && vidResizeOrigH) wInput.value = Math.round(hInput.value * vidResizeOrigW / vidResizeOrigH);
    });
});
async function executeVidResize() {
    if (!vidResizeFile) return;
    showLoading();
    try {
        const w = parseInt(document.getElementById('vidresize-w').value);
        const h = parseInt(document.getElementById('vidresize-h').value);
        const blob = await processVideoWithCanvas(vidResizeFile, { width: w, height: h });
        downloadBlob(blob, vidResizeFile.name.replace(/\.[^.]+$/, '') + '_resized.webm');
        showToast('Video resized!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidResizeDragDrop();

//  VIDEO: ROTATE / FLIP 
let vidRotateFile = null;
function setupVidRotateDragDrop() {
    const zone = document.getElementById('vidrotate-upload');
    const input = document.getElementById('vidrotate-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidRotateFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidRotateFile(e.target.files[0]); });
}
function loadVidRotateFile(file) {
    vidRotateFile = file;
    document.getElementById('vidrotate-options').classList.remove('hidden');
    document.getElementById('vidrotate-btn').disabled = false;
}
async function executeVidRotate() {
    if (!vidRotateFile) return;
    showLoading();
    try {
        const degrees = parseInt(document.getElementById('vidrotate-degrees').value);
        const flip = document.getElementById('vidrotate-flip').value;
        const blob = await processVideoWithCanvas(vidRotateFile, { rotate: degrees, flip });
        downloadBlob(blob, vidRotateFile.name.replace(/\.[^.]+$/, '') + '_rotated.webm');
        showToast('Video processed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidRotateDragDrop();

//  VIDEO: COMPRESS 
let vidCompressFile = null;
function setupVidCompressDragDrop() {
    const zone = document.getElementById('vidcompress-upload');
    const input = document.getElementById('vidcompress-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidCompressFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadVidCompressFile(e.target.files[0]); });
}
function loadVidCompressFile(file) {
    vidCompressFile = file;
    document.getElementById('vidcompress-original').textContent = formatSize(file.size);
    document.getElementById('vidcompress-info').classList.remove('hidden');
    document.getElementById('vidcompress-options').classList.remove('hidden');
    document.getElementById('vidcompress-btn').disabled = false;
}
async function executeVidCompress() {
    if (!vidCompressFile) return;
    showLoading();
    try {
        const scale = parseInt(document.getElementById('vidcompress-scale').value) / 100;
        const fps = parseInt(document.getElementById('vidcompress-fps').value);
        const blob = await processVideoWithCanvas(vidCompressFile, { scale, fps, bitrate: 1000000 });
        downloadBlob(blob, vidCompressFile.name.replace(/\.[^.]+$/, '') + '_compressed.webm');
        showToast('Video compressed! ' + formatSize(vidCompressFile.size) + ' \u2192 ' + formatSize(blob.size));
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupVidCompressDragDrop();

//  AUDIO: INFO 
function setupAudioInfoDragDrop() {
    const zone = document.getElementById('audioinfo-upload');
    const input = document.getElementById('audioinfo-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioInfoFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioInfoFile(e.target.files[0]); });
}
async function loadAudioInfoFile(file) {
    try {
        const buf = await loadAudioBufferFromFile(file);
        document.getElementById('audioinfo-name').textContent = file.name;
        document.getElementById('audioinfo-type').textContent = file.type || 'Unknown';
        document.getElementById('audioinfo-size').textContent = formatSize(file.size);
        document.getElementById('audioinfo-duration').textContent = buf.duration.toFixed(2) + 's';
        document.getElementById('audioinfo-samplerate').textContent = buf.sampleRate + ' Hz';
        document.getElementById('audioinfo-channels').textContent = buf.numberOfChannels === 1 ? 'Mono' : 'Stereo';
        document.getElementById('audioinfo-result').classList.remove('hidden');

        const player = document.getElementById('audioinfo-audio');
        if (player.src) URL.revokeObjectURL(player.src);
        player.src = URL.createObjectURL(file);
        document.getElementById('audioinfo-player').classList.remove('hidden');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}
setupAudioInfoDragDrop();

//  AUDIO: TRIMMER 
let audioTrimFile = null;
let audioTrimDuration = 0;
function setupAudioTrimDragDrop() {
    const zone = document.getElementById('audiotrim-upload');
    const input = document.getElementById('audiotrim-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioTrimFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioTrimFile(e.target.files[0]); });
}
async function loadAudioTrimFile(file) {
    audioTrimFile = file;
    try {
        const buf = await loadAudioBufferFromFile(file);
        audioTrimDuration = buf.duration;
        document.getElementById('audiotrim-end').value = Math.min(5, audioTrimDuration);
        document.getElementById('audiotrim-end').max = audioTrimDuration;
        const player = document.getElementById('audiotrim-audio');
        if (player.src) URL.revokeObjectURL(player.src);
        player.src = URL.createObjectURL(file);
        document.getElementById('audiotrim-player').classList.remove('hidden');
        document.getElementById('audiotrim-options').classList.remove('hidden');
        document.getElementById('audiotrim-btn').disabled = false;
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}
async function executeAudioTrim() {
    if (!audioTrimFile) return;
    showLoading();
    try {
        const buf = await loadAudioBufferFromFile(audioTrimFile);
        const ctx = getAudioCtx();
        const start = parseFloat(document.getElementById('audiotrim-start').value);
        const end = parseFloat(document.getElementById('audiotrim-end').value);
        const startSample = Math.round(start * buf.sampleRate);
        const endSample = Math.round(end * buf.sampleRate);
        const length = endSample - startSample;
        if (length <= 0) throw new Error('Invalid range');
        const newBuf = ctx.createBuffer(buf.numberOfChannels, length, buf.sampleRate);
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = newBuf.getChannelData(ch);
            for (let i = 0; i < length; i++) dst[i] = src[startSample + i];
        }
        const blob = encodeWAV(newBuf);
        downloadBlob(blob, audioTrimFile.name.replace(/\.[^.]+$/, '') + '_trimmed.wav');
        showToast('Audio trimmed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioTrimDragDrop();

//  AUDIO: VOLUME 
let audioVolumeFile = null;
function setupAudioVolumeDragDrop() {
    const zone = document.getElementById('audiovolume-upload');
    const input = document.getElementById('audiovolume-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioVolumeFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioVolumeFile(e.target.files[0]); });
}
async function loadAudioVolumeFile(file) {
    audioVolumeFile = file;
    document.getElementById('audiovolume-options').classList.remove('hidden');
    document.getElementById('audiovolume-btn').disabled = false;
}
document.addEventListener('DOMContentLoaded', () => {
    const slider = document.getElementById('audiovolume-level');
    const label = document.getElementById('audiovolume-level-val');
    if (slider && label) slider.addEventListener('input', () => { label.textContent = slider.value + '%'; });
});
async function executeAudioVolume() {
    if (!audioVolumeFile) return;
    showLoading();
    try {
        const buf = await loadAudioBufferFromFile(audioVolumeFile);
        const ctx = getAudioCtx();
        const level = parseInt(document.getElementById('audiovolume-level').value) / 100;
        const newBuf = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = newBuf.getChannelData(ch);
            for (let i = 0; i < src.length; i++) dst[i] = Math.max(-1, Math.min(1, src[i] * level));
        }
        const blob = encodeWAV(newBuf);
        downloadBlob(blob, audioVolumeFile.name.replace(/\.[^.]+$/, '') + '_volume.wav');
        showToast('Volume adjusted!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioVolumeDragDrop();

//  AUDIO: SPEED 
let audioSpeedFile = null;
function setupAudioSpeedDragDrop() {
    const zone = document.getElementById('audiospeed-upload');
    const input = document.getElementById('audiospeed-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioSpeedFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioSpeedFile(e.target.files[0]); });
}
async function loadAudioSpeedFile(file) {
    audioSpeedFile = file;
    document.getElementById('audiospeed-options').classList.remove('hidden');
    document.getElementById('audiospeed-btn').disabled = false;
}
document.addEventListener('DOMContentLoaded', () => {
    const slider = document.getElementById('audiospeed-level');
    const label = document.getElementById('audiospeed-level-val');
    if (slider && label) slider.addEventListener('input', () => { label.textContent = parseFloat(slider.value).toFixed(2) + 'x'; });
});
async function executeAudioSpeed() {
    if (!audioSpeedFile) return;
    showLoading();
    try {
        const buf = await loadAudioBufferFromFile(audioSpeedFile);
        const ctx = getAudioCtx();
        const speed = parseFloat(document.getElementById('audiospeed-level').value);
        const newLength = Math.round(buf.length / speed);
        const newBuf = ctx.createBuffer(buf.numberOfChannels, newLength, buf.sampleRate);
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = newBuf.getChannelData(ch);
            for (let i = 0; i < newLength; i++) {
                const srcIdx = i * speed;
                const idx = Math.floor(srcIdx);
                const frac = srcIdx - idx;
                dst[i] = idx + 1 < src.length ? src[idx] * (1 - frac) + src[idx + 1] * frac : src[idx] || 0;
            }
        }
        const blob = encodeWAV(newBuf);
        downloadBlob(blob, audioSpeedFile.name.replace(/\.[^.]+$/, '') + '_speed.wav');
        showToast('Speed changed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioSpeedDragDrop();

//  AUDIO: REVERSE 
let audioReverseFile = null;
function setupAudioReverseDragDrop() {
    const zone = document.getElementById('audioreverse-upload');
    const input = document.getElementById('audioreverse-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioReverseFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioReverseFile(e.target.files[0]); });
}
function loadAudioReverseFile(file) {
    audioReverseFile = file;
    document.getElementById('audioreverse-btn').disabled = false;
}
async function executeAudioReverse() {
    if (!audioReverseFile) return;
    showLoading();
    try {
        const buf = await loadAudioBufferFromFile(audioReverseFile);
        const ctx = getAudioCtx();
        const newBuf = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = newBuf.getChannelData(ch);
            for (let i = 0; i < src.length; i++) dst[i] = src[src.length - 1 - i];
        }
        const blob = encodeWAV(newBuf);
        downloadBlob(blob, audioReverseFile.name.replace(/\.[^.]+$/, '') + '_reversed.wav');
        showToast('Audio reversed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioReverseDragDrop();

//  AUDIO: FADE 
let audioFadeFile = null;
function setupAudioFadeDragDrop() {
    const zone = document.getElementById('audiofade-upload');
    const input = document.getElementById('audiofade-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioFadeFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', e => { if (e.target.files[0]) loadAudioFadeFile(e.target.files[0]); });
}
function loadAudioFadeFile(file) {
    audioFadeFile = file;
    document.getElementById('audiofade-options').classList.remove('hidden');
    document.getElementById('audiofade-btn').disabled = false;
}
async function executeAudioFade() {
    if (!audioFadeFile) return;
    showLoading();
    try {
        const buf = await loadAudioBufferFromFile(audioFadeFile);
        const ctx = getAudioCtx();
        const doFadeIn = document.getElementById('audiofade-in').checked;
        const doFadeOut = document.getElementById('audiofade-out').checked;
        const fadeInDur = parseFloat(document.getElementById('audiofade-indur').value);
        const fadeOutDur = parseFloat(document.getElementById('audiofade-outdur').value);
        const newBuf = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
        const fadeInSamples = Math.round(fadeInDur * buf.sampleRate);
        const fadeOutSamples = Math.round(fadeOutDur * buf.sampleRate);

        for (let ch = 0; ch < buf.numberOfChannels; ch++) {
            const src = buf.getChannelData(ch);
            const dst = newBuf.getChannelData(ch);
            for (let i = 0; i < src.length; i++) {
                let gain = 1;
                if (doFadeIn && i < fadeInSamples) gain = i / fadeInSamples;
                if (doFadeOut && i >= src.length - fadeOutSamples) gain = (src.length - i) / fadeOutSamples;
                dst[i] = src[i] * gain;
            }
        }
        const blob = encodeWAV(newBuf);
        downloadBlob(blob, audioFadeFile.name.replace(/\.[^.]+$/, '') + '_faded.wav');
        showToast('Fade applied!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioFadeDragDrop();

//  AUDIO: MERGE 
let audioMergeFiles = [];
function setupAudioMergeDragDrop() {
    const zone = document.getElementById('audiomerge-upload');
    const input = document.getElementById('audiomerge-input');
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('dragover'); handleAudioMergeFiles(Array.from(e.dataTransfer.files)); });
    input.addEventListener('change', e => { handleAudioMergeFiles(Array.from(e.target.files)); });
}
function handleAudioMergeFiles(files) {
    audioMergeFiles = files.filter(f => f.type.startsWith('audio/'));
    const list = document.getElementById('audiomerge-files');
    list.innerHTML = '';
    audioMergeFiles.forEach((f, i) => {
        const div = document.createElement('div');
        div.className = 'file-item';
        div.innerHTML = '<span>' + f.name + ' (' + formatSize(f.size) + ')</span><button class="btn-small" onclick="removeAudioMergeFile(' + i + ')">&times;</button>';
        list.appendChild(div);
    });
    document.getElementById('audiomerge-btn').disabled = audioMergeFiles.length < 2;
}
function removeAudioMergeFile(idx) {
    audioMergeFiles.splice(idx, 1);
    handleAudioMergeFiles(audioMergeFiles);
}
async function executeAudioMerge() {
    if (audioMergeFiles.length < 2) return;
    showLoading();
    try {
        const ctx = getAudioCtx();
        const buffers = [];
        for (const f of audioMergeFiles) buffers.push(await loadAudioBufferFromFile(f));
        const targetRate = buffers[0].sampleRate;
        const resampled = buffers.map(buf => {
            if (buf.sampleRate === targetRate) return buf;
            const ratio = targetRate / buf.sampleRate;
            const newLen = Math.round(buf.length * ratio);
            const out = ctx.createBuffer(buf.numberOfChannels, newLen, targetRate);
            for (let ch = 0; ch < buf.numberOfChannels; ch++) {
                const src = buf.getChannelData(ch);
                const dst = out.getChannelData(ch);
                for (let i = 0; i < newLen; i++) {
                    const srcIdx = i / ratio;
                    const idx = Math.floor(srcIdx);
                    const frac = srcIdx - idx;
                    dst[i] = idx + 1 < src.length ? src[idx] * (1 - frac) + src[idx + 1] * frac : src[idx] || 0;
                }
            }
            return out;
        });
        const maxChannels = Math.max(...resampled.map(b => b.numberOfChannels));
        const totalLength = resampled.reduce((sum, b) => sum + b.length, 0);
        const merged = ctx.createBuffer(maxChannels, totalLength, targetRate);
        let offset = 0;
        for (const buf of resampled) {
            for (let ch = 0; ch < maxChannels; ch++) {
                const dst = merged.getChannelData(ch);
                const src = ch < buf.numberOfChannels ? buf.getChannelData(ch) : buf.getChannelData(0);
                dst.set(src, offset);
            }
            offset += buf.length;
        }
        const blob = encodeWAV(merged);
        downloadBlob(blob, 'merged_audio.wav');
        showToast('Audio merged!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
    hideLoading();
}
setupAudioMergeDragDrop();

// 
// GENERATORS
// 

//  PASSWORD GENERATOR 
function generatePassword() {
    const len = parseInt(document.getElementById('pwgen-length').value);
    const useUpper = document.getElementById('pwgen-upper').checked;
    const useLower = document.getElementById('pwgen-lower').checked;
    const useNums = document.getElementById('pwgen-numbers').checked;
    const useSyms = document.getElementById('pwgen-symbols').checked;

    let chars = '';
    if (useUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    if (useLower) chars += 'abcdefghijklmnopqrstuvwxyz';
    if (useNums) chars += '0123456789';
    if (useSyms) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
    if (!chars) { chars = 'abcdefghijklmnopqrstuvwxyz'; document.getElementById('pwgen-lower').checked = true; }

    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    let pw = '';
    for (let i = 0; i < len; i++) pw += chars[arr[i] % chars.length];

    document.getElementById('pwgen-output').textContent = pw;
    updatePasswordStrength(pw);
}

function copyPassword() {
    const pw = document.getElementById('pwgen-output').textContent;
    if (pw) navigator.clipboard.writeText(pw).then(() => showToast('Password copied!')).catch(() => showToast('Copy failed', 'error'));
}

function updatePasswordStrength(pw) {
    let score = 0;
    if (pw.length >= 8) score++;
    if (pw.length >= 12) score++;
    if (pw.length >= 20) score++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^a-zA-Z0-9]/.test(pw)) score++;

    const levels = [
        { max: 1, text: 'Weak', color: '#ef4444', pct: 15 },
        { max: 3, text: 'Fair', color: '#f59e0b', pct: 40 },
        { max: 4, text: 'Good', color: '#3b82f6', pct: 65 },
        { max: 99, text: 'Strong', color: '#22c55e', pct: 100 }
    ];
    const lvl = levels.find(l => score <= l.max) || levels[levels.length - 1];
    document.getElementById('pwgen-strength-text').textContent = lvl.text;
    document.getElementById('pwgen-strength-text').style.color = lvl.color;
    const bar = document.getElementById('pwgen-strength-bar');
    bar.style.width = lvl.pct + '%';
    bar.style.background = lvl.color;
}

document.getElementById('pwgen-length').addEventListener('input', function() {
    document.getElementById('pwgen-len-val').textContent = this.value;
});

document.addEventListener('DOMContentLoaded', () => {
    generatePassword();
});

//  QR CODE GENERATOR 
const QRCodeGen = (() => {
    const ALIGNMENT_PATTERNS = {
        1: [], 2: [6,18], 3: [6,22], 4: [6,26], 5: [6,30],
        6: [6,34], 7: [6,22,38], 8: [6,24,42], 9: [6,26,46],
        10: [6,28,50], 11: [6,30,54], 12: [6,32,58], 13: [6,34,62],
        14: [6,26,46,66], 15: [6,26,48,70], 16: [6,26,50,74],
        17: [6,30,54,78], 18: [6,30,56,82], 19: [6,30,58,86],
        20: [6,34,62,90]
    };
    // RS_BLOCKS[version][ec] = [blockCount, totalCodewords, dataCodewords, ...]
    const RS_BLOCKS = {
        1:{L:[1,26,19],M:[1,26,16],Q:[1,26,13],H:[1,26,9]},
        2:{L:[1,44,34],M:[1,44,28],Q:[1,44,22],H:[1,44,16]},
        3:{L:[1,70,55],M:[1,70,44],Q:[2,35,17],H:[2,35,13]},
        4:{L:[1,100,80],M:[2,50,32],Q:[2,50,24],H:[4,25,9]},
        5:{L:[1,134,108],M:[2,67,43],Q:[2,33,15,2,34,16],H:[2,33,11,2,34,12]},
        6:{L:[2,86,68],M:[4,43,27],Q:[4,43,19],H:[4,43,15]},
        7:{L:[2,98,78],M:[4,49,31],Q:[2,32,14,4,33,15],H:[4,39,13,1,40,14]},
        8:{L:[2,121,97],M:[2,60,38,2,61,39],Q:[4,40,18,2,41,19],H:[4,40,14,2,41,15]},
        9:{L:[2,146,116],M:[3,58,36,2,59,37],Q:[4,36,16,4,37,17],H:[4,36,12,4,37,13]},
        10:{L:[2,86,68,2,87,69],M:[4,69,43,1,70,44],Q:[6,43,19,2,44,20],H:[6,43,15,2,44,16]},
        11:{L:[4,101,81],M:[1,80,50,4,81,51],Q:[4,50,22,4,51,23],H:[3,36,12,8,37,13]},
        12:{L:[2,116,92,2,117,93],M:[6,58,36,2,59,37],Q:[4,46,20,6,47,21],H:[7,42,14,4,43,15]},
        13:{L:[4,133,107],M:[8,59,37,1,60,38],Q:[8,44,20,4,45,21],H:[12,33,11,4,34,12]},
        14:{L:[3,145,115,1,146,116],M:[4,64,40,5,65,41],Q:[11,36,16,5,37,17],H:[11,36,12,5,37,13]},
        15:{L:[5,109,87,1,110,88],M:[5,65,41,5,66,42],Q:[5,54,24,7,55,25],H:[11,36,12,7,37,13]},
        16:{L:[5,122,98,1,123,99],M:[7,73,45,3,74,46],Q:[15,43,19,2,44,20],H:[3,45,15,13,46,16]},
        17:{L:[1,135,107,5,136,108],M:[10,74,46,1,75,47],Q:[1,50,22,15,51,23],H:[2,42,14,17,43,15]},
        18:{L:[5,150,120,1,151,121],M:[9,69,43,4,70,44],Q:[17,50,22,1,51,23],H:[2,42,14,19,43,15]},
        19:{L:[3,141,113,4,142,114],M:[3,70,44,11,71,45],Q:[17,47,21,4,48,22],H:[9,39,13,16,40,14]},
        20:{L:[3,135,107,5,136,108],M:[3,67,41,13,68,42],Q:[15,54,24,5,55,25],H:[15,43,15,10,44,16]}
    };
    function getBlocks(version, ecLevel) {
        const spec = RS_BLOCKS[version][ecLevel];
        const blocks = [];
        let totalData = 0;
        for (let i = 0; i < spec.length; i += 3) {
            for (let j = 0; j < spec[i]; j++) {
                const total = spec[i + 1], data = spec[i + 2];
                blocks.push({ total, data, ec: total - data });
                totalData += data;
            }
        }
        return { blocks, totalData };
    }
    const EC_INDICATOR = { L: 1, M: 0, Q: 3, H: 2 };
    function versionInfoBCH(version) {
        let rem = version << 12;
        for (let i = 11; i >= 0; i--) {
            if (rem & (1 << (i + 12))) rem ^= 0x1F25 << i;
        }
        return (version << 12) | rem;
    }

    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    let gfInit = false;
    function initGF() {
        if (gfInit) return;
        gfInit = true;
        let x = 1;
        for (let i = 0; i < 255; i++) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if (x & 256) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    }

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGenPoly(nsym) {
        let g = [1];
        for (let i = 0; i < nsym; i++) {
            const ng = new Array(g.length + 1).fill(0);
            for (let j = 0; j < g.length; j++) {
                ng[j] ^= g[j];
                ng[j + 1] ^= gfMul(g[j], GF_EXP[i]);
            }
            g = ng;
        }
        return g;
    }

    function rsEncode(data, nsym) {
        const gen = rsGenPoly(nsym);
        const res = new Uint8Array(data.length + nsym);
        res.set(data);
        for (let i = 0; i < data.length; i++) {
            const coef = res[i];
            if (coef !== 0) {
                for (let j = 0; j < gen.length; j++) {
                    res[i + j] ^= gfMul(gen[j], coef);
                }
            }
        }
        return res.slice(data.length);
    }

    function getVersion(textLen, ecLevel) {
        for (let v = 1; v <= 20; v++) {
            const bits = getBlocks(v, ecLevel).totalData * 8;
            const headerBits = 4 + (v <= 9 ? 8 : 16);
            const maxBytes = Math.floor((bits - headerBits) / 8);
            if (textLen <= maxBytes) return v;
        }
        throw new Error('URL is too long for a QR code');
    }

    function formatInfoBCH(ecLevel, mask) {
        const data = (EC_INDICATOR[ecLevel] << 3) | mask;
        let rem = data << 10;
        for (let i = 4; i >= 0; i--) {
            if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function encode(text, ecLevel) {
        ecLevel = ecLevel || 'M';
        initGF();
        const bytes = new TextEncoder().encode(text);
        const version = getVersion(bytes.length, ecLevel);
        const size = version * 4 + 17;
        const { blocks: blockSpecs, totalData: dataCapacity } = getBlocks(version, ecLevel);

        const bits = [];
        function writeBits(val, len) { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }

        writeBits(0b0100, 4);
        writeBits(bytes.length, version <= 9 ? 8 : 16);
        for (const b of bytes) writeBits(b, 8);

        const totalBits = dataCapacity * 8;
        // Terminator (up to 4 zero bits) + pad to byte boundary
        const terminator = Math.min(4, totalBits - bits.length);
        for (let i = 0; i < terminator; i++) bits.push(0);
        while (bits.length % 8 !== 0) bits.push(0);
        let pad = 0;
        while (bits.length < totalBits) {
            writeBits(pad === 0 ? 0xEC : 0x11, 8);
            pad ^= 1;
        }
        bits.length = totalBits;

        const dataBytes = new Uint8Array(dataCapacity);
        for (let i = 0; i < dataCapacity; i++) {
            let val = 0;
            for (let b = 0; b < 8; b++) val = (val << 1) | (bits[i * 8 + b] || 0);
            dataBytes[i] = val;
        }

        const ecBlocks = [];
        const dataBlocks = [];
        let offset = 0;
        for (const spec of blockSpecs) {
            const block = dataBytes.slice(offset, offset + spec.data);
            offset += spec.data;
            dataBlocks.push(block);
            ecBlocks.push(rsEncode(block, spec.ec));
        }

        bits.length = 0;
        const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
        for (let i = 0; i < maxDataLen; i++) {
            for (let j = 0; j < dataBlocks.length; j++) {
                if (i < dataBlocks[j].length) writeBits(dataBlocks[j][i], 8);
            }
        }
        const maxEcLen = Math.max(...ecBlocks.map(b => b.length));
        for (let i = 0; i < maxEcLen; i++) {
            for (let j = 0; j < ecBlocks.length; j++) {
                if (i < ecBlocks[j].length) writeBits(ecBlocks[j][i], 8);
            }
        }

        const finalBits = bits;

        const matrix = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
        const reserved = Array.from({ length: size }, () => new Int8Array(size));

        function setModule(r, c, val) {
            if (r >= 0 && r < size && c >= 0 && c < size) {
                matrix[r][c] = val ? 1 : 0;
                reserved[r][c] = 1;
            }
        }

        function drawFinderPattern(row, col) {
            for (let r = -1; r <= 7; r++) {
                for (let c = -1; c <= 7; c++) {
                    const rr = row + r, cc = col + c;
                    if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
                    if (r === -1 || r === 7 || c === -1 || c === 7) setModule(rr, cc, 0);
                    else if (r === 0 || r === 6 || c === 0 || c === 6) setModule(rr, cc, 1);
                    else if (r >= 2 && r <= 4 && c >= 2 && c <= 4) setModule(rr, cc, 1);
                    else setModule(rr, cc, 0);
                }
            }
        }

        drawFinderPattern(0, 0);
        drawFinderPattern(0, size - 7);
        drawFinderPattern(size - 7, 0);

        if (version >= 2) {
            const positions = ALIGNMENT_PATTERNS[version];
            for (const r of positions) {
                for (const c of positions) {
                    if (reserved[r][c]) continue;
                    for (let dr = -2; dr <= 2; dr++) {
                        for (let dc = -2; dc <= 2; dc++) {
                            const val = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
                            setModule(r + dr, c + dc, val);
                        }
                    }
                }
            }
        }

        for (let i = 8; i < size - 8; i++) {
            if (!reserved[6][i]) setModule(6, i, i % 2 === 0);
            if (!reserved[i][6]) setModule(i, 6, i % 2 === 0);
        }

        for (let i = 0; i < 8; i++) {
            setModule(size - 1 - i, 8, i % 2 === 0);
            setModule(8, size - 1 - i, i % 2 === 0);
        }

        setModule(size - 8, 8, true);

        for (let i = 0; i < 6; i++) setModule(8, i, false);
        setModule(8, 7, false);
        setModule(8, 8, false);
        setModule(7, 8, false);
        for (let i = 0; i < 6; i++) setModule(i, 8, false);

        if (version >= 7) {
            const vi = versionInfoBCH(version);
            for (let i = 0; i < 18; i++) {
                const bit = (vi >> i) & 1;
                const row = Math.floor(i / 3);
                const col = i % 3;
                setModule(row, size - 11 + col, !!bit);      // top-right copy
                setModule(size - 11 + col, row, !!bit);      // bottom-left copy
            }
        }

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (!reserved[r][c]) reserved[r][c] = -1;
            }
        }

        let bitIdx = 0;
        let col = size - 1;
        let goingUp = true;
        while (col >= 1) {
            if (col === 6) col = 5; // skip vertical timing column
            for (let vert = 0; vert < size; vert++) {
                const row = goingUp ? size - 1 - vert : vert;
                for (const cc of [col, col - 1]) {
                    if (reserved[row][cc] !== -1) continue;
                    matrix[row][cc] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
                }
            }
            goingUp = !goingUp;
            col -= 2;
        }

        function placeFormatInfo(m, fv) {
            for (let i = 0; i < 6; i++) m[8][i] = (fv >> (14 - i)) & 1;
            m[8][7] = (fv >> 8) & 1;
            m[8][8] = (fv >> 7) & 1;
            m[7][8] = (fv >> 6) & 1;
            for (let i = 0; i < 6; i++) m[i][8] = (fv >> i) & 1;
            for (let i = 0; i < 8; i++) m[8][size - 1 - i] = (fv >> i) & 1;
            for (let i = 8; i < 15; i++) m[size - 15 + i][8] = (fv >> i) & 1;
        }

        function penaltyScore(m) {
            let p = 0;
            for (let r = 0; r < size; r++) {
                let run = 1;
                for (let c = 1; c < size; c++) {
                    if (m[r][c] === m[r][c - 1]) run++;
                    else { if (run >= 5) p += run - 2; run = 1; }
                }
                if (run >= 5) p += run - 2;
            }
            for (let c = 0; c < size; c++) {
                let run = 1;
                for (let r = 1; r < size; r++) {
                    if (m[r][c] === m[r - 1][c]) run++;
                    else { if (run >= 5) p += run - 2; run = 1; }
                }
                if (run >= 5) p += run - 2;
            }
            for (let r = 0; r < size - 1; r++) {
                for (let c = 0; c < size - 1; c++) {
                    const v = m[r][c];
                    if (v === m[r][c+1] && v === m[r+1][c] && v === m[r+1][c+1]) p += 3;
                }
            }
            let dark = 0;
            for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (m[r][c] === 1) dark++;
            const pct = (dark * 100) / (size * size);
            const prev5 = Math.floor(pct / 5) * 5;
            const next5 = prev5 + 5;
            p += Math.min(Math.abs(prev5 - 50) / 5, Math.abs(next5 - 50) / 5) * 10;
            for (let r = 0; r < size; r++) {
                for (let c = 0; c <= size - 7; c++) {
                    if (m[r][c]===1&&m[r][c+1]===0&&m[r][c+2]===1&&m[r][c+3]===1&&m[r][c+4]===0&&m[r][c+5]===1&&m[r][c+6]===0) p+=40;
                    if (m[r][c]===0&&m[r][c+1]===1&&m[r][c+2]===0&&m[r][c+3]===0&&m[r][c+4]===1&&m[r][c+5]===0&&m[r][c+6]===1) p+=40;
                }
            }
            for (let c = 0; c < size; c++) {
                for (let r = 0; r <= size - 7; r++) {
                    if (m[r][c]===1&&m[r+1][c]===0&&m[r+2][c]===1&&m[r+3][c]===1&&m[r+4][c]===0&&m[r+5][c]===1&&m[r+6][c]===0) p+=40;
                    if (m[r][c]===0&&m[r+1][c]===1&&m[r+2][c]===0&&m[r+3][c]===0&&m[r+4][c]===1&&m[r+5][c]===0&&m[r+6][c]===1) p+=40;
                }
            }
            return p;
        }

        let bestMask = 0, bestPenalty = Infinity;
        for (let mask = 0; mask < 8; mask++) {
            const masked = matrix.map(r => Int8Array.from(r));
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (reserved[r][c] !== -1) continue;
                    let invert = false;
                    switch (mask) {
                        case 0: invert = (r + c) % 2 === 0; break;
                        case 1: invert = r % 2 === 0; break;
                        case 2: invert = c % 3 === 0; break;
                        case 3: invert = (r + c) % 3 === 0; break;
                        case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
                        case 5: invert = (r * c) % 2 + (r * c) % 3 === 0; break;
                        case 6: invert = ((r * c) % 2 + (r * c) % 3) % 2 === 0; break;
                        case 7: invert = ((r + c) % 2 + (r * c) % 3) % 2 === 0; break;
                    }
                    if (invert) masked[r][c] ^= 1;
                }
            }
            placeFormatInfo(masked, formatInfoBCH(ecLevel, mask));
            const pen = penaltyScore(masked);
            if (pen < bestPenalty) {
                bestPenalty = pen;
                bestMask = mask;
            }
        }

        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (reserved[r][c] !== -1) continue;
                let invert = false;
                switch (bestMask) {
                    case 0: invert = (r + c) % 2 === 0; break;
                    case 1: invert = r % 2 === 0; break;
                    case 2: invert = c % 3 === 0; break;
                    case 3: invert = (r + c) % 3 === 0; break;
                    case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
                    case 5: invert = (r * c) % 2 + (r * c) % 3 === 0; break;
                    case 6: invert = ((r * c) % 2 + (r * c) % 3) % 2 === 0; break;
                    case 7: invert = ((r + c) % 2 + (r * c) % 3) % 2 === 0; break;
                }
                if (invert) matrix[r][c] ^= 1;
            }
        }

        placeFormatInfo(matrix, formatInfoBCH(ecLevel, bestMask));

        return { matrix, size };
    }

    return { encode };
})();

function normalizeQRUrl(raw) {
    let value = (raw || '').trim();
    if (!value) throw new Error('Enter a website URL');
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = 'https://' + value;
    let url;
    try { url = new URL(value); } catch (_) { throw new Error('Enter a valid website URL'); }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('Only http:// and https:// website links are supported');
    }
    if (!url.hostname || (url.hostname !== 'localhost' && !url.hostname.includes('.'))) {
        throw new Error('Enter a valid website domain');
    }
    return url.href;
}

function generateQRCode(showErrors = false) {
    const linkWrap = document.getElementById('qr-link-wrap');
    const linkEl = document.getElementById('qr-link');
    let normalized;
    try {
        normalized = normalizeQRUrl(document.getElementById('qr-input').value);
    } catch (e) {
        if (showErrors) showToast(e.message, 'error');
        linkWrap.style.display = 'none';
        return;
    }
    const ecLevel = document.getElementById('qr-ec-level').value;
    try {
        const { matrix, size } = QRCodeGen.encode(normalized, ecLevel);
        const displaySize = parseInt(document.getElementById('qr-size').value);
        const quiet = 4;
        const modules = size + quiet * 2;
        const scale = Math.max(1, Math.floor(displaySize / modules));
        const pixelSize = modules * scale;
        const canvas = document.getElementById('qr-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = pixelSize;
        canvas.height = pixelSize;
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, pixelSize, pixelSize);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (matrix[r][c] === 1) {
                    ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                }
            }
        }
        linkEl.href = normalized;
        linkEl.textContent = normalized;
        linkWrap.style.display = 'block';
    } catch (e) {
        if (showErrors) showToast(e.message, 'error');
    }
}

function downloadQRCode() {
    const canvas = document.getElementById('qr-canvas');
    if (!canvas.width) { showToast('Generate a QR code first', 'error'); return; }
    canvas.toBlob(blob => downloadBlob(blob, 'qrcode.png'), 'image/png');
}

document.getElementById('qr-input').addEventListener('input', () => generateQRCode(false));
document.getElementById('qr-size').addEventListener('input', function() {
    document.getElementById('qr-size-val').textContent = this.value;
    generateQRCode(false);
});
document.getElementById('qr-ec-level').addEventListener('change', () => generateQRCode(false));
document.getElementById('qr-input').value = 'https://example.com';
setTimeout(() => generateQRCode(false), 200);

//  PLACEHOLDER IMAGE GENERATOR 
function generatePlaceholder() {
    const w = parseInt(document.getElementById('ph-width').value) || 400;
    const h = parseInt(document.getElementById('ph-height').value) || 300;
    const bg = document.getElementById('ph-bg').value;
    const tc = document.getElementById('ph-text-color').value;
    const txt = document.getElementById('ph-text').value || (w + ' x ' + h);
    const fs = parseInt(document.getElementById('ph-fontsize').value) || 24;
    const canvas = document.getElementById('ph-canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = tc;
    ctx.font = fs + 'px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, w / 2, h / 2);
}

function downloadPlaceholder() {
    const canvas = document.getElementById('ph-canvas');
    canvas.toBlob(blob => downloadBlob(blob, 'placeholder.png'), 'image/png');
}

document.addEventListener('DOMContentLoaded', () => generatePlaceholder());

//  GRADIENT GENERATOR 
function addGradientStop() {
    const container = document.getElementById('grad-colors');
    const idx = container.querySelectorAll('.grad-stop').length;
    const row = document.createElement('div');
    row.className = 'form-row grad-stop';
    row.dataset.idx = idx;
    row.innerHTML = `
        <div class="option-group"><label>Color ${idx + 1}:</label><input type="color" class="grad-c" value="#${Math.floor(Math.random()*16777215).toString(16).padStart(6,'0')}"></div>
        <div class="option-group"><label>Position (%):</label><input type="number" class="grad-pos" value="50" min="0" max="100"></div>
        <button class="file-remove" onclick="this.parentElement.remove();updateGradient();" style="background:none;border:none;color:var(--error);cursor:pointer;font-size:1.2rem;padding-bottom:4px;">&times;</button>
    `;
    container.appendChild(row);
    row.querySelectorAll('input').forEach(inp => inp.addEventListener('input', updateGradient));
    updateGradient();
}

function buildGradientCSS() {
    const stops = document.querySelectorAll('.grad-stop');
    const parts = [];
    stops.forEach(stop => {
        const c = stop.querySelector('.grad-c').value;
        const p = stop.querySelector('.grad-pos').value;
        parts.push(c + (p ? ' ' + p + '%' : ''));
    });
    const dir = document.getElementById('grad-direction').value;
    let css;
    if (dir === 'radial') {
        css = `radial-gradient(circle, ${parts.join(', ')})`;
    } else if (dir === 'custom') {
        const angle = document.getElementById('grad-angle').value;
        css = `linear-gradient(${angle}deg, ${parts.join(', ')})`;
    } else {
        const angleMap = { 'to right': '90deg', 'to left': '270deg', 'to top': '0deg', 'to bottom': '180deg', 'diagonal': '135deg' };
        css = `linear-gradient(${angleMap[dir] || '90deg'}, ${parts.join(', ')})`;
    }
    return css;
}

function updateGradient() {
    const css = buildGradientCSS();
    document.getElementById('grad-output').value = css;
    document.getElementById('grad-preview').style.background = css;
}

function copyGradientCSS() {
    navigator.clipboard.writeText(document.getElementById('grad-output').value).then(() => showToast('CSS copied!')).catch(() => showToast('Copy failed', 'error'));
}

document.getElementById('grad-direction').addEventListener('change', function() {
    document.getElementById('grad-angle-wrap').style.display = this.value === 'custom' ? 'block' : 'none';
    updateGradient();
});
document.getElementById('grad-angle').addEventListener('input', updateGradient);

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.grad-stop input').forEach(inp => inp.addEventListener('input', updateGradient));
    updateGradient();
});

//  BOX SHADOW GENERATOR 
function addShadowLayer() {
    const container = document.getElementById('shadow-layers');
    const idx = container.querySelectorAll('.shadow-layer').length;
    const layer = document.createElement('div');
    layer.className = 'shadow-layer';
    layer.dataset.idx = idx;
    layer.innerHTML = `
        <div class="form-row">
            <div class="option-group"><label>X Offset:</label><input type="range" class="sh-x" min="-100" max="100" value="5" style="width:100%;"><small class="sh-x-val">5px</small></div>
            <div class="option-group"><label>Y Offset:</label><input type="range" class="sh-y" min="-100" max="100" value="5" style="width:100%;"><small class="sh-y-val">5px</small></div>
        </div>
        <div class="form-row">
            <div class="option-group"><label>Blur:</label><input type="range" class="sh-blur" min="0" max="200" value="10" style="width:100%;"><small class="sh-blur-val">10px</small></div>
            <div class="option-group"><label>Spread:</label><input type="range" class="sh-spread" min="-100" max="100" value="0" style="width:100%;"><small class="sh-spread-val">0px</small></div>
        </div>
        <div class="form-row">
            <div class="option-group"><label>Color:</label><input type="color" class="sh-color" value="#000000"></div>
            <div class="option-group"><label>Opacity:</label><input type="range" class="sh-opacity" min="0" max="100" value="30" style="width:100%;"><small class="sh-opacity-val">30%</small></div>
            <div class="option-group"><label><input type="checkbox" class="sh-inset"> Inset</label></div>
            <button class="file-remove" onclick="this.closest('.shadow-layer').remove();updateShadow();" style="background:none;border:none;color:var(--error);cursor:pointer;font-size:1.2rem;">&times;</button>
        </div>
    `;
    container.appendChild(layer);
    bindShadowEvents(layer);
    updateShadow();
}

function bindShadowEvents(scope) {
    (scope || document).querySelectorAll('.sh-x,.sh-y,.sh-blur,.sh-spread,.sh-opacity').forEach(slider => {
        slider.addEventListener('input', function() {
            this.parentElement.querySelector('small').textContent = this.value + 'px';
            updateShadow();
        });
    });
    (scope || document).querySelectorAll('.sh-color,.sh-inset').forEach(el => {
        el.addEventListener('input', updateShadow);
        el.addEventListener('change', updateShadow);
    });
}

function buildShadowCSS() {
    const layers = document.querySelectorAll('.shadow-layer');
    const parts = [];
    layers.forEach(layer => {
        const x = layer.querySelector('.sh-x').value;
        const y = layer.querySelector('.sh-y').value;
        const blur = layer.querySelector('.sh-blur').value;
        const spread = layer.querySelector('.sh-spread').value;
        const hex = layer.querySelector('.sh-color').value;
        const opacity = layer.querySelector('.sh-opacity').value / 100;
        const inset = layer.querySelector('.sh-inset').checked;
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        parts.push(`${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px rgba(${r},${g},${b},${opacity})`);
    });
    return parts.join(',\n  ');
}

function updateShadow() {
    const css = buildShadowCSS();
    document.getElementById('shadow-output').value = css ? 'box-shadow: ' + css + ';' : 'box-shadow: none;';
    document.getElementById('shadow-preview').style.boxShadow = css || 'none';
}

function copyShadowCSS() {
    navigator.clipboard.writeText(document.getElementById('shadow-output').value).then(() => showToast('CSS copied!')).catch(() => showToast('Copy failed', 'error'));
}

document.addEventListener('DOMContentLoaded', () => {
    bindShadowEvents(document.getElementById('shadow-layers'));
    updateShadow();
});

//  FILE CHECKSUM 
let checksumFile = null;

setupDragDrop('checksum-upload', files => { if (files[0]) loadChecksumFile(files[0]); });
document.getElementById('checksum-input').addEventListener('change', e => { if (e.target.files[0]) loadChecksumFile(e.target.files[0]); });

function loadChecksumFile(file) {
    checksumFile = file;
    document.getElementById('checksum-name').textContent = file.name;
    document.getElementById('checksum-size').textContent = formatSize(file.size);
    document.getElementById('checksum-info').classList.remove('hidden');
    document.getElementById('checksum-results').classList.add('hidden');
    document.getElementById('checksum-btn').disabled = false;
}

async function computeChecksums() {
    if (!checksumFile) return;
    showLoading();
    try {
        const buffer = await checksumFile.arrayBuffer();
        const algorithms = ['SHA-1', 'SHA-256', 'SHA-512'];
        const results = {};

        for (const algo of algorithms) {
            const hashBuffer = await crypto.subtle.digest(algo, buffer);
            const hashArray = Array.from(new Uint8Array(hashBuffer));
            results[algo] = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        }

        const container = document.getElementById('checksum-results');
        container.innerHTML = '';
        container.classList.remove('hidden');
        for (const [algo, hash] of Object.entries(results)) {
            const row = document.createElement('div');
            row.className = 'info-row';
            row.style.alignItems = 'center';
            row.style.flexDirection = 'column';
            row.style.alignItems = 'flex-start';
            row.style.gap = '0.4rem';
            row.innerHTML = `
                <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
                    <strong style="font-size:0.82rem;">${algo}</strong>
                    <button class="btn-small" onclick="navigator.clipboard.writeText('${hash}').then(()=>showToast('${algo} copied!')).catch(()=>showToast('Copy failed','error'))">Copy</button>
                </div>
                <div style="font-family:monospace;font-size:0.72rem;color:var(--text-secondary);word-break:break-all;user-select:all;">${hash}</div>
            `;
            container.appendChild(row);
        }
        showToast('Hashes computed!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  CSV  JSON 
function parseCSV(text, delimiter) {
    const lines = [];
    let current = '';
    let inQuotes = false;
    let row = [];

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        if (inQuotes) {
            if (ch === '"') {
                if (text[i + 1] === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = false;
                }
            } else {
                current += ch;
            }
        } else {
            if (ch === '"') {
                inQuotes = true;
            } else if (ch === delimiter) {
                row.push(current);
                current = '';
            } else if (ch === '\n' || ch === '\r') {
                if (ch === '\r' && text[i + 1] === '\n') i++;
                row.push(current);
                current = '';
                if (row.some(f => f !== '')) lines.push(row);
                row = [];
            } else {
                current += ch;
            }
        }
    }
    row.push(current);
    if (row.some(f => f !== '')) lines.push(row);
    return lines;
}

function csvToJson() {
    const input = document.getElementById('csv-input').value.trim();
    if (!input) { showToast('Enter CSV data', 'error'); return; }
    const delimMap = { ',': ',', '\t': '\t', ';': ';', '|': '|' };
    const delimiter = delimMap[document.getElementById('csv-delim').value] || ',';
    try {
        const rows = parseCSV(input, delimiter);
        if (rows.length < 2) { showToast('Need header + at least 1 data row', 'error'); return; }
        const headers = rows[0];
        const result = [];
        for (let i = 1; i < rows.length; i++) {
            const obj = {};
            headers.forEach((h, j) => {
                let val = rows[i][j] || '';
                if (!isNaN(val) && val !== '') val = Number(val);
                else if (val === 'true') val = true;
                else if (val === 'false') val = false;
                else if (val === 'null') val = null;
                obj[h] = val;
            });
            result.push(obj);
        }
        document.getElementById('csv-output').value = JSON.stringify(result, null, 2);
        showToast('CSV converted to JSON!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function jsonToCsv() {
    const input = document.getElementById('csv-input').value.trim();
    if (!input) { showToast('Enter JSON data', 'error'); return; }
    try {
        const data = JSON.parse(input);
        const arr = Array.isArray(data) ? data : [data];
        if (arr.length === 0) { showToast('Empty array', 'error'); return; }
        const headers = [...new Set(arr.flatMap(o => Object.keys(o)))];
        const delimMap = { ',': ',', '\t': '\t', ';': ';', '|': '|' };
        const d = delimMap[document.getElementById('csv-delim').value] || ',';
        const csvEscape = (val) => {
            if (val === null || val === undefined) return '';
            const s = String(val);
            if (s.includes(d) || s.includes('"') || s.includes('\n')) {
                return '"' + s.replace(/"/g, '""') + '"';
            }
            return s;
        };
        const lines = [headers.map(csvEscape).join(d)];
        for (const obj of arr) {
            lines.push(headers.map(h => csvEscape(obj[h])).join(d));
        }
        document.getElementById('csv-output').value = lines.join('\n');
        showToast('JSON converted to CSV!');
    } catch (e) {
        showToast('Invalid JSON: ' + e.message, 'error');
    }
}

//  XML  JSON 
function parseXMLString(str) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(str, 'text/xml');
    const err = doc.querySelector('parsererror');
    if (err) throw new Error('Invalid XML');
    function nodeToObj(node) {
        if (node.nodeType === 3) return node.textContent.trim() || null;
        if (node.nodeType !== 1) return null;
        const obj = {};
        const attrs = node.attributes;
        if (attrs) {
            for (let i = 0; i < attrs.length; i++) {
                obj['@' + attrs[i].name] = attrs[i].value;
            }
        }
        const children = node.childNodes;
        let textContent = '';
        const childMap = {};
        let hasElementChildren = false;
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            if (child.nodeType === 3) {
                textContent += child.textContent.trim();
            } else if (child.nodeType === 1) {
                hasElementChildren = true;
                const name = child.tagName;
                const val = nodeToObj(child);
                if (childMap[name]) {
                    if (!Array.isArray(childMap[name])) childMap[name] = [childMap[name]];
                    childMap[name].push(val);
                } else {
                    childMap[name] = val;
                }
            }
        }
        if (!hasElementChildren) return textContent || (Object.keys(obj).length ? obj : null);
        Object.assign(obj, childMap);
        if (textContent && Object.keys(childMap).length > 0) obj['#text'] = textContent;
        return obj;
    }
    const root = doc.documentElement;
    const result = {};
    result[root.tagName] = nodeToObj(root);
    return result;
}

function objToXML(obj, indent) {
    indent = indent || '';
    let xml = '';
    for (const key of Object.keys(obj)) {
        if (key === '@xmlns' || key.startsWith('@')) continue;
        const val = obj[key];
        if (Array.isArray(val)) {
            for (const item of val) {
                if (typeof item === 'object' && item !== null) {
                    xml += indent + '<' + key + '>\n' + objToXML(item, indent + '  ') + indent + '</' + key + '>\n';
                } else {
                    xml += indent + '<' + key + '>' + escapeXML(String(item ?? '')) + '</' + key + '>\n';
                }
            }
        } else if (typeof val === 'object' && val !== null) {
            xml += indent + '<' + key + '>\n' + objToXML(val, indent + '  ') + indent + '</' + key + '>\n';
        } else {
            xml += indent + '<' + key + '>' + escapeXML(String(val ?? '')) + '</' + key + '>\n';
        }
    }
    return xml;
}

function escapeXML(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function xmlToJson() {
    const input = document.getElementById('xml-input').value.trim();
    if (!input) { showToast('Enter XML data', 'error'); return; }
    try {
        const result = parseXMLString(input);
        document.getElementById('xml-output').value = JSON.stringify(result, null, 2);
        showToast('XML converted to JSON!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function jsonToXml() {
    const input = document.getElementById('xml-input').value.trim();
    if (!input) { showToast('Enter JSON data', 'error'); return; }
    try {
        const obj = JSON.parse(input);
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += objToXML(obj);
        document.getElementById('xml-output').value = xml;
        showToast('JSON converted to XML!');
    } catch (e) {
        showToast('Invalid JSON: ' + e.message, 'error');
    }
}

//  NUMBER BASE CONVERTER 
function setupBaseConverter() {
    const inputs = {
        bin: { base: 2, regex: /^[01]*$/ },
        dec: { base: 10, regex: /^[0-9]*$/ },
        hex: { base: 16, regex: /^[0-9a-fA-F]*$/ },
        oct: { base: 8, regex: /^[0-7]*$/ }
    };

    Object.keys(inputs).forEach(key => {
        const el = document.getElementById('base-' + key);
        el.addEventListener('input', function() {
            const val = this.value.trim();
            const errEl = document.getElementById('base-error');
            if (!val) {
                Object.keys(inputs).forEach(k => document.getElementById('base-' + k).value = '');
                errEl.textContent = '';
                return;
            }
            if (!inputs[key].regex.test(val)) {
                errEl.textContent = 'Invalid character for ' + key.toUpperCase() + ' (' + (key === 'hex' ? '0-9, A-F' : key === 'bin' ? '0-1' : key === 'oct' ? '0-7' : '0-9') + ')';
                this.style.borderColor = 'var(--error)';
                return;
            }
            this.style.borderColor = '';
            errEl.textContent = '';
            try {
                const dec = parseInt(val, inputs[key].base);
                if (isNaN(dec)) return;
                Object.keys(inputs).forEach(k => {
                    if (k !== key) {
                        document.getElementById('base-' + k).value = dec.toString(inputs[k].base).toUpperCase();
                    }
                });
            } catch (e) { /* ignore */ }
        });
    });
}

document.addEventListener('DOMContentLoaded', setupBaseConverter);

//  YAML  JSON 
function parseYAML(str) {
    const lines = str.split('\n');
    const root = {};
    const stack = [{ indent: -1, obj: root }];

    function parseValue(s) {
        s = s.trim();
        if (s === 'true') return true;
        if (s === 'false') return false;
        if (s === 'null' || s === '~') return null;
        if (/^-?\d+$/.test(s)) return parseInt(s);
        if (/^-?\d*\.\d+$/.test(s)) return parseFloat(s);
        if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'")))
            return s.slice(1, -1);
        if (s.startsWith('[') && s.endsWith(']')) {
            try { return JSON.parse(s); } catch (e) { return s; }
        }
        return s;
    }

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim() === '' || line.trim().startsWith('#')) continue;
        const indent = line.search(/\S/);
        const trimmed = line.trim();

        while (stack.length > 1 && stack[stack.length - 1].indent >= indent) stack.pop();
        const parent = stack[stack.length - 1].obj;

        if (trimmed.startsWith('- ')) {
            const itemVal = trimmed.substring(2);
            const parentKey = stack[stack.length - 1].lastKey;
            if (parentKey && !Array.isArray(parent[parentKey])) {
                parent[parentKey] = [];
            }
            if (parentKey) {
                if (itemVal.includes(':')) {
                    const subObj = {};
                    const colonIdx = itemVal.indexOf(':');
                    const k = itemVal.substring(0, colonIdx).trim();
                    const v = parseValue(itemVal.substring(colonIdx + 1));
                    subObj[k] = v;
                    parent[parentKey].push(subObj);
                    stack.push({ indent: indent + 2, obj: subObj });
                } else {
                    parent[parentKey].push(parseValue(itemVal));
                }
            }
        } else if (trimmed.includes(':')) {
            const colonIdx = trimmed.indexOf(':');
            const key = trimmed.substring(0, colonIdx).trim();
            const val = trimmed.substring(colonIdx + 1).trim();
            stack[stack.length - 1].lastKey = key;
            if (val === '' || val === '|' || val === '>') {
                parent[key] = {};
                stack.push({ indent: indent, obj: parent[key] });
            } else {
                parent[key] = parseValue(val);
            }
        }
    }
    return root;
}

function yamlStringify(obj, indent) {
    indent = indent || 0;
    const pad = '  '.repeat(indent);
    let yaml = '';
    if (Array.isArray(obj)) {
        for (const item of obj) {
            if (typeof item === 'object' && item !== null) {
                yaml += pad + '-\n' + yamlStringify(item, indent + 1);
            } else {
                yaml += pad + '- ' + yamlValue(item) + '\n';
            }
        }
    } else if (typeof obj === 'object' && obj !== null) {
        for (const [key, val] of Object.entries(obj)) {
            if (typeof val === 'object' && val !== null) {
                yaml += pad + key + ':\n' + yamlStringify(val, indent + 1);
            } else {
                yaml += pad + key + ': ' + yamlValue(val) + '\n';
            }
        }
    }
    return yaml;
}

function yamlValue(val) {
    if (val === null) return 'null';
    if (typeof val === 'boolean') return val ? 'true' : 'false';
    if (typeof val === 'number') return String(val);
    if (typeof val === 'string') {
        if (val === '' || val.includes(':') || val.includes('#') || val.startsWith(' ') || val.endsWith(' ') || /^\d/.test(val) || val === 'true' || val === 'false' || val === 'null')
            return '"' + val.replace(/"/g, '\\"') + '"';
        return val;
    }
    return String(val);
}

function yamlToJson() {
    const input = document.getElementById('yaml-input').value.trim();
    if (!input) { showToast('Enter YAML data', 'error'); return; }
    try {
        const result = parseYAML(input);
        document.getElementById('yaml-output').value = JSON.stringify(result, null, 2);
        showToast('YAML converted to JSON!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function jsonToYaml() {
    const input = document.getElementById('yaml-input').value.trim();
    if (!input) { showToast('Enter JSON data', 'error'); return; }
    try {
        const obj = JSON.parse(input);
        const yaml = yamlStringify(obj);
        document.getElementById('yaml-output').value = yaml;
        showToast('JSON converted to YAML!');
    } catch (e) {
        showToast('Invalid JSON: ' + e.message, 'error');
    }
}

//  IMAGE TO BASE64 
setupDragDrop('imgb64-upload', files => { if (files[0]) loadImageToBase64(files[0]); });
document.getElementById('imgb64-input').addEventListener('change', e => { if (e.target.files[0]) loadImageToBase64(e.target.files[0]); });

function loadImageToBase64(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        document.getElementById('imgb64-name').textContent = file.name;
        document.getElementById('imgb64-size').textContent = formatSize(file.size);
        document.getElementById('imgb64-type').textContent = file.type || 'Unknown';
        document.getElementById('imgb64-info').classList.remove('hidden');

        const img = document.getElementById('imgb64-img');
        img.src = dataUrl;
        img.style.display = 'inline';

        document.getElementById('imgb64-datauri').value = dataUrl;
        const raw = dataUrl.split(',')[1] || '';
        document.getElementById('imgb64-raw').value = raw;
        showToast('Image loaded!');
    };
    reader.readAsDataURL(file);
}

//  COLOR PALETTE EXTRACTOR 
let cpalImage = null;

setupDragDrop('cpal-upload', files => { if (files[0]) loadCpalFile(files[0]); });
document.getElementById('cpal-input').addEventListener('change', e => { if (e.target.files[0]) loadCpalFile(e.target.files[0]); });

document.getElementById('cpal-count').addEventListener('input', function() {
    document.getElementById('cpal-count-val').textContent = this.value;
});

async function loadCpalFile(file) {
    cpalImage = await loadImageFromFile(file);
    const canvas = document.getElementById('cpal-canvas');
    canvas.width = cpalImage.width;
    canvas.height = cpalImage.height;
    canvas.getContext('2d').drawImage(cpalImage, 0, 0);
    document.getElementById('cpal-btn').disabled = false;
}

function extractPalette() {
    if (!cpalImage) return;
    const canvas = document.getElementById('cpal-canvas');
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = [];
    const data = imageData.data;
    const step = 4;
    for (let i = 0; i < data.length; i += 4 * step) {
        pixels.push([data[i], data[i + 1], data[i + 2]]);
    }

    const numColors = parseInt(document.getElementById('cpal-count').value);
    const colors = medianCut(pixels, numColors);

    const container = document.getElementById('cpal-swatches');
    container.innerHTML = '';
    colors.forEach(([r, g, b]) => {
        const hex = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
        const div = document.createElement('div');
        div.style.cssText = `flex:1;min-width:120px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden;`;
        div.innerHTML = `
            <div style="height:60px;background:${hex};"></div>
            <div style="padding:0.5rem;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <span style="font-family:monospace;font-size:0.8rem;">${hex.toUpperCase()}</span>
                    <button class="btn-small" onclick="navigator.clipboard.writeText('${hex}').then(()=>showToast('Copied!')).catch(()=>showToast('Copy failed','error'))" style="font-size:0.7rem;">Copy</button>
                </div>
                <div style="font-size:0.7rem;color:var(--text-muted);margin-top:0.2rem;">rgb(${r}, ${g}, ${b})</div>
            </div>
        `;
        container.appendChild(div);
    });
}

function medianCut(pixels, numColors) {
    if (pixels.length === 0) return [];
    function getRange(bucket) {
        let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
        for (const [r, g, b] of bucket) {
            if (r < minR) minR = r; if (r > maxR) maxR = r;
            if (g < minG) minG = g; if (g > maxG) maxG = g;
            if (b < minB) minB = b; if (b > maxB) maxB = b;
        }
        return [maxR - minR, maxG - minG, maxB - minB];
    }
    function getAvg(bucket) {
        let r = 0, g = 0, b = 0;
        for (const [cr, cg, cb] of bucket) { r += cr; g += cg; b += cb; }
        const n = bucket.length;
        return [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    }

    let buckets = [pixels.slice()];
    while (buckets.length < numColors) {
        let maxRange = -1, splitIdx = 0;
        buckets.forEach((b, i) => {
            if (b.length < 2) return;
            const [rr, rg, rb] = getRange(b);
            const mx = Math.max(rr, rg, rb);
            if (mx > maxRange) { maxRange = mx; splitIdx = i; }
        });
        if (maxRange <= 0) break;
        const bucket = buckets.splice(splitIdx, 1)[0];
        const [rr, rg, rb] = getRange(bucket);
        let ch = 0;
        if (rg >= rr && rg >= rb) ch = 1;
        else if (rb >= rr && rb >= rg) ch = 2;
        bucket.sort((a, b) => a[ch] - b[ch]);
        const mid = Math.floor(bucket.length / 2);
        buckets.push(bucket.slice(0, mid), bucket.slice(mid));
    }

    return buckets.map(b => getAvg(b));
}

//  DATA URI GENERATOR 
setupDragDrop('datauri-upload', files => { if (files[0]) loadDataUri(files[0]); });
document.getElementById('datauri-input').addEventListener('change', e => { if (e.target.files[0]) loadDataUri(e.target.files[0]); });

function loadDataUri(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const dataUrl = e.target.result;
        document.getElementById('datauri-name').textContent = file.name;
        document.getElementById('datauri-type').textContent = file.type || 'Unknown';
        document.getElementById('datauri-origsize').textContent = formatSize(file.size);
        document.getElementById('datauri-urisize').textContent = formatSize(dataUrl.length);
        document.getElementById('datauri-info').classList.remove('hidden');
        document.getElementById('datauri-output').value = dataUrl;
        showToast('Data URI generated!');
    };
    reader.readAsDataURL(file);
}

// ================================================================
// TEXT TOOLS & DEVELOPER TOOLS (20 new tools)
// ================================================================

function copyToClipboard(elementId) {
    try {
        const el = document.getElementById(elementId);
        const text = el.tagName === 'TEXTAREA' || el.tagName === 'INPUT' ? el.value : el.textContent;
        navigator.clipboard.writeText(text).then(function() { showToast('Copied to clipboard!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 1. WORD COUNTER ---
function updateWordCount() {
    try {
        var text = document.getElementById('wc-input').value;
        var chars = text.length;
        var charsNoSp = text.replace(/\s/g, '').length;
        var words = text.trim() === '' ? 0 : text.trim().split(/\s+/).length;
        var sentences = text.trim() === '' ? 0 : text.split(/[.!?]+/).filter(function(s) { return s.trim().length > 0; }).length;
        var paragraphs = text.trim() === '' ? 0 : (text.split(/\n\s*\n/).filter(function(p) { return p.trim().length > 0; }).length || (text.trim().length > 0 ? 1 : 0));
        var lines = text === '' ? 0 : text.split('\n').length;
        var readMin = Math.ceil(words / 200);
        var speakMin = Math.ceil(words / 150);

        document.getElementById('wc-chars').textContent = chars;
        document.getElementById('wc-chars-nosp').textContent = charsNoSp;
        document.getElementById('wc-words').textContent = words;
        document.getElementById('wc-sentences').textContent = sentences;
        document.getElementById('wc-paragraphs').textContent = paragraphs;
        document.getElementById('wc-lines').textContent = lines;
        document.getElementById('wc-reading').textContent = readMin + ' min';
        document.getElementById('wc-speaking').textContent = speakMin + ' min';
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 2. CASE CONVERTER ---
function convertCase(type) {
    try {
        var input = document.getElementById('cc-input').value;
        if (!input) { showToast('Enter some text first', 'error'); return; }
        var output = '';
        switch (type) {
            case 'upper': output = input.toUpperCase(); break;
            case 'lower': output = input.toLowerCase(); break;
            case 'title':
                output = input.replace(/\w\S*/g, function(txt) { return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase(); });
                break;
            case 'sentence':
                output = input.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, function(c) { return c.toUpperCase(); });
                break;
            case 'alternating':
                output = input.split('').map(function(c, i) { return i % 2 === 0 ? c.toLowerCase() : c.toUpperCase(); }).join('');
                break;
            case 'toggle':
                output = input.split('').map(function(c) { return c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase(); }).join('');
                break;
        }
        document.getElementById('cc-output').value = output;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 3. TEXT DIFF ---
function computeTextDiff() {
    try {
        var left = document.getElementById('diff-left').value;
        var right = document.getElementById('diff-right').value;
        if (!left && !right) { showToast('Enter text to compare', 'error'); return; }

        var leftLines = left.split('\n');
        var rightLines = right.split('\n');
        var maxLen = Math.max(leftLines.length, rightLines.length);

        var html = '';
        for (var i = 0; i < maxLen; i++) {
            var l = i < leftLines.length ? leftLines[i] : undefined;
            var r = i < rightLines.length ? rightLines[i] : undefined;

            if (l === undefined) {
                html += '<span class="diff-add">+ ' + escapeHTML(r) + '</span>';
            } else if (r === undefined) {
                html += '<span class="diff-remove">- ' + escapeHTML(l) + '</span>';
            } else if (l === r) {
                html += '<span class="diff-line">  ' + escapeHTML(l) + '</span>';
            } else {
                html += '<span class="diff-remove">- ' + escapeHTML(l) + '</span>';
                html += '<span class="diff-add">+ ' + escapeHTML(r) + '</span>';
            }
        }

        var out = document.getElementById('diff-output');
        out.innerHTML = html;
        out.classList.remove('hidden');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 4. REMOVE DUPLICATE LINES ---
function removeDuplicateLines() {
    try {
        var input = document.getElementById('dups-input').value;
        if (!input) { showToast('Enter some text', 'error'); return; }
        var caseSensitive = document.getElementById('dups-case').checked;
        var trimWs = document.getElementById('dups-trim').checked;

        var lines = input.split('\n');
        var seen = new Set();
        var result = [];

        for (var i = 0; i < lines.length; i++) {
            var key = lines[i];
            if (trimWs) key = key.trim();
            if (!caseSensitive) key = key.toLowerCase();
            if (!seen.has(key)) {
                seen.add(key);
                result.push(lines[i]);
            }
        }

        var removed = lines.length - result.length;
        document.getElementById('dups-output').value = result.join('\n');
        showToast(removed + ' duplicate line(s) removed!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 5. SORT LINES ---
function sortLines() {
    try {
        var input = document.getElementById('sort-input').value;
        if (!input) { showToast('Enter some text', 'error'); return; }
        var method = document.getElementById('sort-method').value;
        var removeEmpty = document.getElementById('sort-empty').checked;

        var lines = input.split('\n');
        if (removeEmpty) lines = lines.filter(function(l) { return l.trim().length > 0; });

        switch (method) {
            case 'alpha-asc': lines.sort(); break;
            case 'alpha-desc': lines.sort().reverse(); break;
            case 'len-asc': lines.sort(function(a, b) { return a.length - b.length; }); break;
            case 'len-desc': lines.sort(function(a, b) { return b.length - a.length; }); break;
            case 'random':
                for (var i = lines.length - 1; i > 0; i--) {
                    var j = Math.floor(Math.random() * (i + 1));
                    var tmp = lines[i]; lines[i] = lines[j]; lines[j] = tmp;
                }
                break;
        }

        document.getElementById('sort-output').value = lines.join('\n');
        showToast('Lines sorted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 6. FIND & REPLACE ---
function executeFindReplace() {
    try {
        var input = document.getElementById('fr-input').value;
        var findStr = document.getElementById('fr-find').value;
        var replaceStr = document.getElementById('fr-replace').value;
        var caseSensitive = document.getElementById('fr-case').checked;
        var useRegex = document.getElementById('fr-regex').checked;

        if (!findStr) { showToast('Enter search text', 'error'); return; }

        var regex;
        if (useRegex) {
            var flags = caseSensitive ? 'g' : 'gi';
            regex = new RegExp(findStr, flags);
        } else {
            var escaped = findStr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            regex = new RegExp(escaped, caseSensitive ? 'g' : 'gi');
        }

        var matches = input.match(regex);
        var count = matches ? matches.length : 0;
        var output = input.replace(regex, replaceStr);

        document.getElementById('fr-output').value = output;
        document.getElementById('fr-count').classList.remove('hidden');
        document.getElementById('fr-count-val').textContent = count;
        showToast(count + ' replacement(s) made!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 7. LOREM IPSUM ---
var LOREM_WORDS = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt in culpa qui officia deserunt mollit anim id est laborum'.split(' ');

function generateLoremSentence() {
    var len = 8 + Math.floor(Math.random() * 15);
    var sentence = [];
    for (var i = 0; i < len; i++) {
        sentence.push(LOREM_WORDS[Math.floor(Math.random() * LOREM_WORDS.length)]);
    }
    var s = sentence.join(' ');
    return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

function generateLoremParagraph() {
    var count = 3 + Math.floor(Math.random() * 5);
    var paras = [];
    for (var i = 0; i < count; i++) {
        paras.push(generateLoremSentence());
    }
    return paras.join(' ');
}

function generateLorem() {
    try {
        var type = document.getElementById('lorem-type').value;
        var count = parseInt(document.getElementById('lorem-count').value);
        var result = '';

        switch (type) {
            case 'paragraphs':
                var paras = [];
                for (var i = 0; i < count; i++) paras.push(generateLoremParagraph());
                result = paras.join('\n\n');
                break;
            case 'sentences':
                var sents = [];
                for (var j = 0; j < count; j++) sents.push(generateLoremSentence());
                result = sents.join(' ');
                break;
            case 'words':
                var words = [];
                for (var k = 0; k < count; k++) words.push(LOREM_WORDS[k % LOREM_WORDS.length]);
                result = words.join(' ');
                break;
        }

        document.getElementById('lorem-output').value = result;
        showToast('Lorem ipsum generated!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadLorem() {
    try {
        var text = document.getElementById('lorem-output').value;
        if (!text) { showToast('Generate text first', 'error'); return; }
        var blob = new Blob([text], { type: 'text/plain' });
        downloadBlob(blob, 'lorem-ipsum.txt');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 8. MARKDOWN TO HTML ---
function convertMarkdown() {
    try {
        var md = document.getElementById('md-input').value;
        if (!md) { showToast('Enter markdown text', 'error'); return; }

        var html = md
            // Headers
            .replace(/^### (.+)$/gm, '<h3>$1</h3>')
            .replace(/^## (.+)$/gm, '<h2>$1</h2>')
            .replace(/^# (.+)$/gm, '<h1>$1</h1>')
            // Bold and Italic
            .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            // Strikethrough
            .replace(/~~(.+?)~~/g, '<del>$1</del>')
            // Inline Code
            .replace(/`(.+?)`/g, '<code>$1</code>')
            // Links
            .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank">$1</a>')
            // Images
            .replace(/!\[(.+?)\]\((.+?)\)/g, '<img src="$2" alt="$1">')
            // Blockquotes
            .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
            // Horizontal rules
            .replace(/^---$/gm, '<hr>')
            // Unordered lists
            .replace(/^\- (.+)$/gm, '<li>$1</li>')
            .replace(/^(\* )(.+)$/gm, '<li>$2</li>')
            // Line breaks
            .replace(/\n/g, '<br>');

        document.getElementById('md-preview').innerHTML = html;
        showToast('Markdown converted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function copyMarkdownHTML() {
    try {
        var html = document.getElementById('md-preview').innerHTML;
        navigator.clipboard.writeText(html).then(function() { showToast('HTML copied to clipboard!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 9. ESCAPE/UNESCAPE ---
function escapeText(mode) {
    try {
        var input = document.getElementById('esc-input').value;
        var output = '';
        if (mode === 'html-esc') {
            output = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        } else if (mode === 'html-unesc') {
            var t = document.createElement('textarea'); t.innerHTML = input; output = t.value;
        } else if (mode === 'js-esc') {
            output = input.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
        } else if (mode === 'js-unesc') {
            output = input.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t').replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\');
        } else if (mode === 'url-esc') {
            output = encodeURIComponent(input);
        } else if (mode === 'url-unesc') {
            output = decodeURIComponent(input);
        }
        document.getElementById('esc-output').value = output;
        showToast('Text processed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// --- 10. WHITESPACE TOOL ---
function removeWhitespace() {
    try {
        var input = document.getElementById('ws-input').value;
        var output = input;
        if (document.getElementById('ws-trim').checked) {
            var lines = output.split('\n');
            for (var i = 0; i < lines.length; i++) lines[i] = lines[i].trim();
            output = lines.join('\n');
        }
        if (document.getElementById('ws-collapse').checked) output = output.replace(/[^\S\n]+/g, ' ');
        if (document.getElementById('ws-nospaces').checked) output = output.replace(/ /g, '');
        if (document.getElementById('ws-notabs').checked) output = output.replace(/\t/g, '');
        if (document.getElementById('ws-noblank').checked) output = output.replace(/\n\s*\n/g, '\n');
        if (document.getElementById('ws-nolinebreaks').checked) output = output.replace(/\n/g, ' ');
        document.getElementById('ws-output').value = output;
        showToast('Whitespace processed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// --- 11. JSON FORMATTER ---
function formatJSON(indent) {
    try {
        var input = document.getElementById('json-input').value;
        if (!input.trim()) { showToast('Enter JSON data', 'error'); return; }
        var parsed = JSON.parse(input);
        var output = JSON.stringify(parsed, null, indent || 2);
        document.getElementById('json-output').value = output;
        showToast('JSON formatted!');
    } catch (e) { showToast('Invalid JSON: ' + e.message, 'error'); }
}

function minifyJSON() {
    try {
        var input = document.getElementById('json-input').value;
        if (!input.trim()) { showToast('Enter JSON data', 'error'); return; }
        var parsed = JSON.parse(input);
        document.getElementById('json-output').value = JSON.stringify(parsed);
        showToast('JSON minified!');
    } catch (e) { showToast('Invalid JSON: ' + e.message, 'error'); }
}

function validateJSON() {
    try {
        var input = document.getElementById('json-input').value;
        JSON.parse(input);
        document.getElementById('json-output').value = 'Valid JSON (' + new Blob([input]).size + ' bytes)';
        showToast('JSON is valid!');
    } catch (e) { showToast('Invalid JSON: ' + e.message, 'error'); }
}

function copyJSON() {
    try {
        var text = document.getElementById('json-output').value;
        navigator.clipboard.writeText(text).then(function() { showToast('JSON copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 12. BASE64 ENCODER/DECODER ---
function base64Action(mode) {
    try {
        var input = document.getElementById('b64-input').value;
        if (!input) { showToast('Enter text or Base64', 'error'); return; }
        var output = '';
        if (mode === 'encode') {
            output = btoa(unescape(encodeURIComponent(input)));
        } else {
            output = decodeURIComponent(escape(atob(input)));
        }
        document.getElementById('b64-output').value = output;
        showToast('Base64 ' + mode + 'd!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// --- 13. URL ENCODER/DECODER ---
function urlAction(mode) {
    try {
        var input = document.getElementById('url-input').value;
        if (!input) { showToast('Enter a URL or text', 'error'); return; }
        var output = '';
        if (mode === 'encode') output = encodeURIComponent(input);
        else if (mode === 'decode') output = decodeURIComponent(input);
        else if (mode === 'encodeComponent') output = encodeURI(input);
        else if (mode === 'decodeComponent') output = decodeURI(input);
        document.getElementById('url-output').value = output;
        showToast('URL processed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// --- 14. HASH GENERATOR ---
async function generateHashes() {
    try {
        var input = document.getElementById('hash-input').value;
        if (!input) { showToast('Enter text to hash', 'error'); return; }
        document.getElementById('hash-md5').textContent = md5(input);
        if (!window.crypto || !crypto.subtle) {
            ['hash-sha1', 'hash-sha256', 'hash-sha512'].forEach(function(id) {
                document.getElementById(id).textContent = 'Requires HTTPS or localhost';
            });
            showToast('SHA hashing requires HTTPS or localhost', 'error');
            return;
        }
        var bytes = new TextEncoder().encode(input);
        var algos = [['SHA-1', 'hash-sha1'], ['SHA-256', 'hash-sha256'], ['SHA-512', 'hash-sha512']];
        for (var i = 0; i < algos.length; i++) {
            var digest = await crypto.subtle.digest(algos[i][0], bytes);
            document.getElementById(algos[i][1]).textContent =
                Array.from(new Uint8Array(digest)).map(function(b) { return b.toString(16).padStart(2, '0'); }).join('');
        }
        showToast('Hashes generated!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function copyHash(id) {
    try {
        var text = document.getElementById(id).textContent;
        navigator.clipboard.writeText(text).then(function() { showToast('Hash copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// Simple MD5 implementation
function md5(string) {
    function rotateLeft(val, shift) { return (val << shift) | (val >>> (32 - shift)); }
    function addUnsigned(x, y) {
        var x8 = (x & 0x80000000), y8 = (y & 0x80000000);
        var x4 = (x & 0x40000000), y4 = (y & 0x40000000);
        var result = (x & 0x3FFFFFFF) + (y & 0x3FFFFFFF);
        if (x4 & y4) return (result ^ 0x80000000 ^ x8 ^ y8);
        if (x4 | y4) return (result & 0x40000000) ? (result ^ 0xC0000000 ^ x8 ^ y8) : (result ^ 0x40000000 ^ x8 ^ y8);
        return (result ^ x8 ^ y8);
    }
    function f(x, y, z) { return (x & y) | ((~x) & z); }
    function g(x, y, z) { return (x & z) | (y & (~z)); }
    function h(x, y, z) { return (x ^ y ^ z); }
    function ii(x, y, z) { return (y ^ (x | (~z))); }
    function transform(fn, a, b, c, d, x, s, ac) {
        a = addUnsigned(a, addUnsigned(addUnsigned(fn(b, c, d), x), ac));
        return addUnsigned(rotateLeft(a, s), b);
    }
    function utf8Encode(str) {
        str = str.replace(/\r\n/g, '\n');
        var output = '';
        for (var n = 0; n < str.length; n++) {
            var c = str.charCodeAt(n);
            if (c < 128) output += String.fromCharCode(c);
            else if (c > 127 && c < 2048) {
                output += String.fromCharCode((c >> 6) | 192);
                output += String.fromCharCode((c & 63) | 128);
            } else {
                output += String.fromCharCode((c >> 12) | 224);
                output += String.fromCharCode(((c >> 6) & 63) | 128);
                output += String.fromCharCode((c & 63) | 128);
            }
        }
        return output;
    }
    function wordToHex(val) {
        var result = '', temp = '', byte;
        for (var i = 0; i <= 3; i++) {
            byte = (val >>> (i * 8)) & 255;
            temp = '0' + byte.toString(16);
            result += temp.substr(temp.length - 2, 2);
        }
        return result;
    }

    string = utf8Encode(string);
    var x = [], k, AA, BB, CC, DD, a, b, c, d;
    var S11 = 7, S12 = 12, S13 = 17, S14 = 22;
    var S21 = 5, S22 = 9, S23 = 14, S24 = 20;
    var S31 = 4, S32 = 11, S33 = 16, S34 = 23;
    var S41 = 6, S42 = 10, S43 = 15, S44 = 21;

    string = unescape(encodeURIComponent(string));
    var len = string.length;
    var wordCount = (((len + 8) >>> 6) + 1) * 16;
    for (k = 0; k < wordCount; k++) x[k] = 0;
    for (k = 0; k < len; k++) x[k >>> 2] |= (string.charCodeAt(k)) << ((k % 4) * 8);
    x[k >>> 2] |= 0x80 << ((k % 4) * 8);
    if (k > 55) { x[wordCount - 2] = len << 3; x[wordCount - 1] = len >>> 29; }
    else x[14] = len << 3;

    a = 0x67452301; b = 0xEFCDAB89; c = 0x98BADCFE; d = 0x10325476;

    for (k = 0; k < wordCount; k += 16) {
        AA = a; BB = b; CC = c; DD = d;
        a = transform(f, a, b, c, d, x[k], S11, 0xD76AA478);
        d = transform(f, d, a, b, c, x[k+1], S12, 0xE8C7B756);
        c = transform(f, c, d, a, b, x[k+2], S13, 0x242070DB);
        b = transform(f, b, c, d, a, x[k+3], S14, 0xC1BDCEEE);
        a = transform(f, a, b, c, d, x[k+4], S11, 0xF57C0FAF);
        d = transform(f, d, a, b, c, x[k+5], S12, 0x4787C62A);
        c = transform(f, c, d, a, b, x[k+6], S13, 0xA8304613);
        b = transform(f, b, c, d, a, x[k+7], S14, 0xFD469501);
        a = transform(f, a, b, c, d, x[k+8], S11, 0x698098D8);
        d = transform(f, d, a, b, c, x[k+9], S12, 0x8B44F7AF);
        c = transform(f, c, d, a, b, x[k+10], S13, 0xFFFF5BB1);
        b = transform(f, b, c, d, a, x[k+11], S14, 0x895CD7BE);
        a = transform(f, a, b, c, d, x[k+12], S11, 0x6B901122);
        d = transform(f, d, a, b, c, x[k+13], S12, 0xFD987193);
        c = transform(f, c, d, a, b, x[k+14], S13, 0xA679438E);
        b = transform(f, b, c, d, a, x[k+15], S14, 0x49B40821);
        a = transform(g, a, b, c, d, x[k+1], S21, 0xF61E2562);
        d = transform(g, d, a, b, c, x[k+6], S22, 0xC040B340);
        c = transform(g, c, d, a, b, x[k+11], S23, 0x265E5A51);
        b = transform(g, b, c, d, a, x[k], S24, 0xE9B6C7AA);
        a = transform(g, a, b, c, d, x[k+5], S21, 0xD62F105D);
        d = transform(g, d, a, b, c, x[k+10], S22, 0x02441453);
        c = transform(g, c, d, a, b, x[k+15], S23, 0xD8A1E681);
        b = transform(g, b, c, d, a, x[k+4], S24, 0xE7D3FBC8);
        a = transform(g, a, b, c, d, x[k+9], S21, 0x21E1CDE6);
        d = transform(g, d, a, b, c, x[k+14], S22, 0xC33707D6);
        c = transform(g, c, d, a, b, x[k+3], S23, 0xF4D50D87);
        b = transform(g, b, c, d, a, x[k+8], S24, 0x455A14ED);
        a = transform(g, a, b, c, d, x[k+13], S21, 0xA9E3E905);
        d = transform(g, d, a, b, c, x[k+2], S22, 0xFCEFA3F8);
        c = transform(g, c, d, a, b, x[k+7], S23, 0x676F02D9);
        b = transform(g, b, c, d, a, x[k+12], S24, 0x8D2A4C8A);
        a = transform(h, a, b, c, d, x[k+5], S31, 0xFFFA3942);
        d = transform(h, d, a, b, c, x[k+8], S32, 0x8771F681);
        c = transform(h, c, d, a, b, x[k+11], S33, 0x6D9D6122);
        b = transform(h, b, c, d, a, x[k+14], S34, 0xFDE5380C);
        a = transform(h, a, b, c, d, x[k+1], S31, 0xA4BEEA44);
        d = transform(h, d, a, b, c, x[k+4], S32, 0x4BDECFA9);
        c = transform(h, c, d, a, b, x[k+7], S33, 0xF6BB4B60);
        b = transform(h, b, c, d, a, x[k+10], S34, 0xBEBFBC70);
        a = transform(h, a, b, c, d, x[k+13], S31, 0x289B7EC6);
        d = transform(h, d, a, b, c, x[k], S32, 0xEAA127FA);
        c = transform(h, c, d, a, b, x[k+3], S33, 0xD4EF3085);
        b = transform(h, b, c, d, a, x[k+6], S34, 0x04881D05);
        a = transform(h, a, b, c, d, x[k+9], S31, 0xD9D4D039);
        d = transform(h, d, a, b, c, x[k+12], S32, 0xE6DB99E5);
        c = transform(h, c, d, a, b, x[k+15], S33, 0x1FA27CF8);
        b = transform(h, b, c, d, a, x[k+2], S34, 0xC4AC5665);
        a = transform(ii, a, b, c, d, x[k], S41, 0xF4292244);
        d = transform(ii, d, a, b, c, x[k+7], S42, 0x432AFF97);
        c = transform(ii, c, d, a, b, x[k+14], S43, 0xAB9423A7);
        b = transform(ii, b, c, d, a, x[k+5], S44, 0xFC93A039);
        a = transform(ii, a, b, c, d, x[k+12], S41, 0x655B59C3);
        d = transform(ii, d, a, b, c, x[k+3], S42, 0x8F0CCC92);
        c = transform(ii, c, d, a, b, x[k+10], S43, 0xFFEFF47D);
        b = transform(ii, b, c, d, a, x[k+1], S44, 0x85845DD1);
        a = transform(ii, a, b, c, d, x[k+8], S41, 0x6FA87E4F);
        d = transform(ii, d, a, b, c, x[k+15], S42, 0xFE2CE6E0);
        c = transform(ii, c, d, a, b, x[k+6], S43, 0xA3014314);
        b = transform(ii, b, c, d, a, x[k+13], S44, 0x4E0811A1);
        a = transform(ii, a, b, c, d, x[k+4], S41, 0xF7537E82);
        d = transform(ii, d, a, b, c, x[k+11], S42, 0xBD3AF235);
        c = transform(ii, c, d, a, b, x[k+2], S43, 0x2AD7D2BB);
        b = transform(ii, b, c, d, a, x[k+9], S44, 0xEB86D391);
        a = addUnsigned(a, AA); b = addUnsigned(b, BB);
        c = addUnsigned(c, CC); d = addUnsigned(d, DD);
    }
    return wordToHex(a) + wordToHex(b) + wordToHex(c) + wordToHex(d);
}

// Simple SHA-1
function sha1(str) {
    function rotateLeft(n, s) { return (n << s) | (n >>> (32 - s)); }
    function toHex(n) {
        var hex = '';
        for (var i = 7; i >= 0; i--) hex += ((n >> (i * 4)) & 0xf).toString(16);
        return hex;
    }

    var msg = unescape(encodeURIComponent(str));
    var len = msg.length;
    var wordLen = (((len + 8) >> 6) + 1) * 16;
    var words = new Array(wordLen);
    for (var i = 0; i < wordLen; i++) words[i] = 0;
    for (i = 0; i < len; i++) words[i >> 2] |= msg.charCodeAt(i) << (24 - (i % 4) * 8);
    words[i >> 2] |= 0x80 << (24 - (i % 4) * 8);
    words[wordLen - 2] = len << 3;

    var h0 = 0x67452301, h1 = 0xEFCDAB89, h2 = 0x98BADCFE, h3 = 0x10325476, h4 = 0xC3D2E1F0;

    for (i = 0; i < wordLen; i += 16) {
        var a = h0, b = h1, c = h2, d = h3, e = h4;
        for (var j = 0; j < 80; j++) {
            var f, k;
            if (j < 20) { f = (b & c) | ((~b) & d); k = 0x5A827999; }
            else if (j < 40) { f = b ^ c ^ d; k = 0x6ED9EBA1; }
            else if (j < 60) { f = (b & c) | (b & d) | (c & d); k = 0x8F1BBCDC; }
            else { f = b ^ c ^ d; k = 0xCA62C1D6; }
            var temp = (rotateLeft(a, 5) + f + e + k + words[i + j]) & 0xFFFFFFFF;
            e = d; d = c; c = rotateLeft(b, 30); b = a; a = temp;
        }
        h0 = (h0 + a) & 0xFFFFFFFF; h1 = (h1 + b) & 0xFFFFFFFF;
        h2 = (h2 + c) & 0xFFFFFFFF; h3 = (h3 + d) & 0xFFFFFFFF;
        h4 = (h4 + e) & 0xFFFFFFFF;
    }
    return toHex(h0) + toHex(h1) + toHex(h2) + toHex(h3) + toHex(h4);
}

// Simple SHA-256
function sha256(str) {
    function rightRotate(val, amount) { return (val >>> amount) | (val << (32 - amount)); }

    var msg = unescape(encodeURIComponent(str));
    var len = msg.length;
    var bitLen = len * 8;
    var numWords = (((len + 8) >> 6) + 1) * 16;
    var words = new Array(numWords).fill(0);
    for (var i = 0; i < len; i++) words[i >> 2] |= msg.charCodeAt(i) << (24 - (i % 4) * 8);
    words[len >> 2] |= 0x80 << (24 - (len % 4) * 8);
    words[numWords - 1] = bitLen;

    var k = [
        0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
        0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
        0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
        0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
        0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
        0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
        0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
        0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];

    var h0=0x6a09e667, h1=0xbb67ae85, h2=0x3c6ef372, h3=0xa54ff53a,
        h4=0x510e527f, h5=0x9b05688c, h6=0x1f83d9ab, h7=0x5be0cd19;

    for (i = 0; i < numWords; i += 16) {
        var w = new Array(64);
        for (j = 0; j < 16; j++) w[j] = words[i + j];
        for (j = 16; j < 64; j++) {
            var s0 = rightRotate(w[j-15],7) ^ rightRotate(w[j-15],18) ^ (w[j-15]>>>3);
            var s1 = rightRotate(w[j-2],17) ^ rightRotate(w[j-2],19) ^ (w[j-2]>>>10);
            w[j] = (w[j-16] + s0 + w[j-7] + s1) & 0xFFFFFFFF;
        }

        var a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
        for (j = 0; j < 64; j++) {
            var S1 = rightRotate(e,6) ^ rightRotate(e,11) ^ rightRotate(e,25);
            var ch = (e&f) ^ ((~e)&g);
            var temp1 = (h + S1 + ch + k[j] + w[j]) & 0xFFFFFFFF;
            var S0 = rightRotate(a,2) ^ rightRotate(a,13) ^ rightRotate(a,22);
            var maj = (a&b) ^ (a&c) ^ (b&c);
            var temp2 = (S0 + maj) & 0xFFFFFFFF;
            h=g; g=f; f=e; e=(d+temp1)&0xFFFFFFFF;
            d=c; c=b; b=a; a=(temp1+temp2)&0xFFFFFFFF;
        }
        h0=(h0+a)&0xFFFFFFFF; h1=(h1+b)&0xFFFFFFFF;
        h2=(h2+c)&0xFFFFFFFF; h3=(h3+d)&0xFFFFFFFF;
        h4=(h4+e)&0xFFFFFFFF; h5=(h5+f)&0xFFFFFFFF;
        h6=(h6+g)&0xFFFFFFFF; h7=(h7+h)&0xFFFFFFFF;
    }
    return [h0,h1,h2,h3,h4,h5,h6,h7].map(function(v){return v.toString(16).padStart(8,'0');}).join('');
}

// --- 15. REGEX TESTER ---
function testRegex() {
    try {
        var pattern = document.getElementById('regex-pattern').value;
        var input = document.getElementById('regex-input').value;
        var flags = document.getElementById('regex-flags').value;

        if (!pattern) { showToast('Enter a regex pattern', 'error'); return; }

        var regex = new RegExp(pattern, flags);
        var matches = input.match(regex);
        var outputEl = document.getElementById('regex-output');
        var countEl = document.getElementById('regex-count');

        if (matches) {
            countEl.textContent = matches.length + ' match(es) found';
            var html = '';
            for (var i = 0; i < matches.length; i++) {
                html += '<div class="regex-match"><span class="match-index">#' + (i + 1) + '</span> ' + escapeHTML(matches[i]) + '</div>';
            }
            outputEl.innerHTML = html;
        } else {
            countEl.textContent = 'No matches found';
            outputEl.innerHTML = '<p style="color: var(--text-muted);">No matches</p>';
        }
    } catch (e) {
        document.getElementById('regex-count').textContent = 'Invalid regex: ' + e.message;
        document.getElementById('regex-output').innerHTML = '';
    }
}

// --- 16. COLOR PICKER ---
function updateColorPicker() {
    try {
        var hex = document.getElementById('cp-color').value;
        document.getElementById('cp-hex-input').value = hex;
        var r = parseInt(hex.slice(1, 3), 16);
        var g = parseInt(hex.slice(3, 5), 16);
        var b = parseInt(hex.slice(5, 7), 16);
        document.getElementById('cp-hex').textContent = hex;
        document.getElementById('cp-rgb').textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')';
        document.getElementById('cp-hsl').textContent = rgbToHsl(r, g, b);
        document.getElementById('cp-rgba').textContent = 'rgba(' + r + ', ' + g + ', ' + b + ', 1)';
        document.getElementById('cp-swatch').style.background = hex;
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function updateColorFromHex() {
    try {
        var hex = document.getElementById('cp-hex-input').value.trim();
        if (!hex.startsWith('#')) hex = '#' + hex;
        if (/^#[0-9a-f]{6}$/i.test(hex)) {
            document.getElementById('cp-color').value = hex;
            var r = parseInt(hex.slice(1, 3), 16);
            var g = parseInt(hex.slice(3, 5), 16);
            var b = parseInt(hex.slice(5, 7), 16);
            document.getElementById('cp-hex').textContent = hex;
            document.getElementById('cp-rgb').textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')';
            document.getElementById('cp-hsl').textContent = rgbToHsl(r, g, b);
            document.getElementById('cp-rgba').textContent = 'rgba(' + r + ', ' + g + ', ' + b + ', 1)';
            document.getElementById('cp-swatch').style.background = hex;
        }
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function copyColorValue(type) {
    try {
        var text = document.getElementById('cp-' + type).textContent;
        navigator.clipboard.writeText(text).then(function() { showToast(type.toUpperCase() + ' copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h, s, l = (max + min) / 2;

    if (max === min) { h = s = 0; }
    else {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }
    return 'hsl(' + Math.round(h * 360) + ', ' + Math.round(s * 100) + '%, ' + Math.round(l * 100) + '%)';
}

// --- 17. UUID GENERATOR ---
function generateUUIDs() {
    try {
        var count = parseInt(document.getElementById('uuid-count').value) || 5;
        var format = document.getElementById('uuid-format').value;
        var uuids = [];
        for (var i = 0; i < count; i++) {
            var uuid = generateUUIDv4();
            if (format === 'nodashes') uuid = uuid.replace(/-/g, '');
            else if (format === 'upper') uuid = uuid.toUpperCase();
            uuids.push(uuid);
        }
        document.getElementById('uuid-output').value = uuids.join('\n');
        showToast(count + ' UUID(s) generated!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function generateUUIDv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0;
        var v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

function generateUUIDv1() {
    var now = Date.now();
    var timeHex = now.toString(16).padStart(12, '0');
    var timeLow = timeHex.slice(0, 8);
    var timeMid = timeHex.slice(8, 12);
    var timeHi = timeHex.slice(4, 8);
    var clockSeq = ((Math.random() * 16384) | 0).toString(16).padStart(4, '0');
    clockSeq = clockSeq.slice(0, 2) + ((parseInt(clockSeq.slice(2, 4), 16) & 0x3f) | 0x80).toString(16);
    var node = (Math.random() * 0xffffffffffff | 0).toString(16).padStart(12, '0');
    return timeLow + '-' + timeMid + '-1' + timeHi.slice(0, 3) + '-' + clockSeq + '-' + node;
}

function copyUUID() {
    try {
        var text = document.getElementById('uuid-output').value;
        navigator.clipboard.writeText(text).then(function() { showToast('UUIDs copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadUUID() {
    try {
        var text = document.getElementById('uuid-output').value;
        if (!text) { showToast('Generate UUIDs first', 'error'); return; }
        var blob = new Blob([text], { type: 'text/plain' });
        downloadBlob(blob, 'uuids.txt');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 18. TIMESTAMP CONVERTER ---
function updateTimestampInfo() {
    try {
        var now = Math.floor(Date.now() / 1000);
        document.getElementById('ts-current').textContent = now + ' (' + new Date().toISOString() + ')';
    } catch (e) {}
}

function unixToHuman() {
    try {
        var input = document.getElementById('ts-unix').value.trim();
        if (!input) { showToast('Enter a Unix timestamp', 'error'); return; }
        var ts = parseInt(input);
        if (isNaN(ts)) { showToast('Invalid timestamp', 'error'); return; }
        if (input.length <= 10) ts *= 1000;
        var date = new Date(ts);
        var pad = function(n) { return String(n).padStart(2, '0'); };
        document.getElementById('ts-human').value =
            date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
            'T' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
        document.getElementById('ts-r-sec').textContent = Math.floor(date.getTime() / 1000);
        document.getElementById('ts-r-ms').textContent = date.getTime();
        document.getElementById('ts-r-iso').textContent = date.toISOString();
        document.getElementById('ts-r-utc').textContent = date.toUTCString();
        document.getElementById('ts-r-local').textContent = date.toLocaleString();
        var diff = Date.now() - date.getTime();
        var abs = Math.abs(diff);
        var rel = abs < 60000 ? Math.round(abs/1000) + 's' : abs < 3600000 ? Math.round(abs/60000) + 'm' : abs < 86400000 ? Math.round(abs/3600000) + 'h' : Math.round(abs/86400000) + 'd';
        document.getElementById('ts-r-relative').textContent = (diff > 0 ? rel + ' ago' : 'in ' + rel);
        document.getElementById('ts-results').classList.remove('hidden');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function humanToUnix() {
    try {
        var input = document.getElementById('ts-human').value;
        if (!input) { showToast('Select a date/time', 'error'); return; }
        var date = new Date(input);
        if (isNaN(date.getTime())) { showToast('Invalid date', 'error'); return; }
        document.getElementById('ts-unix').value = Math.floor(date.getTime() / 1000);
        document.getElementById('ts-r-sec').textContent = Math.floor(date.getTime() / 1000);
        document.getElementById('ts-r-ms').textContent = date.getTime();
        document.getElementById('ts-r-iso').textContent = date.toISOString();
        document.getElementById('ts-r-utc').textContent = date.toUTCString();
        document.getElementById('ts-r-local').textContent = date.toLocaleString();
        var diff = Date.now() - date.getTime();
        var abs = Math.abs(diff);
        var rel = abs < 60000 ? Math.round(abs/1000) + 's' : abs < 3600000 ? Math.round(abs/60000) + 'm' : abs < 86400000 ? Math.round(abs/3600000) + 'h' : Math.round(abs/86400000) + 'd';
        document.getElementById('ts-r-relative').textContent = (diff > 0 ? rel + ' ago' : 'in ' + rel);
        document.getElementById('ts-results').classList.remove('hidden');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// --- 19. JWT DECODER ---
function decodeJWT() {
    try {
        var token = document.getElementById('jwt-input').value.trim();
        if (!token) { showToast('Enter a JWT token', 'error'); return; }

        var parts = token.split('.');
        if (parts.length !== 3) { showToast('Invalid JWT: must have 3 parts', 'error'); return; }

        function decodeBase64Url(part) {
            var b64 = part.replace(/-/g, '+').replace(/_/g, '/');
            b64 += '='.repeat((4 - b64.length % 4) % 4);
            var raw = atob(b64);
            return new TextDecoder().decode(Uint8Array.from(raw, function(c) { return c.charCodeAt(0); }));
        }
        var header = JSON.parse(decodeBase64Url(parts[0]));
        var payload = JSON.parse(decodeBase64Url(parts[1]));

        document.getElementById('jwt-header-pre').textContent = JSON.stringify(header, null, 2);
        document.getElementById('jwt-payload-pre').textContent = JSON.stringify(payload, null, 2);
        document.getElementById('jwt-sig-pre').textContent = parts[2];

        if (payload.exp) {
            var expDate = new Date(payload.exp * 1000);
            document.getElementById('jwt-expiry').classList.remove('hidden');
            document.getElementById('jwt-expiry-val').textContent = expDate.toLocaleString();
        }

        document.getElementById('jwt-result').classList.remove('hidden');
        showToast('JWT decoded!');
    } catch (e) {
        showToast('Invalid JWT: ' + e.message, 'error');
    }
}

function copyJWTSection(section) {
    try {
        var text = document.getElementById('jwt-' + section).textContent;
        navigator.clipboard.writeText(text).then(function() { showToast(section + ' copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// --- 20. HTML ENTITY ENCODER/DECODER ---
function htmlEntityAction(mode) {
    try {
        var input = document.getElementById('he-input').value;
        var output = '';
        if (mode === 'named') {
            output = input.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        } else if (mode === 'numeric') {
            output = '';
            for (var i = 0; i < input.length; i++) output += '&#' + input.charCodeAt(i) + ';';
        } else if (mode === 'decode') {
            var t = document.createElement('textarea'); t.innerHTML = input; output = t.value;
        }
        document.getElementById('he-output').value = output;
        showToast('HTML entities processed!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// ================================================================
// IMAGE WATERMARK
// ================================================================
var _imgWatermarkImg = null;

function setupImgWatermark() {
    var inp = document.getElementById('imgwatermark-input');
    inp.onchange = function(e) {
        var file = e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
            var img = new Image();
            img.onload = function() {
                _imgWatermarkImg = img;
                document.getElementById('imgwatermark-preview').innerHTML = '';
                var preview = document.createElement('img');
                preview.src = ev.target.result;
                preview.style.cssText = 'max-width:100%;max-height:350px;border-radius:var(--radius-sm)';
                document.getElementById('imgwatermark-preview').appendChild(preview);
                document.getElementById('imgwatermark-options').classList.remove('hidden');
                document.getElementById('imgwatermark-btn').disabled = false;
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    };
    setupDragDrop('imgwatermark-upload', function(files) {
        if (files[0]) { inp.files = files; inp.dispatchEvent(new Event('change')); }
    });
}

function executeImgWatermark() {
    if (!_imgWatermarkImg) return;
    try {
    var text = document.getElementById('imgwatermark-text').value || 'WATERMARK';
    var fontSize = parseInt(document.getElementById('imgwatermark-size').value) || 48;
    var color = document.getElementById('imgwatermark-color').value;
    var opacity = parseInt(document.getElementById('imgwatermark-opacity').value) / 100;
    var pos = document.getElementById('imgwatermark-pos').value;
    var rotation = parseFloat(document.getElementById('imgwatermark-rotation').value) || 0;
    var canvas = document.createElement('canvas');
    canvas.width = _imgWatermarkImg.naturalWidth;
    canvas.height = _imgWatermarkImg.naturalHeight;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(_imgWatermarkImg, 0, 0);
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = Math.max(1, fontSize / 16);
    ctx.font = 'bold ' + fontSize + 'px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (pos === 'tile') {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(rotation * Math.PI / 180);
        var metrics = ctx.measureText(text);
        var tw = metrics.width + 60;
        var th = fontSize * 2;
        for (var y = -canvas.height; y < canvas.height * 2; y += th) {
            for (var x = -canvas.width; x < canvas.width * 2; x += tw) {
                ctx.strokeText(text, x, y);
                ctx.fillText(text, x, y);
            }
        }
    } else {
        var pad = fontSize;
        var cx, cy;
        if (pos === 'top-left') { cx = pad + fontSize; cy = pad + fontSize; }
        else if (pos === 'top-right') { cx = canvas.width - pad - fontSize; cy = pad + fontSize; }
        else if (pos === 'bottom-left') { cx = pad + fontSize; cy = canvas.height - pad - fontSize; }
        else if (pos === 'bottom-right') { cx = canvas.width - pad - fontSize; cy = canvas.height - pad - fontSize; }
        else { cx = canvas.width / 2; cy = canvas.height / 2; }
        ctx.translate(cx, cy);
        ctx.rotate(rotation * Math.PI / 180);
        ctx.strokeText(text, 0, 0);
        ctx.fillText(text, 0, 0);
    }
    ctx.restore();
    canvas.toBlob(function(blob) {
        downloadBlob(blob, 'watermarked.png');
        showToast('Watermark applied!');
    }, 'image/png');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// ================================================================
// MEME GENERATOR
// ================================================================
var _memeImg = null;

function setupMemeGenerator() {
    var inp = document.getElementById('memegenerator-input');
    inp.onchange = function(e) {
        var file = e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function(ev) {
            var img = new Image();
            img.onload = function() {
                _memeImg = img;
                document.getElementById('memegenerator-preview').innerHTML = '';
                var preview = document.createElement('img');
                preview.src = ev.target.result;
                preview.style.cssText = 'max-width:100%;max-height:350px;border-radius:var(--radius-sm)';
                document.getElementById('memegenerator-preview').appendChild(preview);
                document.getElementById('memegenerator-options').classList.remove('hidden');
                document.getElementById('meme-btn').disabled = false;
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    };
    setupDragDrop('memegenerator-upload', function(files) {
        if (files[0]) { inp.files = files; inp.dispatchEvent(new Event('change')); }
    });
}

function drawMemeText(ctx, text, canvasW, y, fontSize, color, outlineColor, outlineW) {
    if (!text) return;
    ctx.save();
    ctx.font = 'bold ' + fontSize + 'px Impact, Arial Black, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.lineWidth = outlineW;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = outlineColor;
    ctx.strokeText(text, canvasW / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, canvasW / 2, y);
    ctx.restore();
}

function executeMeme() {
    if (!_memeImg) return;
    try {
    var topText = document.getElementById('meme-top').value;
    var bottomText = document.getElementById('meme-bottom').value;
    var fontSize = parseInt(document.getElementById('meme-fontsize').value) || 42;
    var fontColor = document.getElementById('meme-color').value;
    var outlineColor = document.getElementById('meme-outline').value;
    var outlineW = parseInt(document.getElementById('meme-outlinew').value) || 3;
    var canvas = document.createElement('canvas');
    canvas.width = _memeImg.naturalWidth;
    canvas.height = _memeImg.naturalHeight;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(_memeImg, 0, 0);
    if (topText) drawMemeText(ctx, topText.toUpperCase(), canvas.width, fontSize * 0.3, fontSize, fontColor, outlineColor, outlineW);
    if (bottomText) drawMemeText(ctx, bottomText.toUpperCase(), canvas.width, canvas.height - fontSize * 1.3, fontSize, fontColor, outlineColor, outlineW);
    canvas.toBlob(function(blob) {
        downloadBlob(blob, 'meme.png');
        showToast('Meme generated!');
    }, 'image/png');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

// ================================================================
// PASSWORD STRENGTH CHECKER
// ================================================================
function togglePwVis() {
    var inp = document.getElementById('pwcheck-input');
    inp.type = inp.type === 'password' ? 'text' : 'password';
}

function setupPasswordChecker() {
    var inp = document.getElementById('pwcheck-input');
    inp.addEventListener('input', function() {
        var pw = inp.value;
        if (!pw) {
            document.getElementById('pwcheck-result').classList.add('hidden');
            return;
        }
        var analysis = analyzePassword(pw);
        document.getElementById('pwcheck-result').classList.remove('hidden');
        var meter = document.getElementById('pwcheck-meter');
        var label = document.getElementById('pwcheck-label');
        var details = document.getElementById('pwcheck-details');
        meter.style.width = analysis.score + '%';
        meter.style.background = analysis.color;
        label.textContent = analysis.label;
        label.style.color = analysis.color;
        details.innerHTML = '<div class="info-row"><span>Entropy:</span><strong>' + analysis.entropy.toFixed(1) + ' bits</strong></div>' +
            '<div class="info-row"><span>Length:</span><strong>' + pw.length + ' characters</strong></div>' +
            '<div class="info-row"><span>Charset Size:</span><strong>' + analysis.charsetSize + '</strong></div>' +
            '<div class="info-row"><span>Char Types:</span><strong>' + analysis.types.join(', ') + '</strong></div>' +
            '<div class="info-row"><span>Est. Crack Time:</span><strong>' + analysis.crackTime + '</strong></div>';
    });
}

function analyzePassword(pw) {
    var charsetSize = 0;
    var types = [];
    if (/[a-z]/.test(pw)) { charsetSize += 26; types.push('lowercase'); }
    if (/[A-Z]/.test(pw)) { charsetSize += 26; types.push('uppercase'); }
    if (/[0-9]/.test(pw)) { charsetSize += 10; types.push('digits'); }
    if (/[^a-zA-Z0-9]/.test(pw)) { charsetSize += 33; types.push('symbols'); }
    if (charsetSize === 0) charsetSize = 26;
    var entropy = pw.length * Math.log2(charsetSize);
    var score = Math.min(100, Math.round(entropy / 1.5));
    var label, color;
    if (entropy < 28) { label = 'Very Weak'; color = '#ef4444'; score = Math.max(5, score); }
    else if (entropy < 36) { label = 'Weak'; color = '#f97316'; }
    else if (entropy < 60) { label = 'Fair'; color = '#eab308'; }
    else if (entropy < 80) { label = 'Strong'; color = '#22c55e'; }
    else { label = 'Very Strong'; color = '#10b981'; }
    var guessesPerSec = 1e10;
    var totalCombinations = Math.pow(charsetSize, pw.length);
    var seconds = totalCombinations / guessesPerSec / 2;
    var crackTime;
    if (seconds < 1) crackTime = 'Instant';
    else if (seconds < 60) crackTime = Math.round(seconds) + ' seconds';
    else if (seconds < 3600) crackTime = Math.round(seconds / 60) + ' minutes';
    else if (seconds < 86400) crackTime = Math.round(seconds / 3600) + ' hours';
    else if (seconds < 31536000) crackTime = Math.round(seconds / 86400) + ' days';
    else if (seconds < 31536000 * 1000) crackTime = Math.round(seconds / 31536000) + ' years';
    else if (seconds < 31536000 * 1e6) crackTime = Math.round(seconds / 31536000 / 1000) + 'K years';
    else if (seconds < 31536000 * 1e9) crackTime = Math.round(seconds / 31536000 / 1e6) + 'M years';
    else crackTime = 'Billions+ years';
    return { entropy: entropy, charsetSize: charsetSize, types: types, score: score, label: label, color: color, crackTime: crackTime };
}

// ================================================================
// SECURE NOTES (AES-256-GCM ENCRYPT/DECRYPT)
// ================================================================
async function secureNotesAction(mode) {
    var input = document.getElementById('securenotes-input').value.trim();
    var password = document.getElementById('securenotes-pw').value;
    var output = document.getElementById('securenotes-output');
    if (!input || !password) { showToast('Enter both text and password', 'error'); return; }
    try {
        if (mode === 'encrypt') {
            var enc = await secureNotesEncrypt(input, password);
            output.value = enc;
            showToast('Encrypted!');
        } else {
            var dec = await secureNotesDecrypt(input, password);
            output.value = dec;
            showToast('Decrypted!');
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

async function secureNotesEncrypt(plaintext, password) {
    var enc = new TextEncoder();
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    var ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, enc.encode(plaintext));
    var combined = new Uint8Array(salt.length + iv.length + ciphertext.byteLength);
    combined.set(salt, 0);
    combined.set(iv, salt.length);
    combined.set(new Uint8Array(ciphertext), salt.length + iv.length);
    return btoa(String.fromCharCode.apply(null, combined));
}

async function secureNotesDecrypt(base64Data, password) {
    var raw = Uint8Array.from(atob(base64Data), function(c) { return c.charCodeAt(0); });
    var salt = raw.slice(0, 16);
    var iv = raw.slice(16, 28);
    var ciphertext = raw.slice(28);
    var enc = new TextEncoder();
    var keyMaterial = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    var key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    var decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ciphertext);
    return new TextDecoder().decode(decrypted);
}



// ================================================================
// NEW TOOLS WAVE 1 (PDF Extract Pages, PDF Compress, Image Compare, etc.)
// ================================================================
// 
// NEW TOOLS WAVE 1  Drop-in JavaScript
// 

//  PDF: EXTRACT PAGES 
var pdfExtractPagesFile = null;
var pdfExtractPagesTotal = 0;

setupDragDrop('pdfextractpages-upload', files => { if (files[0]) loadPDFExtractPagesFile(files[0]); });
document.getElementById('pdfextractpages-input').addEventListener('change', e => { if (e.target.files[0]) loadPDFExtractPagesFile(e.target.files[0]); });

async function loadPDFExtractPagesFile(file) {
    pdfExtractPagesFile = file;
    var bytes = await file.arrayBuffer();
    var count = await renderPDFThumbnails(bytes, 'pdfextractpages-preview');
    pdfExtractPagesTotal = count;
    document.getElementById('pdfextractpages-options').classList.remove('hidden');
    document.getElementById('pdfextractpages-btn').disabled = false;
}

async function executePDFExtractPages() {
    if (!pdfExtractPagesFile) return;
    var ranges = document.getElementById('pdfextractpages-ranges').value.trim();
    if (!ranges) { showToast('Enter page ranges', 'error'); return; }
    showLoading();
    try {
        var srcBytes = await pdfExtractPagesFile.arrayBuffer();
        var srcDoc = await pdfjsLib.getDocument({ data: srcBytes }).promise;
        var pages = parsePageRanges(ranges, srcDoc.numPages);
        if (pages.length === 0) { showToast('No valid pages found', 'error'); hideLoading(); return; }
        var srcPdf = await PDFDocument.load(srcBytes);
        var newPdf = await PDFDocument.create();
        var copied = await newPdf.copyPages(srcPdf, pages.map(function(p) { return p - 1; }));
        copied.forEach(function(page) { newPdf.addPage(page); });
        var pdfBytes = await newPdf.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'extracted.pdf');
        showToast(pages.length + ' page(s) extracted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  PDF: COMPRESS PAGES (downscale embedded images) 
var pdfCompressPagesFile = null;

setupDragDrop('pdfcompresspages-upload', files => { if (files[0]) loadPDFCompressPagesFile(files[0]); });
document.getElementById('pdfcompresspages-input').addEventListener('change', e => { if (e.target.files[0]) loadPDFCompressPagesFile(e.target.files[0]); });

document.getElementById('pdfcompresspages-quality').addEventListener('input', function(e) {
    document.getElementById('pdfcompresspages-quality-val').textContent = e.target.value;
});
document.getElementById('pdfcompresspages-scale').addEventListener('input', function(e) {
    document.getElementById('pdfcompresspages-scale-val').textContent = e.target.value;
});

async function loadPDFCompressPagesFile(file) {
    pdfCompressPagesFile = file;
    document.getElementById('pdfcompresspages-original').textContent = formatSize(file.size);
    document.getElementById('pdfcompresspages-info').classList.remove('hidden');
    document.getElementById('pdfcompresspages-options').classList.remove('hidden');
    document.getElementById('pdfcompresspages-btn').disabled = false;
}

async function executePDFCompressPages() {
    if (!pdfCompressPagesFile) return;
    showLoading();
    try {
        var quality = parseInt(document.getElementById('pdfcompresspages-quality').value) / 100;
        var scale = parseInt(document.getElementById('pdfcompresspages-scale').value) / 100;
        var srcBytes = await pdfCompressPagesFile.arrayBuffer();
        var doc = await pdfjsLib.getDocument({ data: srcBytes }).promise;
        var newPdf = await PDFDocument.create();

        for (var i = 1; i <= doc.numPages; i++) {
            var page = await doc.getPage(i);
            var vp = page.getViewport({ scale: scale });
            var canvas = document.createElement('canvas');
            canvas.width = vp.width;
            canvas.height = vp.height;
            await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
            var imgDataUrl = canvas.toDataURL('image/jpeg', quality);
            var imgBytes = Uint8Array.from(atob(imgDataUrl.split(',')[1]), function(c) { return c.charCodeAt(0); });
            var img = await newPdf.embedJpg(imgBytes);
            var newPage = newPdf.addPage([vp.width * 0.75, vp.height * 0.75]);
            newPage.drawImage(img, { x: 0, y: 0, width: newPage.getWidth(), height: newPage.getHeight() });
        }

        var pdfBytes = await newPdf.save();
        var original = pdfCompressPagesFile.size;
        var compressed = pdfBytes.byteLength;
        var ratio = ((1 - compressed / original) * 100).toFixed(1);
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'compressed.pdf');
        showToast('Compressed! ' + formatSize(original) + ' \u2192 ' + formatSize(compressed) + ' (' + ratio + '% smaller)');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  IMAGE: SIDE-BY-SIDE COMPARISON 
var imgCompareImg1 = null;
var imgCompareImg2 = null;

setupDragDrop('imgcompare-upload', function(files) { if (files[0]) loadImgCompareFile1(files[0]); });
document.getElementById('imgcompare-input').addEventListener('change', function(e) { if (e.target.files[0]) loadImgCompareFile1(e.target.files[0]); });

function loadImgCompareFile1(file) {
    loadImageFromFile(file).then(function(img) {
        imgCompareImg1 = img;
        document.getElementById('imgcompare-upload').classList.add('hidden');
        document.getElementById('imgcompare-upload2').classList.remove('hidden');
        showToast('First image loaded. Now select the second.');
    });
}

setupDragDrop('imgcompare-upload2', function(files) { if (files[0]) loadImgCompareFile2(files[0]); });
document.getElementById('imgcompare-input2').addEventListener('change', function(e) { if (e.target.files[0]) loadImgCompareFile2(e.target.files[0]); });

function loadImgCompareFile2(file) {
    loadImageFromFile(file).then(function(img) {
        imgCompareImg2 = img;
        renderCompareSlider();
    });
}

function renderCompareSlider() {
    var w = Math.max(imgCompareImg1.width, imgCompareImg2.width);
    var h = Math.max(imgCompareImg1.height, imgCompareImg2.height);
    var canvas = document.getElementById('imgcompare-canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    var sliderX = Math.round(w / 2);

    function draw() {
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(imgCompareImg2, 0, 0, w, h);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, sliderX, h);
        ctx.clip();
        ctx.drawImage(imgCompareImg1, 0, 0, w, h);
        ctx.restore();
        var slider = document.getElementById('imgcompare-slider');
        slider.style.left = sliderX + 'px';
    }

    draw();

    var container = document.getElementById('imgcompare-container');
    var dragging = false;
    container.onmousedown = function() { dragging = true; };
    container.ontouchstart = function() { dragging = true; };
    document.onmouseup = function() { dragging = false; };
    document.ontouchend = function() { dragging = false; };

    function onMove(clientX) {
        if (!dragging) return;
        var rect = canvas.getBoundingClientRect();
        sliderX = Math.max(0, Math.min(w, Math.round((clientX - rect.left) / rect.width * w)));
        draw();
    }
    container.onmousemove = function(e) { onMove(e.clientX); };
    container.ontouchmove = function(e) { e.preventDefault(); onMove(e.touches[0].clientX); };

    document.getElementById('imgcompare-result').classList.remove('hidden');
    document.getElementById('imgcompare-dl').disabled = false;
}

function downloadCompareResult() {
    if (!imgCompareImg1) return;
    var canvas = document.createElement('canvas');
    canvas.width = imgCompareImg1.width;
    canvas.height = imgCompareImg1.height;
    canvas.getContext('2d').drawImage(imgCompareImg1, 0, 0);
    downloadCanvas(canvas, 'compare-left.png', 'image/png');
}

//  IMAGE: EXIF / METADATA 
setupDragDrop('imgexif-upload', function(files) { if (files[0]) loadImgExifFile(files[0]); });
document.getElementById('imgexif-input').addEventListener('change', function(e) { if (e.target.files[0]) loadImgExifFile(e.target.files[0]); });

async function loadImgExifFile(file) {
    try {
        var img = await loadImageFromFile(file);
        var canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        document.getElementById('imgexif-name').textContent = file.name;
        document.getElementById('imgexif-size').textContent = formatSize(file.size);
        document.getElementById('imgexif-mime').textContent = file.type || 'Unknown';
        document.getElementById('imgexif-dims').textContent = img.width + ' \u00D7 ' + img.height + ' px';
        document.getElementById('imgexif-pixels').textContent = (img.width * img.height).toLocaleString();
        document.getElementById('imgexif-aspect').textContent = (function() {
            var g = gcd(img.width, img.height);
            return (img.width / g) + ':' + (img.height / g);
        })();

        try {
            var imageData = ctx.getImageData(0, 0, 1, 1);
            document.getElementById('imgexif-colordepth').textContent = (imageData.data.length / 1) * 8 + ' bit (' + imageData.data.length + ' bytes/pixel)';
            document.getElementById('imgexif-alpha').textContent = 'Yes';
            document.getElementById('imgexif-colorspace').textContent = 'sRGB (Canvas default)';
        } catch (e) {
            document.getElementById('imgexif-colordepth').textContent = 'N/A';
            document.getElementById('imgexif-alpha').textContent = 'Unknown';
            document.getElementById('imgexif-colorspace').textContent = 'Unknown';
        }

        var container = document.getElementById('imgexif-preview');
        container.innerHTML = '';
        var thumb = document.createElement('div');
        thumb.className = 'page-thumb';
        var thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = img.width;
        thumbCanvas.height = img.height;
        thumbCanvas.getContext('2d').drawImage(img, 0, 0);
        thumbCanvas.style.width = '100%';
        thumb.appendChild(thumbCanvas);
        container.appendChild(thumb);

        document.getElementById('imgexif-result').classList.remove('hidden');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

//  IMAGE: UPSCALE 
var imgUpscaleFile = null;
var imgUpscaleImg = null;

setupDragDrop('imgupscale-upload', files => { if (files[0]) loadImgUpscaleFile(files[0]); });
document.getElementById('imgupscale-input').addEventListener('change', e => { if (e.target.files[0]) loadImgUpscaleFile(e.target.files[0]); });

async function loadImgUpscaleFile(file) {
    imgUpscaleFile = file;
    imgUpscaleImg = await loadImageFromFile(file);
    var container = document.getElementById('imgupscale-preview');
    container.innerHTML = '';
    var thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    var canvas = document.createElement('canvas');
    canvas.width = imgUpscaleImg.width;
    canvas.height = imgUpscaleImg.height;
    canvas.getContext('2d').drawImage(imgUpscaleImg, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    var num = document.createElement('div');
    num.className = 'page-num';
    num.textContent = imgUpscaleImg.width + ' \u00D7 ' + imgUpscaleImg.height;
    thumb.appendChild(num);
    container.appendChild(thumb);
    updateUpscaleInfo();
    document.getElementById('imgupscale-options').classList.remove('hidden');
    document.getElementById('imgupscale-btn').disabled = false;
}

function updateUpscaleInfo() {
    if (!imgUpscaleImg) return;
    var factor = parseInt(document.getElementById('imgupscale-factor').value);
    document.getElementById('imgupscale-orig').textContent = imgUpscaleImg.width + ' \u00D7 ' + imgUpscaleImg.height;
    document.getElementById('imgupscale-out').textContent = (imgUpscaleImg.width * factor) + ' \u00D7 ' + (imgUpscaleImg.height * factor);
}

document.getElementById('imgupscale-factor').addEventListener('change', updateUpscaleInfo);

async function executeImgUpscale() {
    if (!imgUpscaleImg) return;
    showLoading();
    try {
        var factor = parseInt(document.getElementById('imgupscale-factor').value);
        var smoothMode = document.getElementById('imgupscale-smooth').value;
        var canvas = document.createElement('canvas');
        canvas.width = imgUpscaleImg.width * factor;
        canvas.height = imgUpscaleImg.height * factor;
        var ctx = canvas.getContext('2d');
        if (smoothMode === 'none') {
            ctx.imageSmoothingEnabled = false;
        } else if (smoothMode === 'medium') {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'medium';
        } else {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
        }
        ctx.drawImage(imgUpscaleImg, 0, 0, canvas.width, canvas.height);
        downloadCanvas(canvas, imgUpscaleFile.name.replace(/\.[^.]+$/, '') + '_' + factor + 'x.png', 'image/png');
        showToast('Image upscaled ' + factor + 'x!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  IMAGE TO PDF (single image convert) 
var imgToPDFConvertFile = null;
var imgToPDFConvertImg = null;

setupDragDrop('imgtopdf-convert-upload', files => { if (files[0]) loadImgToPDFConvertFile(files[0]); });
document.getElementById('imgtopdf-convert-input').addEventListener('change', e => { if (e.target.files[0]) loadImgToPDFConvertFile(e.target.files[0]); });

document.getElementById('imgtopdf-convert-pagesize').addEventListener('change', function(e) {
    document.getElementById('imgtopdf-convert-custom-wrap').classList.toggle('hidden', e.target.value !== 'custom');
});

async function loadImgToPDFConvertFile(file) {
    imgToPDFConvertFile = file;
    imgToPDFConvertImg = await loadImageFromFile(file);
    var container = document.getElementById('imgtopdf-convert-preview');
    container.innerHTML = '';
    var thumb = document.createElement('div');
    thumb.className = 'page-thumb';
    var canvas = document.createElement('canvas');
    canvas.width = imgToPDFConvertImg.width;
    canvas.height = imgToPDFConvertImg.height;
    canvas.getContext('2d').drawImage(imgToPDFConvertImg, 0, 0);
    canvas.style.width = '100%';
    thumb.appendChild(canvas);
    var num = document.createElement('div');
    num.className = 'page-num';
    num.textContent = imgToPDFConvertImg.width + ' \u00D7 ' + imgToPDFConvertImg.height + ' px';
    thumb.appendChild(num);
    container.appendChild(thumb);
    document.getElementById('imgtopdf-convert-options').classList.remove('hidden');
    document.getElementById('imgtopdf-convert-btn').disabled = false;
}

async function executeImgToPDFConvert() {
    if (!imgToPDFConvertFile) return;
    showLoading();
    try {
        var pageSize = document.getElementById('imgtopdf-convert-pagesize').value;
        var fitMode = document.getElementById('imgtopdf-convert-fit').value;
        var img = imgToPDFConvertImg;

        var pageW, pageH;
        if (pageSize === 'a4') { pageW = 595; pageH = 842; }
        else if (pageSize === 'letter') { pageW = 612; pageH = 792; }
        else if (pageSize === 'custom') {
            pageW = parseInt(document.getElementById('imgtopdf-convert-w').value);
            pageH = parseInt(document.getElementById('imgtopdf-convert-h').value);
        } else {
            pageW = img.width;
            pageH = img.height;
        }

        var canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d').drawImage(img, 0, 0);

        var imgBytes;
        if (imgToPDFConvertFile.type === 'image/png') {
            imgBytes = Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]), function(c) { return c.charCodeAt(0); });
        } else {
            imgBytes = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.95).split(',')[1]), function(c) { return c.charCodeAt(0); });
        }

        var pdf = await PDFDocument.create();
        var embeddedImg;
        if (imgToPDFConvertFile.type === 'image/png') {
            embeddedImg = await pdf.embedPng(imgBytes);
        } else {
            embeddedImg = await pdf.embedJpg(imgBytes);
        }

        var page = pdf.addPage([pageW, pageH]);
        var margin = 0;
        var availW = pageW - margin * 2;
        var availH = pageH - margin * 2;
        var imgAspect = embeddedImg.width / embeddedImg.height;
        var drawW, drawH, drawX, drawY;

        if (fitMode === 'contain') {
            if (imgAspect > availW / availH) {
                drawW = availW;
                drawH = availW / imgAspect;
            } else {
                drawH = availH;
                drawW = availH * imgAspect;
            }
        } else if (fitMode === 'cover') {
            if (imgAspect < availW / availH) {
                drawW = availW;
                drawH = availW / imgAspect;
            } else {
                drawH = availH;
                drawW = availH * imgAspect;
            }
        } else {
            drawW = availW;
            drawH = availH;
        }

        drawX = (pageW - drawW) / 2;
        drawY = (pageH - drawH) / 2;
        page.drawImage(embeddedImg, { x: drawX, y: drawY, width: drawW, height: drawH });

        var pdfBytes = await pdf.save();
        downloadBlob(new Blob([pdfBytes], { type: 'application/pdf' }), 'image.pdf');
        showToast('Image converted to PDF!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  IMAGE COLLAGE 
var imgCollageFiles = [];

setupDragDrop('imgcollage-upload', function(files) { addImgCollageFiles(files); }, true);
document.getElementById('imgcollage-input').addEventListener('change', function(e) { addImgCollageFiles(e.target.files); });

function addImgCollageFiles(fileList) {
    for (var i = 0; i < fileList.length; i++) {
        if (fileList[i].type.startsWith('image/') && imgCollageFiles.length < 6) {
            imgCollageFiles.push(fileList[i]);
        }
    }
    renderImgCollageThumbs();
}

function renderImgCollageThumbs() {
    var container = document.getElementById('imgcollage-thumbs');
    container.innerHTML = '';
    imgCollageFiles.forEach(function(file, idx) {
        var thumb = document.createElement('div');
        thumb.className = 'page-thumb';
        thumb.style.position = 'relative';
        var img = new Image();
        img.onload = function() {
            var canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.getContext('2d').drawImage(img, 0, 0);
            canvas.style.width = '100%';
            thumb.appendChild(canvas);
            var num = document.createElement('div');
            num.className = 'page-num';
            num.textContent = file.name;
            thumb.appendChild(num);
        };
        img.src = URL.createObjectURL(file);
        container.appendChild(thumb);
    });
    if (imgCollageFiles.length >= 2) {
        document.getElementById('imgcollage-options').classList.remove('hidden');
        document.getElementById('imgcollage-btn').disabled = false;
        renderImgCollagePreview();
    }
}

function getImgCollageLayout(count) {
    var layoutVal = document.getElementById('imgcollage-layout').value;
    if (layoutVal !== 'auto') {
        var parts = layoutVal.split('x');
        return { cols: parseInt(parts[0]), rows: parseInt(parts[1]) };
    }
    if (count <= 2) return { cols: 2, rows: 1 };
    if (count <= 4) return { cols: 2, rows: 2 };
    return { cols: 3, rows: 2 };
}

async function renderImgCollagePreview() {
    var gap = parseInt(document.getElementById('imgcollage-gap').value) || 0;
    var radius = parseInt(document.getElementById('imgcollage-radius').value) || 0;
    var bg = document.getElementById('imgcollage-bg').value;
    var layout = getImgCollageLayout(imgCollageFiles.length);
    var cellW = 200;
    var cellH = 150;
    var totalW = layout.cols * cellW + (layout.cols - 1) * gap;
    var totalH = layout.rows * cellH + (layout.rows - 1) * gap;

    var canvas = document.createElement('canvas');
    canvas.width = totalW;
    canvas.height = totalH;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, totalW, totalH);

    var imgs = [];
    for (var i = 0; i < imgCollageFiles.length; i++) {
        var loaded = await loadImageFromFile(imgCollageFiles[i]);
        imgs.push(loaded);
    }

    for (var j = 0; j < imgs.length && j < layout.cols * layout.rows; j++) {
        var col = j % layout.cols;
        var row = Math.floor(j / layout.cols);
        var x = col * (cellW + gap);
        var y = row * (cellH + gap);
        ctx.save();
        if (radius > 0) {
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + cellW - radius, y);
            ctx.quadraticCurveTo(x + cellW, y, x + cellW, y + radius);
            ctx.lineTo(x + cellW, y + cellH - radius);
            ctx.quadraticCurveTo(x + cellW, y + cellH, x + cellW - radius, y + cellH);
            ctx.lineTo(x + radius, y + cellH);
            ctx.quadraticCurveTo(x, y + cellH, x, y + cellH - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
            ctx.clip();
        }
        var imgAspect = imgs[j].width / imgs[j].height;
        var cellAspect = cellW / cellH;
        var drawW, drawH, drawX, drawY;
        if (imgAspect > cellAspect) {
            drawH = cellH;
            drawW = cellH * imgAspect;
        } else {
            drawW = cellW;
            drawH = cellW / imgAspect;
        }
        drawX = x + (cellW - drawW) / 2;
        drawY = y + (cellH - drawH) / 2;
        ctx.drawImage(imgs[j], drawX, drawY, drawW, drawH);
        ctx.restore();
    }

    var previewBox = document.getElementById('imgcollage-preview-box');
    previewBox.innerHTML = '';
    canvas.style.maxWidth = '100%';
    canvas.style.borderRadius = '8px';
    previewBox.appendChild(canvas);
}

document.getElementById('imgcollage-layout').addEventListener('change', function() { if (imgCollageFiles.length >= 2) renderImgCollagePreview(); });
document.getElementById('imgcollage-gap').addEventListener('input', function() { if (imgCollageFiles.length >= 2) renderImgCollagePreview(); });
document.getElementById('imgcollage-radius').addEventListener('input', function() { if (imgCollageFiles.length >= 2) renderImgCollagePreview(); });
document.getElementById('imgcollage-bg').addEventListener('input', function() { if (imgCollageFiles.length >= 2) renderImgCollagePreview(); });

async function executeImgCollage() {
    if (imgCollageFiles.length < 2) return;
    showLoading();
    try {
        var gap = parseInt(document.getElementById('imgcollage-gap').value) || 0;
        var radius = parseInt(document.getElementById('imgcollage-radius').value) || 0;
        var bg = document.getElementById('imgcollage-bg').value;
        var layout = getImgCollageLayout(imgCollageFiles.length);
        var cellW = 600;
        var cellH = 450;
        var totalW = layout.cols * cellW + (layout.cols - 1) * gap;
        var totalH = layout.rows * cellH + (layout.rows - 1) * gap;

        var canvas = document.createElement('canvas');
        canvas.width = totalW;
        canvas.height = totalH;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, totalW, totalH);

        var imgs = [];
        for (var i = 0; i < imgCollageFiles.length; i++) {
            imgs.push(await loadImageFromFile(imgCollageFiles[i]));
        }

        for (var j = 0; j < imgs.length && j < layout.cols * layout.rows; j++) {
            var col = j % layout.cols;
            var row = Math.floor(j / layout.cols);
            var x = col * (cellW + gap);
            var y = row * (cellH + gap);
            ctx.save();
            if (radius > 0) {
                ctx.beginPath();
                ctx.moveTo(x + radius, y);
                ctx.lineTo(x + cellW - radius, y);
                ctx.quadraticCurveTo(x + cellW, y, x + cellW, y + radius);
                ctx.lineTo(x + cellW, y + cellH - radius);
                ctx.quadraticCurveTo(x + cellW, y + cellH, x + cellW - radius, y + cellH);
                ctx.lineTo(x + radius, y + cellH);
                ctx.quadraticCurveTo(x, y + cellH, x, y + cellH - radius);
                ctx.lineTo(x, y + radius);
                ctx.quadraticCurveTo(x, y, x + radius, y);
                ctx.closePath();
                ctx.clip();
            }
            var imgAspect = imgs[j].width / imgs[j].height;
            var cellAspect = cellW / cellH;
            var drawW, drawH, drawX, drawY;
            if (imgAspect > cellAspect) {
                drawH = cellH;
                drawW = cellH * imgAspect;
            } else {
                drawW = cellW;
                drawH = cellW / imgAspect;
            }
            drawX = x + (cellW - drawW) / 2;
            drawY = y + (cellH - drawH) / 2;
            ctx.drawImage(imgs[j], drawX, drawY, drawW, drawH);
            ctx.restore();
        }

        downloadCanvas(canvas, 'collage.png', 'image/png');
        showToast('Collage created!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  VIDEO: EXTRACT AUDIO 
var vidToAudioFile = null;

setupDragDrop('vidtoaudio-upload', files => { if (files[0]) loadVidToAudioFile(files[0]); });
document.getElementById('vidtoaudio-input').addEventListener('change', e => { if (e.target.files[0]) loadVidToAudioFile(e.target.files[0]); });

async function loadVidToAudioFile(file) {
    vidToAudioFile = file;
    var video = document.createElement('video');
    video.preload = 'metadata';
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = function() {
        document.getElementById('vidtoaudio-name').textContent = file.name;
        document.getElementById('vidtoaudio-duration').textContent = video.duration.toFixed(2) + 's';
        document.getElementById('vidtoaudio-result').classList.remove('hidden');
        document.getElementById('vidtoaudio-btn').disabled = false;
        URL.revokeObjectURL(video.src);
    };
}

async function executeVidToAudio() {
    if (!vidToAudioFile) return;
    showLoading();
    try {
        var audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        var arrayBuffer = await vidToAudioFile.arrayBuffer();
        var audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        var blob = encodeWAV(audioBuffer);
        downloadBlob(blob, vidToAudioFile.name.replace(/\.[^.]+$/, '') + '.wav');
        showToast('Audio extracted!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  VIDEO: BURN SUBTITLES 
var vidSubtitleFile = null;

setupDragDrop('vidsubtitle-upload', files => { if (files[0]) loadVidSubtitleFile(files[0]); });
document.getElementById('vidsubtitle-input').addEventListener('change', e => { if (e.target.files[0]) loadVidSubtitleFile(e.target.files[0]); });

function loadVidSubtitleFile(file) {
    vidSubtitleFile = file;
    var player = document.getElementById('vidsubtitle-video');
    if (player.src) URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(file);
    document.getElementById('vidsubtitle-player').classList.remove('hidden');
    document.getElementById('vidsubtitle-options').classList.remove('hidden');
    document.getElementById('vidsubtitle-btn').disabled = false;
    player.onloadedmetadata = function() {
        document.getElementById('vidsubtitle-end').value = Math.min(5, player.duration);
        document.getElementById('vidsubtitle-end').max = player.duration;
    };
}

async function executeVidSubtitle() {
    if (!vidSubtitleFile) return;
    var text = document.getElementById('vidsubtitle-text').value.trim();
    if (!text) { showToast('Enter subtitle text', 'error'); return; }
    showLoading();
    try {
        var startTime = parseFloat(document.getElementById('vidsubtitle-start').value);
        var endTime = parseFloat(document.getElementById('vidsubtitle-end').value);
        var fontSize = parseInt(document.getElementById('vidsubtitle-fontsize').value);
        var fontColor = document.getElementById('vidsubtitle-color').value;
        var bgColor = document.getElementById('vidsubtitle-bg').value;

        var video = document.createElement('video');
        video.muted = true;
        video.src = URL.createObjectURL(vidSubtitleFile);
        video.onloadedmetadata = function() {
            var w = video.videoWidth;
            var h = video.videoHeight;
            w = w % 2 === 0 ? w : w + 1;
            h = h % 2 === 0 ? h : h + 1;

            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');

            video.currentTime = startTime;
            video.onseeked = function() {
                video.onseeked = null;
                var stream = canvas.captureStream(30);
                var mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
                var recorder = new MediaRecorder(stream, { mimeType: mimeType, videoBitsPerSecond: 2500000 });
                var chunks = [];
                recorder.ondataavailable = function(e) { if (e.data.size > 0) chunks.push(e.data); };
                recorder.onstop = function() {
                    URL.revokeObjectURL(video.src);
                    downloadBlob(new Blob(chunks, { type: 'video/webm' }), vidSubtitleFile.name.replace(/\.[^.]+$/, '') + '_subtitled.webm');
                    showToast('Subtitles burned!');
                    hideLoading();
                };
                recorder.start();
                video.play();

                function drawFrame() {
                    if (video.ended || video.paused) {
                        recorder.stop();
                        video.pause();
                        return;
                    }
                    ctx.drawImage(video, 0, 0, w, h);
                    var ct = video.currentTime;
                    if (ct >= startTime && ct <= endTime) {
                        var padding = 8;
                        ctx.font = fontSize + 'px Arial, sans-serif';
                        var textWidth = ctx.measureText(text).width;
                        var bgW = textWidth + padding * 2;
                        var bgH = fontSize + padding * 2;
                        var bgX = (w - bgW) / 2;
                        var bgY = h - bgH - 20;
                        ctx.fillStyle = bgColor;
                        ctx.globalAlpha = 0.7;
                        ctx.fillRect(bgX, bgY, bgW, bgH);
                        ctx.globalAlpha = 1;
                        ctx.fillStyle = fontColor;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(text, w / 2, bgY + bgH / 2);
                    }
                    requestAnimationFrame(drawFrame);
                }
                drawFrame();
            };
        };
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
        hideLoading();
    }
}

//  VIDEO: MUTE 
var vidMuteFile = null;

setupDragDrop('vidmute-upload', files => { if (files[0]) loadVidMuteFile(files[0]); });
document.getElementById('vidmute-input').addEventListener('change', e => { if (e.target.files[0]) loadVidMuteFile(e.target.files[0]); });

function loadVidMuteFile(file) {
    vidMuteFile = file;
    var player = document.getElementById('vidmute-video');
    if (player.src) URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(file);
    document.getElementById('vidmute-player').classList.remove('hidden');
    document.getElementById('vidmute-original').textContent = formatSize(file.size);
    document.getElementById('vidmute-result').classList.remove('hidden');
    document.getElementById('vidmute-btn').disabled = false;
}

async function executeVidMute() {
    if (!vidMuteFile) return;
    showLoading();
    try {
        var blob = await processVideoWithCanvas(vidMuteFile, {});
        downloadBlob(blob, vidMuteFile.name.replace(/\.[^.]+$/, '') + '_muted.webm');
        showToast('Video muted! ' + formatSize(vidMuteFile.size) + ' \u2192 ' + formatSize(blob.size));
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
    hideLoading();
}

//  VIDEO: LOOP WITH CROSSFADE 
var vidLoopFile = null;

setupDragDrop('vidloop-upload', files => { if (files[0]) loadVidLoopFile(files[0]); });
document.getElementById('vidloop-input').addEventListener('change', e => { if (e.target.files[0]) loadVidLoopFile(e.target.files[0]); });

function loadVidLoopFile(file) {
    vidLoopFile = file;
    var player = document.getElementById('vidloop-video');
    if (player.src) URL.revokeObjectURL(player.src);
    player.src = URL.createObjectURL(file);
    document.getElementById('vidloop-player').classList.remove('hidden');
    document.getElementById('vidloop-options').classList.remove('hidden');
    document.getElementById('vidloop-btn').disabled = false;
}

async function executeVidLoop() {
    if (!vidLoopFile) return;
    showLoading();
    try {
        var loopCount = parseInt(document.getElementById('vidloop-count').value);
        var fadeDuration = parseFloat(document.getElementById('vidloop-fade').value);

        var video = document.createElement('video');
        video.muted = true;
        video.src = URL.createObjectURL(vidLoopFile);
        video.onloadedmetadata = function() {
            var w = video.videoWidth;
            var h = video.videoHeight;
            w = w % 2 === 0 ? w : w + 1;
            h = h % 2 === 0 ? h : h + 1;
            var duration = video.duration;

            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');

            video.currentTime = 0;
            video.onseeked = function() {
                video.onseeked = null;
                var stream = canvas.captureStream(30);
                var mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
                var recorder = new MediaRecorder(stream, { mimeType: mimeType, videoBitsPerSecond: 2500000 });
                var chunks = [];
                recorder.ondataavailable = function(e) { if (e.data.size > 0) chunks.push(e.data); };
                recorder.onstop = function() {
                    URL.revokeObjectURL(video.src);
                    downloadBlob(new Blob(chunks, { type: 'video/webm' }), vidLoopFile.name.replace(/\.[^.]+$/, '') + '_looped.webm');
                    showToast('Looped video created!');
                    hideLoading();
                };
                recorder.start();

                var currentLoop = 0;
                var segmentStart = 0;
                var segmentEnd = duration;
                var fadeStart = duration - fadeDuration;

                video.play();

                function drawFrame() {
                    if (currentLoop >= loopCount) {
                        recorder.stop();
                        video.pause();
                        return;
                    }
                    ctx.drawImage(video, 0, 0, w, h);

                    if (fadeDuration > 0 && video.currentTime >= fadeStart && currentLoop < loopCount - 1) {
                        var progress = (video.currentTime - fadeStart) / fadeDuration;
                        progress = Math.min(1, Math.max(0, progress));
                        var nextLoop = currentLoop + 1;
                        var overlayAlpha = progress;

                        ctx.save();
                        ctx.globalAlpha = overlayAlpha;
                        var savedTime = video.currentTime;
                        video.currentTime = 0;
                        video.onseeked = function() {
                            video.onseeked = null;
                            ctx.drawImage(video, 0, 0, w, h);
                            ctx.restore();
                            video.currentTime = savedTime;
                        };
                    }

                    if (video.currentTime >= duration || video.ended) {
                        currentLoop++;
                        if (currentLoop < loopCount) {
                            video.currentTime = 0;
                        } else {
                            recorder.stop();
                            video.pause();
                            return;
                        }
                    }
                    requestAnimationFrame(drawFrame);
                }
                drawFrame();
            };
        };
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
        hideLoading();
    }
}

// ================================================================
// NEW TOOLS WAVE 2 (Audio Pitch, EQ, Noise Gen, Text, Dev Tools)
// ================================================================
// ================================================================
// WAVE 2: NEW TOOL FUNCTIONS (11 tools)
// Paste these into app.js before the DOMContentLoaded listener.
// ================================================================

// ================================================================
// AUDIO TOOLS
// ================================================================

// --- AUDIO: PITCH SHIFT ---
var audiopitchBuffer = null;
var audiopitchBlob = null;

setupDragDrop('audiopitch-upload', function(files) {
    if (files.length > 0) loadAudioPitchFile(files[0]);
});
document.getElementById('audiopitch-input').addEventListener('change', function(e) {
    if (e.target.files.length > 0) loadAudioPitchFile(e.target.files[0]);
});

function loadAudioPitchFile(file) {
    try {
        showLoading();
        var url = URL.createObjectURL(file);
        var audio = document.getElementById('audiopitch-audio');
        audio.src = url;
        document.getElementById('audiopitch-player').classList.remove('hidden');
        loadAudioBufferFromFile(file).then(function(buffer) {
            audiopitchBuffer = buffer;
            document.getElementById('audiopitch-options').classList.remove('hidden');
            document.getElementById('audiopitch-btn').disabled = false;
            hideLoading();
            showToast('Audio loaded!');
        }).catch(function(e) {
            hideLoading();
            showToast('Error loading audio: ' + e.message, 'error');
        });
    } catch (e) {
        hideLoading();
        showToast('Error: ' + e.message, 'error');
    }
}

function executeAudioPitch() {
    try {
        if (!audiopitchBuffer) { showToast('Load an audio file first', 'error'); return; }
        showLoading();
        var semitones = parseInt(document.getElementById('audiopitch-semitones').value);
        if (semitones === 0) { audiopitchBlob = encodeWAV(audiopitchBuffer); document.getElementById('audiopitch-dl').disabled = false; hideLoading(); showToast('No pitch change (0 semitones)'); return; }

        var rate = Math.pow(2, semitones / 12);
        var ctx = getAudioCtx();
        var offlineCtx = new OfflineAudioContext(audiopitchBuffer.numberOfChannels, Math.ceil(audiopitchBuffer.length / rate), audiopitchBuffer.sampleRate);
        var source = offlineCtx.createBufferSource();
        source.buffer = audiopitchBuffer;
        source.playbackRate.value = rate;
        source.connect(offlineCtx.destination);
        source.start(0);
        offlineCtx.startRendering().then(function(renderedBuffer) {
            audiopitchBlob = encodeWAV(renderedBuffer);
            document.getElementById('audiopitch-dl').disabled = false;
            hideLoading();
            showToast('Pitch shift applied!');
        }).catch(function(e) {
            hideLoading();
            showToast('Error processing: ' + e.message, 'error');
        });
    } catch (e) {
        hideLoading();
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadAudioPitch() {
    try {
        if (!audiopitchBlob) { showToast('Process audio first', 'error'); return; }
        downloadBlob(audiopitchBlob, 'pitch-shifted.wav');
        showToast('Downloaded!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}


// --- AUDIO: EQUALIZER ---
var audioEQBuffer = null;
var audioEQBlob = null;
var eqBands = [60, 250, 1000, 4000, 10000, 14000];

setupDragDrop('audioequalizer-upload', function(files) {
    if (files.length > 0) loadAudioEQFile(files[0]);
});
document.getElementById('audioequalizer-input').addEventListener('change', function(e) {
    if (e.target.files.length > 0) loadAudioEQFile(e.target.files[0]);
});

function loadAudioEQFile(file) {
    try {
        showLoading();
        var url = URL.createObjectURL(file);
        var audio = document.getElementById('audioequalizer-audio');
        audio.src = url;
        document.getElementById('audioequalizer-player').classList.remove('hidden');
        loadAudioBufferFromFile(file).then(function(buffer) {
            audioEQBuffer = buffer;
            document.getElementById('audioequalizer-options').classList.remove('hidden');
            document.getElementById('audioequalizer-btn').disabled = false;
            hideLoading();
            showToast('Audio loaded!');
        }).catch(function(e) {
            hideLoading();
            showToast('Error loading audio: ' + e.message, 'error');
        });
    } catch (e) {
        hideLoading();
        showToast('Error: ' + e.message, 'error');
    }
}

// Update EQ value labels on input
document.addEventListener('DOMContentLoaded', function() {
    eqBands.forEach(function(freq) {
        var slider = document.getElementById('eq-band-' + freq);
        var label = document.getElementById('eq-val-' + freq);
        if (slider && label) {
            slider.addEventListener('input', function() { label.textContent = this.value + ' dB'; });
        }
    });
});

function executeAudioEQ() {
    try {
        if (!audioEQBuffer) { showToast('Load an audio file first', 'error'); return; }
        showLoading();
        var ctx = getAudioCtx();
        var offCtx = new OfflineAudioContext(audioEQBuffer.numberOfChannels, audioEQBuffer.length, audioEQBuffer.sampleRate);
        var source = offCtx.createBufferSource();
        source.buffer = audioEQBuffer;

        var prevNode = source;
        eqBands.forEach(function(freq, i) {
            var gain = parseFloat(document.getElementById('eq-band-' + freq).value);
            var filter = offCtx.createBiquadFilter();
            filter.type = 'peaking';
            filter.frequency.value = freq;
            filter.Q.value = 1.0;
            filter.gain.value = gain;
            prevNode.connect(filter);
            prevNode = filter;
        });
        prevNode.connect(offCtx.destination);
        source.start(0);

        offCtx.startRendering().then(function(rendered) {
            audioEQBlob = encodeWAV(rendered);
            document.getElementById('audioequalizer-dl').disabled = false;
            hideLoading();
            showToast('Equalizer applied!');
        }).catch(function(e) {
            hideLoading();
            showToast('Error processing: ' + e.message, 'error');
        });
    } catch (e) {
        hideLoading();
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadAudioEQ() {
    try {
        if (!audioEQBlob) { showToast('Process audio first', 'error'); return; }
        downloadBlob(audioEQBlob, 'equalized.wav');
        showToast('Downloaded!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}


// --- AUDIO: NOISE GENERATOR ---
function executeNoiseGen() {
    try {
        showLoading();
        var type = document.getElementById('noisegen-type').value;
        var duration = parseInt(document.getElementById('noisegen-duration').value) || 5;
        var sampleRate = parseInt(document.getElementById('noisegen-samplerate').value) || 44100;
        duration = Math.max(1, Math.min(120, duration));

        var length = sampleRate * duration;
        var ctx = getAudioCtx();
        var buffer = ctx.createBuffer(1, length, sampleRate);
        var data = buffer.getChannelData(0);

        if (type === 'white') {
            for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
        } else if (type === 'pink') {
            var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (var i = 0; i < length; i++) {
                var white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
                b6 = white * 0.115926;
            }
        } else if (type === 'brown') {
            var last = 0;
            for (var i = 0; i < length; i++) {
                var white = Math.random() * 2 - 1;
                last = (last + (0.02 * white)) / 1.02;
                data[i] = last * 3.5;
            }
        }

        var blob = encodeWAV(buffer);
        var url = URL.createObjectURL(blob);
        var audio = document.getElementById('noisegen-audio');
        audio.src = url;
        document.getElementById('noisegen-player').classList.remove('hidden');
        document.getElementById('noisegen-info').classList.remove('hidden');
        document.getElementById('noisegen-info-dur').textContent = duration + 's';
        document.getElementById('noisegen-info-size').textContent = formatSize(blob.size);

        // Allow download
        audio.onended = function() { URL.revokeObjectURL(url); };

        // Store blob for download
        window._noisegenBlob = blob;
        audio.onclick = function() {
            downloadBlob(window._noisegenBlob, type + '-noise.wav');
        };

        hideLoading();
        showToast(type.charAt(0).toUpperCase() + type.slice(1) + ' noise generated!');
    } catch (e) {
        hideLoading();
        showToast('Error: ' + e.message, 'error');
    }
}


// ================================================================
// TEXT TOOLS
// ================================================================

// --- TEXT: CHARACTER / WORD FREQUENCY ---
function analyzeCharFrequency() {
    try {
        var text = document.getElementById('charfreq-input').value;
        var mode = document.getElementById('charfreq-mode').value;
        var topN = parseInt(document.getElementById('charfreq-top').value) || 20;
        var container = document.getElementById('charfreq-output');

        if (!text) { container.innerHTML = '<div style="color:var(--text-secondary);padding:1rem;">Type or paste text to see frequency analysis...</div>'; return; }

        var counts = {};
        if (mode === 'chars') {
            for (var i = 0; i < text.length; i++) {
                var ch = text[i];
                if (ch === ' ') ch = '[space]';
                else if (ch === '\n') ch = '[newline]';
                else if (ch === '\t') ch = '[tab]';
                counts[ch] = (counts[ch] || 0) + 1;
            }
        } else {
            var words = text.toLowerCase().match(/\b[a-z0-9']+\b/gi);
            if (!words) { container.innerHTML = '<div style="color:var(--text-secondary);padding:1rem;">No words found.</div>'; return; }
            for (var i = 0; i < words.length; i++) {
                counts[words[i]] = (counts[words[i]] || 0) + 1;
            }
        }

        var sorted = Object.entries(counts).sort(function(a, b) { return b[1] - a[1]; }).slice(0, topN);
        var maxCount = sorted.length > 0 ? sorted[0][1] : 1;
        var total = Object.values(counts).reduce(function(a, b) { return a + b; }, 0);

        var html = '<div style="font-size:0.82rem;color:var(--text-secondary);margin-bottom:0.75rem;">Total: ' + total + ' ' + (mode === 'chars' ? 'characters' : 'words') + ' &middot; Unique: ' + Object.keys(counts).length + '</div>';
        for (var i = 0; i < sorted.length; i++) {
            var item = sorted[i];
            var pct = (item[1] / maxCount * 100).toFixed(1);
            var display = item[0].length > 12 ? item[0].substring(0, 12) + '..' : item[0];
            html += '<div style="display:flex;align-items:center;margin-bottom:4px;font-size:0.82rem;">';
            html += '<span style="width:80px;font-family:monospace;text-align:right;padding-right:8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + item[0] + '">' + display + '</span>';
            html += '<div style="flex:1;background:var(--bg-secondary);border-radius:3px;height:18px;overflow:hidden;">';
            html += '<div style="width:' + pct + '%;height:100%;background:var(--accent);border-radius:3px;transition:width 0.3s;"></div>';
            html += '</div>';
            html += '<span style="width:60px;text-align:right;padding-left:8px;font-family:monospace;font-weight:600;">' + item[1] + '</span>';
            html += '<span style="width:50px;text-align:right;padding-left:4px;font-size:0.75rem;color:var(--text-secondary);">' + (item[1] / total * 100).toFixed(1) + '%</span>';
            html += '</div>';
        }
        container.innerHTML = html;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}


// --- TEXT: TEXT TO SPEECH ---
function loadTTSVoices() {
    var select = document.getElementById('tts-voice');
    if (!select) return;
    select.innerHTML = '';
    var voices = speechSynthesis.getVoices();
    for (var i = 0; i < voices.length; i++) {
        var opt = document.createElement('option');
        opt.value = i;
        opt.textContent = voices[i].name + ' (' + voices[i].lang + ')';
        if (voices[i].default) opt.selected = true;
        select.appendChild(opt);
    }
}

if (typeof speechSynthesis !== 'undefined') {
    speechSynthesis.onvoiceschanged = loadTTSVoices;
}

function speakText() {
    try {
        if (typeof speechSynthesis === 'undefined') { showToast('Speech synthesis not supported in this browser', 'error'); return; }
        var text = document.getElementById('tts-input').value;
        if (!text.trim()) { showToast('Enter text to speak', 'error'); return; }
        speechSynthesis.cancel();
        var utterance = new SpeechSynthesisUtterance(text);
        var voices = speechSynthesis.getVoices();
        var idx = parseInt(document.getElementById('tts-voice').value);
        if (voices[idx]) utterance.voice = voices[idx];
        utterance.rate = parseFloat(document.getElementById('tts-rate').value);
        utterance.pitch = parseFloat(document.getElementById('tts-pitch').value);
        utterance.onend = function() { showToast('Speech complete!'); };
        speechSynthesis.speak(utterance);
        showToast('Speaking...');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function stopSpeech() {
    try {
        if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
        showToast('Speech stopped');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}


// --- TEXT: REGEX CHEAT SHEET ---
(function initRegexCheatSheet() {
    var patterns = [
        { category: 'Character Classes', items: [
            { pattern: '.', desc: 'Any character (except newline)', example: 'a.c matches abc, aXc' },
            { pattern: '\\d', desc: 'Digit [0-9]', example: '\\d+ matches 123' },
            { pattern: '\\D', desc: 'Non-digit', example: '\\D+ matches abc' },
            { pattern: '\\w', desc: 'Word char [a-zA-Z0-9_]', example: '\\w+ matches hello_42' },
            { pattern: '\\W', desc: 'Non-word character', example: '\\W matches @' },
            { pattern: '\\s', desc: 'Whitespace', example: '\\s+ matches spaces/tabs' },
            { pattern: '\\S', desc: 'Non-whitespace', example: '\\S+ matches hello' },
            { pattern: '[abc]', desc: 'Character set (a, b, or c)', example: '[aeiou] matches a' },
            { pattern: '[^abc]', desc: 'Negated set (not a, b, c)', example: '[^0-9] matches a' },
            { pattern: '[a-z]', desc: 'Range (a to z)', example: '[a-z]+ matches hello' }
        ]},
        { category: 'Quantifiers', items: [
            { pattern: '*', desc: 'Zero or more', example: 'ab*c matches ac, abc, abbc' },
            { pattern: '+', desc: 'One or more', example: 'ab+c matches abc, abbc' },
            { pattern: '?', desc: 'Zero or one (optional)', example: 'colou?r matches color, colour' },
            { pattern: '{n}', desc: 'Exactly n times', example: '\\d{3} matches 123' },
            { pattern: '{n,}', desc: 'n or more times', example: '\\d{2,} matches 12, 123' },
            { pattern: '{n,m}', desc: 'Between n and m times', example: '\\d{2,4} matches 12, 123, 1234' },
            { pattern: '*?', desc: 'Lazy zero or more', example: '<.*?> matches <b> in <b>x</b>' }
        ]},
        { category: 'Anchors', items: [
            { pattern: '^', desc: 'Start of string/line', example: '^Hello matches Hello World' },
            { pattern: '$', end: 'End of string/line', example: 'World$ matches Hello World' },
            { pattern: '\\b', desc: 'Word boundary', example: '\\bword\\b matches "word" but not "sword"' },
            { pattern: '\\B', desc: 'Non-word boundary', example: '\\Bword matches "sword" but not "word"' }
        ]},
        { category: 'Groups & References', items: [
            { pattern: '(abc)', desc: 'Capture group', example: '(\\d+)-(\\d+) captures 12-34' },
            { pattern: '(?:abc)', desc: 'Non-capturing group', example: '(?:foo|bar) matches foo' },
            { pattern: '(?<name>abc)', desc: 'Named group', example: '(?<year>\\d{4})' },
            { pattern: '\\1', desc: 'Backreference to group 1', example: '(\\w+)\\s\\1 matches "the the"' },
            { pattern: 'a|b', desc: 'Alternation (a or b)', example: 'cat|dog matches cat or dog' }
        ]},
        { category: 'Lookaround', items: [
            { pattern: '(?=abc)', desc: 'Positive lookahead', example: '\\w(?=\\d) matches a in a1' },
            { pattern: '(?!abc)', desc: 'Negative lookahead', example: '\\w(?!\\d) matches a in ab' },
            { pattern: '(?<=abc)', desc: 'Positive lookbehind', example: '(?<=\\$)\\d+ matches 100 in $100' },
            { pattern: '(?<!abc)', desc: 'Negative lookbehind', example: '(?<!\\$)\\d+ matches 100 in #100' }
        ]},
        { category: 'Flags', items: [
            { pattern: 'g', desc: 'Global (all matches)', example: '/\\d+/g matches all digits' },
            { pattern: 'i', desc: 'Case-insensitive', example: '/hello/i matches HELLO' },
            { pattern: 'm', desc: 'Multiline (^ and $ per line)', example: '/^\\w+/gm matches first word each line' },
            { pattern: 's', desc: 'DotAll (. matches \\n)', example: '/.+s/ matches newlines too' }
        ]}
    ];

    var table = document.getElementById('regexcheatsheet-table');
    if (!table) return;
    var html = '<thead><tr style="background:var(--bg-secondary);text-align:left;"><th style="padding:0.5rem 0.75rem;">Pattern</th><th style="padding:0.5rem 0.75rem;">Description</th><th style="padding:0.5rem 0.75rem;">Example</th></tr></thead><tbody>';
    for (var c = 0; c < patterns.length; c++) {
        html += '<tr><td colspan="3" style="padding:0.6rem 0.75rem;font-weight:600;background:var(--bg-secondary);border-top:2px solid var(--border);">' + patterns[c].category + '</td></tr>';
        for (var i = 0; i < patterns[c].items.length; i++) {
            var p = patterns[c].items[i];
            html += '<tr style="border-bottom:1px solid var(--border);">';
            html += '<td style="padding:0.4rem 0.75rem;font-family:monospace;font-weight:600;color:var(--accent);white-space:nowrap;">' + p.pattern + '</td>';
            html += '<td style="padding:0.4rem 0.75rem;">' + p.desc + '</td>';
            html += '<td style="padding:0.4rem 0.75rem;font-family:monospace;font-size:0.82rem;color:var(--text-secondary);">' + p.example + '</td>';
            html += '</tr>';
        }
    }
    html += '</tbody>';
    table.innerHTML = html;
})();


// ================================================================
// DEVELOPER TOOLS
// ================================================================

// --- DEV: CRON BUILDER ---
function buildCron() {
    try {
        var min = document.getElementById('cron-minute').value.trim() || '*';
        var hr = document.getElementById('cron-hour').value.trim() || '*';
        var day = document.getElementById('cron-day').value.trim() || '*';
        var mon = document.getElementById('cron-month').value.trim() || '*';
        var dow = document.getElementById('cron-weekday').value.trim() || '*';
        var expr = min + ' ' + hr + ' ' + day + ' ' + mon + ' ' + dow;
        document.getElementById('cron-output').value = expr;
        computeCronNextRuns(expr);
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}

function setCronPreset(expr) {
    var parts = expr.split(' ');
    document.getElementById('cron-minute').value = parts[0] || '*';
    document.getElementById('cron-hour').value = parts[1] || '*';
    document.getElementById('cron-day').value = parts[2] || '*';
    document.getElementById('cron-month').value = parts[3] || '*';
    document.getElementById('cron-weekday').value = parts[4] || '*';
    buildCron();
}

function parseCronField(field, min, max) {
    var values = new Set();
    var parts = field.split(',');
    for (var p = 0; p < parts.length; p++) {
        var part = parts[p].trim();
        if (part === '*') {
            for (var i = min; i <= max; i++) values.add(i);
        } else if (part.indexOf('/') !== -1) {
            var segs = part.split('/');
            var start = segs[0] === '*' ? min : parseInt(segs[0]);
            var step = parseInt(segs[1]);
            for (var i = start; i <= max; i += step) values.add(i);
        } else if (part.indexOf('-') !== -1) {
            var range = part.split('-');
            var lo = parseInt(range[0]);
            var hi = parseInt(range[1]);
            for (var i = lo; i <= hi; i++) values.add(i);
        } else {
            values.add(parseInt(part));
        }
    }
    return values;
}

function computeCronNextRuns(expr) {
    try {
        var parts = expr.split(' ');
        if (parts.length !== 5) { document.getElementById('cron-next-runs').innerHTML = '<div style="color:var(--text-secondary);">Invalid expression</div>'; return; }
        var minutes = parseCronField(parts[0], 0, 59);
        var hours = parseCronField(parts[1], 0, 23);
        var days = parseCronField(parts[2], 1, 31);
        var months = parseCronField(parts[3], 1, 12);
        var weekdays = parseCronField(parts[4], 0, 6);

        var runs = [];
        var now = new Date();
        var check = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes() + 1, 0, 0);
        var maxIter = 525600;
        var iter = 0;
        while (runs.length < 5 && iter < maxIter) {
            iter++;
            if (months.has(check.getMonth() + 1) && days.has(check.getDate()) && weekdays.has(check.getDay()) && hours.has(check.getHours()) && minutes.has(check.getMinutes())) {
                runs.push(new Date(check));
            }
            check = new Date(check.getTime() + 60000);
        }

        var container = document.getElementById('cron-next-runs');
        if (runs.length === 0) {
            container.innerHTML = '<div style="color:var(--text-secondary);">No upcoming runs found</div>';
        } else {
            var html = '';
            for (var i = 0; i < runs.length; i++) {
                html += '<div style="padding:0.3rem 0;font-family:monospace;font-size:0.85rem;">' + (i + 1) + '. ' + runs[i].toLocaleString() + '</div>';
            }
            container.innerHTML = html;
        }
    } catch (e) {
        document.getElementById('cron-next-runs').innerHTML = '<div style="color:var(--text-secondary);">Error computing runs</div>';
    }
}


// --- DEV: COLOR CONTRAST CHECKER ---
function hexToLuminance(hex) {
    hex = hex.replace('#', '');
    var r = parseInt(hex.substr(0, 2), 16) / 255;
    var g = parseInt(hex.substr(2, 2), 16) / 255;
    var b = parseInt(hex.substr(4, 2), 16) / 255;
    r = r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4);
    g = g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4);
    b = b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hex1, hex2) {
    var l1 = hexToLuminance(hex1);
    var l2 = hexToLuminance(hex2);
    var lighter = Math.max(l1, l2);
    var darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
}

function checkColorContrast() {
    try {
        var fg = document.getElementById('cc-fg-color').value;
        var bg = document.getElementById('cc-bg-color').value;
        document.getElementById('cc-fg-hex').value = fg;
        document.getElementById('cc-bg-hex').value = bg;

        var ratio = contrastRatio(fg, bg);
        document.getElementById('cc-ratio').textContent = ratio.toFixed(2) + ':1';

        var preview = document.getElementById('cc-preview');
        preview.style.backgroundColor = bg;
        preview.style.color = fg;

        function passHtml(pass) { return pass ? '<span style="color:#4caf50;font-weight:600;">PASS</span>' : '<span style="color:#f44336;font-weight:600;">FAIL</span>'; }
        document.getElementById('cc-aa-normal').innerHTML = passHtml(ratio >= 4.5);
        document.getElementById('cc-aa-large').innerHTML = passHtml(ratio >= 3);
        document.getElementById('cc-aaa-normal').innerHTML = passHtml(ratio >= 7);
        document.getElementById('cc-aaa-large').innerHTML = passHtml(ratio >= 4.5);
        document.getElementById('cc-aa-ui').innerHTML = passHtml(ratio >= 3);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function swapCCColors() {
    try {
        var fg = document.getElementById('cc-fg-color').value;
        var bg = document.getElementById('cc-bg-color').value;
        document.getElementById('cc-fg-color').value = bg;
        document.getElementById('cc-bg-color').value = fg;
        document.getElementById('cc-fg-hex').value = bg;
        document.getElementById('cc-bg-hex').value = fg;
        checkColorContrast();
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}


// --- DEV: CODE MINIFIER ---
function minifyCode() {
    try {
        var lang = document.getElementById('minify-lang').value;
        var input = document.getElementById('minify-input').value;
        if (!input.trim()) { showToast('Enter code to minify', 'error'); return; }
        var output = '';
        if (lang === 'html') {
            output = input
                .replace(/<!--[\s\S]*?-->/g, '')
                .replace(/>\s+</g, '><')
                .replace(/\s{2,}/g, ' ')
                .replace(/\n/g, ' ')
                .trim();
        } else if (lang === 'css') {
            output = input
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .replace(/\s{2,}/g, ' ')
                .replace(/\s*([{}:;,])\s*/g, '$1')
                .replace(/;}/g, '}')
                .replace(/\n/g, ' ')
                .trim();
        } else if (lang === 'js') {
            output = input
                .replace(/\/\/.*$/gm, '')
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .replace(/\s{2,}/g, ' ')
                .replace(/\s*([{}();,=+\-<>!&|?:])\s*/g, '$1')
                .replace(/\n/g, ' ')
                .trim();
        }
        document.getElementById('minify-output').value = output;

        var origSize = new Blob([input]).size;
        var miniSize = new Blob([output]).size;
        var saved = origSize - miniSize;
        var pct = origSize > 0 ? ((saved / origSize) * 100).toFixed(1) : 0;
        document.getElementById('minify-stats').classList.remove('hidden');
        document.getElementById('minify-original-size').textContent = formatSize(origSize);
        document.getElementById('minify-minified-size').textContent = formatSize(miniSize);
        document.getElementById('minify-saved').textContent = formatSize(saved) + ' (' + pct + '%)';

        showToast('Code minified!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadMinified() {
    try {
        var lang = document.getElementById('minify-lang').value;
        var output = document.getElementById('minify-output').value;
        if (!output) { showToast('Nothing to download', 'error'); return; }
        var ext = lang === 'js' ? 'js' : lang;
        var blob = new Blob([output], { type: 'text/plain' });
        downloadBlob(blob, 'minified.' + ext);
        showToast('Downloaded!');
    } catch (e) { showToast('Error: ' + e.message, 'error'); }
}


// --- DEV: MARKDOWN PREVIEW ---
function renderMarkdownPreview() {
    try {
        var md = document.getElementById('mdprev-input').value;
        if (!md) { document.getElementById('mdprev-preview').innerHTML = '<div style="color:var(--text-secondary);">Preview will appear here...</div>'; return; }
        var html = md
            .replace(/^### (.+)$/gm, '<h3>$1</h3>')
            .replace(/^## (.+)$/gm, '<h2>$1</h2>')
            .replace(/^# (.+)$/gm, '<h1>$1</h1>')
            .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
            .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.+?)\*/g, '<em>$1</em>')
            .replace(/~~(.+?)~~/g, '<del>$1</del>')
            .replace(/`(.+?)`/g, '<code style="background:var(--bg-secondary);padding:2px 5px;border-radius:3px;font-size:0.9em;">$1</code>')
            .replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" target="_blank" style="color:var(--accent);">$1</a>')
            .replace(/!\[(.+?)\]\((.+?)\)/g, '<img src="$2" alt="$1" style="max-width:100%;border-radius:4px;">')
            .replace(/^> (.+)$/gm, '<blockquote style="border-left:3px solid var(--accent);padding-left:1rem;margin:0.5rem 0;color:var(--text-secondary);">$1</blockquote>')
            .replace(/^---$/gm, '<hr style="border:none;border-top:1px solid var(--border);margin:1rem 0;">')
            .replace(/^\- (.+)$/gm, '<li>$1</li>')
            .replace(/^(\* )(.+)$/gm, '<li>$2</li>')
            .replace(/\n/g, '<br>');
        document.getElementById('mdprev-preview').innerHTML = html;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function copyMarkdownPreview() {
    try {
        var html = document.getElementById('mdprev-preview').innerHTML;
        navigator.clipboard.writeText(html).then(function() { showToast('HTML copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}


// --- DEV: API TESTER ---
function sendApiRequest() {
    try {
        var method = document.getElementById('api-method').value;
        var url = document.getElementById('api-url').value.trim();
        if (!url) { showToast('Enter a URL', 'error'); return; }

        var opts = { method: method, headers: {} };

        var headersStr = document.getElementById('api-headers').value.trim();
        if (headersStr) {
            try {
                var parsed = JSON.parse(headersStr);
                opts.headers = parsed;
            } catch (e) {
                showToast('Invalid headers JSON', 'error');
                return;
            }
        }

        var bodyStr = document.getElementById('api-body').value.trim();
        if (bodyStr && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
            opts.body = bodyStr;
        }

        showToast('Sending request...');
        document.getElementById('api-response-section').classList.remove('hidden');
        document.getElementById('api-response-status').innerHTML = '<span style="color:var(--text-secondary);">Loading...</span>';
        document.getElementById('api-response-headers').textContent = '';
        document.getElementById('api-response-body').textContent = '';

        var startTime = Date.now();
        fetch(url, opts).then(function(response) {
            var elapsed = Date.now() - startTime;
            var statusColor = response.ok ? '#4caf50' : '#f44336';
            document.getElementById('api-response-status').innerHTML =
                '<span style="font-size:1.1rem;font-weight:700;color:' + statusColor + ';">' + response.status + ' ' + response.statusText + '</span>' +
                '<span style="margin-left:1rem;color:var(--text-secondary);font-size:0.85rem;">' + elapsed + 'ms</span>';

            var hdrText = '';
            response.headers.forEach(function(val, key) { hdrText += key + ': ' + val + '\n'; });
            document.getElementById('api-response-headers').textContent = hdrText;

            return response.text();
        }).then(function(body) {
            try {
                document.getElementById('api-response-body').textContent = JSON.stringify(JSON.parse(body), null, 2);
            } catch (e) {
                document.getElementById('api-response-body').textContent = body;
            }
            showToast('Response received!');
        }).catch(function(err) {
            document.getElementById('api-response-status').innerHTML = '<span style="color:#f44336;font-weight:600;">Error: ' + err.message + '</span>';
            document.getElementById('api-response-body').textContent = 'Request failed. Check the URL and try again.';
            showToast('Request failed: ' + err.message, 'error');
        });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function copyApiResponseBody() {
    try {
        var text = document.getElementById('api-response-body').textContent;
        navigator.clipboard.writeText(text).then(function() { showToast('Response body copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}



// ================================================================
// NEW TOOLS WAVE 3 (Barcode, SVG, Favicon, SQL Gen, Unit Conv, etc.)
// ================================================================
// ================================================================
// NEW TOOLS WAVE 3 - JAVASCRIPT
// Paste all of this before the closing DOMContentLoaded in app.js
// ================================================================

// ================================================================
// 1. BARCODE GENERATOR (Code128)
// ================================================================
// Code128 Character Set B mapping: ASCII 32-127 maps to values 0-95
var CODE128B_PATTERNS = [
    '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100',
    '10001100100','11001001000','11001000100','11000100100','10110011100','10011011100','10011001110','10111001100',
    '10011101100','10011100110','11001110010','11001011100','11001001110','11011100100','11001110100','11101101110',
    '11101001100','11100101100','11100100110','11101100100','11100110100','11100110010','11011011000','11011000110',
    '11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
    '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110',
    '11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110',
    '11100010110','11101101000','11101100010','11100011010','11101111010','11001000010','11110001010','10100110000',
    '10100001100','10010110000','10010000110','10000101100','10000100110','10110010000','10110000100','10011010000',
    '10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010',
    '10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100',
    '11110010010','11011011110','11011110110','11110110110','10101111000','10100011110','10001011110','10111101000',
    '10111100010','11110101000','11110100010','10111011110','10111101110','11101011110','11110101110','11010000100',
    '11010010000','11010011100','1100011101011'
];

function code128Encode(text) {
    if (!text) return [];
    var values = [];
    // Start with Start Code B
    values.push(104);
    for (var i = 0; i < text.length; i++) {
        var code = text.charCodeAt(i);
        if (code < 32 || code > 127) code = 32; // replace out-of-range with space
        values.push(code - 32);
    }
    // Calculate checksum
    var checksum = values[0];
    for (var j = 1; j < values.length; j++) {
        checksum += values[j] * j;
    }
    values.push(checksum % 103);
    // Stop pattern
    values.push(106);
    return values;
}

function valuesToBits(values) {
    var bits = '';
    for (var i = 0; i < values.length; i++) {
        bits += CODE128B_PATTERNS[values[i]];
    }
    return bits;
}

function generateBarcode() {
    try {
        var text = document.getElementById('bc-input').value;
        if (!text) { showToast('Enter text to encode', 'error'); return; }
        var barH = parseInt(document.getElementById('bc-height').value) || 80;
        var barW = parseInt(document.getElementById('bc-barwidth').value) || 2;
        var values = code128Encode(text);
        var bits = valuesToBits(values);
        var canvas = document.getElementById('bc-canvas');
        var totalBars = bits.length;
        var padding = 20;
        canvas.width = totalBars * barW + padding * 2;
        canvas.height = barH + 40;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#000000';
        for (var b = 0; b < totalBars; b++) {
            if (bits[b] === '1') {
                ctx.fillRect(padding + b * barW, 10, barW, barH);
            }
        }
        ctx.fillStyle = '#000000';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(text, canvas.width / 2, barH + 28);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadBarcode() {
    var canvas = document.getElementById('bc-canvas');
    if (!canvas.width) { showToast('Generate a barcode first', 'error'); return; }
    canvas.toBlob(function(blob) { downloadBlob(blob, 'barcode.png'); }, 'image/png');
}

// ================================================================
// 2. SVG SHAPE GENERATOR
// ================================================================
function generateSVGShape() {
    try {
        var shape = document.getElementById('svg-shape').value;
        var size = parseInt(document.getElementById('svg-size').value) || 200;
        var fill = document.getElementById('svg-fill').value;
        var stroke = document.getElementById('svg-stroke').value;
        var sw = parseInt(document.getElementById('svg-strokewidth').value) || 2;
        var fo = parseFloat(document.getElementById('svg-fillopacity').value);
        var cx = size / 2, cy = size / 2;
        var svgContent = '';
        var attrs = ' fill="' + fill + '" fill-opacity="' + fo + '" stroke="' + stroke + '" stroke-width="' + sw + '"';
        if (shape === 'circle') {
            svgContent = '<circle cx="' + cx + '" cy="' + cy + '" r="' + (cx - sw) + '"' + attrs + '/>';
        } else if (shape === 'rect') {
            svgContent = '<rect x="' + sw + '" y="' + sw + '" width="' + (size - sw * 2) + '" height="' + (size - sw * 2) + '" rx="4"' + attrs + '/>';
        } else if (shape === 'triangle') {
            var h = size - sw * 2;
            var pts = (size / 2) + ',' + sw + ' ' + (size - sw) + ',' + (h + sw) + ' ' + sw + ',' + (h + sw);
            svgContent = '<polygon points="' + pts + '"' + attrs + '/>';
        } else if (shape === 'star') {
            var outerR = (size / 2) - sw;
            var innerR = outerR * 0.4;
            var pts2 = [];
            for (var i = 0; i < 10; i++) {
                var angle = (Math.PI / 5) * i - Math.PI / 2;
                var r = i % 2 === 0 ? outerR : innerR;
                pts2.push((cx + r * Math.cos(angle)).toFixed(2) + ',' + (cy + r * Math.sin(angle)).toFixed(2));
            }
            svgContent = '<polygon points="' + pts2.join(' ') + '"' + attrs + '/>';
        } else if (shape === 'line') {
            svgContent = '<line x1="' + sw + '" y1="' + (size - sw) + '" x2="' + (size - sw) + '" y2="' + sw + '"' + attrs + '/>';
        }
        var fullSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">\n  ' + svgContent + '\n</svg>';
        document.getElementById('svg-output').value = fullSvg;
        document.getElementById('svg-preview').innerHTML = fullSvg;
        var previewSvg = document.getElementById('svg-preview').querySelector('svg');
        if (previewSvg) {
            previewSvg.style.maxWidth = '100%';
            previewSvg.style.maxHeight = '200px';
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function copySVGCode() {
    var text = document.getElementById('svg-output').value;
    if (!text) { showToast('Generate a shape first', 'error'); return; }
    navigator.clipboard.writeText(text).then(function() { showToast('SVG code copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
}

function downloadSVG() {
    var text = document.getElementById('svg-output').value;
    if (!text) { showToast('Generate a shape first', 'error'); return; }
    var blob = new Blob([text], { type: 'image/svg+xml' });
    downloadBlob(blob, 'shape.svg');
}

// ================================================================
// 3. FAVICON GENERATOR
// ================================================================
var favSourceImage = null;

function setupFaviconGenerator() {
    setupDragDrop('fav-upload', function(files) {
        if (files.length > 0) loadFavImage(files[0]);
    });
    document.getElementById('fav-input').addEventListener('change', function(e) {
        if (e.target.files.length > 0) loadFavImage(e.target.files[0]);
    });
    document.getElementById('fav-upload').addEventListener('click', function() {
        document.getElementById('fav-input').click();
    });
}

function loadFavImage(file) {
    var reader = new FileReader();
    reader.onload = function(e) {
        var img = new Image();
        img.onload = function() {
            favSourceImage = img;
            document.getElementById('fav-src-img').src = e.target.result;
            document.getElementById('fav-preview').classList.remove('hidden');
            showToast('Image loaded!');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function generateFavicons() {
    if (!favSourceImage) { showToast('Upload an image first', 'error'); return; }
    try {
        var sizes = [];
        if (document.getElementById('fav-16').checked) sizes.push(16);
        if (document.getElementById('fav-32').checked) sizes.push(32);
        if (document.getElementById('fav-48').checked) sizes.push(48);
        if (document.getElementById('fav-180').checked) sizes.push(180);
        if (sizes.length === 0) { showToast('Select at least one size', 'error'); return; }
        showLoading();
        setTimeout(function() {
            try {
                sizes.forEach(function(sz) {
                    var canvas = document.createElement('canvas');
                    canvas.width = sz;
                    canvas.height = sz;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(favSourceImage, 0, 0, sz, sz);
                    canvas.toBlob(function(blob) {
                        downloadBlob(blob, 'favicon-' + sz + 'x' + sz + '.png');
                    }, 'image/png');
                });
                hideLoading();
                showToast(sizes.length + ' favicon(s) downloaded!');
            } catch (e) {
                hideLoading();
                showToast('Error: ' + e.message, 'error');
            }
        }, 100);
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// ================================================================
// 4. PATTERN PLACEHOLDER GENERATOR
// ================================================================
function generatePatternPlaceholder() {
    try {
        var w = parseInt(document.getElementById('pc-width').value) || 400;
        var h = parseInt(document.getElementById('pc-height').value) || 300;
        var pattern = document.getElementById('pc-pattern').value;
        var c1 = document.getElementById('pc-color1').value;
        var c2 = document.getElementById('pc-color2').value;
        var canvas = document.getElementById('pc-canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');

        // Show/hide stripe options
        var stripeWrap = document.getElementById('pc-stripe-wrap');
        if (pattern === 'stripes') stripeWrap.style.display = 'flex';
        else stripeWrap.style.display = 'none';

        if (pattern === 'solid') {
            ctx.fillStyle = c1;
            ctx.fillRect(0, 0, w, h);
        } else if (pattern === 'gradient') {
            var grad = ctx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, c1);
            grad.addColorStop(1, c2);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, w, h);
        } else if (pattern === 'noise') {
            // Parse c1 to RGB for base
            var r1 = parseInt(c1.slice(1, 3), 16);
            var g1 = parseInt(c1.slice(3, 5), 16);
            var b1 = parseInt(c1.slice(5, 7), 16);
            var imgData = ctx.createImageData(w, h);
            var d = imgData.data;
            for (var i = 0; i < d.length; i += 4) {
                var noise = Math.floor(Math.random() * 60 - 30);
                d[i] = Math.max(0, Math.min(255, r1 + noise));
                d[i + 1] = Math.max(0, Math.min(255, g1 + noise));
                d[i + 2] = Math.max(0, Math.min(255, b1 + noise));
                d[i + 3] = 255;
            }
            ctx.putImageData(imgData, 0, 0);
        } else if (pattern === 'stripes') {
            var sw = parseInt(document.getElementById('pc-stripewidth').value) || 20;
            var angle = parseInt(document.getElementById('pc-stripeangle').value) || 45;
            ctx.fillStyle = c1;
            ctx.fillRect(0, 0, w, h);
            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.rotate(angle * Math.PI / 180);
            ctx.fillStyle = c2;
            var maxDim = Math.max(w, h) * 2;
            for (var sx = -maxDim; sx < maxDim; sx += sw * 2) {
                ctx.fillRect(sx, -maxDim, sw, maxDim * 2);
            }
            ctx.restore();
        }
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function downloadPatternPlaceholder() {
    var canvas = document.getElementById('pc-canvas');
    if (!canvas.width) { showToast('Generate a pattern first', 'error'); return; }
    canvas.toBlob(function(blob) { downloadBlob(blob, 'pattern-placeholder.png'); }, 'image/png');
}

document.getElementById('pc-pattern').addEventListener('change', function() {
    var stripeWrap = document.getElementById('pc-stripe-wrap');
    var c2Wrap = document.getElementById('pc-color2-wrap');
    if (this.value === 'stripes') stripeWrap.style.display = 'flex';
    else stripeWrap.style.display = 'none';
    if (this.value === 'gradient' || this.value === 'stripes') c2Wrap.style.display = '';
    else c2Wrap.style.display = 'none';
});

// ================================================================
// 5. SQL GENERATOR
// ================================================================
var sqlParsedData = [];
var sqlParsedColumns = [];

function parseSQLInput() {
    try {
        var input = document.getElementById('sql-input').value.trim();
        var format = document.getElementById('sql-format').value;
        if (!input) { showToast('Paste some data first', 'error'); return; }
        sqlParsedData = [];
        sqlParsedColumns = [];
        if (format === 'csv') {
            var lines = input.split('\n').filter(function(l) { return l.trim(); });
            if (lines.length < 2) { showToast('Need header + at least 1 data row', 'error'); return; }
            sqlParsedColumns = parseCSVLine(lines[0]);
            for (var i = 1; i < lines.length; i++) {
                var vals = parseCSVLine(lines[i]);
                var row = {};
                for (var j = 0; j < sqlParsedColumns.length; j++) {
                    row[sqlParsedColumns[j]] = vals[j] || '';
                }
                sqlParsedData.push(row);
            }
        } else {
            var arr = JSON.parse(input);
            if (!Array.isArray(arr) || arr.length === 0) { showToast('JSON must be a non-empty array of objects', 'error'); return; }
            var colSet = {};
            arr.forEach(function(obj) {
                Object.keys(obj).forEach(function(k) { colSet[k] = true; });
            });
            sqlParsedColumns = Object.keys(colSet);
            sqlParsedData = arr;
        }
        // Show preview
        renderSQLPreview();
        document.getElementById('sql-preview').classList.remove('hidden');
        showToast(sqlParsedData.length + ' rows parsed!');
    } catch (e) {
        showToast('Parse error: ' + e.message, 'error');
    }
}

function parseCSVLine(line) {
    var result = [];
    var current = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
        var ch = line[i];
        if (inQuotes) {
            if (ch === '"' && line[i + 1] === '"') { current += '"'; i++; }
            else if (ch === '"') { inQuotes = false; }
            else { current += ch; }
        } else {
            if (ch === '"') { inQuotes = true; }
            else if (ch === ',') { result.push(current.trim()); current = ''; }
            else { current += ch; }
        }
    }
    result.push(current.trim());
    return result;
}

function renderSQLPreview() {
    var table = document.getElementById('sql-preview-table');
    var html = '<thead><tr>';
    sqlParsedColumns.forEach(function(col) {
        html += '<th style="padding:4px 8px;border:1px solid var(--border);background:var(--bg-input);font-weight:600;white-space:nowrap;">' + escapeHtml(col) + '</th>';
    });
    html += '</tr></thead><tbody>';
    var maxRows = Math.min(sqlParsedData.length, 50);
    for (var i = 0; i < maxRows; i++) {
        html += '<tr>';
        sqlParsedColumns.forEach(function(col) {
            html += '<td style="padding:4px 8px;border:1px solid var(--border);white-space:nowrap;">' + escapeHtml(String(sqlParsedData[i][col] !== undefined ? sqlParsedData[i][col] : '')) + '</td>';
        });
        html += '</tr>';
    }
    if (sqlParsedData.length > 50) html += '<tr><td colspan="' + sqlParsedColumns.length + '" style="text-align:center;padding:4px;color:var(--text-secondary);">... ' + (sqlParsedData.length - 50) + ' more rows</td></tr>';
    html += '</tbody>';
    table.innerHTML = html;
}

function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function generateSQL(mode) {
    try {
        if (sqlParsedData.length === 0) { showToast('Parse input first', 'error'); return; }
        var tableName = document.getElementById('sql-table').value.trim() || 'my_table';
        var output = '';
        if (mode === 'create' || mode === 'both') {
            output += 'CREATE TABLE ' + tableName + ' (\n';
            sqlParsedColumns.forEach(function(col, idx) {
                var sampleVal = '';
                for (var i = 0; i < sqlParsedData.length; i++) {
                    if (sqlParsedData[i][col] !== undefined && sqlParsedData[i][col] !== '') { sampleVal = sqlParsedData[i][col]; break; }
                }
                var sqlType = 'TEXT';
                if (/^-?\d+$/.test(String(sampleVal))) sqlType = 'INTEGER';
                else if (/^-?\d+\.\d+$/.test(String(sampleVal))) sqlType = 'REAL';
                output += '    ' + sanitizeSqlCol(col) + ' ' + sqlType;
                if (idx < sqlParsedColumns.length - 1) output += ',';
                output += '\n';
            });
            output += ');\n\n';
        }
        if (mode === 'insert' || mode === 'both') {
            sqlParsedData.forEach(function(row) {
                var cols = sqlParsedColumns.map(function(c) { return sanitizeSqlCol(c); }).join(', ');
                var vals = sqlParsedColumns.map(function(c) {
                    var v = row[c];
                    if (v === undefined || v === null) return 'NULL';
                    var s = String(v);
                    if (/^-?\d+$/.test(s) || /^-?\d+\.\d+$/.test(s)) return s;
                    return "'" + s.replace(/'/g, "''") + "'";
                }).join(', ');
                output += 'INSERT INTO ' + tableName + ' (' + cols + ') VALUES (' + vals + ');\n';
            });
        }
        document.getElementById('sql-output').value = output;
        showToast('SQL generated!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function sanitizeSqlCol(name) {
    var safe = name.replace(/[^a-zA-Z0-9_]/g, '_');
    if (/^[0-9]/.test(safe)) return '_' + safe;
    return safe;
}

// ================================================================
// 6. UNIT CONVERTER
// ================================================================
var UC_UNITS = {
    length: {
        'Meter': 1, 'Kilometer': 1000, 'Centimeter': 0.01, 'Millimeter': 0.001,
        'Mile': 1609.344, 'Yard': 0.9144, 'Foot': 0.3048, 'Inch': 0.0254,
        'Nautical Mile': 1852, 'Micrometer': 1e-6, 'Nanometer': 1e-9
    },
    weight: {
        'Kilogram': 1, 'Gram': 0.001, 'Milligram': 1e-6, 'Metric Ton': 1000,
        'Pound': 0.453592, 'Ounce': 0.0283495, 'Stone': 6.35029,
        'US Ton (Short)': 907.185, 'Imperial Ton (Long)': 1016.05
    },
    temperature: { 'Celsius': 'C', 'Fahrenheit': 'F', 'Kelvin': 'K' },
    speed: {
        'm/s': 1, 'km/h': 0.277778, 'mph': 0.44704,
        'Knot': 0.514444, 'ft/s': 0.3048, 'Mach': 343
    },
    area: {
        'sq meter': 1, 'sq kilometer': 1e6, 'sq centimeter': 1e-4,
        'sq millimeter': 1e-6, 'Hectare': 1e4, 'Acre': 4046.86,
        'sq mile': 2.59e6, 'sq yard': 0.836127, 'sq foot': 0.092903, 'sq inch': 0.000645
    },
    volume: {
        'Liter': 1, 'Milliliter': 0.001, 'Cubic Meter': 1000,
        'Gallon (US)': 3.78541, 'Quart (US)': 0.946353, 'Pint (US)': 0.473176,
        'Cup (US)': 0.236588, 'Fluid Ounce (US)': 0.0295735,
        'Gallon (UK)': 4.54609, 'Teaspoon (US)': 0.00492892, 'Tablespoon (US)': 0.0147868
    },
    data: {
        'Byte': 1, 'Kilobyte': 1024, 'Megabyte': 1048576, 'Gigabyte': 1073741824,
        'Terabyte': 1099511627776, 'Petabyte': 1125899906842624,
        'Bit': 0.125, 'Kilobit': 128, 'Megabit': 131072, 'Gigabit': 134217728
    }
};

function updateUnitOptions() {
    var cat = document.getElementById('uc-category').value;
    var units = Object.keys(UC_UNITS[cat]);
    var fromSel = document.getElementById('uc-from');
    var toSel = document.getElementById('uc-to');
    fromSel.innerHTML = '';
    toSel.innerHTML = '';
    units.forEach(function(u) {
        fromSel.innerHTML += '<option value="' + u + '">' + u + '</option>';
        toSel.innerHTML += '<option value="' + u + '">' + u + '</option>';
    });
    if (units.length > 1) toSel.selectedIndex = 1;
    convertUnit();
}

function convertUnit() {
    try {
        var cat = document.getElementById('uc-category').value;
        var val = parseFloat(document.getElementById('uc-value').value);
        var from = document.getElementById('uc-from').value;
        var to = document.getElementById('uc-to').value;
        if (isNaN(val)) { document.getElementById('uc-result-val').textContent = '-'; return; }
        var result;
        if (cat === 'temperature') {
            result = convertTemperature(val, UC_UNITS.temperature[from], UC_UNITS.temperature[to]);
        } else {
            var factors = UC_UNITS[cat];
            var baseVal = val * factors[from];
            result = baseVal / factors[to];
        }
        var formatted = Math.abs(result) >= 1e10 || (Math.abs(result) < 0.0001 && result !== 0)
            ? result.toExponential(6) : parseFloat(result.toPrecision(10));
        document.getElementById('uc-result-val').textContent = formatted + ' ' + to;
        document.getElementById('uc-result-formula').textContent = val + ' ' + from + ' = ' + formatted + ' ' + to;
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function convertTemperature(val, from, to) {
    var celsius;
    if (from === 'C') celsius = val;
    else if (from === 'F') celsius = (val - 32) * 5 / 9;
    else celsius = val - 273.15;
    if (to === 'C') return celsius;
    if (to === 'F') return celsius * 9 / 5 + 32;
    return celsius + 273.15;
}

function swapUnits() {
    var fromSel = document.getElementById('uc-from');
    var toSel = document.getElementById('uc-to');
    var tmp = fromSel.value;
    fromSel.value = toSel.value;
    toSel.value = tmp;
    convertUnit();
}

// ================================================================
// 7. COLOR NAMER (~150 CSS named colors)
// ================================================================
var CSS_COLORS = [
    ['aliceblue','#f0f8ff'],['antiquewhite','#faebd7'],['aqua','#00ffff'],['aquamarine','#7fffd4'],
    ['azure','#f0ffff'],['beige','#f5f5dc'],['bisque','#ffe4c4'],['black','#000000'],
    ['blanchedalmond','#ffebcd'],['blue','#0000ff'],['blueviolet','#8a2be2'],['brown','#a52a2a'],
    ['burlywood','#deb887'],['cadetblue','#5f9ea0'],['chartreuse','#7fff00'],['chocolate','#d2691e'],
    ['coral','#ff7f50'],['cornflowerblue','#6495ed'],['cornsilk','#fff8dc'],['crimson','#dc143c'],
    ['cyan','#00ffff'],['darkblue','#00008b'],['darkcyan','#008b8b'],['darkgoldenrod','#b8860b'],
    ['darkgray','#a9a9a9'],['darkgreen','#006400'],['darkgrey','#a9a9a9'],['darkkhaki','#bdb76b'],
    ['darkmagenta','#8b008b'],['darkolivegreen','#556b2f'],['darkorange','#ff8c00'],['darkorchid','#9932cc'],
    ['darkred','#8b0000'],['darksalmon','#e9967a'],['darkseagreen','#8fbc8f'],['darkslateblue','#483d8b'],
    ['darkslategray','#2f4f4f'],['darkslategrey','#2f4f4f'],['darkturquoise','#00ced1'],['darkviolet','#9400d3'],
    ['deeppink','#ff1493'],['deepskyblue','#00bfff'],['dimgray','#696969'],['dimgrey','#696969'],
    ['dodgerblue','#1e90ff'],['firebrick','#b22222'],['floralwhite','#fffaf0'],['forestgreen','#228b22'],
    ['fuchsia','#ff00ff'],['gainsboro','#dcdcdc'],['ghostwhite','#f8f8ff'],['gold','#ffd700'],
    ['goldenrod','#daa520'],['gray','#808080'],['green','#008000'],['greenyellow','#adff2f'],
    ['grey','#808080'],['honeydew','#f0fff0'],['hotpink','#ff69b4'],['indianred','#cd5c5c'],
    ['indigo','#4b0082'],['ivory','#fffff0'],['khaki','#f0e68c'],['lavender','#e6e6fa'],
    ['lavenderblush','#fff0f5'],['lawngreen','#7cfc00'],['lemonchiffon','#fffacd'],
    ['lightblue','#add8e6'],['lightcoral','#f08080'],['lightcyan','#e0ffff'],['lightgoldenrodyellow','#fafad2'],
    ['lightgray','#d3d3d3'],['lightgreen','#90ee90'],['lightgrey','#d3d3d3'],['lightpink','#ffb6c1'],
    ['lightsalmon','#ffa07a'],['lightseagreen','#20b2aa'],['lightskyblue','#87cefa'],
    ['lightslategray','#778899'],['lightslategrey','#778899'],['lightsteelblue','#b0c4de'],
    ['lightyellow','#ffffe0'],['lime','#00ff00'],['limegreen','#32cd32'],['linen','#faf0e6'],
    ['magenta','#ff00ff'],['maroon','#800000'],['mediumaquamarine','#66cdaa'],['mediumblue','#0000cd'],
    ['mediumorchid','#ba55d3'],['mediumpurple','#9370db'],['mediumseagreen','#3cb371'],
    ['mediumslateblue','#7b68ee'],['mediumspringgreen','#00fa9a'],['mediumturquoise','#48d1cc'],
    ['mediumvioletred','#c71585'],['midnightblue','#191970'],['mintcream','#f5fffa'],
    ['mistyrose','#ffe4e1'],['moccasin','#ffe4b5'],['navajowhite','#ffdead'],['navy','#000080'],
    ['oldlace','#fdf5e6'],['olive','#808000'],['olivedrab','#6b8e23'],['orange','#ffa500'],
    ['orangered','#ff4500'],['orchid','#da70d6'],['palegoldenrod','#eee8aa'],['palegreen','#98fb98'],
    ['paleturquoise','#afeeee'],['palevioletred','#db7093'],['papayawhip','#ffefd5'],
    ['peachpuff','#ffdab9'],['peru','#cd853f'],['pink','#ffc0cb'],['plum','#dda0dd'],
    ['powderblue','#b0e0e6'],['purple','#800080'],['rebeccapurple','#663399'],['red','#ff0000'],
    ['rosybrown','#bc8f8f'],['royalblue','#4169e1'],['saddlebrown','#8b4513'],['salmon','#fa8072'],
    ['sandybrown','#f4a460'],['seagreen','#2e8b57'],['seashell','#fff5ee'],['sienna','#a0522d'],
    ['silver','#c0c0c0'],['skyblue','#87ceeb'],['slateblue','#6a5acd'],['slategray','#708090'],
    ['slategrey','#708090'],['snow','#fffafa'],['springgreen','#00ff7f'],['steelblue','#4682b4'],
    ['tan','#d2b48c'],['teal','#008080'],['thistle','#d8bfd8'],['tomato','#ff6347'],
    ['turquoise','#40e0d0'],['violet','#ee82ee'],['wheat','#f5deb3'],['white','#ffffff'],
    ['whitesmoke','#f5f5f5'],['yellow','#ffff00'],['yellowgreen','#9acd32']
];

function findNearestColor() {
    var hex = document.getElementById('cn-color').value;
    document.getElementById('cn-hex').value = hex;
    doColorNameLookup(hex);
}

function findNearestColorFromHex() {
    var hex = document.getElementById('cn-hex').value.trim();
    if (!hex.startsWith('#')) hex = '#' + hex;
    if (/^#[0-9a-f]{6}$/i.test(hex)) {
        document.getElementById('cn-color').value = hex;
        doColorNameLookup(hex);
    }
}

function doColorNameLookup(hex) {
    var space = document.getElementById('cn-space').value;
    var r = parseInt(hex.slice(1, 3), 16);
    var g = parseInt(hex.slice(3, 5), 16);
    var b = parseInt(hex.slice(5, 7), 16);
    document.getElementById('cn-swatch-input').style.background = hex;
    var results = [];
    for (var i = 0; i < CSS_COLORS.length; i++) {
        var name = CSS_COLORS[i][0];
        var ch = CSS_COLORS[i][1];
        var cr = parseInt(ch.slice(1, 3), 16);
        var cg = parseInt(ch.slice(3, 5), 16);
        var cb = parseInt(ch.slice(5, 7), 16);
        var dist;
        if (space === 'rgb') {
            dist = Math.sqrt(Math.pow(r - cr, 2) + Math.pow(g - cg, 2) + Math.pow(b - cb, 2));
        } else if (space === 'lab') {
            dist = colorDistLAB(r, g, b, cr, cg, cb);
        } else {
            dist = colorDistHSL(r, g, b, cr, cg, cb);
        }
        results.push({ name: name, hex: ch, dist: dist });
    }
    results.sort(function(a, b) { return a.dist - b.dist; });
    var best = results[0];
    document.getElementById('cn-swatch-match').style.background = best.hex;
    document.getElementById('cn-name').textContent = best.name;
    document.getElementById('cn-match-hex').textContent = best.hex;
    document.getElementById('cn-distance').textContent = best.dist.toFixed(2);
    var top5Html = '';
    for (var j = 0; j < Math.min(5, results.length); j++) {
        var r2 = results[j];
        top5Html += '<div style="display:flex;align-items:center;gap:8px;margin:4px 0;padding:6px;border-radius:4px;border:1px solid var(--border);">';
        top5Html += '<div style="width:24px;height:24px;border-radius:4px;background:' + r2.hex + ';flex-shrink:0;"></div>';
        top5Html += '<span style="font-weight:500;">' + r2.name + '</span>';
        top5Html += '<span style="color:var(--text-secondary);font-size:0.8rem;margin-left:auto;">' + r2.hex + ' (dist: ' + r2.dist.toFixed(1) + ')</span>';
        top5Html += '</div>';
    }
    document.getElementById('cn-top5-list').innerHTML = top5Html;
}

function rgbToLab(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    r = r > 0.04045 ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
    g = g > 0.04045 ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
    b = b > 0.04045 ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;
    var x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    var y = (r * 0.2126729 + g * 0.7151522 + b * 0.0721750) / 1.00000;
    var z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;
    x = x > 0.008856 ? Math.pow(x, 1 / 3) : (7.787 * x) + 16 / 116;
    y = y > 0.008856 ? Math.pow(y, 1 / 3) : (7.787 * y) + 16 / 116;
    z = z > 0.008856 ? Math.pow(z, 1 / 3) : (7.787 * z) + 16 / 116;
    return [(116 * y) - 16, 500 * (x - y), 200 * (y - z)];
}

function colorDistLAB(r1, g1, b1, r2, g2, b2) {
    var lab1 = rgbToLab(r1, g1, b1);
    var lab2 = rgbToLab(r2, g2, b2);
    return Math.sqrt(Math.pow(lab1[0] - lab2[0], 2) + Math.pow(lab1[1] - lab2[1], 2) + Math.pow(lab1[2] - lab2[2], 2));
}

function rgbToHSLVals(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
        var d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        else if (max === g) h = ((b - r) / d + 2) / 6;
        else h = ((r - g) / d + 4) / 6;
    }
    return [h * 360, s * 100, l * 100];
}

function colorDistHSL(r1, g1, b1, r2, g2, b2) {
    var hsl1 = rgbToHSLVals(r1, g1, b1);
    var hsl2 = rgbToHSLVals(r2, g2, b2);
    var hDist = Math.min(Math.abs(hsl1[0] - hsl2[0]), 360 - Math.abs(hsl1[0] - hsl2[0])) / 180;
    var sDist = Math.abs(hsl1[1] - hsl2[1]) / 100;
    var lDist = Math.abs(hsl1[2] - hsl2[2]) / 100;
    return Math.sqrt(hDist * hDist * 0.5 + sDist * sDist + lDist * lDist) * 100;
}

// ================================================================
// 8. FILE SHREDDER
// ================================================================
var shredFileData = null;
var shredFileName = '';

function setupFileShredder() {
    setupDragDrop('fs-upload', function(files) {
        if (files.length > 0) loadShredFile(files[0]);
    });
    document.getElementById('fs-input').addEventListener('change', function(e) {
        if (e.target.files.length > 0) loadShredFile(e.target.files[0]);
    });
    document.getElementById('fs-upload').addEventListener('click', function() {
        document.getElementById('fs-input').click();
    });
}

function loadShredFile(file) {
    shredFileName = file.name;
    var reader = new FileReader();
    reader.onload = function(e) {
        shredFileData = new Uint8Array(e.target.result);
        document.getElementById('fs-fname').textContent = file.name;
        document.getElementById('fs-fsize').textContent = formatSize(file.size);
        document.getElementById('fs-file-info').classList.remove('hidden');
        document.getElementById('fs-progress-wrap').classList.remove('hidden');
        showToast('File loaded: ' + file.name);
    };
    reader.readAsArrayBuffer(file);
}

function shredFile() {
    if (!shredFileData) { showToast('Upload a file first', 'error'); return; }
    try {
        var passes = parseInt(document.getElementById('fs-passes').value) || 3;
        var data = new Uint8Array(shredFileData); // copy
        var totalBytes = data.length;
        var currentPass = 0;
        var chunkSize = Math.max(1, Math.floor(totalBytes / 100));
        var offset = 0;

        document.getElementById('fs-progress-wrap').classList.remove('hidden');

        function doPass() {
            currentPass++;
            offset = 0;
            document.getElementById('fs-pass-label').textContent = 'Pass ' + currentPass + '/' + passes;
            var passPattern;
            if (currentPass === 1) passPattern = 0xFF;
            else if (currentPass === 2) passPattern = 0x00;
            else passPattern = null; // random

            function writeChunk() {
                var end = Math.min(offset + chunkSize, totalBytes);
                for (var i = offset; i < end; i++) {
                    data[i] = passPattern !== null ? passPattern : (Math.random() * 256) | 0;
                }
                offset = end;
                var pct = Math.round((currentPass / passes) * 100 - ((passes - currentPass) / passes * 100 * (1 - offset / totalBytes)));
                document.getElementById('fs-progress-bar').style.width = pct + '%';
                document.getElementById('fs-status').textContent = 'Pass ' + currentPass + ': Writing ' + (passPattern !== null ? '0x' + passPattern.toString(16).toUpperCase().padStart(2, '0') : 'random') + ' at byte ' + offset + '/' + totalBytes;

                if (offset < totalBytes) {
                    requestAnimationFrame(writeChunk);
                } else {
                    if (currentPass < passes) {
                        requestAnimationFrame(doPass);
                    } else {
                        document.getElementById('fs-progress-bar').style.width = '100%';
                        document.getElementById('fs-status').textContent = 'Shredding complete! Downloading overwritten file...';
                        document.getElementById('fs-pass-label').textContent = 'Complete!';
                        var blob = new Blob([data], { type: 'application/octet-stream' });
                        downloadBlob(blob, 'SHREDDED-' + shredFileName);
                        showToast('File shredded with ' + passes + ' passes!');
                    }
                }
            }
            writeChunk();
        }
        doPass();
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

// ================================================================
// 9. TOTP GENERATOR (RFC 6238)
// ================================================================
var totpInterval = null;

function base32Decode(str) {
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    str = str.replace(/[\s=-]+/g, '').toUpperCase();
    var bits = '';
    for (var i = 0; i < str.length; i++) {
        var val = alphabet.indexOf(str[i]);
        if (val === -1) continue;
        bits += val.toString(2).padStart(5, '0');
    }
    var bytes = [];
    for (var j = 0; j + 8 <= bits.length; j += 8) {
        bytes.push(parseInt(bits.substring(j, j + 8), 2));
    }
    return new Uint8Array(bytes);
}

async function hmacSHA1(key, message) {
    var cryptoKey = await crypto.subtle.importKey(
        'raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
    );
    var sig = await crypto.subtle.sign('HMAC', cryptoKey, message);
    return new Uint8Array(sig);
}

async function generateTOTP(secret, time, digits, period) {
    var key = base32Decode(secret);
    var counter = Math.floor(time / period);
    var counterBytes = new Uint8Array(8);
    var tmp = counter;
    for (var i = 7; i >= 0; i--) {
        counterBytes[i] = tmp & 0xff;
        tmp = Math.floor(tmp / 256);
    }
    var hash = await hmacSHA1(key, counterBytes);
    var offset = hash[hash.length - 1] & 0x0f;
    var code = ((hash[offset] & 0x7f) << 24) |
               ((hash[offset + 1] & 0xff) << 16) |
               ((hash[offset + 2] & 0xff) << 8) |
               (hash[offset + 3] & 0xff);
    var modulus = Math.pow(10, digits);
    code = code % modulus;
    return code.toString().padStart(digits, '0');
}

async function updateTOTP() {
    try {
        var secret = document.getElementById('totp-secret').value.trim();
        if (!secret) {
            document.getElementById('totp-code').textContent = '------';
            document.getElementById('totp-countdown').textContent = '-';
            document.getElementById('totp-timer-bar').style.width = '0%';
            return;
        }
        var digits = parseInt(document.getElementById('totp-digits').value) || 6;
        var period = parseInt(document.getElementById('totp-period').value) || 30;
        var now = Math.floor(Date.now() / 1000);
        var code = await generateTOTP(secret, now, digits, period);
        document.getElementById('totp-code').textContent = code.substring(0, 3) + ' ' + code.substring(3);
        var remaining = period - (now % period);
        document.getElementById('totp-countdown').textContent = remaining;
        document.getElementById('totp-timer-bar').style.width = ((remaining / period) * 100) + '%';
    } catch (e) {
        document.getElementById('totp-code').textContent = 'ERROR';
        showToast('TOTP error: ' + e.message, 'error');
    }
}

function startTOTP() {
    if (totpInterval) clearInterval(totpInterval);
    updateTOTP();
    totpInterval = setInterval(updateTOTP, 1000);
}

function copyTOTP() {
    var code = document.getElementById('totp-code').textContent.replace(/\s/g, '');
    if (!code || code === '------' || code === 'ERROR') { showToast('Generate a token first', 'error'); return; }
    navigator.clipboard.writeText(code).then(function() { showToast('TOTP token copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
}

// ================================================================
// 10. DICEWARE PASSPHRASE GENERATOR
// ================================================================
// Compact Diceware wordlist (2048 words - standard EFF list subset)
var DICEWARE_WORDS = [
    'abacus','abandon','ability','able','about','above','absent','absorb','abstract','absurd',
    'abuse','access','accident','account','accuse','achieve','acid','acoustic','acquire','across',
    'act','action','actor','actress','actual','adapt','add','addict','address','adjust',
    'admit','adult','advance','advice','aerobic','affair','afford','afraid','again','age',
    'agent','agree','ahead','aim','air','airport','aisle','alarm','album','alcohol',
    'alert','alien','all','alley','allow','almost','alone','alpha','already','also',
    'alter','always','amateur','amazing','among','amount','amused','analyst','anchor','ancient',
    'anger','angle','angry','animal','ankle','announce','annual','another','answer','antenna',
    'antique','anxiety','any','apart','apology','appear','apple','approve','april','arch',
    'arctic','area','arena','argue','arm','armed','armor','army','around','arrange',
    'arrest','arrive','arrow','art','artefact','artist','artwork','ask','aspect','assault',
    'asset','assist','assume','asthma','athlete','atom','attack','attend','attitude','attract',
    'auction','audit','august','aunt','author','auto','autumn','average','avocado','avoid',
    'awake','aware','awesome','awful','awkward','axis','baby','bachelor','bacon','badge',
    'bag','balance','balcony','ball','bamboo','banana','banner','bar','barely','bargain',
    'barrel','base','basic','basket','battle','beach','bean','beauty','because','become',
    'beef','before','begin','behave','behind','believe','below','belt','bench','benefit',
    'best','betray','better','between','beyond','bicycle','bid','bike','bind','biology',
    'bird','birth','bitter','black','blade','blame','blanket','blast','bleak','bless',
    'blind','blood','blossom','blow','blue','blur','blush','board','boat','body',
    'boil','bomb','bone','bonus','book','boost','border','boring','borrow','boss',
    'bottom','bounce','box','boy','bracket','brain','brand','brass','brave','bread',
    'breeze','brick','bridge','brief','bright','bring','brisk','broccoli','broken','bronze',
    'broom','brother','brown','brush','bubble','buddy','budget','buffalo','build','bulb',
    'bulk','bullet','bundle','bunny','burden','burger','burst','bus','business','busy',
    'butter','buyer','buzz','cabbage','cabin','cable','cactus','cage','cake','call',
    'calm','camera','camp','can','canal','cancel','candy','cannon','canoe','canvas',
    'canyon','capable','capital','captain','car','carbon','card','cargo','carpet','carry',
    'cart','case','cash','casino','castle','casual','cat','catalog','catch','category',
    'cattle','caught','cause','caution','cave','ceiling','celery','cement','census','century',
    'cereal','certain','chair','chalk','champion','change','chaos','chapter','charge','chase',
    'cheap','check','cheese','chef','cherry','chest','chicken','chief','child','chimney',
    'choice','choose','chronic','chuckle','chunk','churn','citizen','city','civil','claim',
    'clap','clarify','claw','clay','clean','clerk','clever','click','client','cliff',
    'climb','clinic','clip','clock','clog','close','cloth','cloud','clown','club',
    'clump','cluster','clutch','coach','coast','coconut','code','coffee','coil','coin',
    'collect','color','column','combine','come','comfort','comic','common','company','concert',
    'conduct','confirm','congress','connect','consider','control','convince','cook','cool','copper',
    'copy','coral','core','corn','correct','cost','cotton','couch','country','couple',
    'course','cousin','cover','coyote','crack','cradle','craft','cram','crane','crash',
    'crater','crawl','crazy','cream','credit','creek','crew','cricket','crime','crisp',
    'critic','crop','cross','crouch','crowd','crucial','cruel','cruise','crumble','crush',
    'cry','crystal','cube','culture','cup','cupboard','curious','current','curtain','curve',
    'cushion','custom','cute','cycle','dad','damage','damp','dance','danger','daring',
    'dash','daughter','dawn','day','deal','debate','debris','decade','december','decide',
    'decline','decorate','decrease','deer','defense','define','defy','degree','delay','deliver',
    'demand','demise','denial','dentist','deny','depart','depend','deposit','depth','deputy',
    'derive','describe','desert','design','desk','despair','destroy','detail','detect','develop',
    'device','devote','diagram','dial','diamond','diary','dice','diesel','diet','differ',
    'digital','dignity','dilemma','dinner','dinosaur','direct','dirt','disagree','discover','disease',
    'dish','dismiss','disorder','display','distance','divert','divide','divorce','dizzy','doctor',
    'document','dog','doll','dolphin','domain','donate','donkey','donor','door','dose',
    'double','dove','draft','dragon','drama','drastic','draw','dream','dress','drift',
    'drill','drink','drip','drive','drop','drum','dry','duck','dumb','dune',
    'during','dust','dutch','duty','dwarf','dynamic','eager','eagle','early','earn',
    'earth','easily','east','easy','echo','ecology','economy','edge','edit','educate',
    'effort','egg','eight','either','elbow','elder','electric','elegant','element','elephant',
    'elevator','elite','else','embark','embody','embrace','emerge','emotion','employ','empower',
    'empty','enable','encourage','end','endless','endorse','enemy','energy','enforce','engage',
    'engine','enhance','enjoy','enlist','enough','enrich','enroll','ensure','enter','entire',
    'entry','envelope','episode','equal','equip','era','erase','erode','erosion','error',
    'erupt','escape','essay','essence','estate','eternal','ethics','evidence','evil','evoke',
    'evolve','exact','example','excess','exchange','excite','exclude','excuse','execute','exercise',
    'exhaust','exhibit','exile','exist','exit','exotic','expand','expect','expire','explain',
    'expose','express','extend','extra','eye','eyebrow','fabric','face','faculty','fade',
    'faint','faith','fall','false','fame','family','famous','fan','fancy','fantasy',
    'farm','fashion','fat','fatal','father','fatigue','fault','favorite','feature','february',
    'federal','fee','feed','feel','female','fence','festival','fetch','fever','few',
    'fiber','fiction','field','figure','file','film','filter','final','find','fine',
    'finger','finish','fire','firm','fiscal','fish','fit','fitness','fix','flag',
    'flame','flash','flat','flavor','flee','flight','flip','float','flock','floor',
    'flower','fluid','flush','fly','foam','focus','fog','foil','fold','follow',
    'food','foot','force','forest','forget','fork','fortune','forum','forward','fossil',
    'foster','found','fox','fragile','frame','frequent','fresh','friend','fringe','frog',
    'front','frost','frown','frozen','fruit','fuel','fun','funny','furnace','fury',
    'future','gadget','gain','galaxy','gallery','game','gap','garage','garbage','garden',
    'garlic','garment','gas','gasp','gate','gather','gauge','gaze','general','genius',
    'genre','gentle','genuine','gesture','ghost','giant','gift','giggle','ginger','giraffe',
    'girl','give','glad','glance','glare','glass','glide','glimpse','globe','gloom',
    'glory','glove','glow','glue','goat','goddess','gold','good','goose','gorilla',
    'gospel','gossip','govern','gown','grab','grace','grain','grant','grape','grass',
    'gravity','great','green','grid','grief','grit','grocery','group','grow','grunt',
    'guard','guess','guide','guilt','guitar','gun','gym','habit','hair','half',
    'hammer','hamster','hand','happy','harbor','hard','harsh','harvest','hat','have',
    'hawk','hazard','head','health','heart','heavy','hedgehog','height','hello','helmet',
    'help','hen','hero','hip','hire','history','hobby','hockey','hold','hole',
    'holiday','hollow','home','honey','hood','hope','horn','horror','horse','hospital',
    'host','hotel','hour','hover','hub','huge','human','humble','humor','hundred',
    'hungry','hunt','hurdle','hurry','hurt','husband','hybrid','ice','icon','idea',
    'identify','idle','ignore','ill','illegal','illness','image','imitate','immense','immune',
    'impact','impose','improve','impulse','inch','include','income','increase','index','indicate',
    'indoor','industry','infant','inflict','inform','initial','inject','inmate','inner','innocent',
    'input','inquiry','insane','insect','inside','inspire','install','intact','interest','into',
    'invest','invite','involve','iron','island','isolate','issue','item','ivory','jacket',
    'jaguar','jar','jazz','jealous','jeans','jelly','jewel','job','join','joke',
    'journey','joy','judge','juice','jump','jungle','junior','junk','just','kangaroo',
    'keen','keep','ketchup','key','kick','kid','kidney','kind','kingdom','kiss',
    'kit','kitchen','kite','kitten','kiwi','knee','knife','knock','know','lab',
    'label','labor','ladder','lady','lake','lamp','language','laptop','large','later',
    'latin','laugh','laundry','lava','law','lawn','lawsuit','layer','lazy','leader',
    'leaf','learn','leave','lecture','left','leg','legal','legend','leisure','lemon',
    'lend','length','lens','leopard','lesson','letter','level','liberty','library','license',
    'life','lift','light','like','limb','limit','link','lion','liquid','list',
    'little','live','lizard','load','loan','lobster','local','lock','logic','lonely',
    'long','loop','lottery','loud','lounge','love','loyal','lucky','luggage','lumber',
    'lunar','lunch','luxury','lyrics','machine','mad','magic','magnet','maid','mail',
    'main','major','make','mammal','man','manage','mandate','mango','mansion','manual',
    'maple','marble','march','margin','marine','market','marriage','mask','mass','master',
    'match','material','math','matrix','matter','maximum','maze','meadow','mean','measure',
    'meat','mechanic','medal','media','melody','melt','member','memory','mention','menu',
    'mercy','merge','merit','merry','mesh','message','metal','method','middle','midnight',
    'milk','million','mimic','mind','minimum','minor','minute','miracle','mirror','misery',
    'miss','mistake','mix','mixed','mixture','mobile','model','modify','mom','moment',
    'monitor','monkey','monster','month','moon','moral','more','morning','mosquito','mother',
    'motion','motor','mountain','mouse','move','movie','much','muffin','mule','multiply',
    'muscle','museum','mushroom','music','must','mutual','myself','mystery','myth','naive',
    'name','napkin','narrow','nasty','nation','nature','near','neck','need','negative',
    'neglect','neither','nephew','nerve','nest','net','network','neutral','never','news',
    'next','nice','night','noble','noise','nominee','noodle','normal','north','nose',
    'notable','nothing','notice','novel','now','nuclear','number','nurse','nut','oak',
    'obey','object','oblige','obscure','observe','obtain','obvious','occur','ocean','october',
    'odor','off','offer','office','often','oil','okay','old','olive','olympic',
    'omit','once','one','onion','online','only','open','opera','opinion','oppose',
    'option','orange','orbit','orchard','order','ordinary','organ','orient','original','orphan',
    'ostrich','other','outdoor','outer','output','outside','oval','oven','over','own',
    'owner','oxygen','oyster','ozone','pact','paddle','page','pair','palace','palm',
    'panda','panel','panic','panther','paper','parade','parent','park','parrot','party',
    'pass','patch','path','patient','patrol','pattern','pause','pave','payment','peace',
    'peanut','pear','peasant','pelican','pen','penalty','pencil','people','pepper','perfect',
    'permit','person','pet','phone','photo','phrase','physical','piano','picnic','picture',
    'piece','pig','pigeon','pill','pilot','pink','pioneer','pipe','pistol','pitch',
    'pizza','place','planet','plastic','plate','play','please','pledge','pluck','plug',
    'plunge','poem','poet','point','polar','pole','police','pond','pony','pool',
    'popular','portion','position','possible','post','potato','pottery','poverty','powder','power',
    'practice','praise','predict','prefer','prepare','present','pretty','prevent','price','pride',
    'primary','print','priority','prison','private','prize','problem','process','produce','profit',
    'program','project','promote','proof','property','prosper','protect','proud','provide','public',
    'pudding','pull','pulp','pulse','pumpkin','punch','pupil','puppy','purchase','purity',
    'purpose','purse','push','put','puzzle','pyramid','quality','quantum','quarter','question',
    'quick','quit','quiz','quote','rabbit','raccoon','race','rack','radar','radio',
    'rage','rail','rain','raise','rally','ramp','ranch','random','range','rapid',
    'rare','rate','rather','raven','raw','razor','ready','real','reason','rebel',
    'rebuild','recall','receive','recipe','record','recycle','reduce','reflect','reform','region',
    'regret','regular','reject','relax','release','relief','rely','remain','remember','remind',
    'remove','render','renew','rent','reopen','repair','repeat','replace','report','require',
    'rescue','resemble','resist','resource','response','result','retire','retreat','return','reunion',
    'reveal','review','reward','rhythm','rib','ribbon','rice','rich','ride','ridge',
    'rifle','right','rigid','ring','riot','ripple','risk','ritual','rival','river',
    'road','roast','robot','robust','rocket','romance','roof','rookie','room','rose',
    'rotate','rough','round','route','royal','rubber','rude','rug','rule','run',
    'runway','rural','sad','saddle','sadness','safe','sail','salad','salmon','salon',
    'salt','salute','same','sample','sand','satisfy','satoshi','sauce','sausage','save',
    'say','scale','scan','scare','scatter','scene','scheme','school','science','scissors',
    'scorpion','scout','scrap','screen','script','scrub','sea','search','season','seat',
    'second','secret','section','security','seed','seek','segment','select','sell','seminar',
    'senior','sense','sentence','series','service','session','settle','setup','seven','shadow',
    'shaft','shallow','share','shed','shell','sheriff','shield','shift','shine','ship',
    'shiver','shock','shoe','shoot','shop','short','shoulder','shove','shrimp','shrug',
    'shuffle','shy','sibling','sick','side','siege','sight','sign','silent','silk',
    'silly','silver','similar','simple','since','sing','siren','sister','situate','six',
    'size','skate','sketch','ski','skill','skin','skirt','skull','slab','slam',
    'sleep','slender','slice','slide','slight','slim','slogan','slot','slow','slush',
    'small','smart','smile','smoke','smooth','snack','snake','snap','sniff','snow',
    'soap','soccer','social','sock','soda','soft','solar','soldier','solid','solution',
    'solve','someone','song','soon','sorry','sort','soul','sound','soup','source',
    'south','space','spare','spatial','spawn','speak','special','speed','spell','spend',
    'sphere','spice','spider','spike','spin','spirit','split','sponsor','spoon','sport',
    'spot','spray','spread','spring','spy','square','squeeze','squirrel','stable','stadium',
    'staff','stage','stairs','stamp','stand','start','state','stay','steak','steel',
    'stem','step','stereo','stick','still','sting','stock','stomach','stone','stool',
    'story','stove','strategy','street','strike','strong','struggle','student','stuff','stumble',
    'style','subject','submit','subway','success','such','sudden','suffer','sugar','suggest',
    'suit','summer','sun','sunny','sunset','super','supply','supreme','sure','surface',
    'surge','surprise','surround','survey','suspect','sustain','swallow','swamp','swap','swarm',
    'swear','sweet','swim','swing','switch','sword','symbol','symptom','syrup','system',
    'table','tackle','tag','tail','talent','talk','tank','tape','target','task',
    'taste','tattoo','taxi','teach','team','tell','ten','tenant','tennis','tent',
    'term','test','text','thank','that','theme','then','theory','there','they',
    'thing','this','thought','three','thrive','throw','thumb','thunder','ticket','tide',
    'tiger','tilt','timber','time','tiny','tip','tired','tissue','title','toast',
    'tobacco','today','toddler','toe','together','toilet','token','tomato','tomorrow','tone',
    'tongue','tonight','tool','tooth','top','topic','topple','torch','tornado','tortoise',
    'toss','total','tourist','toward','tower','town','toy','track','trade','traffic',
    'tragic','train','transfer','trap','trash','travel','tray','treat','tree','trend',
    'trial','tribe','trick','trigger','trim','trip','trophy','trouble','truck','true',
    'truly','trumpet','trust','truth','try','tube','tuna','tunnel','turkey','turn',
    'turtle','twelve','twenty','twice','twin','twist','two','type','typical','ugly',
    'umbrella','unable','unaware','uncle','uncover','under','undo','unfair','unfold','unhappy',
    'uniform','union','unique','unit','universe','unknown','unlock','until','unusual','unveil',
    'update','upgrade','uphold','upon','upper','upset','urban','usage','use','used',
    'useful','useless','usual','utility','vacant','vacuum','vague','valid','valley','valve',
    'van','vanish','vapor','various','vast','vault','vehicle','velvet','vendor','venture',
    'venue','verb','verify','version','very','vessel','veteran','viable','vibrant','vicious',
    'victory','video','view','village','vintage','violin','virtual','virus','visa','visit',
    'visual','vital','vivid','vocal','voice','void','volcano','volume','vote','voyage',
    'wage','wagon','wait','walk','wall','walnut','want','warfare','warm','warrior',
    'wash','wasp','waste','water','wave','way','wealth','weapon','wear','weasel',
    'weather','web','wedding','weekend','weird','welcome','well','west','wet','whale',
    'what','wheat','wheel','when','where','whip','whisper','wide','width','wife',
    'wild','will','win','window','wine','wing','wink','winner','winter','wire',
    'wisdom','wise','wish','witness','wolf','woman','wonder','wood','wool','word',
    'work','world','worry','worth','wrap','wreck','wrestle','wrist','write','wrong',
    'yard','year','yellow','you','young','youth','zebra','zero','zone','zoo'
];

function generateDiceware() {
    try {
        var count = parseInt(document.getElementById('dw-count').value) || 6;
        var sep = document.getElementById('dw-separator').value;
        var capitalize = document.getElementById('dw-capitalize').checked;
        var addNumber = document.getElementById('dw-numbers').checked;
        var words = [];
        for (var i = 0; i < count; i++) {
            var idx = Math.floor(Math.random() * DICEWARE_WORDS.length);
            var word = DICEWARE_WORDS[idx];
            if (capitalize) word = word.charAt(0).toUpperCase() + word.slice(1);
            words.push(word);
        }
        if (addNumber) {
            var num = Math.floor(Math.random() * 100);
            var numIdx = Math.floor(Math.random() * words.length);
            words.splice(numIdx, 0, String(num));
        }
        var passphrase = words.join(sep);
        var entropy = Math.round(count * Math.log2(2048));
        document.getElementById('dw-passphrase').textContent = passphrase;
        document.getElementById('dw-entropy').textContent = entropy + ' bits';
        document.getElementById('dw-wordcount').textContent = count + (addNumber ? ' words + 1 number' : ' words');
        document.getElementById('dw-result').classList.remove('hidden');
        showToast('Passphrase generated!');
    } catch (e) {
        showToast('Error: ' + e.message, 'error');
    }
}

function copyDiceware() {
    var text = document.getElementById('dw-passphrase').textContent;
    if (!text) { showToast('Generate a passphrase first', 'error'); return; }
    navigator.clipboard.writeText(text).then(function() { showToast('Passphrase copied!'); }).catch(function() { showToast('Copy failed', 'error'); });
}

// ================================================================
// AUDIO FORMAT CONVERTER
// ================================================================
var audioConvertFile = null;
var audioConvertBuffer = null;

function setupAudioConvertDragDrop() {
    var zone = document.getElementById('audioconvert-upload');
    var input = document.getElementById('audioconvert-input');
    if (!zone || !input) return;
    zone.addEventListener('click', function() { input.click(); });
    zone.addEventListener('dragover', function(e) { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', function() { zone.classList.remove('dragover'); });
    zone.addEventListener('drop', function(e) { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadAudioConvertFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', function(e) { if (e.target.files[0]) loadAudioConvertFile(e.target.files[0]); });
}

function loadAudioConvertFile(file) {
    if (!file.type.startsWith('audio/')) { showToast('Please select an audio file', 'error'); return; }
    audioConvertFile = file;
    document.getElementById('audioconvert-filename').textContent = file.name;
    document.getElementById('audioconvert-meta').textContent = 'Size: ' + formatSize(file.size) + ' | Type: ' + file.type;
    document.getElementById('audioconvert-info').classList.remove('hidden');
    document.getElementById('audioconvert-options').classList.remove('hidden');
    document.getElementById('audioconvert-btn').style.display = '';
    document.getElementById('audioconvert-btn').disabled = false;
    document.getElementById('audioconvert-progress').classList.add('hidden');
    audioConvertBuffer = null;
}

async function executeAudioConvert() {
    if (!audioConvertFile) return;
    var fmt = document.getElementById('audioconvert-format').value;
    var btn = document.getElementById('audioconvert-btn');
    var progress = document.getElementById('audioconvert-progress');
    var bar = document.getElementById('audioconvert-bar');
    var status = document.getElementById('audioconvert-status');

    btn.disabled = true;
    progress.classList.remove('hidden');
    bar.style.width = '10%';
    status.textContent = 'Decoding audio...';

    try {
        if (!audioConvertBuffer) {
            var actx = new (window.AudioContext || window.webkitAudioContext)();
            var arrayBuf = await audioConvertFile.arrayBuffer();
            audioConvertBuffer = await actx.decodeAudioData(arrayBuf);
        }
        bar.style.width = '40%';
        status.textContent = 'Encoding ' + fmt.toUpperCase() + '...';

        var blob;
        if (fmt === 'wav') {
            blob = encodeWavBlob(audioConvertBuffer);
        } else if (fmt === 'webm') {
            blob = await encodeAudioToWebM(audioConvertBuffer);
        }

        bar.style.width = '100%';
        status.textContent = 'Done!';

        var ext = fmt === 'wav' ? '.wav' : '.webm';
        var mime = fmt === 'wav' ? 'audio/wav' : 'audio/webm';
        downloadBlob(blob, audioConvertFile.name.replace(/\.[^.]+$/, '') + ext);
        showToast('Audio converted to ' + fmt.toUpperCase() + '!');
    } catch (e) {
        showToast('Conversion failed: ' + e.message, 'error');
        bar.style.width = '0%';
        status.textContent = 'Failed';
    }
    btn.disabled = false;
}

function encodeWavBlob(audioBuffer) {
    var numCh = audioBuffer.numberOfChannels;
    var sr = audioBuffer.sampleRate;
    var len = audioBuffer.length;
    var bytesPerSample = 2;
    var blockAlign = numCh * bytesPerSample;
    var dataSize = len * blockAlign;
    var bufSize = 44 + dataSize;
    var buf = new ArrayBuffer(bufSize);
    var view = new DataView(buf);

    function writeStr(offset, str) {
        for (var i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    }

    writeStr(0, 'RIFF');
    view.setUint32(4, bufSize - 8, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, numCh, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * blockAlign, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, dataSize, true);

    var channels = [];
    for (var c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));

    var offset = 44;
    for (var i = 0; i < len; i++) {
        for (var c = 0; c < numCh; c++) {
            var sample = Math.max(-1, Math.min(1, channels[c][i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
            offset += 2;
        }
    }
    return new Blob([buf], { type: 'audio/wav' });
}

async function encodeAudioToWebM(audioBuffer) {
    return new Promise(function(resolve, reject) {
        var actx = new (window.AudioContext || window.webkitAudioContext)();
        var src = actx.createBufferSource();
        src.buffer = audioBuffer;

        var mimeType = 'audio/webm;codecs=opus';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'audio/webm';
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                mimeType = 'audio/ogg;codecs=opus';
                if (!MediaRecorder.isTypeSupported(mimeType)) {
                    reject(new Error('Browser does not support audio WebM/OGG encoding'));
                    return;
                }
            }
        }

        var dest = actx.createMediaStreamDestination();
        src.connect(dest);

        var recorder = new MediaRecorder(dest.stream, { mimeType: mimeType });
        var chunks = [];

        recorder.ondataavailable = function(e) {
            if (e.data.size > 0) chunks.push(e.data);
        };

        recorder.onstop = function() {
            resolve(new Blob(chunks, { type: mimeType }));
            actx.close();
        };

        recorder.onerror = function(e) { reject(e.error); actx.close(); };

        recorder.start();
        src.start(0);
        src.onended = function() {
            setTimeout(function() { recorder.stop(); }, 100);
        };
    });
}

// ================================================================
// VIDEO FORMAT CONVERTER
// ================================================================
var vidConvertFile = null;

function setupVidConvertDragDrop() {
    var zone = document.getElementById('vidconvert-upload');
    var input = document.getElementById('vidconvert-input');
    if (!zone || !input) return;
    zone.addEventListener('click', function() { input.click(); });
    zone.addEventListener('dragover', function(e) { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', function() { zone.classList.remove('dragover'); });
    zone.addEventListener('drop', function(e) { e.preventDefault(); zone.classList.remove('dragover'); if (e.dataTransfer.files[0]) loadVidConvertFile(e.dataTransfer.files[0]); });
    input.addEventListener('change', function(e) { if (e.target.files[0]) loadVidConvertFile(e.target.files[0]); });
}

function loadVidConvertFile(file) {
    if (!file.type.startsWith('video/')) { showToast('Please select a video file', 'error'); return; }
    vidConvertFile = file;
    document.getElementById('vidconvert-filename').textContent = file.name;
    var url = URL.createObjectURL(file);
    var vid = document.getElementById('vidconvert-video');
    vid.src = url;
    document.getElementById('vidconvert-preview').classList.remove('hidden');
    vid.onloadedmetadata = function() {
        document.getElementById('vidconvert-meta').textContent =
            'Size: ' + formatSize(file.size) + ' | ' +
            vid.videoWidth + ' x ' + vid.videoHeight + ' | ' +
            vid.duration.toFixed(1) + 's | ' + file.type;
    };
    document.getElementById('vidconvert-options').classList.remove('hidden');
    document.getElementById('vidconvert-btn').style.display = '';
    document.getElementById('vidconvert-btn').disabled = false;
    document.getElementById('vidconvert-progress').classList.add('hidden');
}

async function executeVidConvert() {
    if (!vidConvertFile) return;
    var fmt = document.getElementById('vidconvert-format').value;
    var quality = document.getElementById('vidconvert-quality').value;
    var btn = document.getElementById('vidconvert-btn');
    var progress = document.getElementById('vidconvert-progress');
    var bar = document.getElementById('vidconvert-bar');
    var status = document.getElementById('vidconvert-status');

    btn.disabled = true;
    progress.classList.remove('hidden');
    bar.style.width = '5%';
    status.textContent = 'Loading video...';

    try {
        var vid = document.getElementById('vidconvert-video');
        vid.currentTime = 0;

        await new Promise(function(resolve) {
            vid.onseeked = resolve;
        });

        bar.style.width = '10%';
        status.textContent = 'Preparing conversion...';

        var mimeType = 'video/webm;codecs=vp8';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
            mimeType = 'video/webm';
            if (!MediaRecorder.isTypeSupported(mimeType)) {
                throw new Error('Browser does not support video WebM encoding');
            }
        }

        var bitrateMap = { high: 5000000, medium: 2500000, low: 1000000 };
        var videoBitsPerSecond = bitrateMap[quality] || 2500000;

        var canvas = document.createElement('canvas');
        canvas.width = vid.videoWidth;
        canvas.height = vid.videoHeight;
        var ctx = canvas.getContext('2d');

        var stream = canvas.captureStream(30);

        if (vid.mozCaptureStream) {
            stream = vid.mozCaptureStream(30);
        } else if (vid.captureStream) {
            try { stream = vid.captureStream(30); } catch(e) { stream = canvas.captureStream(30); }
        }

        var recorder = new MediaRecorder(stream, {
            mimeType: mimeType,
            videoBitsPerSecond: videoBitsPerSecond
        });

        var chunks = [];
        recorder.ondataavailable = function(e) {
            if (e.data.size > 0) chunks.push(e.data);
        };

        var duration = vid.duration;
        var startTime = Date.now();

        recorder.onstop = function() {
            var blob = new Blob(chunks, { type: mimeType });
            bar.style.width = '100%';
            status.textContent = 'Done! (' + formatSize(blob.size) + ')';
            downloadBlob(blob, vidConvertFile.name.replace(/\.[^.]+$/, '') + '.webm');
            showToast('Video converted to WebM!');
            btn.disabled = false;
        };

        recorder.onerror = function(e) {
            showToast('Conversion failed: ' + e.error.message, 'error');
            btn.disabled = false;
            progress.classList.add('hidden');
        };

        recorder.start(100);
        vid.play();

        function drawFrame() {
            if (vid.paused || vid.ended) {
                recorder.stop();
                vid.pause();
                return;
            }
            ctx.drawImage(vid, 0, 0, canvas.width, canvas.height);
            var pct = Math.min(95, (vid.currentTime / duration) * 95);
            bar.style.width = pct + '%';
            status.textContent = 'Converting... ' + vid.currentTime.toFixed(1) + 's / ' + duration.toFixed(1) + 's';
            requestAnimationFrame(drawFrame);
        }
        drawFrame();
    } catch (e) {
        showToast('Conversion failed: ' + e.message, 'error');
        bar.style.width = '0%';
        status.textContent = 'Failed';
        btn.disabled = false;
    }
}

// Initialize converters
setupAudioConvertDragDrop();
setupVidConvertDragDrop();

// ================================================================
// UI ENHANCEMENTS (Search, Favorites, Shortcuts, Theme, Sidebar)
// ================================================================
/* ================================================================
    UI ENHANCEMENTS -- JavaScript for Aracs PRO T♾️LS
   Load AFTER app.js
   ================================================================ */
(function () {
    'use strict';

    /*  Category Mapping (keys for sidebar + shortcuts)  */
    var CATEGORIES = [
        { key: 'pdf-tools',           label: 'PDF Tools',           keys: ['pdf'] },
        { key: 'image-tools',         label: 'Image Tools',         keys: ['image'] },
        { key: 'video-tools',         label: 'Video Tools',         keys: ['video'] },
        { key: 'audio-tools',         label: 'Audio Tools',         keys: ['audio'] },
        { key: 'text-tools',          label: 'Text Tools',          keys: ['text'] },
        { key: 'dev-tools',           label: 'Developer Tools',     keys: ['developer', 'dev'] },
        { key: 'generators',          label: 'Generators',          keys: ['generator'] },
        { key: 'data-conversion',     label: 'Data Conversion',     keys: ['data', 'conversion'] },
        { key: 'privacy',             label: 'Privacy & Security',  keys: ['privacy', 'security'] },
        { key: 'additional-image-tools', label: 'Additional Image Tools', keys: ['additional'] }
    ];

    var STORAGE_KEY_FAVS = 'djt_favorites';
    var STORAGE_KEY_THEME = 'djt_theme';
    var STORAGE_KEY_RECENT = 'djt_recent';
    var MAX_RECENT = 8;

    /*  Tool metadata cache (populated on init)  */
    var toolMeta = []; // { el, id, name, desc, category, catLabel }

    /*  Utilities  */
    function $(sel, ctx) { return (ctx || document).querySelector(sel); }
    function $$(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }

    function getFavorites() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY_FAVS)) || []; }
        catch (e) { return []; }
    }

    function saveFavorites(arr) {
        localStorage.setItem(STORAGE_KEY_FAVS, JSON.stringify(arr));
    }

    function getRecent() {
        try { return JSON.parse(localStorage.getItem(STORAGE_KEY_RECENT)) || []; }
        catch (e) { return []; }
    }

    function saveRecent(arr) {
        localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(arr));
    }

    function trackRecent(toolId) {
        if (!toolId) return;
        var recent = getRecent().filter(function (id) { return id !== toolId; });
        recent.unshift(toolId);
        if (recent.length > MAX_RECENT) recent = recent.slice(0, MAX_RECENT);
        saveRecent(recent);
        window._recentUpdated = true;
    }

    /* Expose to global scope for use in showTool() */
    window.trackRecent = trackRecent;

    /* ================================================================
       1. TOOL SEARCH BAR
       ================================================================ */
    function initSearch() {
        var input = $('#search-input');
        var noResults = $('#no-results');
        if (!input) return;

        /* Build tool metadata from every tool-card */
        $$('.tool-card').forEach(function (card) {
            var h3 = $('h3', card);
            var p = $('p', card);
            var onclick = card.getAttribute('onclick') || '';
            var idMatch = onclick.match(/showTool\(['"]([^'"]+)['"]\)/);
            var toolId = idMatch ? idMatch[1] : '';
            var name = h3 ? h3.textContent.trim() : '';
            var desc = p ? p.textContent.trim() : '';

            /* Determine category from parent section */
            var sectionTitle = card.closest('.tools-grid')
                ? card.closest('.tools-grid').previousElementSibling
                : null;
            var catLabel = sectionTitle ? sectionTitle.textContent.trim() : '';
            var catLower = catLabel.toLowerCase();

            toolMeta.push({
                el: card,
                id: toolId,
                name: name,
                desc: desc,
                category: catLower,
                catLabel: catLabel
            });
        });

        input.addEventListener('input', function () {
            var q = input.value.toLowerCase().trim();
            var visibleCount = 0;

            toolMeta.forEach(function (t) {
                var match = !q ||
                    t.name.toLowerCase().indexOf(q) !== -1 ||
                    t.desc.toLowerCase().indexOf(q) !== -1 ||
                    t.category.indexOf(q) !== -1;
                t.el.style.display = match ? '' : 'none';
                if (match) visibleCount++;
            });

            /* Show/hide section titles based on visible children */
            $$('.tools-grid').forEach(function (grid) {
                var prev = grid.previousElementSibling;
                if (prev && prev.classList.contains('section-title')) {
                    var hasVisible = $$('.tool-card', grid).some(function (c) {
                        return c.style.display !== 'none';
                    });
                    prev.style.display = hasVisible ? '' : 'none';
                    grid.style.display = hasVisible ? '' : 'none';
                }
            });

            noResults.classList.toggle('visible', visibleCount === 0 && q.length > 0);
        });
    }

    /* ================================================================
       2. FAVORITES SYSTEM
       ================================================================ */
    function initFavorites() {
        var favSection = $('#favorites-section');
        var favGrid = $('#favorites-grid');
        var favEmpty = $('#favorites-empty');
        if (!favSection || !favGrid) return;

        /* Inject star button into every tool card */
        toolMeta.forEach(function (t) {
            var btn = document.createElement('button');
            btn.className = 'fav-btn';
            btn.setAttribute('data-tool', t.id);
            btn.innerHTML = '\u2606';
            btn.title = 'Add to favorites';
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                toggleFavorite(t.id);
            });
            t.el.appendChild(btn);
        });

        refreshFavoritesUI();
    }

    function toggleFavorite(toolId) {
        var favs = getFavorites();
        var idx = favs.indexOf(toolId);
        if (idx === -1) {
            favs.push(toolId);
        } else {
            favs.splice(idx, 1);
        }
        saveFavorites(favs);
        refreshFavoritesUI();
    }

    function refreshFavoritesUI() {
        var favs = getFavorites();
        var favSection = $('#favorites-section');
        var favGrid = $('#favorites-grid');
        var favEmpty = $('#favorites-empty');

        /* Update star buttons */
        $$('.fav-btn').forEach(function (btn) {
            var id = btn.getAttribute('data-tool');
            var isFav = favs.indexOf(id) !== -1;
            btn.innerHTML = isFav ? '\u2605' : '\u2606';
            btn.classList.toggle('active', isFav);
            btn.title = isFav ? 'Remove from favorites' : 'Add to favorites';
        });

        /* Update favorites section */
        if (favSection) {
            favSection.classList.toggle('hidden', favs.length === 0);
        }

        /* Populate favorites grid */
        if (favGrid) {
            favGrid.innerHTML = '';
            favs.forEach(function (id) {
                var meta = toolMeta.find(function (t) { return t.id === id; });
                if (meta) {
                    var clone = meta.el.cloneNode(true);
                    clone.removeAttribute('onclick');
                    /* Re-wire star button in clone */
                    var cloneStar = clone.querySelector('.fav-btn');
                    if (cloneStar) {
                        cloneStar.addEventListener('click', function (e) {
                            e.stopPropagation();
                            toggleFavorite(id);
                        });
                    }
                    /* Re-wire click to showTool */
                    clone.addEventListener('click', function (e) {
                        if (e.target.closest('.fav-btn')) return;
                        if (typeof showTool === 'function') showTool(id);
                    });
                    favGrid.appendChild(clone);
                }
            });
        }

        if (favEmpty) {
            favEmpty.classList.toggle('hidden', favs.length > 0);
        }
    }

    /* ================================================================
       3. KEYBOARD SHORTCUTS
       ================================================================ */
    function initKeyboardShortcuts() {
        var toggle = $('#shortcuts-toggle');
        var panel = $('#sidebar-shortcuts');
        var searchInput = $('#search-input');

        /* Toggle shortcuts panel inside sidebar */
        if (toggle && panel) {
            toggle.addEventListener('click', function (e) {
                e.preventDefault();
                panel.classList.toggle('open');
            });
        }

        document.addEventListener('keydown', function (e) {
            var tag = (e.target.tagName || '').toLowerCase();
            var isInput = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;

            /* /  focus search (prevent when typing in inputs) */
            if (e.key === '/' && !isInput) {
                e.preventDefault();
                if (searchInput) {
                    ensureDashboardVisible();
                    searchInput.focus();
                }
                return;
            }

            /* Ctrl+K  focus search */
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                if (searchInput) {
                    ensureDashboardVisible();
                    searchInput.focus();
                }
                return;
            }

            /* Escape  back to dashboard, close panel */
            if (e.key === 'Escape') {
                if (panel && panel.classList.contains('visible')) {
                    panel.classList.remove('visible');
                    return;
                }
                if (typeof showDashboard === 'function') {
                    showDashboard();
                }
                closeSidebar();
                return;
            }

            /* ?  toggle shortcuts panel */
            if (e.key === '?' && !isInput) {
                if (panel) panel.classList.toggle('visible');
                return;
            }

            /* 1-9  category navigation */
            if (!isInput && e.key >= '1' && e.key <= '9') {
                var idx = parseInt(e.key) - 1;
                if (idx < CATEGORIES.length) {
                    ensureDashboardVisible();
                    scrollToCategory(CATEGORIES[idx].key);
                }
            }
        });
    }

    function ensureDashboardVisible() {
        var dashboard = $('#dashboard');
        if (dashboard && dashboard.classList.contains('hidden')) {
            if (typeof showDashboard === 'function') showDashboard();
        }
    }

    function scrollToCategory(catId) {
        var el = document.getElementById(catId);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }

    /* ================================================================
       4. DARK / LIGHT THEME TOGGLE
       ================================================================ */
    function initTheme() {
        var toggle = $('#theme-toggle');
        var icon = $('#theme-icon');
        if (!toggle) return;

        var saved = localStorage.getItem(STORAGE_KEY_THEME);
        if (saved === 'light') {
            document.body.classList.add('theme-light');
        }
        updateThemeIcon();

        toggle.addEventListener('click', function () {
            document.body.classList.toggle('theme-light');
            var isLight = document.body.classList.contains('theme-light');
            localStorage.setItem(STORAGE_KEY_THEME, isLight ? 'light' : 'dark');
            updateThemeIcon();
        });

        function updateThemeIcon() {
            var isLight = document.body.classList.contains('theme-light');
            if (icon) icon.textContent = isLight ? '\uD83C\uDF19' : '\u2600';
        }
    }

    /* ================================================================
       5. RESPONSIVE SIDEBAR NAVIGATION
       ================================================================ */
    function initSidebar() {
        var sidebar = $('#sidebar');
        var overlay = $('#sidebar-overlay');
        var hamburger = $('#hamburger-btn');
        var closeBtn = $('#sidebar-close');
        var collapseBtn = $('#sidebar-toggle-btn');
        if (!sidebar) return;

        /* Sidebar collapse toggle (desktop) */
        if (collapseBtn) {
            collapseBtn.addEventListener('click', function () {
                document.body.classList.toggle('sidebar-collapsed');
            });
        }

        /* Hamburger open */
        if (hamburger) {
            hamburger.addEventListener('click', function () {
                sidebar.classList.add('open');
                if (overlay) {
                    overlay.style.display = 'block';
                    requestAnimationFrame(function () { overlay.classList.add('visible'); });
                }
                document.body.style.overflow = 'hidden';
            });
        }

        /* Close sidebar */
        function closeSidebarFn() {
            sidebar.classList.remove('open');
            if (overlay) {
                overlay.classList.remove('visible');
                setTimeout(function () { overlay.style.display = 'none'; }, 300);
            }
            document.body.style.overflow = '';
        }

        if (closeBtn) closeBtn.addEventListener('click', closeSidebarFn);
        if (overlay) overlay.addEventListener('click', closeSidebarFn);

        /* Sidebar link clicks */
        $$('.sidebar-link', sidebar).forEach(function (link) {
            link.addEventListener('click', function (e) {
                e.preventDefault();
                var catId = link.getAttribute('data-cat');
                ensureDashboardVisible();
                closeSidebarFn();
                setTimeout(function () { scrollToCategory(catId); }, 100);
            });
        });

        /* Active category highlighting on scroll */
        var links = $$('.sidebar-link', sidebar);
        var sectionIds = CATEGORIES.map(function (c) { return c.key; });

        function updateActiveSidebar() {
            var scrollY = window.scrollY + 120;
            var activeId = null;

            for (var i = sectionIds.length - 1; i >= 0; i--) {
                var el = document.getElementById(sectionIds[i]);
                if (el && el.offsetTop <= scrollY) {
                    activeId = sectionIds[i];
                    break;
                }
            }

            links.forEach(function (link) {
                link.classList.toggle('active', link.getAttribute('data-cat') === activeId);
            });
        }

        var scrollTimer = null;
        window.addEventListener('scroll', function () {
            if (scrollTimer) cancelAnimationFrame(scrollTimer);
            scrollTimer = requestAnimationFrame(updateActiveSidebar);
        });
        updateActiveSidebar();
    }

    function closeSidebar() {
        var sidebar = $('#sidebar');
        var overlay = $('#sidebar-overlay');
        if (sidebar) sidebar.classList.remove('open');
        if (overlay) {
            overlay.classList.remove('visible');
            setTimeout(function () { overlay.style.display = 'none'; }, 300);
        }
        document.body.style.overflow = '';
    }

    /* ================================================================
       6. CSS-ONLY TOOLTIPS (injected via JS for existing cards)
       ================================================================ */
    function initTooltips() {
        /* Disabled: info icon now lives inside tool panel headers only */
        return;
    }

    /* ================================================================
       TOOL COUNTS & CATEGORY PILLS
       ================================================================ */
    function initToolCounts() {
        var badge = $('#tool-count-badge');
        if (badge) {
            var totalTools = toolMeta.length;
            badge.textContent = totalTools + ' tools';
        }
        /* Add per-category counts to section titles */
        $$('.section-title').forEach(function (title) {
            var next = title.nextElementSibling;
            if (next && next.classList.contains('tools-grid')) {
                var cards = $$('.tool-card', next);
                if (cards.length > 0) {
                    var countEl = document.createElement('span');
                    countEl.className = 'cat-count';
                    countEl.textContent = cards.length;
                    title.appendChild(countEl);
                }
            }
        });
    }

    function initCategoryPills() {
        var container = $('#category-pills');
        if (!container) return;

        /* "All" pill */
        var allPill = document.createElement('button');
        allPill.className = 'category-pill active';
        allPill.textContent = 'All';
        allPill.setAttribute('data-cat', 'all');
        allPill.addEventListener('click', function () {
            setActivePill(allPill);
            showAllCategories();
        });
        container.appendChild(allPill);

        /* One pill per category */
        CATEGORIES.forEach(function (cat) {
            var sectionEl = document.getElementById(cat.key);
            if (!sectionEl) return;
            var grid = sectionEl.nextElementSibling;
            var count = grid ? $$('.tool-card', grid).length : 0;

            var pill = document.createElement('button');
            pill.className = 'category-pill';
            pill.setAttribute('data-cat', cat.key);
            pill.innerHTML = cat.label + '<span class="pill-count">' + count + '</span>';
            pill.addEventListener('click', function () {
                setActivePill(pill);
                scrollToCategory(cat.key);
            });
            container.appendChild(pill);
        });

        /* Update active pill on scroll */
        var scrollTimer = null;
        window.addEventListener('scroll', function () {
            if (scrollTimer) cancelAnimationFrame(scrollTimer);
            scrollTimer = requestAnimationFrame(updateActivePill);
        });
    }

    function setActivePill(activePill) {
        $$('.category-pill').forEach(function (p) { p.classList.remove('active'); });
        activePill.classList.add('active');
    }

    function updateActivePill() {
        var scrollY = window.scrollY + 200;
        var activeKey = 'all';

        for (var i = CATEGORIES.length - 1; i >= 0; i--) {
            var el = document.getElementById(CATEGORIES[i].key);
            if (el && el.offsetTop <= scrollY) {
                activeKey = CATEGORIES[i].key;
                break;
            }
        }

        $$('.category-pill').forEach(function (pill) {
            var pillCat = pill.getAttribute('data-cat');
            pill.classList.toggle('active', pillCat === activeKey);
        });
    }

    function showAllCategories() {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    /* ================================================================
       RECENTLY USED
       ================================================================ */
    function initRecentlyUsed() {
        refreshRecentUI();
    }

    function refreshRecentUI() {
        var section = $('#recent-section');
        var grid = $('#recent-grid');
        if (!section || !grid) return;

        var recent = getRecent();
        if (recent.length === 0) {
            section.classList.add('hidden');
            return;
        }

        section.classList.remove('hidden');
        grid.innerHTML = '';

        recent.forEach(function (id) {
            var meta = toolMeta.find(function (t) { return t.id === id; });
            if (meta) {
                var clone = meta.el.cloneNode(true);
                clone.removeAttribute('onclick');
                /* Re-wire star button in clone */
                var cloneStar = clone.querySelector('.fav-btn');
                if (cloneStar) {
                    cloneStar.addEventListener('click', function (e) {
                        e.stopPropagation();
                        toggleFavorite(id);
                    });
                }
                /* Re-wire click to showTool */
                clone.addEventListener('click', function (e) {
                    if (e.target.closest('.fav-btn')) return;
                    if (typeof showTool === 'function') showTool(id);
                });
                grid.appendChild(clone);
            }
        });
    }

    /* Expose to global scope for use in showTool() */
    window.refreshRecentUI = refreshRecentUI;

    /* ================================================================
       INIT ON DOM READY
       ================================================================ */
    function boot() {
        initSearch();
        initFavorites();
        initTooltips();
        initTheme();
        initSidebar();
        initKeyboardShortcuts();
        initToolCounts();
        initCategoryPills();
        initRecentlyUsed();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();

// ================================================================
// INDEXEDDB EXPORT HISTORY
// ================================================================
//  IndexedDB Utility for Export History 
const ExportHistoryDB = (() => {
  const DB_NAME = 'AracsProToolsExportHistory';
  const DB_VERSION = 1;
  const STORE_NAME = 'outputs';
  const MAX_ITEMS = 20;
  const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

  function openDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = e => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
          store.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
      request.onsuccess = e => resolve(e.target.result);
      request.onerror = e => reject(e.target.error);
    });
  }

  async function cleanup(db) {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const index = store.index('timestamp');
    const now = Date.now();
    const toDelete = [];

    await new Promise((resolve, reject) => {
      const cursor = index.openCursor();
      cursor.onsuccess = e => {
        const c = e.target.result;
        if (c) {
          if (now - c.value.timestamp > TTL_MS) toDelete.push(c.value.id);
          c.continue();
        } else {
          toDelete.forEach(id => store.delete(id));
          resolve();
        }
      };
      cursor.onerror = e => reject(e.target.error);
    });

    // Enforce max items limit  delete oldest beyond limit
    const countReq = store.count();
    const count = await new Promise(r => { countReq.onsuccess = () => r(countReq.result); });
    if (count > MAX_ITEMS) {
      let excess = count - MAX_ITEMS;
      const delCursor = index.openCursor();
      await new Promise((resolve) => {
        delCursor.onsuccess = e => {
          const c = e.target.result;
          if (c && excess > 0) {
            store.delete(c.value.id);
            excess--;
            c.continue();
          } else {
            resolve();
          }
        };
      });
    }

    return tx.complete;
  }

  async function save(toolName, blob, filename) {
    const db = await openDB();
    await cleanup(db);
    const arrayBuffer = await blob.arrayBuffer();
    const record = {
      toolName,
      filename,
      timestamp: Date.now(),
      blobData: arrayBuffer,
      mimeType: blob.type,
      size: blob.size
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = e => reject(e.target.error);
    });
  }

  async function getAll() {
    const db = await openDB();
    await cleanup(db);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('timestamp');
      const results = [];
      const cursor = index.openCursor(null, 'prev'); // newest first
      cursor.onsuccess = e => {
        const c = e.target.result;
        if (c) {
          results.push({ ...c.value, blobData: undefined }); // don't return raw buffer in list
          c.continue();
        } else {
          resolve(results.slice(0, MAX_ITEMS));
        }
      };
      cursor.onerror = e => reject(e.target.error);
    });
  }

  async function getBlob(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const record = req.result;
        if (!record) return resolve(null);
        resolve(new Blob([record.blobData], { type: record.mimeType }));
      };
      req.onerror = e => reject(e.target.error);
    });
  }

  async function remove(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = e => reject(e.target.error);
    });
  }

  return { save, getAll, getBlob, remove };
})();

// ================================================================
// ARCHITECTURE: SW REGISTRATION + HISTORY
// ================================================================
//  Service Worker Registration 
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => {
            console.warn('Service Worker registration failed:', err);
        });
    });
}

//  PWA install prompt + install button 
let deferredInstallPrompt = null;
const isIOSDevice = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isPWAStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

function updateInstallButton() {
    const btn = document.getElementById('install-btn');
    if (!btn) return;
    const canShow = !isPWAStandalone && (deferredInstallPrompt || isIOSDevice);
    btn.classList.toggle('hidden', !canShow);
}

window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateInstallButton();
});

window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    updateInstallButton();
    if (typeof showToast === 'function') showToast('App installed! You can now launch it from your home screen.');
});

document.addEventListener('DOMContentLoaded', updateInstallButton);
updateInstallButton();

function promptInstall() {
    if (deferredInstallPrompt) {
        const prompt = deferredInstallPrompt;
        deferredInstallPrompt = null;
        prompt.prompt();
        prompt.userChoice.then(choice => {
            if (choice.outcome !== 'accepted') updateInstallButton();
        }).catch(() => updateInstallButton());
        return;
    }
    showInstallHelp();
}

function showInstallHelp() {
    const modal = document.getElementById('help-modal');
    const body = document.getElementById('help-modal-body');
    if (!modal || !body) return;
    modal.querySelector('.help-modal-title').textContent = 'Install Aracs PRO Tools';
    body.innerHTML =
        '<p>Add this app to your home screen for offline, full-screen access — no app store needed.</p>' +
        '<div class="help-step"><div class="help-step-number">1</div><div class="help-step-content"><strong>iPhone / iPad (Safari)</strong><span>Tap the Share button, then choose &ldquo;Add to Home Screen&rdquo;.</span></div></div>' +
        '<div class="help-step"><div class="help-step-number">2</div><div class="help-step-content"><strong>Android (Chrome)</strong><span>Open the browser menu (&vdots;) and tap &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.</span></div></div>' +
        '<div class="help-step"><div class="help-step-number">3</div><div class="help-step-content"><strong>Desktop (Chrome / Edge)</strong><span>Click the install icon in the address bar, or use the browser menu &rarr; &ldquo;Install Aracs PRO Tools&rdquo;.</span></div></div>' +
        '<div class="help-tip"><strong>Note:</strong> Install requires HTTPS (or localhost). Once installed, the tools work offline.</div>';
    modal.classList.remove('hidden');
}

//  IndexedDB history initialization & hook 
document.addEventListener('DOMContentLoaded', function () {
    // Hook into the global downloadBlob so every download is recorded automatically
    if (typeof downloadBlob === 'function' && !downloadBlob._hooked) {
        const _originalDownloadBlob = downloadBlob;
        window.downloadBlob = function (blob, name) {
            _originalDownloadBlob(blob, name);
            recordExport('Unknown Tool', blob, name).catch(() => {});
        };
        downloadBlob._hooked = true;
    }
});

//  History API  call this from each tool's download handler 
// Usage: recordToolOutput('PDF Merge', mergedBlob, 'merged.pdf');
async function recordToolOutput(toolName, blob, filename) {
    if (typeof ExportHistoryDB !== 'undefined') {
        try {
            await ExportHistoryDB.save(toolName, blob, filename);
        } catch (e) {
            console.warn('Export history save failed:', e);
        }
    }
}

// ================================================================
// INITIALIZE ALL TOOLS ON LOAD
// ================================================================
document.addEventListener('DOMContentLoaded', function() {
    updateTimestampInfo();
    setupImgWatermark();
    setupMemeGenerator();
    setupPasswordChecker();
    // Wave 2 init
    loadTTSVoices();
    buildCron();
    checkColorContrast();
    // Wave 3 init
    setupFaviconGenerator();
    setupFileShredder();
    startTOTP();
    updateUnitOptions();
    setTimeout(function() { try { generateBarcode(); } catch(e) {} }, 200);
    setTimeout(function() { try { generateSVGShape(); } catch(e) {} }, 200);
    setTimeout(function() { try { generatePatternPlaceholder(); } catch(e) {} }, 200);
    setTimeout(function() { try { generateDiceware(); } catch(e) {} }, 200);
    setTimeout(function() { try { doColorNameLookup('#5b9bd5'); } catch(e) {} }, 200);

    // Header scroll shadow
    var header = document.querySelector('header');
    if (header) {
        window.addEventListener('scroll', function() {
            if (window.scrollY > 10) {
                header.style.boxShadow = '0 4px 24px rgba(0,0,0,0.3)';
            } else {
                header.style.boxShadow = 'none';
            }
        }, { passive: true });
    }

    /* ================================================================
       NEW CONVERSION & UTILITY TOOLS
       ================================================================ */

    // --- Audio to Video ---
    var atvAudioFile = null, atvImgFile = null;
    (function() {
        var aInput = document.getElementById('atv-audio-input');
        var iInput = document.getElementById('atv-img-input');
        if (aInput) aInput.addEventListener('change', function() {
            atvAudioFile = this.files[0];
            document.getElementById('atv-btn').disabled = !(atvAudioFile && atvImgFile);
        });
        if (iInput) iInput.addEventListener('change', function() {
            atvImgFile = this.files[0];
            if (atvImgFile) {
                var reader = new FileReader();
                reader.onload = function(e) {
                    var prev = document.getElementById('atv-preview');
                    prev.classList.remove('hidden');
                    document.getElementById('atv-img-preview').src = e.target.result;
                };
                reader.readAsDataURL(atvImgFile);
            }
            document.getElementById('atv-btn').disabled = !(atvAudioFile && atvImgFile);
        });
    })();
    window.executeAudioToVideo = function() {
        if (!atvAudioFile || !atvImgFile) return;
        var result = document.getElementById('atv-result');
        result.innerHTML = '<p style="color:var(--text-muted);">Note: Full video encoding requires a server-side encoder. This creates an HTML5 video element with your audio and image for preview/download.</p>';
        result.classList.remove('hidden');
        var reader = new FileReader();
        reader.onload = function(e) {
            var imgSrc = e.target.result;
            var aReader = new FileReader();
            aReader.onload = function(ev) {
                var html = '<div style="text-align:center;"><img src="' + imgSrc + '" style="max-width:100%;max-height:300px;border-radius:8px;"><br><audio controls src="' + ev.target.result + '" style="margin-top:1rem;width:100%;"></audio><br><p style="margin-top:0.5rem;font-size:0.85rem;color:var(--text-muted);">Preview — for full video export, use a server-based tool.</p></div>';
                result.innerHTML = html;
            };
            aReader.readAsDataURL(atvAudioFile);
        };
        reader.readAsDataURL(atvImgFile);
    };

    // --- Tone Generator ---
    var tgCtx = null, tgOsc = null;
    window.playTone = function() {
        stopTone();
        tgCtx = new (window.AudioContext || window.webkitAudioContext)();
        tgOsc = tgCtx.createOscillator();
        var gain = tgCtx.createGain();
        tgOsc.type = document.getElementById('tg-wave').value;
        tgOsc.frequency.value = parseInt(document.getElementById('tg-freq').value);
        tgOsc.connect(gain);
        gain.connect(tgCtx.destination);
        gain.gain.value = 0.3;
        tgOsc.start();
        var dur = parseFloat(document.getElementById('tg-duration').value) * 1000;
        setTimeout(stopTone, dur);
    };
    window.stopTone = function() {
        if (tgOsc) { try { tgOsc.stop(); } catch(e) {} tgOsc = null; }
        if (tgCtx) { tgCtx.close(); tgCtx = null; }
    };

    // --- Text Statistics ---
    window.analyzeTextStats = function() {
        var text = document.getElementById('ts-input').value;
        var words = text.trim() ? text.trim().split(/\s+/) : [];
        var sentences = text.split(/[.!?]+/).filter(function(s) { return s.trim().length > 0; });
        var paragraphs = text.split(/\n\s*\n/).filter(function(p) { return p.trim().length > 0; });
        var avgWordLen = words.length ? (words.reduce(function(a, w) { return a + w.length; }, 0) / words.length).toFixed(1) : 0;
        var avgSentLen = sentences.length ? (words.length / sentences.length).toFixed(1) : 0;
        var readingMin = Math.max(1, Math.ceil(words.length / 200));
        document.getElementById('ts-words').textContent = words.length;
        document.getElementById('ts-chars').textContent = text.length;
        document.getElementById('ts-sentences').textContent = sentences.length;
        document.getElementById('ts-paragraphs').textContent = paragraphs.length;
        document.getElementById('ts-reading').textContent = readingMin + ' min';
        document.getElementById('ts-avgword').textContent = avgWordLen + ' chars';
        document.getElementById('ts-avgsent').textContent = avgSentLen + ' words';
    };

    // --- Unicode Lookup ---
    var unicodeDB = [];
    function buildUnicodeDB() {
        if (unicodeDB.length) return;
        var names = { 0x20:'SPACE',0x21:'EXCLAMATION MARK',0x22:'QUOTATION MARK',0x23:'NUMBER SIGN',0x24:'DOLLAR SIGN',0x25:'PERCENT SIGN',0x26:'AMPERSAND',0x27:'APOSTROPHE',0x28:'LEFT PARENTHESIS',0x29:'RIGHT PARENTHESIS',0x2A:'ASTERISK',0x2B:'PLUS SIGN',0x2C:'COMMA',0x2D:'HYPHEN-MINUS',0x2E:'FULL STOP',0x2F:'SOLIDUS',0x30:'DIGIT ZERO',0x3A:'COLON',0x3B:'SEMICOLON',0x3C:'LESS-THAN SIGN',0x3D:'EQUALS SIGN',0x3E:'GREATER-THAN SIGN',0x3F:'QUESTION MARK',0x40:'COMMERCIAL AT',0x5B:'LEFT SQUARE BRACKET',0x5C:'REVERSE SOLIDUS',0x5D:'RIGHT SQUARE BRACKET',0x5F:'LOW LINE',0x60:'GRAVE ACCENT',0x7B:'LEFT CURLY BRACKET',0x7C:'VERTICAL LINE',0x7D:'RIGHT CURLY BRACKET',0x7E:'TILDE'};
        for (var c = 0x20; c <= 0x7E; c++) unicodeDB.push({code: c, char: String.fromCharCode(c), name: names[c] || ''});
        var symbols = [{c:0xA0,name:'NBSP'},{c:0xA1,name:'INVERTED EXCLAMATION'},{c:0xA3,name:'POUND SIGN'},{c:0xA5,name:'YEN SIGN'},{c:0xA7,name:'SECTION SIGN'},{c:0xB0,name:'DEGREE SIGN'},{c:0xB1,name:'PLUS-MINUS'},{c:0xB2,name:'SUPERSCRIPT TWO'},{c:0xB5,name:'MICRO SIGN'},{c:0xB6,name:'PILCROW SIGN'},{c:0xB7,name:'MIDDLE DOT'},{c:0xBF,name:'INVERTED QUESTION'},{c:0xD7,name:'MULTIPLICATION'},{c:0xF7,name:'DIVISION'}];
        symbols.forEach(function(s) { unicodeDB.push({code:s.c, char:String.fromCharCode(s.c), name:s.name}); });
        var greek = 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'; for (var i=0;i<greek.length;i++) unicodeDB.push({code:0x0391+i, char:greek[i], name:'GREEK CAPITAL '+greek[i]});
        var arrows = [{c:0x2190,n:'LEFT ARROW'},{c:0x2191,n:'UP ARROW'},{c:0x2192,n:'RIGHT ARROW'},{c:0x2193,n:'DOWN ARROW'},{c:0x2194,n:'LEFT RIGHT ARROW'},{c:0x2195,n:'UP DOWN ARROW'}];
        arrows.forEach(function(a) { unicodeDB.push({code:a.c, char:String.fromCharCode(a.c), name:a.n}); });
        var math = [{c:0x2260,n:'NOT EQUAL TO'},{c:0x2264,n:'LESS-THAN OR EQUAL'},{c:0x2265,n:'GREATER-THAN OR EQUAL'},{c:0x221A,n:'SQUARE ROOT'},{c:0x221E,n:'INFINITY'},{c:0x2202,n:'PARTIAL DIFFERENTIAL'},{c:0x2205,n:'EMPTY SET'},{c:0x03C0,n:'GREEK SMALL PI'},{c:0x03A3,n:'GREEK CAPITAL SIGMA'}];
        math.forEach(function(m) { unicodeDB.push({code:m.c, char:String.fromCharCode(m.c), name:m.n}); });
        var arrows2 = [{c:0x2764,n:'HEAVY BLACK HEART'},{c:0x2665,n:'BLACK HEART SUIT'},{c:0x2605,n:'BLACK STAR'},{c:0x2606,n:'WHITE STAR'},{c:0x2713,n:'CHECK MARK'},{c:0x2717,n:'CROSS MARK'},{c:0x2714,n:'HEAVY CHECK'},{c:0x2718,n:'HEAVY CROSS'},{c:0x26A0,n:'WARNING'},{c:0x26A1,n:'HIGH VOLTAGE'},{c:0x2600,n:'SUN'},{c:0x2601,n:'CLOUD'},{c:0x2744,n:'SNOWFLAKE'},{c:0x2611,n:'BALLOT BOX CHECK'},{c:0x2719,n:'OUTLINED CROSS'},{c:0x2620,n:'SKULL AND CROSSBONES'}];
        arrows2.forEach(function(a) { unicodeDB.push({code:a.c, char:String.fromCharCode(a.c), name:a.n}); });
        for (var e = 0x1F600; e <= 0x1F64F; e++) unicodeDB.push({code:e, char:String.fromCharCode(e), name:'EMOTICON '+(e-0x1F600)});
        for (var e2 = 0x2600; e2 <= 0x26FF; e2++) unicodeDB.push({code:e2, char:String.fromCharCode(e2), name:'MISC SYMBOL'});
        for (var b = 0x2B05; b <= 0x2B55; b++) unicodeDB.push({code:b, char:String.fromCharCode(b), name:'SYMBOL'});
    }
    window.searchUnicode = function() {
        buildUnicodeDB();
        var q = document.getElementById('ul-search').value.trim().toLowerCase();
        var container = document.getElementById('ul-results');
        if (!q) { container.innerHTML = '<p style="color:var(--text-muted);">Type to search characters...</p>'; return; }
        var results = unicodeDB.filter(function(item) {
            if (q.match(/^u\+?([0-9a-f]+)$/i)) { var cp = parseInt(RegExp.$1, 16); return item.code === cp; }
            return item.name.toLowerCase().indexOf(q) !== -1 || item.char.indexOf(q) !== -1;
        }).slice(0, 50);
        container.innerHTML = results.map(function(r) {
            return '<div style="display:inline-flex;flex-direction:column;align-items:center;padding:0.5rem;margin:0.25rem;border:1px solid var(--border);border-radius:6px;cursor:pointer;width:60px;" onclick="navigator.clipboard.writeText(\'' + r.char.replace(/'/g,"\\'") + '\')" title="Click to copy"><span style="font-size:1.5rem;">' + r.char + '</span><span style="font-size:0.6rem;color:var(--text-muted);">U+' + r.code.toString(16).toUpperCase().padStart(4,'0') + '</span></div>';
        }).join('');
    };

    // --- Number Format ---
    window.formatNumber = function() {
        var raw = document.getElementById('nf-input').value.replace(/[^0-9.\-]/g, '');
        var fmt = document.getElementById('nf-format').value;
        var result = document.getElementById('nf-result');
        var n = parseFloat(raw);
        if (isNaN(n) && fmt !== 'words') { result.textContent = 'Enter a valid number'; return; }
        switch (fmt) {
            case 'comma': result.textContent = n.toLocaleString('en-US', {minimumFractionDigits: 0, maximumFractionDigits: 10}); break;
            case 'currency': result.textContent = n.toLocaleString('en-US', {style:'currency', currency:'USD'}); break;
            case 'currency-eur': result.textContent = n.toLocaleString('en-US', {style:'currency', currency:'EUR'}); break;
            case 'scientific': result.textContent = n.toExponential(4); break;
            case 'engineering': result.textContent = n.toExponential().replace(/e\+?/, function(m) { return 'E'; }); break;
            case 'percent': result.textContent = (n * 100).toLocaleString('en-US') + '%'; break;
            case 'words': result.textContent = numberToWords(Math.abs(Math.floor(n))) + (n < 0 ? ' (negative)' : ''); break;
            case 'binary': result.textContent = Math.floor(n).toString(2); break;
            case 'hex': result.textContent = '0x' + Math.floor(n).toString(16).toUpperCase(); break;
            case 'octal': result.textContent = '0' + Math.floor(n).toString(8); break;
        }
    };

    // --- HTML to JSX ---
    window.convertHtmlToJsx = function() {
        var html = document.getElementById('htj-input').value;
        var jsx = html
            .replace(/class=/g, 'className=')
            .replace(/for=/g, 'htmlFor=')
            .replace(/tabindex=/g, 'tabIndex=')
            .replace(/readonly/g, 'readOnly')
            .replace(/maxlength=/g, 'maxLength=')
            .replace(/colspan=/g, 'colSpan=')
            .replace(/rowspan=/g, 'rowSpan=')
            .replace(/cellpadding=/g, 'cellPadding=')
            .replace(/cellspacing=/g, 'cellSpacing=')
            .replace(/enctype=/g, 'encType=')
            .replace(/checked(?!=")/g, 'checked={true}')
            .replace(/disabled(?!=")/g, 'disabled={true}')
            .replace(/style="([^"]+)"/g, function(m, styles) {
                var jsxCss = styles.split(';').filter(Boolean).map(function(s) {
                    var parts = s.split(':');
                    var prop = parts[0].trim().replace(/-([a-z])/g, function(_, c) { return c.toUpperCase(); });
                    return prop + ': \'' + parts[1].trim() + '\'';
                }).join(', ');
                return 'style={{' + jsxCss + '}}';
            });
        document.getElementById('htj-output').value = jsx;
    };

    // --- CSS to JS ---
    window.convertCssToJs = function() {
        var css = document.getElementById('cssjs-input').value;
        var mode = document.getElementById('cssjs-mode').value;
        var output = '';
        var rules = css.match(/([^{}]+)\{([^}]+)\}/g);
        if (!rules) { document.getElementById('cssjs-output').value = ''; return; }
        if (mode === 'object') {
            output = 'const styles = {\n';
            rules.forEach(function(rule) {
                var parts = rule.match(/([^{}]+)\{([^}]+)\}/);
                if (!parts) return;
                var sel = parts[1].trim().replace(/^\./, '').replace(/[^a-zA-Z0-9-_]/g, '');
                var decls = parts[2].trim().split(';').filter(Boolean);
                output += '  ' + sel + ': {\n';
                decls.forEach(function(d) {
                    var kv = d.split(':');
                    if (kv.length >= 2) {
                        var prop = kv[0].trim().replace(/-([a-z])/g, function(_, c) { return c.toUpperCase(); });
                        output += '    ' + prop + ': \'' + kv.slice(1).join(':').trim() + '\',\n';
                    }
                });
                output += '  },\n';
            });
            output += '};';
        } else if (mode === 'variables') {
            output = ':root {\n';
            rules.forEach(function(rule) {
                var parts = rule.match(/([^{}]+)\{([^}]+)\}/);
                if (!parts) return;
                parts[2].trim().split(';').filter(Boolean).forEach(function(d) {
                    var kv = d.split(':');
                    if (kv.length >= 2) {
                        var varName = kv[0].trim().replace(/[^a-zA-Z0-9-]/g, '-').replace(/--+/g, '-');
                        output += '  --' + varName + ': ' + kv.slice(1).join(':').trim() + ';\n';
                    }
                });
            });
            output += '}';
        } else {
            output = '';
            rules.forEach(function(rule) {
                var parts = rule.match(/([^{}]+)\{([^}]+)\}/);
                if (!parts) return;
                output += parts[1].trim() + ' {\n';
                parts[2].trim().split(';').filter(Boolean).forEach(function(d) {
                    var kv = d.split(':');
                    if (kv.length >= 2) {
                        output += '  $' + kv[0].trim().replace(/[^a-zA-Z0-9-]/g, '-') + ': ' + kv.slice(1).join(':').trim() + ';\n';
                    }
                });
                output += '}\n\n';
            });
        }
        document.getElementById('cssjs-output').value = output;
    };

    // --- Regex Generator ---
    var regexPatterns = {
        email: {pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', desc: 'Email address'},
        url: {pattern: 'https?://[\\w\\-]+(\\.[\\w\\-]+)+[/\\w\\-.~:/?#\\[\\]@!$&\'()*+,;=%]*', desc: 'URL'},
        phone: {pattern: '(\\+?\\d{1,3}[-.\\s]?)?(\\(?\\d{2,4}\\)?[-.\\s]?)?\\d{3,4}[-.\\s]?\\d{3,4}', desc: 'Phone number'},
        ipv4: {pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', desc: 'IPv4 address'},
        ipv6: {pattern: '([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}', desc: 'IPv6 address'},
        date: {pattern: '\\d{4}[-/](?:0[1-9]|1[0-2])[-/](?:0[1-9]|[12]\\d|3[01])', desc: 'Date YYYY-MM-DD'},
        hexcolor: {pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', desc: 'Hex color code'},
        zipcode: {pattern: '\\b\\d{5}(?:-\\d{4})?\\b', desc: 'US ZIP code'},
        creditcard: {pattern: '\\b(?:\\d{4}[- ]?){3}\\d{4}\\b', desc: 'Credit card number'},
        alphanumeric: {pattern: '[a-zA-Z0-9]+', desc: 'Alphanumeric string'}
    };
    window.generateRegex = function() {
        var type = document.getElementById('rg-type').value;
        var flags = (document.getElementById('rg-global').checked ? 'g' : '') + (document.getElementById('rg-ignorecase').checked ? 'i' : '');
        var p = regexPatterns[type];
        var display = '/' + p.pattern + '/' + flags;
        document.getElementById('rg-result').innerHTML = '<code style="font-size:1.1rem;">' + display + '</code><br><small style="color:var(--text-muted);">' + p.desc + '</small>';
        testGeneratedRegex();
    };
    window.testGeneratedRegex = function() {
        var type = document.getElementById('rg-type').value;
        var flags = (document.getElementById('rg-global').checked ? 'g' : '') + (document.getElementById('rg-ignorecase').checked ? 'i' : '');
        var testStr = document.getElementById('rg-test').value;
        var result = document.getElementById('rg-test-result');
        if (!testStr) { result.innerHTML = ''; return; }
        try {
            var re = new RegExp(regexPatterns[type].pattern, flags);
            var matches = testStr.match(re);
            if (matches && matches.length > 0) {
                result.innerHTML = '<span style="color:#22c55e;">&#10003; Match found:</span> <code>' + matches.join(', ') + '</code>';
            } else {
                result.innerHTML = '<span style="color:#ef4444;">&#10007; No match</span>';
            }
        } catch(e) {
            result.innerHTML = '<span style="color:#ef4444;">Error: ' + e.message + '</span>';
        }
    };

    // --- JSON Schema Generator ---
    window.generateJsonSchema = function() {
        var input = document.getElementById('jsch-input').value.trim();
        var output = document.getElementById('jsch-output');
        if (!input) { output.value = ''; return; }
        try {
            var obj = JSON.parse(input);
            var schema = { "$schema": "http://json-schema.org/draft-07/schema#", type: typeof obj === 'object' && Array.isArray(obj) ? 'array' : typeof obj };
            if (typeof obj === 'object' && !Array.isArray(obj)) {
                schema.properties = {};
                schema.required = [];
                for (var key in obj) {
                    var val = obj[key];
                    var prop = { type: Array.isArray(val) ? 'array' : typeof val };
                    if (typeof val === 'string') prop.type = 'string';
                    else if (typeof val === 'number') prop.type = Number.isInteger(val) ? 'integer' : 'number';
                    else if (typeof val === 'boolean') prop.type = 'boolean';
                    else if (val === null) prop.type = 'null';
                    else if (Array.isArray(val) && val.length > 0) {
                        prop.items = { type: typeof val[0] === 'object' ? 'object' : typeof val[0] };
                    }
                    schema.properties[key] = prop;
                    schema.required.push(key);
                }
            } else if (Array.isArray(obj) && obj.length > 0) {
                var first = obj[0];
                if (typeof first === 'object' && first !== null) {
                    var itemSchema = { type: 'object', properties: {}, required: [] };
                    for (var k in first) {
                        itemSchema.properties[k] = { type: typeof first[k] === 'string' ? 'string' : typeof first[k] === 'number' ? (Number.isInteger(first[k]) ? 'integer' : 'number') : typeof first[k] };
                        itemSchema.required.push(k);
                    }
                    schema.items = itemSchema;
                }
            }
            output.value = JSON.stringify(schema, null, 2);
        } catch(e) {
            output.value = 'Error: Invalid JSON — ' + e.message;
        }
    };

    // --- Number to Words ---
    function numberToWords(n) {
        if (n === 0) return 'Zero';
        var ones = ['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'];
        var tens = ['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'];
        function threeDigits(num) {
            if (num === 0) return '';
            var s = '';
            if (num >= 100) { s += ones[Math.floor(num/100)] + ' Hundred'; num %= 100; if (num > 0) s += ' and '; }
            if (num >= 20) { s += tens[Math.floor(num/10)]; num %= 10; }
            if (num > 0) { if (s && s.slice(-1) !== ' ') s += ' '; s += ones[num]; }
            return s;
        }
        if (n < 1000) return threeDigits(n);
        var result = '';
        var scales = [
            { val: 1000000000, name: 'Billion' },
            { val: 1000000, name: 'Million' },
            { val: 1000, name: 'Thousand' }
        ];
        for (var i = 0; i < scales.length; i++) {
            if (n >= scales[i].val) {
                result += threeDigits(Math.floor(n / scales[i].val)) + ' ' + scales[i].name;
                n %= scales[i].val;
                if (n > 0) result += ' ';
            }
        }
        if (n > 0) result += threeDigits(n);
        return result;
    }
    window.convertNumberToWords = function() {
        var raw = document.getElementById('nw-input').value.replace(/[^0-9.\-]/g, '');
        var mode = document.getElementById('nw-mode').value;
        var result = document.getElementById('nw-result');
        var n = parseFloat(raw);
        if (isNaN(n)) { result.textContent = 'Enter a valid number'; return; }
        var abs = Math.abs(n);
        var dec = (abs % 1).toFixed(2).split('.')[1];
        var whole = Math.floor(abs);
        var words = numberToWords(whole);
        if (mode === 'currency') {
            var cents = parseInt(dec);
            result.textContent = (n < 0 ? 'Negative ' : '') + words + ' Dollars' + (cents > 0 ? ' and ' + numberToWords(cents) + ' Cents' : '');
        } else if (mode === 'ordinal') {
            var suffixes = ['th','st','nd','rd'];
            var v = whole % 100;
            result.textContent = whole + (suffixes[(v-20)%10] || suffixes[v] || suffixes[0]);
        } else {
            result.textContent = (n < 0 ? 'Negative ' : '') + words + (parseInt(dec) > 0 ? ' Point ' + dec.split('').map(function(d){return ones[parseInt(d)]||'';}).join(' ') : '');
        }
    };
    var ones = ['Zero','One','Two','Three','Four','Five','Six','Seven','Eight','Nine'];

    // --- Timezone Converter ---
    window.convertTimezone = function() {
        var dt = document.getElementById('tz-datetime').value;
        var from = document.getElementById('tz-from').value;
        var to = document.getElementById('tz-to').value;
        if (!dt || !from || !to) return;
        var date = new Date(dt);
        var fromTime = new Date(date.toLocaleString('en-US', {timeZone: from}));
        var toTime = new Date(date.toLocaleString('en-US', {timeZone: to}));
        var diff = (toTime - fromTime) / (1000 * 60 * 60);
        document.getElementById('tz-result').innerHTML = '<div class="info-row"><span>' + from + ':</span><strong>' + fromTime.toLocaleString() + '</strong></div><div class="info-row"><span>' + to + ':</span><strong>' + toTime.toLocaleString() + '</strong></div><div class="info-row"><span>Difference:</span><strong>' + (diff >= 0 ? '+' : '') + diff + ' hours</strong></div>';
        var zones = ['America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Europe/London','Europe/Paris','Europe/Berlin','Asia/Dubai','Asia/Kolkata','Asia/Shanghai','Asia/Tokyo','Australia/Sydney','Pacific/Auckland'];
        var multi = '<h4 style="margin-top:1rem;">All Timezones:</h4>';
        zones.forEach(function(z) {
            var t = new Date(date.toLocaleString('en-US', {timeZone: z}));
            multi += '<div class="info-row"><span>' + z.split('/').pop().replace(/_/g,' ') + ':</span><strong>' + t.toLocaleTimeString() + '</strong></div>';
        });
        document.getElementById('tz-multi').innerHTML = multi;
    };
    (function() {
        var zones = ['UTC','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Europe/London','Europe/Paris','Europe/Berlin','Europe/Moscow','Asia/Dubai','Asia/Kolkata','Asia/Shanghai','Asia/Tokyo','Asia/Seoul','Australia/Sydney','Pacific/Auckland'];
        var fromSel = document.getElementById('tz-from');
        var toSel = document.getElementById('tz-to');
        if (!fromSel || !toSel) return;
        zones.forEach(function(z) {
            fromSel.innerHTML += '<option value="' + z + '">' + z.replace(/_/g,' ') + '</option>';
            toSel.innerHTML += '<option value="' + z + '">' + z.replace(/_/g,' ') + '</option>';
        });
        fromSel.value = 'UTC';
        toSel.value = 'America/New_York';
    })();

    // --- Roman Numeral Converter ---
    function toRoman(num) {
        var vals = [1000,900,500,400,100,90,50,40,10,9,5,4,1];
        var syms = ['M','CM','D','CD','C','XC','L','XL','X','IX','V','IV','I'];
        var result = '';
        for (var i = 0; i < vals.length; i++) { while (num >= vals[i]) { result += syms[i]; num -= vals[i]; } }
        return result;
    }
    function fromRoman(str) {
        var map = {I:1,V:5,X:10,L:50,C:100,D:500,M:1000};
        var result = 0;
        str = str.toUpperCase();
        for (var i = 0; i < str.length; i++) {
            var cur = map[str[i]] || 0;
            var next = map[str[i+1]] || 0;
            result += cur < next ? -cur : cur;
        }
        return result;
    }
    window.convertRoman = function() {
        var mode = document.getElementById('rn-mode').value;
        var input = document.getElementById('rn-input').value.trim();
        var result = document.getElementById('rn-result');
        if (!input) { result.textContent = ''; return; }
        if (mode === 'to-roman') {
            var n = parseInt(input);
            if (isNaN(n) || n < 1 || n > 3999) { result.textContent = 'Enter a number between 1 and 3999'; return; }
            result.textContent = toRoman(n);
        } else {
            if (!/^[IVXLCDM]+$/i.test(input)) { result.textContent = 'Enter valid Roman numerals'; return; }
            result.textContent = fromRoman(input);
        }
    };

    // --- Color Converter ---
    function hexToRgb(hex) {
        hex = hex.replace('#','');
        if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
        return { r: parseInt(hex.substr(0,2),16), g: parseInt(hex.substr(2,2),16), b: parseInt(hex.substr(4,2),16) };
    }
    function rgbToHex(r,g,b) { return '#' + [r,g,b].map(function(x){return x.toString(16).padStart(2,'0');}).join(''); }
    function rgbToHsl(r,g,b) {
        r/=255;g/=255;b/=255;
        var max=Math.max(r,g,b),min=Math.min(r,g,b),h,s,l=(max+min)/2;
        if(max===min){h=s=0;}else{var d=max-min;s=l>0.5?d/(2-max-min):d/(max+min);switch(max){case r:h=((g-b)/d+(g<b?6:0))/6;break;case g:h=((b-r)/d+2)/6;break;case b:h=((r-g)/d+4)/6;break;}}
        return {h:Math.round(h*360),s:Math.round(s*100),l:Math.round(l*100)};
    }
    function hslToRgb(h,s,l) {
        h/=360;s/=100;l/=100;
        var r,g,b;
        if(s===0){r=g=b=l;}else{
            function hue2rgb(p,q,t){if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;}
            var q=l<0.5?l*(1+s):l+s-l*s;var p=2*l-q;
            r=hue2rgb(p,q,h+1/3);g=hue2rgb(p,q,h);b=hue2rgb(p,q,h-1/3);
        }
        return {r:Math.round(r*255),g:Math.round(g*255),b:Math.round(b*255)};
    }
    function rgbToCmyk(r,g,b) {
        if(r===0&&g===0&&b===0)return{c:0,m:0,y:0,k:100};
        var c=1-r/255,m=1-g/255,y=1-b/255,k=Math.min(c,m,y);
        c=Math.round((c-k)/(1-k)*100);m=Math.round((m-k)/(1-k)*100);y=Math.round((y-k)/(1-k)*100);k=Math.round(k*100);
        return{c:c,m:m,y:y,k:k};
    }
    function updateColorConvert(rgb) {
        document.getElementById('cc-picker').value = rgbToHex(rgb.r,rgb.g,rgb.b);
        document.getElementById('cc-hex').value = rgbToHex(rgb.r,rgb.g,rgb.b);
        document.getElementById('cc-r').value = rgb.r;
        document.getElementById('cc-g').value = rgb.g;
        document.getElementById('cc-b').value = rgb.b;
        var hsl = rgbToHsl(rgb.r,rgb.g,rgb.b);
        document.getElementById('cc-h').value = hsl.h;
        document.getElementById('cc-s').value = hsl.s;
        document.getElementById('cc-l').value = hsl.l;
        var cmyk = rgbToCmyk(rgb.r,rgb.g,rgb.b);
        document.getElementById('cc-c').value = cmyk.c;
        document.getElementById('cc-m').value = cmyk.m;
        document.getElementById('cc-y').value = cmyk.y;
        document.getElementById('cc-k').value = cmyk.k;
    }
    window.colorConvertFromPicker = function() { updateColorConvert(hexToRgb(document.getElementById('cc-picker').value)); };
    window.colorConvertFromHex = function() {
        var hex = document.getElementById('cc-hex').value;
        if (/^#?[0-9a-fA-F]{3,6}$/.test(hex.replace('#',''))) updateColorConvert(hexToRgb(hex));
    };
    window.colorConvertFromRgb = function() {
        var r = parseInt(document.getElementById('cc-r').value)||0;
        var g = parseInt(document.getElementById('cc-g').value)||0;
        var b = parseInt(document.getElementById('cc-b').value)||0;
        updateColorConvert({r:Math.min(255,Math.max(0,r)),g:Math.min(255,Math.max(0,g)),b:Math.min(255,Math.max(0,b))});
    };
    window.colorConvertFromHsl = function() {
        var h = parseInt(document.getElementById('cc-h').value)||0;
        var s = parseInt(document.getElementById('cc-s').value)||0;
        var l = parseInt(document.getElementById('cc-l').value)||0;
        updateColorConvert(hslToRgb(h,s,l));
    };

    // --- Markdown to Text ---
    window.stripMarkdown = function() {
        var md = document.getElementById('mt-input').value;
        var text = md
            .replace(/^#{1,6}\s+/gm, '')
            .replace(/\*\*(.+?)\*\*/g, '$1')
            .replace(/\*(.+?)\*/g, '$1')
            .replace(/__(.+?)__/g, '$1')
            .replace(/_(.+?)_/g, '$1')
            .replace(/~~(.+?)~~/g, '$1')
            .replace(/`{3}[\s\S]*?`{3}/g, '')
            .replace(/`(.+?)`/g, '$1')
            .replace(/\[(.+?)\]\(.+?\)/g, '$1')
            .replace(/!\[.*?\]\(.+?\)/g, '')
            .replace(/^\s*[-*+]\s+/gm, '')
            .replace(/^\s*\d+\.\s+/gm, '')
            .replace(/^\s*>\s+/gm, '')
            .replace(/---+/g, '')
            .replace(/\|/g, '')
            .replace(/\n{3,}/g, '\n\n');
        document.getElementById('mt-output').value = text.trim();
    };

    // --- JSON to Table ---
    window.jsonToTable = function() {
        var input = document.getElementById('jtt-input').value.trim();
        var result = document.getElementById('jtt-result');
        if (!input) { result.innerHTML = ''; return; }
        try {
            var data = JSON.parse(input);
            if (!Array.isArray(data)) data = [data];
            if (data.length === 0) { result.innerHTML = '<p style="color:var(--text-muted);">Empty array</p>'; return; }
            var keys = Object.keys(data[0]);
            var html = '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;"><thead><tr>';
            keys.forEach(function(k) { html += '<th style="padding:0.5rem;border:1px solid var(--border);background:var(--bg-card);text-align:left;">' + k + '</th>'; });
            html += '</tr></thead><tbody>';
            data.forEach(function(row) {
                html += '<tr>';
                keys.forEach(function(k) { html += '<td style="padding:0.4rem 0.5rem;border:1px solid var(--border);">' + (row[k] !== undefined && row[k] !== null ? row[k] : '') + '</td>'; });
                html += '</tr>';
            });
            html += '</tbody></table>';
            result.innerHTML = html;
        } catch(e) { result.innerHTML = '<p style="color:var(--text-muted);">Invalid JSON: ' + e.message + '</p>'; }
    };

    // --- CSV to Table ---
    window.csvToTable = function() {
        var input = document.getElementById('ctt-input').value.trim();
        var delim = document.getElementById('ctt-delim').value;
        var result = document.getElementById('ctt-result');
        if (!input) { result.innerHTML = ''; return; }
        var lines = input.split('\n');
        var html = '<table style="width:100%;border-collapse:collapse;font-size:0.85rem;"><thead><tr>';
        var headers = lines[0].split(delim).map(function(h) { return h.trim().replace(/^["']|["']$/g, ''); });
        headers.forEach(function(h) { html += '<th style="padding:0.5rem;border:1px solid var(--border);background:var(--bg-card);text-align:left;">' + h + '</th>'; });
        html += '</tr></thead><tbody>';
        for (var i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            var cells = lines[i].split(delim).map(function(c) { return c.trim().replace(/^["']|["']$/g, ''); });
            html += '<tr>';
            cells.forEach(function(c) { html += '<td style="padding:0.4rem 0.5rem;border:1px solid var(--border);">' + c + '</td>'; });
            html += '</tr>';
        }
        html += '</tbody></table>';
        result.innerHTML = html;
    };

    // --- Hash ID Generator ---
    window.generateHashIds = function() {
        var len = parseInt(document.getElementById('hid-length').value) || 8;
        var count = parseInt(document.getElementById('hid-count').value) || 5;
        var charset = document.getElementById('hid-charset').value;
        var chars;
        switch (charset) {
            case 'lower': chars = 'abcdefghijklmnopqrstuvwxyz0123456789'; break;
            case 'hex': chars = '0123456789abcdef'; break;
            case 'nano': chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; break;
            default: chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        }
        var result = document.getElementById('hid-result');
        var html = '';
        for (var i = 0; i < count; i++) {
            var id = '';
            var arr = new Uint8Array(len);
            crypto.getRandomValues(arr);
            for (var j = 0; j < len; j++) id += chars[arr[j] % chars.length];
            html += '<div style="display:flex;align-items:center;gap:0.5rem;padding:0.4rem 0;"><code style="flex:1;padding:0.4rem 0.75rem;background:var(--bg-input);border:1px solid var(--border);border-radius:4px;font-size:0.9rem;">' + id + '</code><button class="btn" onclick="navigator.clipboard.writeText(\'' + id + '\')">Copy</button></div>';
        }
        result.innerHTML = html;
    };

    // --- Gradient Code ---
    window.updateGradientCode = function() {
        var type = document.getElementById('gc-type').value;
        var colors = [];
        document.querySelectorAll('.gc-color').forEach(function(el) { colors.push(el.value); });
        var angle = document.getElementById('gc-angle').value;
        var preview = document.getElementById('gc-preview');
        var code = '';
        if (type === 'linear') {
            code = 'linear-gradient(' + angle + 'deg, ' + colors.join(', ') + ')';
        } else if (type === 'radial') {
            code = 'radial-gradient(circle, ' + colors.join(', ') + ')';
        } else {
            code = 'conic-gradient(' + colors.join(', ') + ')';
        }
        preview.style.background = code;
        document.getElementById('gc-code').textContent = 'background: ' + code + ';';
    };
    window.addGradientColor = function() {
        var container = document.getElementById('gc-colors');
        var input = document.createElement('input');
        input.type = 'color';
        input.value = '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
        input.className = 'gc-color';
        input.onchange = updateGradientCode;
        container.appendChild(input);
        updateGradientCode();
    };

    // --- Password Audit ---
    window.auditPassword = function() {
        var pw = document.getElementById('pa-input').value;
        document.getElementById('pa-length').textContent = pw.length;
        if (!pw) {
            document.getElementById('pa-entropy').textContent = '0 bits';
            document.getElementById('pa-strength').textContent = '-';
            document.getElementById('pa-patterns').textContent = '-';
            document.getElementById('pa-crack').textContent = '-';
            document.getElementById('pa-bar-fill').style.width = '0%';
            return;
        }
        var poolSize = 0;
        if (/[a-z]/.test(pw)) poolSize += 26;
        if (/[A-Z]/.test(pw)) poolSize += 26;
        if (/[0-9]/.test(pw)) poolSize += 10;
        if (/[^a-zA-Z0-9]/.test(pw)) poolSize += 33;
        var entropy = Math.round(pw.length * Math.log2(poolSize || 1));
        document.getElementById('pa-entropy').textContent = entropy + ' bits';
        var patterns = [];
        if (/(.)\1{2,}/.test(pw)) patterns.push('Repeated chars');
        if (/^(012|123|234|345|456|567|678|789|890)/.test(pw)) patterns.push('Sequential numbers');
        if (/^(abc|bcd|cde|def|efg|fgh|ghi|hij|ijk|jkl|klm|lmn|mno|nop|opq|pqr|qrs|rst|stu|tuv|uvw|vwx|wxy|xyz)/i.test(pw)) patterns.push('Sequential letters');
        if (/^(password|123456|qwerty|admin|letmein|welcome|monkey|dragon)/i.test(pw)) patterns.push('Common password');
        if (/^[a-z]+$/i.test(pw)) patterns.push('Letters only');
        if (/^[0-9]+$/.test(pw)) patterns.push('Numbers only');
        document.getElementById('pa-patterns').textContent = patterns.length ? patterns.join(', ') : 'None found';
        var guessesPerSec = 1e10;
        var totalGuesses = Math.pow(poolSize || 1, pw.length);
        var seconds = totalGuesses / guessesPerSec / 2;
        var crackTime;
        if (seconds < 1) crackTime = 'Instant';
        else if (seconds < 60) crackTime = Math.round(seconds) + ' seconds';
        else if (seconds < 3600) crackTime = Math.round(seconds/60) + ' minutes';
        else if (seconds < 86400) crackTime = Math.round(seconds/3600) + ' hours';
        else if (seconds < 31536000) crackTime = Math.round(seconds/86400) + ' days';
        else if (seconds < 31536000 * 1000) crackTime = Math.round(seconds/31536000) + ' years';
        else crackTime = 'Centuries+';
        document.getElementById('pa-crack').textContent = crackTime;
        var strength, color, pct;
        if (entropy < 28) { strength = 'Very Weak'; color = '#ef4444'; pct = 10; }
        else if (entropy < 36) { strength = 'Weak'; color = '#f97316'; pct = 25; }
        else if (entropy < 60) { strength = 'Fair'; color = '#eab308'; pct = 50; }
        else if (entropy < 80) { strength = 'Strong'; color = '#22c55e'; pct = 75; }
        else { strength = 'Very Strong'; color = '#10b981'; pct = 100; }
        document.getElementById('pa-strength').textContent = strength;
        document.getElementById('pa-strength').style.color = color;
        document.getElementById('pa-bar-fill').style.width = pct + '%';
        document.getElementById('pa-bar-fill').style.background = color;
    };
    window.togglePaVisibility = function() {
        var input = document.getElementById('pa-input');
        input.type = input.type === 'password' ? 'text' : 'password';
    };

    // copyEl utility
    window.copyEl = function(id) {
        var el = document.getElementById(id);
        if (el) navigator.clipboard.writeText(el.value || el.textContent);
    };

    // Initialize new tool defaults
    setTimeout(function() {
        generateRegex();
        var tzFrom = document.getElementById('tz-from');
        if (tzFrom && !tzFrom.value) { document.getElementById('tz-datetime').value = new Date().toISOString().slice(0,16); }
        updateGradientCode();
        formatNumber();
    }, 100);
});

/* ============================================================
   HELP MODAL - HOW TO USE STEP-BY-STEP INSTRUCTIONS
   ============================================================ */
const helpContent = {
    merge: {
        title: "Merge PDFs",
        steps: [
            { title: "Upload files", desc: "Click the upload area or drag and drop 2 or more PDF files." },
            { title: "Arrange order", desc: "Use the up/down arrows to reorder the files in the desired sequence." },
            { title: "Merge", desc: "Click the <strong>Merge PDFs</strong> button. The combined PDF will download automatically." }
        ],
        tip: "All files must be valid PDF format."
    },
    split: {
        title: "Split PDF",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Enter page ranges", desc: "Type the pages you want to extract, e.g. <code>1-3, 5, 7-10</code>." },
            { title: "Extract", desc: "Click <strong>Extract Pages</strong>. A new PDF with only those pages will download." }
        ],
        tip: "Use commas to separate ranges. Use hyphens for consecutive pages."
    },
    rotate: {
        title: "Rotate Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Select rotation", desc: "Choose 90\u00b0 clockwise, 180\u00b0, or 90\u00b0 counter-clockwise." },
            { title: "Choose scope", desc: "Select <strong>All pages</strong> or <strong>Selected pages only</strong> and enter page numbers." },
            { title: "Rotate", desc: "Click <strong>Rotate Pages</strong> and the modified PDF will download." }
        ]
    },
    delete: {
        title: "Delete Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Enter page numbers", desc: "Type the pages to remove, e.g. <code>1, 3, 5-8</code>." },
            { title: "Delete", desc: "Click <strong>Delete Pages</strong>. The PDF without those pages will download." }
        ]
    },
    reorder: {
        title: "Reorder Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Drag pages", desc: "Drag and drop page thumbnails to rearrange their order." },
            { title: "Save", desc: "Click <strong>Save New PDF</strong> to download the reordered file." }
        ]
    },
    addtext: {
        title: "Add Text",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Click on page", desc: "Click anywhere on a page to place a text box." },
            { title: "Type text", desc: "Enter your text and adjust font, size, and color from the toolbar." },
            { title: "Save", desc: "Click <strong>Apply Changes</strong> to download the modified PDF." }
        ]
    },
    watermark: {
        title: "Watermark",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Enter watermark text", desc: "Type the watermark text and choose font, size, opacity, and rotation." },
            { title: "Apply", desc: "Click <strong>Add Watermark</strong>. The watermarked PDF will download." }
        ]
    },
    protect: {
        title: "Password Protect",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Set password", desc: "Enter a password to protect the document." },
            { title: "Protect", desc: "Click <strong>Protect PDF</strong>. The encrypted PDF will download." }
        ],
        warning: "You cannot recover a forgotten password. Remember it carefully."
    },
    unlock: {
        title: "Unlock PDF",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a password-protected PDF." },
            { title: "Enter password", desc: "Type the current password of the document." },
            { title: "Unlock", desc: "Click <strong>Unlock PDF</strong>. The unprotected PDF will download." }
        ]
    },
    imgtopdf: {
        title: "Images to PDF",
        steps: [
            { title: "Upload images", desc: "Click the upload area or drag and drop image files (JPG, PNG, etc.)." },
            { title: "Arrange order", desc: "Use the arrows to reorder images if needed." },
            { title: "Convert", desc: "Click <strong>Create PDF</strong>. The PDF with all images will download." }
        ]
    },
    extracttext: {
        title: "Extract Text",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Extract", desc: "Click <strong>Extract Text</strong>. All text content will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> to clipboard or <strong>Download</strong> as a text file." }
        ]
    },
    compress: {
        title: "Compress PDF",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Choose quality", desc: "Select compression level: High, Medium, or Low." },
            { title: "Compress", desc: "Click <strong>Compress PDF</strong>. The smaller PDF will download." }
        ]
    },
    pdftoimages: {
        title: "PDF to Images",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Choose format", desc: "Select output format: PNG or JPEG." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. Images for each page will be downloaded." }
        ]
    },
    pagenumbers: {
        title: "Page Numbers",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Configure", desc: "Choose position (top/bottom), alignment, format, and start number." },
            { title: "Apply", desc: "Click <strong>Add Page Numbers</strong>. The PDF will download." }
        ]
    },
    extractimages: {
        title: "Extract Images",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Extract", desc: "Click <strong>Extract Images</strong>. All embedded images will be shown." },
            { title: "Download", desc: "Click <strong>Download All</strong> or click individual images to save them." }
        ]
    },
    crop: {
        title: "Crop Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Set margins", desc: "Enter top, bottom, left, and right margin values in pixels." },
            { title: "Apply", desc: "Click <strong>Crop Pages</strong>. The cropped PDF will download." }
        ]
    },
    resize: {
        title: "Resize Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Choose size", desc: "Select a preset (A4, Letter, etc.) or enter custom width and height." },
            { title: "Resize", desc: "Click <strong>Resize Pages</strong>. The resized PDF will download." }
        ]
    },
    headerfooter: {
        title: "Header / Footer",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Enter text", desc: "Type header and/or footer text. Use placeholders like <code>{page}</code> for page numbers." },
            { title: "Apply", desc: "Click <strong>Add Header/Footer</strong>. The modified PDF will download." }
        ]
    },
    whiteout: {
        title: "Whiteout",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Draw area", desc: "Click and drag on the page to draw a white rectangle over content." },
            { title: "Apply", desc: "Click <strong>Apply Whiteout</strong>. The modified PDF will download." }
        ]
    },
    fillforms: {
        title: "Fill Forms",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF with form fields." },
            { title: "Fill fields", desc: "Click on each form field and type your answers." },
            { title: "Save", desc: "Click <strong>Save Filled PDF</strong> to download the completed form." }
        ]
    },
    signature: {
        title: "Digital Signature",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Create signature", desc: "Draw, type, or upload your signature image." },
            { title: "Place signature", desc: "Click on the page to place your signature." },
            { title: "Save", desc: "Click <strong>Apply Signature</strong>. The signed PDF will download." }
        ]
    },
    duplicate: {
        title: "Duplicate Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Select pages", desc: "Enter the page numbers to duplicate, e.g. <code>1, 3</code>." },
            { title: "Choose copies", desc: "Select how many copies of each page to create." },
            { title: "Duplicate", desc: "Click <strong>Duplicate Pages</strong>. The PDF will download." }
        ]
    },
    overlay: {
        title: "Overlay PDFs",
        steps: [
            { title: "Upload two PDFs", desc: "Upload a base PDF and an overlay PDF." },
            { title: "Align", desc: "Choose whether to overlay on all pages or specific pages." },
            { title: "Overlay", desc: "Click <strong>Merge Overlay</strong>. The combined PDF will download." }
        ]
    },
    editmetadata: {
        title: "Edit Metadata",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Edit fields", desc: "Modify title, author, subject, keywords, and other metadata fields." },
            { title: "Save", desc: "Click <strong>Save Metadata</strong>. The updated PDF will download." }
        ]
    },
    flatten: {
        title: "Flatten PDF",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Flatten", desc: "Click <strong>Flatten PDF</strong>. All form fields and annotations will be merged into the page content." }
        ],
        tip: "Flattening makes form fields uneditable."
    },
    pdftohtml: {
        title: "PDF to HTML",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Convert", desc: "Click <strong>Convert to HTML</strong>. The HTML code will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download HTML</strong>." }
        ]
    },
    imgformat: {
        title: "Format Convert",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose format", desc: "Select the target format (PNG, JPEG, WebP, BMP, GIF, ICO)." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The image in the new format will download." }
        ]
    },
    imgresize: {
        title: "Resize Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Set dimensions", desc: "Enter width and/or height, or use a percentage. Lock aspect ratio if needed." },
            { title: "Resize", desc: "Click <strong>Resize</strong>. The resized image will download." }
        ]
    },
    imgcrop: {
        title: "Crop Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Select area", desc: "Click and drag on the image to define the crop area." },
            { title: "Crop", desc: "Click <strong>Crop</strong>. The cropped image will download." }
        ]
    },
    imgrotate: {
        title: "Rotate / Flip Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose action", desc: "Select rotate (90\u00b0, 180\u00b0, 270\u00b0) or flip (horizontal/vertical)." },
            { title: "Apply", desc: "Click <strong>Apply</strong>. The modified image will download." }
        ]
    },
    imgcompress: {
        title: "Compress Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose quality", desc: "Set the compression quality level (1-100)." },
            { title: "Compress", desc: "Click <strong>Compress</strong>. The smaller image will download." }
        ]
    },
    imgfilters: {
        title: "Image Filters",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose filter", desc: "Select a filter (grayscale, sepia, blur, brightness, contrast, etc.)." },
            { title: "Adjust & apply", desc: "Adjust filter intensity if available, then click <strong>Apply Filter</strong>." }
        ]
    },
    imginfo: {
        title: "Image Info",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "View details", desc: "All image information (dimensions, format, size, color depth) will be displayed." }
        ]
    },
    imgcombine: {
        title: "Combine Images",
        steps: [
            { title: "Upload images", desc: "Click the upload area or drag and drop 2 or more images." },
            { title: "Choose layout", desc: "Select horizontal, vertical, or grid arrangement." },
            { title: "Combine", desc: "Click <strong>Combine</strong>. The merged image will download." }
        ]
    },
    imgtext: {
        title: "Add Text to Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Click on image", desc: "Click anywhere on the image to place a text box." },
            { title: "Type & style", desc: "Enter your text and adjust font, size, color, and position." },
            { title: "Save", desc: "Click <strong>Apply Text</strong>. The image with text will download." }
        ]
    },
    imgborder: {
        title: "Border / Frame",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose style", desc: "Select border color, width, and corner radius." },
            { title: "Apply", desc: "Click <strong>Add Border</strong>. The bordered image will download." }
        ]
    },
    imgtint: {
        title: "Tint / Colorize",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose color", desc: "Select a tint color and adjust the intensity." },
            { title: "Apply", desc: "Click <strong>Apply Tint</strong>. The colorized image will download." }
        ]
    },
    imgbgremove: {
        title: "Remove Background",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Remove", desc: "Click <strong>Remove Background</strong>. The image with transparent background will download." }
        ],
        tip: "Works best with images that have a clear subject against a simple background."
    },
    imgwatermark: {
        title: "Watermark Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Enter text", desc: "Type the watermark text and choose font, size, opacity, and position." },
            { title: "Apply", desc: "Click <strong>Add Watermark</strong>. The watermarked image will download." }
        ]
    },
    memegenerator: {
        title: "Meme Generator",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop a meme template or any image." },
            { title: "Add text", desc: "Type top text and bottom text for the meme." },
            { title: "Generate", desc: "Click <strong>Generate Meme</strong>. The meme image will download." }
        ]
    },
    vidinfo: {
        title: "Video Info",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "View details", desc: "All video information (duration, resolution, codec, bitrate, etc.) will be displayed." }
        ]
    },
    vidscreenshot: {
        title: "Video Screenshot",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Select time", desc: "Scrub the timeline or enter a specific timestamp." },
            { title: "Capture", desc: "Click <strong>Capture Frame</strong>. The screenshot image will download." }
        ]
    },
    vidframes: {
        title: "Frame Extractor",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Set interval", desc: "Choose how often to extract a frame (every 1s, 5s, etc.) or specify a range." },
            { title: "Extract", desc: "Click <strong>Extract Frames</strong>. Individual frame images will be displayed for download." }
        ]
    },
    vidtogif: {
        title: "Video to GIF",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Set range", desc: "Choose the start and end time for the GIF." },
            { title: "Configure", desc: "Set dimensions, frame rate, and quality." },
            { title: "Convert", desc: "Click <strong>Create GIF</strong>. The animated GIF will download." }
        ]
    },
    vidtrim: {
        title: "Video Trimmer",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Set start/end", desc: "Drag the sliders or enter timestamps for the start and end of the clip." },
            { title: "Trim", desc: "Click <strong>Trim Video</strong>. The trimmed video will download." }
        ]
    },
    vidresize: {
        title: "Resize Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Set dimensions", desc: "Enter width and height, or choose a preset resolution." },
            { title: "Resize", desc: "Click <strong>Resize Video</strong>. The resized video will download." }
        ]
    },
    vidrotate: {
        title: "Rotate / Flip Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Choose action", desc: "Select rotate (90\u00b0, 180\u00b0, 270\u00b0) or flip (horizontal/vertical)." },
            { title: "Apply", desc: "Click <strong>Apply</strong>. The modified video will download." }
        ]
    },
    vidcompress: {
        title: "Compress Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Choose quality", desc: "Select compression level: Low, Medium, or High quality." },
            { title: "Compress", desc: "Click <strong>Compress Video</strong>. The smaller video will download." }
        ]
    },
    audioinfo: {
        title: "Audio Info",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "View details", desc: "All audio information (duration, format, bitrate, sample rate, channels) will be displayed." }
        ]
    },
    audiotrim: {
        title: "Audio Trimmer",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Set start/end", desc: "Drag the sliders or enter timestamps for the start and end of the clip." },
            { title: "Trim", desc: "Click <strong>Trim Audio</strong>. The trimmed audio will download." }
        ]
    },
    audiovolume: {
        title: "Adjust Volume",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Set level", desc: "Use the slider or enter a percentage to adjust volume (e.g. 50% = quieter, 200% = louder)." },
            { title: "Apply", desc: "Click <strong>Apply Volume</strong>. The modified audio will download." }
        ]
    },
    audiospeed: {
        title: "Change Speed",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Set speed", desc: "Choose a speed multiplier (e.g. 0.5x = slower, 2x = faster)." },
            { title: "Apply", desc: "Click <strong>Apply Speed</strong>. The modified audio will download." }
        ]
    },
    audioreverse: {
        title: "Reverse Audio",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Reverse", desc: "Click <strong>Reverse</strong>. The reversed audio will download." }
        ]
    },
    audiofade: {
        title: "Fade In / Out",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Set duration", desc: "Enter the fade-in and/or fade-out duration in seconds." },
            { title: "Apply", desc: "Click <strong>Apply Fade</strong>. The modified audio will download." }
        ]
    },
    audiomerge: {
        title: "Merge Audio",
        steps: [
            { title: "Upload files", desc: "Click the upload area or drag and drop 2 or more audio files." },
            { title: "Arrange order", desc: "Use the arrows to reorder files if needed." },
            { title: "Merge", desc: "Click <strong>Merge Audio</strong>. The combined audio will download." }
        ]
    },
    passwordgen: {
        title: "Password Generator",
        steps: [
            { title: "Set length", desc: "Choose the password length (e.g. 16, 24, 32 characters)." },
            { title: "Choose options", desc: "Toggle uppercase, lowercase, numbers, and symbols." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. A strong random password will be created." },
            { title: "Copy", desc: "Click the <strong>Copy</strong> button to copy it to your clipboard." }
        ]
    },
    qrcode: {
        title: "QR Code Generator",
        steps: [
            { title: "Enter a website URL", desc: "Type a link such as <strong>https://example.com</strong> or <strong>example.com</strong> (https:// is added automatically). Only website links are accepted." },
            { title: "Customize", desc: "Choose the QR size and error correction level." },
            { title: "Scan to open", desc: "The encoded link is shown below the QR code. Scanning it with any phone camera opens the website directly, not plain text." },
            { title: "Download", desc: "Click <strong>Download PNG</strong> to save the QR image with a quiet zone for reliable scanning." }
        ]
    },
    placeholderimg: {
        title: "Placeholder Image Generator",
        steps: [
            { title: "Set dimensions", desc: "Enter the width and height in pixels." },
            { title: "Choose color", desc: "Pick a background color and text color." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The placeholder image will download." }
        ]
    },
    gradient: {
        title: "Gradient Generator",
        steps: [
            { title: "Choose colors", desc: "Select start and end colors for the gradient." },
            { title: "Set direction", desc: "Choose the gradient direction (linear, radial, angle)." },
            { title: "Preview & copy", desc: "See live preview and copy the CSS code." }
        ]
    },
    boxshadow: {
        title: "Box Shadow Generator",
        steps: [
            { title: "Set properties", desc: "Adjust offset X/Y, blur, spread, and color." },
            { title: "Preview", desc: "See live preview of the shadow on a sample box." },
            { title: "Copy CSS", desc: "Copy the generated CSS code to use in your project." }
        ]
    },
    checksum: {
        title: "File Checksum",
        steps: [
            { title: "Upload a file", desc: "Click the upload area or drag and drop any file." },
            { title: "Choose algorithm", desc: "Select the hash algorithm (MD5, SHA-1, SHA-256, SHA-512)." },
            { title: "Calculate", desc: "The checksum will be computed automatically. Copy it from the result." }
        ]
    },
    csvjson: {
        title: "CSV to JSON",
        steps: [
            { title: "Upload or paste", desc: "Upload a CSV file or paste CSV text into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The JSON output will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download JSON</strong>." }
        ]
    },
    xmljson: {
        title: "XML to JSON",
        steps: [
            { title: "Upload or paste", desc: "Upload an XML file or paste XML text into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The JSON output will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download JSON</strong>." }
        ]
    },
    baseconverter: {
        title: "Number Base Converter",
        steps: [
            { title: "Enter number", desc: "Type a number in any base (binary, octal, decimal, hex)." },
            { title: "Select source base", desc: "Choose the base of the input number." },
            { title: "View results", desc: "The number will be converted to all other bases automatically." }
        ]
    },
    yamlsjson: {
        title: "YAML to JSON",
        steps: [
            { title: "Upload or paste", desc: "Upload a YAML file or paste YAML text into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The JSON output will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download JSON</strong>." }
        ]
    },
    imagetobase64: {
        title: "Image to Base64",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Convert", desc: "The Base64 string will be generated automatically." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the Base64 string to your clipboard." }
        ]
    },
    colorpalette: {
        title: "Color Palette Extractor",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Extract", desc: "Click <strong>Extract Colors</strong>. The dominant color palette will be displayed." },
            { title: "Copy colors", desc: "Click any color swatch to copy its hex code." }
        ]
    },
    datauri: {
        title: "Data URI Generator",
        steps: [
            { title: "Upload a file", desc: "Click the upload area or drag and drop any file (image, font, etc.)." },
            { title: "Generate", desc: "The Data URI will be created automatically." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the Data URI to your clipboard." }
        ]
    },
    wordcounter: {
        title: "Word Counter",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "View counts", desc: "Word count, character count, sentence count, and paragraph count will update live." }
        ]
    },
    caseconverter: {
        title: "Case Converter",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "Choose case", desc: "Click UPPERCASE, lowercase, Title Case, Sentence case, or camelCase." },
            { title: "Copy", desc: "The converted text will be displayed. Click <strong>Copy</strong> to save it." }
        ]
    },
    textdiff: {
        title: "Text Diff",
        steps: [
            { title: "Enter original text", desc: "Paste the original text in the left text area." },
            { title: "Enter modified text", desc: "Paste the modified text in the right text area." },
            { title: "Compare", desc: "Click <strong>Compare</strong>. Differences will be highlighted." }
        ]
    },
    removedups: {
        title: "Remove Duplicate Lines",
        steps: [
            { title: "Enter text", desc: "Paste your text into the input area (one item per line)." },
            { title: "Remove", desc: "Click <strong>Remove Duplicates</strong>. Unique lines will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download</strong>." }
        ]
    },
    sortlines: {
        title: "Sort Lines",
        steps: [
            { title: "Enter text", desc: "Paste your text into the input area (one item per line)." },
            { title: "Choose order", desc: "Select ascending (A\u2192Z) or descending (Z\u2192A)." },
            { title: "Sort", desc: "Click <strong>Sort</strong>. The sorted text will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download</strong>." }
        ]
    },
    findreplace: {
        title: "Find & Replace",
        steps: [
            { title: "Enter text", desc: "Paste your text into the input area." },
            { title: "Enter find term", desc: "Type the word or phrase to search for." },
            { title: "Enter replacement", desc: "Type the replacement text." },
            { title: "Replace", desc: "Click <strong>Replace All</strong>. The modified text will be displayed." }
        ]
    },
    loremipsum: {
        title: "Lorem Ipsum Generator",
        steps: [
            { title: "Set count", desc: "Choose how many paragraphs, words, or sentences to generate." },
            { title: "Choose type", desc: "Select paragraphs, words, or sentences." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The Lorem Ipsum text will appear." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy to your clipboard." }
        ]
    },
    markdownhtml: {
        title: "Markdown to HTML",
        steps: [
            { title: "Enter Markdown", desc: "Type or paste your Markdown text in the left panel." },
            { title: "View HTML", desc: "The rendered HTML will appear in the right panel in real time." },
            { title: "Copy or download", desc: "Click <strong>Copy HTML</strong> or <strong>Download</strong>." }
        ]
    },
    escapeunescape: {
        title: "Escape / Unescape",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "Choose action", desc: "Click <strong>Escape</strong> to encode special characters or <strong>Unescape</strong> to decode them." },
            { title: "Copy", desc: "The result will be displayed. Click <strong>Copy</strong> to save it." }
        ]
    },
    whitespace: {
        title: "Whitespace Remover",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "Choose options", desc: "Select what to remove: extra spaces, leading/trailing spaces, blank lines, tabs, or all whitespace." },
            { title: "Remove", desc: "Click <strong>Clean</strong>. The cleaned text will be displayed." }
        ]
    },
    jsonformatter: {
        title: "JSON Formatter",
        steps: [
            { title: "Enter JSON", desc: "Paste your JSON data into the input area." },
            { title: "Format", desc: "Click <strong>Format</strong> to prettify or <strong>Minify</strong> to compress." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the formatted JSON." }
        ]
    },
    base64: {
        title: "Base64 Encode / Decode",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "Choose action", desc: "Click <strong>Encode</strong> to convert to Base64 or <strong>Decode</strong> to convert from Base64." },
            { title: "Copy", desc: "The result will be displayed. Click <strong>Copy</strong> to save it." }
        ]
    },
    urlencode: {
        title: "URL Encode / Decode",
        steps: [
            { title: "Enter text", desc: "Type or paste your URL or text into the input area." },
            { title: "Choose action", desc: "Click <strong>Encode</strong> to URL-encode or <strong>Decode</strong> to URL-decode." },
            { title: "Copy", desc: "The result will be displayed. Click <strong>Copy</strong> to save it." }
        ]
    },
    hashgenerator: {
        title: "Hash Generator",
        steps: [
            { title: "Enter text", desc: "Type or paste the text you want to hash." },
            { title: "Choose algorithm", desc: "Select the hash algorithm (MD5, SHA-1, SHA-256, SHA-512)." },
            { title: "Generate", desc: "The hash will be computed automatically. Click <strong>Copy</strong> to save it." }
        ]
    },
    regextester: {
        title: "Regex Tester",
        steps: [
            { title: "Enter regex", desc: "Type your regular expression in the pattern field." },
            { title: "Enter test string", desc: "Type or paste the text to test against." },
            { title: "View matches", desc: "Matches will be highlighted in real time. Captured groups will be shown below." }
        ]
    },
    colorpicker: {
        title: "Color Picker",
        steps: [
            { title: "Pick a color", desc: "Use the color wheel or enter a hex, RGB, or HSL value." },
            { title: "View values", desc: "All color format values (hex, RGB, HSL) will be displayed." },
            { title: "Copy", desc: "Click any value to copy it to your clipboard." }
        ]
    },
    uuidgen: {
        title: "UUID Generator",
        steps: [
            { title: "Set version", desc: "Choose UUID version (v1, v4, or v5)." },
            { title: "Set count", desc: "Enter how many UUIDs to generate." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The UUIDs will be displayed." },
            { title: "Copy", desc: "Click <strong>Copy All</strong> or click individual UUIDs to copy them." }
        ]
    },
    timestamp: {
        title: "Timestamp Converter",
        steps: [
            { title: "Choose direction", desc: "Convert a timestamp to a date, or a date to a timestamp." },
            { title: "Enter value", desc: "Type a Unix timestamp (seconds or milliseconds) or a date string." },
            { title: "Convert", desc: "The conversion result will be displayed in multiple formats." }
        ]
    },
    jwtdecoder: {
        title: "JWT Decoder",
        steps: [
            { title: "Paste JWT", desc: "Paste your JSON Web Token into the input area." },
            { title: "Decode", desc: "Click <strong>Decode</strong>. The header and payload will be decoded and displayed." }
        ],
        tip: "This tool only decodes JWTs for inspection. It does not verify signatures."
    },
    htmlentity: {
        title: "HTML Entity Encoder",
        steps: [
            { title: "Enter text", desc: "Type or paste your HTML text into the input area." },
            { title: "Choose action", desc: "Click <strong>Encode</strong> to convert characters to entities or <strong>Decode</strong> to reverse." },
            { title: "Copy", desc: "The result will be displayed. Click <strong>Copy</strong> to save it." }
        ]
    },
    passwordchecker: {
        title: "Password Strength Checker",
        steps: [
            { title: "Enter password", desc: "Type a password into the input field." },
            { title: "View strength", desc: "The password strength will be evaluated and rated (Weak, Fair, Strong, Very Strong)." }
        ]
    },
    securenotes: {
        title: "Secure Notes",
        steps: [
            { title: "Enter note", desc: "Type your sensitive text into the secure editor." },
            { title: "Set password", desc: "Enter a password to encrypt the note." },
            { title: "Save", desc: "The note will be encrypted and stored locally in your browser." },
            { title: "Retrieve", desc: "Enter the password later to decrypt and view the note." }
        ],
        warning: "Notes are stored locally. Clearing browser data will delete all notes."
    },
    pdfextractpages: {
        title: "Extract Pages",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Enter page ranges", desc: "Type the pages to extract, e.g. <code>1-3, 5, 7-10</code>." },
            { title: "Extract", desc: "Click <strong>Extract Pages</strong>. The new PDF will download." }
        ]
    },
    pdfcompresspages: {
        title: "Compress PDF (Per Page)",
        steps: [
            { title: "Upload a PDF", desc: "Click the upload area or drag and drop a PDF file." },
            { title: "Choose quality", desc: "Select compression level for each page." },
            { title: "Compress", desc: "Click <strong>Compress</strong>. The compressed PDF will download." }
        ]
    },
    imgcompare: {
        title: "Image Comparison",
        steps: [
            { title: "Upload two images", desc: "Upload the original image and the modified image." },
            { title: "Compare", desc: "The tool will overlay or side-by-side compare the images." },
            { title: "View differences", desc: "Differences between the images will be highlighted." }
        ]
    },
    imgexif: {
        title: "Image Metadata",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "View metadata", desc: "EXIF data (camera model, GPS, date, settings) will be displayed." }
        ]
    },
    imgupscale: {
        title: "Upscale Image",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image file." },
            { title: "Choose scale", desc: "Select the upscale factor (2x, 3x, 4x)." },
            { title: "Upscale", desc: "Click <strong>Upscale</strong>. The larger image will download." }
        ]
    },
    "imgtopdf-convert": {
        title: "Image to PDF",
        steps: [
            { title: "Upload images", desc: "Click the upload area or drag and drop image files." },
            { title: "Arrange order", desc: "Use arrows to reorder images if needed." },
            { title: "Convert", desc: "Click <strong>Create PDF</strong>. The PDF will download." }
        ]
    },
    imgcollage: {
        title: "Photo Collage",
        steps: [
            { title: "Upload photos", desc: "Click the upload area or drag and drop 2 or more photos." },
            { title: "Choose layout", desc: "Select a collage layout (grid, mosaic, etc.)." },
            { title: "Generate", desc: "Click <strong>Create Collage</strong>. The collage image will download." }
        ]
    },
    vidtoaudio: {
        title: "Extract Audio from Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Extract", desc: "Click <strong>Extract Audio</strong>. The audio track will be extracted and downloaded." }
        ]
    },
    vidsubtitle: {
        title: "Burn Subtitles",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Upload subtitles", desc: "Upload an SRT or VTT subtitle file." },
            { title: "Burn", desc: "Click <strong>Burn Subtitles</strong>. The video with hardcoded subtitles will download." }
        ]
    },
    vidmute: {
        title: "Mute Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Mute", desc: "Click <strong>Mute Video</strong>. The video without audio will download." }
        ]
    },
    vidloop: {
        title: "Loop Video",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Set loop count", desc: "Enter how many times to repeat the video." },
            { title: "Loop", desc: "Click <strong>Loop Video</strong>. The looped video will download." }
        ]
    },
    audiopitch: {
        title: "Pitch Shift",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Set pitch", desc: "Adjust the pitch shift amount in semitones." },
            { title: "Apply", desc: "Click <strong>Apply</strong>. The pitch-shifted audio will download." }
        ]
    },
    audioequalizer: {
        title: "Equalizer",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Adjust bands", desc: "Raise or lower each frequency band slider." },
            { title: "Apply", desc: "Click <strong>Apply EQ</strong>. The equalized audio will download." }
        ]
    },
    noisegen: {
        title: "Noise Generator",
        steps: [
            { title: "Choose type", desc: "Select noise type (white, pink, brown, blue, violet)." },
            { title: "Set duration", desc: "Enter the duration in seconds." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The noise audio will download." }
        ]
    },
    charfrequency: {
        title: "Character / Word Frequency",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "Analyze", desc: "Click <strong>Analyze</strong>. Character and word frequency counts will be displayed." }
        ]
    },
    texttospeech: {
        title: "Text to Speech",
        steps: [
            { title: "Enter text", desc: "Type or paste the text you want to convert to speech." },
            { title: "Choose voice", desc: "Select a voice and adjust speed and pitch if available." },
            { title: "Generate", desc: "Click <strong>Speak</strong> to play or <strong>Download</strong> to save the audio." }
        ]
    },
    regexcheatsheet: {
        title: "Regex Cheat Sheet",
        steps: [
            { title: "Browse patterns", desc: "Scroll through the reference guide for common regex patterns." },
            { title: "Click to copy", desc: "Click any pattern to copy it to your clipboard for use in your projects." }
        ]
    },
    cronbuilder: {
        title: "Cron Expression Builder",
        steps: [
            { title: "Set fields", desc: "Choose values for minute, hour, day, month, and weekday." },
            { title: "View expression", desc: "The cron expression will be generated in real time." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the cron expression." }
        ]
    },
    colorcontrast: {
        title: "WCAG Color Contrast Checker",
        steps: [
            { title: "Choose colors", desc: "Select foreground (text) and background colors." },
            { title: "Check ratio", desc: "The contrast ratio will be calculated automatically." },
            { title: "View compliance", desc: "WCAG AA and AAA compliance levels will be shown (pass/fail)." }
        ]
    },
    codeminifier: {
        title: "Code Minifier",
        steps: [
            { title: "Enter code", desc: "Paste your HTML, CSS, or JavaScript code." },
            { title: "Choose language", desc: "Select the code type (HTML, CSS, JS)." },
            { title: "Minify", desc: "Click <strong>Minify</strong>. The minified code will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download</strong>." }
        ]
    },
    markdownpreview: {
        title: "Markdown Preview",
        steps: [
            { title: "Enter Markdown", desc: "Type your Markdown text in the left panel." },
            { title: "View preview", desc: "The rendered preview will update in real time in the right panel." }
        ]
    },
    apitester: {
        title: "API Tester",
        steps: [
            { title: "Enter URL", desc: "Type the API endpoint URL." },
            { title: "Choose method", desc: "Select HTTP method (GET, POST, PUT, DELETE, etc.)." },
            { title: "Add headers/body", desc: "Add request headers and body (JSON) if needed." },
            { title: "Send", desc: "Click <strong>Send</strong>. The response will be displayed." }
        ]
    },
    barcodegen: {
        title: "Barcode Generator",
        steps: [
            { title: "Enter data", desc: "Type the text or number to encode." },
            { title: "Choose format", desc: "Select barcode type (Code 128, EAN-13, UPC, QR, etc.)." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The barcode image will be displayed." },
            { title: "Download", desc: "Click <strong>Download</strong> to save the barcode." }
        ]
    },
    svggen: {
        title: "SVG Shape Generator",
        steps: [
            { title: "Choose shape", desc: "Select a shape (circle, rectangle, polygon, star, etc.)." },
            { title: "Set properties", desc: "Adjust size, colors, stroke, and other properties." },
            { title: "Copy or download", desc: "Copy the SVG code or download the SVG file." }
        ]
    },
    favicongen: {
        title: "Favicon Generator",
        steps: [
            { title: "Upload an image", desc: "Click the upload area or drag and drop an image (at least 256x256px)." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. Favicons in all required sizes will be created." },
            { title: "Download", desc: "Click <strong>Download All</strong> to save the favicon set." }
        ]
    },
    placeholdercanvas: {
        title: "Pattern Placeholder Generator",
        steps: [
            { title: "Set dimensions", desc: "Enter width and height in pixels." },
            { title: "Choose pattern", desc: "Select a pattern type (dots, lines, grid, diagonal, etc.)." },
            { title: "Set colors", desc: "Choose foreground and background colors." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The pattern image will download." }
        ]
    },
    sqlgenerator: {
        title: "SQL Generator",
        steps: [
            { title: "Enter table name", desc: "Type the table name." },
            { title: "Add columns", desc: "Add column names and data types." },
            { title: "Generate", desc: "Choose INSERT, CREATE TABLE, or SELECT query type. The SQL will be generated." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the SQL query." }
        ]
    },
    unitconverter: {
        title: "Unit Converter",
        steps: [
            { title: "Choose category", desc: "Select the unit category (length, weight, temperature, etc.)." },
            { title: "Enter value", desc: "Type the value to convert." },
            { title: "Select units", desc: "Choose the source and target units." },
            { title: "Convert", desc: "The converted value will be displayed instantly." }
        ]
    },
    colornamer: {
        title: "Color Namer",
        steps: [
            { title: "Pick a color", desc: "Use the color picker or enter a hex/RGB value." },
            { title: "View name", desc: "The closest color name(s) will be displayed." }
        ]
    },
    fileshredder: {
        title: "File Shredder",
        steps: [
            { title: "Upload a file", desc: "Click the upload area or drag and drop a file to destroy." },
            { title: "Confirm", desc: "Confirm that you want to permanently destroy this file." },
            { title: "Shred", desc: "The file data will be overwritten with random data, making it unrecoverable." }
        ],
        warning: "This operation is irreversible. The file cannot be recovered."
    },
    totpgen: {
        title: "TOTP Generator",
        steps: [
            { title: "Enter secret key", desc: "Type your TOTP secret key (Base32 encoded)." },
            { title: "Generate", desc: "The current TOTP code will be displayed with a countdown timer." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the code to your clipboard." }
        ]
    },
    diceware: {
        title: "Diceware Passphrase Generator",
        steps: [
            { title: "Set word count", desc: "Choose how many words in the passphrase." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. A secure passphrase will be created." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the passphrase." }
        ]
    },
    audioconvert: {
        title: "Audio Format Converter",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Choose format", desc: "Select the target format (MP3, WAV, OGG, AAC, FLAC, etc.)." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The audio in the new format will download." }
        ]
    },
    vidconvert: {
        title: "Video Format Converter",
        steps: [
            { title: "Upload a video", desc: "Click the upload area or drag and drop a video file." },
            { title: "Choose format", desc: "Select the target format (MP4, WebM, AVI, MOV, etc.)." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The video in the new format will download." }
        ]
    },
    audiotovideo: {
        title: "Audio to Video",
        steps: [
            { title: "Upload audio", desc: "Click the upload area or drag and drop an audio file." },
            { title: "Choose background", desc: "Select a solid color, gradient, or upload an image for the video background." },
            { title: "Convert", desc: "Click <strong>Create Video</strong>. The video will download." }
        ]
    },
    tonegen: {
        title: "Tone Generator",
        steps: [
            { title: "Set frequency", desc: "Enter the frequency in Hz (e.g. 440 for middle A)." },
            { title: "Choose waveform", desc: "Select sine, square, triangle, or sawtooth wave." },
            { title: "Set duration", desc: "Enter the duration in seconds." },
            { title: "Generate", desc: "Click <strong>Play</strong> to hear or <strong>Download</strong> to save the audio." }
        ]
    },
    textstats: {
        title: "Text Statistics",
        steps: [
            { title: "Enter text", desc: "Type or paste your text into the input area." },
            { title: "View stats", desc: "Reading time, speaking time, character count, word count, sentence count, and more will be displayed." }
        ]
    },
    unicodelookup: {
        title: "Unicode Lookup",
        steps: [
            { title: "Enter character or code", desc: "Type a character, or a Unicode code point (e.g. U+0041)." },
            { title: "View details", desc: "Character name, category, block, and other Unicode data will be displayed." }
        ]
    },
    numformat: {
        title: "Number Format",
        steps: [
            { title: "Enter number", desc: "Type any number into the input field." },
            { title: "View formats", desc: "The number will be displayed in multiple formats: standard, comma-separated, scientific notation, currency, etc." }
        ]
    },
    htmltojsx: {
        title: "HTML to JSX",
        steps: [
            { title: "Enter HTML", desc: "Paste your HTML code into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The JSX equivalent will be displayed." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the JSX code." }
        ]
    },
    csstojs: {
        title: "CSS to JS",
        steps: [
            { title: "Enter CSS", desc: "Paste your CSS code into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The JavaScript style object will be displayed." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the JS code." }
        ]
    },
    regexgen: {
        title: "Regex Generator",
        steps: [
            { title: "Describe pattern", desc: "Enter a description of what you want to match (e.g. 'email address', 'phone number')." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. The matching regex pattern will be displayed." },
            { title: "Copy or test", desc: "Copy the regex or test it in the Regex Tester tool." }
        ]
    },
    jsonschema: {
        title: "JSON Schema Generator",
        steps: [
            { title: "Enter JSON", desc: "Paste a sample JSON object into the input area." },
            { title: "Generate", desc: "Click <strong>Generate Schema</strong>. The JSON Schema will be displayed." },
            { title: "Copy or download", desc: "Click <strong>Copy</strong> or <strong>Download</strong>." }
        ]
    },
    numwords: {
        title: "Number to Words",
        steps: [
            { title: "Enter number", desc: "Type a number (e.g. 12345)." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. The number will be written out in words (e.g. 'twelve thousand three hundred forty-five')." }
        ]
    },
    timezone: {
        title: "Timezone Converter",
        steps: [
            { title: "Enter date/time", desc: "Type or select a date and time." },
            { title: "Choose from timezone", desc: "Select the source timezone." },
            { title: "Choose to timezone", desc: "Select the target timezone." },
            { title: "Convert", desc: "The converted time will be displayed automatically." }
        ]
    },
    romannum: {
        title: "Roman Numeral Converter",
        steps: [
            { title: "Enter value", desc: "Type an Arabic number (1-3999) or a Roman numeral." },
            { title: "Convert", desc: "Click <strong>To Roman</strong> or <strong>From Roman</strong>. The conversion will be displayed." }
        ]
    },
    colorconvert: {
        title: "Color Converter",
        steps: [
            { title: "Enter color", desc: "Type a color in any format (hex, RGB, HSL, HSV, CMYK)." },
            { title: "View conversions", desc: "All color format values will be displayed automatically." },
            { title: "Copy", desc: "Click any value to copy it to your clipboard." }
        ]
    },
    mdtotext: {
        title: "Markdown to Text",
        steps: [
            { title: "Enter Markdown", desc: "Paste your Markdown text into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. Plain text without Markdown syntax will be displayed." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the plain text." }
        ]
    },
    jsontotable: {
        title: "JSON to Table",
        steps: [
            { title: "Enter JSON", desc: "Paste a JSON array of objects into the input area." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. An HTML table will be generated." },
            { title: "Copy or download", desc: "Click <strong>Copy HTML</strong> or <strong>Download</strong>." }
        ]
    },
    csvtotable: {
        title: "CSV to Table",
        steps: [
            { title: "Enter CSV", desc: "Paste CSV data or upload a CSV file." },
            { title: "Convert", desc: "Click <strong>Convert</strong>. An HTML table will be generated." },
            { title: "Copy or download", desc: "Click <strong>Copy HTML</strong> or <strong>Download</strong>." }
        ]
    },
    hashidgen: {
        title: "Hash ID Generator",
        steps: [
            { title: "Enter ID", desc: "Type a numeric ID or string to hash." },
            { title: "Generate", desc: "Click <strong>Generate</strong>. A short unique hash ID will be displayed." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the hash ID." }
        ]
    },
    gradientcode: {
        title: "Gradient Code",
        steps: [
            { title: "Choose colors", desc: "Select 2 or more colors for the gradient." },
            { title: "Set direction", desc: "Choose the gradient direction and type." },
            { title: "Get code", desc: "The CSS, SVG, or Tailwind gradient code will be generated." },
            { title: "Copy", desc: "Click <strong>Copy</strong> to copy the code." }
        ]
    },
    passwordaudit: {
        title: "Password Audit",
        steps: [
            { title: "Enter passwords", desc: "Type or paste a list of passwords (one per line)." },
            { title: "Audit", desc: "Click <strong>Audit</strong>. Each password will be checked for strength and common patterns." },
            { title: "Review results", desc: "View the strength rating and any security concerns for each password." }
        ],
        warning: "Do not use real passwords in this tool. Use sample data for testing."
    }
};

function showHelpModal(toolId) {
    const modal = document.getElementById('help-modal');
    const body = document.getElementById('help-modal-body');
    const titleEl = modal.querySelector('.help-modal-title');
    
    const info = helpContent[toolId];
    if (!info) {
        body.innerHTML = '<p>Instructions not available for this tool yet.</p>';
        titleEl.textContent = 'How to Use';
        modal.classList.remove('hidden');
        return;
    }
    
    titleEl.textContent = 'How to Use: ' + info.title;
    
    let html = '';
    if (info.steps) {
        info.steps.forEach(function(step, i) {
            html += '<div class="help-step">';
            html += '<div class="help-step-number">' + (i + 1) + '</div>';
            html += '<div class="help-step-content"><strong>' + step.title + '</strong>';
            html += '<span>' + step.desc + '</span></div></div>';
        });
    }
    if (info.tip) {
        html += '<div class="help-tip"><strong>Tip:</strong> ' + info.tip + '</div>';
    }
    if (info.warning) {
        html += '<div class="help-warning"><strong>Warning:</strong> ' + info.warning + '</div>';
    }
    
    body.innerHTML = html;
    modal.classList.remove('hidden');
}

function closeHelpModal() {
    document.getElementById('help-modal').classList.add('hidden');
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeHelpModal();
});

document.querySelector('.help-modal-overlay').addEventListener('click', closeHelpModal);

