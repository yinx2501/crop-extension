(function() {
    if (document.getElementById('crop-overlay')) return;

    const overlay = document.createElement('div');
    overlay.id = 'crop-overlay';
    const selection = document.createElement('div');
    selection.id = 'crop-selection';
    overlay.appendChild(selection);
    document.body.appendChild(overlay);

    let startX, startY;

    overlay.addEventListener('mousedown', e => {
        startX = e.clientX;
        startY = e.clientY;
        selection.style.display = 'block';
        selection.style.left = `${startX}px`;
        selection.style.top = `${startY}px`;
        selection.style.width = '0px';
        selection.style.height = '0px';
    });

    overlay.addEventListener('mousemove', e => {
        if (e.buttons !== 1) return;
        const width = e.clientX - startX;
        const height = e.clientY - startY;
        
        selection.style.width = `${Math.abs(width)}px`;
        selection.style.height = `${Math.abs(height)}px`;
        selection.style.left = `${Math.min(e.clientX, startX)}px`;
        selection.style.top = `${Math.min(e.clientY, startY)}px`;
    });

    overlay.addEventListener('mouseup', async () => {
        const rect = selection.getBoundingClientRect();
        
        // BƯỚC QUAN TRỌNG: Ẩn overlay ngay lập tức để không bị dính vào ảnh chụp
        overlay.style.display = 'none';

        if (rect.width < 5 || rect.height < 5) {
            overlay.remove();
            return;
        }

        // Chờ một chút để trình duyệt kịp ẩn overlay trước khi chụp
        setTimeout(() => {
            chrome.runtime.sendMessage({ action: "capture" }, (response) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const dpr = window.devicePixelRatio || 1;
                    
                    canvas.width = rect.width;
                    canvas.height = rect.height;
                    const ctx = canvas.getContext('2d');

                    // Vẽ ảnh gốc lên canvas, loại bỏ hoàn toàn các lớp phủ
                    ctx.drawImage(
                        img,
                        rect.left * dpr, rect.top * dpr, rect.width * dpr, rect.height * dpr,
                        0, 0, rect.width, rect.height
                    );

                    canvas.toBlob(blob => {
                        const item = new ClipboardItem({ "image/png": blob });
                        navigator.clipboard.write([item]).then(() => {
                            showToast("Đã sao chép vào Clipboard!");
                        });
                        overlay.remove();
                    }, "image/png");
                };
                img.src = response.dataUrl;
            });
        }, 50); 
    });

    // Hàm tạo thông báo nhỏ thay cho alert
    function showToast(message) {
        const toast = document.createElement('div');
        toast.innerText = message;
        toast.style.cssText = `
            position: fixed; bottom: 20px; right: 20px;
            background: #333; color: white; padding: 10px 20px;
            border-radius: 5px; z-index: 1000000; font-family: sans-serif;
            transition: opacity 0.5s;
        `;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 500);
        }, 2000);
    }
})();