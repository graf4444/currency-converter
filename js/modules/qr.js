// ============================================================
// QR CODE GENERATOR
// Dependency-free QR encoder (byte mode, ECC level M, versions 1-10)
// rendered to an inline SVG string.
// ============================================================

/**
 * Builds a QR code SVG for the given text.
 *
 * @param {string} text - Text (URL) to encode, up to ~200 UTF-8 bytes
 * @returns {string} SVG markup
 */
const generateQrSvg = (() => {
    // ECC level M: [ecCodewordsPerBlock, g1Blocks, g1DataCw, g2Blocks, g2DataCw]
    const EC_M = {
        1: [10, 1, 16, 0, 0], 2: [16, 1, 28, 0, 0], 3: [26, 1, 44, 0, 0], 4: [18, 2, 32, 0, 0],
        5: [24, 2, 43, 0, 0], 6: [16, 4, 27, 0, 0], 7: [18, 4, 31, 0, 0], 8: [22, 2, 38, 2, 39],
        9: [22, 3, 36, 2, 37], 10: [26, 4, 43, 1, 44]
    };
    const ALIGN = {
        1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
        7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
    };
    const ECL_M_BITS = 0;

    function gfMul(x, y) {
        let z = 0;
        for (let i = 7; i >= 0; i--) {
            z = (z << 1) ^ ((z >>> 7) * 0x11d);
            z ^= ((y >>> i) & 1) * x;
        }
        return z & 0xff;
    }

    function rsDivisor(degree) {
        const result = new Array(degree).fill(0);
        result[degree - 1] = 1;
        let root = 1;
        for (let i = 0; i < degree; i++) {
            for (let j = 0; j < result.length; j++) {
                result[j] = gfMul(result[j], root);
                if (j + 1 < result.length) result[j] ^= result[j + 1];
            }
            root = gfMul(root, 0x02);
        }
        return result;
    }

    function rsRemainder(data, divisor) {
        const result = new Array(divisor.length).fill(0);
        for (const b of data) {
            const factor = b ^ result.shift();
            result.push(0);
            for (let i = 0; i < result.length; i++) result[i] ^= gfMul(divisor[i], factor);
        }
        return result;
    }

    const getBit = (x, i) => ((x >>> i) & 1) !== 0;

    function encode(text) {
        const bytes = Array.from(new TextEncoder().encode(text));
        let version = 0;
        for (let v = 1; v <= 10; v++) {
            const [, b1, d1, b2, d2] = EC_M[v];
            const capBits = (b1 * d1 + b2 * d2) * 8;
            const countBits = v < 10 ? 8 : 16;
            if (4 + countBits + bytes.length * 8 <= capBits) { version = v; break; }
        }
        if (!version) throw new Error('Text too long');

        const [ecLen, b1, d1, b2, d2] = EC_M[version];
        const dataCw = b1 * d1 + b2 * d2;
        const capBits = dataCw * 8;

        const bits = [];
        const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        push(0b0100, 4);
        push(bytes.length, version < 10 ? 8 : 16);
        bytes.forEach(b => push(b, 8));
        push(0, Math.min(4, capBits - bits.length));
        push(0, (8 - bits.length % 8) % 8);
        for (let pad = 0xec; bits.length < capBits; pad ^= 0xec ^ 0x11) push(pad, 8);

        const data = [];
        for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));

        const blocks = [];
        let k = 0;
        for (let i = 0; i < b1; i++) { blocks.push(data.slice(k, k + d1)); k += d1; }
        for (let i = 0; i < b2; i++) { blocks.push(data.slice(k, k + d2)); k += d2; }
        const divisor = rsDivisor(ecLen);
        const eccs = blocks.map(b => rsRemainder(b, divisor));

        const codewords = [];
        const maxData = Math.max(d1, d2);
        for (let i = 0; i < maxData; i++) blocks.forEach(b => { if (i < b.length) codewords.push(b[i]); });
        for (let i = 0; i < ecLen; i++) eccs.forEach(e => codewords.push(e[i]));

        const size = version * 4 + 17;
        const modules = Array.from({ length: size }, () => new Array(size).fill(false));
        const isFn = Array.from({ length: size }, () => new Array(size).fill(false));
        const setFn = (x, y, dark) => { modules[y][x] = dark; isFn[y][x] = true; };

        for (let i = 0; i < size; i++) { setFn(6, i, i % 2 === 0); setFn(i, 6, i % 2 === 0); }

        const finder = (cx, cy) => {
            for (let dy = -4; dy <= 4; dy++) {
                for (let dx = -4; dx <= 4; dx++) {
                    const x = cx + dx, y = cy + dy;
                    if (x < 0 || x >= size || y < 0 || y >= size) continue;
                    const d = Math.max(Math.abs(dx), Math.abs(dy));
                    setFn(x, y, d !== 2 && d !== 4);
                }
            }
        };
        finder(3, 3); finder(size - 4, 3); finder(3, size - 4);

        const pos = ALIGN[version];
        const last = pos.length - 1;
        for (let i = 0; i < pos.length; i++) {
            for (let j = 0; j < pos.length; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) continue;
                for (let dy = -2; dy <= 2; dy++) {
                    for (let dx = -2; dx <= 2; dx++) {
                        setFn(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
                    }
                }
            }
        }

        const drawFormat = (mask) => {
            const fmt = (ECL_M_BITS << 3) | mask;
            let rem = fmt;
            for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
            const b = ((fmt << 10) | rem) ^ 0x5412;
            for (let i = 0; i <= 5; i++) setFn(8, i, getBit(b, i));
            setFn(8, 7, getBit(b, 6));
            setFn(8, 8, getBit(b, 7));
            setFn(7, 8, getBit(b, 8));
            for (let i = 9; i < 15; i++) setFn(14 - i, 8, getBit(b, i));
            for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, getBit(b, i));
            for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, getBit(b, i));
            setFn(8, size - 8, true);
        };
        drawFormat(0);

        if (version >= 7) {
            let rem = version;
            for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
            const b = (version << 12) | rem;
            for (let i = 0; i < 18; i++) {
                const a = size - 11 + (i % 3), c = Math.floor(i / 3);
                setFn(a, c, getBit(b, i));
                setFn(c, a, getBit(b, i));
            }
        }

        let bi = 0;
        for (let right = size - 1; right >= 1; right -= 2) {
            if (right === 6) right = 5;
            for (let vert = 0; vert < size; vert++) {
                for (let j = 0; j < 2; j++) {
                    const x = right - j;
                    const upward = ((right + 1) & 2) === 0;
                    const y = upward ? size - 1 - vert : vert;
                    if (!isFn[y][x] && bi < codewords.length * 8) {
                        modules[y][x] = getBit(codewords[bi >>> 3], 7 - (bi & 7));
                        bi++;
                    }
                }
            }
        }

        const maskFns = [
            (x, y) => (x + y) % 2 === 0,
            (x, y) => y % 2 === 0,
            (x, y) => x % 3 === 0,
            (x, y) => (x + y) % 3 === 0,
            (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
            (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
            (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0,
            (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
        ];
        const applyMask = (m) => {
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    if (!isFn[y][x] && maskFns[m](x, y)) modules[y][x] = !modules[y][x];
                }
            }
        };

        const penalty = () => {
            let p = 0;
            const lines = [];
            for (let i = 0; i < size; i++) {
                lines.push(modules[i]);
                lines.push(modules.map(row => row[i]));
            }
            const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
            for (const line of lines) {
                let run = 1;
                for (let i = 1; i <= size; i++) {
                    if (i < size && line[i] === line[i - 1]) { run++; continue; }
                    if (run >= 5) p += 3 + run - 5;
                    run = 1;
                }
                for (let i = 0; i + 11 <= size; i++) {
                    const seg = line.slice(i, i + 11).map(Number).join('');
                    if (seg === p1.join('') || seg === p2.join('')) p += 40;
                }
            }
            let dark = 0;
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    if (modules[y][x]) dark++;
                    if (x < size - 1 && y < size - 1) {
                        const c = modules[y][x];
                        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) p += 3;
                    }
                }
            }
            p += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
            return p;
        };

        let bestMask = 0, bestScore = Infinity;
        for (let m = 0; m < 8; m++) {
            applyMask(m);
            drawFormat(m);
            const score = penalty();
            if (score < bestScore) { bestScore = score; bestMask = m; }
            applyMask(m);
        }
        applyMask(bestMask);
        drawFormat(bestMask);

        return { size, modules, version, mask: bestMask };
    }

    function toSvg({ size, modules }) {
        const quiet = 4;
        const dim = size + quiet * 2;
        let d = '';
        for (let y = 0; y < size; y++) {
            for (let x = 0; x < size; x++) {
                if (modules[y][x]) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
            }
        }
        return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges">` +
            `<rect width="${dim}" height="${dim}" fill="#fff"/><path fill="#000" d="${d}"/></svg>\n`;
    }

    return (text) => toSvg(encode(text));
})();
