const parentStatuses = { hidup: 'Masih Hidup', meninggal: 'Meninggal' };
const yesNo = { ya: 'Ya', tidak: 'Tidak' };
const managementTerm = '2025-2029';
const yearLimits = () => [1900, new Date().getFullYear() + 10];

const staffRoles = { pengelola: 'Pengurus', guru: 'Guru', karyawan: 'Karyawan' };
const educationStatuses = { bersekolah: 'Masih Bersekolah', tidak_bersekolah: 'Tidak Bersekolah', lulus: 'Tamat Sekolah' };
const alumniStatuses = { kuliah: 'Kuliah', bekerja: 'Bekerja', belum_menikah: 'Belum Menikah', sudah_menikah: 'Sudah Menikah' };
const maxNewDocuments = 5;
const displayOrderField = {
    key: 'DisplayOrder', label: 'Urutan Tampil di Keluarga Kami', type: 'number',
    help: 'Angka 1 tampil paling awal dalam kategorinya. Kosongkan untuk urutan otomatis.'
};

const staffGroups = label => [
    [label, [
        { key: 'Name', label: 'Nama', required: true },
        { ...displayOrderField, help: displayOrderField.help + ' Pengurus, guru, dan karyawan aktif tetap ditampilkan sebelum yang lalu.' },
        { key: 'Birthplace', label: 'Tempat Lahir' },
        { key: 'Birthdate', label: 'Tanggal Lahir', type: 'date' },
        { key: 'Address', label: 'Alamat', type: 'textarea' },
        { key: 'ContactPhone', label: 'Nomor Telepon', type: 'tel' },
        { key: 'Occupation', label: 'Pekerjaan' },
        { key: 'Email', label: 'Email', type: 'email' }
    ]],
    ['Data LKSA', [
        { key: 'StaffRole', label: 'Status di LKSA', options: staffRoles, required: true },
        { key: 'NBM', label: 'NBM (Nomor Baku Muhammadiyah)', when: { StaffRole: true } },
        { key: 'StaffStatus', label: 'Aktif / Lalu', options: { aktif: 'Aktif', lalu: 'Lalu' } },
        { key: 'Position', label: 'Jabatan / Mata Pelajaran' },
        { key: 'Term', label: 'Masa Jabatan / Aktif', type: 'term' }
    ]],
    ['Data Keluarga', [
        { key: 'MaritalStatus', label: 'Status Pernikahan', options: { menikah: 'Menikah', belum_menikah: 'Belum Menikah' } },
        { key: 'SpouseName', label: 'Nama Istri', unless: { MaritalStatus: 'belum_menikah' } },
        { key: 'ChildrenNames', label: 'Nama Anak', type: 'list', when: { SpouseName: true } }
    ]],
    ['Riwayat', [
        { key: 'EducationHistory', label: 'Riwayat Pendidikan', type: 'list' },
        { key: 'OrganizationHistory', label: 'Riwayat / Pengalaman Organisasi', type: 'list' }
    ]],
    ['Media Sosial', [
        { key: 'Instagram', label: 'Instagram' },
        { key: 'TikTok', label: 'TikTok' },
        { key: 'Facebook', label: 'Facebook' },
        { key: 'YouTube', label: 'YouTube' }
    ]]
];

