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

// Inline images preview and insertion
if (document.getElementById('inlineImage')) {
    document.getElementById('inlineImage').addEventListener('change', function (ev) {
        const files = ev.target.files;
        if (!files || !files.length) return;
        const ta = document.getElementById('isi');
        const start = ta.selectionStart || ta.value.length || 0;
        const inlinePreview = document.getElementById('inlinePreview');
        Array.from(files).forEach((file) => {
            if (!file.type.startsWith('image/')) return;
            const reader = new FileReader();
            reader.onload = function (e) {
                const dataUrl = e.target.result;
                const imgTag = `<img src="${dataUrl}" alt="inline-image" style="max-width:100%;height:auto;" />`;
                // Insert into textarea value at cursor (for first file) or append for more
                const before = ta.value.substring(0, start);
                const after = ta.value.substring(start);
                ta.value = before + imgTag + after;
                // move cursor after inserted image for subsequent inserts
                const newPos = before.length + imgTag.length;
                ta.selectionStart = ta.selectionEnd = newPos;

                // Create preview thumbnail
                const thumb = document.createElement('img');
                thumb.src = dataUrl;
                thumb.style.width = '120px';
                thumb.style.height = '80px';
                thumb.style.objectFit = 'cover';
                thumb.style.borderRadius = '6px';
                thumb.style.cursor = 'pointer';
                thumb.title = 'Click to insert again';
                // clicking the preview will insert the image HTML at cursor
                thumb.addEventListener('click', function () {
                    const pos = ta.selectionStart || ta.value.length;
                    const b = ta.value.substring(0, pos);
                    const a = ta.value.substring(pos);
                    ta.value = b + imgTag + a;
                });
                inlinePreview.appendChild(thumb);
            };
            reader.readAsDataURL(file);
        });
        // Clear input so same file can be reselected
        ev.target.value = '';
    });
}

// Convert plain-text newlines to paragraphs and <br> before submit
var tambahBeritaForm = document.querySelector('form[action="/dashboard/tambah-berita"]');
if (tambahBeritaForm) {
    tambahBeritaForm.addEventListener('submit', function (e) {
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
