
let currentHls = null;
let isPoweredOn = true;
let currentVolume = 1;
let channelInputTimeout = null;
let currentChannelInput = "";
let currentChannelIndex = 0;

const channelListElement = document.getElementById('channel-list-items');
const CHANNEL_ORDER_KEY = 'tvChannelOrder';
const FAVORITES_KEY = 'tvFavoriteChannels';
let favoriteChannels = [];
let mainChannelOrder = [];
function getDOMChannelOrder() {
    return Array.from(
        channelListElement.querySelectorAll('li[data-channel]')
    )
        .map(item => item.dataset.channel)
        .filter(id => channels[id]);
}

function getChannelOrder() {
    return mainChannelOrder.length
        ? [...mainChannelOrder]
        : getDOMChannelOrder();
}

function loadFavorites() {
    try {
        favoriteChannels = JSON.parse(
            localStorage.getItem(FAVORITES_KEY) || '[]'
        ).filter(id => channels[id]);
    } catch (error) {
        favoriteChannels = [];
    }
}

function saveFavorites() {
    localStorage.setItem(
        FAVORITES_KEY,
        JSON.stringify(favoriteChannels)
    );
}

function toggleFavorite(channelId) {
    if (favoriteChannels.includes(channelId)) {
        favoriteChannels = favoriteChannels.filter(
            id => id !== channelId
        );
    } else {
        favoriteChannels.push(channelId);
    }

    saveFavorites();
    updateFavoriteStars();
updateChannelListVisibility();
}

function updateFavoriteStars() {
    channelListElement
        .querySelectorAll('li[data-channel]')
        .forEach(item => {
            const button = item.querySelector('.favorite-star');
            if (!button) return;

            const isFavorite = favoriteChannels.includes(
                item.dataset.channel
            );

            button.textContent = isFavorite ? '★' : '☆';
            button.classList.toggle('is-favorite', isFavorite);
            button.title = isFavorite
                ? 'Favorilerden çıkar'
                : 'Favorilere ekle';
        });
}
let activeChannelTab = 'all';

function updateChannelListVisibility() {
    const mainOrder = getChannelOrder();

    const orderedIds = activeChannelTab === 'favorites'
        ? [
            ...favoriteChannels.filter(id => mainOrder.includes(id)),
            ...mainOrder.filter(id => !favoriteChannels.includes(id))
        ]
        : mainOrder;

    const searchInput = document.getElementById('channel-search');
    const searchTerm = searchInput
        ? searchInput.value.trim().toLocaleLowerCase('tr-TR')
        : '';

    orderedIds.forEach(id => {
        const item = channelListElement.querySelector(
            `li[data-channel="${id}"]`
        );

        if (item) {
            channelListElement.appendChild(item);
        }
    });

    channelListElement
        .querySelectorAll('li[data-channel]')
        .forEach(item => {
            const id = item.dataset.channel;
            const channel = channels[id];

            const isFavorite = favoriteChannels.includes(id);
            const matchesTab =
                activeChannelTab === 'all' || isFavorite;

            const matchesSearch = channel.name
                .toLocaleLowerCase('tr-TR')
                .includes(searchTerm);

            item.style.display =
                matchesTab && matchesSearch ? '' : 'none';
        });
}

function setupChannelTabs() {
    document.querySelectorAll('.channel-tab').forEach(button => {
        button.addEventListener('click', () => {
            activeChannelTab = button.dataset.tab;

            document.querySelectorAll('.channel-tab').forEach(tab => {
                tab.classList.toggle('active', tab === button);
            });

            updateChannelListVisibility();
        });
    });

    updateChannelListVisibility();
}
function setupChannelSearch() {
    const searchInput = document.getElementById('channel-search');

    if (!searchInput) return;

    searchInput.addEventListener('input', () => {
        updateChannelListVisibility();
    });
}
function setupFavoriteStars() {
    loadFavorites();

    channelListElement
        .querySelectorAll('li[data-channel]')
        .forEach(item => {
            const channelId = item.dataset.channel;
            const channel = channels[channelId];

            const name = document.createElement('span');
            name.className = 'channel-name';
            name.textContent = item.textContent;

            const star = document.createElement('button');
            star.className = 'favorite-star';
            star.type = 'button';

            star.addEventListener('click', event => {
                event.stopPropagation();
                toggleFavorite(channelId);
            });

            item.textContent = '';
            item.append(name, star);
        });

    updateFavoriteStars();
}