const recordTypes = {
    anak: {
        label: 'Anak Asuh',
        table: 'BiodataAnak',
        memberCategory: 'anak',
        groups: [
            ['Data Anak', [
                { key: 'RegistrationNumber', label: 'Nomor Registrasi' },
                { key: 'Name', label: 'Nama Lengkap', required: true },
                displayOrderField,
                { key: 'Nickname', label: 'Nama Panggilan' },
                { key: 'Gender', label: 'Jenis Kelamin', options: { L: 'Laki-laki', P: 'Perempuan' } },
                { key: 'Birthplace', label: 'Tempat Lahir' },
                { key: 'Birthdate', label: 'Tanggal Lahir', type: 'date' },
                { key: 'Religion', label: 'Agama' }
            ]],
            ['Data Orang Tua / Wali', [
                { key: 'FatherName', label: 'Nama Ayah' },
                { key: 'FatherStatus', label: 'Status Ayah', options: parentStatuses },
                { key: 'MotherName', label: 'Nama Ibu' },
                { key: 'MotherStatus', label: 'Status Ibu', options: parentStatuses },
                { key: 'GuardianName', label: 'Nama Wali' },
                { key: 'GuardianRelationship', label: 'Hubungan Wali dengan Anak', when: { GuardianName: true } },
                { key: 'Address', label: 'Alamat Orang Tua / Wali', type: 'textarea' },
                { key: 'ContactPhone', label: 'Nomor Telepon / HP', type: 'tel' }
            ]],
            ['Keterangan Sosial', [
                { key: 'IntakeReasons', label: 'Alasan Masuk Panti Asuhan', type: 'choices',
                    options: { yatim: 'Yatim', piatu: 'Piatu', terlantar: 'Anak Terlantar', kekerasan: 'Korban Kekerasan', miskin: 'Fakir/Miskin', lainnya: 'Lainnya' } },
                { key: 'IntakeReasonOther', label: 'Alasan Lainnya', when: { IntakeReasons: 'lainnya' } },
                { key: 'IntakeDate', label: 'Tanggal Masuk Panti', type: 'date' },
                { key: 'School', label: 'Sekolah Terakhir' },
                { key: 'Grade', label: 'Kelas' },
                { key: 'EducationStatus', label: 'Status Pendidikan Saat Ini',
                    options: educationStatuses },
                { key: 'Hobbies', label: 'Hobi / Minat', type: 'textarea' },
                { key: 'EmotionalState', label: 'Kondisi Emosional', options: { stabil: 'Stabil', tidak_stabil: 'Tidak Stabil' } },
                { key: 'EmotionalNotes', label: 'Penjelasan Kondisi Emosional', type: 'textarea', when: { EmotionalState: 'tidak_stabil' } }
            ]],
            ['Keterangan Kesehatan', [
                { key: 'IllnessHistory', label: 'Riwayat Penyakit', type: 'textarea' },
                { key: 'HasDisability', label: 'Memiliki Disabilitas', options: yesNo },
                { key: 'DisabilityDetails', label: 'Keterangan Disabilitas', type: 'textarea', when: { HasDisability: 'ya' } },
                { key: 'HasHealthCoverage', label: 'Terdaftar dalam BPJS / KIS', options: yesNo },
                { key: 'BloodType', label: 'Golongan Darah', options: { O: 'O', A: 'A', B: 'B', AB: 'AB' } }
            ]]
        ]
    },
    alumni: {
        label: 'Alumni',
        table: 'BiodataAnak',
        memberCategory: 'alumni',
        groups: [
            ['Data Alumni', [
                { key: 'Name', label: 'Nama Lengkap', required: true },
                displayOrderField,
                { key: 'RegistrationNumber', label: 'Nomor Registrasi' },
                { key: 'Nickname', label: 'Nama Panggilan' },
                { key: 'Gender', label: 'Jenis Kelamin', options: { L: 'Laki-laki', P: 'Perempuan' } },
                { key: 'Birthplace', label: 'Tempat Lahir' },
                { key: 'Birthdate', label: 'Tanggal Lahir', type: 'date' },
                { key: 'Religion', label: 'Agama' },
                { key: 'AlumniAddress', label: 'Alamat', type: 'textarea' },
                { key: 'AlumniPhone', label: 'No. HP', type: 'tel' }
            ]],
            ['Pendidikan dan Pekerjaan', [
                { key: 'School', label: 'Sekolah Terakhir' },
                { key: 'LastEducation', label: 'Pendidikan Terakhir' },
                { key: 'Occupation', label: 'Pekerjaan' },
                { key: 'AlumniStatus', label: 'Status (boleh pilih lebih dari satu)', type: 'choices', options: alumniStatuses }
            ]],
            ['Riwayat Pengasuhan', [
                { key: 'IntakeDate', label: 'Tanggal Masuk Panti', type: 'date' },
                { key: 'GraduationDate', label: 'Tanggal Lulus Panti', type: 'date' }
            ]],
            ['Kontak Orang Tua / Wali (Opsional)', [
                { key: 'Address', label: 'Alamat Orang Tua / Wali', type: 'textarea' },
                { key: 'ContactPhone', label: 'Nomor Telepon / HP Wali', type: 'tel' }
            ]],
            ['Media Sosial', [
                { key: 'SocialMediaLink', label: 'Link Media Sosial (tulis dengan lengkap)', type: 'url' }
            ]]
        ]
    },
    pengasuh: {
        label: 'Pengurus',
        table: 'BiodataPengasuh',
        staffRole: 'pengelola',
        groups: staffGroups('Data Pengurus')
    },
    guru: {
        label: 'Guru & Karyawan',
        table: 'BiodataPengasuh',
        staffRole: 'guru',
        groups: staffGroups('Data Guru & Karyawan')
    }
};

