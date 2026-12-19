import { t } from '../shared/i18n'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { nativeImage } from 'electron'

const execFileAsync = promisify(execFile)

const SOURCE = String.raw`
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Text;

internal static class Program {
    private const uint TH32CS_SNAPPROCESS = 2;
    private const uint PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
    private const uint SRCCOPY = 0x00CC0020;

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct PROCESSENTRY32 {
        public uint dwSize;
        public uint cntUsage;
        public uint th32ProcessID;
        public IntPtr th32DefaultHeapID;
        public uint th32ModuleID;
        public uint cntThreads;
        public uint th32ParentProcessID;
        public int pcPriClassBase;
        public uint dwFlags;
        [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)]
        public string szExeFile;
    }

    private struct RECT {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    private struct WinInfo {
        public string Title;
        public long Hwnd;
        public bool Iconic;
    }

    private delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr CreateToolhelp32Snapshot(uint dwFlags, uint th32ProcessID);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool Process32FirstW(IntPtr hSnapshot, ref PROCESSENTRY32 lppe);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool Process32NextW(IntPtr hSnapshot, ref PROCESSENTRY32 lppe);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern IntPtr OpenProcess(uint dwDesiredAccess, bool bInheritHandle, uint dwProcessId);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern bool QueryFullProcessImageNameW(IntPtr hProcess, int dwFlags, StringBuilder lpExeName, ref int lpdwSize);

    [DllImport("kernel32.dll", SetLastError = true)]
    private static extern bool CloseHandle(IntPtr hObject);

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowTextW(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool IsWindow(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern bool IsIconic(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

    [DllImport("user32.dll")]
    private static extern bool SetProcessDPIAware();

    [DllImport("user32.dll")]
    private static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);

    [DllImport("user32.dll")]
    private static extern bool PrintWindow(IntPtr hWnd, IntPtr hdc, uint nFlags);

    [DllImport("user32.dll")]
    private static extern IntPtr GetDC(IntPtr hWnd);

    [DllImport("user32.dll")]
    private static extern int ReleaseDC(IntPtr hWnd, IntPtr hDC);

    [DllImport("gdi32.dll")]
    private static extern bool BitBlt(IntPtr hdc, int x, int y, int cx, int cy, IntPtr hdcSrc, int x1, int y1, uint rop);

    private static Dictionary<uint, WinInfo> windows;

    private static int Main(string[] args) {
        try {
            Console.OutputEncoding = new UTF8Encoding(false);
            SetProcessDPIAware();
            if (args.Length >= 3 && args[0] == "capture") return Capture(long.Parse(args[1]), args[2]);
            if (args.Length >= 2 && args[0] == "rect") return Rect(long.Parse(args[1]));
            return Scan();
        } catch (Exception ex) {
            Console.Error.WriteLine(ex.Message);
            return 1;
        }
    }

    private static int Scan() {
        windows = new Dictionary<uint, WinInfo>();
        EnumWindowsProc callback = OnWindow;
        EnumWindows(callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        var images = Snapshot();
        var pids = new HashSet<uint>(windows.Keys);
        foreach (var pair in images) {
            if (Interesting(pair.Value)) pids.Add(pair.Key);
        }
        foreach (var pid in pids) {
            string image;
            images.TryGetValue(pid, out image);
            WinInfo info;
            var title = "";
            long hwnd = 0;
            if (windows.TryGetValue(pid, out info)) {
                title = info.Title;
                hwnd = info.Hwnd;
            }
            var path = "";
            if (image != null && image.IndexOf("exile", StringComparison.OrdinalIgnoreCase) >= 0)
                path = ImagePath(pid);
            Console.WriteLine(pid + "\t" + hwnd + "\t" + (image ?? "") + "\t" + title + "\t" + path);
        }
        return 0;
    }

    private static bool OnWindow(IntPtr hWnd, IntPtr lParam) {
        if (!IsWindowVisible(hWnd)) return true;
        var buffer = new StringBuilder(512);
        if (GetWindowTextW(hWnd, buffer, buffer.Capacity) <= 0) return true;
        var title = buffer.ToString();
        if (title.IndexOf("Exile", StringComparison.OrdinalIgnoreCase) < 0 &&
            title.IndexOf("League of Legends", StringComparison.OrdinalIgnoreCase) < 0) return true;
        uint pid;
        GetWindowThreadProcessId(hWnd, out pid);
        title = title.Replace("\t", " ").Replace("\r", " ").Replace("\n", " ");
        var iconic = IsIconic(hWnd);
        WinInfo current;
        if (!windows.TryGetValue(pid, out current) || Prefer(title, iconic, current.Title, current.Iconic)) {
            windows[pid] = new WinInfo { Title = title, Hwnd = hWnd.ToInt64(), Iconic = iconic };
        }
        return true;
    }

    private static bool Prefer(string next, bool nextIconic, string current, bool currentIconic) {
        if (IsPoe2Title(next) && !IsPoe2Title(current)) return true;
        if (IsPoe2Title(current) && !IsPoe2Title(next)) return false;
        if (currentIconic && !nextIconic) return true;
        return false;
    }

    private static bool IsPoe2Title(string title) {
        if (string.IsNullOrWhiteSpace(title)) return false;
        var text = title.Trim();
        const string prefix = "Path of Exile 2";
        if (!text.StartsWith(prefix, StringComparison.OrdinalIgnoreCase)) return false;
        if (text.Length == prefix.Length) return true;
        return !char.IsLetterOrDigit(text[prefix.Length]);
    }

    private static Dictionary<uint, string> Snapshot() {
        var images = new Dictionary<uint, string>();
        var snap = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if (snap == IntPtr.Zero || snap == new IntPtr(-1)) return images;
        try {
            var entry = new PROCESSENTRY32();
            entry.dwSize = (uint)Marshal.SizeOf(typeof(PROCESSENTRY32));
            if (!Process32FirstW(snap, ref entry)) return images;
            do {
                images[entry.th32ProcessID] = entry.szExeFile ?? "";
                entry.dwSize = (uint)Marshal.SizeOf(typeof(PROCESSENTRY32));
            } while (Process32NextW(snap, ref entry));
        } finally {
            CloseHandle(snap);
        }
        return images;
    }

    private static bool Interesting(string image) {
        if (string.IsNullOrEmpty(image)) return false;
        if (image.IndexOf("exile", StringComparison.OrdinalIgnoreCase) >= 0) return true;
        if (string.Equals(image, "League of Legends.exe", StringComparison.OrdinalIgnoreCase)) return true;
        if (string.Equals(image, "RiotClientServices.exe", StringComparison.OrdinalIgnoreCase)) return true;
        return string.Equals(image, "RiotClientUx.exe", StringComparison.OrdinalIgnoreCase);
    }

    private static string ImagePath(uint pid) {
        var handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
        if (handle == IntPtr.Zero) return "";
        try {
            var buffer = new StringBuilder(1024);
            var size = buffer.Capacity;
            if (!QueryFullProcessImageNameW(handle, 0, buffer, ref size)) return "";
            return buffer.ToString();
        } finally {
            CloseHandle(handle);
        }
    }

    private static int Capture(long rawHwnd, string file) {
        var hwnd = new IntPtr(rawHwnd);
        if (hwnd == IntPtr.Zero || !IsWindow(hwnd)) return 2;
        RECT rect;
        if (!GetWindowRect(hwnd, out rect)) return 2;
        var width = rect.Right - rect.Left;
        var height = rect.Bottom - rect.Top;
        if (width < 320 || height < 240 || width > 7680 || height > 4320) return 3;
        using (var bitmap = new Bitmap(width, height, PixelFormat.Format24bppRgb)) {
            var painted = false;
            using (var graphics = Graphics.FromImage(bitmap)) {
                var hdc = graphics.GetHdc();
                try {
                    painted = PrintWindow(hwnd, hdc, 2);
                } finally {
                    graphics.ReleaseHdc(hdc);
                }
            }
            if (!painted || MostlyBlack(bitmap)) {
                using (var graphics = Graphics.FromImage(bitmap)) {
                    var source = GetDC(IntPtr.Zero);
                    try {
                        var hdc = graphics.GetHdc();
                        try {
                            BitBlt(hdc, 0, 0, width, height, source, rect.Left, rect.Top, SRCCOPY);
                        } finally {
                            graphics.ReleaseHdc(hdc);
                        }
                    } finally {
                        if (source != IntPtr.Zero) ReleaseDC(IntPtr.Zero, source);
                    }
                }
            }
            bitmap.Save(file, ImageFormat.Png);
            Console.WriteLine(rect.Left + " " + rect.Top + " " + width + " " + height);
        }
        return 0;
    }

    private static int Rect(long rawHwnd) {
        var hwnd = new IntPtr(rawHwnd);
        if (hwnd == IntPtr.Zero || !IsWindow(hwnd)) return 2;
        RECT rect;
        if (!GetWindowRect(hwnd, out rect)) return 2;
        var width = rect.Right - rect.Left;
        var height = rect.Bottom - rect.Top;
        Console.WriteLine(rect.Left + " " + rect.Top + " " + width + " " + height);
        return 0;
    }

    private static bool MostlyBlack(Bitmap bitmap) {
        var hits = 0;
        var samples = 0;
        var stepX = Math.Max(1, bitmap.Width / 6);
        var stepY = Math.Max(1, bitmap.Height / 6);
        for (var y = bitmap.Height / 8; y < bitmap.Height; y += stepY) {
            for (var x = bitmap.Width / 8; x < bitmap.Width; x += stepX) {
                var color = bitmap.GetPixel(x, y);
                samples++;
                if (color.R + color.G + color.B > 24) hits++;
            }
        }
        return samples == 0 || hits < 2;
    }
}
`