function getChannelNumber(channelId) {
    return getChannelOrder().indexOf(channelId) + 1;
}

function refreshChannelNumbers() {
    const order = getChannelOrder();

    channelListElement
        .querySelectorAll('li[data-channel]')
        .forEach(item => {
            const channel = channels[item.dataset.channel];
            const name = item.querySelector('.channel-name');
            const number = order.indexOf(item.dataset.channel) + 1;

            if (channel && name && number > 0) {
                name.textContent = `${number}. ${channel.name}`;
            }
        });
}

function setupDraggableChannelList() {
    try {
        const savedOrder = JSON.parse(
            localStorage.getItem(CHANNEL_ORDER_KEY) || '[]'
        );

        savedOrder.forEach(id => {
            const item = channelListElement.querySelector(
                `li[data-channel="${id}"]`
            );

            if (item) {
                channelListElement.appendChild(item);
            }
        });
    } catch (error) {
        console.warn('Kanal sırası yüklenemedi:', error);
    }

    refreshChannelNumbers();
mainChannelOrder = getDOMChannelOrder();
updateChannelListVisibility();
    let draggedItem = null;

    channelListElement
        .querySelectorAll('li[data-channel]')
        .forEach(item => {
            item.addEventListener('dragstart', event => {
                draggedItem = item;
                item.classList.add('dragging');

                event.dataTransfer.effectAllowed = 'move';
                event.dataTransfer.setData(
                    'text/plain',
                    item.dataset.channel
                );
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');

                channelListElement
                    .querySelectorAll('.drag-over')
                    .forEach(el => el.classList.remove('drag-over'));

                draggedItem = null;
            });

            item.addEventListener('dragover', event => {
                event.preventDefault();

                if (draggedItem && draggedItem !== item) {
                    item.classList.add('drag-over');
                }
            });

            item.addEventListener('dragleave', () => {
                item.classList.remove('drag-over');
            });

            item.addEventListener('drop', event => {
                event.preventDefault();
                item.classList.remove('drag-over');

                if (!draggedItem || draggedItem === item) return;

                const rect = item.getBoundingClientRect();
                const insertAfter =
                    event.clientY > rect.top + rect.height / 2;

                channelListElement.insertBefore(
                    draggedItem,
                    insertAfter ? item.nextSibling : item
                );

                if (activeChannelTab === 'favorites') {
    favoriteChannels = getDOMChannelOrder().filter(
        id => favoriteChannels.includes(id)
    );

    saveFavorites();
} else {
    mainChannelOrder = getDOMChannelOrder();

    localStorage.setItem(
        CHANNEL_ORDER_KEY,
        JSON.stringify(mainChannelOrder)
    );
}

updateChannelListVisibility();
refreshChannelNumbers();
            });
        });
}


function showVolumeIndicator(volume) {
    const indicator = document.getElementById('volume-indicator');
    indicator.textContent = `Vol: ${Math.round(volume * 100)}%`;
    indicator.style.display = 'block';

    setTimeout(() => {
        indicator.style.display = 'none';
    }, 2000);
}

function adjustVolume(change) {
    if (!isPoweredOn) return;

    const video = document.getElementById('video-player');

    currentVolume = Math.max(
        0,
        Math.min(1, currentVolume + change)
    );

    video.volume = currentVolume;
    showVolumeIndicator(currentVolume);
}

