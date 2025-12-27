const {createApp, ref, computed, reactive, onMounted, watch, nextTick} = Vue;

createApp({
    setup() {
        const currentView = ref('itinerary');
        const showTranslationCard = ref(false);
        const APP_KEY = 'tokyo_trip_2026_data';

        // Map Objects
        let map = null;
        let markers = [];
        let userMarker = null;
        let lineLayer = null;

        // Location State
        const userLocation = ref(null);
        const targetLocation = ref(null);
        const distanceInfo = reactive({show: false, distance: '', targetName: ''});
        const isLocating = ref(false);
        const simulatedMode = ref(false);

        const selectedDayIndex = ref(0);
        const days = ref([
            {date: '2/17', weekday: 'Day 1'},
            {date: '2/18', weekday: 'Day 2'},
            {date: '2/19', weekday: 'Day 3'},
            {date: '2/20', weekday: 'Day 4'},
            {date: '2/21', weekday: 'Day 5'},
        ]);

        // Itinerary Data
        const itineraryData = reactive({
            0: [
                {id: 101, time: '14:00', title: '成田機場抵達 (TPE-NRT)', locationName: 'Narita Airport', lat: 35.7719, lng: 140.3929, weatherCode: 1, temp: 10, notes: ['通關後請盡速前往 B1 「JR 東日本旅行服務中心」兌換/購買周遊券 (若有預訂)，或直接用售票機買 N\'EX。', '目標搭乘：15:00 左右的 N\'EX 成田特快前往東京車站 (約 53 分鐘)。']},
                {id: 102, time: '16:30', title: '東京車站 (便當&轉乘)', locationName: 'Tokyo Station', lat: 35.6812, lng: 139.7671, weatherCode: 2, temp: 8, notes: ['動線：N\'EX 停在 B5 月台，需上樓至 1F 轉乘新幹線 (20-23 月台)，轉乘需預留 20 分鐘以上。', '晚餐：推薦去「駅弁屋 祭 (Ekibenya Matsuri)」買便當，種類最多。', '<strong>目標班次：</strong>Hakutaka (白鷹號) 571號 (17:04 發) 或 573號 (18:04 發)，務必在 19:30 前抵達上越妙高。']},
                {id: 103, time: '19:07', title: '抵達上越妙高站', locationName: 'JoetsuMyoko Station', lat: 37.0817, lng: 138.2514, weatherCode: 71, temp: 0, notes: ['出站方向：請往 <strong>西口 (West Exit)</strong> 移動。', '接駁車：尋找 Lotte Arai Resort 飯店接駁巴士。', '<strong>重要：</strong>飯店接駁車需提前 24 小時預約 (部分季節不用，建議出發前一週再次確認)。']},
                {id: 104, time: '20:00', title: 'Check-in', locationName: 'Lotte Arai Resort', lat: 37.0300, lng: 138.2260, weatherCode: 71, temp: -2, notes: ['Check-in 時順便預約明晚晚餐餐廳 (若尚未預約)。', '詢問滑雪裝備租借處開放時間。']},
            ],
            1: [
                {id: 201, time: '09:00', title: 'Lotte Arai 全日滑雪', locationName: 'Lotte Arai Resort', lat: 37.0300, lng: 138.2260, weatherCode: 73, temp: -3, notes: ['裝備租借：建議 8:30 就去排隊租借，以免人多。', 'Lotte Arai 特色：非壓雪區 (Powder) 很有名，但也較危險，新手請待在綠線。']},
                {id: 202, time: '12:00', title: '雪場午餐', locationName: 'Lotte Arai Resort', lat: 37.0300, lng: 138.2260, weatherCode: 73, temp: -1, notes: ['推薦：The Plate (自助餐) 或 Bakery Cafe (輕食)。']},
                {id: 203, time: '20:00', title: 'HOSHIZORA SPA 溫泉', locationName: 'Lotte Arai Resort', lat: 37.0300, lng: 138.2260, weatherCode: 71, temp: -4, notes: ['記得帶房間毛巾去。', '露天溫泉可以看星空，非常推薦。']},
            ],
            2: [
                {id: 301, time: '09:00', title: '晨間滑雪 / 整理行李', locationName: 'Lotte Arai Resort', lat: 37.0300, lng: 138.2260, weatherCode: 71, temp: -2, notes: ['Check-out 時間通常為 11:00，請提前退房並寄放行李。']},
                {id: 302, time: '13:37', title: '新幹線返程 (前往新宿)', locationName: 'JoetsuMyoko Station', lat: 37.0817, lng: 138.2514, weatherCode: 3, temp: 1, notes: ['搭乘接駁車：請搭乘 12:30 左右的接駁車前往車站。', '轉乘：搭到「大宮站」或「東京站」轉乘 JR 埼京線/中央線快速前往新宿。']},
                {id: 303, time: '16:30', title: 'Check-in (新宿)', locationName: 'Keio Plaza Hotel', lat: 35.6896, lng: 139.6947, weatherCode: 1, temp: 9, notes: ['京王飯店位於新宿西口，有免費接駁巴士往返迪士尼 (需預約)。']},
                {id: 304, time: '18:30', title: 'USHIGORO S. 燒肉', locationName: 'USHIGORO S.', lat: 35.6905, lng: 139.7046, weatherCode: 1, temp: 7, isReserved: true, notes: ['<strong>服裝規定：</strong>Smart Casual (請勿穿拖鞋、短褲、無袖背心)。', '位置：從飯店步行約 10-15 分鐘。']},
                {id: 305, time: '20:30', title: 'Bellovisto 高空酒吧', locationName: 'Bellovisto', lat: 35.6896, lng: 139.6947, weatherCode: 1, temp: 7, notes: ['位於京王飯店 45F，回飯店直接上去很方便。']},
            ],
            3: [
                {id: 401, time: '07:30', title: '富士山一日遊集合', locationName: 'Keio Plaza Hotel', lat: 35.6896, lng: 139.6947, weatherCode: 1, temp: 5, notes: ['集合地點通常在新宿西口工學院大學前，或飯店大廳 (視參加團體而定)。']},
                {id: 402, time: '10:00', title: '河口湖 & 忍野八海', locationName: 'Mt. Fuji (Kawaguchiko)', lat: 35.4981, lng: 138.7682, weatherCode: 2, temp: 4, notes: ['河口湖氣溫比市區低 5-8 度，請洋蔥式穿搭。']},
                {id: 403, time: '14:00', title: '御殿場 Outlets', locationName: 'Gotemba Outlets', lat: 35.3072, lng: 138.9620, weatherCode: 2, temp: 6, notes: ['可先去 Service Center 憑護照領取外國人優惠券。']},
                {id: 404, time: '19:15', title: 'Sushi Takahiro 壽司', locationName: 'Sushi Takahiro', lat: 35.6961, lng: 139.6983, weatherCode: 1, temp: 8, isReserved: true, notes: ['<strong>嚴禁遲到</strong>：板前壽司通常準時開餐。', '香水提醒：請勿噴過濃香水。']},
            ],
            4: [
                {id: 501, time: '09:30', title: '淺草寺雷門', locationName: 'Sensoji Temple', lat: 35.7147, lng: 139.7967, weatherCode: 1, temp: 11, notes: ['交通：新宿搭乘 JR 中央線 -> 神田 -> 轉乘地鐵銀座線 -> 淺草站。']},
                {id: 502, time: '12:00', title: '天婦羅 銀座 天一 本店', locationName: 'Ginza Tenichi Honten', lat: 35.6719, lng: 139.7622, weatherCode: 1, temp: 12, isReserved: true, notes: ['位置：位於銀座並木通大樓 B1/1F。', '交通：從淺草搭地鐵銀座線 -> 銀座站 (約 15 分鐘)。']},
                {id: 503, time: '13:30', title: '銀座逛街', locationName: 'Ginza', lat: 35.6710, lng: 139.7655, weatherCode: 1, temp: 12, notes: ['步行者天國：週六日下午銀座中央通會封街，很好拍照。']},
                {id: 504, time: '15:55', title: '利木津巴士前往機場', locationName: 'Keio Plaza Hotel', lat: 35.6896, lng: 139.6947, weatherCode: 2, temp: 10, notes: ['請提早 15 分鐘 (15:40) 回到飯店大廳集合。', '車程約 85-110 分鐘。']},
            ]
        });

        const currentDayItinerary = computed(() => {
            const list = (itineraryData[selectedDayIndex.value] || []).sort((a, b) => a.time.localeCompare(b.time));
            list.forEach(item => {if (item.showNotes === undefined) item.showNotes = false;});
            return list;
        });

        const weatherIcons = {
            0: 'fa-sun', 1: 'fa-sun', 2: 'fa-cloud-sun', 3: 'fa-cloud',
            45: 'fa-smog', 48: 'fa-smog', 51: 'fa-cloud-rain', 61: 'fa-cloud-rain',
            71: 'fa-snowflake', 73: 'fa-snowflake', 75: 'fa-snowflake', 95: 'fa-bolt', 99: 'fa-bolt'
        };
        const getWeatherIcon = (code) => `fa-solid ${weatherIcons[code] || 'fa-cloud'}`;

        // --- Map Logic ---
        const initMap = () => {
            if (map) return;
            map = L.map('map', {zoomControl: false}).setView([35.6895, 139.6917], 12);
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
                subdomains: 'abcd',
                maxZoom: 20
            }).addTo(map);
            setTimeout(() => map.invalidateSize(), 100);
        };

        const updateMapMarkers = () => {
            if (!map) return;
            markers.forEach(m => map.removeLayer(m));
            markers = [];
            const items = currentDayItinerary.value;
            const group = new L.FeatureGroup();

            items.forEach(item => {
                const myIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="background-color:${item.isReserved ? '#f59e0b' : '#14b8a6'}; width:24px; height:24px; border-radius:50%; border:2px solid white; box-shadow:0 2px 5px rgba(0,0,0,0.2); display:flex; align-items:center; justify-content:center; color:white; font-size:10px; font-weight:bold;">${item.time.split(':')[0]}</div>`,
                    iconSize: [24, 24],
                    iconAnchor: [12, 12]
                });
                const marker = L.marker([item.lat, item.lng], {icon: myIcon})
                    .bindPopup(`<b style="font-size:14px">${item.title}</b><br><span style="color:#666">${item.time}</span>`)
                    .addTo(map);
                markers.push(marker);
                group.addLayer(marker);
            });

            if (userLocation.value && userMarker) {
                group.addLayer(userMarker);
            }

            if (items.length > 0) {
                if (userLocation.value) {
                    const tokyo = L.latLng(35.6895, 139.6917);
                    const userLatLng = L.latLng(userLocation.value.lat, userLocation.value.lng);
                    if (tokyo.distanceTo(userLatLng) < 100000) {
                        map.fitBounds(group.getBounds(), {padding: [50, 50]});
                    }
                } else {
                    map.fitBounds(group.getBounds(), {padding: [50, 50]});
                }
            }
        };

        const calculateDistance = () => {
            if (userLocation.value && targetLocation.value) {
                const from = L.latLng(userLocation.value.lat, userLocation.value.lng);
                const to = L.latLng(targetLocation.value.lat, targetLocation.value.lng);
                const distMeters = from.distanceTo(to);

                if (distMeters < 1000) {
                    distanceInfo.distance = Math.round(distMeters) + ' m';
                } else {
                    distanceInfo.distance = (distMeters / 1000).toFixed(1) + ' km';
                }
                distanceInfo.show = true;

                if (lineLayer) map.removeLayer(lineLayer);
                lineLayer = L.polyline([from, to], {color: '#2dd4bf', weight: 3, opacity: 0.7, dashArray: '10, 10'}).addTo(map);
            }
        };

        const locateUser = () => {
            if (!map) return;
            if (!navigator.geolocation) {alert('您的裝置不支援定位功能'); return;}

            isLocating.value = true;

            const handleError = (errorMsg) => {
                isLocating.value = false;
                const isFileProtocol = window.location.protocol === 'file:';

                let msg = '無法取得位置。\n原因: ' + errorMsg;
                if (isFileProtocol) {
                    msg += '\n\n【注意】您直接開啟 HTML 檔案 (file://)。請改為將檔案部署到網路 (如 GitHub Pages) 或在確認視窗中切換模擬模式。';
                }

                if (confirm(msg + '\n\n是否切換到「模擬模式」將位置設為東京車站以測試功能？')) {
                    simulatedMode.value = true;
                    const simLat = 35.6812;
                    const simLng = 139.7671;

                    userLocation.value = {lat: simLat, lng: simLng};

                    if (userMarker) map.removeLayer(userMarker);
                    const userIcon = L.divIcon({
                        className: 'user-marker user-radar',
                        html: '<div class="user-location-marker w-4 h-4"></div>',
                        iconSize: [20, 20]
                    });
                    userMarker = L.marker([simLat, simLng], {icon: userIcon, zIndexOffset: 1000}).addTo(map);

                    map.setView([simLat, simLng], 15);
                    if (targetLocation.value) calculateDistance();
                }
            };

            navigator.geolocation.getCurrentPosition((pos) => {
                isLocating.value = false;
                simulatedMode.value = false;
                const {latitude, longitude} = pos.coords;

                userLocation.value = {lat: latitude, lng: longitude};

                if (userMarker) map.removeLayer(userMarker);
                const userIcon = L.divIcon({
                    className: 'user-marker user-radar',
                    html: '<div class="user-location-marker w-4 h-4"></div>',
                    iconSize: [20, 20]
                });
                userMarker = L.marker([latitude, longitude], {icon: userIcon, zIndexOffset: 1000}).addTo(map);

                map.setView([latitude, longitude], 15);

                if (targetLocation.value) calculateDistance();

            }, (err) => {
                let errorMsg = '未知錯誤';
                switch (err.code) {
                    case err.PERMISSION_DENIED: errorMsg = '使用者拒絕存取位置'; break;
                    case err.POSITION_UNAVAILABLE: errorMsg = '位置資訊無法取得'; break;
                    case err.TIMEOUT: errorMsg = '定位請求逾時'; break;
                }
                handleError(errorMsg);
            }, {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 0
            });
        };

        const showOnMap = (item) => {
            currentView.value = 'map';
            nextTick(() => {
                if (!map) initMap();

                targetLocation.value = {lat: item.lat, lng: item.lng};
                distanceInfo.targetName = item.locationName;
                distanceInfo.show = true;

                map.setView([item.lat, item.lng], 15);

                if (userLocation.value) {
                    calculateDistance();
                } else {
                    distanceInfo.distance = '';
                }

                const m = markers.find(marker => marker.getLatLng().lat === item.lat);
                if (m) m.openPopup();
            });
        };

        const switchView = (view) => {
            currentView.value = view;
            if (view === 'map') {
                nextTick(() => {initMap(); updateMapMarkers();});
            }
        };

        watch(selectedDayIndex, () => {
            if (currentView.value === 'map') updateMapMarkers();
        });

        // Expenses & Persistence Logic
        const exchangeRate = ref(0.215);
        const showExpenseModal = ref(false);
        const members = ref(['Sid', 'Ashely', 'Autumn', 'Edward']);
        const expenses = ref([]);
        const expenseForm = reactive({title: '', amount: '', payer: 'Sid', currency: 'JPY'});

        // Load Data
        const loadData = () => {
            const saved = localStorage.getItem(APP_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed.expenses) expenses.value = parsed.expenses;
                if (parsed.todoList) todoList.value = parsed.todoList;
            }
        };

        // Save Data
        const saveData = () => {
            const data = {
                expenses: expenses.value,
                todoList: todoList.value
            };
            localStorage.setItem(APP_KEY, JSON.stringify(data));
        };

        const totalExpensesTWD = computed(() => expenses.value.reduce((sum, item) => sum + (item.currency === 'JPY' ? item.amount * exchangeRate.value : item.amount), 0));

        const addExpense = () => {
            if (!expenseForm.title || !expenseForm.amount) return;
            expenses.value.unshift({id: Date.now(), title: expenseForm.title, amount: expenseForm.amount, payer: expenseForm.payer, currency: expenseForm.currency, date: new Date().toLocaleDateString('zh-TW', {month: 'numeric', day: 'numeric'})});
            expenseForm.title = ''; expenseForm.amount = ''; showExpenseModal.value = false;
            saveData();
        };

        const deleteExpense = (id) => {
            if (confirm('確定刪除此筆消費？')) {
                expenses.value = expenses.value.filter(e => e.id !== id);
                saveData();
            }
        };

        const debts = computed(() => {
            let balances = {}; members.value.forEach(m => balances[m] = 0);
            expenses.value.forEach(exp => {
                const amountInTWD = exp.currency === 'JPY' ? exp.amount * exchangeRate.value : exp.amount;
                const split = amountInTWD / members.value.length;
                balances[exp.payer] += amountInTWD;
                members.value.forEach(m => balances[m] -= split);
            });
            let debtors = [], creditors = [];
            for (const [m, amt] of Object.entries(balances)) {
                if (amt < -1) debtors.push({member: m, amount: amt});
                if (amt > 1) creditors.push({member: m, amount: amt});
            }
            debtors.sort((a, b) => a.amount - b.amount); creditors.sort((a, b) => b.amount - a.amount);
            let result = [], i = 0, j = 0;
            while (i < debtors.length && j < creditors.length) {
                let d = debtors[i], c = creditors[j];
                let amt = Math.min(Math.abs(d.amount), c.amount);
                result.push({from: d.member, to: c.member, amount: Math.round(amt)});
                d.amount += amt; c.amount -= amt;
                if (Math.abs(d.amount) < 1) i++; if (c.amount < 1) j++;
            }
            return result;
        });

        const todoList = ref([
            {text: '確認 Lotte Arai 接駁車冬季時刻表', done: false, note: '末班車較早'},
            {text: '預訂 2/17 東京 → 上越妙高 新幹線車票', done: false, note: '一個月前開放'},
            {text: '預訂 2/21 京王飯店 → 機場 利木津巴士', done: false},
            {text: '預約 Lotte Arai 滑雪教練', done: false, note: '建議提早2-3個月'},
            {text: '線上預租滑雪裝備', done: false, note: '避免現場排隊'},
            {text: '投保旅遊平安險', done: false, note: '務必確認包含「滑雪」'},
            {text: '購買網卡 / eSIM / 開通漫遊', done: false},
            {text: '填寫 Visit Japan Web', done: false, note: '入境通關'},
            {text: '檢查護照效期', done: false, note: '需6個月以上'},
            {text: '換日幣現鈔', done: false, note: '小店、投幣機使用'},
            {text: '準備 Smart Casual 服裝', done: false, note: '高檔餐廳用'},
            {text: '下載 Suica / Pasmo 到手機', done: false},
            {text: '預訂 USHIGORO S. 燒肉', done: true},
            {text: '預訂 Sushi Takahiro 壽司', done: true},
            {text: '預訂 銀座天一 天婦羅', done: true},
        ]);

        // Watch checklist to save
        watch(todoList, () => saveData(), {deep: true});

        onMounted(() => {
            loadData();
        });

        return {
            currentView, switchView, showTranslationCard,
            selectedDayIndex, days, currentDayItinerary,
            showOnMap, locateUser, getWeatherIcon, isLocating, simulatedMode,
            exchangeRate, showExpenseModal, expenseForm, members, expenses, addExpense, deleteExpense, totalExpensesTWD, debts,
            todoList, distanceInfo, userLocation
        };
    }
}).mount('#app');