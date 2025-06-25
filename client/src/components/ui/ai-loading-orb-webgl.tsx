// AILoadingOrbWebGL.tsx
import { useEffect, useRef } from "react";
import { Renderer, Program, Mesh, Triangle, Vec3 } from "ogl";
import { cn } from '@/lib/utils';

interface AILoadingOrbWebGLProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  hue?: number;
  hoverIntensity?: number;
  rotateOnHover?: boolean;
  forceHoverState?: boolean;
  message?: string;
  className?: string;
  breathing?: boolean;
  glowIntensity?: number;
}

const sizeMap = {
  sm: 'w-16 h-16',
  md: 'w-24 h-24', 
  lg: 'w-32 h-32',
  xl: 'w-48 h-48'
};

export default function AILoadingOrbWebGL({
  size = 'lg',
  hue = 280,
  hoverIntensity = 0.6,
  rotateOnHover = true,
  forceHoverState = true,
  message = 'AI is processing...',
  className,
  breathing = true,
  glowIntensity = 1.0
}: AILoadingOrbWebGLProps) {
  const ctnDom = useRef<HTMLDivElement>(null);

  const vert = /* glsl */ `
    precision highp float;
    attribute vec2 position;
    attribute vec2 uv;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position, 0.0, 1.0);
    }
  `;

  const frag = /* glsl */ `
    precision highp float;

    uniform float iTime;
    uniform vec3 iResolution;
    uniform float hue;
    uniform float hover;
    uniform float rot;
    uniform float hoverIntensity;
    uniform float breathing;
    uniform float glowIntensity;
    varying vec2 vUv;

    const vec3 baseColor1 = vec3(0.611765, 0.262745, 0.996078);
    const vec3 baseColor2 = vec3(0.298039, 0.760784, 0.913725);
    const vec3 baseColor3 = vec3(0.062745, 0.078431, 0.600000);

    // Enhanced noise functions for more organic feel
    vec3 hash33(vec3 p3) {
      p3 = fract(p3 * vec3(0.1031, 0.11369, 0.13787));
      p3 += dot(p3, p3.yxz + 19.19);
      return -1.0 + 2.0 * fract(vec3(
        p3.x + p3.y,
        p3.x + p3.z,
        p3.y + p3.z
      ) * p3.zyx);
    }

    float snoise3(vec3 p) {
      const float K1 = 0.333333333;
      const float K2 = 0.166666667;
      vec3 i = floor(p + (p.x + p.y + p.z) * K1);
      vec3 d0 = p - (i - (i.x + i.y + i.z) * K2);
      vec3 e = step(vec3(0.0), d0 - d0.yzx);
      vec3 i1 = e * (1.0 - e.zxy);
      vec3 i2 = 1.0 - e.zxy * (1.0 - e);
      vec3 d1 = d0 - (i1 - K2);
      vec3 d2 = d0 - (i2 - K1);
      vec3 d3 = d0 - 0.5;
      vec4 h = max(0.6 - vec4(
        dot(d0, d0),
        dot(d1, d1),
        dot(d2, d2),
        dot(d3, d3)
      ), 0.0);
      vec4 n = h * h * h * h * vec4(
        dot(d0, hash33(i)),
        dot(d1, hash33(i + i1)),
        dot(d2, hash33(i + i2)),
        dot(d3, hash33(i + 1.0))
      );
      return dot(vec4(31.316), n);
    }

    vec3 rgb2yiq(vec3 c) {
      float y = dot(c, vec3(0.299, 0.587, 0.114));
      float i = dot(c, vec3(0.596, -0.274, -0.322));
      float q = dot(c, vec3(0.211, -0.523, 0.312));
      return vec3(y, i, q);
    }
    
    vec3 yiq2rgb(vec3 c) {
      float r = c.x + 0.956 * c.y + 0.621 * c.z;
      float g = c.x - 0.272 * c.y - 0.647 * c.z;
      float b = c.x - 1.106 * c.y + 1.703 * c.z;
      return vec3(r, g, b);
    }
    
    vec3 adjustHue(vec3 color, float hueDeg) {
      float hueRad = hueDeg * 3.14159265 / 180.0;
      vec3 yiq = rgb2yiq(color);
      float cosA = cos(hueRad);
      float sinA = sin(hueRad);
      float i = yiq.y * cosA - yiq.z * sinA;
      float q = yiq.y * sinA + yiq.z * cosA;
      yiq.y = i;
      yiq.z = q;
      return yiq2rgb(yiq);
    }

    vec4 draw(vec2 uv) {
      vec3 color1 = adjustHue(baseColor1, hue);
      vec3 color2 = adjustHue(baseColor2, hue);
      vec3 color3 = adjustHue(baseColor3, hue);
      
      float len = length(uv);
      
      // Multiple layers of organic noise for fluidity
      float noise1 = snoise3(vec3(uv * 0.8, iTime * 0.3));
      float noise2 = snoise3(vec3(uv * 1.6, iTime * 0.5)) * 0.5;
      float noise3 = snoise3(vec3(uv * 3.2, iTime * 0.7)) * 0.25;
      
      // Combine noises for organic distortion
      float organicDistortion = (noise1 + noise2 + noise3) * 0.15;
      
      // Create fluid, breathing ring
      float breathingEffect = breathing > 0.5 ? sin(iTime * 0.8) * 0.1 : 0.0;
      float baseRadius = 0.5 + breathingEffect;
      float fluidRadius = baseRadius + organicDistortion;
      
      // Soft, organic ring calculation
      float ringDistance = abs(len - fluidRadius);
      float ringWidth = 0.3 + hover * hoverIntensity * 0.2;
      float ring = 1.0 - smoothstep(0.0, ringWidth, ringDistance);
      
      // Flowing color animation
      float colorFlow = sin(atan(uv.y, uv.x) * 3.0 + iTime * 2.0) * 0.5 + 0.5;
      vec3 flowingColor = mix(color1, color2, colorFlow);
      flowingColor = mix(flowingColor, color3, noise1 * 0.3 + 0.3);
      
      // Enhanced glow effect
      float glow = exp(-ringDistance * 4.0) * (0.5 + hover * hoverIntensity) * glowIntensity;
      
      // Create soft, organic falloff
      float centerGlow = exp(-len * 1.5) * 0.3 * glowIntensity;
      float outerGlow = exp(-max(0.0, len - fluidRadius) * 2.0) * 0.8 * glowIntensity;
      
      // Combine all effects
      vec3 finalColor = flowingColor * (ring + glow + centerGlow + outerGlow);
      
      // Enhance saturation and brightness for more vibrant look
      finalColor = pow(finalColor, vec3(0.8)); // Gamma correction for glow
      finalColor *= 1.4; // Boost brightness
      
      // Soft alpha for organic edges
      float alpha = ring + glow + centerGlow * 0.5;
      alpha = smoothstep(0.0, 1.0, alpha);
      
      return vec4(finalColor, alpha);
    }

    vec4 mainImage(vec2 fragCoord) {
      vec2 center = iResolution.xy * 0.5;
      float size = min(iResolution.x, iResolution.y);
      vec2 uv = (fragCoord - center) / size * 2.0;
      
      // Gentle rotation
      float angle = rot + iTime * 0.2;
      float s = sin(angle);
      float c = cos(angle);
      uv = vec2(c * uv.x - s * uv.y, s * uv.x + c * uv.y);
      
      // Subtle organic distortion
      float distortionAmount = hover * hoverIntensity * 0.05;
      uv.x += distortionAmount * sin(uv.y * 5.0 + iTime * 1.5);
      uv.y += distortionAmount * sin(uv.x * 5.0 + iTime * 1.8);
      
      return draw(uv);
    }

    void main() {
      vec2 fragCoord = vUv * iResolution.xy;
      vec4 col = mainImage(fragCoord);
      gl_FragColor = vec4(col.rgb, col.a);
    }
  `;

  useEffect(() => {
    const container = ctnDom.current;
    if (!container) return;

    // Check for WebGL support
    const canvas = document.createElement('canvas');
    const testContext = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!testContext) {
      console.warn('WebGL not supported, falling back to CSS animation');
      return;
    }

    let renderer: any = null;
    let gl: any = null;
    let geometry: any = null;
    let program: any = null;
    let mesh: any = null;
    let rafId: number | null = null;

    try {
      renderer = new Renderer({ 
        alpha: true, 
        premultipliedAlpha: false, 
        antialias: true,
        powerPreference: "high-performance"
      });
      
      gl = renderer.gl;
      
      if (!gl) {
        throw new Error('Failed to get WebGL context');
      }

      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      container.appendChild(gl.canvas);

      geometry = new Triangle(gl);
      program = new Program(gl, {
        vertex: vert,
        fragment: frag,
        uniforms: {
          iTime: { value: 0 },
          iResolution: {
            value: new Vec3(
              gl.canvas.width,
              gl.canvas.height,
              gl.canvas.width / gl.canvas.height
            ),
          },
          hue: { value: hue },
          hover: { value: 0 },
          rot: { value: 0 },
          hoverIntensity: { value: hoverIntensity },
          breathing: { value: breathing ? 1.0 : 0.0 },
          glowIntensity: { value: glowIntensity },
        },
      });

      mesh = new Mesh(gl, { geometry, program });

      function resize() {
        if (!container || !renderer || !program) return;
        
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const width = container.clientWidth;
        const height = container.clientHeight;
        
        renderer.setSize(width * dpr, height * dpr);
        gl.canvas.style.width = width + "px";
        gl.canvas.style.height = height + "px";
        
        program.uniforms.iResolution.value.set(
          gl.canvas.width,
          gl.canvas.height,
          gl.canvas.width / gl.canvas.height
        );
      }
      
      window.addEventListener("resize", resize);
      resize();

      let targetHover = 0;
      let lastTime = 0;
      let currentRot = 0;
      const rotationSpeed = 0.4;

      const handleMouseMove = (e: MouseEvent) => {
        if (!container) return;
        
        const rect = container.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const width = rect.width;
        const height = rect.height;
        const size = Math.min(width, height);
        const centerX = width / 2;
        const centerY = height / 2;
        const uvX = ((x - centerX) / size) * 2.0;
        const uvY = ((y - centerY) / size) * 2.0;

        if (Math.sqrt(uvX * uvX + uvY * uvY) < 0.8) {
          targetHover = 1;
        } else {
          targetHover = 0;
        }
      };

      const handleMouseLeave = () => {
        targetHover = 0;
      };

      container.addEventListener("mousemove", handleMouseMove);
      container.addEventListener("mouseleave", handleMouseLeave);

      const update = (t: number) => {
        if (!program || !renderer || !mesh) return;
        
        rafId = requestAnimationFrame(update);
        const dt = (t - lastTime) * 0.001;
        lastTime = t;
        
        program.uniforms.iTime.value = t * 0.001;
        program.uniforms.hue.value = hue;
        program.uniforms.hoverIntensity.value = hoverIntensity;
        program.uniforms.breathing.value = breathing ? 1.0 : 0.0;
        program.uniforms.glowIntensity.value = glowIntensity;

        const effectiveHover = forceHoverState ? 1 : targetHover;
        program.uniforms.hover.value += (effectiveHover - program.uniforms.hover.value) * 0.1;

        if (rotateOnHover && effectiveHover > 0.5) {
          currentRot += dt * rotationSpeed;
        }
        program.uniforms.rot.value = currentRot;

        // Correct render call
        renderer.render({ scene: mesh });
      };
      
      rafId = requestAnimationFrame(update);

    } catch (error) {
      console.error('WebGL initialization failed:', error);
      
      // Cleanup on error
      if (gl && container && gl.canvas) {
        try {
          container.removeChild(gl.canvas);
        } catch (e) {
          // Canvas might not be attached yet
        }
      }
    }

    // Store cleanup function references
    const cleanup = {
      resize,
      handleMouseMove, 
      handleMouseLeave
    };

    // Cleanup function
    return () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
      }
      
      if (cleanup.resize) {
        window.removeEventListener("resize", cleanup.resize);
      }
      
      if (container && cleanup.handleMouseMove && cleanup.handleMouseLeave) {
        container.removeEventListener("mousemove", cleanup.handleMouseMove);
        container.removeEventListener("mouseleave", cleanup.handleMouseLeave);
        
        if (gl && gl.canvas && container.contains(gl.canvas)) {
          container.removeChild(gl.canvas);
        }
      }
      
      if (gl) {
        const ext = gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      }
      
      // Clear references
      renderer = null;
      gl = null;
      geometry = null;
      program = null;
      mesh = null;
    };
  }, [hue, hoverIntensity, rotateOnHover, forceHoverState, breathing, glowIntensity]);

  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 p-8", className)}>
      {/* WebGL Shader Orb */}
      <div className={cn("relative", sizeMap[size])}>
        <div ref={ctnDom} className="w-full h-full" />
      </div>

      {/* Loading message */}
      {message && (
        <div className="text-center space-y-2">
          <p className="text-lg font-medium text-foreground animate-pulse">
            {message}
          </p>
          <div className="flex justify-center gap-1">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="w-2 h-2 rounded-full bg-purple-500 animate-bounce"
                style={{
                  animationDelay: `${i * 0.15}s`,
                  animationDuration: '0.6s',
                  filter: `hue-rotate(${hue - 280}deg)`
                }}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}