using System.Text;

namespace GameHub.Collector.Family;

/// <summary>
/// Desenha um QR Code (ISO/IEC 18004) para textos curtos, como o endereço de aprovação da Steam.
/// Só versões 1 a 5 com correção L: um único bloco de dados, sem precisar de biblioteca externa.
/// </summary>
public static class QrCode
{
    // Bytes de dados e de correção de cada versão.
    private static readonly (int Data, int Correction)[] Versions = [(19, 7), (34, 10), (55, 15), (80, 20), (108, 26)];

    /// <returns>Matriz [linha, coluna]; verdadeiro é escuro. A margem clara fica por conta de quem desenha.</returns>
    public static bool[,] Encode(string text)
    {
        var bytes = Encoding.UTF8.GetBytes(text);
        var version = Array.FindIndex(Versions, item => bytes.Length + 2 <= item.Data) + 1;
        if (version == 0) throw new ArgumentException("Texto longo demais para o QR Code.", nameof(text));
        var (capacity, correction) = Versions[version - 1];
        var data = Pack(bytes, capacity);
        var size = 17 + 4 * version;
        var (cells, reserved) = Frame(size, version);
        Place(cells, reserved, [.. data, .. Correction(data, correction)]);

        bool[,]? best = null;
        var lowest = int.MaxValue;
        for (var mask = 0; mask < 8; mask++)
        {
            var candidate = Masked(cells, reserved, mask);
            Format(candidate, mask);
            if (Penalty(candidate) is var penalty && penalty >= lowest) continue;
            (best, lowest) = (candidate, penalty);
        }
        return best!;
    }

    /// <summary>Modo byte (0100), tamanho, texto e o preenchimento padrão 236/17.</summary>
    private static byte[] Pack(byte[] text, int capacity)
    {
        var data = new byte[capacity];
        data[0] = (byte)(0x40 | text.Length >> 4);
        data[1] = (byte)(text.Length << 4);
        for (var i = 0; i < text.Length; i++)
        {
            data[i + 1] |= (byte)(text[i] >> 4);
            data[i + 2] = (byte)(text[i] << 4);
        }
        for (var i = text.Length + 2; i < capacity; i++) data[i] = (byte)((i - text.Length) % 2 == 0 ? 236 : 17);
        return data;
    }

    /// <summary>Bytes de Reed-Solomon no corpo GF(256) do padrão (0x11D).</summary>
    public static byte[] Correction(byte[] data, int count)
    {
        var generator = new byte[count];
        generator[^1] = 1;
        byte root = 1;
        for (var i = 0; i < count; i++)
        {
            for (var j = 0; j < count; j++)
                generator[j] = (byte)(Multiply(generator[j], root) ^ (j + 1 < count ? generator[j + 1] : 0));
            root = Multiply(root, 2);
        }
        var rest = new byte[count];
        foreach (var value in data)
        {
            var factor = (byte)(value ^ rest[0]);
            Array.Copy(rest, 1, rest, 0, count - 1);
            rest[^1] = 0;
            for (var i = 0; i < count; i++) rest[i] ^= Multiply(generator[i], factor);
        }
        return rest;
    }

    private static byte Multiply(byte a, byte b)
    {
        var product = 0;
        for (var bit = 7; bit >= 0; bit--)
            product = product << 1 ^ (product >> 7) * 0x11D ^ (b >> bit & 1) * a;
        return (byte)product;
    }

    private static (bool[,] Cells, bool[,] Reserved) Frame(int size, int version)
    {
        var (cells, reserved) = (new bool[size, size], new bool[size, size]);
        void Set(int row, int column, bool dark)
        {
            if (row < 0 || column < 0 || row >= size || column >= size) return;
            (cells[row, column], reserved[row, column]) = (dark, true);
        }
        for (var i = 0; i < size; i++)
        {
            Set(6, i, i % 2 == 0);
            Set(i, 6, i % 2 == 0);
        }
        foreach (var (row, column) in new[] { (3, 3), (3, size - 4), (size - 4, 3) })
            for (var y = -4; y <= 4; y++)
                for (var x = -4; x <= 4; x++)
                    Set(row + y, column + x, Math.Max(Math.Abs(x), Math.Abs(y)) is not (2 or 4));
        if (version > 1)
            for (var y = -2; y <= 2; y++)
                for (var x = -2; x <= 2; x++)
                    Set(size - 7 + y, size - 7 + x, Math.Max(Math.Abs(x), Math.Abs(y)) != 1);
        Format(reserved, null);
        return (cells, reserved);
    }

