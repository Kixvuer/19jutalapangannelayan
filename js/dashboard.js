// Inisialisasi peta dengan fokus ke Indonesia
var map = L.map('map').setView([-2.5, 118], 5); // Pusat Indonesia

// Base layer (peta dasar)
var basemap = L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> & CartoDB',
    subdomains: 'abcd',
    maxZoom: 19
}).addTo(map);

// Layer Suhu Permukaan Laut dari NOAA (real-time, mencakup Indonesia)
var sstLayer = L.tileLayer.wms('https://www.ncei.noaa.gov/thredds/wms/sst_avhrr', {
    layers: 'sea_surface_temperature',
    format: 'image/png',
    transparent: true,
    opacity: 0.7,
    attribution: 'NOAA SST',
    styles: 'boxfill/rainbow',
    colorscalerange: '20,32'
});

// Layer grup untuk ZPPI dan Upwelling
var zppiMarkers = L.layerGroup();
var upwellingMarkers = L.layerGroup();

// Fungsi untuk menghasilkan data simulasi ZPPI & upwelling berdasarkan tanggal
// Data difokuskan pada titik-titik di perairan Indonesia (WPP)
function generateSimulatedData(dateStr) {
    zppiMarkers.clearLayers();
    upwellingMarkers.clearLayers();

    // Hash sederhana dari tanggal agar data konsisten per tanggal
    var hash = 0;
    for (var i = 0; i < dateStr.length; i++) {
        hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
        hash |= 0;
    }
    var random = (seed) => {
        var x = Math.sin(seed + hash) * 10000;
        return x - Math.floor(x);
    };

    // Titik sampel di perairan Indonesia (11 WPP utama)
    var locations = [
        {lat: 6.0, lon: 97.5, name: "WPP 571 - Aceh"},
        {lat: 2.5, lon: 101.5, name: "WPP 572 - Selat Malaka"},
        {lat: -0.5, lon: 105.5, name: "WPP 573 - Laut Natuna"},
        {lat: -3.5, lon: 110.0, name: "WPP 574 - Selat Karimata"},
        {lat: -5.0, lon: 114.0, name: "WPP 575 - Laut Jawa"},
        {lat: -2.0, lon: 118.5, name: "WPP 716 - Selat Makassar"},
        {lat: -4.5, lon: 122.5, name: "WPP 717 - Teluk Bone"},
        {lat: -7.5, lon: 125.5, name: "WPP 718 - Laut Banda"},
        {lat: -1.0, lon: 132.0, name: "WPP 715 - Teluk Cenderawasih"},
        {lat: -9.0, lon: 124.0, name: "WPP 573 - NTT"},
        {lat: 0.8, lon: 128.5, name: "WPP 716 - Maluku Utara"},
        {lat: -8.5, lon: 116.5, name: "WPP 573 - Lombok"},
        {lat: -6.5, lon: 140.0, name: "WPP 718 - Papua Selatan"}
    ];

    locations.forEach((loc, idx) => {
        // Simulasi parameter berdasarkan hash
        var sst = 26 + random(idx * 10) * 6;   // 26-32 °C
        var chl = 0.1 + random(idx * 20) * 0.8; // 0.1-0.9 mg/m3
        var gradien = random(idx * 30) * 0.5;    // 0-0.5 gradien termal

        // Logika ZPPI (Sederhana)
        var zppiLevel = "rendah";
        if (sst >= 28 && sst <= 30 && chl > 0.3 && gradien > 0.2) {
            zppiLevel = "tinggi";
        } else if (sst >= 27 && sst <= 31 && chl > 0.2) {
            zppiLevel = "sedang";
        }

        var color = "yellow";
        if (zppiLevel === "tinggi") color = "red";
        else if (zppiLevel === "sedang") color = "orange";

        // Marker ZPPI
        var marker = L.circleMarker([loc.lat, loc.lon], {
            radius: 12,
            color: color,
            weight: 2,
            opacity: 0.8,
            fillColor: color,
            fillOpacity: 0.5
        }).bindPopup(`
            <b>${loc.name}</b><br>
            🌡️ SPL: ${sst.toFixed(1)}°C<br>
            🌿 Klorofil: ${chl.toFixed(2)} mg/m³<br>
            📈 Gradien: ${gradien.toFixed(2)}<br>
            🎯 ZPPI: <b>${zppiLevel.toUpperCase()}</b>
        `);
        zppiMarkers.addLayer(marker);

        // Deteksi Upwelling: suhu dingin (<26.5) dan klorofil tinggi (>0.6)
        if (sst < 26.5 && chl > 0.6) {
            var upMarker = L.circleMarker([loc.lat, loc.lon], {
                radius: 10,
                color: "cyan",
                weight: 2,
                fillColor: "blue",
                fillOpacity: 0.6
            }).bindPopup(`
                <b>⚠️ Upwelling terdeteksi!</b><br>
                ${loc.name}<br>
                🌡️ SPL: ${sst.toFixed(1)}°C (anomali dingin)<br>
                🌿 Klorofil: ${chl.toFixed(2)} mg/m³ (tinggi)
            `);
            upwellingMarkers.addLayer(upMarker);
        }
    });
}

