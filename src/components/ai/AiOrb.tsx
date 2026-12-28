"use client";

import { useEffect, useRef } from "react";
import styles from "./AiOrb.module.css";

const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

/** A clear glass ball with ember smoke inside: warped noise for the clouds, white gaps, a rim that stays put. */
const FRAGMENT = `
precision highp float;
uniform float r, t, e, g;
float hash(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float smoke(vec3 p){ return .56 * noise(p) + .29 * noise(p * 2.03 + 7.) + .15 * noise(p * 4.1 + 13.); }
void main(){
  vec2 p = (gl_FragCoord.xy * 2. - r) / r * 1.03;
  float d = length(p);
  float alpha = 1. - smoothstep(1. - 3. / r, 1., d);
  if (alpha <= 0.) { gl_FragColor = vec4(0.); return; }
  float z = sqrt(max(0., 1. - d * d));
  // Thinking winds the smoke up around the centre.
  float a = e * 1.1 * (1. - d) + t * .22;
  vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  vec3 s = vec3(q * 1.25, z * .6 + t * .35);
  vec3 w = vec3(smoke(s + 3.1), smoke(s + vec3(8.2, 1.7, t * .2)), t * .12) - .5;
  float cloud = smoke(s * 1.15 + w * (2.1 + .7 * e));
  float wisp = smoke(s * 1.5 - w * 1.8 + 21.);
  vec3 white = vec3(1., .992, .978);
  vec3 c = mix(white, vec3(1., .74, .62), smoothstep(.46, .72, wisp) * .75);
  float body = smoothstep(.4, .6, cloud + .05 * e);
  c = mix(c, vec3(1., .8, .34), body);
  c = mix(c, vec3(.98, .57, .12), smoothstep(.49, .68, cloud));
  float low = dot(p, vec2(-.45, -.7));
  c = mix(c, vec3(.84, .29, .08), smoothstep(.42, .74, wisp * .55 + low * .42 + cloud * .3) * .86);
  float rim = pow(1. - z, 2.2);
  c = mix(c, white, rim * .82);
  c -= vec3(.05, .07, .1) * smoothstep(.93, 1., d);
  c += .42 * smoothstep(.42, 0., length((p - vec2(-.34, .5)) * vec2(1., 1.35)));
  c += (vec3(1., .86, .6) - c * .4) * g * .5 * z;
  gl_FragColor = vec4(clamp(c, 0., 1.) * alpha, alpha);
}`;

export type OrbState = "idle" | "thinking" | "streaming";

/** How hard the smoke moves in each state. */
const ENERGY: Record<OrbState, number> = { idle: 0, streaming: 0.45, thinking: 1 };

function start(canvas: HTMLCanvasElement, state: () => OrbState): (() => void) | undefined {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.uniform1f(gl.getUniformLocation(program, "r"), canvas.width);
  const time = gl.getUniformLocation(program, "t");
  const energy = gl.getUniformLocation(program, "e");
  const glow = gl.getUniformLocation(program, "g");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let last = 0;
  let clock = 4;
  let level = 0;
  let flash = 0;
  let before = state();
  const draw = (now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    const mode = state();
    // Work just finished: one warm flash, then it settles.
    if (mode === "idle" && before !== "idle") flash = 1;
    before = mode;
    flash = Math.max(0, flash - dt * 1.4);
    const breath = mode === "streaming" ? 0.18 + 0.18 * Math.sin(now / 260) : 0;
    // Ease between states so the smoke never jumps.
    level += (ENERGY[mode] - level) * Math.min(1, dt * 3);
    clock += dt * (0.4 + level * 1.9);
    gl.uniform1f(time, clock);
    gl.uniform1f(energy, level);
    gl.uniform1f(glow, Math.max(flash * flash, breath));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    frame = reduce.matches ? 0 : requestAnimationFrame(draw);
  };
  const play = () => {
    cancelAnimationFrame(frame);
    last = 0;
    frame = requestAnimationFrame(draw);
  };
  const seen = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) play();
    else cancelAnimationFrame(frame);
  });
  seen.observe(canvas);
  reduce.addEventListener("change", play);
  return () => {
    cancelAnimationFrame(frame);
    seen.disconnect();
    reduce.removeEventListener("change", play);
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
}

interface AiOrbProps {
  /** Pixels across. */
  size?: number;
  /** thinking winds the smoke up, streaming breathes, and going back to idle flashes once. */
  state?: OrbState;
  /** Plain CSS, no canvas: for repeated avatars, since browsers cap live WebGL contexts. */
  still?: boolean;
  className?: string;
}

/** The APIForge AI companion. Decorative: the control or text beside it carries the meaning. */
export default function AiOrb({ size = 40, state = "idle", still = false, className = "" }: AiOrbProps) {
  const host = useRef<HTMLSpanElement>(null);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (still || !host.current) return;
    // A fresh canvas per mount: a released WebGL context cannot be used again.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
    const stop = start(canvas, () => stateRef.current);
    if (!stop) return; // The CSS sphere underneath stays.
    host.current.append(canvas);
    return () => {
      stop();
      canvas.remove();
    };
  }, [size, still]);

  return (
    <span
      ref={host}
      className={`${styles.orb} ${className}`.trim()}
      style={{ width: size, height: size }}
      data-state={state}
      aria-hidden
    />
  );
}
