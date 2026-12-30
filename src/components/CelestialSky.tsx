'use client';

import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/context/ThemeContext';

export default function CelestialSky() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { theme } = useTheme();
  const isNight = theme === 'night';

  const isNightRef = useRef(isNight);
  const scrollYRef = useRef(0);

  // Keep refs in sync without re-creating WebGL context
  useEffect(() => {
    isNightRef.current = isNight;
  }, [isNight]);

  useEffect(() => {
    const handleScroll = () => {
      scrollYRef.current = window.scrollY;
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return;

    let animId: number;
    let startTime = performance.now();
    // Start currentNight based on initial isNightRef
    let currentNight = isNightRef.current ? 1.0 : 0.0;
    let disperseProgress = 0.0;

    const vsSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;
      void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;

    // High-fidelity domain-warped volumetric mist & realistic celestial shader
    const fsSource = `
      precision highp float;
      varying vec2 v_uv;
      uniform vec2 u_resolution;
      uniform float u_time;
      uniform float u_scrollY;
      uniform float u_night;       // 0.0 = day, 1.0 = night (smoothly interpolated)
      uniform float u_disperse;    // 0.0 = initial dense mist, 1.0 = dispersed clouds
      uniform vec2 u_sunPos;
      uniform vec2 u_moonPos;

      // Fast, high-quality 2D hash and noise
      float hash(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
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

      // Multi-octave Fractal Brownian Motion
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        vec2 shift = vec2(100.0);
        mat2 rot = mat2(cos(0.55), sin(0.55), -sin(0.55), cos(0.55));
        for (int i = 0; i < 5; ++i) {
          v += a * noise(p);
          p = rot * p * 2.05 + shift;
          a *= 0.5;
        }
        return v;
      }

      // Inigo Quilez Domain Warping for fluid, billowing mist & clouds
      float domainWarpMist(vec2 p, float time) {
        vec2 q = vec2(
          fbm(p + vec2(0.0, 0.0) + vec2(time * 0.04, time * 0.02)),
          fbm(p + vec2(5.2, 1.3) - vec2(time * 0.03, time * 0.015))
        );

        vec2 r = vec2(
          fbm(p + 3.2 * q + vec2(1.7, 9.2) + vec2(time * 0.05, -time * 0.03)),
          fbm(p + 3.2 * q + vec2(8.3, 2.8) + vec2(-time * 0.03, time * 0.04))
        );

        return fbm(p + 3.6 * r);
      }

      // Starfield generator for night mode
      float stars(vec2 uv) {
        vec2 p = uv * 140.0;
        vec2 id = floor(p);
        float h = hash(id);
        if (h > 0.985) {
          vec2 f = fract(p) - 0.5;
          float d = length(f);
          float brightness = smoothstep(0.18, 0.01, d);
          float twinkle = sin(u_time * 2.5 + h * 6.28) * 0.35 + 0.65;
          return brightness * twinkle;
        }
        return 0.0;
      }

      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        float aspect = u_resolution.x / u_resolution.y;
        vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

        // Parallax scroll vertical shift
        p.y += (u_scrollY / u_resolution.y) * 0.45;

        // -------------------------------------------------------------
        // 1. SKY BACKGROUND GRADIENTS (Day vs Night)
        // -------------------------------------------------------------
        // Day sky: deep vibrant cyan-azure zenith to warm atmospheric horizon
        vec3 dayZenith   = vec3(0.02, 0.42, 0.76); // #056BC2
        vec3 dayMid      = vec3(0.18, 0.62, 0.92); // #2E9EEB
        vec3 dayHorizon  = vec3(0.72, 0.88, 0.98); // #B8E0FA
        vec3 daySky = mix(dayHorizon, dayMid, smoothstep(0.0, 0.65, uv.y));
        daySky = mix(daySky, dayZenith, smoothstep(0.45, 1.0, uv.y));

        // Night sky: deep midnight navy-obsidian with celestial blue glow
        vec3 nightZenith = vec3(0.012, 0.03, 0.08); // #030814
        vec3 nightMid    = vec3(0.035, 0.08, 0.18); // #09142E
        vec3 nightHorizon= vec3(0.06, 0.12, 0.24);  // #0F1E3D
        vec3 nightSky = mix(nightHorizon, nightMid, smoothstep(0.0, 0.65, uv.y));
        nightSky = mix(nightSky, nightZenith, smoothstep(0.45, 1.0, uv.y));

        // Blended base sky color
        vec3 skyColor = mix(daySky, nightSky, u_night);

        // Add stars in night mode
        if (u_night > 0.05) {
          float starVal = stars(uv);
          skyColor += vec3(0.85, 0.92, 1.0) * starVal * u_night * (1.0 - smoothstep(0.0, 0.35, 1.0 - uv.y));
        }

        // -------------------------------------------------------------
        // 2. CELESTIAL BODIES (Crisp, Elegant & Non-Blinding Optics)
        // -------------------------------------------------------------
        float horizonY = -0.38; // Bottom horizon line in aspect-corrected coordinates

        // SUN (Compact radiant disc with tight warm golden corona, zero blinding glare)
        vec2 sunCoord = (u_sunPos - 0.5) * vec2(aspect, 1.0);
        float sunDist = length(p - sunCoord);
        float sunDisc = smoothstep(0.046, 0.040, sunDist);
        float sunCorona = exp(-sunDist * 18.0) * 0.35;
        float sunWarmth = exp(-sunDist * 6.5) * 0.12;
        vec3 sunColor = vec3(1.0, 0.92, 0.58) * sunDisc 
                      + vec3(1.0, 0.72, 0.25) * sunCorona 
                      + vec3(0.95, 0.55, 0.15) * sunWarmth;

        // Physical horizon clipping: as Sun dips below horizon, it sinks beneath the earth!
        float sunAboveHorizon = smoothstep(horizonY - 0.06, horizonY + 0.02, sunCoord.y);

        // Sunset twilight golden-orange flush along the lower horizon during transition:
        float sunsetProximity = smoothstep(0.15, horizonY, sunCoord.y) * smoothstep(horizonY - 0.15, horizonY, sunCoord.y);
        vec3 sunsetFlush = vec3(1.0, 0.42, 0.10) * exp(-abs(p.y - horizonY) * 12.0) * sunsetProximity * 0.50;

        skyColor += (sunColor * sunAboveHorizon) + sunsetFlush;

        // MOON (Compact silver sphere with subtle craters and delicate halo)
        vec2 moonCoord = (u_moonPos - 0.5) * vec2(aspect, 1.0);
        float moonDist = length(p - moonCoord);
        float moonDisc = smoothstep(0.042, 0.038, moonDist);
        float moonHalo = exp(-moonDist * 20.0) * 0.28;
        float moonSoft = exp(-moonDist * 7.0) * 0.10;
        // Subtle crater shading
        float craterNoise = fbm((p - moonCoord) * 35.0);
        vec3 moonBody = mix(vec3(0.92, 0.95, 0.99), vec3(0.70, 0.74, 0.82), craterNoise * 0.40);
        vec3 moonColor = moonBody * moonDisc 
                       + vec3(0.70, 0.85, 1.0) * moonHalo 
                       + vec3(0.35, 0.60, 0.90) * moonSoft;

        // Physical horizon clipping for Moon:
        float moonAboveHorizon = smoothstep(horizonY - 0.06, horizonY + 0.02, moonCoord.y);

        // Moonrise twilight silver glow as it crests the horizon:
        float moonriseProximity = smoothstep(0.15, horizonY, moonCoord.y) * smoothstep(horizonY - 0.15, horizonY, moonCoord.y);
        vec3 moonriseFlush = vec3(0.50, 0.72, 1.0) * exp(-abs(p.y - horizonY) * 12.0) * moonriseProximity * 0.35;

        skyColor += (moonColor * moonAboveHorizon) + moonriseFlush;

        // -------------------------------------------------------------
        // 3. FLUID BILLOWING MIST & REALISTIC CLOUD DISPERSAL
        // -------------------------------------------------------------
        // Multi-frequency cloud coordinates with continuous fluid drift
        vec2 cloudP1 = p * 1.45 + vec2(u_time * 0.015, -u_time * 0.006);
        vec2 cloudP2 = p * 2.80 - vec2(u_time * 0.025, u_time * 0.01);
        vec2 cloudP3 = p * 0.75 + vec2(u_time * 0.008, u_time * 0.004);

        // Domain-warped turbulence
        float mist1 = domainWarpMist(cloudP1, u_time);
        float mist2 = fbm(cloudP2 + mist1 * 1.6);
        float baseLayer = fbm(cloudP3);

        // Combined fluid density
        float cloudDensity = mist1 * 0.55 + mist2 * 0.30 + baseLayer * 0.25;

        // Organic radial clearing around the hero headline:
        // As u_disperse animates, the mist naturally swirls and parts in the center,
        // dispersing into billowing fog banks around the upper sky, flanks, and horizon!
        float centerDist = length(p * vec2(1.1, 1.4) + vec2(0.0, 0.05));
        float centerClearing = smoothstep(0.18, 0.75, centerDist);

        // Dispersal progression:
        // At u_disperse = 0, mist blanket; as it reaches 1.0, it disperses into crisp, organic clouds!
        float disperseMask = mix(0.75, centerClearing * 1.15, u_disperse);
        
        // Shape into distinct billowing cumulus clouds with soft, realistic density rolloff
        float cloudShape = smoothstep(0.42, 0.78, cloudDensity * disperseMask);
        cloudShape = pow(cloudShape, 1.35); // Volumetric density curve

        // Cloud illumination and directional light scattering:
        // Clouds facing the Sun or Moon are illuminated with warm/silver light
        vec2 activeLightPos = mix(sunCoord, moonCoord, u_night);
        vec2 lightDir = normalize(activeLightPos - p);
        float lightScatter = max(0.0, dot(vec2(0.0, 1.0), lightDir)) * 0.35 + 0.65;

        // Day cloud color palette:
        // Sun-kissed highlights on top (pure white/warm gold), soft blue-grey ambient on underside
        vec3 dayCloudHighlight = vec3(1.0, 0.99, 0.96);
        vec3 dayCloudShadow    = vec3(0.76, 0.85, 0.94);
        vec3 dayCloudColor     = mix(dayCloudShadow, dayCloudHighlight, lightScatter * (1.0 - uv.y * 0.3));

        // Night cloud color palette:
        // Ethereal silvery moonlit clouds with glowing blue rims
        vec3 nightCloudHighlight = vec3(0.85, 0.92, 1.0);
        vec3 nightCloudShadow    = vec3(0.12, 0.18, 0.30);
        vec3 nightCloudColor     = mix(nightCloudShadow, nightCloudHighlight, lightScatter * 0.8);

        vec3 activeCloudColor = mix(dayCloudColor, nightCloudColor, u_night);

        // Blend clouds seamlessly into the sky using volumetric optical depth
        float cloudAlpha = clamp(cloudShape * 0.92, 0.0, 1.0);
        vec3 finalColor = mix(skyColor, activeCloudColor, cloudAlpha);

        // Soft atmospheric haze along the bottom horizon
        float horizonHaze = smoothstep(0.28, 0.0, uv.y) * 0.25;
        vec3 hazeColor = mix(dayHorizon, nightHorizon, u_night);
        finalColor = mix(finalColor, hazeColor, horizonHaze);

        gl_FragColor = vec4(finalColor, 1.0);
      }
    `;

    function createShader(glContext: WebGLRenderingContext, type: number, source: string) {
      const shader = glContext.createShader(type);
      if (!shader) return null;
      glContext.shaderSource(shader, source);
      glContext.compileShader(shader);
      if (!glContext.getShaderParameter(shader, glContext.COMPILE_STATUS)) {
        console.error('Shader compilation error:', glContext.getShaderInfoLog(shader));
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
      console.error('Program linking error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Quad geometry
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

    // Uniform locations
    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uScrollY = gl.getUniformLocation(program, 'u_scrollY');
    const uNight = gl.getUniformLocation(program, 'u_night');
    const uDisperse = gl.getUniformLocation(program, 'u_disperse');
    const uSunPos = gl.getUniformLocation(program, 'u_sunPos');
    const uMoonPos = gl.getUniformLocation(program, 'u_moonPos');

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const render = (time: number) => {
      const elapsed = (time - startTime) * 0.001;

      // Animate cloud dispersal into the scene over first 2.4 seconds
      if (disperseProgress < 1.0) {
        disperseProgress = Math.min(1.0, elapsed / 2.4);
      }

      // Smooth physics interpolation for day/night transition
      // We read from isNightRef.current so we never re-mount or reset the animation!
      const targetNight = isNightRef.current ? 1.0 : 0.0;
      // Damping step: 0.035 produces a smooth, majestic ~1.4s astronomical transit
      currentNight += (targetNight - currentNight) * 0.035;

      // -------------------------------------------------------------
      // CELESTIAL TRAJECTORY DYNAMICS:
      // In Day (currentNight = 0.0):
      // - Sun is high in the sky (Y = 0.82)
      // - Moon is resting below horizon (Y = -0.25)
      // As Night approaches (currentNight -> 1.0):
      // - Sun sinks down below the horizon (0.82 -> -0.25)
      // - Moon rises up from the horizon into high sky (-0.25 -> 0.82)
      // When shifting back to Day:
      // - Moon sinks down below horizon (0.82 -> -0.25)
      // - Sun rises up from horizon into high sky (-0.25 -> 0.82)
      // -------------------------------------------------------------
      const sunX = 0.80 - currentNight * 0.08;
      const sunY = 0.82 - currentNight * 1.07; // 0.82 in Day -> -0.25 in Night (sinks below horizon!)

      const moonX = 0.72 + currentNight * 0.08;
      const moonY = -0.25 + currentNight * 1.07; // -0.25 in Day -> 0.82 in Night (rises above horizon!)

      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform1f(uScrollY, scrollYRef.current);
      gl.uniform1f(uNight, currentNight);
      gl.uniform1f(uDisperse, disperseProgress);
      gl.uniform2f(uSunPos, sunX, sunY);
      gl.uniform2f(uMoonPos, moonX, moonY);

      gl.drawArrays(gl.TRIANGLES, 0, 6);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []); // Run ONCE on mount; state is smoothly updated via isNightRef!

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none select-none z-0"
      style={{
        width: '100%',
        height: '100%',
      }}
      aria-hidden="true"
    />
  );
}