function getRecordType(category) {
    return typeof category === 'string' && Object.hasOwn(recordTypes, category) ? recordTypes[category] : null;
}

function staffCategory(role) {
    return role === 'guru' || role === 'karyawan' ? 'guru' : 'pengasuh';
}

function staffFilter(category) {
    return category === 'guru'
        ? "StaffRole IN ('guru', 'karyawan')"
        : "(StaffRole IS NULL OR StaffRole NOT IN ('guru', 'karyawan'))";
}

function memberFilter(category) {
    return getRecordType(category)?.memberCategory === 'alumni' ? "MemberCategory = 'alumni'" : "MemberCategory = 'anak'";
}

function recordFilter(category) {
    return getRecordType(category).staffRole ? staffFilter(category) : memberFilter(category);
}

function familyDisplayOrder(isStaff) {
    const order = 'DisplayOrder IS NULL, DisplayOrder ASC, ID DESC';
    return isStaff ? "CASE StaffStatus WHEN 'aktif' THEN 0 WHEN 'lalu' THEN 2 ELSE 1 END, " + order : order;
}

function fieldsFor(type) {
    return type.groups.flatMap(([, fields]) => fields);
}

function addFamilyColumns(db) {
    db.transaction(() => {
        for (const type of Object.values(recordTypes)) {
            const columns = new Set(db.pragma(`table_info(${type.table})`).map(column => column.name));
            const keys = fieldsFor(type).map(field => field.key);
            if (type === recordTypes.anak) keys.push('CreatedAt', 'CreatedBy');
            for (const key of keys) {
                if (!columns.has(key)) {
                    const definition = key === 'DisplayOrder' ? 'INTEGER CHECK (DisplayOrder > 0)' : 'TEXT';
                    db.exec(`ALTER TABLE ${type.table} ADD COLUMN "${key}" ${definition}`);
                }
            }
        }
        db.exec(`
            UPDATE BiodataAnak
            SET EducationStatus = 'lulus', Grade = NULL
            WHERE lower(trim(Grade)) = 'lulus';
            CREATE TABLE IF NOT EXISTS FamilyDocuments (
                ID INTEGER PRIMARY KEY AUTOINCREMENT,
                ChildID INTEGER REFERENCES BiodataAnak(ID) ON DELETE CASCADE,
                StaffID INTEGER REFERENCES BiodataPengasuh(ID) ON DELETE CASCADE,
                Description TEXT NOT NULL,
                Image BLOB NOT NULL,
                MimeType TEXT NOT NULL,
                CHECK ((ChildID IS NULL) <> (StaffID IS NULL))
            );
            CREATE INDEX IF NOT EXISTS FamilyDocumentsChild ON FamilyDocuments(ChildID);
            CREATE INDEX IF NOT EXISTS FamilyDocumentsStaff ON FamilyDocuments(StaffID);
        `);
        if (!db.pragma('table_info(BiodataAnak)').some(column => column.name === 'MemberCategory')) {
            db.exec(`
                ALTER TABLE BiodataAnak ADD COLUMN MemberCategory TEXT NOT NULL DEFAULT 'anak' CHECK (MemberCategory IN ('anak', 'alumni'));
                UPDATE BiodataAnak SET MemberCategory = 'alumni' WHERE EducationStatus = 'lulus';
            `);
        }
    }).immediate();
}

