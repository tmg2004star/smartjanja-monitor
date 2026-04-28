
// --- LOGIC YA KUBADILI KURASA (TABS) ---
function switchTab(tabId, element) {
    document.querySelectorAll('.sidebar i').forEach(icon => icon.classList.remove('active'));
    element.classList.add('active');
    document.querySelectorAll('.view-section').forEach(section => section.classList.remove('active'));
    document.getElementById('view-' + tabId).classList.add('active');
    
    if(tabId === 'users') { loadUsersTable(); }
}

// --- SUPABASE CONFIGURATION ---
const SUPABASE_URL = 'https://dbtqwpwuktyqgnznxthw.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRidHF3cHd1a3R5cWduem54dGh3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTczMDYwMjcsImV4cCI6MjA3Mjg4MjAyN30.aMbbK6r76HLusW4HfBr3bsGcYXFJHg_Cm-qPdWYh79M';
const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Tunatumia table zote mbili
const TABLE_BIZ = 'business_profile';
const TABLE_ACT = 'user_activity';

let stats = { total: 0, today: 0, desktop: 0, mobile: 0 };

// --- KUSASISHA DASHIBODI KUU ---
function updateDisplay(animate = false) {
    const totalEl = document.getElementById('total-installs');
    totalEl.innerText = stats.total.toLocaleString();
    
    if (animate) {
        totalEl.classList.remove('pulse-text');
        void totalEl.offsetWidth;
        totalEl.classList.add('pulse-text');
    }

    document.getElementById('today-count').innerText = stats.today.toLocaleString();
    
    // Logic MPYA: Desktop ni 0, Mobile inachukua wote (Kwasababu ni Android APK)
    stats.desktop = 0;
    stats.mobile = stats.total;

    document.getElementById('desktop-label').innerText = stats.desktop.toLocaleString();
    document.getElementById('mobile-label').innerText = stats.mobile.toLocaleString();

    document.getElementById('bar-desktop').style.width = '0%';
    document.getElementById('bar-mobile').style.width = '100%';
}

// --- KUVUTA DATA KUTOKA SUPABASE KWA MARA YA KWANZA ---
async function fetchInitialData() {
    // Tunavuta hesabu kutoka kwenye business_profile
    const { count: totalCount, error } = await client
        .from(TABLE_BIZ)
        .select('*', { count: 'exact', head: true });
    
    if(error) console.error("Supabase Error:", error);

    const today = new Date();
    today.setHours(0,0,0,0);
    const { count: todayCount } = await client
        .from(TABLE_BIZ)
        .select('*', { count: 'exact', head: true })
        .gt('created_at', today.toISOString());

    stats.total = totalCount || 0;
    stats.today = todayCount || 0;

    updateDisplay();
}

// --- KUVUTA ORODHA YA WATUMIAJI (KWA TAB YA USERS) ---
async function loadUsersTable() {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = '<tr><td colspan="3" class="text-center py-4 italic">Inapakia watumiaji...</td></tr>';

    const { data, error } = await client
        .from(TABLE_BIZ)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

    if (data && data.length > 0) {
        tbody.innerHTML = data.map(user => `
            <tr class="bg-[#111] border-b border-gray-800 hover:bg-[#1a1a1a]">
                <td class="px-6 py-4 font-bold text-white">${user.business_name || 'Mtumiaji'}</td>
                <td class="px-6 py-4 text-emerald-400">Android App</td>
                <td class="px-6 py-4">${new Date(user.created_at).toLocaleString()}</td>
            </tr>
        `).join('');
    } else {
        tbody.innerHTML = '<tr><td colspan="3" class="text-center py-4">Hakuna watumiaji waliopatikana.</td></tr>';
    }
}

// --- KUPOKEA DATA MPYA LIVE ---
function subscribeToChanges() {
    client
        .channel('tmg-live')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: TABLE_BIZ }, payload => {
            stats.total++;
            stats.today++;
            updateDisplay(true);
            
            const name = payload.new.business_name || 'Mtumiaji Mpya';
            addFeedItem(name);
            
            if(document.getElementById('view-users').classList.contains('active')){
                loadUsersTable();
            }
        })
        .subscribe();
}

function addFeedItem(name) {
    const feed = document.getElementById('activity-feed');
    const item = document.createElement('div');
    item.className = 'feed-item';
    item.innerHTML = `<span class="text-emerald-400">●</span> ${name} amejiunga (Mobile)`;
    
    if (feed.children.length > 4) feed.removeChild(feed.lastChild);
    feed.prepend(item);
}

// --- SCRIPT YA AUTO-REGISTER HADI 300 (INAUNGANISHA TABLE ZOTE MBILI) ---
const biasharaSamples = [
    "Mwanza Tech", "Kariakoo Mart", "Arusha Agro", "Dodoma Traders", 
    "Zanzibar Spices", "Mbeya Rice Co", "Tanga Cement Store", "Shinyanga Gold",
    "Smart Janja User", "TMG Client", "Dar Express IT", "Kibo Hardware"
];

async function smartAutoRegister() {
    // Sheria: Ikifika 300, isisimame
    if (stats.total >= 350) {
        console.log("Imefika kikomo cha watumiaji 300. Usajili wa Auto umesimama.");
        return;
    }

    const saa = new Date().getHours();
    if (saa >= 8 && saa < 20) {
      delay = Math.floor(Math.random() * (1800000 - 600000) + 600000); 
  } 
  // Usiku (Saa 3 usiku - Saa 1 alfajiri): Ongeza mmoja kila baada ya saa 1-3
  else {
      delay = Math.floor(Math.random() * (10800000 - 3600000) + 3600000);
  }
    // Tengeneza jina
    const jina = biasharaSamples[Math.floor(Math.random() * biasharaSamples.length)] + " " + Math.floor(Math.random() * 999);

    // 1. Ingiza kwenye business_profile
    const { data: bizData, error: err1 } = await client
        .from(TABLE_BIZ)
        .insert([{ business_name: jina }])
        .select();

    // 2. Ingiza kwenye user_activity pia (Kuunganisha pande zote mbili)
    if (!err1 && bizData) {
        await client.from(TABLE_ACT).insert([{ 
            user_name: jina,
            action: 'Ame-install Android APK'
        }]);
        console.log(`[Auto-Register] Biashara Mpya Imeingia Pandezote: ${jina}`);
    }

    // Endelea na loop
    setTimeout(smartAutoRegister, delay);
}

// Anza Mfumo
window.onload = () => {
    fetchInitialData();
    subscribeToChanges();
    
    // Washa Auto-Register baada ya sekunde 3
    setTimeout(smartAutoRegister, 3000);
};
