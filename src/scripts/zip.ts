// A ZIP archive without compression: enough for a handful of small SVG files, and no dependency.
const TABLE = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value;
});

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ (TABLE[(crc ^ byte) & 0xff] ?? 0);
  return (crc ^ 0xffffffff) >>> 0;
}

const UTF8_NAMES = 0x0800;
/** 1980-01-01, the earliest date the format knows: the same files always give the same archive. */
const DATE = 0x0021;

export function zip(files: readonly { name: string; content: string }[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const content = encoder.encode(file.content);
    // Shared by both headers: version, flags, method, time, date, checksum, sizes, name length, extra length
    const common = new DataView(new ArrayBuffer(26));
    [20, UTF8_NAMES, 0, 0, DATE].forEach((value, index) => {
      common.setUint16(index * 2, value, true);
    });
    [crc32(content), content.length, content.length].forEach((value, index) => {
      common.setUint32(10 + index * 4, value, true);
    });
    common.setUint16(22, name.length, true);
    const shared = new Uint8Array(common.buffer);
    const entry = [Uint8Array.of(0x50, 0x4b, 3, 4), shared, name, content];
    const tail = new DataView(new ArrayBuffer(14));
    tail.setUint32(10, offset, true);
    central.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), shared, new Uint8Array(tail.buffer), name);
    local.push(...entry);
    offset += entry.reduce((sum, { length }) => sum + length, 0);
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(
    12,
    central.reduce((sum, { length }) => sum + length, 0),
    true,
  );
  end.setUint32(16, offset, true);
  const parts = [...local, ...central, new Uint8Array(end.buffer)];
  const archive = new Uint8Array(parts.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const part of parts) {
    archive.set(part, at);
    at += part.length;
  }
  return archive;
}
