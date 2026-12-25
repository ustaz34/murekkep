export const kesir = (x, y) => Math.imul(x >> 16, y) + Math.floor((x & 65535) * y / 65536) | 0;
