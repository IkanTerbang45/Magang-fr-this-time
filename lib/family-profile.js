const { readArray, recordTypes, staffCategory, listDocuments, memberFilter, fullWebUrl } = require('./family-records');
const { staffRoleLabel, childEducationLabel, alumniStatusLabel } = require('./family-directory');

const reasonLabels = recordTypes.anak.groups.flatMap(([, fields]) => fields)
    .find(field => field.key === 'IntakeReasons').options;
const genderLabels = { L: 'Laki-laki', P: 'Perempuan' };
const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });

function formatDate(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.valueOf()) ? null : dateFormat.format(date);
}

function fields(entries) {
    return entries.filter(([, value]) => value != null && value !== '');
}

function childProfile(record) {
    const reasons = readArray(record.IntakeReasons).map(reason =>
        reason === 'lainnya' ? record.IntakeReasonOther || reasonLabels.lainnya :
            Object.hasOwn(reasonLabels, reason) ? reasonLabels[reason] : null
    ).filter(Boolean).join(', ');
    const education = childEducationLabel(record);
    const birth = [record.Birthplace, formatDate(record.Birthdate)].filter(Boolean).join(', ');
    const gender = genderLabels[record.Gender];
    return {
        category: 'anak', label: 'Anak Asuh', anchor: 'anak-asuh',
        subtitle: record.School || 'Anak Asuh',
        summary: fields([
            ['Jenis Kelamin', gender],
            [reasons ? 'Keterangan Sosial' : 'Status Pendidikan', reasons || education],
            ['Telepon Wali', record.ContactPhone],
            ['Sekolah', record.School],
            ['Tempat, Tanggal Lahir', birth],
            ['Alamat Orang Tua / Wali', record.Address]
        ]),
        sections: [
            { title: 'Informasi Pribadi', fields: fields([
                ['Nama Lengkap', record.Name],
                ['Nomor Registrasi', record.RegistrationNumber],
                ['Nama Panggilan', record.Nickname],
                ['Jenis Kelamin', gender],
                ['Tanggal Lahir', formatDate(record.Birthdate)],
                ['Agama', record.Religion]
            ]) },
            { title: 'Pendidikan', fields: fields([
                ['Sekolah Terakhir', record.School],
                ['Kelas', record.Grade],
                ['Status Pendidikan', education]
            ]) },
            { title: 'Keterangan Pengasuhan', fields: fields([
                ['Tanggal Masuk Panti', formatDate(record.IntakeDate)],
                ['Nama Wali', record.GuardianName],
                ['Hubungan Wali', record.GuardianRelationship],
                ['Alasan Masuk', reasons]
            ]) }
        ]
    };
}

function staffProfile(record) {
    const role = staffRoleLabel(record);
    const gender = genderLabels[record.Gender];
    const birth = [record.Birthplace, formatDate(record.Birthdate)].filter(Boolean).join(', ');
    const category = staffCategory(record.StaffRole);
    return {
        category, label: recordTypes[category].label, anchor: category === 'guru' ? 'guru-karyawan' : 'tim-pengurus',
        subtitle: record.Position || role || 'Petugas LKSA',
        summary: fields([
            ['Jenis Kelamin', gender],
            ['Status di LKSA', role],
            [record.ContactPhone ? 'Telepon' : 'Masa Jabatan / Aktif', record.ContactPhone || record.Term],
            [record.StaffRole === 'guru' ? 'Mata Pelajaran' : 'Jabatan', record.Position],
            ['Tempat, Tanggal Lahir', birth],
            ['Alamat', record.Address]
        ]),
        sections: [
            { title: 'Informasi Pribadi', fields: fields([
                ['Nama Lengkap', record.Name],
                ['Pekerjaan', record.Occupation],
                ['Masa Jabatan / Aktif', record.Term],
                ['Email', record.Email],
                ['Tanggal Lahir', formatDate(record.Birthdate)]
            ]) },
            { title: 'Riwayat Pendidikan', items: readArray(record.EducationHistory) },
            { title: 'Riwayat Organisasi', items: readArray(record.OrganizationHistory) }
        ]
    };
}

function alumniProfile(record) {
    const birth = [record.Birthplace, formatDate(record.Birthdate)].filter(Boolean).join(', ');
    return {
        category: 'alumni', label: 'Alumni', anchor: 'alumni',
        subtitle: record.Occupation || 'Alumni',
        summary: fields([
            ['Jenis Kelamin', genderLabels[record.Gender]],
            ['Status', alumniStatusLabel(record)],
            ['Pekerjaan', record.Occupation],
            ['Pendidikan Terakhir', record.LastEducation || record.School],
            ['Tempat, Tanggal Lahir', birth],
            ['Alamat', record.AlumniAddress],
            ['No. HP', record.AlumniPhone]
        ]),
        sections: [
            { title: 'Informasi Pribadi', fields: fields([
                ['Nama Lengkap', record.Name],
                ['Nama Panggilan', record.Nickname],
                ['Nomor Registrasi', record.RegistrationNumber],
                ['Agama', record.Religion],
                ['Media Sosial', fullWebUrl(record.SocialMediaLink)]
            ]) },
            { title: 'Riwayat Pengasuhan', fields: fields([
                ['Tanggal Masuk Panti', formatDate(record.IntakeDate)],
                ['Tanggal Lulus Panti', formatDate(record.GraduationDate)],
                ['Alamat Orang Tua / Wali', record.Address],
                ['Telepon Wali', record.ContactPhone]
            ]) }
        ]
    };
}

function getFamilyProfile(db, category, id, canEdit) {
    const child = category === 'anak';
    const alumni = category === 'alumni';
    const table = child || alumni ? 'BiodataAnak' : 'BiodataPengasuh';
    const publicFields = alumni ? 'School, LastEducation, Occupation, AlumniStatus, SocialMediaLink' : child ?
        'School, Grade, EducationStatus' :
        'Position, StaffRole, StaffStatus, Term, Occupation, EducationHistory, OrganizationHistory';
    const privateFields = alumni ? 'RegistrationNumber, Nickname, Religion, AlumniAddress, AlumniPhone, IntakeDate, GraduationDate' : child ?
        'RegistrationNumber, Nickname, Religion, IntakeReasons, IntakeReasonOther, IntakeDate, GuardianName, GuardianRelationship' :
        'Email';
    const record = db.prepare(`
        SELECT ID, Name, Gender, coalesce(length(PHOTO), 0) > 0 AS hasPhoto, ${publicFields}
        ${canEdit ? `, Birthplace, Birthdate, Address, coalesce(ContactPhone, cast(Phone AS TEXT)) AS ContactPhone, ${privateFields}` : ''}
        FROM ${table} WHERE ID = ? ${child || alumni ? 'AND ' + memberFilter(category) : ''}
    `).get(id);

    if (!record) return null;
    const profile = alumni ? alumniProfile(record) : child ? childProfile(record) : staffProfile(record);
    return {
        ...profile,
        name: record.Name,
        photo: record.hasPhoto ? `/photo/${category}/${record.ID}` : '/Resources/ref/avatar_placeholder.png',
        editLink: canEdit ? `/dashboard/data-keluarga/${profile.category}/${record.ID}/edit` : null,
        deleteLink: canEdit ? `/dashboard/data-keluarga/${profile.category}/${record.ID}/delete` : null,
        documents: canEdit ? listDocuments(db, recordTypes[profile.category], record.ID) : null,
        sections: profile.sections.filter(section => section.fields?.length || section.items?.length)
    };
}

module.exports = { getFamilyProfile };
