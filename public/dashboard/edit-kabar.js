const inlineInput = document.getElementById('inlineImage');
const editor = document.getElementById('editor');

// Populate existing content in editor on page load
window.addEventListener('DOMContentLoaded', function () {
    const isiTextarea = document.getElementById('isi');
    if (isiTextarea && isiTextarea.value) {
        editor.innerHTML = isiTextarea.value;
    }
});

inlineInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
        const res = await fetch('/dashboard/upload-inline-image', {
            method: 'POST',
            body: formData
        });

        if (!res.ok) throw new Error('Upload failed');

        const data = await res.json();

        // Insert image at cursor
        document.execCommand('insertImage', false, data.url);

    } catch (err) {
        alert('Image upload failed');
        console.error(err);
    }

    // reset input
    e.target.value = '';
});


function formatWrap(startTag, endTag) {
    const ta = document.getElementById('isi');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.substring(start, end);
    const before = ta.value.substring(0, start);
    const after = ta.value.substring(end);
    ta.value = before + startTag + selected + endTag + after;
    // restore selection to inside tags
    ta.focus();
    ta.selectionStart = start + startTag.length;
    ta.selectionEnd = start + startTag.length + selected.length;
}

function cmd(command) {
    document.execCommand(command, false, null);
}

function undo() {
    document.execCommand('undo', false, null);
}

function redo() {
    document.execCommand('redo', false, null);
}

const form = document.querySelector('form');
form.addEventListener('submit', () => {
    document.getElementById('isi').value =
        document.getElementById('editor').innerHTML;
});

function applyFontSize() {
    const sizeInput = document.getElementById('fontSizeInput').value;
    if (!sizeInput) return; // no size entered
    const size = isNaN(sizeInput) ? sizeInput : sizeInput + 'px';
    const editor = document.getElementById('editor');
    editor.focus();
    
    const selection = window.getSelection();
    if (selection.toString().length === 0) {
        // nothing selected, insert placeholder span
        const span = document.createElement('span');
        span.style.fontSize = size;
        span.textContent = 'Your text';
        editor.appendChild(span);
        // position cursor inside the span
        const range = document.createRange();
        range.selectNodeContents(span);
        selection.removeAllRanges();
        selection.addRange(range);
    } else {
        // wrap selected text
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.style.fontSize = size;
        span.appendChild(range.extractContents());
        range.insertNode(span);
        // move cursor after span
        range.setStartAfter(span);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
    }
    // reset input
    document.getElementById('fontSizeInput').value = '';
}

function applyFontFamily() {
    const family = document.getElementById('fontFamily').value;
    if (!family) return; // no family selected
    const editor = document.getElementById('editor');
    editor.focus();
    
    const selection = window.getSelection();
    if (selection.toString().length === 0) {
        // nothing selected, insert placeholder span
        const span = document.createElement('span');
        span.style.fontFamily = family;
        span.textContent = 'Your text';
        editor.appendChild(span);
        // position cursor inside the span
        const range = document.createRange();
        range.selectNodeContents(span);
        selection.removeAllRanges();
        selection.addRange(range);
    } else {
        // wrap selected text
        const range = selection.getRangeAt(0);
        const span = document.createElement('span');
        span.style.fontFamily = family;
        span.appendChild(range.extractContents());
        range.insertNode(span);
        // move cursor after span
        range.setStartAfter(span);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
    }
    // reset select
    document.getElementById('fontFamily').value = '';
}

// Thumbnail preview
if (document.getElementById('thumbnail')) {
    document.getElementById('thumbnail').addEventListener('change', function (ev) {
        const preview = document.getElementById('thumbnailPreview');
        preview.innerHTML = '';
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) return;
        const reader = new FileReader();
        reader.onload = function (e) {
            const img = document.createElement('img');
            img.src = e.target.result;
            img.style.maxWidth = '160px';
            img.style.maxHeight = '100px';
            img.style.objectFit = 'cover';
            img.style.borderRadius = '6px';
            preview.appendChild(img);
        };
        reader.readAsDataURL(file);
    });
}

// Convert plain-text newlines to paragraphs and <br> before submit
var editKabarForm = document.querySelector('form[action*="/edit-kabar/"]');
if (editKabarForm) {
    editKabarForm.addEventListener('submit', function (e) {
        const ta = document.getElementById('isi');
        if (!ta) return;
        let raw = ta.value || '';
        raw = raw.trim();
        if (!raw) return;
        // If content already contains HTML tags, skip auto-paragraphing to avoid mangling user HTML
        if (!/<[^>]+>/.test(raw)) {
            // Split by two or more newlines into paragraphs, preserve single newlines as <br>
            const paras = raw.split(/\n{2,}/).map(p => p.replace(/\n/g, '<br>'));
            ta.value = paras.map(p => `<p>${p}</p>`).join('');
        }
    });
}
