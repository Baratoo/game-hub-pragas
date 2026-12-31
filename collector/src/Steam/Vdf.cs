using System.Text;

namespace GameHub.Collector.Steam;

/// <summary>Leitor do formato de texto da Steam: "chave" "valor" ou "chave" { ... }.</summary>
public sealed class Vdf
{
    private readonly Dictionary<string, Vdf> _children = new(StringComparer.OrdinalIgnoreCase);

    public string? Value { get; private init; }
    public IReadOnlyDictionary<string, Vdf> Children => _children;
    public Vdf? this[string key] => _children.GetValueOrDefault(key);

    public static Vdf Parse(string text)
    {
        var root = new Vdf();
        var stack = new Stack<Vdf>([root]);
        string? key = null;
        for (var i = 0; i < text.Length; i++)
        {
            var c = text[i];
            if (c == '"')
            {
                var word = ReadQuoted(text, ref i);
                if (key is null)
                {
                    key = word;
                }
                else
                {
                    stack.Peek()._children[key] = new Vdf { Value = word };
                    key = null;
                }
            }
            else if (c == '{')
            {
                var child = new Vdf();
                stack.Peek()._children[key ?? throw new FormatException("Bloco sem nome.")] = child;
                stack.Push(child);
                key = null;
            }
            else if (c == '}')
            {
                if (stack.Count == 1) throw new FormatException("Bloco fechado a mais.");
                stack.Pop();
            }
        }
        if (stack.Count != 1 || key is not null) throw new FormatException("Arquivo incompleto.");
        return root;
    }

    private static string ReadQuoted(string text, ref int i)
    {
        var word = new StringBuilder();
        for (i++; i < text.Length; i++)
        {
            if (text[i] == '"') return word.ToString();
            if (text[i] == '\\' && i + 1 < text.Length) i++;
            word.Append(text[i]);
        }
        throw new FormatException("Aspas sem fim.");
    }
}
