/* How each model of this folder becomes a picture (see the top of view.js for what a look is).
   The colours are those of the page (../../../outreach.css), lighter or darker. */

/* Waves: a bright front, coral and cream, and behind it the tired cells, violet. */
export const WAVES = {
  relief: 2.2,
  sharpness: 0.75,
  shader: `
vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint) {
  float front = smoothstep(0.12, 0.75, value.r);
  float tired = smoothstep(0.02, 0.75, value.g);
  vec3 wake = mix(vec3(0.0, 0.16, 0.34), vec3(0.56, 0.35, 0.66), tired);
  vec3 crest = mix(vec3(0.996, 0.56, 0.5), vec3(1.0, 0.93, 0.82), smoothstep(0.25, 0.0, value.g));
  vec3 skin = mix(wake, crest, front);
  skin *= 0.55 + 0.6 * max(dot(normal, toLamp), 0.0);
  skin += vec3(1.0, 0.95, 0.88) * 0.3 * pow(glint, 60.0) * front;
  float alpha = max(0.96 * front, 0.85 * smoothstep(0.0, 0.35, value.g));
  return vec4(skin * alpha, alpha);
}`,
  plain(fired, tired) {
    const alpha = Math.min(1, Math.max(fired, 1.6 * tired));
    return [0.35 + 0.65 * fired, 0.3 + 0.35 * fired, 0.55, alpha];
  },
};

/* A snow crystal: from blue to white as the ice thickens, with the light of the lamp on its ridges.
   The ice of the model thickens without end: it is seen on a scale that grows ever more slowly. */
export const FLAKE = {
  seen: 'v < 1.0 ? 0.4 * v : 0.8 + 0.3 * log(v)',
  relief: 2.4,
  sharpness: 1.4,
  shader: `
vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint) {
  float ice = smoothstep(0.5, 0.72, value.r);
  float thick = clamp((value.r - 0.78) * 1.7, 0.0, 1.0);
  float lit = max(dot(normal, toLamp), 0.0);
  vec3 skin = mix(vec3(0.36, 0.64, 0.9), vec3(0.94, 0.98, 1.0), thick);
  skin *= 0.42 + 0.72 * lit;
  // a slope that leans one way is a little pinker, the other way a little greener, as in ice
  skin += 0.1 * vec3(normal.x, -0.4 * normal.x + 0.3 * normal.y, -normal.y);
  skin += vec3(0.6) * pow(glint, 80.0) * (0.3 + 0.7 * thick);
  return vec4(clamp(skin, 0.0, 1.0) * ice, ice);
}`,
  plain(water) {
    const thick = Math.min(1, Math.max(0, (water - 1) * 0.6));
    return [0.5 + 0.45 * thick, 0.72 + 0.25 * thick, 0.95, water >= 1 ? 1 : 0];
  },
};

/* A slime mould: wet, yellow, brighter where the tube is thicker. */
export const MOULD = {
  relief: 1.5,
  sharpness: 0.7,
  shader: `
vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint) {
  float there = smoothstep(0.14, 0.5, value.r);
  float thick = smoothstep(0.3, 2.0, value.r);
  vec3 skin = mix(vec3(0.72, 0.5, 0.12), vec3(0.98, 0.87, 0.4), thick);
  skin *= 0.5 + 0.66 * max(dot(normal, toLamp), 0.0);
  skin += vec3(1.0, 0.97, 0.8) * 0.4 * pow(glint, 50.0) * there;
  float glow = 0.3 * smoothstep(0.0, 0.3, value.r);
  float alpha = max(there, glow);
  return vec4(mix(vec3(0.45, 0.36, 0.1), skin, there) * alpha, alpha);
}`,
  plain(trail) {
    const there = Math.min(1, Math.max(0, (trail - 0.1) * 2));
    return [0.93, 0.79, 0.3, there];
  },
};

/* An electric spark: white where it is, with a lilac glow around it; the cells beside it that have
   the most tickets to join it glow coral. */
export const LIGHTNING = {
  relief: 0.6,
  sharpness: 1.25,
  shader: `
vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint) {
  float core = smoothstep(0.36, 0.58, value.r);
  float glow = smoothstep(0.03, 0.36, value.r);
  float lot = smoothstep(0.02, 0.3, value.g) * (1.0 - core);
  vec3 skin = mix(vec3(0.88, 0.69, 0.93), vec3(1.0, 0.98, 1.0), core);
  skin = mix(skin, vec3(0.996, 0.6, 0.52), lot);
  float alpha = max(max(core, 0.6 * glow), 0.95 * lot);
  return vec4(skin * alpha, alpha);
}`,
  plain(spark, tickets) {
    return spark > 0 ? [1, 0.97, 1, 1] : [0.996, 0.6, 0.52, Math.min(1, tickets)];
  },
};

/* A sea shell: cream, with the pigment dark brown where the activator is above 0.5, as in
   Meinhardt's program (see shell.js); glossy, with the light of the lamp. The edge, where the shell
   grows, glows coral. */
export const SHELL = {
  relief: 0.8,
  sharpness: 1.6,
  shader: `
vec4 colour(vec2 value, float edge, vec3 normal, vec3 toLamp, float glint) {
  float shell = smoothstep(0.3, 0.7, value.g);
  float rim = smoothstep(1.2, 1.8, value.g);
  float pigment = smoothstep(0.38, 0.62, value.r);
  vec3 skin = mix(vec3(0.95, 0.88, 0.76), vec3(0.3, 0.12, 0.1), pigment);
  skin *= 0.7 + 0.4 * max(dot(normal, toLamp), 0.0);
  skin += vec3(1.0, 0.97, 0.9) * 0.35 * pow(glint, 40.0);
  skin = mix(skin, vec3(0.996, 0.67, 0.62), 0.55 * rim);
  return vec4(clamp(skin, 0.0, 1.0) * shell, shell);
}`,
  plain(lit, grown) {
    const pigment = lit > 0.5 ? 1 : 0;
    const rim = grown > 1.5 ? 1 : 0;
    return [0.95 - 0.65 * pigment + 0.05 * rim, 0.88 - 0.76 * pigment - 0.2 * rim, 0.76 - 0.66 * pigment - 0.14 * rim, grown > 0.5 ? 1 : 0];
  },
};
