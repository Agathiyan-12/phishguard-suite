let globe = null;

document.addEventListener('DOMContentLoaded', () => {
    const btnAnalyze = document.getElementById('btn-analyze');
    const btnExtractGmail = document.getElementById('btn-extract-gmail');
    const btnBack = document.getElementById('btn-back');
    const inputArea = document.getElementById('email-header-input');

    if (btnAnalyze) {
        btnAnalyze.addEventListener('click', () => {
            const text = inputArea.value.trim();
            if (text) {
                startAnalysis(text);
            } else {
                alert("Please paste email headers first.");
            }
        });
    }

    if (btnBack) {
        btnBack.addEventListener('click', () => {
            switchView('input-view');
            if (globe) {
                const container = document.getElementById('globe-container');
                if (container) container.innerHTML = '';
                globe = null;
            }
        });
    }

    if (btnExtractGmail) {
        btnExtractGmail.addEventListener('click', async () => {
            try {
                let [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                if (!tab || !tab.url.includes("mail.google.com")) {
                    alert("Please open a Gmail tab to extract headers.");
                    return;
                }

                chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    function: extractGmailHeaders
                }, (results) => {
                    if (results && results[0] && results[0].result) {
                        inputArea.value = results[0].result;
                        startAnalysis(results[0].result);
                    } else {
                        alert("Could not extract headers. Try opening the 'Show original' page in Gmail, or paste manually.");
                    }
                });
            } catch (e) {
                console.error(e);
                alert("Error accessing tab.");
            }
        });
    }
});

function extractGmailHeaders() {
    const pre = document.querySelector('pre');
    if (pre && pre.innerText.length > 500) {
        return pre.innerText;
    }
    return null;
}

function switchView(viewId) {
    const views = document.querySelectorAll('.view');
    views.forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    if (target) target.classList.add('active');
}

function showLoading(msg) {
    const overlay = document.getElementById('loading-overlay');
    const status = document.getElementById('loading-status');
    if (overlay) overlay.style.display = 'flex';
    if (status && msg) status.innerText = msg;
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) overlay.style.display = 'none';
}

async function getGeoData(ip) {
    const providers = [
        {
            name: 'ipwho.is',
            url: ip ? `https://ipwho.is/${ip}` : 'https://ipwho.is/',
            map: (d) => ({
                lat: parseFloat(d.latitude) || 37.751,
                lon: parseFloat(d.longitude) || -97.822,
                country: d.country || 'Unknown',
                city: d.city || 'Unknown',
                isp: (d.connection && d.connection.isp) || 'Unknown',
                asn: (d.connection && d.connection.asn) ? `AS${d.connection.asn}` : 'Unknown',
                ptr: (d.connection && d.connection.reverse) ? d.connection.reverse : 'No PTR Found'
            })
        },
        {
            name: 'ipapi.co',
            url: ip ? `https://ipapi.co/${ip}/json/` : 'https://ipapi.co/json/',
            map: (d) => ({
                lat: parseFloat(d.latitude) || 37.751,
                lon: parseFloat(d.longitude) || -97.822,
                country: d.country_name || 'Unknown',
                city: d.city || 'Unknown',
                isp: d.org || 'Unknown',
                asn: d.asn || 'Unknown',
                ptr: 'N/A'
            })
        },
        {
            name: 'ipinfo.io',
            url: ip ? `https://ipinfo.io/${ip}/json` : 'https://ipinfo.io/json',
            map: (d) => {
                const [lat, lon] = (d.loc || "37.751,-97.822").split(',').map(parseFloat);
                return {
                    lat: lat || 37.751,
                    lon: lon || -97.822,
                    country: d.country || 'Unknown',
                    city: d.city || 'Unknown',
                    isp: d.org || 'Unknown',
                    asn: d.org ? d.org.split(' ')[0] : 'Unknown',
                    ptr: d.hostname || 'No PTR Found'
                };
            }
        },
        {
            name: 'ip-api.com',
            url: ip ? `http://ip-api.com/json/${ip}?fields=status,message,country,city,lat,lon,isp,as,reverse` : 'http://ip-api.com/json/',
            map: (d) => ({
                lat: parseFloat(d.lat) || 37.751,
                lon: parseFloat(d.lon) || -97.822,
                country: d.country || 'Unknown',
                city: d.city || 'Unknown',
                isp: d.isp || 'Unknown',
                asn: d.as ? d.as.split(' ')[0] : 'Unknown',
                ptr: d.reverse || 'No PTR Found'
            })
        }
    ];

    for (const provider of providers) {
        try {
            console.log(`POPUP: Requesting ${provider.name} for ${ip || 'ME'}`);
            const response = await new Promise((resolve) => {
                chrome.runtime.sendMessage({ type: "FETCH_JSON", url: provider.url }, resolve);
            });

            if (response && response.success) {
                const result = provider.map(response.data);
                // Validation: Only accept if it's not the generic Center-of-US fallback (unless it's the last choice)
                if (result.lat === 37.751 && result.lon === -97.822 && provider !== providers[providers.length - 1]) {
                    console.log(`POPUP: Provider ${provider.name} returned generic location, skipping...`);
                    continue;
                }
                console.log(`POPUP: Success using ${provider.name}`);
                return result;
            } else {
                console.warn(`POPUP: Provider ${provider.name} fail:`, response ? response.error : 'No response');
            }
        } catch (e) {
            console.warn(`POPUP: Fatal error calling background for ${provider.name}:`, e);
        }
    }
    return { lat: 0, lon: 0, country: 'Unknown', city: 'Unknown', isp: 'Unknown', asn: 'Unknown', ptr: 'Unknown' };
}

