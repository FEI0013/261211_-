import { spawn, spawnSync } from 'node:child_process';
import { openSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] ?? 5173);
const url = `http://127.0.0.1:${port}/`;
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Invalid demo port');
async function ready() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
    if (!response.ok || !(await response.text()).includes('HOREY')) return false;
    const modules = await Promise.all(['src/main.tsx', 'src/components/table/BusinessTable.tsx'].map(path =>
      fetch(new URL(path, url), { signal: AbortSignal.timeout(3000) })));
    return modules.every(module => module.ok);
  } catch { return false; }
}

if (await ready()) {
  console.log(`Demo already running: ${url}`);
} else {
  let pid;
  const entry = resolve(project, 'scripts/serve-demo.mjs');
  if (process.platform === 'win32') {
    // Use inline Windows management commands; no PowerShell script-file policy changes.
    const command = [
      "$ErrorActionPreference = 'Stop'",
      '$startup = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }',
      '$line = \'"\' + $env:TABLE_LAB_NODE + \'" "\' + $env:TABLE_LAB_ENTRY + \'" \' + $env:TABLE_LAB_PORT',
      '$created = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = $line; CurrentDirectory = $env:TABLE_LAB_ROOT; ProcessStartupInformation = $startup }',
      'if ($created.ReturnValue -ne 0) { throw "Windows could not launch the demo ($($created.ReturnValue))" }',
      '$created.ProcessId',
    ].join('; ');
    const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true, encoding: 'utf8',
      env: { ...process.env, TABLE_LAB_NODE: process.execPath, TABLE_LAB_ENTRY: entry, TABLE_LAB_PORT: String(port), TABLE_LAB_ROOT: project },
    });
    if (result.error || result.status !== 0) throw new Error(result.error?.message ?? result.stderr);
    pid = Number(result.stdout.trim());
  } else {
    const runtime = resolve(project, '.demo-runtime');
    mkdirSync(runtime, { recursive: true });
    const log = openSync(resolve(runtime, 'launcher.log'), 'a');
    const child = spawn(process.execPath, [entry, String(port)], {
      cwd: project, detached: true, stdio: ['ignore', log, log],
    });
    pid = child.pid;
    child.unref();
  }
  const deadline = Date.now() + 20000;
  let healthy = false;
  while (Date.now() < deadline) {
    if (await ready()) { healthy = true; break; }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  if (!healthy) throw new Error('Demo did not start. Check .demo-runtime/server.log and verify the port is available.');
  console.log(`Demo ready: ${url}\nProcess ID: ${pid}\nLogs: .demo-runtime/server.log`);
}
