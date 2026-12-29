import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
import { createRequire } from "node:module";

function requireFrom(...packages) {
  return packages.reduce(
    (parent, name) => createRequire(parent.resolve(name + "/package.json")),
    createRequire(import.meta.url),
  );
}

const Jimp = requireFrom("@dcloudio/uni-mp-weixin")("jimp");
const { ResourceLoader } = requireFrom(
  "@dcloudio/uni-automator",
  "jest",
  "@jest/core",
  "jest-runner",
  "jest-environment-jsdom",
)("jsdom");

// Exercise the image operations used by uni-app screenshot automation.
const rgba = 0x112233ff;
const input = await new Jimp(12, 8, rgba).getBufferAsync(Jimp.MIME_PNG);
const shot = await Jimp.read(input);
shot.crop(1, 1, 6, 4).rotate(90);
const encoded = await shot.getBase64Async(Jimp.MIME_PNG);
const result = await Jimp.read(Buffer.from(encoded.split(",")[1], "base64"));
assert.equal(result.getPixelColor(2, 2), rgba);

const requests = [];
const server = createServer((req, res) => {
  requests.push(req.url);
  if (req.url === "/redirect") {
    res.writeHead(302, { Location: "/image" }).end();
  } else {
    res.writeHead(200, { "Content-Type": "image/png" }).end(input);
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening");

const origin = "http://127.0.0.1:" + server.address().port;
const timeout = setTimeout(() => {
  throw new Error("Jimp or jsdom request did not settle");
}, 8000);
try {
  // A plain phin 3 override would leave Jimp's callback pending.
  const image = await Jimp.read(origin + "/redirect");
  assert.equal(image.getPixelColor(1, 1), rgba);

  const proxied = origin + "/proxied";
  const loader = new ResourceLoader({ proxy: origin });
  assert.deepEqual(await loader.fetch(proxied), input);
  assert.deepEqual(requests, ["/redirect", "/image", proxied]);
  console.log("Screenshot, redirected image and jsdom proxy checks passed.");
} finally {
  clearTimeout(timeout);
  server.closeAllConnections();
  server.close();
}