function inputChannel(number) {
    if (!isPoweredOn) return;

    currentChannelInput += number;

    const channelInput = document.getElementById('channel-input');
    channelInput.textContent = currentChannelInput;
    channelInput.style.display = 'block';

    if (channelInputTimeout) {
        clearTimeout(channelInputTimeout);
    }

    channelInputTimeout = setTimeout(() => {
        channelInput.style.display = 'none';

        const requestedNumber = parseInt(currentChannelInput, 10);
        const requestedChannelId = getChannelOrder()[requestedNumber - 1];

        if (requestedChannelId) {
            changeChannel(requestedChannelId);
        }

        currentChannelInput = "";
    }, 1000);
}

function togglePower() {
    const screen = document.getElementById('tv-screen');
    const video = document.getElementById('video-player');
    const powerBtn = document.querySelector('.remote-power');
    const ytEmbed = document.getElementById('youtube-embed');

    isPoweredOn = !isPoweredOn;

    if (!isPoweredOn) {
        screen.classList.add('off');
        powerBtn.classList.add('off');

        if (currentHls) {
            try {
                video.pause();
                video.removeAttribute('src');
                video.load();

                currentHls.detachMedia();
                currentHls.destroy();
                currentHls = null;
            } catch (e) {
                console.warn('HLS kapatma hatası:', e);
            }
        }

        ytEmbed.src = '';
        ytEmbed.style.display = 'none';
        video.style.display = 'none';
        document.getElementById('channel-iframe-container').style.display = 'none';
        document.getElementById('channel-iframe').src = '';
        const siteUrl = document.getElementById('site-url');
siteUrl.textContent = 'TV oynatıcı';
siteUrl.title = 'TV kapalı';
    } else {
        screen.classList.remove('off');
        powerBtn.classList.remove('off');
        video.style.display = 'block';

        setTimeout(() => changeChannel('trt1'), 100);
    }
}



function handlePlaybackError() {
    const errorMessage = document.getElementById('error-message');
    errorMessage.style.display = 'block';

    setTimeout(() => {
        errorMessage.style.display = 'none';
    }, 5000);
}


