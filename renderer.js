const tabsBar = document.getElementById('tabs-bar');
const webviewsContainer = document.getElementById('webviews-container');
const urlInput = document.getElementById('url-input');
const homeUI = document.getElementById('home-ui');
const islandInfo = document.getElementById('island-info');

let tabCount = 0;

function addNewTab(url = 'about:blank') {
    tabCount++;
    const id = `tab-${tabCount}`;
    
    // Sekme Div'i
    const tab = document.createElement('div');
    tab.className = 'tab';
    tab.id = `btn-${id}`;
    tab.onclick = (e) => { if(e.target.className !== 'close-tab') switchTab(id); };

    // Sekme Başlığı
    const title = document.createElement('span');
    title.className = 'tab-title';
    title.innerText = 'Yeni Sekme';
    tab.appendChild(title);

    // KAPATMA BUTONU (X)
    const closeBtn = document.createElement('span');
    closeBtn.className = 'close-tab';
    closeBtn.innerText = '✕';
    closeBtn.onclick = (e) => { e.stopPropagation(); closeTab(id); };
    tab.appendChild(closeBtn);

    tabsBar.insertBefore(tab, document.querySelector('.add-tab'));

    // Webview
    const view = document.createElement('webview');
    view.id = id;
    view.src = url;
    view.setAttribute('allowpopups', '');
    webviewsContainer.appendChild(view);

    // REKLAM KALKANI
    view.addEventListener('dom-ready', () => {
        view.executeJavaScript(`setInterval(() => {
            ['.adsbygoogle', '.ad-box', 'ins.adsbygoogle', 'iframe[src*="googleads"]'].forEach(s => {
                document.querySelectorAll(s).forEach(e => e.remove());
            });
        }, 1500);`);
    });

    view.addEventListener('page-title-updated', (e) => {
        title.innerText = e.title;
        if (view.classList.contains('active')) islandInfo.innerText = e.title;
    });

    switchTab(id);
}

function closeTab(id) {
    const tabBtn = document.getElementById(`btn-${id}`);
    const webview = document.getElementById(id);
    const wasActive = tabBtn.classList.contains('active');

    tabBtn.remove();
    webview.remove();

    // Eğer kapattığımız sekme aktifse, geri kalan ilk sekmeye geç
    if (wasActive) {
        const remainingTabs = document.querySelectorAll('.tab');
        if (remainingTabs.length > 0) {
            const nextId = remainingTabs[0].id.replace('btn-', '');
            switchTab(nextId);
        } else {
            addNewTab(); // Hiç sekme kalmazsa yeni bir tane aç
        }
    }
}

function switchTab(id) {
    document.querySelectorAll('webview').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    
    const activeView = document.getElementById(id);
    activeView.classList.add('active');
    document.getElementById(`btn-${id}`).classList.add('active');
    
    if (activeView.src === 'about:blank') {
        homeUI.style.zIndex = "300";
        urlInput.value = '';
        islandInfo.innerText = "Börte Browser";
    } else {
        homeUI.style.zIndex = "100";
        urlInput.value = activeView.getURL();
    }
}

function search(event) {
    if (event.key === 'Enter') {
        let url = urlInput.value;
        if (!url.includes('.')) url = 'https://www.google.com/search?q=' + url;
        else if (!url.startsWith('http')) url = 'https://' + url;
        const activeView = document.querySelector('webview.active');
        activeView.src = url;
        homeUI.style.zIndex = "100";
    }
}

function goBack() { document.querySelector('webview.active').goBack(); }
function reload() { document.querySelector('webview.active').reload(); }
function goToHome() { 
    const activeView = document.querySelector('webview.active');
    activeView.src = 'about:blank';
    switchTab(activeView.id);
}

addNewTab();
