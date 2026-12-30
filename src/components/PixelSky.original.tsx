'use client';

import React, { useEffect, useRef } from 'react';

interface PixelSkyProps {
  className?: string;
  pixelSize?: number; // default 22px
  ditherStrength?: number; // default 0.18
  noiseScale?: number; // default 0.003
  speed?: number; // default 0.04
}

export default function PixelSky({
  className = '',
  pixelSize = 22.0,
  ditherStrength = 0.18,
  noiseScale = 0.0035,
  speed = 0.035,
}: PixelSkyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false });
    if (!gl) return;

    // Check prefers-reduced-motion
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animId: number;
    let startTime = performance.now();
    let mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5 };

    const vsSource = `
      attribute vec2 a_position;
      void main() {
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    const fsSource = `
      precision highp float;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform vec2 u_mouse;
      uniform float u_pixelSize;
      uniform float u_ditherStrength;
      uniform float u_noiseScale;

      // 4x4 Bayer Matrix
      float bayer4(vec2 p) {
        int x = int(mod(p.x, 4.0));
        int y = int(mod(p.y, 4.0));
        if (y == 0) {
          if (x == 0) return 0.0;
          if (x == 1) return 8.0;
          if (x == 2) return 2.0;
          if (x == 3) return 10.0;
        } else if (y == 1) {
          if (x == 0) return 12.0;
          if (x == 1) return 4.0;
          if (x == 2) return 14.0;
          if (x == 3) return 6.0;
        } else if (y == 2) {
          if (x == 0) return 3.0;
          if (x == 1) return 11.0;
          if (x == 2) return 1.0;
          if (x == 3) return 9.0;
        } else if (y == 3) {
          if (x == 0) return 15.0;
          if (x == 1) return 7.0;
          if (x == 2) return 13.0;
          if (x == 3) return 5.0;
        }
        return 0.0;
      }

      // Hash and Simplex/Value Noise
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);

        float a = hash(i + vec2(0.0, 0.0));
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));

        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        vec2 shift = vec2(100.0);
        // Rotate to reduce axial bias
        mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.50));
        for (int i = 0; i < 4; ++i) {
          v += a * noise(p);
          p = rot * p * 2.1 + shift;
          a *= 0.48;
        }
        return v;
      }

      void main() {
        // Quantize coordinates into chunky pixels
        vec2 pixelCoord = floor(gl_FragCoord.xy / u_pixelSize);
        vec2 uv = (pixelCoord * u_pixelSize) / u_resolution;
        vec2 aspect = vec2(u_resolution.x / u_resolution.y, 1.0);
        vec2 centeredUv = (uv - 0.5) * aspect;

        // Subtle mouse parallax
        vec2 mouseOffset = (u_mouse - 0.5) * 0.12;

        // Organic cloud positioning:
        // 1. Center white cloud mass behind headline
        float centerDist = length(centeredUv + vec2(0.0, 0.02) - mouseOffset * 0.5);
        float centerBlob = smoothstep(0.48, 0.08, centerDist) * 0.55;

        // 2. Upper-right white cloud blob
        float urDist = length((uv - vec2(0.82, 0.78)) * aspect - mouseOffset);
        float urBlob = smoothstep(0.42, 0.1, urDist) * 0.45;

        // 3. Top-left deep-blue mass (pushes cloud value down)
        float tlDist = length((uv - vec2(0.12, 0.88)) * aspect);
        float tlBlue = smoothstep(0.5, 0.05, tlDist) * 0.45;

        // 4. Blue bands along bottom
        float bottomBlue = smoothstep(0.35, 0.0, uv.y) * 0.35;

        // Animate drifting noise field
        vec2 drift = vec2(u_time * 0.22, u_time * 0.12);
        vec2 noiseP = (uv * aspect + mouseOffset) * 4.2 + drift;
        float n = fbm(noiseP);

        // Second layer of finer detail
        float n2 = fbm(noiseP * 1.8 - drift * 0.5);

        // Combine into raw cloud density
        float density = n * 0.65 + n2 * 0.35;
        density += centerBlob + urBlob - tlBlue - bottomBlue;

        // Bayer dither offset: converts fractional boundaries into ordered dot dithering
        float bayerVal = (bayer4(pixelCoord) / 16.0) - 0.5;
        density += bayerVal * u_ditherStrength;

        // Palette mapping:
        // Azure: #00A8FF -> vec3(0.0, 0.659, 1.0)
        // Light Sky: #7ACBFF -> vec3(0.478, 0.796, 1.0)
        // Pale Sky: #BFE6FF -> vec3(0.749, 0.902, 1.0)
        // White: #FFFFFF -> vec3(1.0, 1.0, 1.0)
        vec3 colAzure     = vec3(0.000, 0.659, 1.000);
        vec3 colLightSky  = vec3(0.478, 0.796, 1.000);
        vec3 colPaleSky   = vec3(0.749, 0.902, 1.000);
        vec3 colWhite     = vec3(1.000, 1.000, 1.000);

        vec3 finalColor;
        if (density < 0.38) {
          finalColor = colAzure;
        } else if (density < 0.56) {
          finalColor = colLightSky;
        } else if (density < 0.72) {
          finalColor = colPaleSky;
        } else {
          finalColor = colWhite;
        }

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `;

    function createShader(glContext: WebGLRenderingContext, type: number, source: string) {
      const shader = glContext.createShader(type);
      if (!shader) return null;
      glContext.shaderSource(shader, source);
      glContext.compileShader(shader);
      if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
        console.error('Shader compile error:', glContext.getShaderInfoLog(shader));
        glContext.deleteShader(shader);
        return null;
      }
      return shader;
    }

    const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Quad buffer
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1.0, -1.0,
         1.0, -1.0,
        -1.0,  1.0,
        -1.0,  1.0,
         1.0, -1.0,
         1.0,  1.0,
      ]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uMouse = gl.getUniformLocation(program, 'u_mouse');
    const uPixelSize = gl.getUniformLocation(program, 'u_pixelSize');
    const uDitherStrength = gl.getUniformLocation(program, 'u_ditherStrength');
    const uNoiseScale = gl.getUniformLocation(program, 'u_noiseScale');

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = e.clientX / window.innerWidth;
      mouse.targetY = 1.0 - (e.clientY / window.innerHeight);
    };
    window.addEventListener('mousemove', handleMouseMove);

    const render = (time: number) => {
      const elapsed = (time - startTime) * 0.001;

      // Smooth mouse interpolation
      mouse.x += (mouse.targetX - mouse.x) * 0.05;
      mouse.y += (mouse.targetY - mouse.y) * 0.05;

      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, prefersReducedMotion ? 10.0 : elapsed * speed);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform1f(uPixelSize, pixelSize * (window.devicePixelRatio > 1 ? 1.5 : 1.0));
      gl.uniform1f(uDitherStrength, ditherStrength);
      gl.uniform1f(uNoiseScale, noiseScale);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!prefersReducedMotion) {
        animId = requestAnimationFrame(render);
      }
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [pixelSize, ditherStrength, noiseScale, speed]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 w-full h-full pointer-events-none select-none ${className}`}
      style={{
        imageRendering: 'pixelated',
      }}
      aria-hidden="true"
    />
  );
}