    /// <summary>Correção L e máscara, com BCH, nas duas cópias. Sem máscara, só reserva o espaço.</summary>
    private static void Format(bool[,] cells, int? mask)
    {
        var size = cells.GetLength(0);
        var data = 1 << 3 | mask ?? 0;
        var rest = data;
        for (var i = 0; i < 10; i++) rest = rest << 1 ^ (rest >> 9) * 0x537;
        var bits = (data << 10 | rest) ^ 0x5412;
        bool Bit(int i) => mask is null || (bits >> i & 1) == 1;
        for (var i = 0; i < 15; i++)
        {
            var (row, column) = i switch { < 6 => (i, 8), 6 => (7, 8), 7 => (8, 8), 8 => (8, 7), _ => (8, 14 - i) };
            cells[row, column] = Bit(i);
            if (i < 8) cells[8, size - 1 - i] = Bit(i);
            else cells[size - 15 + i, 8] = Bit(i);
        }
        cells[size - 8, 8] = true;
    }

    private static void Place(bool[,] cells, bool[,] reserved, byte[] bytes)
    {
        var size = cells.GetLength(0);
        var bit = 0;
        for (var right = size - 1; right >= 1; right -= 2)
        {
            if (right == 6) right = 5; // A coluna de sincronismo não recebe dados.
            for (var step = 0; step < size; step++)
                for (var j = 0; j < 2; j++)
                {
                    var column = right - j;
                    var row = (right + 1 & 2) == 0 ? size - 1 - step : step;
                    if (reserved[row, column] || bit >= bytes.Length * 8) continue;
                    cells[row, column] = (bytes[bit >> 3] >> 7 - (bit & 7) & 1) == 1;
                    bit++;
                }
        }
    }

    private static bool[,] Masked(bool[,] cells, bool[,] reserved, int mask)
    {
        var result = (bool[,])cells.Clone();
        var size = cells.GetLength(0);
        for (var y = 0; y < size; y++)
            for (var x = 0; x < size; x++)
                if (!reserved[y, x])
                    result[y, x] ^= mask switch
                    {
                        0 => (x + y) % 2 == 0,
                        1 => y % 2 == 0,
                        2 => x % 3 == 0,
                        3 => (x + y) % 3 == 0,
                        4 => (x / 3 + y / 2) % 2 == 0,
                        5 => x * y % 2 + x * y % 3 == 0,
                        6 => (x * y % 2 + x * y % 3) % 2 == 0,
                        _ => ((x + y) % 2 + x * y % 3) % 2 == 0,
                    };
        return result;
    }

    /// <summary>Nota do padrão: evita faixas, blocos e desenhos que confundem o leitor.</summary>
    private static int Penalty(bool[,] cells)
    {
        var size = cells.GetLength(0);
        var (total, dark) = (0, 0);
        for (var a = 0; a < size; a++)
        {
            foreach (var line in new[] { Line(i => cells[a, i]), Line(i => cells[i, a]) })
            {
                var run = 1;
                for (var i = 1; i <= size; i++)
                {
                    if (i < size && line[i] == line[i - 1]) run++;
                    else
                    {
                        if (run >= 5) total += run - 2;
                        run = 1;
                    }
                }
                foreach (var pattern in new[] { "10111010000", "00001011101" })
                    for (var at = line.IndexOf(pattern, StringComparison.Ordinal); at >= 0;
                        at = line.IndexOf(pattern, at + 1, StringComparison.Ordinal)) total += 40;
            }
            for (var b = 0; b < size; b++)
            {
                if (cells[a, b]) dark++;
                if (a + 1 < size && b + 1 < size && cells[a, b] == cells[a + 1, b]
                    && cells[a, b] == cells[a, b + 1] && cells[a, b] == cells[a + 1, b + 1]) total += 3;
            }
        }
        return total + Math.Abs(dark * 20 - size * size * 10) / (size * size) * 10;

        string Line(Func<int, bool> cell) => string.Concat(Enumerable.Range(0, size).Select(i => cell(i) ? '1' : '0'));
    }
}
