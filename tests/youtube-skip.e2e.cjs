// YouTube を模したページ（tests/mock-youtube.html）で広告スキップのユーザースクリプトを確認する。
// 使い方: npm run test:e2e:youtube
const { chromium, devices } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");
const assert = require("assert/strict");

const SCRIPT = path.resolve(__dirname, "../web/youtube-skip.user.js");
const MOCK = fs.readFileSync(path.resolve(__dirname, "mock-youtube.html"));

(async () => {
  const server = http.createServer((req, res) => { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }); res.end(MOCK); });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices["iPhone 13"] });
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(`http://127.0.0.1:${server.address().port}/`);
  await p.addScriptTag({ path: SCRIPT });
  const log = () => p.evaluate(() => window.__log);
  const waitLog = (item) => p.waitForFunction((x) => window.__log.includes(x), item, { timeout: 3000 });

  // 1) いつものクラス名のスキップボタン
  await p.evaluate(() => startAd("a1"));
  await waitLog("skip:a1");
  assert.match(await p.textContent("#yt-skip-toast"), /スキップしました/);

  // 2) カウントダウン中は押さず、ボタンが表示されたら押す
  await p.evaluate(() => startAd("a2", { className: "ytp-ad-skip-button-modern", hidden: true }));
  await p.waitForTimeout(800);
  assert.ok(!(await log()).includes("skip:a2"), "隠れているボタンは押さない");
  await p.evaluate(() => showSkip());
  await waitLog("skip:a2");

  // 3) クラス名が変わっても、広告中のプレーヤー内の「スキップ」ボタンなら押す
  await p.evaluate(() => startAd("a3", { className: "unknown-new-class", text: "広告をスキップ" }));
  await waitLog("skip:a3");

  // 広告と関係のない「スキップ」ボタンは押さない
  await p.waitForTimeout(800);
  const l = await log();
  assert.ok(!l.some((x) => x.startsWith("WRONG")), "広告以外のボタンを押してはいけない: " + l);
  assert.deepEqual(l, ["skip:a1", "skip:a2", "skip:a3"]);
  assert.deepEqual(errors, []);
  console.log("YOUTUBE SKIP E2E OK");
  await b.close();
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
