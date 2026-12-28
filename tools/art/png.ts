import { crc32, deflateSync } from 'node:zlib';

function chunk(type: string, body: Uint8Array): Buffer {
  const out = Buffer.alloc(body.length + 12);
  out.writeUInt32BE(body.length, 0);
  out.write(type, 4, 'latin1');
  out.set(body, 8);
  out.writeUInt32BE(crc32(out.subarray(4, body.length + 8)), body.length + 8);
  return out;
}

/** Writes RGBA pixels as a PNG, with a colour table when there are few enough colours. */
export function encodePng(width: number, height: number, rgba: Uint32Array): Buffer {
  const table = new Map<number, number>();
  for (const colour of rgba) if (!table.has(colour)) table.set(colour, table.size);
  const indexed = table.size <= 256;
  const stride = indexed ? width : width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (stride + 1) + 1;
    for (let x = 0; x < width; x++) {
      const colour = rgba[y * width + x] as number;
      if (indexed) raw[row + x] = table.get(colour) as number;
      else raw.writeUInt32BE(colour, row + x * 4);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, indexed ? 3 : 6, 0, 0, 0], 8);
  const parts = [Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head)];
  if (indexed) {
    const colours = [...table.keys()];
    parts.push(chunk('PLTE', Buffer.from(colours.flatMap((c) => [c >>> 24, (c >>> 16) & 255, (c >>> 8) & 255]))));
    parts.push(chunk('tRNS', Buffer.from(colours.map((c) => c & 255))));
  }
  parts.push(chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(parts);
}