function readArray(value) {
    if (!value) return [];
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed.filter(item => typeof item === 'string') : [];
    } catch {
        return [];
    }
}

function formValues(type, row) {
    if (!row) return type.memberCategory ? { Religion: 'Islam' } : { StaffRole: type.staffRole };

    const values = Object.fromEntries(fieldsFor(type).map(field => {
        const value = row[field.key];
        return [field.key, field.type === 'list' || field.type === 'choices' ? readArray(value) : value];
    }));
    values.ContactPhone ??= row.Phone == null ? null : String(row.Phone);
    if (type.staffRole && !Object.hasOwn(staffRoles, values.StaffRole)) values.StaffRole = 'pengelola';
    if (type === recordTypes.anak && !row.IntakeReasons) {
        const legacyReasons = { YATIM: ['yatim'], PIATU: ['piatu'], YATIM_PIATU: ['yatim', 'piatu'] };
        values.IntakeReasons = legacyReasons[row.ParentStatus] || [];
    }
    return values;
}

function matches(conditions, values) {
    return Object.entries(conditions).every(([key, expected]) => {
        const value = values[key];
        if (expected === true) return Boolean(value);
        return Array.isArray(value) ? value.includes(expected) : value === expected;
    });
}

function parseRecord(type, body = {}) {
    const values = {};
    const errors = [];
    const [firstYear, lastYear] = yearLimits();
    for (const field of fieldsFor(type)) {
        const { key, label } = field;
        if ((field.when && !matches(field.when, values)) || (field.unless && matches(field.unless, values))) {
            values[key] = null;
            continue;
        }
        const supplied = body[key];
        if (field.type === 'number') {
            if (supplied === undefined) continue;
            const value = typeof supplied === 'string' ? supplied.trim() : supplied;
            if (value === '') {
                values[key] = null;
            } else if (typeof value === 'string' && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0) {
                values[key] = Number(value);
            } else {
                errors.push(`${label} harus berupa bilangan bulat positif.`);
                values[key] = null;
            }
            continue;
        }
        if (field.type === 'list' || field.type === 'choices') {
            const items = [supplied].flat().filter(item => typeof item === 'string').map(item => item.trim()).filter(Boolean);
            if (field.type === 'choices') {
                if (items.some(item => !Object.hasOwn(field.options, item))) errors.push(`${label} tidak valid.`);
                values[key] = [...new Set(items.filter(item => Object.hasOwn(field.options, item)))];
            } else {
                if (items.length > 30 || items.some(item => item.length > 200)) errors.push(`${label} maksimal 30 entri, masing-masing 200 karakter.`);
                values[key] = items;
            }
            continue;
        }

        let value = typeof supplied === 'string' ? supplied.trim() : '';
        if (key === 'Grade' && value.toLowerCase() === 'lulus') {
            errors.push('Pilih Tamat Sekolah pada Status Pendidikan Saat Ini dan isi Kelas dengan kelas terakhir jika diketahui.');
        }
        if (field.type === 'term') {
            if (values.StaffRole === 'pengelola' && values.StaffStatus === 'aktif') {
                value = managementTerm;
            } else if (value && (!/^\d{4}$/.test(value) || Number(value) < firstYear || Number(value) > lastYear)) {
                errors.push(`${label} harus berupa tahun yang tersedia.`);
            }
        }

        const maxLength = field.type === 'textarea' ? 2000 : 254;
        if (field.required && !value) errors.push(`${label} wajib diisi.`);
        if (value.length > maxLength) errors.push(`${label} maksimal ${maxLength} karakter.`);
        if (value && field.options && !Object.hasOwn(field.options, value)) errors.push(`${label} tidak valid.`);
        if (value && field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) errors.push(`${label} tidak valid.`);
        if (value && field.type === 'url' && !fullWebUrl(value)) errors.push(`${label} harus berupa URL lengkap (https:// atau http://).`);
        if (value && field.type === 'date') {
            const date = new Date(value + 'T00:00:00Z');
            if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) {
                errors.push(`${label} tidak valid.`);
            }
        }
        values[key] = value || null;
    }
    if (values.IntakeDate && values.GraduationDate && values.GraduationDate < values.IntakeDate) {
        errors.push('Tanggal Lulus Panti tidak boleh sebelum Tanggal Masuk Panti.');
    }
    return { values, errors };
}

