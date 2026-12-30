let allTenders = [];

// Purane naam ko naye naam se map karta hai (Karimganj ab Sribhumi hai, 2024 se)
const DISTRICT_ALIASES = {
    "Karimganj": "Sribhumi"
};

const STATE_DISTRICTS_MASTER = {
    "Assam": [
        "Bajali", "Baksa", "Barpeta", "Biswanath", "Bongaigaon", "Cachar", "Charaideo",
        "Chirang", "Darrang", "Dhemaji", "Dhubri", "Dibrugarh", "Dima Hasao", "Goalpara",
        "Golaghat", "Hailakandi", "Hojai", "Jorhat", "Kamrup", "Kamrup Metro", "Karbi Anglong",
        "Sribhumi", "Kokrajhar", "Lakhimpur", "Majuli", "Morigaon", "Nagaon", "Nalbari",
        "Sivasagar", "Sonitpur", "South Salmara-Mankachar", "Tamulpur", "Tinsukia", "Udalguri", "West Karbi Anglong"
    ],
    "Meghalaya": [
        "East Garo Hills", "East Jaintia Hills", "East Khasi Hills", "Eastern West Khasi Hills",
        "North Garo Hills", "Ri Bhoi", "South Garo Hills", "South West Garo Hills",
        "South West Khasi Hills", "West Garo Hills", "West Jaintia Hills", "West Khasi Hills"
    ],
    "Arunachal Pradesh": [
        "Anjaw", "Changlang", "Dibang Valley", "East Kameng", "East Siang", "Itanagar Capital Complex",
        "Kamle", "Kra Daadi", "Kurung Kumey", "Lepa Rada", "Lohit", "Longding", "Lower Dibang Valley",
        "Lower Siang", "Lower Subansiri", "Namsai", "Pakke Kessang", "Papum Pare", "Shi Yomi",
        "Siang", "Tawang", "Tirap", "Upper Siang", "Upper Subansiri", "West Kameng", "West Siang"
    ],
    "Nagaland": [
        "Chumoukedima", "Dimapur", "Kiphire", "Kohima", "Longleng", "Mokokchung", "Mon",
        "Niuland", "Noklak", "Peren", "Phek", "Shamator", "Tseminyu", "Tuensang", "Wokha", "Zunheboto"
    ],
    "Manipur": [
        "Bishnupur", "Chandel", "Churachandpur", "Imphal East", "Imphal West", "Jiribam",
        "Kakching", "Kamjong", "Kangpokpi", "Noney", "Pherzawl", "Senapati", "Tamenglong",
        "Tengnoupal", "Thoubal", "Ukhrul"
    ],
    "Mizoram": [
        "Aizawl", "Champhai", "Hnahthial", "Khawzawl", "Kolasib", "Lawngtlai",
        "Lunglei", "Mamit", "Saiha", "Saitual", "Serchhip"
    ],
    "Tripura": [
        "Dhalai", "Gomati", "Khowai", "North Tripura", "Sepahijala", "South Tripura", "Unakoti", "West Tripura"
    ],
    "Sikkim": [
        "Gangtok", "Gyalshing", "Mangan", "Namchi", "Pakyong", "Soreng"
    ]
};

const STATE_DEPARTMENTS_MASTER = {
    "Assam": [
        "PWD Assam", "Bodoland Territorial Council", "PHE Assam", "Health & Family Welfare Assam",
        "Education Dept Assam", "Irrigation Dept Assam", "Water Resources Assam", "GMDA Assam",
        "APDCL (Assam Power)", "Panchayat & Rural Development Assam"
    ],
    "Meghalaya": ["PHE Meghalaya", "PWD Meghalaya", "MeECL (Power)", "Health Dept Meghalaya"],
    "Arunachal Pradesh": ["Power Department Arunachal", "PWD Arunachal", "PHE & WS Arunachal", "Rural Works Dept"],
    "Nagaland": ["NPWD Nagaland", "PHED Nagaland", "Power Dept Nagaland"],
    "Manipur": ["Health Directorate Manipur", "PWD Manipur", "PHED Manipur"],
    "Mizoram": ["PWD Mizoram", "PHE Mizoram", "Power & Electricity Mizoram"],
    "Tripura": ["Education Dept Tripura", "PWD Tripura", "DWS Tripura"],
    "Sikkim": ["Tourism Dept Sikkim", "Roads & Bridges Sikkim", "Power Dept Sikkim"]
};

const DEFAULT_STATE = 'Assam';
const DEFAULT_PORTAL = 'https://assamtenders.gov.in';

/* ---------- Helpers ---------- */

function el(id) {
    return document.getElementById(id);
}

// HTML injection se bachne ke liye
function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

// Sirf http/https links allow karta hai
function safeUrl(url) {
    if (!url) return '#';
    try {
        const parsed = new URL(String(url), window.location.href);
        return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : '#';
    } catch {
        return '#';
    }
}

function normalizeDistrict(name) {
    const clean = String(name ?? '').trim();
    return DISTRICT_ALIASES[clean] || clean;
}

function getState(tender) {
    return String(tender.state || DEFAULT_STATE).trim();
}

function getDistrict(tender) {
    return normalizeDistrict(tender.district || tender.location);
}

function getDepartment(tender) {
    return String(tender.department ?? '').trim();
}

// Dropdown ko rebuild karta hai (textContent use hota hai, isliye escape ki zaroorat nahi)
function fillSelect(select, values, allLabel) {
    select.innerHTML = '';

    const allOption = document.createElement('option');
    allOption.value = 'ALL';
    allOption.textContent = allLabel;
    select.appendChild(allOption);

    [...new Set(values.filter(Boolean))].sort().forEach(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });
}

