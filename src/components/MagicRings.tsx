import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, Ref } from "react";
import { useCallback, useEffect, useRef } from "react";

const fragmentShader = `#version 300 es
precision highp float;
out vec4 outputColor;

uniform float uTime, uAttenuation, uLineThickness;
uniform float uBaseRadius, uRadiusStep, uScaleRate;
uniform float uOpacity, uNoiseAmount, uRotation, uRingGap;
uniform float uFadeIn, uFadeOut;
uniform float uMouseInfluence, uHoverAmount, uHoverScale, uParallax, uBurst;
uniform vec2 uResolution, uMouse;
uniform vec3 uColor, uColorTwo;
uniform int uRingCount;

const float HP = 1.5707963;
const float CYCLE = 3.45;

float fade(float t) {
  return t < uFadeIn ? smoothstep(0.0, uFadeIn, t) : 1.0 - smoothstep(uFadeOut, CYCLE - 0.2, t);
}

float ring(vec2 p, float ri, float cut, float t0, float px) {
  float t = mod(uTime + t0, CYCLE);
  float r = ri + t / CYCLE * uScaleRate;
  float d = abs(length(p) - r);
  float a = atan(abs(p.y), abs(p.x)) / HP;
  float th = max(1.0 - a, 0.5) * px * uLineThickness;
  float h = (1.0 - smoothstep(th, th * 1.5, d)) + 1.0;
  float cutArc = cut * a;
  d += cutArc * cutArc * cutArc * r;
  return h * exp(-uAttenuation * d) * fade(t);
}

void main() {
  float px = 1.0 / min(uResolution.x, uResolution.y);
  vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) * px;
  float cr = cos(uRotation), sr = sin(uRotation);
  p = mat2(cr, -sr, sr, cr) * p;
  p -= uMouse * uMouseInfluence;
  float sc = mix(1.0, uHoverScale, uHoverAmount) + uBurst * 0.3;
  p /= sc;
  vec3 c = vec3(0.0);
  float rcf = max(float(uRingCount) - 1.0, 1.0);
  for (int i = 0; i < 10; i++) {
    if (i >= uRingCount) break;
    float fi = float(i);
    vec2 pr = p - fi * uParallax * uMouse;
    vec3 rc = mix(uColor, uColorTwo, fi / rcf);
    c = mix(c, rc, vec3(ring(pr, uBaseRadius + fi * uRadiusStep, pow(uRingGap, fi), i == 0 ? 0.0 : 2.95 * fi, px)));
  }
  c *= 1.0 + uBurst * 2.0;
  float n = fract(sin(dot(gl_FragCoord.xy + uTime * 100.0, vec2(12.9898, 78.233))) * 43758.5453);
  c += (n - 0.5) * uNoiseAmount;
  outputColor = vec4(c, max(c.r, max(c.g, c.b)) * uOpacity);
}
`;

const vertexShader = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