async function startAnalysis(headerText) {
    try {
        showLoading("Parsing Headers...");
        const analyzer = new EmailAnalyzer();
        const results = analyzer.parseHeaders(headerText);

        if (!results || results.hops.length === 0) {
            alert("No routing path found in headers.");
            hideLoading();
            return;
        }

        showLoading("Fetching Intelligence...");
        const enrichedHops = await enrichHops(results.hops);

        updateSidebar(results, enrichedHops);
        switchView('analysis-view');
        hideLoading();

        const myGeo = await getGeoData();
        window.receiverLat = myGeo.lat || 37.7749;
        window.receiverLon = myGeo.lon || -122.4194;

        setTimeout(() => renderGlobe(enrichedHops), 300);
    } catch (err) {
        console.error("Critical Analysis Error:", err);
        alert("An error occurred during analysis logic. See console / background for details.");
        hideLoading();
    }
}

async function enrichHops(hops) {
    const enriched = [];
    for (const hop of hops) {
        const geo = await getGeoData(hop.ip);
        enriched.push({ ...hop, ...geo });
    }

    const origin = enriched.find(h => h.isOrigin) || enriched[0];
    if (origin && origin.ip && !origin.isHostname) {
        fetchShodanData(origin.ip);
    }
    return enriched;
}

async function fetchShodanData(ip) {
    const el = document.getElementById('res-shodan-data');
    if (!el) return;
    try {
        const response = await new Promise((resolve) => {
            chrome.runtime.sendMessage({
                type: "FETCH_JSON",
                url: `https://internetdb.shodan.io/${ip}`
            }, resolve);
        });

        if (response && response.success) {
            const data = response.data;
            let html = `<b>Hostnames:</b> ${data.hostnames ? data.hostnames.join(', ') : 'None'}<br>`;
            html += `<b>Ports:</b> ${data.ports ? data.ports.join(', ') : 'None'}<br>`;
            if (data.vulns && data.vulns.length > 0) {
                html += `<b style="color:var(--neon-red)">CVEs:</b> ${data.vulns.slice(0, 5).join(', ')}...`;
            }
            el.innerHTML = html;
        } else {
            el.innerHTML = "No Shodan records for this IP.";
        }
    } catch (e) {
        el.innerHTML = "Shodan intel unavailable.";
    }
}

function updateSidebar(results, enrichedHops) {
    const resDomain = document.getElementById('res-domain');
    if (resDomain) resDomain.innerText = results.senderDomain || 'Unknown';

    const setAuth = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerText = `${id.split('-')[1].toUpperCase()}: ${val || 'NONE'}`;
        el.className = val === 'pass' ? 'safe' : (val === 'fail' ? 'suspicious' : '');
    };

    setAuth('res-spf', results.spf);
    setAuth('res-dkim', results.dkim);
    setAuth('res-dmarc', results.dmarc);

    const hopsContainer = document.getElementById('res-hops');
    if (hopsContainer) {
        hopsContainer.innerHTML = '';
        enrichedHops.forEach((h, i) => {
            hopsContainer.innerHTML += `
                <div class="hop-item">
                    <span style="color:var(--neon-blue)">Hop ${i + 1}:</span> ${h.ip}<br>
                    <span style="color:#aaa">${h.city}, ${h.country}</span>
                </div>
            `;
        });
    }

    const originHop = enrichedHops.find(h => h.isOrigin) || enrichedHops[0];
    if (originHop) {
        const ipEl = document.getElementById('res-origin-ip');
        const ptrEl = document.getElementById('res-origin-ptr');
        const ispEl = document.getElementById('res-origin-isp');
        const countryEl = document.getElementById('res-origin-country');
        const locEl = document.getElementById('res-origin-loc');

        if (ipEl) ipEl.innerText = originHop.ip || '--';
        if (ptrEl) ptrEl.innerText = originHop.ptr || 'No PTR Found';
        if (ispEl) ispEl.innerText = `${originHop.asn || ''} ${originHop.isp || 'Unknown'}`.trim();
        if (countryEl) countryEl.innerText = `${originHop.city || 'Unknown'}, ${originHop.country || 'Unknown'}`;
        if (locEl) {
            locEl.innerText = originHop.lat !== 37.751 ? `${originHop.lat}, ${originHop.lon}` : 'Generic USA';
        }
    }

    const scoreEl = document.getElementById('res-risk-score');
    if (scoreEl) {
        scoreEl.innerText = `${results.riskScore}/100`;
        scoreEl.className = 'risk-level ' + (results.riskScore > 60 ? 'risk-high' : (results.riskScore > 30 ? 'risk-med' : 'risk-low'));
    }

    const warningsEl = document.getElementById('res-warnings');
    if (warningsEl) warningsEl.innerHTML = results.warnings.join('<br>');
}