function fullWebUrl(value) {
    try {
        const url = new URL(value);
        return /^https?:\/\//i.test(value) && !url.username && !url.password ? url.href : null;
    } catch {
        return null;
    }
}

function saveRecord(db, type, values, { id, photo, username, sourceCategory }) {
    const row = Object.fromEntries(Object.entries(values).map(([key, value]) => [key, Array.isArray(value) ? JSON.stringify(value) : value]));
    if (photo) row.PHOTO = photo;
    if (type.memberCategory) row.MemberCategory = type.memberCategory;
    if (id == null && type.memberCategory) {
        row.CreatedAt = new Date().toISOString();
        row.CreatedBy = username;
    }
    const keys = Object.keys(row);
    if (id != null) {
        const filter = type.memberCategory && sourceCategory ? ' AND ' + memberFilter(sourceCategory) : '';
        return db.prepare(`UPDATE ${type.table} SET ${keys.map(key => `"${key}" = @${key}`).join(', ')} WHERE ID = @ID${filter}`).run({ ...row, ID: id });
    }
    return db.prepare(`INSERT INTO ${type.table} (${keys.map(key => `"${key}"`).join(', ')}) VALUES (${keys.map(key => '@' + key).join(', ')})`).run(row);
}

function imageType(buffer) {
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
    if (buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'image/png';
    if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    return null;
}

function documentOwner(type) {
    return type.memberCategory ? 'ChildID' : 'StaffID';
}

function listDocuments(db, type, id) {
    return db.prepare(`SELECT ID, Description FROM FamilyDocuments WHERE ${documentOwner(type)} = ? ORDER BY ID`).all(id);
}

function getDocument(db, id) {
    return db.prepare('SELECT Image, MimeType FROM FamilyDocuments WHERE ID = ?').get(id);
}

function parseDocuments(body, files) {
    const documents = [];
    const descriptions = [];
    const errors = [];
    for (let index = 0; index < maxNewDocuments; index++) {
        const raw = body?.[`documentDescription${index}`];
        const description = typeof raw === 'string' ? raw.trim() : '';
        const image = files?.[`documentImage${index}`]?.[0]?.buffer;
        if (raw != null || image) descriptions[index] = description;
        if (!description && !image) continue;
        const mimeType = image && imageType(image);
        if (!description || description.length > 200) errors.push(`Deskripsi dokumen ${index + 1} wajib diisi, maksimal 200 karakter.`);
        if (!mimeType) errors.push(`Dokumen ${index + 1} harus berupa gambar JPEG, PNG, atau WebP.`);
        if (description && mimeType) documents.push({ description, image, mimeType });
    }
    return { documents, descriptions, errors };
}

function saveDocuments(db, type, id, documents, removals) {
    const owner = documentOwner(type);
    const remove = db.prepare(`DELETE FROM FamilyDocuments WHERE ID = ? AND ${owner} = ?`);
    for (const documentId of removals) remove.run(documentId, id);
    const insert = db.prepare(`INSERT INTO FamilyDocuments (${owner}, Description, Image, MimeType) VALUES (?, ?, ?, ?)`);
    for (const document of documents) insert.run(id, document.description, document.image, document.mimeType);
}

module.exports = { recordTypes, getRecordType, addFamilyColumns, formValues, parseRecord, saveRecord, imageType, readArray, managementTerm, yearLimits,
    staffRoles, staffCategory, staffFilter, memberFilter, recordFilter, familyDisplayOrder, educationStatuses, alumniStatuses, fullWebUrl, maxNewDocuments, listDocuments, getDocument, parseDocuments, saveDocuments };
