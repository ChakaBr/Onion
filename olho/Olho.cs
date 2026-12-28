// Olho do Onion: tira UMA foto da tela quando o programa pede, lê o texto com o leitor do próprio
// Windows e escuta o controle. Fala com o Onion por linhas de JSON (entrada e saída padrão).
// Não lê a memória do jogo, não injeta nada e não envia cliques.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Windows.Globalization;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;

namespace Onion {
  static class Olho {
    static readonly JavaScriptSerializer J = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
    static readonly object trava = new object();
    static StreamWriter saida;
    static OcrEngine motor;
    static string idiomaUsado = "";

    public static void Diz(object o) { var s = J.Serialize(o); lock (trava) { saida.WriteLine(s); saida.Flush(); } }

    static void Main() {
      saida = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false));
      var entrada = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
      Diz(new { ev = "pronto", idiomas = OcrEngine.AvailableRecognizerLanguages.Select(l => l.LanguageTag).ToArray() });
      string linha;
      while ((linha = entrada.ReadLine()) != null) {
        if (linha.Trim().Length == 0) continue;
        Dictionary<string, object> p = null;
        try {
          p = J.Deserialize<Dictionary<string, object>>(linha);
          var cmd = T(p, "cmd");
          if (cmd == "sair") break;
          var r = Atende(cmd, p);
          r["id"] = p.ContainsKey("id") ? p["id"] : null;
          Diz(r);
        } catch (Exception e) {
          Diz(new { id = p != null && p.ContainsKey("id") ? p["id"] : null, erro = e.Message });
        }
      }
      Environment.Exit(0); // a entrada fechou: o Onion saiu, então o olho sai junto
    }

    static string T(Dictionary<string, object> p, string k) { return p.ContainsKey(k) && p[k] != null ? p[k].ToString() : null; }
    static double N(Dictionary<string, object> p, string k, double d) { return p.ContainsKey(k) && p[k] != null ? Convert.ToDouble(p[k], System.Globalization.CultureInfo.InvariantCulture) : d; }

    static Dictionary<string, object> Atende(string cmd, Dictionary<string, object> p) {
      switch (cmd) {
        case "ler": return Ler(p);
        case "reler": return Reler(p);
        case "pedaco": return Pedaco(p);
        case "grades": return Grades(p);
        case "janela": return Janela(T(p, "processo"), T(p, "titulo"));
        case "controle": Controle.Liga(T(p, "ligado") == "True" || T(p, "ligado") == "true"); return new Dictionary<string, object> { { "ok", true } };
        case "chat": return new Dictionary<string, object> { { "ok", Teclado.Chat(T(p, "processo"), T(p, "titulo"), T(p, "texto")) } };
        case "frente": return new Dictionary<string, object> { { "ok", Teclado.Frente(T(p, "processo"), T(p, "titulo")) } };
        default: throw new Exception("comando desconhecido: " + cmd);
      }
    }

    // ---------- janela do jogo ----------
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out R r);
    [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref P p);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    delegate bool EnumW(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumW f, IntPtr l);
    [StructLayout(LayoutKind.Sequential)] struct R { public int E, T, D, B; }
    [StructLayout(LayoutKind.Sequential)] struct P { public int X, Y; }

    public static IntPtr Acha(string processo, string titulo) {
      var nomes = (processo ?? "").Split(new[] { '|' }, StringSplitOptions.RemoveEmptyEntries).Select(x => x.Trim().ToLowerInvariant().Replace(".exe", "")).ToArray();
      var titulos = (titulo ?? "").Split(new[] { '|' }, StringSplitOptions.RemoveEmptyEntries).Select(x => x.Trim().ToLowerInvariant()).ToArray();
      var pids = new HashSet<uint>();
      foreach (var n in nomes) foreach (var pr in Process.GetProcessesByName(n)) { pids.Add((uint)pr.Id); pr.Dispose(); }
      IntPtr achou = IntPtr.Zero; long maior = 0;
      EnumWindows((h, l) => {
        if (!IsWindowVisible(h)) return true;
        uint pid; GetWindowThreadProcessId(h, out pid);
        bool serve = pids.Contains(pid);
        if (!serve && nomes.Length == 0 && titulos.Length > 0) {
          var sb = new StringBuilder(256); GetWindowText(h, sb, 256);
          var t = sb.ToString().ToLowerInvariant();
          serve = titulos.Any(x => t == x || t.StartsWith(x));
        }
        if (!serve) return true;
        R r; GetClientRect(h, out r); long a = (long)r.D * r.B;
        if (a >= maior) { maior = a; achou = h; }
        return true;
      }, IntPtr.Zero);
      return achou;
    }

    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool b, uint pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);
    // só o caminho do executável, para achar a pasta de registros; nada da memória do jogo é lido
    static string Caminho(uint pid) {
      var h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return null;
      try { var sb = new StringBuilder(1024); int n = 1024; return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString() : null; } finally { CloseHandle(h); }
    }

    static Dictionary<string, object> Janela(string processo, string titulo) {
      var h = Acha(processo, titulo); var f = GetForegroundWindow();
      var sb = new StringBuilder(256); GetWindowText(f, sb, 256);
      var d = new Dictionary<string, object> { { "achou", h != IntPtr.Zero }, { "frente", h != IntPtr.Zero && h == f }, { "tituloFrente", sb.ToString() } };
      if (h != IntPtr.Zero) {
        R r; GetClientRect(h, out r); var p = new P(); ClientToScreen(h, ref p);
        d["x"] = p.X; d["y"] = p.Y; d["w"] = r.D; d["h"] = r.B; d["minimizada"] = IsIconic(h);
        uint pid; GetWindowThreadProcessId(h, out pid); d["exe"] = Caminho(pid);
      }
      return d;
    }

    // ---------- foto e leitura ----------
    static uint marcaAnterior;
    static byte[] ultima; static int uW, uH;

    // a mesma foto, só um pedaço, ampliado: não tira outra foto da tela
    static Dictionary<string, object> Reler(Dictionary<string, object> p) {
      var rel = Stopwatch.StartNew(); if (ultima == null) throw new Exception("nenhuma foto guardada"); if (motor == null) Prepara(T(p, "idioma") ?? "pt-BR");
      int x = Math.Max(0, (int)N(p, "x", 0)), y = Math.Max(0, (int)N(p, "y", 0)), w = Math.Min(uW - x, (int)N(p, "w", 0)), h = Math.Min(uH - y, (int)N(p, "h", 0));
      if (w < 20 || h < 10) throw new Exception("pedaço pequeno demais");
      var c = new byte[w * h * 4]; for (int j = 0; j < h; j++) Buffer.BlockCopy(ultima, ((y + j) * uW + x) * 4, c, j * w * 4, w * 4);
      double esc = N(p, "escala", 2); esc = Math.Min(esc, Math.Min(9000.0 / w, 9000.0 / h));
      return new Dictionary<string, object> { { "linhas", Linhas(Reconhece(c, w, h, esc), c, w, h, esc, x, y) }, { "ms", rel.ElapsedMilliseconds } };
    }

    // uma tirinha da mesma foto, em cinza (canal mais forte): o Onion compara com os moldes dos algarismos
    static Dictionary<string, object> Pedaco(Dictionary<string, object> p) {
      if (ultima == null) throw new Exception("nenhuma foto guardada");
      int x = Math.Max(0, (int)N(p, "x", 0)), y = Math.Max(0, (int)N(p, "y", 0)), w = Math.Min(uW - x, (int)N(p, "w", 0)), h = Math.Min(uH - y, (int)N(p, "h", 0));
      if (w < 4 || h < 4 || w * h > 400000) throw new Exception("pedaço fora do tamanho");
      var c = new byte[w * h]; for (int j = 0; j < h; j++) for (int i = 0; i < w; i++) { int k = ((y + j) * uW + x + i) * 4; c[j * w + i] = Math.Max(ultima[k], Math.Max(ultima[k + 1], ultima[k + 2])); }
      return new Dictionary<string, object> { { "cinza", Convert.ToBase64String(c) }, { "w", w }, { "h", h }, { "ms", 0 } };
    }

    // quadradinhos da mesma foto, em cor e já reduzidos: os encaixes de gema da tela de Habilidades
    static Dictionary<string, object> Grades(Dictionary<string, object> p) {
      if (ultima == null) throw new Exception("nenhuma foto guardada"); int n = Math.Max(4, Math.Min(40, (int)N(p, "n", 28))); double lado = N(p, "lado", 56), cel = lado / n;
      var pts = ((System.Collections.IEnumerable)p["pontos"]).Cast<object>().Take(120).Select(o => ((System.Collections.IEnumerable)o).Cast<object>().Select(v => Convert.ToDouble(v, System.Globalization.CultureInfo.InvariantCulture)).ToArray()).ToArray();
      var o2 = new byte[pts.Length * n * n * 3]; int k = 0;
      foreach (var q in pts) for (int j = 0; j < n; j++) for (int i = 0; i < n; i++) {
        int x1 = (int)Math.Round(q[0] - lado / 2 + i * cel), y1 = (int)Math.Round(q[1] - lado / 2 + j * cel), x2 = Math.Max(x1 + 1, (int)Math.Round(q[0] - lado / 2 + (i + 1) * cel)), y2 = Math.Max(y1 + 1, (int)Math.Round(q[1] - lado / 2 + (j + 1) * cel)); long r = 0, g = 0, b = 0; int c = 0;
        for (int y = Math.Max(0, y1); y < Math.Min(uH, y2); y++) for (int x = Math.Max(0, x1); x < Math.Min(uW, x2); x++) { int z = (y * uW + x) * 4; b += ultima[z]; g += ultima[z + 1]; r += ultima[z + 2]; c++; }
        if (c == 0) c = 1; o2[k++] = (byte)(r / c); o2[k++] = (byte)(g / c); o2[k++] = (byte)(b / c);
      }
      return new Dictionary<string, object> { { "g", Convert.ToBase64String(o2) }, { "n", n }, { "ms", 0 } };
    }

    static Dictionary<string, object> Ler(Dictionary<string, object> p) {
      var rel = Stopwatch.StartNew();
      int ox = (int)N(p, "x", 0), oy = (int)N(p, "y", 0), W, H; byte[] px; long tFoto;
      if (T(p, "daFoto") == "True" && ultima != null) { px = ultima; W = uW; H = uH; tFoto = 0; } // lê a foto que já foi tirada
      else {
        Bitmap foto; var arq = T(p, "arquivo");
        if (arq != null) { using (var b = new Bitmap(arq)) foto = b.Clone(new Rectangle(0, 0, b.Width, b.Height), PixelFormat.Format32bppArgb); }
        else {
          int w = (int)N(p, "w", 0), h = (int)N(p, "h", 0);
          if (w < 200 || h < 200) throw new Exception("janela do jogo pequena demais ou minimizada");
          foto = new Bitmap(w, h, PixelFormat.Format32bppArgb);
          using (var g = Graphics.FromImage(foto)) g.CopyFromScreen(ox, oy, 0, 0, new Size(w, h), CopyPixelOperation.SourceCopy);
        }
        using (foto) {
          W = foto.Width; H = foto.Height; px = new byte[W * H * 4];
          var bd = foto.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
          Marshal.Copy(bd.Scan0, px, 0, px.Length); foto.UnlockBits(bd);
        }
        ultima = px; uW = W; uH = H; tFoto = rel.ElapsedMilliseconds;
      }
      {
        // tela preta: o jogo está em tela cheia exclusiva e o Windows não entrega a imagem
        long soma = 0; for (int i = 0; i < px.Length; i += 4 * 997) soma += px[i] + px[i + 1] + px[i + 2];
        bool preta = soma < (px.Length / (4 * 997)) * 3;
        // leitura contínua (só em jogos que permitem): pula quando nada mudou na tela
        uint marca = 2166136261; for (int i = 0; i < px.Length; i += 4 * 211) { marca = (marca ^ (uint)(px[i + 1] >> 4)) * 16777619; }
        bool igual = marca == marcaAnterior; marcaAnterior = marca;
        if (T(p, "seMudou") == "True" && igual) return new Dictionary<string, object> { { "igual", true }, { "ms", rel.ElapsedMilliseconds } };
        if (T(p, "soFoto") == "True") return new Dictionary<string, object> { { "foto", true }, { "W", W }, { "H", H }, { "preta", preta }, { "ms", rel.ElapsedMilliseconds } };
        double esc = N(p, "escala", 0);
        if (esc <= 0) esc = Math.Max(1.0, Math.Min(2.0, 2880.0 / W));
        Prepara(T(p, "idioma") ?? "pt-BR");
        var r = Reconhece(px, W, H, esc);
        var linhas = Linhas(r, px, W, H, esc, 0, 0);
        return new Dictionary<string, object> { { "linhas", linhas }, { "W", W }, { "H", H }, { "x", ox }, { "y", oy }, { "preta", preta },
          { "idioma", idiomaUsado }, { "msFoto", tFoto }, { "ms", rel.ElapsedMilliseconds } };
      }
    }

    static List<object> Linhas(OcrResult r, byte[] px, int W, int H, double esc, int dx, int dy) {
      var linhas = new List<object>();
      foreach (var l in r.Lines) {
        var ps = new List<object>();
        foreach (var w in l.Words) {
          var b = w.BoundingRect;
          int x = (int)(b.X / esc), y = (int)(b.Y / esc), lw = (int)Math.Ceiling(b.Width / esc), lh = (int)Math.Ceiling(b.Height / esc);
          var c = Cor(px, W, H, x, y, lw, lh);
          ps.Add(new object[] { w.Text, x + dx, y + dy, lw, lh, c[0], c[1], c[2], c[3] });
        }
        linhas.Add(ps);
      }
      return linhas;
    }

    static void Prepara(string pedido) {
      if (motor != null && idiomaUsado == pedido) return;
      if (motor != null && !OcrEngine.IsLanguageSupported(new Language(pedido))) return;
      OcrEngine m = null;
      foreach (var t in new[] { pedido, pedido.Split('-')[0], "pt-PT", "es-ES", "en-US" }) {
        try { var l = new Language(t); if (OcrEngine.IsLanguageSupported(l)) { m = OcrEngine.TryCreateFromLanguage(l); if (m != null) { idiomaUsado = t; break; } } } catch { }
      }
      if (m == null) { m = OcrEngine.TryCreateFromUserProfileLanguages(); if (m != null) idiomaUsado = m.RecognizerLanguage.LanguageTag; }
      if (m == null) throw new Exception("SEM_LEITOR: o Windows não tem nenhum idioma de leitura de texto instalado");
      motor = m;
    }

    static OcrResult Reconhece(byte[] px, int W, int H, double esc) {
      int w2 = (int)(W * esc), h2 = (int)(H * esc); byte[] o;
      // cinza pelo canal mais forte: texto azul, vermelho e dourado fica tão claro quanto o branco
      var cz = new byte[W * H * 4];
      for (int i = 0; i < px.Length; i += 4) { byte m = Math.Max(px[i], Math.Max(px[i + 1], px[i + 2])); cz[i] = cz[i + 1] = cz[i + 2] = m; cz[i + 3] = 255; }
      if (w2 == W) o = cz;
      else {
        using (var a = new Bitmap(W, H, PixelFormat.Format32bppRgb)) using (var b = new Bitmap(w2, h2, PixelFormat.Format32bppRgb)) {
          var d = a.LockBits(new Rectangle(0, 0, W, H), ImageLockMode.WriteOnly, PixelFormat.Format32bppRgb); Marshal.Copy(cz, 0, d.Scan0, cz.Length); a.UnlockBits(d);
          using (var g = Graphics.FromImage(b)) {
            g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality;
            g.DrawImage(a, new Rectangle(0, 0, w2, h2), 0, 0, W, H, GraphicsUnit.Pixel);
          }
          o = new byte[w2 * h2 * 4]; d = b.LockBits(new Rectangle(0, 0, w2, h2), ImageLockMode.ReadOnly, PixelFormat.Format32bppRgb); Marshal.Copy(d.Scan0, o, 0, o.Length); b.UnlockBits(d);
        }
      }
      using (var sb = SoftwareBitmap.CreateCopyFromBuffer(o.AsBuffer(), BitmapPixelFormat.Bgra8, w2, h2, BitmapAlphaMode.Ignore))
        return motor.RecognizeAsync(sb).AsTask().GetAwaiter().GetResult();
    }

    // cor média das letras (pontos mais claros da caixa) e claridade do fundo
    static int[] Cor(byte[] px, int W, int H, int x, int y, int w, int h) {
      int x1 = Math.Max(0, x), y1 = Math.Max(0, y), x2 = Math.Min(W, x + w), y2 = Math.Min(H, y + h), max = 0; var hist = new int[256]; int n = 0;
      for (int j = y1; j < y2; j++) for (int i = x1; i < x2; i++) { int k = (j * W + i) * 4; int m = Math.Max(px[k], Math.Max(px[k + 1], px[k + 2])); hist[m]++; n++; if (m > max) max = m; }
      if (n == 0) return new[] { 0, 0, 0, 0 };
      int lim = (int)(max * .72); long r = 0, g = 0, b = 0; int c = 0;
      for (int j = y1; j < y2; j++) for (int i = x1; i < x2; i++) { int k = (j * W + i) * 4; if (Math.Max(px[k], Math.Max(px[k + 1], px[k + 2])) >= lim) { b += px[k]; g += px[k + 1]; r += px[k + 2]; c++; } }
      int acc = 0, fundo = 0; for (int v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n * .3) { fundo = v; break; } }
      return new[] { (int)(r / c), (int)(g / c), (int)(b / c), fundo };
    }
  }

  // ---------- controle ----------
  static class Controle {
    [StructLayout(LayoutKind.Sequential)] struct Pad { public ushort B; public byte LT, RT; public short LX, LY, RX, RY; }
    [StructLayout(LayoutKind.Sequential)] struct Est { public uint N; public Pad P; }
    [DllImport("xinput1_4.dll", EntryPoint = "#100")] static extern int EstadoEx(int i, out Est s);
    static volatile bool ligado; static Thread fio;
    public static void Liga(bool v) {
      ligado = v; if (!v || fio != null) return;
      fio = new Thread(Escuta) { IsBackground = true }; fio.Start();
    }
    static void Escuta() {
      var ant = new uint[4]; var viu = new bool[4];
      int volta = 0; bool tinha = false;
      while (true) {
        if (!ligado) { Thread.Sleep(300); continue; }
        bool algum = false; int passo = tinha ? 125 : 8;
        for (int i = 0; i < 4; i++) {
          // procurar controle desligado é caro: só tenta de novo a cada ~2 s
          if (!viu[i] && volta % passo != 0) continue;
          Est s; int r; try { r = EstadoEx(i, out s); } catch { return; }
          if (r != 0) { if (viu[i]) { viu[i] = false; Emite(i, 0, false); } continue; }
          if (!viu[i]) { viu[i] = true; Emite(i, 0, true); }
          algum = true;
          uint b = s.P.B; if (s.P.LT > 90) b |= 1u << 16; if (s.P.RT > 90) b |= 1u << 17;
          const int Z = 18000;
          if (s.P.LY > Z) b |= 1u << 18; if (s.P.LY < -Z) b |= 1u << 19; if (s.P.LX < -Z) b |= 1u << 20; if (s.P.LX > Z) b |= 1u << 21;
          if (b != ant[i]) { ant[i] = b; Emite(i, b, true); }
        }
        tinha = algum; volta++; Thread.Sleep(algum ? 16 : 250);
      }
    }
    static void Emite(int i, uint b, bool on) { Olho.Diz(new { ev = "controle", n = i, b = b, on = on }); }
  }

  // ---------- um comando de chat por aperto (só para aplicar o filtro) ----------
  static class Teclado {
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool f);
    [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, I[] i, int t);
    [StructLayout(LayoutKind.Sequential)] struct K { public ushort vk, sc; public uint fl, t; public IntPtr ex; public int a, b; }
    [StructLayout(LayoutKind.Sequential)] struct I { public uint tipo; public K k; }
    static void Tecla(ushort vk, ushort sc, uint fl) { var i = new[] { new I { tipo = 1, k = new K { vk = vk, sc = sc, fl = fl } } }; SendInput(1, i, Marshal.SizeOf(typeof(I))); }
    public static bool Frente(string proc, string tit) {
      var h = Olho.Acha(proc, tit); if (h == IntPtr.Zero) return false;
      uint x; var a = GetWindowThreadProcessId(GetForegroundWindow(), out x); var eu = GetCurrentThreadId();
      AttachThreadInput(eu, a, true); SetForegroundWindow(h); AttachThreadInput(eu, a, false);
      for (int i = 0; i < 20 && GetForegroundWindow() != h; i++) Thread.Sleep(25);
      return GetForegroundWindow() == h;
    }
    public static bool Chat(string proc, string tit, string texto) {
      if (string.IsNullOrEmpty(texto) || !texto.StartsWith("/") || texto.Any(c => c < 32)) return false;
      if (!Frente(proc, tit)) return false;
      Thread.Sleep(120); Tecla(0x0D, 0x1C, 0); Tecla(0x0D, 0x1C, 2); Thread.Sleep(90);
      foreach (var c in texto) { Tecla(0, c, 4); Tecla(0, c, 6); }
      Thread.Sleep(60); Tecla(0x0D, 0x1C, 0); Tecla(0x0D, 0x1C, 2);
      return true;
    }
  }
}
