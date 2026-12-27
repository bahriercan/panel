/* TEKNOFEST Mühendislik Standartları ve Açık Kaynak El Kitabı — Yönlendirme, Etkileşim ve Grafikler */

(function () {
    "use strict";

    const DATA = window.TK_DATA;
    if (!DATA) return;

    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => Array.from(document.querySelectorAll(sel));

    const VALID_VIEWS = [
        "ana-sayfa",
        "ekosistem",
        "yapay-zeka",
        "goruntu-isleme",
        "robotik",
        "tarim",
        "siber",
        "katalog",
        "plan",
        "puanlama"
    ];

    /* Sade kurumsal mühendislik renk paleti */
    const C = {
        navy: "#0F172A",
        slate: "#475569",
        slateLight: "#94A3B8",
        grid: "#E2E8F0",
        blue: "#1D4ED8",
        teal: "#0F766E",
        rose: "#BE123C",
        amber: "#B45309"
    };

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function repoUrl(path) {
        return path.startsWith("http") ? path : "https://github.com/" + path;
    }

    function repoLabel(path) {
        if (!path.startsWith("http")) return path;
        try {
            const u = new URL(path);
            const clean = u.hostname.replace(/^www\./, "");
            if (clean === "ahmedeaygoren.dev") return "1481 Legacy — Stegsolve";
            if (clean === "hakanloyan.com") return "ASH Rover 2024 KTR (PDF)";
            if (clean === "utikad.org.tr") return "İTÜ RAKE 2024 Dosyası (PDF)";
            if (clean === "semruk.tech") return "Semruk 2022 Teknik Raporu";
            if (clean === "remakeizmir.com") return path.includes("dil-ajanlari") ? "re:make İzmir — Dil Ajanları" : "re:make İzmir — 2026 ÖTR";
            if (clean === "orhangazidemirci.com.tr") return "Orhan Gazi Demirci — Rehber";
            if (clean === "teknocak.org.tr") return "TeknOcak — Öğrenci Lisansları";
            if (clean === "muratkarakaya.net") return "Dr. A. Kaban — SYZ Rehberi";
            if (clean === "pwnlab.me") return "PwnLab — HackIstanbul '21";
            if (clean === "recepsenel.com") return "DFIR Uygulama Rehberi (PDF)";
            if (u.hostname.includes("medium.com")) {
                return path.includes("furkanbbayramoglu") ? "F. Bayramoğlu — TensorRT" : "yaps.gg — TEKNOFEST 2025 SYZ";
            }
            return clean + u.pathname;
        } catch (_e) {
            return path;
        }
    }

    function wrapLabel(label, maxLen) {
        const limit = maxLen || 22;
        const text = String(label);
        if (text.length <= limit) return text;
        const words = text.split(" ");
        const lines = [];
        let line = "";
        for (const w of words) {
            const next = line ? line + " " + w : w;
            if (next.length <= limit) {
                line = next;
            } else {
                if (line) lines.push(line);
                line = w;
            }
        }
        if (line) lines.push(line);
        return lines;
    }

    function tooltipBase(labelFn) {
        return {
            backgroundColor: "#0F172A",
            titleColor: "#F8FAFC",
            bodyColor: "#E2E8F0",
            padding: 10,
            cornerRadius: 8,
            displayColors: true,
            callbacks: {
                title(items) {
                    const item = items[0];
                    const lbl = item.chart.data.labels[item.dataIndex];
                    return Array.isArray(lbl) ? lbl.join(" ") : lbl;
                },
                label: labelFn || undefined
            }
        };
    }

    function setActiveGroup(container, activeBtn) {
        if (!container) return;
        container.querySelectorAll("button").forEach((b) => {
            const isActive = b === activeBtn;
            b.classList.toggle("active", isActive);
            b.setAttribute("aria-pressed", String(isActive));
        });
    }

    /* ================================================================
       1. GÖRÜNÜM BAZLI TEMBEL (LAZY) CHART.JS BAŞLATICI
       ================================================================ */
    const chartRegistry = {};
    const initializedViews = new Set();

    function registerCharts(viewId, list) {
        chartRegistry[viewId] = list;
    }

    function initViewCharts(viewId) {
        if (typeof Chart === "undefined") return;
        Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
        Chart.defaults.color = "#475569";

        if (initializedViews.has(viewId)) {
            (chartRegistry[viewId] || []).forEach((ch) => {
                if (ch && typeof ch.resize === "function") ch.resize();
            });
            return;
        }

        if (viewId === "ekosistem") {
            const rInit = DATA.rubrics.havacilik;
            const rubricChart = new Chart($("#rubricChart"), {
                type: "bar",
                data: {
                    labels: rInit.labels.map((l) => wrapLabel(l, 28)),
                    datasets: [{
                        label: "Puan",
                        data: rInit.values,
                        backgroundColor: rInit.values.map((v) => (v >= 20 ? C.blue : v >= 10 ? C.teal : C.slateLight)),
                        borderRadius: 6,
                        barThickness: 22
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw + " puan / 100")
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            max: 35,
                            grid: { color: C.grid },
                            title: { display: true, text: "Puan (0–35 ortak ölçek)" }
                        },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            const rubricTabs = $("#rubric-tabs");
            if (rubricTabs) {
                rubricTabs.addEventListener("click", (e) => {
                    const btn = e.target.closest("button[data-rubric]");
                    if (!btn) return;
                    const r = DATA.rubrics[btn.dataset.rubric];
                    if (!r) return;
                    setActiveGroup(rubricTabs, btn);
                    $("#rubric-title").textContent = r.title + " — 100 Puan Dağılımı";
                    $("#rubric-meta").textContent = r.meta;
                    $("#rubric-highlight").textContent = r.highlight;
                    $("#rubric-note").textContent = r.note;
                    rubricChart.data.labels = r.labels.map((l) => wrapLabel(l, 28));
                    rubricChart.data.datasets[0].data = r.values;
                    rubricChart.data.datasets[0].backgroundColor = r.values.map((v) =>
                        v >= 20 ? C.blue : v >= 10 ? C.teal : C.slateLight
                    );
                    rubricChart.update();
                });
            }

            const sponsorChart = new Chart($("#sponsorChart"), {
                type: "bar",
                data: {
                    labels: [
                        wrapLabel("Yıldız Rover 2023–2024 (6 Kademe)", 22),
                        wrapLabel("İTÜ RAKE 2024 (6 Kademe)", 22)
                    ],
                    datasets: [{
                        label: "Aralık (Bin TL)",
                        data: [[5, 100], [15, 360]],
                        backgroundColor: [C.teal, C.blue],
                        borderRadius: 6,
                        borderSkipped: false,
                        barThickness: 32
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw[0] + ".000 TL – " + ctx.raw[1] + ".000 TL")
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            max: 400,
                            grid: { color: C.grid },
                            title: { display: true, text: "Bin TL (En Düşük – Ana Sponsor)" }
                        },
                        y: { grid: { display: false } }
                    }
                }
            });

            const pitchChart = new Chart($("#pitchChart"), {
                type: "bar",
                data: {
                    labels: ["Jüri Sunum Akışı (240 sn)"],
                    datasets: [
                        { label: "Problem (30 sn)", data: [30], backgroundColor: C.navy, borderRadius: 4 },
                        { label: "Çözüm (60 sn)", data: [60], backgroundColor: C.blue, borderRadius: 4 },
                        { label: "Kanıt / Demo (120 sn)", data: [120], backgroundColor: C.teal, borderRadius: 4 },
                        { label: "Fark / Plan (30 sn)", data: [30], backgroundColor: C.rose, borderRadius: 4 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " " + ctx.dataset.label + " (%" + Math.round((ctx.raw / 240) * 100) + ")")
                    },
                    scales: {
                        x: {
                            stacked: true,
                            max: 240,
                            grid: { color: C.grid },
                            title: { display: true, text: "Saniye (Demo: 1–2 dk aralığının üst sınırı)" }
                        },
                        y: { stacked: true, display: false }
                    }
                }
            });

            registerCharts(viewId, [rubricChart, sponsorChart, pitchChart]);
            initializedViews.add(viewId);
        } else if (viewId === "yapay-zeka") {
            const agentRubricChart = new Chart($("#agentRubricChart"), {
                type: "doughnut",
                data: {
                    labels: ["Yöntem ve Mimari", "Çalışan Uygulama", "Canlı Demo", "Yenilikçilik"],
                    datasets: [{
                        data: [35, 35, 15, 15],
                        backgroundColor: [C.blue, C.navy, C.teal, C.amber],
                        borderWidth: 2,
                        borderColor: "#FFFFFF",
                        hoverOffset: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "60%",
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw + " puan (%" + ctx.raw + ")")
                    }
                }
            });

            const prizeChart = new Chart($("#prizeChart"), {
                type: "bar",
                data: {
                    labels: [
                        "Dil Ajanları 1.'lik",
                        "Dil Ajanları 2.'lik",
                        "Tarım Tek. Üni. 1.'lik",
                        "Tarım Tek. Lise 1.'lik",
                        "Dil Ajanları 3.'lik"
                    ],
                    datasets: [{
                        label: "Ödül (TL)",
                        data: [120000, 100000, 100000, 90000, 80000],
                        backgroundColor: [C.blue, C.slate, C.teal, "#0D9488", C.slateLight],
                        borderRadius: 6,
                        barThickness: 22
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw.toLocaleString("tr-TR") + " TL")
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            max: 140000,
                            grid: { color: C.grid },
                            ticks: { callback: (v) => (v / 1000) + "K" }
                        },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            registerCharts(viewId, [agentRubricChart, prizeChart]);
            initializedViews.add(viewId);
        } else if (viewId === "goruntu-isleme") {
            const semrukArchChart = new Chart($("#semrukArchChart"), {
                type: "bar",
                data: {
                    labels: [
                        wrapLabel("Modifiye RetinaNet (ICN Omurga)", 20),
                        wrapLabel("Faster R-CNN (Kıyaslama)", 20),
                        wrapLabel("Modifiye YOLOR (Seçilen)", 20)
                    ],
                    datasets: [
                        { label: "Eğitim mAP50 (%)", data: [62.2, 84.6, 96.7], backgroundColor: C.slateLight, borderRadius: 5 },
                        { label: "Test mAP50 (%)", data: [56.1, 67.2, 84.3], backgroundColor: [C.slate, C.slate, C.blue], borderRadius: 5 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " " + ctx.dataset.label + ": %" + ctx.raw.toFixed(1).replace(".", ","))
                    },
                    scales: {
                        x: { beginAtZero: true, max: 105, grid: { color: C.grid }, ticks: { callback: (v) => "%" + v } },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            const tensorrtChart = new Chart($("#tensorrtChart"), {
                type: "bar",
                data: {
                    labels: ["PyTorch FP32 (Baz)", "TensorRT FP16 (2,3×)", "TensorRT INT8 (2,5×)"],
                    datasets: [{
                        label: "Çıkarım Hızı (FPS)",
                        data: [6, 14, 15],
                        backgroundColor: [C.slateLight, C.teal, C.blue],
                        borderRadius: 6,
                        barThickness: 44
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => {
                            if (Array.isArray(ctx.raw)) return " " + ctx.raw[0] + "–" + ctx.raw[1] + " FPS (satıcı projeksiyon aralığı)";
                            if (ctx.dataset.unit === "%") return " %" + ctx.raw.toFixed(1).replace(".", ",") + " toplam doğruluk kaybı";
                            return " " + ctx.raw + " FPS";
                        })
                    },
                    scales: {
                        y: { beginAtZero: true, max: 18, grid: { color: C.grid }, title: { display: true, text: "Kare / Saniye (FPS)" } },
                        x: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            const trtFpsBtn = $("#trt-fps-btn");
            const trtLossBtn = $("#trt-loss-btn");
            const trt8Btn = $("#trt-8gb-btn");
            const trtDesc = $("#trt-desc");

            function updateTrt(mode, btn) {
                [trtFpsBtn, trtLossBtn, trt8Btn].forEach((b) => {
                    b.classList.toggle("active", b === btn);
                    b.setAttribute("aria-pressed", String(b === btn));
                });
                if (mode === "fps") {
                    trtDesc.innerHTML = "<strong>Jetson Orin Nano 4GB</strong> üzerinde <strong>YOLOv9-E</strong> (CUDA 12.6 / cuDNN 8.9): TensorRT FP16 kalibrasyon gerektirmeden <strong>2,3× hız</strong> (6 → 14 FPS) ve <strong>~%75 bellek azalması</strong> sağlar.";
                    tensorrtChart.data.labels = ["PyTorch FP32 (Baz)", "TensorRT FP16 (2,3×)", "TensorRT INT8 (2,5×)"];
                    tensorrtChart.data.datasets[0].data = [6, 14, 15];
                    tensorrtChart.data.datasets[0].backgroundColor = [C.slateLight, C.teal, C.blue];
                    tensorrtChart.data.datasets[0].unit = " FPS";
                    tensorrtChart.options.scales.y.max = 18;
                    tensorrtChart.options.scales.y.title.text = "Kare / Saniye (FPS)";
                } else if (mode === "loss") {
                    trtDesc.innerHTML = "<strong>Aynı YOLOv9-E testi:</strong> FP16'da doğruluk kaybı <strong>&lt;%0,1</strong> iken INT8 yalnızca +1 FPS ek hız karşılığında <strong>%1,2</strong> doğruluk kaybı getirir (kalibrasyon: 100–500+ görsel).";
                    tensorrtChart.data.labels = ["PyTorch FP32 (Ref.)", "TensorRT FP16 (<%0,1)", "TensorRT INT8 (%1,2)"];
                    tensorrtChart.data.datasets[0].data = [0, 0.1, 1.2];
                    tensorrtChart.data.datasets[0].backgroundColor = [C.slateLight, C.teal, C.rose];
                    tensorrtChart.data.datasets[0].unit = "%";
                    tensorrtChart.options.scales.y.max = 1.5;
                    tensorrtChart.options.scales.y.title.text = "Toplam Doğruluk Kaybı (%) — Düşük = İyi";
                } else {
                    trtDesc.innerHTML = "Satıcı dokümanında <strong>Jetson Orin Nano 8GB</strong> üzerinde küçük <strong>YOLO11n/s</strong> için öngörülen aralıklar. Katalog değerleri yerine hedef donanımda p95/p99 uçtan uca ölçüm yapılması önerilmektedir.";
                    tensorrtChart.data.labels = ["TensorRT FP16 (Projeksiyon)", "TensorRT INT8 (Projeksiyon)"];
                    tensorrtChart.data.datasets[0].data = [[60, 120], [80, 150]];
                    tensorrtChart.data.datasets[0].backgroundColor = [C.teal, C.blue];
                    tensorrtChart.data.datasets[0].unit = " FPS";
                    tensorrtChart.options.scales.y.max = 165;
                    tensorrtChart.options.scales.y.title.text = "Öngörülen FPS Aralığı";
                }
                tensorrtChart.update();
            }
            trtFpsBtn.addEventListener("click", () => updateTrt("fps", trtFpsBtn));
            trtLossBtn.addEventListener("click", () => updateTrt("loss", trtLossBtn));
            trt8Btn.addEventListener("click", () => updateTrt("8gb", trt8Btn));

            const datasetChart = new Chart($("#datasetChart"), {
                type: "doughnut",
                data: {
                    labels: ["Eğitim (7.040 görsel)", "Doğrulama (1.760 görsel)"],
                    datasets: [{ data: [80, 20], backgroundColor: [C.blue, C.teal], borderWidth: 2, borderColor: "#FFFFFF" }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "60%",
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " %" + ctx.raw + " pay")
                    }
                }
            });

            const dsSemrukBtn = $("#ds-semruk-btn");
            const dsNstBtn = $("#ds-nst-btn");
            const dsDesc = $("#ds-desc");

            dsSemrukBtn.addEventListener("click", () => {
                dsSemrukBtn.classList.add("active");
                dsNstBtn.classList.remove("active");
                dsDesc.innerHTML = "<strong>Semruk (2022)</strong> veri sızıntısını önlemek için görselleri rastgele kare yerine <strong>sahne sekanslarına göre</strong> %80 (7.040) eğitim / %20 (1.760) doğrulama olarak böldü.";
                datasetChart.data.labels = ["Eğitim (7.040 görsel)", "Doğrulama (1.760 görsel)"];
                datasetChart.data.datasets[0].data = [80, 20];
                datasetChart.data.datasets[0].backgroundColor = [C.blue, C.teal];
                datasetChart.update();
            });

            dsNstBtn.addEventListener("click", () => {
                dsNstBtn.classList.add("active");
                dsSemrukBtn.classList.remove("active");
                dsDesc.innerHTML = "<strong>NST Takımı (2023)</strong> LabelImg YOLO formatı ve <code class=\"inline-code\">dataset2folders.py</code> betiğiyle %70 / %15 / %15 ayrımını ve <code class=\"inline-code\">YOLOv6-M --epochs 100 --batch 8</code> eğitimini önermektedir.";
                datasetChart.data.labels = ["Eğitim (%70)", "Doğrulama (%15)", "Test (%15)"];
                datasetChart.data.datasets[0].data = [70, 15, 15];
                datasetChart.data.datasets[0].backgroundColor = [C.navy, C.blue, C.amber];
                datasetChart.update();
            });

            const ratios = [0.5, 0.65, 0.8, 1.0, 1.25, 1.5, 1.75, 2.0];
            const logErrors = ratios.map((r) => Number(Math.log(1 / r).toFixed(3)));
            const visualServoChart = new Chart($("#visualServoChart"), {
                type: "line",
                data: {
                    labels: ratios.map((r) => r.toFixed(2) + "×"),
                    datasets: [{
                        label: "e_dist = ln(w_desired / w_current)",
                        data: logErrors,
                        borderColor: C.blue,
                        backgroundColor: "rgba(29, 78, 216, 0.08)",
                        borderWidth: 2.5,
                        pointRadius: 4.5,
                        pointBackgroundColor: logErrors.map((v) => (v === 0 ? C.teal : v > 0 ? C.blue : C.rose)),
                        fill: true,
                        tension: 0.25
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => {
                            const v = ctx.raw;
                            const status = v > 0 ? "Hedef uzak — hız artışı" : v < 0 ? "Hedef yakın — 6–8 m/s güvenlik bandı" : "İdeal kilitlenme mesafesi";
                            return " e_dist: " + v.toFixed(3) + " (" + status + ")";
                        })
                    },
                    scales: {
                        y: { grid: { color: C.grid }, title: { display: true, text: "Logaritmik Hata (e_dist)" } },
                        x: { grid: { color: "#F1F5F9" }, title: { display: true, text: "w_current / w_desired" } }
                    }
                }
            });

            registerCharts(viewId, [semrukArchChart, tensorrtChart, datasetChart, visualServoChart]);
            initializedViews.add(viewId);
        } else if (viewId === "robotik") {
            const fInit = DATA.fossen.mass;
            const fossenChart = new Chart($("#fossenChart"), {
                type: "bar",
                data: {
                    labels: ["X (İleri)", "Y (Yanal)", "Z (Dikey)", "K (Yalpa)", "M (Yunus.)", "N (Savrul.)"],
                    datasets: [{
                        label: fInit.label,
                        data: fInit.data,
                        backgroundColor: fInit.color,
                        borderRadius: 6,
                        barThickness: 32
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => {
                            const sign = fossenChart.$signed && ctx.raw > 0 ? "−" : "";
                            return " " + ctx.dataset.label + ": " + sign + ctx.raw.toFixed(4);
                        })
                    },
                    scales: {
                        y: { beginAtZero: true, grid: { color: C.grid } },
                        x: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });
            fossenChart.$signed = false;

            const fossenBtns = {
                mass: $("#fossen-mass-btn"),
                lin: $("#fossen-lin-btn"),
                quad: $("#fossen-quad-btn")
            };
            const fossenDesc = $("#fossen-desc");
            Object.keys(fossenBtns).forEach((key) => {
                fossenBtns[key].addEventListener("click", () => {
                    Object.keys(fossenBtns).forEach((k) => {
                        fossenBtns[k].classList.toggle("active", k === key);
                        fossenBtns[k].setAttribute("aria-pressed", String(k === key));
                    });
                    const d = DATA.fossen[key];
                    fossenDesc.textContent = d.desc;
                    fossenChart.$signed = d.signed;
                    fossenChart.data.datasets[0].label = d.label;
                    fossenChart.data.datasets[0].data = d.data;
                    fossenChart.data.datasets[0].backgroundColor = d.color;
                    fossenChart.update();
                });
            });

            registerCharts(viewId, [fossenChart]);
            initializedViews.add(viewId);
        } else if (viewId === "tarim") {
            const ashPayloadChart = new Chart($("#ashPayloadChart"), {
                type: "doughnut",
                data: {
                    labels: ["Faydalı Yük (17 kg — %85)", "Şasi ve Gövde (3 kg — %15)"],
                    datasets: [{ data: [17, 3], backgroundColor: [C.teal, C.navy], borderWidth: 2, borderColor: "#FFFFFF" }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "62%",
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw + " kg (%" + Math.round((ctx.raw / 20) * 100) + ")")
                    }
                }
            });

            const tikaCompareChart = new Chart($("#tikaCompareChart"), {
                type: "bar",
                data: {
                    labels: ["Uzunluk (cm)", "Genişlik (cm)", "Yükseklik (cm)", "Ağırlık (kg)"],
                    datasets: [
                        { label: "ASH Rover 2024", data: [68, 40, 58, 20], backgroundColor: C.teal, borderRadius: 5 },
                        { label: "İTÜ RAKE Bumble Bee (2023)", data: [60, 50, 70, 40], backgroundColor: C.navy, borderRadius: 5 }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: "bottom", labels: { boxWidth: 11, font: { size: 11 } } },
                        tooltip: tooltipBase((ctx) => " " + ctx.dataset.label + ": " + ctx.raw + (ctx.dataIndex === 3 ? " kg" : " cm"))
                    },
                    scales: {
                        y: { beginAtZero: true, grid: { color: C.grid } },
                        x: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            registerCharts(viewId, [ashPayloadChart, tikaCompareChart]);
            initializedViews.add(viewId);
        } else if (viewId === "siber") {
            const ctfShareChart = new Chart($("#ctfShareChart"), {
                type: "bar",
                data: {
                    labels: [
                        "Zararlı Yazılım / Tersine Müh.",
                        "Ağ Analizi (Network)",
                        "OSINT",
                        "Çeşitli (Misc)",
                        "Web Güvenliği"
                    ],
                    datasets: [{
                        label: "Çözülen Soru",
                        data: [10, 3, 3, 2, 1],
                        backgroundColor: [C.rose, C.blue, C.teal, C.slate, C.slateLight],
                        borderRadius: 6,
                        barThickness: 22
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw + " soru (%" + ((ctx.raw / 19) * 100).toFixed(1).replace(".", ",") + ")")
                    },
                    scales: {
                        x: { beginAtZero: true, max: 12, grid: { color: C.grid }, title: { display: true, text: "Çözülen soru sayısı (n = 19)" } },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            const cyberArchiveChart = new Chart($("#cyberArchiveChart"), {
                type: "bar",
                data: {
                    labels: [
                        "nand2shell (ders)",
                        "SiberMetin (makale)",
                        "Sızma Testi El Kitabı (sayfa)",
                        "SiberMetin (write-up)",
                        "SKYSEC HTB (makine)",
                        "SKYSEC THM (makine)"
                    ],
                    datasets: [{
                        label: "Birim Adedi",
                        data: [120, 118, 51, 38, 19, 16],
                        backgroundColor: [C.navy, C.blue, C.teal, "#0D9488", C.slate, C.slateLight],
                        borderRadius: 6,
                        barThickness: 20
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => " " + ctx.raw + " birim")
                    },
                    scales: {
                        x: { beginAtZero: true, grid: { color: C.grid } },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            registerCharts(viewId, [ctfShareChart, cyberArchiveChart]);
            initializedViews.add(viewId);
        } else if (viewId === "puanlama" && DATA.research && DATA.research.alanlar) {
            const researchScoreChart = new Chart($("#researchScoreChart"), {
                type: "bar",
                data: {
                    labels: [],
                    datasets: [{
                        label: "Puan / Ağırlık",
                        data: [],
                        backgroundColor: [],
                        borderRadius: 6,
                        barThickness: 20
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => {
                            const meta = researchScoreChart.$items && researchScoreChart.$items[ctx.dataIndex];
                            if (!meta) return " " + ctx.raw;
                            return " " + meta.puan + " " + meta.birim + " (" + meta.guven + ")";
                        })
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            grid: { color: C.grid },
                            title: { display: true, text: "Değer" }
                        },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            const researchTechChart = new Chart($("#researchTechChart"), {
                type: "bar",
                data: {
                    labels: [],
                    datasets: [{
                        label: "Belgelenen Sıklık",
                        data: [],
                        backgroundColor: [],
                        borderRadius: 6,
                        barThickness: 18
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: "y",
                    plugins: {
                        legend: { display: false },
                        tooltip: tooltipBase((ctx) => {
                            const item = researchTechChart.$items && researchTechChart.$items[ctx.dataIndex];
                            if (!item) return " " + ctx.raw;
                            if (!item.kullananSayisi) {
                                return " Ekosistem/şartname standardı (kesin kazanan sayısı doğrulanmadı) · [" + item.etiket + "]";
                            }
                            return " " + item.kullananSayisi + " belgelenen derece/referans kaydı · [" + item.etiket + "]";
                        })
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            grid: { color: C.grid },
                            ticks: { stepSize: 1, precision: 0 },
                            title: { display: true, text: "Belgelenen Takım / Referans Sıklığı" }
                        },
                        y: { grid: { display: false }, ticks: { font: { size: 11 } } }
                    }
                }
            });

            registerCharts(viewId, [researchScoreChart, researchTechChart]);
            initializedViews.add(viewId);
            updateResearchCharts(DATA.research.alanlar[activeResearchIndex]);
        }
    }

    /* ================================================================
       2. ÜCRETSİZ MÜHENDİSLİK LİSANSLARI (FİLTRELİ)
       ================================================================ */
    function renderLicenses(filter) {
        const grid = $("#license-grid");
        const list = filter === "all" ? DATA.licenses : DATA.licenses.filter((l) => l.cat === filter);
        grid.innerHTML = list.map((l) => (
            `<article class="panel-subtle p-4 flex flex-col justify-between">` +
            `<div>` +
            `<div class="flex items-start justify-between gap-2">` +
            `<h4 class="font-semibold text-sm text-navy">${escapeHtml(l.name)}</h4>` +
            `<span class="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-white border border-slate-200 text-slate-600 whitespace-nowrap">${escapeHtml(l.badge)}</span>` +
            `</div>` +
            `<p class="mt-2 text-xs text-slate-600 leading-relaxed">${escapeHtml(l.use)}</p>` +
            `</div>` +
            `<div class="mt-3 pt-2.5 border-t border-slate-200 text-[11px] text-slate-500"><strong class="text-slate-700">Erişim:</strong> ${escapeHtml(l.access)}</div>` +
            `</article>`
        )).join("");
    }
    renderLicenses("all");

    const licenseTabs = $("#license-tabs");
    licenseTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-filter]");
        if (!btn) return;
        setActiveGroup(licenseTabs, btn);
        renderLicenses(btn.dataset.filter);
    });

    /* ================================================================
       3. ETKİLEŞİMLİ 5 KATMANLI MİMARİ DETAY PANELİ
       ================================================================ */
    const ARCH_INFO = {
        safety: {
            title: "Bağımsız Failsafe ve Acil Durdurma Hattı",
            tag: "Donanım Öncelikli · E-Stop",
            body: "Yazılım veya yüksek seviyeli işlemci kilitlendiğinde aracı güvenli duruşa geçiren, manuel kumandaya devreden veya motor enerjisini fiziksel olarak kesen bağımsız güvenlik katmanıdır. İTÜ RAKE (Wi-Fi failsafe) ve AUV (%2–5 pozitif yüzerlilik) bu ilkeyi doğrudan uygular."
        },
        l1: {
            title: "1. Yer Kontrol İstasyonu (YKİ)",
            tag: "PyQt5 · Web · Flutter",
            body: "Görev planlaması, canlı telemetri izleme, harita görselleştirme ve acil müdahale komutlarının yönetildiği arayüz katmanıdır. Örnekler: Orion Sürü İHA (PyQt5), Pusula-GCS (Web) ve harunkurtdev İDA (Flutter)."
        },
        l2: {
            title: "2. Algı ve Yapay Zeka Katmanı",
            tag: "Jetson Edge · CUDA / TensorRT",
            body: "Kamera, LiDAR ve derinlik sensörlerinden alınan ham verilerin hedef tespiti, segmentasyon ve görsel odometriye dönüştürüldüğü katmandır. Kontrol döngüsünden izole edilerek kare kaybının uçuş/sürüş güvenliğini bozması engellenir."
        },
        l3: {
            title: "3. ROS 2 ve Otonomi Katmanı",
            tag: "Jazzy / Humble · Nav2 · EKF",
            body: "EKF sensör füzyonu, GLIM/NDT/SLAM haritalama, Nav2 yol planlama ve BehaviorTree karar ağaçlarının çalıştığı orta katmandır. Görüntü–kontrol izolasyon sınırı üzerinden alt seviyeye yalnızca doğrulanmış komutlar aktarılır."
        },
        l4: {
            title: "4. Alt Seviye Kontrol Katmanı",
            tag: "STM32 / Pixhawk · CAN-BUS",
            body: "PID döngüleri, kinematik dönüşümler, PWM/ESC sürücü sinyalleri ve donanım soyutlamanın yürütüldüğü deterministik gerçek zamanlı katmandır. İTÜ RAKE HOPE gibi takımlar modüller arası kablajı azaltmak için CAN-BUS (STM32F103/F407) kullanır."
        },
        l5: {
            title: "5. Fiziksel Donanım ve İzole Güç",
            tag: "İzole PDB · 4 Katmanlı PCB",
            body: "Motor sürücüleri, eyleyiciler, batarya paketleri ve yüksek akım gürültüsünün işlemci/sensör hatlarına sıçramasını önleyen izole güç dağıtım kartını (PDB) kapsar. Üretim öncesi DFM, sonrasında IPC-A-610 Class 3 ve AOI kontrolü önerilir."
        },
        twin: {
            title: "Dijital İkiz ve HIL Doğrulama",
            tag: "Gazebo · CARLA · SITL / HIL",
            body: "Aracın saha testlerinden önce sanal dünyada (Gazebo Harmonic, CARLA, Webots, uuv_simulator, Isaac Sim) ve gerçek kontrol kartları üzerinde simüle sensör verisiyle (HIL) test edilmesini sağlar. Protokol gecikmesi (jitter) ve kare kayıpları erken aşamada yakalanır."
        }
    };

    const archBtns = $$("[data-arch]");
    archBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const info = ARCH_INFO[btn.dataset.arch];
            if (!info) return;
            archBtns.forEach((b) => b.classList.toggle("is-selected", b === btn));
            $("#arch-detail-title").textContent = info.title;
            $("#arch-detail-tag").textContent = info.tag;
            $("#arch-detail-body").textContent = info.body;
        });
    });

    /* ================================================================
       4. 9 MADDELİK HAVACILIK KONTROL LİSTESİ (localStorage)
       ================================================================ */
    const STORAGE_KEY = "tf_atlas_checklist_v1";
    const checkItems = $$(".check-item");
    const checkBadge = $("#checklist-badge");
    const checkBar = $("#checklist-bar");

    function loadChecklist() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
            checkItems.forEach((c) => {
                c.checked = Boolean(saved[c.dataset.check]);
            });
        } catch (_e) { /* ignore */ }
    }

    function updateChecklist() {
        const state = {};
        let done = 0;
        checkItems.forEach((c) => {
            state[c.dataset.check] = c.checked;
            if (c.checked) done += 1;
        });
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (_e) { /* ignore */ }

        const total = checkItems.length;
        const pct = Math.round((done / total) * 100);
        checkBadge.textContent = done + " / " + total + " Hazır";
        checkBar.style.width = pct + "%";
        if (done === total) {
            checkBadge.className = "px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-teal-100 text-teal-900 tabular-nums";
            checkBar.className = "h-full bg-brandTeal transition-all duration-200";
        } else {
            checkBadge.className = "px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-100 text-slate-700 tabular-nums";
            checkBar.className = "h-full bg-brandBlue transition-all duration-200";
        }
    }

    loadChecklist();
    updateChecklist();
    checkItems.forEach((c) => c.addEventListener("change", updateChecklist));
    $("#checklist-reset").addEventListener("click", () => {
        checkItems.forEach((c) => { c.checked = false; });
        updateChecklist();
    });

    /* ================================================================
       5. SAHA ARIZA TEŞHİS & SİBER EKOSİSTEM TABLOLARI
       ================================================================ */
    $("#field-issues-body").innerHTML = DATA.fieldIssues.map(([issue, sym, fix, proof]) => (
        `<tr>` +
        `<th class="font-semibold text-navy whitespace-nowrap">${escapeHtml(issue)}</th>` +
        `<td>${escapeHtml(sym)}</td>` +
        `<td>${escapeHtml(fix)}</td>` +
        `<td class="text-slate-600">${escapeHtml(proof)}</td>` +
        `</tr>`
    )).join("");

    $("#cyber-eco-body").innerHTML = DATA.cyberEcosystem.map((row) => (
        `<tr>` +
        `<th class="font-semibold text-navy whitespace-nowrap">${escapeHtml(row.org)}</th>` +
        `<td><a href="${escapeHtml(row.href)}" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-brandBlue hover:underline">${escapeHtml(row.channel)}</a></td>` +
        `<td class="text-slate-700 leading-relaxed">${escapeHtml(row.scope)}</td>` +
        `</tr>`
    )).join("");

    /* ================================================================
       6. 12 ALAN HIZLI TEKNİK DOSYALARI + ANA SAYFA KISAYOLLARI
       ================================================================ */
    const dossierTabs = $("#dossier-tabs");
    const dossierPanels = $("#dossier-panels");

    dossierTabs.innerHTML = DATA.dossiers.map((d, i) => (
        `<button type="button" role="tab" data-index="${i}" aria-pressed="${i === 0}" aria-selected="${i === 0}" class="tab-btn ${i === 0 ? "active" : ""} px-3 py-2 rounded-lg text-xs font-semibold text-center">${escapeHtml(d.ad)}</button>`
    )).join("");

    dossierPanels.innerHTML = DATA.dossiers.map((d, i) => {
        const links = [
            ...d.depo.map((p) => `<li><a href="${escapeHtml(repoUrl(p))}" target="_blank" rel="noopener noreferrer" class="font-mono text-xs text-brandBlue hover:underline break-all">${escapeHtml(repoLabel(p))}</a></li>`),
            ...(d.ek || []).map(([t, u]) => `<li><a href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer" class="text-xs text-brandBlue hover:underline font-medium">${escapeHtml(t)}</a></li>`)
        ].join("");

        return (
            `<article class="panel dossier-card p-6 sm:p-8" ${i === 0 ? "" : "hidden"}>` +
            `<div class="max-w-3xl">` +
            `<h4 class="font-display text-xl sm:text-2xl font-bold text-navy">${escapeHtml(d.ad)}</h4>` +
            `<p class="mt-2 text-sm text-slate-600 leading-relaxed">${escapeHtml(d.ozet)}</p>` +
            `</div>` +
            `<div class="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">` +
            d.adim.map(([t, x], idx) => (
                `<div class="panel-subtle p-4 border-t-2 border-t-brandBlue">` +
                `<div class="font-mono text-[10px] font-semibold text-slate-500">ADIM 0${idx + 1}</div>` +
                `<div class="mt-0.5 font-semibold text-sm text-navy">${escapeHtml(t)}</div>` +
                `<p class="mt-1.5 text-xs text-slate-600 leading-relaxed">${escapeHtml(x)}</p>` +
                `</div>`
            )).join("") +
            `</div>` +
            `<div class="my-6 grid grid-cols-2 md:grid-cols-4 gap-px bg-slate-200 border border-slate-200 rounded-xl overflow-hidden">` +
            d.sayi.map(([n, t]) => (
                `<div class="bg-white p-4 text-center">` +
                `<div class="font-display text-xl font-bold text-navy tabular-nums">${escapeHtml(n)}</div>` +
                `<div class="mt-0.5 text-[11px] text-slate-500">${escapeHtml(t)}</div>` +
                `</div>`
            )).join("") +
            `</div>` +
            `<div class="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">` +
            `<div>` +
            `<h5 class="font-display text-sm font-bold text-navy mb-2">Kritik Dikkat Noktaları</h5>` +
            `<ul class="space-y-1.5 list-disc pl-4 text-slate-600 leading-relaxed">${d.dikkat.map((x) => `<li>${escapeHtml(x)}</li>`).join("")}</ul>` +
            `</div>` +
            `<div>` +
            `<h5 class="font-display text-sm font-bold text-navy mb-2">İlgili Depo ve Belgeler</h5>` +
            `<ul class="space-y-1.5 list-disc pl-4 text-slate-600">${links}</ul>` +
            `</div>` +
            `</div>` +
            (d.not ? `<div class="mt-5 pt-4 border-t border-slate-200 text-xs text-slate-600"><strong>Not:</strong> ${escapeHtml(d.not)}</div>` : "") +
            `</article>`
        );
    }).join("");

    function activateDossier(idx) {
        if (idx < 0 || idx >= DATA.dossiers.length) return;
        dossierTabs.querySelectorAll("button").forEach((b, n) => {
            const active = n === idx;
            b.classList.toggle("active", active);
            b.setAttribute("aria-pressed", String(active));
            b.setAttribute("aria-selected", String(active));
        });
        dossierPanels.querySelectorAll(".dossier-card").forEach((card, n) => {
            card.hidden = n !== idx;
        });
    }

    function openDossierByName(name) {
        const idx = DATA.dossiers.findIndex((d) => d.ad === name);
        if (idx === -1) return;
        activateDossier(idx);
        navigateTo("katalog", { targetId: "dossier-tabs" });
    }

    dossierTabs.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-index]");
        if (!btn) return;
        activateDossier(Number(btn.dataset.index));
    });

    /* Ana sayfadaki 12 alan hızlı erişim tuşları */
    const homeQuick = $("#home-quick-domains");
    if (homeQuick) {
        homeQuick.innerHTML = DATA.dossiers.map((d) => (
            `<button type="button" data-open-dossier="${escapeHtml(d.ad)}" class="panel-subtle card-action px-3 py-2.5 text-xs font-semibold text-navy flex items-center justify-between gap-1.5">` +
            `<span class="truncate">${escapeHtml(d.ad)}</span>` +
            `<span class="card-arrow text-slate-400 shrink-0" aria-hidden="true">→</span>` +
            `</button>`
        )).join("");
    }

    /* Tüm [data-open-dossier] buton ve tablo satırları */
    document.addEventListener("click", (e) => {
        const trigger = e.target.closest("[data-open-dossier]");
        if (!trigger) return;
        openDossierByName(trigger.dataset.openDossier);
    });
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" && e.key !== " ") return;
        const trigger = e.target.closest("tr[data-open-dossier]");
        if (!trigger) return;
        e.preventDefault();
        openDossierByName(trigger.dataset.openDossier);
    });

    /* ================================================================
       7. 59 AÇIK KAYNAK DEPO KÜTÜPHANESİ (ARAMA + FİLTRE)
       ================================================================ */
    let activeRepoArea = "Tümü";
    const repoAreas = ["Tümü", ...Array.from(new Set(DATA.repos.map((r) => r[1])))];
    const repoFilters = $("#repo-filters");
    const repoSearch = $("#repo-search");
    const repoGrid = $("#repo-grid");
    const repoCount = $("#repo-count");

    repoFilters.innerHTML = repoAreas.map((a) => (
        `<button type="button" data-area="${escapeHtml(a)}" aria-pressed="${a === "Tümü"}" class="tab-btn ${a === "Tümü" ? "active" : ""} px-3 py-1 rounded-full">${escapeHtml(a)}</button>`
    )).join("");

    function renderRepos() {
        const q = repoSearch.value.trim().toLowerCase();
        const list = DATA.repos.filter((r) => {
            const matchArea = activeRepoArea === "Tümü" || r[1] === activeRepoArea;
            const hay = (r[0] + " " + r[1] + " " + r[2] + " " + r[3] + " " + repoLabel(r[0])).toLowerCase();
            return matchArea && hay.includes(q);
        });
        repoCount.textContent = list.length + " / " + DATA.repos.length;
        if (list.length === 0) {
            repoGrid.innerHTML = `<p class="col-span-full text-center text-sm text-slate-500 py-8">Arama kriterine uyan kaynak bulunamadı. Başka bir anahtar kelime deneyin.</p>`;
            return;
        }
        repoGrid.innerHTML = list.map(([p, area, desc, tag]) => (
            `<article class="panel-subtle p-4 flex flex-col justify-between hover:border-slate-300 hover:bg-white transition">` +
            `<div>` +
            `<a href="${escapeHtml(repoUrl(p))}" target="_blank" rel="noopener noreferrer" class="font-mono text-xs font-semibold text-brandBlue hover:underline break-words">${escapeHtml(repoLabel(p))}</a>` +
            `<p class="mt-2 text-xs text-slate-600 leading-relaxed">${escapeHtml(desc)}</p>` +
            `</div>` +
            `<div class="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">` +
            `<span class="font-semibold text-navy">${escapeHtml(area)}</span>` +
            `<span class="text-slate-500">${escapeHtml(tag)}</span>` +
            `</div>` +
            `</article>`
        )).join("");
    }
    renderRepos();

    repoFilters.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-area]");
        if (!btn) return;
        activeRepoArea = btn.dataset.area;
        setActiveGroup(repoFilters, btn);
        renderRepos();
    });
    repoSearch.addEventListener("input", renderRepos);

    /* ================================================================
       8. DİĞER 22 YARIŞMA ALANI TABLOSU (ARAMA)
       ================================================================ */
    const otherBody = $("#other-body");
    const otherSearch = $("#other-search");

    function renderOthers() {
        const q = otherSearch.value.trim().toLowerCase();
        const list = DATA.otherFields.filter((row) => row.join(" ").toLowerCase().includes(q));
        if (list.length === 0) {
            otherBody.innerHTML = `<tr><td colspan="5" class="text-center text-slate-500 py-6">Eşleşen yarışma alanı bulunamadı.</td></tr>`;
            return;
        }
        otherBody.innerHTML = list.map((row) => (
            `<tr>` +
            `<th class="font-semibold text-navy whitespace-nowrap">${escapeHtml(row[0])}</th>` +
            row.slice(1).map((cell) => `<td>${escapeHtml(cell)}</td>`).join("") +
            `</tr>`
        )).join("");
    }
    renderOthers();
    otherSearch.addEventListener("input", renderOthers);

    /* ================================================================
       9. GANTT ŞEMASI, 7 AŞAMA TABLOSU & KAYNAKÇA
       ================================================================ */
    const ganttEl = $("#gantt-chart");
    const toneClass = {
        primary: "gantt-bar-primary",
        teal: "gantt-bar-teal",
        critical: "gantt-bar-critical"
    };
    ganttEl.innerHTML =
        `<div style="grid-row:1;grid-column:1" class="gantt-month text-left">Aşama</div>` +
        DATA.months.map((m, i) => `<div style="grid-row:1;grid-column:${i + 2}" class="gantt-month">${escapeHtml(m)}</div>`).join("") +
        DATA.phases.map((p, i) => (
            `<div style="grid-row:${i + 2};grid-column:1" class="gantt-label">${i + 1}. ${escapeHtml(p.short)}</div>` +
            `<div style="grid-row:${i + 2};grid-column:${p.start + 1}/${p.end + 2}" class="gantt-bar ${toneClass[p.tone]}" title="${escapeHtml(p.period + " — " + p.title)}">${escapeHtml(p.period)}</div>`
        )).join("");

    $("#phases-body").innerHTML = DATA.phases.map((p, i) => (
        `<tr>` +
        `<th class="font-mono text-xs font-semibold text-navy whitespace-nowrap">0${i + 1} · ${escapeHtml(p.period)}</th>` +
        `<td><div class="font-semibold text-navy">${escapeHtml(p.title)}</div><p class="mt-1 text-slate-600 leading-relaxed">${escapeHtml(p.action)}</p></td>` +
        `<td class="text-slate-700 font-medium">${escapeHtml(p.deliverable)}</td>` +
        `</tr>`
    )).join("");

    $("#sources-list").innerHTML = DATA.sources.map(([title, href]) => (
        `<li class="pl-1"><a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" class="text-brandBlue hover:underline">${escapeHtml(title)}</a></li>`
    )).join("");

    /* ================================================================
       9B. MODÜL 09 — PUANLAMA SİSTEMLERİ VE KAZANAN TEKNİKLER
       ================================================================ */
    let activeResearchIndex = 0;

    const TAG_COLOR = {
        "Algı": C.blue,
        "Takip & Füzyon": "#0284C7",
        "Kontrol": C.teal,
        "Planlama": "#0D9488",
        "Simülasyon": "#4338CA",
        "Donanım & Güç": C.navy,
        "Haberleşme": "#334155",
        "Veri & Etiketleme": "#2563EB",
        "Model Optimizasyonu": "#0F766E",
        "LLM & NLP": "#1D4ED8",
        "Siber Analiz": C.rose,
        "Raporlama & Süreç": C.amber
    };

    function confBadgeHtml(guven) {
        const g = guven || "Doğrulanamadı";
        const cls = g === "Doğrulandı" ? "conf-ok" : g === "Kısmen" ? "conf-partial" : "conf-none";
        return `<span class="conf-badge ${cls}">${escapeHtml(g)}</span>`;
    }

    function updateResearchCharts(alan) {
        if (!alan || !initializedViews.has("puanlama")) return;
        const charts = chartRegistry.puanlama;
        if (!charts || charts.length < 2) return;
        const scoreChart = charts[0];
        const techChart = charts[1];

        const scoreWrap = $("#research-score-wrap");
        const scoreEmpty = $("#research-score-empty");
        const scoreNotes = $("#research-score-notes");

        const numericScores = alan.finalPuanlama.filter((x) => typeof x.puan === "number");
        const unverifiedScores = alan.finalPuanlama.filter((x) => typeof x.puan !== "number");

        if (numericScores.length === 0) {
            scoreWrap.hidden = true;
            scoreEmpty.hidden = false;
            scoreEmpty.innerHTML =
                `<div class="panel-subtle p-4 border-l-4 border-l-slate-400 text-xs text-slate-600 leading-relaxed">` +
                `<div class="font-semibold text-navy mb-1">Resmi Sayısal Final Ağırlığı Yayımlanmamış</div>` +
                `<p>Bu yarışma alanı için kamuya açık kaynaklarda kesin sayısal final puan/yüzde dağılımı yayımlanmamış veya doğrulanamamıştır. Aşağıda şartnamelerde tanımlanan değerlendirme başlıkları listelenmiştir.</p>` +
                `</div>` +
                `<div class="space-y-2">` +
                alan.finalPuanlama.map((fp) => (
                    `<div class="panel-subtle p-3 text-xs">` +
                    `<div class="flex flex-wrap items-center justify-between gap-2">` +
                    `<span class="font-semibold text-navy">${escapeHtml(fp.kalem)}</span>` +
                    confBadgeHtml(fp.guven) +
                    `</div>` +
                    `<p class="mt-1 text-slate-600 leading-relaxed">${escapeHtml(fp.aciklama)}</p>` +
                    `<a href="${escapeHtml(fp.kaynak)}" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-[11px] font-medium text-brandBlue hover:underline">Kaynak bağlantısı →</a>` +
                    `</div>`
                )).join("") +
                `</div>`;
        } else {
            scoreWrap.hidden = false;
            scoreEmpty.hidden = true;
            const maxVal = Math.max(...numericScores.map((x) => x.puan));
            const units = Array.from(new Set(numericScores.map((x) => x.birim))).join(" / ");
            scoreChart.$items = numericScores;
            scoreChart.data.labels = numericScores.map((x) => wrapLabel(x.kalem, 26));
            scoreChart.data.datasets[0].data = numericScores.map((x) => x.puan);
            scoreChart.data.datasets[0].backgroundColor = numericScores.map((x) =>
                x.guven === "Doğrulandı" ? C.blue : C.teal
            );
            scoreChart.options.scales.x.suggestedMax = Math.ceil(maxVal * 1.12);
            scoreChart.options.scales.x.title.text = "Değer (" + units + ")";
            scoreChart.update();
            scoreChart.resize();

            if (unverifiedScores.length > 0) {
                scoreNotes.innerHTML =
                    `<div class="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Sayısal Değeri Yayımlanmamış / Dinamik Kalemler</div>` +
                    unverifiedScores.map((fp) => (
                        `<div class="panel-subtle p-2.5 flex flex-wrap items-start justify-between gap-2">` +
                        `<div class="min-w-0 flex-1">` +
                        `<div class="font-semibold text-navy">${escapeHtml(fp.kalem)}</div>` +
                        `<p class="text-[11px] text-slate-600 mt-0.5">${escapeHtml(fp.aciklama)}</p>` +
                        `</div>` +
                        `<div class="flex items-center gap-2 shrink-0">` +
                        confBadgeHtml(fp.guven) +
                        `<a href="${escapeHtml(fp.kaynak)}" target="_blank" rel="noopener noreferrer" class="text-[11px] text-brandBlue hover:underline">Kaynak</a>` +
                        `</div>` +
                        `</div>`
                    )).join("");
            } else {
                scoreNotes.innerHTML = "";
            }
        }

        const techs = alan.teknikler || [];
        const maxTech = Math.max(1, ...techs.map((t) => Number(t.kullananSayisi) || 0));
        techChart.$items = techs;
        techChart.data.labels = techs.map((t) => wrapLabel(t.ad, 28));
        techChart.data.datasets[0].data = techs.map((t) => (t.kullananSayisi > 0 ? t.kullananSayisi : 0.45));
        techChart.data.datasets[0].backgroundColor = techs.map((t) =>
            t.kullananSayisi > 0 ? (TAG_COLOR[t.etiket] || C.blue) : C.slateLight
        );
        techChart.options.scales.x.suggestedMax = Math.max(3, maxTech + 1);
        techChart.update();
        techChart.resize();
    }

    function renderResearchKpis() {
        const strip = $("#research-kpi-strip");
        if (!strip || !DATA.research) return;
        const alanlar = DATA.research.alanlar;
        const totWinners = alanlar.reduce((acc, a) => acc + a.kazananlar.length, 0);
        const totTech = alanlar.reduce((acc, a) => acc + a.teknikler.length, 0);
        const totPen = alanlar.reduce((acc, a) => acc + a.cezalar.length, 0);
        const uniqUrls = new Set();
        alanlar.forEach((a) => {
            a.kaynaklar.forEach((k) => uniqUrls.add(k.url));
            a.asamalar.forEach((x) => uniqUrls.add(x.kaynak));
            a.finalPuanlama.forEach((x) => uniqUrls.add(x.kaynak));
            a.cezalar.forEach((x) => uniqUrls.add(x.kaynak));
            a.kazananlar.forEach((x) => uniqUrls.add(x.kaynak));
            a.teknikler.forEach((x) => uniqUrls.add(x.kaynak));
        });

        const cards = [
            { label: "DERECE KAYDI (2021–2026)", value: totWinners + " Takım", sub: "12 yarışma alanında doğrulanmış arşiv", border: "border-t-brandBlue" },
            { label: "MÜHENDİSLİK TEKNİĞİ", value: totTech + " Yöntem", sub: "12 ortak teknik kategorisinde sınıflı", border: "border-t-brandTeal" },
            { label: "CEZA & DİSKALİFİYE KURALI", value: totPen + " Madde", sub: "Puan kesintisi ve elenme eşikleri", border: "border-t-brandRose" },
            { label: "DOĞRULANMIŞ KAYNAK", value: uniqUrls.size + " Bağlantı", sub: "Güncelleme: " + DATA.research.guncelleme, border: "border-t-brandAmber" }
        ];

        strip.innerHTML = cards.map((c) => (
            `<div class="panel p-4 border-t-2 ${c.border}">` +
            `<div class="font-mono text-[10px] font-semibold tracking-wider text-slate-500">${escapeHtml(c.label)}</div>` +
            `<div class="mt-1 font-display text-2xl font-bold text-navy tabular-nums">${escapeHtml(c.value)}</div>` +
            `<div class="mt-0.5 text-[11px] text-slate-500">${escapeHtml(c.sub)}</div>` +
            `</div>`
        )).join("");
    }

    function renderResearchOverview() {
        const container = $("#research-overview");
        if (!container || !DATA.research) return;
        container.innerHTML = DATA.research.alanlar.map((a, idx) => {
            const numScores = a.finalPuanlama.filter((x) => typeof x.puan === "number").length;
            const scoreLabel = numScores > 0 ? (numScores + " sayısal kalem") : "Dinamik / yayımlanmamış";
            return (
                `<button type="button" data-research-index="${idx}" class="panel card-action p-4 text-left flex flex-col justify-between">` +
                `<div>` +
                `<div class="flex items-center justify-between gap-2">` +
                `<span class="font-mono text-[10px] font-semibold uppercase tracking-wider text-brandBlue">${escapeHtml(a.grup)}</span>` +
                `<span class="font-mono text-[10px] text-slate-500 tabular-nums">${a.asamalar.length} aşama</span>` +
                `</div>` +
                `<div class="mt-1 font-display text-sm font-bold text-navy">${escapeHtml(a.ad)}</div>` +
                `<p class="mt-1.5 text-[11px] text-slate-600 leading-relaxed line-clamp-3">${escapeHtml(a.puanlamaOzeti)}</p>` +
                `</div>` +
                `<div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">` +
                `<span class="text-slate-600 font-medium">${escapeHtml(scoreLabel)} · ${a.kazananlar.length} derece</span>` +
                `<span class="card-arrow font-semibold text-brandBlue shrink-0" aria-hidden="true">→</span>` +
                `</div>` +
                `</button>`
            );
        }).join("");
    }

    function renderTechHeatmap() {
        const grid = $("#tech-heatmap");
        if (!grid || !DATA.research) return;
        const tags = DATA.research.teknikEtiketleri;
        const alanlar = DATA.research.alanlar;

        let html = `<div class="heatmap-col-head text-left justify-start px-3" role="columnheader">Yarışma Alanı</div>`;
        html += tags.map((tg) => `<div class="heatmap-col-head" role="columnheader">${escapeHtml(tg)}</div>`).join("");

        alanlar.forEach((a, idx) => {
            html += `<button type="button" data-research-index="${idx}" class="heatmap-row-btn ${idx === activeResearchIndex ? "is-active" : ""}" role="rowheader">` +
                `<span class="truncate">${escapeHtml(a.ad)}</span>` +
                `<span class="text-[10px] text-slate-400 shrink-0" aria-hidden="true">→</span>` +
                `</button>`;

            tags.forEach((tg) => {
                const matched = a.teknikler.filter((t) => t.etiket === tg);
                const sum = matched.reduce((acc, t) => acc + (Number(t.kullananSayisi) || 0), 0);
                let heatCls = "heat-0";
                let cellText = "—";
                let title = a.ad + " · " + tg + ": Kayıt yok";
                if (matched.length > 0 && sum === 0) {
                    heatCls = "heat-1";
                    cellText = "•";
                    title = a.ad + " · " + tg + ": Ekosistem/şartname tekniği mevcut (" + matched.map((m) => m.ad).join("; ") + ")";
                } else if (sum > 0) {
                    heatCls = sum >= 4 ? "heat-4" : sum === 3 ? "heat-3" : sum === 2 ? "heat-2" : "heat-1";
                    cellText = String(sum);
                    title = a.ad + " · " + tg + ": " + sum + " belgelenen kayıt (" + matched.map((m) => m.ad).join("; ") + ")";
                }
                html += `<div class="heatmap-cell ${heatCls}" role="gridcell" title="${escapeHtml(title)}">${cellText}</div>`;
            });
        });

        grid.innerHTML = html;
    }

    function renderResearch(index) {
        if (!DATA.research || !DATA.research.alanlar) return;
        const alanlar = DATA.research.alanlar;
        if (index < 0 || index >= alanlar.length) return;
        activeResearchIndex = index;
        const a = alanlar[index];

        /* Sekme ve ısı haritası aktif durumu */
        const tabs = $("#research-tabs");
        if (tabs) {
            tabs.querySelectorAll("button[data-research-index]").forEach((btn, i) => {
                const active = i === index;
                btn.classList.toggle("active", active);
                btn.setAttribute("aria-pressed", String(active));
                btn.setAttribute("aria-selected", String(active));
            });
        }
        $$("#tech-heatmap .heatmap-row-btn").forEach((btn, i) => {
            btn.classList.toggle("is-active", i === index);
        });

        /* Alan özet başlığı */
        $("#research-field-group").textContent = a.grup + " · " + a.id;
        $("#research-field-title").textContent = a.ad;
        $("#research-field-summary").textContent = a.puanlamaOzeti;
        $("#research-field-badges").innerHTML =
            `<span class="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-navy">${a.asamalar.length} Aşama</span>` +
            `<span class="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-navy">${a.cezalar.length} Ceza Kuralı</span>` +
            `<span class="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-navy">${a.kazananlar.length} Derece Kaydı</span>` +
            `<span class="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 font-mono text-[11px] font-semibold text-navy">${a.teknikler.length} Teknik</span>`;

        /* Aşamalar zaman çizelgesi */
        $("#research-stages").innerHTML = a.asamalar.map((st, idx) => (
            `<div class="timeline-item">` +
            `<span class="timeline-dot" aria-hidden="true"></span>` +
            `<div class="panel-subtle p-3.5 text-xs">` +
            `<div class="flex flex-wrap items-center justify-between gap-2">` +
            `<div class="font-semibold text-navy">0${idx + 1}. ${escapeHtml(st.ad)}</div>` +
            confBadgeHtml(st.guven) +
            `</div>` +
            `<div class="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">` +
            `<div class="bg-white border border-slate-200 rounded-md px-2.5 py-1.5"><span class="text-slate-500">Puan / Ağırlık:</span> <strong class="text-navy">${escapeHtml(st.puan)}</strong></div>` +
            `<div class="bg-white border border-slate-200 rounded-md px-2.5 py-1.5"><span class="text-slate-500">Baraj:</span> <strong class="text-navy">${escapeHtml(st.baraj)}</strong></div>` +
            `</div>` +
            `<p class="mt-2 text-slate-600 leading-relaxed">${escapeHtml(st.not)}</p>` +
            `<a href="${escapeHtml(st.kaynak)}" target="_blank" rel="noopener noreferrer" class="mt-1.5 inline-block text-[11px] font-medium text-brandBlue hover:underline">Kaynak bağlantısı →</a>` +
            `</div>` +
            `</div>`
        )).join("");

        /* Cezalar */
        $("#research-penalties").innerHTML = a.cezalar.map((c) => (
            `<div class="panel-subtle p-3.5 border-l-4 border-l-brandRose text-xs">` +
            `<div class="font-semibold text-navy">${escapeHtml(c.kalem)}</div>` +
            `<p class="mt-1 text-slate-700 leading-relaxed"><strong class="text-brandRose">Etki:</strong> ${escapeHtml(c.etki)}</p>` +
            `<a href="${escapeHtml(c.kaynak)}" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-[11px] font-medium text-brandBlue hover:underline">Şartname / kaynak →</a>` +
            `</div>`
        )).join("");

        /* Teknik detay listesi */
        $("#research-tech-list").innerHTML = a.teknikler.map((t) => (
            `<div class="panel-subtle p-2.5 flex flex-wrap items-start justify-between gap-2">` +
            `<div class="min-w-0 flex-1">` +
            `<div class="flex flex-wrap items-center gap-1.5">` +
            `<span class="font-semibold text-navy">${escapeHtml(t.ad)}</span>` +
            `<span class="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-600">${escapeHtml(t.etiket)}</span>` +
            `</div>` +
            `<p class="mt-1 text-[11px] text-slate-600 leading-relaxed">${escapeHtml(t.aciklama)}</p>` +
            `</div>` +
            `<a href="${escapeHtml(t.kaynak)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-medium text-brandBlue hover:underline shrink-0">Kaynak</a>` +
            `</div>`
        )).join("");

        /* Yıla göre gruplanmış kazananlar zaman çizelgesi (2026 -> 2021) */
        const byYear = {};
        a.kazananlar.forEach((w) => {
            if (!byYear[w.yil]) byYear[w.yil] = [];
            byYear[w.yil].push(w);
        });
        const years = Object.keys(byYear).map(Number).sort((x, y) => y - x);
        $("#research-winners-count").textContent = a.kazananlar.length + " kayıt · " + years.length + " sezon";

        $("#research-winners").innerHTML = years.map((yr) => (
            `<div class="timeline-item">` +
            `<span class="timeline-dot timeline-dot-teal" aria-hidden="true"></span>` +
            `<div class="mb-2 flex items-center gap-2">` +
            `<span class="font-display text-base font-bold text-navy tabular-nums">${yr}</span>` +
            `<span class="text-[11px] text-slate-500">${byYear[yr].length} derece kaydı</span>` +
            `</div>` +
            `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">` +
            byYear[yr].map((w) => {
                const chips = (w.teknikler || []).filter((t) => t && t !== "Doğrulanamadı" && t !== "Yayımlanmamış" && t !== "Detay yayımlanmamış");
                return (
                    `<article class="panel-subtle p-3 text-xs flex flex-col justify-between">` +
                    `<div>` +
                    `<div class="flex flex-wrap items-center justify-between gap-1.5">` +
                    `<span class="font-mono text-[11px] font-bold text-brandBlue">${escapeHtml(w.derece)}</span>` +
                    confBadgeHtml(w.guven) +
                    `</div>` +
                    `<div class="mt-1 font-semibold text-navy">${escapeHtml(w.takim)}</div>` +
                    `<div class="text-[11px] text-slate-600">${escapeHtml(w.kurum)} · <span class="text-slate-500">${escapeHtml(w.kategori)}</span></div>` +
                    (chips.length > 0
                        ? `<div class="mt-2 flex flex-wrap gap-1">${chips.map((ch) => `<span class="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] text-slate-700">${escapeHtml(ch)}</span>`).join("")}</div>`
                        : "") +
                    `</div>` +
                    `<div class="mt-2 pt-1.5 border-t border-slate-200/70">` +
                    `<a href="${escapeHtml(w.kaynak)}" target="_blank" rel="noopener noreferrer" class="text-[11px] font-medium text-brandBlue hover:underline">Doğrulama kaynağı →</a>` +
                    `</div>` +
                    `</article>`
                );
            }).join("") +
            `</div>` +
            `</div>`
        )).join("");

        /* Başarı desenleri & elenme nedenleri */
        $("#research-patterns").innerHTML = a.basariDesenleri.map((x) => `<li>${escapeHtml(x)}</li>`).join("");
        $("#research-eliminations").innerHTML = a.elenmeNedenleri.map((x) => `<li>${escapeHtml(x)}</li>`).join("");

        /* Alan kaynakçası */
        $("#research-sources").innerHTML = a.kaynaklar.map((s) => (
            `<li class="pl-1"><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" class="text-brandBlue hover:underline">${escapeHtml(s.baslik)}</a></li>`
        )).join("");

        updateResearchCharts(a);
    }

    if (DATA.research && DATA.research.alanlar) {
        const rTabs = $("#research-tabs");
        if (rTabs) {
            rTabs.innerHTML = DATA.research.alanlar.map((a, i) => (
                `<button type="button" role="tab" data-research-index="${i}" aria-pressed="${i === 0}" aria-selected="${i === 0}" class="tab-btn ${i === 0 ? "active" : ""} px-3 py-2 rounded-lg text-xs font-semibold text-center">${escapeHtml(a.ad)}</button>`
            )).join("");
            rTabs.addEventListener("click", (e) => {
                const btn = e.target.closest("button[data-research-index]");
                if (!btn) return;
                renderResearch(Number(btn.dataset.researchIndex));
            });
        }

        renderResearchKpis();
        renderResearchOverview();
        renderTechHeatmap();
        renderResearch(0);

        const jumpToDetail = (e) => {
            const btn = e.target.closest("[data-research-index]");
            if (!btn) return;
            renderResearch(Number(btn.dataset.researchIndex));
            const anchor = $("#research-detail-anchor");
            if (anchor) anchor.scrollIntoView({ behavior: "smooth", block: "start" });
        };

        const rOverview = $("#research-overview");
        if (rOverview) rOverview.addEventListener("click", jumpToDetail);

        const rHeatmap = $("#tech-heatmap");
        if (rHeatmap) rHeatmap.addEventListener("click", jumpToDetail);
    }

    /* ================================================================
       10. ÇOK GÖRÜNÜMLÜ HASH YÖNLENDİRİCİ & İLERLEME ÇUBUĞU
       ================================================================ */
    const viewPanels = $$(".view-panel");
    const navLinks = $$("[data-view-link]");
    const progressBar = $("#scroll-progress");

    function updateProgress() {
        const total = document.documentElement.scrollHeight - window.innerHeight;
        const pct = total > 0 ? Math.min(100, (window.scrollY / total) * 100) : 0;
        progressBar.style.width = pct + "%";
    }

    function navigateTo(viewId, opts) {
        const options = opts || {};
        const targetView = VALID_VIEWS.includes(viewId) ? viewId : "ana-sayfa";

        viewPanels.forEach((panel) => {
            panel.hidden = panel.dataset.view !== targetView;
        });

        navLinks.forEach((link) => {
            const active = link.dataset.viewLink === targetView;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
        });

        if (options.updateHash !== false) {
            const nextHash = "#" + targetView;
            if (window.location.hash !== nextHash) {
                if (history && typeof history.pushState === "function") {
                    history.pushState(null, "", nextHash);
                } else {
                    window.location.hash = nextHash;
                }
            }
        }

        requestAnimationFrame(() => {
            initViewCharts(targetView);
            if (options.targetId) {
                const targetEl = document.getElementById(options.targetId);
                if (targetEl) {
                    targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
                    updateProgress();
                    return;
                }
            }
            if (targetView === "ana-sayfa") {
                window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
                const navEl = $("nav");
                const scrollTop = navEl ? Math.max(0, navEl.offsetTop - 4) : 0;
                window.scrollTo({ top: scrollTop, behavior: "smooth" });
            }
            updateProgress();
        });
    }

    document.addEventListener("click", (e) => {
        const goEl = e.target.closest("[data-go], [data-view-link]");
        if (!goEl) return;
        const viewId = goEl.dataset.go || goEl.dataset.viewLink;
        if (!viewId || !VALID_VIEWS.includes(viewId)) return;
        e.preventDefault();
        navigateTo(viewId, { targetId: goEl.dataset.target || null });
    });

    window.addEventListener("hashchange", () => {
        const raw = window.location.hash.replace(/^#/, "");
        navigateTo(VALID_VIEWS.includes(raw) ? raw : "ana-sayfa", { updateHash: false });
    });

    window.addEventListener("scroll", updateProgress, { passive: true });
    $("#print-btn").addEventListener("click", () => window.print());

    /* İlk açılış */
    const initialHash = window.location.hash.replace(/^#/, "");
    navigateTo(VALID_VIEWS.includes(initialHash) ? initialHash : "ana-sayfa", { updateHash: false });
})();
