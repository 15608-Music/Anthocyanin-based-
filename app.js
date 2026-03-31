const video = document.getElementById('video');
const canvas = document.getElementById('capture');
const btnScan = document.getElementById('btn-scan');
const uploadImg = document.getElementById('upload-img');
const resultCard = document.getElementById('result-card');
const freshnessEl = document.getElementById('freshness');
const daysEl = document.getElementById('days');
const labEl = document.getElementById('lab');
const colorPreview = document.getElementById('color-preview');
const adviceText = document.getElementById('advice-text');
const recipeText = document.getElementById('recipe-text');
const scanList = document.getElementById('scan-list');
const btnTrace = document.getElementById('btn-trace');
const traceDiv = document.getElementById('trace');
const tempInput = document.getElementById('temp');

// 1. เริ่มระบบกล้อง
async function initCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
        video.srcObject = stream;
    } catch (e) {
        console.error("Camera error:", e);
        alert("ไม่สามารถเข้าถึงกล้องได้ กรุณาใช้ปุ่มอัปโหลดรูปภาพแทน");
    }
}
initCamera();

// 2. ฟังก์ชันประมวลผลสีจากภาพ
function processImage(source) {
    const ctx = canvas.getContext('2d');
    canvas.width = source.videoWidth || source.width;
    canvas.height = source.videoHeight || source.height;
    
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    
    // ดึงค่าสีจากแถบกลางภาพ
    const stripH = Math.floor(canvas.height * 0.1);
    const y = Math.floor(canvas.height / 2 - stripH / 2);
    const x = Math.floor(canvas.width * 0.2);
    const stripW = Math.floor(canvas.width * 0.6);
    
    const imgData = ctx.getImageData(x, y, stripW, stripH).data;
    let r=0, g=0, b=0, count=0;
    
    for(let i=0; i<imgData.length; i+=4) {
        if(imgData[i+3] < 128) continue;
        r += imgData[i]; g += imgData[i+1]; b += imgData[i+2]; count++;
    }
    
    if(count === 0) return null;
    return { r: Math.round(r/count), g: Math.round(g/count), b: Math.round(b/count) };
}

// 3. แปลง RGB เป็น Lab
function rgbToLab(r, g, b) {
    let R = r/255, G = g/255, B = b/255;
    R = R > 0.04045 ? Math.pow((R + 0.055) / 1.055, 2.4) : R / 12.92;
    G = G > 0.04045 ? Math.pow((G + 0.055) / 1.055, 2.4) : G / 12.92;
    B = B > 0.04045 ? Math.pow((B + 0.055) / 1.055, 2.4) : B / 12.92;
    let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let Y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1.00000;
    let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    const f = t => t > 0.008856 ? Math.pow(t, 1/3) : (7.787 * t) + (16/116);
    return {
        L: (116 * f(Y)) - 16,
        a: 500 * (f(X) - f(Y)),
        b: 200 * (f(Y) - f(Z))
    };
}

// 4. คำนวณความสดและให้คำแนะนำ
function updateUI(rgb) {
    const lab = rgbToLab(rgb.r, rgb.g, rgb.b);
    
    // อัลกอริทึมคำนวณความสด (Heuristic)
    let score = Math.round((lab.L * 0.6) + ((lab.a + 50) * 0.4));
    score = Math.max(0, Math.min(100, score));
    
    // คำนวณวันคงเหลือ (อ้างอิงอุณหภูมิ)
    const temp = Number(tempInput.value) || 4;
    const tempFactor = Math.exp(-(temp - 4) / 10);
    const days = Math.max(0, Math.round(7 * (score / 100) * tempFactor));

    // แสดงผล
    resultCard.style.display = 'block';
    colorPreview.style.background = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
    freshnessEl.textContent = `${score}%`;
    daysEl.textContent = days;
    labEl.textContent = `L:${lab.L.toFixed(1)} a:${lab.a.toFixed(1)}`;

    if(score >= 80) {
        adviceText.textContent = "✅ วัตถุดิบสดใหม่มาก! คุณภาพ Anthocyanin ยังคงตัวสูง";
        recipeText.textContent = "แนะนำ: เหมาะสำหรับทานสดหรือทำสลัด";
    } else if(score >= 50) {
        adviceText.textContent = "⚠️ เริ่มมีการเปลี่ยนแปลงของสี ควรนำมาใช้งานใน 1-2 วันนี้";
        recipeText.textContent = "แนะนำ: ทำสมูทตี้หรือผ่านความร้อนอ่อนๆ";
    } else {
        adviceText.textContent = "❌ ความสดต่ำกว่าเกณฑ์มาตรฐาน กรุณาตรวจสอบกลิ่นก่อนใช้";
        recipeText.textContent = "แนะนำ: แปรรูปเป็นแยมหรือซอส";
    }

    saveToHistory(score, days, `rgb(${rgb.r},${rgb.g},${rgb.b})`);
}

// 5. ปุ่มสแกนและอัปโหลดรูป
btnScan.addEventListener('click', () => {
    const rgb = processImage(video);
    if(rgb) updateUI(rgb);
});

uploadImg.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if(!file) return;
    const img = new Image();
    img.onload = () => updateUI(processImage(img));
    img.src = URL.createObjectURL(file);
});

// 6. ประวัติและ Mock Blockchain
function saveToHistory(f, d, c) {
    const li = document.createElement('li');
    li.innerHTML = `<div style="width:20px;height:20px;background:${c};border-radius:4px"></div> 
                    <span>${new Date().toLocaleTimeString()} - สด ${f}% (เหลือ ${d} วัน)</span>`;
    scanList.prepend(li);
}

btnTrace.addEventListener('click', () => {
    traceDiv.innerHTML = "⌛ กำลังดึงข้อมูลจาก Blockchain...<br><small>Hash: 0x74a...e82f</small>";
    setTimeout(() => {
        traceDiv.innerHTML = "📍 แหล่งที่มา: ฟาร์มออร์แกนิก จ.เชียงใหม่<br>🚛 ขนส่ง: Cold Chain (4°C)<br>💎 Verified by Blockchain";
    }, 1000);
});