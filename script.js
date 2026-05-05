// --- STATE MANAGEMENT ---
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('.tab-content');
const moodBtns = document.querySelectorAll('.mood-btn');

let activeMood = null;
let appState = {
    viewDate: new Date(),
    isYearView: false
};

// --- TAB SWITCHING ---
navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navLinks.forEach(l => l.classList.remove('active'));
        sections.forEach(s => s.classList.remove('active'));

        link.classList.add('active');
        const target = link.getAttribute('data-target');
        document.getElementById(target).classList.add('active');

        if (target === 'pixel-section') renderPixels();
        if (target === 'journal-section') renderJournal();
    });
});

// --- MOOD LOGGING ---
moodBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        moodBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        activeMood = {
            name: btn.dataset.mood,
            color: btn.dataset.color
        };
    });
});

document.getElementById('save-mood').addEventListener('click', () => {
    if (!activeMood) return alert("Please select an emoji!");

    // Get local date string YYYY-MM-DD avoiding timezone offset issues
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const note = document.getElementById('mood-note').value;

    // Save Pixel Data (Date -> Color)
    const pixels = JSON.parse(localStorage.getItem('pixelData') || '{}');
    pixels[today] = activeMood.color;
    localStorage.setItem('pixelData', JSON.stringify(pixels));

    // Save Mood History
    const history = JSON.parse(localStorage.getItem('moodHistory') || '[]');
    history.unshift({
        date: new Date().toLocaleDateString(),
        mood: activeMood.name,
        note: note,
        color: activeMood.color
    });
    localStorage.setItem('moodHistory', JSON.stringify(history));

    alert("Mood recorded for today!");
    document.getElementById('mood-note').value = "";

    // Reset selection
    moodBtns.forEach(b => b.classList.remove('selected'));
    activeMood = null;
});

// --- PIXEL GRID GENERATION ---
const monthSelect = document.getElementById('month-select');
const yearSelect = document.getElementById('year-select');
const monthDisplay = document.getElementById('month-display');
const gridContainer = document.getElementById('pixel-grid-container');
const toggleViewBtn = document.getElementById('toggle-view');

const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
];

function initSelectors() {
    // Populate Months
    monthSelect.innerHTML = '';
    months.forEach((m, index) => {
        const opt = document.createElement('option');
        opt.value = index;
        opt.innerHTML = m;
        monthSelect.appendChild(opt);
    });

    // Populate Years (2020 to 2035)
    yearSelect.innerHTML = '';
    const startYear = 2020;
    const endYear = 2035;
    for (let y = startYear; y <= endYear; y++) {
        let opt = document.createElement('option');
        opt.value = y;
        opt.innerHTML = y;
        yearSelect.appendChild(opt);
    }

    // Set initial values
    monthSelect.value = appState.viewDate.getMonth();
    yearSelect.value = appState.viewDate.getFullYear();
}

function renderPixels() {
    const pixelData = JSON.parse(localStorage.getItem('pixelData') || '{}');
    gridContainer.innerHTML = '';

    const selectedMonth = parseInt(monthSelect.value);
    const selectedYear = parseInt(yearSelect.value);

    appState.viewDate.setMonth(selectedMonth);
    appState.viewDate.setFullYear(selectedYear);

    if (appState.isYearView) {
        // --- YEAR VIEW ---
        monthDisplay.innerText = `Year ${selectedYear}`;
        const yearGrid = document.createElement('div');
        yearGrid.className = 'year-grid';

        // Disable month select in year view
        monthSelect.style.display = 'none';

        for (let m = 0; m < 12; m++) {
            const monthCol = document.createElement('div');
            monthCol.className = 'month-column';

            const monthLabel = document.createElement('div');
            monthLabel.className = 'month-column-header';
            monthLabel.innerText = months[m].substring(0, 3);
            monthCol.appendChild(monthLabel);

            const daysInMonth = new Date(selectedYear, m + 1, 0).getDate();

            for (let d = 1; d <= daysInMonth; d++) {
                const dateKey = `${selectedYear}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const pixel = document.createElement('div');
                pixel.className = 'year-pixel';
                pixel.title = `${months[m]} ${d}, ${selectedYear}`;

                if (pixelData[dateKey]) {
                    pixel.style.backgroundColor = pixelData[dateKey];
                }
                monthCol.appendChild(pixel);
            }
            yearGrid.appendChild(monthCol);
        }
        gridContainer.appendChild(yearGrid);

    } else {
        // --- MONTH VIEW ---
        monthSelect.style.display = 'inline-block';
        monthDisplay.innerText = `${months[selectedMonth]} ${selectedYear}`;

        const monthGrid = document.createElement('div');
        monthGrid.className = 'pixel-grid';

        const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();

        for (let i = 1; i <= daysInMonth; i++) {
            const dateKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
            const pixel = document.createElement('div');
            pixel.className = 'pixel';
            pixel.innerText = i;

            if (pixelData[dateKey]) {
                pixel.style.backgroundColor = pixelData[dateKey];
                pixel.style.color = 'white';
                pixel.style.border = 'none';
            }

            monthGrid.appendChild(pixel);
        }
        gridContainer.appendChild(monthGrid);
    }
}

// Event Listeners for Dropdowns and Toggles
monthSelect.addEventListener('change', renderPixels);
yearSelect.addEventListener('change', renderPixels);

toggleViewBtn.addEventListener('click', (e) => {
    appState.isYearView = !appState.isYearView;
    e.target.innerText = appState.isYearView ? "View Single Month" : "View Full Year";
    renderPixels();
});

// --- JOURNALING ---
document.getElementById('save-journal').addEventListener('click', () => {
    const title = document.getElementById('journal-title').value;
    const text = document.getElementById('journal-text').value;

    if (!title || !text) return alert("Please fill in both fields");

    const entries = JSON.parse(localStorage.getItem('journalEntries') || '[]');
    entries.unshift({ title, text, date: new Date().toLocaleString() });
    localStorage.setItem('journalEntries', JSON.stringify(entries));

    document.getElementById('journal-title').value = "";
    document.getElementById('journal-text').value = "";
    renderJournal();
});

function renderJournal() {
    const historyDiv = document.getElementById('journal-history');
    const entries = JSON.parse(localStorage.getItem('journalEntries') || '[]');

    if (entries.length === 0) {
        historyDiv.innerHTML = '<p class="subtitle" style="text-align:center;">No journal entries yet. Start writing!</p>';
        return;
    }

    historyDiv.innerHTML = entries.map(entry => `
        <div class="entry-card">
            <h3>${entry.title}</h3>
            <small>${entry.date}</small>
            <p>${entry.text}</p>
        </div>
    `).join('');
}

// Initialize application
initSelectors();
renderPixels();