// Match Three.js Color's sRGB-to-linear conversion used by the original shader.
function linearColor(hex: string) {
  return [1, 3, 5].map((offset) => {
    const channel = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel < 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
}

interface MagicRingsProps {
  attenuation?: number;
  baseRadius?: number;
  blur?: number;
  clickBurst?: boolean;
  color?: string;
  colorTwo?: string;
  fadeIn?: number;
  fadeOut?: number;
  followMouse?: boolean;
  hoverScale?: number;
  lineThickness?: number;
  mouseInfluence?: number;
  noiseAmount?: number;
  opacity?: number;
  parallax?: number;
  radiusStep?: number;
  ref?: Ref<HTMLButtonElement>;
  ringCount?: number;
  ringGap?: number;
  rotation?: number;
  scaleRate?: number;
  speed?: number;
}

const MAX_RING_COUNT = 10;
type MagicRingsRuntimeProps = Required<Omit<MagicRingsProps, "ref">>;

const assignRef = <T,>(ref: Ref<T> | undefined, value: T) => {
  if (typeof ref === "function") {
    ref(value);
    return;
  }

  if (ref) {
    ref.current = value;
  }
};

function animateWhileVisible(mount: HTMLElement, draw: FrameRequestCallback) {
  let frame: number | undefined;
  const animate = (time: number) => {
    draw(time);
    frame = requestAnimationFrame(animate);
  };
  const setVisible = (visible: boolean) => {
    if (visible && frame === undefined) {
      frame = requestAnimationFrame(animate);
    } else if (!visible && frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
  };
  const observer =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((entries) => {
          setVisible(entries.at(-1)?.isIntersecting ?? false);
        });
  if (observer) {
    observer.observe(mount);
  } else {
    setVisible(true);
  }
  return () => {
    observer?.disconnect();
    observer?.takeRecords();
    setVisible(false);
  };
}

function MagicRings({
  attenuation = 10,
  baseRadius = 0.35,
  blur = 0,
  clickBurst = false,
  color = "#fc42ff",
  colorTwo = "#42fcff",
  fadeIn = 0.7,
  fadeOut = 0.5,
  followMouse = false,
  hoverScale = 1.2,
  lineThickness = 2,
  mouseInfluence = 0.2,
  noiseAmount = 0.1,
  opacity = 1,
  parallax = 0.05,
  radiusStep = 0.1,
  ref,
  ringCount = 6,
  ringGap = 1.5,
  rotation = 0,
  scaleRate = 0.1,
  speed = 1,
}: MagicRingsProps) {
  const mountRef = useRef<HTMLButtonElement | null>(null);
  const safeRingCount = Math.max(0, Math.min(ringCount, MAX_RING_COUNT));
  const propsRef = useRef<MagicRingsRuntimeProps>({
    attenuation,
    baseRadius,
    blur,
    clickBurst,
    color,
    colorTwo,
    fadeIn,
    fadeOut,
    followMouse,
    hoverScale,
    lineThickness,
    mouseInfluence,
    noiseAmount,
    opacity,
    parallax,
    radiusStep,
    ringCount: safeRingCount,
    ringGap,
    rotation,
    scaleRate,
    speed,
  });
  const burstRef = useRef(0);
  const hoverAmountRef = useRef(0);
  const isHoveredRef = useRef(false);
  const mouseRef = useRef([0, 0]);
  const smoothMouseRef = useRef([0, 0]);
  const setMountNodeRef = useCallback(
    (node: HTMLButtonElement | null) => {
      mountRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );
  const handleMouseEnter = useCallback(() => {
    isHoveredRef.current = true;
  }, []);
  const handleMouseLeave = useCallback(() => {
    isHoveredRef.current = false;
    mouseRef.current[0] = 0;
    mouseRef.current[1] = 0;
  }, []);
  const handleMouseMove = useCallback((event: ReactMouseEvent<HTMLButtonElement>) => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const rect = mount.getBoundingClientRect();
    mouseRef.current[0] = (event.clientX - rect.left) / rect.width - 0.5;
    mouseRef.current[1] = -((event.clientY - rect.top) / rect.height - 0.5);
  }, []);
  const handleClick = useCallback(() => {
    burstRef.current = 1;
  }, []);
  const handleKeyDown = useCallback((event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      burstRef.current = 1;
    }
  }, []);

  useEffect(() => {
    propsRef.current = {
      attenuation,
      baseRadius,
      blur,
      clickBurst,
      color,
      colorTwo,
      fadeIn,
      fadeOut,
      followMouse,
      hoverScale,
      lineThickness,
      mouseInfluence,
      noiseAmount,
      opacity,
      parallax,
      radiusStep,
      ringCount: safeRingCount,
      ringGap,
      rotation,
      scaleRate,
      speed,
    };
  }, [
    attenuation,
    baseRadius,
    blur,
    clickBurst,
    color,
    colorTwo,
    fadeIn,
    fadeOut,
    followMouse,
    hoverScale,
    lineThickness,
    mouseInfluence,
    noiseAmount,
    opacity,
    parallax,
    radiusStep,
    ringGap,
    rotation,
    safeRingCount,
    scaleRate,
    speed,
  ]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) {
      return;
    }

    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { alpha: true });
    if (!gl) {
      return;
    }

    const program = gl.createProgram();
    const buffer = gl.createBuffer();
    if (!program || !buffer) {
      gl.deleteProgram(program);
      gl.deleteBuffer(buffer);
      return;
    }
    const shaders: Array<WebGLShader> = [];
    try {
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertexShader],
        [gl.FRAGMENT_SHADER, fragmentShader],
      ] as const) {
        const shader = gl.createShader(type);
        if (!shader) {
          throw new Error("Unable to create ring shader");
        }
        shaders.push(shader);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(shader) ?? "Unable to compile ring shader");
        }
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "Unable to link ring shader");
      }
    } catch (error) {
      console.error("Unable to initialize ring animation:", error);
      for (const shader of shaders) {
        gl.deleteShader(shader);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const locations = new Map<string, WebGLUniformLocation | null>();
    const uniform = (name: string) => {
      if (!locations.has(name)) {
        locations.set(name, gl.getUniformLocation(program, name));
      }
      return locations.get(name) ?? null;
    };
    const scalar = (name: string, value: number) => gl.uniform1f(uniform(name), value);
    mount.append(canvas);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      canvas.width = Math.max(1, Math.floor(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.floor(mount.clientHeight * dpr));
      canvas.style.inlineSize = `${mount.clientWidth}px`;
      canvas.style.blockSize = `${mount.clientHeight}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniform("uResolution"), canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);

    const stopAnimation = animateWhileVisible(mount, (time) => {
      const props = propsRef.current;

      smoothMouseRef.current[0] += (mouseRef.current[0] - smoothMouseRef.current[0]) * 0.08;
      smoothMouseRef.current[1] += (mouseRef.current[1] - smoothMouseRef.current[1]) * 0.08;
      hoverAmountRef.current += ((isHoveredRef.current ? 1 : 0) - hoverAmountRef.current) * 0.08;
      burstRef.current *= 0.95;

      if (burstRef.current < 0.001) {
        burstRef.current = 0;
      }

      scalar("uAttenuation", props.attenuation);
      scalar("uBaseRadius", props.baseRadius);
      scalar("uBurst", props.clickBurst ? burstRef.current : 0);
      gl.uniform3fv(uniform("uColor"), linearColor(props.color));
      gl.uniform3fv(uniform("uColorTwo"), linearColor(props.colorTwo));
      scalar("uFadeIn", props.fadeIn);
      scalar("uFadeOut", props.fadeOut);
      scalar("uHoverAmount", hoverAmountRef.current);
      scalar("uHoverScale", props.hoverScale);
      scalar("uLineThickness", props.lineThickness);
      gl.uniform2f(uniform("uMouse"), smoothMouseRef.current[0], smoothMouseRef.current[1]);
      scalar("uMouseInfluence", props.followMouse ? props.mouseInfluence : 0);
      scalar("uNoiseAmount", props.noiseAmount);
      scalar("uOpacity", props.opacity);
      scalar("uParallax", props.parallax);
      scalar("uRadiusStep", props.radiusStep);
      gl.uniform1i(uniform("uRingCount"), props.ringCount);
      scalar("uRingGap", props.ringGap);
      scalar("uRotation", (props.rotation * Math.PI) / 180);
      scalar("uScaleRate", props.scaleRate);
      scalar("uTime", time * 0.001 * props.speed);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });

    return () => {
      stopAnimation();
      window.removeEventListener("resize", resize);
      resizeObserver.disconnect();
      canvas.remove();
      for (const shader of shaders) {
        gl.deleteShader(shader);
      }
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <button
      aria-label="Activate ring animation"
      className="h-full w-full appearance-none border-0 bg-transparent p-0"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
      ref={setMountNodeRef}
      style={blur > 0 ? { filter: `blur(${blur}px)` } : undefined}
      tabIndex={clickBurst ? 0 : -1}
      type="button"
    />
  );
}

export default MagicRings;