function changeChannel(channelId) {
    if (!isPoweredOn) return;

    const channel = channels[channelId];
    if (!channel) return;

    currentChannelIndex = getChannelOrder().indexOf(channelId);

channelListElement.querySelectorAll('li[data-channel]').forEach(item => {
    item.classList.toggle(
        'active-channel',
        item.dataset.channel === channelId
    );
});

    const video = document.getElementById('video-player');
    const channelInfo = document.getElementById('channel-info');
    const errorMessage = document.getElementById('error-message');
    const ytEmbed = document.getElementById('youtube-embed');
    const siteUrl = document.getElementById('site-url');
    const iframeContainer = document.getElementById('channel-iframe-container');
    const channelIframe = document.getElementById('channel-iframe');

    if (currentHls) {
        currentHls.stopLoad();
        currentHls.detachMedia();
        currentHls.destroy();
        currentHls = null;
    }

    video.pause();
    video.removeAttribute('src');
    video.load();

    errorMessage.style.display = 'none';

    // Önce TV8 iframe'ini gizle
    iframeContainer.style.display = 'none';
    channelIframe.src = '';

    
    // TV8 seçildiyse web sayfasını göster
    

if (channel.type === 'iframe') {
    video.style.display = 'none';
    ytEmbed.src = '';
    ytEmbed.style.display = 'none';
    channelInfo.style.display = 'block';

    channelInfo.textContent =
    `${getChannelNumber(channelId)}. ${channel.name}`;
    document.title = channel.name + ' - ZapperTV';

    if (siteUrl) {
        siteUrl.textContent = channel.url;
    }

    iframeContainer.style.display = 'block';
    channelIframe.title = channel.name + ' Canlı Yayın';


channelIframe.src = channel.url;
setTimeout(() => {
    channelInfo.style.display = 'none';
}, 3000);

    

const settings = channel.iframeSettings || {};

channelIframe.style.position = 'absolute';
channelIframe.style.border = '0';

if (settings.mode === 'fit') {
    channelIframe.style.width = '100%';
    channelIframe.style.height = '100%';
    channelIframe.style.left = '0';
    channelIframe.style.top = '0';
    channelIframe.style.transform = 'none';
} else {
    channelIframe.style.width = settings.width || '100%';
    channelIframe.style.height = settings.height || '100%';
    channelIframe.style.left = settings.offsetX || '0';
    channelIframe.style.top = settings.offsetY || '0';
    channelIframe.style.transform = settings.scale != null
        ? `scale(${settings.scale})`
        : '';
}

channelIframe.style.transformOrigin = 'top left';
return;

}



    channelInfo.textContent =
        `${getChannelNumber(channelId)}. ${channel.name}`;
    channelInfo.style.display = 'block';

    document.title = `${channel.name} - ZapperTV`;

    siteUrl.textContent =
        channel.url || 'Bu kanal için doğrudan yayın adresi yok';

    siteUrl.title = channel.url
        ? 'Yayın adresini kopyalamak için tıkla'
        : 'Doğrudan yayın adresi bulunmuyor';

   
    if (channel.type === 'youtube' || channelId === 'youtube') {
        video.style.display = 'none';

        let videoId = channelId === 'youtube'
            ? prompt(
                'YouTube video ID girin.\n\n' +
                'Örnek: https://youtube.com/watch?v=dQw4w9WgXcQ\n' +
                'Girilecek ID: dQw4w9WgXcQ'
            )
            : channel.url;

        if (videoId) {
            videoId = videoId.trim();

            if (
                videoId.includes('youtube.com') ||
                videoId.includes('youtu.be')
            ) {
                try {
                    const parsedUrl = new URL(videoId);
                    videoId = parsedUrl.hostname.includes('youtu.be')
                        ? parsedUrl.pathname.slice(1)
                        : parsedUrl.searchParams.get('v') ||
                          parsedUrl.pathname.split('/').filter(Boolean).pop();
                } catch (error) {
                    videoId = '';
                }
            }

            if (videoId) {
                ytEmbed.src =
                    `https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1`;

                ytEmbed.style.display = 'block';
                channelInfo.style.display = 'none';
            }
        } else if (channelId === 'youtube') {
            ytEmbed.src = '';
            ytEmbed.style.display = 'none';
        }

        return;
    }

    ytEmbed.style.display = 'none';
    ytEmbed.src = '';
    video.style.display = 'block';

    if (!channel.url) {
        handlePlaybackError();
        return;
    }

    if (Hls.isSupported()) {
        const hls = new Hls({
            debug: false,
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90
        });

        currentHls = hls;

        hls.loadSource(channel.url);
        hls.attachMedia(video);

        hls.on(Hls.Events.MEDIA_ATTACHED, () => {
            video.play().catch(error => {
                console.warn('Yayın başlatılamadı:', error);
                handlePlaybackError();
            });
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
            if (!data.fatal) return;

            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                hls.startLoad();
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
            } else {
                console.error('Yayın hatası:', data);
                handlePlaybackError();
                hls.destroy();

                if (currentHls === hls) {
                    currentHls = null;
                }
            }
        });
    } else if (
        video.canPlayType('application/vnd.apple.mpegurl')
    ) {
        video.src = channel.url;

        video.addEventListener('loadedmetadata', () => {
            video.play().catch(error => {
                console.warn('Yayın başlatılamadı:', error);
                handlePlaybackError();
            });
        }, { once: true });
    } else {
        handlePlaybackError();
    }

    setTimeout(() => {
        channelInfo.style.display = 'none';
    }, 3000);
}

