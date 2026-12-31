/* Compact zero-dependency QR Code canvas renderer (Byte mode, ECC Level L, Versions 1-10) */
const MiniQR = (() => {
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  for (let i = 0, x = 1; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    let p = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(p.length + 1).fill(0);
      for (let j = 0; j < p.length; j++) {
        next[j] ^= p[j];
        next[j + 1] ^= gfMul(p[j], EXP[i]);
      }
      p = next;
    }
    return p;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  // Version specs for ECC L: [version, totalCodewords, ecPerBlock, blocksG1, dataG1, blocksG2, dataG2, alignPos[]]
  const SPECS = [
    [1, 26, 7, 1, 19, 0, 0, []],
    [2, 44, 10, 1, 34, 0, 0, [6, 18]],
    [3, 70, 15, 1, 55, 0, 0, [6, 22]],
    [4, 100, 20, 1, 80, 0, 0, [6, 26]],
    [5, 134, 26, 1, 108, 0, 0, [6, 30]],
    [6, 172, 18, 2, 68, 0, 0, [6, 34]],
    [7, 196, 20, 2, 78, 0, 0, [6, 22, 38]],
    [8, 242, 24, 2, 97, 0, 0, [6, 24, 42]],
    [9, 292, 30, 2, 116, 0, 0, [6, 26, 46]],
    [10, 346, 18, 2, 68, 2, 69, [6, 28, 50]],
    [11, 404, 20, 4, 81, 0, 0, [6, 30, 54]],
    [12, 466, 24, 2, 92, 2, 93, [6, 32, 58]],
    [13, 532, 26, 4, 107, 0, 0, [6, 34, 62]],
    [14, 581, 30, 3, 115, 1, 116, [6, 26, 46, 66]],
    [15, 655, 22, 5, 87, 1, 88, [6, 26, 48, 70]],
    [16, 733, 24, 5, 98, 1, 99, [6, 26, 50, 74]],
    [17, 815, 28, 1, 107, 5, 108, [6, 30, 54, 78]],
    [18, 901, 30, 5, 120, 1, 121, [6, 30, 56, 82]],
  ];

  // Format info for ECC L (01), mask 0..7 (pre-XORed with 101010000010010)
  const FORMAT_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];
  // Version info for versions 7..18
  const VER_INFO = {
    7: 0x07c94, 8: 0x085bc, 9: 0x09a99, 10: 0x0a4d3, 11: 0x0bbf6, 12: 0x0c762,
    13: 0x0d847, 14: 0x0e60d, 15: 0x0f928, 16: 0x10b78, 17: 0x1145d, 18: 0x12a17
  };

  function makeMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let spec = null;
    for (const s of SPECS) {
      const cap = s[3] * s[4] + s[5] * s[6];
      const hdrBytes = s[0] < 10 ? 2 : 3;
      if (bytes.length + hdrBytes <= cap) { spec = s; break; }
    }
    if (!spec) return null;

    const [ver, , ecLen, b1, d1, b2, d2, aligns] = spec;
    const dataCap = b1 * d1 + b2 * d2;
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4); // byte mode
    pushBits(bytes.length, ver < 10 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);
    const maxBits = dataCap * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    const cw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let v = 0;
      for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
      cw.push(v);
    }
    let pad = 0;
    while (cw.length < dataCap) cw.push(pad++ % 2 === 0 ? 0xec : 0x11);

    // Split blocks & compute RS EC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < b1; i++) {
      const blk = cw.slice(offset, offset + d1);
      offset += d1;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }
    for (let i = 0; i < b2; i++) {
      const blk = cw.slice(offset, offset + d2);
      offset += d2;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, ecLen));
    }

    const finalBytes = [];
    const maxD = Math.max(d1, d2);
    for (let i = 0; i < maxD; i++) {
      for (const blk of dataBlocks) if (i < blk.length) finalBytes.push(blk[i]);
    }
    for (let i = 0; i < ecLen; i++) {
      for (const blk of ecBlocks) finalBytes.push(blk[i]);
    }

    const size = ver * 4 + 17;
    const grid = Array.from({ length: size }, () => new Int8Array(size));
    const func = Array.from({ length: size }, () => new Uint8Array(size));

    const setF = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        grid[r][c] = v ? 1 : 0;
        func[r][c] = 1;
      }
    };

    const finder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const on = (dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6) &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setF(r, c, on ? 1 : 0);
        }
      }
    };
    finder(0, 0);
    finder(0, size - 7);
    finder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      setF(6, i, i % 2 === 0 ? 1 : 0);
      setF(i, 6, i % 2 === 0 ? 1 : 0);
    }

    for (const ar of aligns) {
      for (const ac of aligns) {
        if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            const on = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0);
            setF(ar + dr, ac + dc, on ? 1 : 0);
          }
        }
      }
    }

    // Reserve format & version areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) { setF(8, i, 0); setF(i, 8, 0); }
    }
    for (let i = 0; i < 8; i++) {
      setF(8, size - 1 - i, 0);
      setF(size - 1 - i, 8, 0);
    }
    setF(size - 8, 8, 1); // dark module

    if (ver >= 7) {
      const vi = VER_INFO[ver];
      for (let i = 0; i < 18; i++) {
        const bit = (vi >> i) & 1;
        const a = Math.floor(i / 3), b = size - 11 + (i % 3);
        setF(a, b, bit);
        setF(b, a, bit);
      }
    }

    // Place data bits with mask 0 ((r + c) % 2 === 0)
    const maskId = 0;
    let bitIdx = 0;
    const totalBits = finalBytes.length * 8;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upward = (((right + 1) & 2) === 0);
      for (let i = 0; i < size; i++) {
        const r = upward ? size - 1 - i : i;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (func[r][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (finalBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          if ((r + c) % 2 === 0) bit ^= 1;
          grid[r][c] = bit;
        }
      }
    }

    // Write format info
    const fmt = FORMAT_L[maskId];
    for (let i = 0; i <= 5; i++) setF(8, i, (fmt >> (14 - i)) & 1);
    setF(8, 7, (fmt >> 8) & 1);
    setF(8, 8, (fmt >> 7) & 1);
    setF(7, 8, (fmt >> 6) & 1);
    for (let i = 9; i < 15; i++) setF(14 - i, 8, (fmt >> (14 - i)) & 1);
    for (let i = 0; i < 8; i++) setF(8, size - 1 - i, (fmt >> i) & 1);
    for (let i = 0; i < 7; i++) setF(size - 7 + i, 8, (fmt >> (14 - i)) & 1);
    setF(size - 8, 8, 1);

    return grid;
  }

  function renderToCanvas(canvas, text) {
    const grid = makeMatrix(text);
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, W);
    if (!grid) {
      ctx.fillStyle = '#333';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('链接较长，请直接复制分享', W / 2, W / 2);
      return false;
    }
    const n = grid.length;
    const quiet = 3;
    const cell = W / (n + quiet * 2);
    ctx.fillStyle = '#1b1026';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          ctx.fillRect(
            Math.floor((c + quiet) * cell),
            Math.floor((r + quiet) * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
    return true;
  }

  return { renderToCanvas };
})();