let building: Promise<string> | null = null

export async function scanDesktop(): Promise<string> {
  const exe = await scannerExe()
  const { stdout } = await execFileAsync(exe, [], {
    windowsHide: true,
    timeout: 5000,
    maxBuffer: 1024 * 1024,
  })
  return stdout
}

export type WindowRect = { x: number; y: number; width: number; height: number }

export async function captureWindow(hwnd: number): Promise<{ image: Electron.NativeImage; rect: WindowRect | null } | null> {
  if (!hwnd) return null
  const dir = await mkdtemp(join(tmpdir(), 'korvane-frame-'))
  const file = join(dir, 'frame.png')
  try {
    const exe = await scannerExe()
    const { stdout } = await execFileAsync(exe, ['capture', String(hwnd), file], { windowsHide: true, timeout: 5000 })
    const image = nativeImage.createFromPath(file)
    return image.isEmpty() ? null : { image, rect: parseRect(stdout) }
  } catch {
    return null
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}

export async function windowRect(hwnd: number): Promise<WindowRect | null> {
  if (!hwnd) return null
  try {
    const exe = await scannerExe()
    const { stdout } = await execFileAsync(exe, ['rect', String(hwnd)], { windowsHide: true, timeout: 4000 })
    return parseRect(stdout)
  } catch {
    return null
  }
}

function parseRect(stdout: string): WindowRect | null {
  const match = stdout.match(/(-?\d+)\s+(-?\d+)\s+(\d+)\s+(\d+)/)
  if (!match) return null
  const width = Number(match[3])
  const height = Number(match[4])
  if (width < 320 || height < 240) return null
  return { x: Number(match[1]), y: Number(match[2]), width, height }
}

function scannerExe(): Promise<string> {
  if (!building) {
    building = buildScanner().catch((error: unknown) => {
      building = null
      throw error
    })
  }
  return building
}

async function buildScanner(): Promise<string> {
  const hash = createHash('sha256').update(SOURCE).digest('hex').slice(0, 16)
  const dir = join(process.env.LOCALAPPDATA || tmpdir(), 'Korvane', 'presence')
  const exe = join(dir, `scan-${hash}.exe`)
  try {
    await access(exe)
    return exe
  } catch {
    await mkdir(dir, { recursive: true })
    const sourceFile = join(dir, `scan-${hash}.cs`)
    await writeFile(sourceFile, SOURCE, 'utf8')
    await execFileAsync(
      await cscPath(),
      ['/nologo', '/optimize+', '/r:System.Drawing.dll', `/out:${exe}`, sourceFile],
      { windowsHide: true, timeout: 30000 },
    )
    return exe
  }
}

async function cscPath(): Promise<string> {
  const windir = process.env.WINDIR || 'C:\\Windows'
  const candidates = [
    join(windir, 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe'),
    join(windir, 'Microsoft.NET', 'Framework', 'v4.0.30319', 'csc.exe'),
  ]
  for (const candidate of candidates) {
    try {
      await access(candidate)
      return candidate
    } catch {
      continue
    }
  }
  throw new Error(t('Não achei o compilador para ler a janela do Path of Exile 2.'))
}
