class HDRProcessor {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = canvas.getContext('webgl', { preserveDrawingBuffer: true }) || 
                  canvas.getContext('experimental-webgl', { preserveDrawingBuffer: true });
        
        if (!this.gl) {
            throw new Error('WebGL not supported');
        }

        this.program = null;
        this.texture = null;
        this.frameBuffer = null;
        this.tempTexture = null;
        
        this.initShaders();
        this.initBuffers();
    }

    initShaders() {
        const vertexShaderSource = `
            attribute vec2 a_position;
            attribute vec2 a_texCoord;
            varying vec2 v_texCoord;
            
            void main() {
                gl_Position = vec4(a_position, 0.0, 1.0);
                v_texCoord = a_texCoord;
            }
        `;

        const fragmentShaderSource = `
            precision mediump float;
            
            uniform sampler2D u_image;
            uniform float u_exposure;
            uniform float u_gamma;
            uniform float u_saturation;
            uniform float u_contrast;
            
            varying vec2 v_texCoord;
            
            vec3 rgb2hsv(vec3 c) {
                vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
                vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
                vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
                
                float d = q.x - min(q.w, q.y);
                float e = 1.0e-10;
                return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
            }
            
            vec3 hsv2rgb(vec3 c) {
                vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
                vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
                return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
            }
            
            // Reinhard tone mapping
            vec3 reinhardToneMapping(vec3 color) {
                return color / (color + vec3(1.0));
            }
            
            // ACES tone mapping
            vec3 acesToneMapping(vec3 color) {
                const float a = 2.51;
                const float b = 0.03;
                const float c = 2.43;
                const float d = 0.59;
                const float e = 0.14;
                return clamp((color * (a * color + b)) / (color * (c * color + d) + e), 0.0, 1.0);
            }
            
            void main() {
                vec4 color = texture2D(u_image, v_texCoord);
                
                // Apply exposure
                color.rgb *= pow(2.0, u_exposure);
                
                // Apply contrast
                color.rgb = (color.rgb - 0.5) * u_contrast + 0.5;
                
                // Apply saturation
                if (u_saturation != 1.0) {
                    vec3 hsv = rgb2hsv(color.rgb);
                    hsv.y *= u_saturation;
                    color.rgb = hsv2rgb(hsv);
                }
                
                // Tone mapping for HDR effect
                color.rgb = acesToneMapping(color.rgb);
                
                // Apply gamma correction
                color.rgb = pow(color.rgb, vec3(1.0 / u_gamma));
                
                gl_FragColor = vec4(color.rgb, color.a);
            }
        `;

        const vertexShader = this.createShader(this.gl.VERTEX_SHADER, vertexShaderSource);
        const fragmentShader = this.createShader(this.gl.FRAGMENT_SHADER, fragmentShaderSource);
        
        this.program = this.createProgram(vertexShader, fragmentShader);
        
        // Get attribute and uniform locations
        this.positionLocation = this.gl.getAttribLocation(this.program, 'a_position');
        this.texCoordLocation = this.gl.getAttribLocation(this.program, 'a_texCoord');
        this.imageLocation = this.gl.getUniformLocation(this.program, 'u_image');
        this.exposureLocation = this.gl.getUniformLocation(this.program, 'u_exposure');
        this.gammaLocation = this.gl.getUniformLocation(this.program, 'u_gamma');
        this.saturationLocation = this.gl.getUniformLocation(this.program, 'u_saturation');
        this.contrastLocation = this.gl.getUniformLocation(this.program, 'u_contrast');
    }

    createShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            console.error('Shader compilation error:', this.gl.getShaderInfoLog(shader));
            this.gl.deleteShader(shader);
            return null;
        }
        
        return shader;
    }

    createProgram(vertexShader, fragmentShader) {
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);
        
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            console.error('Program linking error:', this.gl.getProgramInfoLog(program));
            this.gl.deleteProgram(program);
            return null;
        }
        
        return program;
    }

    initBuffers() {
        // Create position buffer
        this.positionBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
        const positions = [
            -1, -1,
             1, -1,
            -1,  1,
            -1,  1,
             1, -1,
             1,  1,
        ];
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(positions), this.gl.STATIC_DRAW);
        
        // Create texture coordinate buffer
        this.texCoordBuffer = this.gl.createBuffer();
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.texCoordBuffer);
        const texCoords = [
            0, 1,
            1, 1,
            0, 0,
            0, 0,
            1, 1,
            1, 0,
        ];
        this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(texCoords), this.gl.STATIC_DRAW);
    }

    loadImage(image) {
        // Set canvas size to match image
        this.canvas.width = image.width;
        this.canvas.height = image.height;
        this.gl.viewport(0, 0, image.width, image.height);
        
        // Create texture
        if (this.texture) {
            this.gl.deleteTexture(this.texture);
        }
        
        this.texture = this.gl.createTexture();
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        
        // Set texture parameters
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_S, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_WRAP_T, this.gl.CLAMP_TO_EDGE);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MIN_FILTER, this.gl.LINEAR);
        this.gl.texParameteri(this.gl.TEXTURE_2D, this.gl.TEXTURE_MAG_FILTER, this.gl.LINEAR);
        
        // Upload image data
        this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, image);
    }

    process(exposure = 0, gamma = 2.2, saturation = 1, contrast = 1) {
        if (!this.texture) {
            console.error('No image loaded');
            return;
        }
        
        // Use shader program
        this.gl.useProgram(this.program);
        
        // Bind position buffer
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.positionBuffer);
        this.gl.enableVertexAttribArray(this.positionLocation);
        this.gl.vertexAttribPointer(this.positionLocation, 2, this.gl.FLOAT, false, 0, 0);
        
        // Bind texture coordinate buffer
        this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.texCoordBuffer);
        this.gl.enableVertexAttribArray(this.texCoordLocation);
        this.gl.vertexAttribPointer(this.texCoordLocation, 2, this.gl.FLOAT, false, 0, 0);
        
        // Bind texture
        this.gl.activeTexture(this.gl.TEXTURE0);
        this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
        this.gl.uniform1i(this.imageLocation, 0);
        
        // Set uniforms
        this.gl.uniform1f(this.exposureLocation, exposure);
        this.gl.uniform1f(this.gammaLocation, gamma);
        this.gl.uniform1f(this.saturationLocation, saturation);
        this.gl.uniform1f(this.contrastLocation, contrast);
        
        // Clear and draw
        this.gl.clearColor(0, 0, 0, 0);
        this.gl.clear(this.gl.COLOR_BUFFER_BIT);
        this.gl.drawArrays(this.gl.TRIANGLES, 0, 6);
    }

    getImageData() {
        const pixels = new Uint8Array(this.canvas.width * this.canvas.height * 4);
        this.gl.readPixels(0, 0, this.canvas.width, this.canvas.height, this.gl.RGBA, this.gl.UNSIGNED_BYTE, pixels);
        return pixels;
    }

    // Create a downloadable canvas with the processed image
    createDownloadCanvas() {
        const downloadCanvas = document.createElement('canvas');
        downloadCanvas.width = this.canvas.width;
        downloadCanvas.height = this.canvas.height;
        const ctx = downloadCanvas.getContext('2d');
        
        // Get the image data from WebGL canvas
        const imageData = ctx.createImageData(this.canvas.width, this.canvas.height);
        const pixels = this.getImageData();
        
        // WebGL reads pixels from bottom-left, but canvas expects top-left
        // So we need to flip the image vertically
        for (let y = 0; y < this.canvas.height; y++) {
            for (let x = 0; x < this.canvas.width; x++) {
                const srcIndex = ((this.canvas.height - 1 - y) * this.canvas.width + x) * 4;
                const dstIndex = (y * this.canvas.width + x) * 4;
                
                imageData.data[dstIndex] = pixels[srcIndex];     // R
                imageData.data[dstIndex + 1] = pixels[srcIndex + 1]; // G
                imageData.data[dstIndex + 2] = pixels[srcIndex + 2]; // B
                imageData.data[dstIndex + 3] = pixels[srcIndex + 3]; // A
            }
        }
        
        ctx.putImageData(imageData, 0, 0);
        return downloadCanvas;
    }

    destroy() {
        if (this.texture) {
            this.gl.deleteTexture(this.texture);
        }
        if (this.positionBuffer) {
            this.gl.deleteBuffer(this.positionBuffer);
        }
        if (this.texCoordBuffer) {
            this.gl.deleteBuffer(this.texCoordBuffer);
        }
        if (this.program) {
            this.gl.deleteProgram(this.program);
        }
    }
}