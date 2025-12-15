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

const form = document.querySelector('form');
form.addEventListener('submit', () => {
    document.getElementById('isi').value =
        document.getElementById('editor').innerHTML;
});

function applyFontSize() {
    const size = document.getElementById('fontSize').value;
    if (!size) return; // normal
    const ta = document.getElementById('isi');
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    if (start === end) { // nothing selected
        // insert span with placeholder
        const insert = '<span style="font-size:' + size + '">Your text</span>';
        const before = ta.value.substring(0, start);
        const after = ta.value.substring(end);
        ta.value = before + insert + after;
        ta.focus();
        ta.selectionStart = start + insert.indexOf('Your text');
        ta.selectionEnd = ta.selectionStart + 'Your text'.length;
    } else {
        const selected = ta.value.substring(start, end);
        const before = ta.value.substring(0, start);
        const after = ta.value.substring(end);
        ta.value = before + '<span style="font-size:' + size + '">' + selected + '</span>' + after;
        ta.focus();
        ta.selectionStart = start + ('<span style="font-size:' + size + '">').length;
        ta.selectionEnd = ta.selectionStart + selected.length;
    }
    // reset select to Normal
    document.getElementById('fontSize').value = '';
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
            // Split by two or more newlines into paragraphs
            const paras = raw.split(/\n{2,}/).map(p => p.replace(/\n/g, '<br>'));
            ta.value = paras.map(p => `<p>${p}</p>`).join('');
        }
    });
}