function changeChannelRelative(direction) {
    if (!isPoweredOn) return;

    let order = activeChannelTab === 'favorites'
        ? favoriteChannels.filter(id => getChannelOrder().includes(id))
        : getChannelOrder();

    // Favoriler boşsa ana listeyi kullan.
    if (!order.length) {
        order = getChannelOrder();
    }

    if (!order.length) return;

    const currentId = channels[
        getChannelOrder()[currentChannelIndex]
    ] ? getChannelOrder()[currentChannelIndex] : null;

    let currentIndex = order.indexOf(currentId);

    // Mevcut kanal favorilerde değilse ilk favoriden başla.
    if (currentIndex === -1) {
        currentIndex = direction > 0 ? -1 : 0;
    }

    const nextIndex =
        (currentIndex + direction + order.length) % order.length;

    changeChannel(order[nextIndex]);
}


function playTestUrl() {
    if (!isPoweredOn) return;

    const url = document.getElementById('test-url').value.trim();
    if (!url) return;

    const video = document.getElementById('video-player');
    const ytEmbed = document.getElementById('youtube-embed');
    const errorMessage = document.getElementById('error-message');
    const channelInfo = document.getElementById('channel-info');

    if (currentHls) {
        currentHls.destroy();
        currentHls = null;
    }

    video.pause();
    video.removeAttribute('src');
    video.load();

    ytEmbed.style.display = 'none';
    ytEmbed.src = '';
    document.getElementById('channel-iframe-container').style.display = 'none';
    document.getElementById('channel-iframe').src = '';
    errorMessage.style.display = 'none';
    channelInfo.style.display = 'none';
    video.style.display = 'block';

    if (Hls.isSupported()) {
        const hls = new Hls({
            debug: false,
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 90
        });

        currentHls = hls;
        hls.loadSource(url);
        hls.attachMedia(video);

        hls.on(Hls.Events.MEDIA_ATTACHED, () => {
            video.play().catch(error => {
                console.warn('Test yayını başlatılamadı:', error);
                handlePlaybackError();
            });
        });

        hls.on(Hls.Events.ERROR, (event, data) => {
            if (data.fatal) {
                console.error('Test URL hatası:', data);
                handlePlaybackError();
            }
        });
    } else if (
        video.canPlayType('application/vnd.apple.mpegurl')
    ) {
        video.src = url;

        video.addEventListener('loadedmetadata', () => {
            video.play().catch(error => {
                console.warn('Test yayını başlatılamadı:', error);
            });
        }, { once: true });
    } else {
        handlePlaybackError();
    }

    const siteUrl = document.getElementById('site-url');
    siteUrl.textContent = url;
    siteUrl.title = 'Test yayın adresi';
}

function setupSiteUrlCopy() {
    const siteUrl = document.getElementById('site-url');

    siteUrl.addEventListener('click', async () => {
        const order = getChannelOrder();
        const channelId = order[currentChannelIndex];
        const url = channels[channelId]?.url;

        const addressToCopy = siteUrl.textContent === url
            ? url
            : siteUrl.textContent;

        if (!addressToCopy || addressToCopy.includes('adres bulunmuyor')) {
            return;
        }

        try {
            await navigator.clipboard.writeText(addressToCopy);

            const originalText = siteUrl.textContent;
            siteUrl.textContent = 'Adres kopyalandı!';

            setTimeout(() => {
                siteUrl.textContent = originalText;
            }, 1000);
        } catch (error) {
            console.error('Adres kopyalanamadı:', error);
        }
    });
}

window.addEventListener('beforeunload', () => {
    if (currentHls) {
        try {
            currentHls.destroy();
            currentHls = null;
        } catch (error) {
            console.warn('Yayın kapatılırken hata:', error);
        }
    }
});

window.addEventListener('load', () => {
    setupFavoriteStars();
setupChannelTabs();
setupChannelSearch();
setupDraggableChannelList();
setupSiteUrlCopy();
    setTimeout(() => {
        const firstChannel = getChannelOrder()[0] || 'trt1';
        changeChannel(firstChannel);
    }, 100);
});

document.addEventListener('keydown', event => {
    if (!isPoweredOn && event.key.toLowerCase() !== 'p') return;

    if (event.key.toLowerCase() === 'p') {
        togglePower();
    }
});
