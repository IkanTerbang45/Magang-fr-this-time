const form = document.querySelector('.news-admin form');
const editor = document.getElementById('editor');
const content = document.getElementById('isi');
const toolbar = form.querySelector('.news-toolbar');
const status = document.getElementById('news-editor-status');
const inlineImage = document.getElementById('inlineImage');
const fontFamily = document.getElementById('fontFamily');
const fontSize = document.getElementById('fontSizeInput');
const save = form.querySelector('button[type="submit"]');

let selectionRange;
editor.innerHTML = content.value;
editor.hidden = false;
toolbar.hidden = false;
content.hidden = true;
content.required = false;

function showStatus(message) {
    status.textContent = message;
    status.hidden = !message;
}

document.addEventListener('selectionchange', () => {
    const selection = window.getSelection();
    if (!selection.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) selectionRange = range.cloneRange();
});

function focusEditor(range = selectionRange) {
    editor.focus();
    const selection = window.getSelection();
    if (!range || !editor.contains(range.commonAncestorContainer)) {
        range = document.createRange();
        range.selectNodeContents(editor);
        range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
    return range;
}

for (const button of toolbar.querySelectorAll('[data-command]')) {
    button.addEventListener('mousedown', event => event.preventDefault());
    button.addEventListener('click', () => {
        focusEditor();
        document.execCommand(button.dataset.command);
    });
}

function applyStyle(property, value) {
    const range = focusEditor();
    if (range.collapsed) {
        showStatus('Pilih teks yang ingin diformat.');
        return;
    }
    const span = document.createElement('span');
    span.style[property] = value;
    span.append(range.extractContents());
    range.insertNode(span);
    range.selectNodeContents(span);
    focusEditor(range);
    showStatus('');
}

document.getElementById('applyFontSize').addEventListener('click', () => {
    if (fontSize.value && fontSize.reportValidity()) {
        applyStyle('fontSize', fontSize.value + 'px');
    }
});
fontFamily.addEventListener('change', () => {
    if (fontFamily.value) applyStyle('fontFamily', fontFamily.value);
    fontFamily.value = '';
});

inlineImage.addEventListener('change', async () => {
    const file = inlineImage.files[0];
    if (!file) return;
    const range = selectionRange?.cloneRange();
    const data = new FormData();
    data.append('image', file);
    inlineImage.disabled = true;
    save.disabled = true;
    showStatus('Mengunggah gambar…');
    try {
        const response = await fetch('/dashboard/upload-inline-image', { method: 'POST', body: data });
        if (!response.ok) throw new Error('Upload failed');
        const { url } = await response.json();
        if (typeof url !== 'string' || !url.startsWith('/uploads/posts/')) throw new Error('Invalid image URL');
        focusEditor(range);
        document.execCommand('insertImage', false, url);
        showStatus('Gambar ditambahkan.');
    } catch {
        showStatus('Gambar gagal diunggah. Silakan coba lagi.');
    } finally {
        inlineImage.value = '';
        inlineImage.disabled = false;
        save.disabled = false;
    }
});

const thumbnail = document.getElementById('thumbnail');
const preview = document.getElementById('thumbnailPreview');
let previewUrl;
thumbnail.addEventListener('change', () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const file = thumbnail.files[0];
    preview.hidden = !file?.type.startsWith('image/');
    if (preview.hidden) {
        preview.removeAttribute('src');
        return;
    }
    previewUrl = URL.createObjectURL(file);
    preview.src = previewUrl;
});

form.addEventListener('submit', event => {
    if (!editor.textContent.trim() && !editor.querySelector('img')) {
        event.preventDefault();
        showStatus('Isi kabar wajib diisi.');
        editor.focus();
        return;
    }
    const html = editor.innerHTML.trim();
    content.value = /<[^>]+>/.test(html) ? html : html.split(/\n{2,}/)
        .map(paragraph => '<p>' + paragraph.replace(/\n/g, '<br>') + '</p>').join('');
});
