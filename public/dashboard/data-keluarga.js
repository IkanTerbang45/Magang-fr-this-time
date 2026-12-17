const familyForm = document.querySelector('.family-form');

function matchesFields(conditions) {
    return Object.entries(JSON.parse(conditions)).every(([key, expected]) => {
        const controls = Array.from(familyForm.elements).filter(control => control.name === key && !control.disabled);
        const values = controls
            .filter(control => control.type !== 'checkbox' || control.checked)
            .map(control => control.value.trim());
        return expected === true ? values.some(Boolean) : values.includes(expected);
    });
}

function updateFamilyFields() {
    for (const field of familyForm.querySelectorAll('[data-when], [data-unless]')) {
        const visible = (!field.dataset.when || matchesFields(field.dataset.when)) &&
            (!field.dataset.unless || !matchesFields(field.dataset.unless));
        field.hidden = !visible;
        for (const control of field.querySelectorAll('input, select, textarea')) control.disabled = !visible;
    }

    const year = familyForm.querySelector('[data-term-year]');
    if (!year) return;

    const fixedTerm = familyForm.querySelector('[data-term-default]');
    const role = familyForm.elements.namedItem('StaffRole').value;
    const activeManager = role === 'pengelola' && familyForm.elements.namedItem('StaffStatus').value === 'aktif';
    year.hidden = activeManager;
    year.disabled = activeManager;
    fixedTerm.hidden = !activeManager;
    familyForm.querySelector('label[for="Term"], label[for="TermDefault"]').htmlFor = activeManager ? 'TermDefault' : 'Term';
    familyForm.querySelector('label[for="Position"]').textContent =
        role === 'guru' ? 'Mata Pelajaran' : role === 'pengelola' ? 'Jabatan' : 'Jabatan / Mata Pelajaran';
}

if (familyForm) {
    familyForm.addEventListener('input', event => {
        const list = event.target.closest('[data-family-list]');
        const lastField = list?.lastElementChild;
        if (event.target === lastField && lastField.value.trim() && list.querySelectorAll('input').length < 30) {
            const newField = lastField.cloneNode();
            newField.value = '';
            list.append(newField);
        }
        updateFamilyFields();
    });
    updateFamilyFields();
}