// Layer control
var overlays = {
    "🌡️ Suhu Permukaan Laut (NOAA)": sstLayer,
    "🎯 ZPPI (Model Simulasi)": zppiMarkers,
    "🌊 Deteksi Upwelling": upwellingMarkers
};

L.control.layers(null, overlays, { collapsed: false }).addTo(map);

// Fungsi switch layer berdasarkan select
function switchLayer(value) {
    map.removeLayer(sstLayer);
    map.removeLayer(zppiMarkers);
    map.removeLayer(upwellingMarkers);

    switch(value) {
        case "sst":
            map.addLayer(sstLayer);
            break;
        case "zppi":
            map.addLayer(zppiMarkers);
            break;
        case "upwelling":
            map.addLayer(upwellingMarkers);
            break;
        default:
            // hanya basemap
            break;
    }
}

// Event listeners
document.getElementById('layerSelect').addEventListener('change', (e) => {
    switchLayer(e.target.value);
});

document.getElementById('refreshBtn').addEventListener('click', () => {
    var date = document.getElementById('datePicker').value;
    generateSimulatedData(date);
    // Jika layer ZPPI atau upwelling aktif, tampilkan ulang
    var selected = document.getElementById('layerSelect').value;
    if (selected === 'zppi') {
        map.addLayer(zppiMarkers);
    } else if (selected === 'upwelling') {
        map.addLayer(upwellingMarkers);
    }
    alert(`✅ Data simulasi diperbarui untuk tanggal ${date}`);
});

// Inisialisasi data simulasi awal
generateSimulatedData("2025-04-15");
map.addLayer(zppiMarkers); // default tampilkan ZPPI

// Tambahan kontrol
L.control.scale().addTo(map);
L.control.fullscreen().addTo(map);

// Tambahkan legenda sederhana (opsional)
var legend = L.control({ position: 'bottomright' });
legend.onAdd = function() {
    var div = L.DomUtil.create('div', 'info legend');
    div.style.backgroundColor = 'white';
    div.style.padding = '10px';
    div.style.borderRadius = '8px';
    div.style.boxShadow = '0 0 5px rgba(0,0,0,0.2)';
    div.innerHTML = `
        <strong>Legenda</strong><br>
        <i style="background:red; width:15px;height:15px;display:inline-block;"></i> ZPPI Tinggi<br>
        <i style="background:orange; width:15px;height:15px;display:inline-block;"></i> ZPPI Sedang<br>
        <i style="background:yellow; width:15px;height:15px;display:inline-block;"></i> ZPPI Rendah<br>
        <i style="background:blue; width:15px;height:15px;display:inline-block;"></i> Upwelling<br>
        <i style="background:linear-gradient(90deg,blue,red); width:15px;height:15px;display:inline-block;"></i> SST (NOAA)
    `;
    return div;
};
legend.addTo(map);