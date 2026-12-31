using System.Text.Json;
using GameHub.Collector.Library;
using GameHub.Collector.Sessions;
using Microsoft.Data.Sqlite;

namespace GameHub.Collector;

public sealed record PendingSession(PlaySession Session, bool Live);

public sealed record StoreCounts(int Total, int Sent, int Unidentified, int OtherAccounts);

/// <summary>Banco local. Guarda tudo antes de enviar, então nada se perde sem internet.</summary>
public sealed class Store : IDisposable
{
    private readonly SqliteConnection _db;
    private SqliteTransaction? _transaction;

    // Uma sessão só tem conta quando aquele uso da Steam teve uma única conta e ela já
    // aparecia antes de o jogo abrir. Fora disso, fica sem conta e nunca é enviada.
    private const string Owner = """
        (SELECT CASE WHEN COUNT(*) = 1 AND MIN(e.first_seen) <= s.started THEN MIN(e.account) END
         FROM evidence e WHERE e.run = s.run)
        """;

    public Store(string path)
    {
        if (Path.GetDirectoryName(path) is { Length: > 0 } folder) Directory.CreateDirectory(folder);
        _db = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = path, Pooling = false }.ToString());
        try
        {
            _db.Open();
            CreateTables();
        }
        catch
        {
            _db.Dispose(); // Solta o arquivo, para que possa ser recuperado.
            throw;
        }
    }

    private void CreateTables() => Execute("""
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS runs (start INTEGER PRIMARY KEY);
            CREATE TABLE IF NOT EXISTS evidence (
              run INTEGER NOT NULL, account INTEGER NOT NULL, first_seen INTEGER NOT NULL,
              PRIMARY KEY (run, account)
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS sessions (
              app INTEGER NOT NULL, started INTEGER NOT NULL, ended INTEGER NOT NULL,
              approx INTEGER NOT NULL, live INTEGER NOT NULL, run INTEGER NOT NULL,
              sent_ended INTEGER,
              PRIMARY KEY (app, started)
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS install_events (
              time INTEGER NOT NULL, app INTEGER NOT NULL, installed INTEGER NOT NULL,
              PRIMARY KEY (time, app, installed)
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS family_uses (
              account INTEGER NOT NULL, app INTEGER NOT NULL, owner INTEGER NOT NULL, time INTEGER NOT NULL,
              PRIMARY KEY (account, app, time)
            ) WITHOUT ROWID;
            CREATE TABLE IF NOT EXISTS sent_parts (key TEXT PRIMARY KEY, hash TEXT NOT NULL) WITHOUT ROWID;
            """);

    /// <summary>
    /// Abre o banco. Se o arquivo estiver danificado, guarda-o à parte e volta para a cópia diária;
    /// o que faltar é relido dos registros da Steam, e o site ignora o que já tem.
    /// </summary>
    public static Store Open(string path)
    {
        if (TryOpen(path) is { } store) return store;
        var backup = BackupPath(path);
        File.Move(path, path + ".danificado", overwrite: true);
        foreach (var extra in new[] { "-wal", "-shm" }) File.Delete(path + extra);
        if (File.Exists(backup)) File.Copy(backup, path);
        Log.Write("Banco local danificado: recuperado " + (File.Exists(backup) ? "da cópia diária." : "do zero."));
        if (TryOpen(path) is { } recovered) return recovered;
        File.Delete(path);
        foreach (var extra in new[] { "-wal", "-shm" }) File.Delete(path + extra);
        return new Store(path);
    }

    /// <returns>Null só quando o conteúdo está danificado. Outros erros não justificam trocar o arquivo.</returns>
    private static Store? TryOpen(string path)
    {
        Store? store = null;
        try
        {
            store = new Store(path);
            using var command = store.Command("PRAGMA quick_check(1)");
            if (command.ExecuteScalar() is "ok") return store;
        }
        catch (SqliteException error) when (error.SqliteErrorCode is 11 or 26) // CORRUPT, NOTADB
        {
        }
        catch
        {
            store?.Dispose();
            throw;
        }
        store?.Dispose();
        return null;
    }

    private static string BackupPath(string path) => path + ".copia";

    /// <summary>Uma cópia por dia. A anterior só é trocada depois de a nova ficar pronta.</summary>
    public void BackupDaily(DateTimeOffset now)
    {
        var backup = BackupPath(_db.DataSource);
        if (File.Exists(backup) && now - File.GetLastWriteTimeUtc(backup) < TimeSpan.FromDays(1)) return;
        var temporary = backup + ".nova";
        File.Delete(temporary);
        Execute("VACUUM INTO $file", ("$file", temporary));
        File.Move(temporary, backup, overwrite: true);
    }

    /// <summary>Grava tudo ou nada: a posição da leitura nunca se separa das sessões lidas.</summary>
    public void InTransaction(Action action)
    {
        using var transaction = _db.BeginTransaction();
        _transaction = transaction;
        try
        {
            action();
            transaction.Commit();
        }
        finally
        {
            _transaction = null;
        }
    }

    public T? Get<T>(string key)
    {
        using var command = Command("SELECT value FROM meta WHERE key = $key", ("$key", key));
        return command.ExecuteScalar() is string json ? JsonSerializer.Deserialize<T>(json) : default;
    }

    public void Set<T>(string key, T value) =>
        Execute("INSERT INTO meta VALUES ($key, $value) ON CONFLICT DO UPDATE SET value = excluded.value",
            ("$key", key), ("$value", JsonSerializer.Serialize(value)));

    public void Remove(string key) => Execute("DELETE FROM meta WHERE key = $key", ("$key", key));

    public void AddRun(long start) =>
        Execute("INSERT OR IGNORE INTO runs VALUES ($start)", ("$start", start));

    public void AddEvidence(long time, uint account) => Execute("""
        INSERT INTO evidence VALUES (
          COALESCE((SELECT MAX(start) FROM runs WHERE start <= $time + $margin), 0), $account, $time)
        ON CONFLICT DO UPDATE SET first_seen = MIN(first_seen, excluded.first_seen)
        """, ("$time", time), ("$margin", AccountEvidence.RunMargin), ("$account", (long)account));

    /// <summary>Recusa uma sessão que cruza outra já guardada do mesmo jogo.</summary>
    public void SaveSession(PlaySession session, bool live) => Execute("""
        INSERT INTO sessions (app, started, ended, approx, live, run)
        SELECT $app, $start, $end, $approx, $live, $run
        WHERE NOT EXISTS (SELECT 1 FROM sessions
          WHERE app = $app AND started <> $start AND started < $end AND ended > $start)
        ON CONFLICT DO UPDATE SET ended = excluded.ended, approx = excluded.approx
        WHERE excluded.ended > ended
        """, ("$app", (long)session.AppId), ("$start", session.Start), ("$end", session.End),
        ("$approx", session.EndApprox), ("$live", live), ("$run", session.Run));

    public List<PlaySession> SessionsOf(uint account) =>
        Query($"SELECT app, started, ended, approx, run, live FROM sessions s WHERE {Owner} = $account", account)
            .Select(item => item.Session).ToList();

    public List<PendingSession> Pending(uint account) => Query($"""
        SELECT app, started, ended, approx, run, live FROM sessions s
        WHERE (sent_ended IS NULL OR sent_ended <> ended) AND {Owner} = $account
        ORDER BY started
        """, account);

    private List<PendingSession> Query(string sql, uint account)
    {
        using var command = Command(sql, ("$account", (long)account));
        using var reader = command.ExecuteReader();
        var list = new List<PendingSession>();
        while (reader.Read())
        {
            var session = new PlaySession((uint)reader.GetInt64(0), reader.GetInt64(1), reader.GetInt64(2),
                reader.GetBoolean(3), reader.GetInt64(4));
            list.Add(new(session, reader.GetBoolean(5)));
        }
        return list;
    }

    public void MarkSent(IEnumerable<PlaySession> sessions) => InTransaction(() =>
    {
        foreach (var s in sessions)
            Execute("UPDATE sessions SET sent_ended = $end WHERE app = $app AND started = $start",
                ("$end", s.End), ("$app", (long)s.AppId), ("$start", s.Start));
    });

    /// <summary>Depois de conectar de novo, oferece tudo outra vez; o servidor ignora o que já tem.</summary>
    public void ResetSent() => Execute("UPDATE sessions SET sent_ended = NULL; DELETE FROM sent_parts");

    public void AddInstallEvents(IEnumerable<InstallEvent> events)
    {
        foreach (var item in events)
            Execute("INSERT OR IGNORE INTO install_events VALUES ($time, $app, $installed)",
                ("$time", item.Time), ("$app", (long)item.AppId), ("$installed", item.Installed));
    }

    public List<InstallEvent> InstallEvents(int limit) => Read(
        "SELECT app, installed, time FROM install_events ORDER BY time DESC, app, installed LIMIT $limit",
        reader => new InstallEvent((uint)reader.GetInt64(0), reader.GetBoolean(1), reader.GetInt64(2)), ("$limit", limit));

    public void AddFamilyUses(IEnumerable<FamilyUse> uses)
    {
        foreach (var use in uses)
            Execute("INSERT OR IGNORE INTO family_uses VALUES ($account, $app, $owner, $time)",
                ("$account", (long)use.Account), ("$app", (long)use.AppId), ("$owner", (long)use.Owner), ("$time", use.Time));
    }

    public List<FamilyUse> FamilyUses(uint account) => Read(
        "SELECT account, app, owner, time FROM family_uses WHERE account = $account",
        reader => new FamilyUse((uint)reader.GetInt64(0), (uint)reader.GetInt64(1), (uint)reader.GetInt64(2), reader.GetInt64(3)),
        ("$account", (long)account));

    public string? SentHash(string key)
    {
        using var command = Command("SELECT hash FROM sent_parts WHERE key = $key", ("$key", key));
        return command.ExecuteScalar() as string;
    }

    public void MarkPart(LocalPart part) => Execute(
        "INSERT INTO sent_parts VALUES ($key, $hash) ON CONFLICT DO UPDATE SET hash = excluded.hash",
        ("$key", part.Key), ("$hash", part.Hash));

    public List<uint> SentWorkshopApps() => Read(
        "SELECT CAST(SUBSTR(key, 10) AS INTEGER) FROM sent_parts WHERE key LIKE 'workshop:%'",
        reader => (uint)reader.GetInt64(0));

    private List<T> Read<T>(string sql, Func<SqliteDataReader, T> map, params (string, object)[] parameters)
    {
        using var command = Command(sql, parameters);
        using var reader = command.ExecuteReader();
        var list = new List<T>();
        while (reader.Read()) list.Add(map(reader));
        return list;
    }

    public StoreCounts Count(uint account)
    {
        using var command = Command($"""
            SELECT COUNT(*), COUNT(CASE WHEN owner = $account THEN sent_ended END),
                   COUNT(CASE WHEN owner IS NULL THEN 1 END), COUNT(CASE WHEN owner <> $account THEN 1 END)
            FROM (SELECT s.sent_ended, {Owner} AS owner FROM sessions s)
            """, ("$account", (long)account));
        using var reader = command.ExecuteReader();
        reader.Read();
        return new(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2), reader.GetInt32(3));
    }

    private void Execute(string sql, params (string, object)[] parameters)
    {
        using var command = Command(sql, parameters);
        command.ExecuteNonQuery();
    }

    private SqliteCommand Command(string sql, params (string Name, object Value)[] parameters)
    {
        var command = _db.CreateCommand();
        command.CommandText = sql;
        command.Transaction = _transaction;
        foreach (var (name, value) in parameters) command.Parameters.AddWithValue(name, value);
        return command;
    }

    public void Dispose() => _db.Dispose();
}
