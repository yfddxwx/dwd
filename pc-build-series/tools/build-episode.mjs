/* =========================================================================
   tools/build-episode.mjs —— 单集一键全自动生产管线
   串联执行：百炼 TTS 配音与对轨 -> 教程配乐与音效 -> 1080p 视频渲染 -> 侧链混音与 SRT
   用法：
     node pc-build-series/tools/build-episode.mjs --ep ep01-overview --fps 30
     node pc-build-series/tools/build-episode.mjs --ep ep01-overview --fps 60 --model qwen3-tts-flash --voice Ethan
   ========================================================================= */
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from './lib.mjs';

const toolsDir = dirname(fileURLToPath(import.meta.url));
const args = parseArgs();
const epId = args.get('--ep', 'ep01-overview');
const fps = args.get('--fps', '30');

function runNode(scriptName, extraArgs = []) {
  const full = resolve(toolsDir, scriptName);
  console.log(`\n==================== [${scriptName}] ====================`);
  const r = spawnSync(process.execPath, [full, ...extraArgs], { stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status || 1);
}

const voArgs = ['--ep', epId];
if (args.has('--estimate')) voArgs.push('--estimate');
if (args.has('--sync-only')) voArgs.push('--sync-only');
if (args.has('--force')) voArgs.push('--force');
if (args.get('--model')) voArgs.push('--model', args.get('--model'));
if (args.get('--voice')) voArgs.push('--voice', args.get('--voice'));

runNode('generate-vo.mjs', voArgs);
runNode('render-bgm.mjs', ['--ep', epId]);
if (args.has('--with-snaps')) {
  runNode('render-video.mjs', ['--ep', epId, '--mode', 'snap']);
}
runNode('render-video.mjs', ['--ep', epId, '--mode', 'video', '--fps', fps]);
runNode('mix-episode.mjs', ['--ep', epId, '--fps', fps]);
