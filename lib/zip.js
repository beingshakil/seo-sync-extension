/* SEO Sync — minimal ZIP writer (STORE method, UTF-8 filenames).
   Image formats (PNG/JPG/WEBP/AVIF/GIF) are already compressed, so storing
   them uncompressed gives near-identical archive sizes with zero dependencies.
   API:  const zip = new SeoSyncZip(); zip.add('a.png', uint8Array); const blob = zip.toBlob(); */
(function (g) {
  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function dosDateTime(d) {
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (Math.floor(d.getSeconds() / 2));
    const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return { time, date };
  }

  class SeoSyncZip {
    constructor() { this.files = []; this.names = new Set(); }

    uniqueName(name) {
      let n = name, i = 2;
      const dot = name.lastIndexOf('.');
      const base = dot > 0 ? name.slice(0, dot) : name;
      const ext = dot > 0 ? name.slice(dot) : '';
      while (this.names.has(n.toLowerCase())) n = `${base}-${i++}${ext}`;
      this.names.add(n.toLowerCase());
      return n;
    }

    add(name, data, date) {
      const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data);
      const finalName = this.uniqueName(name);
      this.files.push({ name: new TextEncoder().encode(finalName), data: bytes, crc: crc32(bytes), dt: dosDateTime(date || new Date()) });
      return finalName;
    }

    toBlob() {
      const parts = [];
      const central = [];
      let offset = 0;
      for (const f of this.files) {
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true);
        lh.setUint16(4, 20, true);
        lh.setUint16(6, 0x0800, true);          // UTF-8 names
        lh.setUint16(8, 0, true);               // STORE
        lh.setUint16(10, f.dt.time, true);
        lh.setUint16(12, f.dt.date, true);
        lh.setUint32(14, f.crc, true);
        lh.setUint32(18, f.data.length, true);
        lh.setUint32(22, f.data.length, true);
        lh.setUint16(26, f.name.length, true);
        lh.setUint16(28, 0, true);
        parts.push(lh.buffer, f.name, f.data);

        const ch = new DataView(new ArrayBuffer(46));
        ch.setUint32(0, 0x02014b50, true);
        ch.setUint16(4, 20, true);
        ch.setUint16(6, 20, true);
        ch.setUint16(8, 0x0800, true);
        ch.setUint16(10, 0, true);
        ch.setUint16(12, f.dt.time, true);
        ch.setUint16(14, f.dt.date, true);
        ch.setUint32(16, f.crc, true);
        ch.setUint32(20, f.data.length, true);
        ch.setUint32(24, f.data.length, true);
        ch.setUint16(28, f.name.length, true);
        ch.setUint32(42, offset, true);
        central.push(ch.buffer, f.name);
        offset += 30 + f.name.length + f.data.length;
      }
      const cdSize = central.reduce((n, p) => n + (p.byteLength !== undefined ? p.byteLength : p.length), 0);
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true);
      end.setUint16(8, this.files.length, true);
      end.setUint16(10, this.files.length, true);
      end.setUint32(12, cdSize, true);
      end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
    }
  }

  g.SeoSyncZip = SeoSyncZip;
})(typeof globalThis !== 'undefined' ? globalThis : self);
