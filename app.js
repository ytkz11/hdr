class HDRApp {
    constructor() {
        this.processor = null;
        this.currentImage = null;
        this.initElements();
        this.initEventListeners();
    }

    initElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.fileInput = document.getElementById('fileInput');
        this.controls = document.getElementById('controls');
        this.canvasContainer = document.getElementById('canvasContainer');
        this.canvas = document.getElementById('canvas');
        this.downloadBtn = document.getElementById('downloadBtn');
        
        // Control elements
        this.exposureSlider = document.getElementById('exposure');
        this.gammaSlider = document.getElementById('gamma');
        this.saturationSlider = document.getElementById('saturation');
        this.contrastSlider = document.getElementById('contrast');
        
        // Value display elements
        this.exposureValue = document.getElementById('exposureValue');
        this.gammaValue = document.getElementById('gammaValue');
        this.saturationValue = document.getElementById('saturationValue');
        this.contrastValue = document.getElementById('contrastValue');
    }

    initEventListeners() {
        // File upload events
        this.uploadArea.addEventListener('click', () => {
            this.fileInput.click();
        });

        this.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.loadImage(e.target.files[0]);
            }
        });

        // Drag and drop events
        this.uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            this.uploadArea.classList.add('dragover');
        });

        this.uploadArea.addEventListener('dragleave', () => {
            this.uploadArea.classList.remove('dragover');
        });

        this.uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            this.uploadArea.classList.remove('dragover');
            
            if (e.dataTransfer.files.length > 0) {
                this.loadImage(e.dataTransfer.files[0]);
            }
        });

        // Control sliders
        this.exposureSlider.addEventListener('input', () => {
            this.exposureValue.textContent = parseFloat(this.exposureSlider.value).toFixed(1);
            this.updateImage();
        });

        this.gammaSlider.addEventListener('input', () => {
            this.gammaValue.textContent = parseFloat(this.gammaSlider.value).toFixed(1);
            this.updateImage();
        });

        this.saturationSlider.addEventListener('input', () => {
            this.saturationValue.textContent = parseFloat(this.saturationSlider.value).toFixed(1);
            this.updateImage();
        });

        this.contrastSlider.addEventListener('input', () => {
            this.contrastValue.textContent = parseFloat(this.contrastSlider.value).toFixed(1);
            this.updateImage();
        });

        // Download button
        this.downloadBtn.addEventListener('click', () => {
            this.downloadImage();
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) {
                switch (e.key) {
                    case 'o':
                        e.preventDefault();
                        this.fileInput.click();
                        break;
                    case 's':
                        e.preventDefault();
                        if (this.currentImage) {
                            this.downloadImage();
                        }
                        break;
                    case 'r':
                        e.preventDefault();
                        this.resetControls();
                        break;
                }
            }
        });
    }

    loadImage(file) {
        if (!file.type.startsWith('image/')) {
            this.showError('请选择有效的图片文件');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                this.currentImage = img;
                this.initProcessor();
                this.showControls();
                this.updateImage();
            };
            img.onerror = () => {
                this.showError('图片加载失败');
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
    }

    initProcessor() {
        try {
            if (this.processor) {
                this.processor.destroy();
            }
            this.processor = new HDRProcessor(this.canvas);
            this.processor.loadImage(this.currentImage);
        } catch (error) {
            console.error('WebGL initialization failed:', error);
            this.showError('您的浏览器不支持 WebGL，无法使用 HDR 处理功能');
        }
    }

    showControls() {
        this.controls.style.display = 'block';
        this.canvasContainer.style.display = 'block';
        this.downloadBtn.style.display = 'block';
        
        // Hide upload area
        this.uploadArea.style.display = 'none';
    }

    updateImage() {
        if (!this.processor || !this.currentImage) {
            return;
        }

        const exposure = parseFloat(this.exposureSlider.value);
        const gamma = parseFloat(this.gammaSlider.value);
        const saturation = parseFloat(this.saturationSlider.value);
        const contrast = parseFloat(this.contrastSlider.value);

        this.processor.process(exposure, gamma, saturation, contrast);
    }

    resetControls() {
        this.exposureSlider.value = 0;
        this.gammaSlider.value = 2.2;
        this.saturationSlider.value = 1;
        this.contrastSlider.value = 1;
        
        this.exposureValue.textContent = '0.0';
        this.gammaValue.textContent = '2.2';
        this.saturationValue.textContent = '1.0';
        this.contrastValue.textContent = '1.0';
        
        this.updateImage();
    }

    downloadImage() {
        if (!this.canvas) {
            return;
        }

        // Create a temporary canvas to flip the image back
        const tempCanvas = document.createElement('canvas');
        const tempCtx = tempCanvas.getContext('2d');
        
        tempCanvas.width = this.canvas.width;
        tempCanvas.height = this.canvas.height;
        
        // Draw the WebGL canvas to the temporary canvas
        tempCtx.drawImage(this.canvas, 0, 0);
        
        // Create download link
        tempCanvas.toBlob((blob) => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `hdr-processed-${Date.now()}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 'image/png');
    }

    showError(message) {
        // Create error notification
        const errorDiv = document.createElement('div');
        errorDiv.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #ff4757;
            color: white;
            padding: 15px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(255, 71, 87, 0.3);
            z-index: 1000;
            font-weight: 600;
            max-width: 300px;
        `;
        errorDiv.textContent = message;
        
        document.body.appendChild(errorDiv);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            if (errorDiv.parentNode) {
                errorDiv.parentNode.removeChild(errorDiv);
            }
        }, 3000);
    }

    // Add method to reset the app
    reset() {
        this.uploadArea.style.display = 'block';
        this.controls.style.display = 'none';
        this.canvasContainer.style.display = 'none';
        this.downloadBtn.style.display = 'none';
        
        this.fileInput.value = '';
        this.currentImage = null;
        
        if (this.processor) {
            this.processor.destroy();
            this.processor = null;
        }
        
        this.resetControls();
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const app = new HDRApp();
    
    // Add reset button functionality
    const resetBtn = document.createElement('button');
    resetBtn.textContent = '重新选择图片';
    resetBtn.style.cssText = `
        background: #6c757d;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 25px;
        font-size: 0.9rem;
        cursor: pointer;
        margin-right: 15px;
        transition: all 0.3s ease;
    `;
    resetBtn.addEventListener('click', () => {
        app.reset();
    });
    resetBtn.addEventListener('mouseenter', () => {
        resetBtn.style.background = '#5a6268';
    });
    resetBtn.addEventListener('mouseleave', () => {
        resetBtn.style.background = '#6c757d';
    });
    
    // Insert reset button before download button
    const downloadBtn = document.getElementById('downloadBtn');
    downloadBtn.parentNode.insertBefore(resetBtn, downloadBtn);
    
    // Add keyboard shortcuts info
    const shortcutsInfo = document.createElement('div');
    shortcutsInfo.style.cssText = `
        margin-top: 20px;
        padding: 15px;
        background: #f8f9fa;
        border-radius: 8px;
        font-size: 0.85rem;
        color: #6c757d;
        text-align: center;
    `;
    shortcutsInfo.innerHTML = `
        <strong>快捷键：</strong>
        Ctrl+O 打开图片 |
        Ctrl+S 保存图片 |
        Ctrl+R 重置参数
    `;
    
    document.querySelector('.main-content').appendChild(shortcutsInfo);
    
    // Make app globally accessible for debugging
    window.hdrApp = app;
});

// Add some utility functions
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Performance monitoring
if (typeof performance !== 'undefined') {
    const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
            if (entry.entryType === 'measure') {
                console.log(`${entry.name}: ${entry.duration.toFixed(2)}ms`);
            }
        }
    });
    observer.observe({ entryTypes: ['measure'] });
}