const { staffRoles, staffFilter, memberFilter, familyDisplayOrder, educationStatuses, alumniStatuses, readArray } = require('./family-records');

const staffSocials = [
    { field: 'YouTube', icon: 'youtube', domain: 'youtube.com', prefix: '@' },
    { field: 'TikTok', icon: 'tiktok', domain: 'tiktok.com', prefix: '@' },
    { field: 'Facebook', icon: 'facebook', domain: 'facebook.com', prefix: '' },
    { field: 'Instagram', icon: 'instagram', domain: 'instagram.com', prefix: '' }
];

function socialUrl(value, { domain, prefix }) {
    if (typeof value !== 'string' || !value.trim()) return null;
    const input = value.trim();
    if (/^@?[\w.-]{1,100}$/.test(input) && !input.endsWith('.com')) {
        return `https://www.${domain}/${prefix}${input.replace(/^@/, '')}`;
    }
    try {
        const url = new URL(input.includes('://') ? input : 'https://' + input);
        const samePlatform = url.hostname === domain || url.hostname.endsWith('.' + domain);
        if ((url.protocol === 'https:' || url.protocol === 'http:') &&
            samePlatform && !url.username && !url.password && url.pathname !== '/') return url.href;
    } catch {
        return null;
    }
    return null;
}

function staffRoleLabel(record) {
    const role = Object.hasOwn(staffRoles, record.StaffRole) ? staffRoles[record.StaffRole] : 'Pengurus';
    const status = { aktif: 'Aktif', lalu: 'Lalu' }[record.StaffStatus];
    return [role, status].filter(Boolean).join(' ');
}

function staffCard(record) {
    const socials = staffSocials.flatMap(platform => {
        const url = socialUrl(record[platform.field], platform);
        return url ? [{ url, label: platform.field, icon: platform.icon }] : [];
    });
    return {
        id: record.ID, name: record.Name, hasPhoto: record.hasPhoto,
        attributes: [record.Position, staffRoleLabel(record)].filter(Boolean),
        socials
    };
}

function childEducationLabel(record) {
    if (record.EducationStatus === 'lulus') return 'Tamat Sekolah';
    return Object.hasOwn(educationStatuses, record.EducationStatus) ? educationStatuses[record.EducationStatus] : null;
}

function childCard(record) {
    const status = childEducationLabel(record);
    return {
        id: record.ID, name: record.Name, hasPhoto: record.hasPhoto,
        attributes: [record.School, record.Grade && record.EducationStatus !== 'lulus' ? 'Kelas ' + record.Grade : null].filter(Boolean),
        status, socials: []
    };
}

function alumniStatusLabel(record) {
    return readArray(record.AlumniStatus).map(status => Object.hasOwn(alumniStatuses, status) ? alumniStatuses[status] : null).filter(Boolean).join(', ');
}

function alumniCard(record) {
    return {
        id: record.ID, name: record.Name, hasPhoto: record.hasPhoto,
        attributes: [record.LastEducation || record.School, record.Occupation].filter(Boolean),
        status: alumniStatusLabel(record), socials: []
    };
}

const staffDirectory = {
    category: 'pengasuh',
    table: 'BiodataPengasuh', fields: 'Position, StaffRole, StaffStatus, YouTube, TikTok, Facebook, Instagram',
    searchable: "coalesce(Position, '') || ' ' || coalesce(StaffRole, '') || ' ' || coalesce(StaffStatus, '') || CASE WHEN StaffRole IN ('guru', 'karyawan') THEN '' ELSE ' pengurus' END",
    order: familyDisplayOrder(true),
    pageSize: 8, toCard: staffCard
};

const directories = [
    {
        ...staffDirectory, key: 'tim', anchor: 'tim-pengurus', title: 'Pengurus',
        description: 'Kenali para pengurus LKSA kami.',
        filter: staffFilter('pengasuh')
    },
    {
        ...staffDirectory, key: 'guru', anchor: 'guru-karyawan', title: 'Guru & Karyawan',
        description: 'Kenali guru dan karyawan yang mendampingi anak-anak asuh kami.',
        filter: staffFilter('guru')
    },
    {
        key: 'anak', anchor: 'anak-asuh', title: 'Anak Asuh Kami', category: 'anak',
        description: 'Kenali anak-anak yang tumbuh dan belajar bersama keluarga kami.',
        table: 'BiodataAnak', fields: 'School, Grade, EducationStatus',
        filter: memberFilter('anak'), searchable: 'School', order: familyDisplayOrder(false), pageSize: 12, toCard: childCard
    },
    {
        key: 'alumni', anchor: 'alumni', title: 'Alumni Kami', category: 'alumni',
        description: 'Kenali alumni yang pernah tumbuh bersama keluarga kami.',
        table: 'BiodataAnak', fields: 'School, LastEducation, Occupation, AlumniStatus',
        filter: memberFilter('alumni'), searchable: "coalesce(LastEducation, '') || ' ' || coalesce(School, '') || ' ' || coalesce(Occupation, '')",
        order: familyDisplayOrder(false), pageSize: 12, toCard: alumniCard
    }
];

function getFamilyDirectory(db, query) {
    const search = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';
    const sections = directories.map(directory => {
        const where = `WHERE (${directory.filter || '1 = 1'}) AND (instr(lower(Name), lower(@search)) > 0
            OR instr(lower(coalesce(${directory.searchable}, '')), lower(@search)) > 0)`;
        const { total } = db.prepare(`SELECT count(*) AS total FROM ${directory.table} ${where}`).get({ search });
        const pages = Math.max(1, Math.ceil(total / directory.pageSize));
        const requested = query[directory.key];
        const page = Math.min(pages, typeof requested === 'string' && /^[1-9]\d{0,8}$/.test(requested) ? Number(requested) : 1);
        const records = db.prepare(`
            SELECT ID, Name, ${directory.fields}, coalesce(length(PHOTO), 0) > 0 AS hasPhoto
            FROM ${directory.table} ${where}
            ORDER BY ${directory.order} LIMIT @limit OFFSET @offset
        `).all({ search, limit: directory.pageSize, offset: (page - 1) * directory.pageSize });

        return {
            key: directory.key, anchor: directory.anchor, title: directory.title, category: directory.category,
            description: directory.description, page, pages, cards: records.map(directory.toCard)
        };
    });

    for (const section of sections) {
        const pageLink = next => {
            const params = new URLSearchParams();
            if (search) params.set('q', search);
            for (const candidate of sections) {
                const page = section === candidate ? next : candidate.page;
                if (page > 1) params.set(candidate.key, page);
            }
            const queryString = params.toString();
            return '/keluargaKami' + (queryString ? '?' + queryString : '') + '#' + section.anchor;
        };
        section.previous = section.page > 1 ? pageLink(section.page - 1) : null;
        section.next = section.page < section.pages ? pageLink(section.page + 1) : null;
    }
    return { search, sections };
}

module.exports = { getFamilyDirectory, staffRoleLabel, childEducationLabel, alumniStatusLabel };