function showContainerMessage(html) {
    const container = el('live-tenders-container');
    if (container) container.innerHTML = html;
}

/* ---------- Dropdowns ---------- */

function populateStateDropdown() {
    const stateSelect = el('state-filter');
    if (!stateSelect) return;

    fillSelect(stateSelect, Object.keys(STATE_DISTRICTS_MASTER), 'All States (North East / India)');
}

function updateDistrictAndDeptDropdowns(selectedState) {
    const districtSelect = el('district-filter');
    const deptSelect = el('department-filter');
    if (!districtSelect || !deptSelect) return;

    const isAll = selectedState === 'ALL';

    // Jo tenders chune gaye state ke hain (ya sab), unhi ke districts aur departments dikhayein
    const relevantTenders = isAll
        ? allTenders
        : allTenders.filter(t => getState(t) === selectedState);

    const masterDistricts = isAll
        ? Object.values(STATE_DISTRICTS_MASTER).flat()
        : (STATE_DISTRICTS_MASTER[selectedState] || []);

    const masterDepts = isAll
        ? Object.values(STATE_DEPARTMENTS_MASTER).flat()
        : (STATE_DEPARTMENTS_MASTER[selectedState] || []);

    fillSelect(
        districtSelect,
        [...masterDistricts.map(normalizeDistrict), ...relevantTenders.map(getDistrict)],
        'All Districts'
    );

    fillSelect(
        deptSelect,
        [...masterDepts, ...relevantTenders.map(getDepartment)],
        'All Departments'
    );
}

function handleStateChange() {
    const selectedState = el('state-filter')?.value || 'ALL';
    // Dropdown rebuild hone par District/Department "All" par reset ho jaate hain
    updateDistrictAndDeptDropdowns(selectedState);
    applyFilters();
}

/* ---------- Filtering & Rendering ---------- */

function applyFilters() {
    const selectedState = el('state-filter')?.value || 'ALL';
    const selectedDistrict = el('district-filter')?.value || 'ALL';
    const selectedDept = el('department-filter')?.value || 'ALL';

    const filtered = allTenders.filter(tender => {
        const matchState = selectedState === 'ALL' || getState(tender) === selectedState;
        const matchDistrict = selectedDistrict === 'ALL' || getDistrict(tender) === selectedDistrict;
        const matchDept = selectedDept === 'ALL' || getDepartment(tender) === selectedDept;
        return matchState && matchDistrict && matchDept;
    });

    renderTenders(filtered);
}

function renderTenders(tenders) {
    const container = el('live-tenders-container');
    if (!container) return;

    if (tenders.length === 0) {
        container.innerHTML = `
            <div style="background: #0b1812; border: 1px solid #142c20; padding: 25px; border-radius: 8px; text-align: center;">
                <p style="color: #ffffff; font-weight: bold; margin-bottom: 6px;">Is filter ke liye koi active tender nahi hai.</p>
                <p style="color: #799485; font-size: 0.9rem;">"All Districts" ya "All Departments" chunein.</p>
            </div>`;
        return;
    }

    container.innerHTML = tenders.map(tender => {
        const winRateClass = tender.winRate === 'High Win Rate' ? 'high-rate' : 'medium-rate';
        const location = tender.location || getDistrict(tender);
        const state = tender.state ? ', ' + esc(tender.state) : '';
        const link = tender.link ? safeUrl(tender.link) : safeUrl(DEFAULT_PORTAL);

        return `
            <div class="tender-card">
                <div class="tender-meta">
                    <span class="district-badge">📍 ${esc(location)}${state}</span>
                    <span class="win-probability ${winRateClass}">🎯 ${esc(tender.winRate)}</span>
                </div>
                <h3>${esc(tender.title)}</h3>
                <div class="tender-value">${esc(tender.estimate)}</div>
                <p style="color: var(--muted); font-size: 0.9rem; margin: 5px 0;">
                    Department: ${esc(tender.department)} | Ref: ${esc(tender.ref)}
                </p>
                <p style="font-size: 0.85rem; color: var(--gold);">Closing Date: ${esc(tender.closingDate)}</p>
                <a class="bid-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">
                    View & Bid on Official Portal →
                </a>
            </div>`;
    }).join('');
}

/* ---------- Load ---------- */

async function loadTenders() {
    populateStateDropdown();
    updateDistrictAndDeptDropdowns('ALL');

    el('state-filter')?.addEventListener('change', handleStateChange);
    el('district-filter')?.addEventListener('change', applyFilters);
    el('department-filter')?.addEventListener('change', applyFilters);

    try {
        const response = await fetch('./tenders.json?t=' + Date.now(), { cache: 'no-store' });
        if (!response.ok) throw new Error('HTTP ' + response.status);

        const data = await response.json();
        // Array ya { tenders: [...] } dono format support karein
        allTenders = Array.isArray(data) ? data : (Array.isArray(data.tenders) ? data.tenders : []);

        updateDistrictAndDeptDropdowns(el('state-filter')?.value || 'ALL');
        applyFilters();
    } catch (error) {
        console.error('Error loading tenders:', error);
        showContainerMessage(
            `<p style="color: #ef4444; padding: 20px;">Tenders load nahi ho paaye: ${esc(error.message)}</p>`
        );
    }
}

document.addEventListener('DOMContentLoaded', loadTenders);
