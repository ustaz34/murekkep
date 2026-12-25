import { motor } from './motor.mjs';
const [e, y, m = 0, ç = 0, i0 = 930, n = 24] = process.argv.slice(2);
const a = motor(e).ses(+m, 3 + +m, +ç, 1), b = motor(y).ses(+m, 3 + +m, +ç, 1);
for (let i = +i0; i < +i0 + +n; i++) console.log(i, a[i], b[i]);