function renderGlobe(hops) {
    const container = document.getElementById('globe-container');
    if (!container) return;
    container.innerHTML = '';

    let width = container.offsetWidth || 400;
    let height = container.offsetHeight || 530;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 180;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    container.appendChild(renderer.domElement);

    const earthGroup = new THREE.Group();
    scene.add(earthGroup);

    const radius = 50;
    const geometry = new THREE.SphereGeometry(radius, 64, 64);
    const textureLoader = new THREE.TextureLoader();
    const material = new THREE.MeshPhongMaterial({
        color: 0xffffff,
        emissive: 0x111111,
        shininess: 15,
        transparent: true,
        opacity: 0.95,
    });

    const imageUrl = chrome.runtime.getURL('libs/earth-realistic.jpg');
    textureLoader.load(imageUrl, (texture) => {
        material.map = texture;
        material.needsUpdate = true;
    });

    const earth = new THREE.Mesh(geometry, material);
    earthGroup.add(earth);

    scene.add(new THREE.AmbientLight(0xffffff, 2.0));
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    dirLight.position.set(50, 50, 50);
    scene.add(dirLight);

    const coordsToVec3 = (lat, lon, r) => {
        const phi = (90 - lat) * (Math.PI / 180);
        const theta = (lon + 180) * (Math.PI / 180);
        return new THREE.Vector3(
            -(r * Math.sin(phi) * Math.cos(theta)),
            r * Math.cos(phi),
            r * Math.sin(phi) * Math.sin(theta)
        );
    };

    const validHops = hops.filter(h => h.lat && h.lat !== 0);
    const rLat = window.receiverLat || 37.7749;
    const rLon = window.receiverLon || -122.4194;

    validHops.forEach((hop, idx) => {
        const pos = coordsToVec3(hop.lat, hop.lon, radius + 0.5);
        const markerMat = new THREE.MeshBasicMaterial({ color: hop.isOrigin ? 0xff003c : 0x00f2ff });
        const marker = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 16), markerMat);
        marker.position.copy(pos);
        earthGroup.add(marker);

        let endLat = rLat;
        let endLon = rLon;
        if (idx < validHops.length - 1) {
            endLat = validHops[idx + 1].lat;
            endLon = validHops[idx + 1].lon;
        }

        const endPos = coordsToVec3(endLat, endLon, radius + 0.5);
        const distance = pos.distanceTo(endPos);
        const startUp = pos.clone().normalize();
        const endUp = endPos.clone().normalize();
        const arcHeight = distance * 0.4 + 5;
        const ctrl1 = pos.clone().add(startUp.multiplyScalar(arcHeight));
        const ctrl2 = endPos.clone().add(endUp.multiplyScalar(arcHeight));

        const curve = new THREE.CubicBezierCurve3(pos, ctrl1, ctrl2, endPos);
        const points = curve.getPoints(64);
        const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
        const lineMat = new THREE.LineBasicMaterial({ color: 0xff003c, transparent: true, opacity: 1.0 });
        earthGroup.add(new THREE.Line(lineGeo, lineMat));
    });

    if (validHops.length > 0) {
        earthGroup.rotation.y = -(validHops[0].lon + 90) * (Math.PI / 180);
    }
    let animationId;
    const animate = () => {
        animationId = requestAnimationFrame(animate);
        earthGroup.rotation.y += 0.005;
        renderer.render(scene, camera);
    };
    if (globe) cancelAnimationFrame(globe);
    globe = animationId;
    animate();
}
