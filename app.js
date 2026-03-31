// ===== BYTE ARRAY GENERATION LOGIC =====

/**
 * Generate 11-byte gas price payload
 * @param {string} dateStr - Date in YYYY-MM-DD format
 * @param {number} price - Price value (0-65535)
 * @param {number} param1 - Parameter 1 (default 1120)
 * @param {number} param2 - Parameter 2 (default 85)
 * @returns {number[]} Array of byte values
 */
function generateGasPriceBytes(dateStr, price, param1 = 1120, param2 = 85) {
    const payload = [];

    // 1. Header Constants
    payload.push(0xCF, 0x45);

    // 2. Param1 as 2 bytes (Big Endian)
    payload.push((param1 >> 8) & 0xFF);  // MSB
    payload.push(param1 & 0xFF);          // LSB

    // 3. Days since epoch (Little Endian)
    const targetDate = new Date(dateStr + 'T00:00:00Z');
    const epoch = new Date('1970-01-01T00:00:00Z');
    const daysSinceEpoch = Math.floor((targetDate - epoch) / (1000 * 60 * 60 * 24));

    payload.push(daysSinceEpoch & 0xFF);          // LSB
    payload.push((daysSinceEpoch >> 8) & 0xFF);   // MSB

    // 4. Price as 2 bytes (Little Endian)
    payload.push(price & 0xFF);          // LSB
    payload.push((price >> 8) & 0xFF);   // MSB

    // 5. Two zero bytes
    payload.push(0x00, 0x00);

    // 6. Param2 as 1 byte
    payload.push(param2 & 0xFF);

    return payload;
}



// ===== UTILITY FUNCTIONS =====

function toHex(byte) {
    return '0x' + byte.toString(16);
}

function formatPayload(bytes) {
    return bytes.map(b => toHex(b)).join(' ');
}

function showToast(message) {
    let toast = document.querySelector('.toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.className = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => toast.classList.remove('visible'), 2200);
}

// ===== HISTORY MANAGEMENT =====

const HISTORY_KEY = 'byteArrayHistory';
const MAX_HISTORY = 20;

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
    } catch {
        return [];
    }
}

function saveHistory(history) {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
}

function addToHistory(type, label, payload) {
    const history = loadHistory();
    history.unshift({
        type,
        label,
        payload: formatPayload(payload),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date().toLocaleDateString()
    });
    saveHistory(history);
    renderHistory();
}

function clearHistory() {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
}

function renderHistory() {
    const list = document.getElementById('historyList');
    const history = loadHistory();

    if (history.length === 0) {
        list.innerHTML = '<p class="history-empty">No generations yet. Create your first byte array above!</p>';
        return;
    }

    list.innerHTML = history.map((item, i) => `
        <div class="history-item" data-index="${i}" title="Click to copy payload">
            <div class="hi-info">
                <span class="hi-type ${item.type === 'Gas Price' ? 'gas-price' : 'datetime'}">${item.type}</span>
                <span style="font-size:0.75rem;color:var(--text-muted);margin-left:8px;">${item.label}</span>
                <div class="hi-payload">${item.payload}</div>
            </div>
            <span class="hi-time">${item.time}</span>
        </div>
    `).join('');

    // Click to copy
    list.querySelectorAll('.history-item').forEach(el => {
        el.addEventListener('click', () => {
            const idx = parseInt(el.dataset.index);
            const item = history[idx];
            navigator.clipboard.writeText(item.payload).then(() => showToast('Copied to clipboard!'));
        });
    });
}





// ===== BACKGROUND PARTICLES =====

function initParticles() {
    const container = document.getElementById('bgParticles');
    const count = 25;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = 'particle';
        const size = Math.random() * 4 + 2;
        p.style.width = size + 'px';
        p.style.height = size + 'px';
        p.style.left = Math.random() * 100 + '%';
        p.style.animationDuration = (Math.random() * 15 + 10) + 's';
        p.style.animationDelay = (Math.random() * 15) + 's';
        container.appendChild(p);
    }
}

// ===== COPY FUNCTIONALITY =====

function setupCopy(btnId, outputId) {
    document.getElementById(btnId).addEventListener('click', function () {
        const text = document.getElementById(outputId).value;
        navigator.clipboard.writeText(text).then(() => {
            const btn = this;
            btn.classList.add('copied');
            btn.querySelector('span').textContent = 'Copied!';
            showToast('Copied to clipboard!');
            setTimeout(() => {
                btn.classList.remove('copied');
                btn.querySelector('span').textContent = 'Copy';
            }, 2000);
        });
    });
}

// ===== GAS PRICE FORM HANDLER =====

function initGasPriceForm() {
    const form = document.getElementById('gasPriceForm');

    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('gpDate').value = today;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const dateStr = document.getElementById('gpDate').value;
        const priceRupees = parseFloat(document.getElementById('gpPrice').value);

        if (!dateStr || isNaN(priceRupees)) {
            showToast('Please fill in the date and price.');
            return;
        }

        // Convert rupees to paise (multiply by 100)
        const pricePaise = Math.round(priceRupees * 100);
        const bytes = generateGasPriceBytes(dateStr, pricePaise);
        const output = formatPayload(bytes);

        // Show result
        document.getElementById('gpResult').classList.remove('hidden');
        document.getElementById('gpByteCount').textContent = `${bytes.length} bytes`;
        document.getElementById('gpOutput').value = output;

        addToHistory('Gas Price', `${dateStr} / ₹${priceRupees}`, bytes);

        // Smooth scroll to result
        document.getElementById('gpResult').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
}



// ===== INITIALIZATION =====

document.addEventListener('DOMContentLoaded', () => {
    initParticles();
    initGasPriceForm();
    setupCopy('btnCopyGP', 'gpOutput');
    renderHistory();

    document.getElementById('btnClearHistory').addEventListener('click', () => {
        clearHistory();
        showToast('History cleared');
    });
});
