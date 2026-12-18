"""在两个临时 SQLite 库中演练一次分页回滚和一次命令重投。"""

import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


SOURCE = "wecom:demo"
PAGE = [
    (SOURCE, "m17", 17, "收到", None),
    (SOURCE, "m18", 18, "按原筛选复测，导出仍少 17 行", "m10"),
]


def initialize(sender: sqlite3.Connection, worker: sqlite3.Connection) -> None:
    sender.executescript("""
        CREATE TABLE source_cursor (source TEXT PRIMARY KEY, seq INTEGER NOT NULL);
        CREATE TABLE inbox_event (
            source TEXT, msgid TEXT, seq INTEGER, body TEXT, parent TEXT,
            PRIMARY KEY (source, msgid)
        );
        CREATE TABLE binding (source TEXT, msgid TEXT, ticket TEXT, PRIMARY KEY (source, msgid, ticket));
        CREATE TABLE evidence_link (source TEXT, msgid TEXT, ticket TEXT, PRIMARY KEY (source, msgid, ticket));
        CREATE TABLE approval (id TEXT PRIMARY KEY, ticket TEXT, approver TEXT);
        CREATE TABLE outbox (command_key TEXT PRIMARY KEY, approval_id TEXT, sent INTEGER DEFAULT 0);
        INSERT INTO source_cursor VALUES ('wecom:demo', 16);
        INSERT INTO binding VALUES ('wecom:demo', 'm10', 'CSV-218');
    """)
    worker.executescript("""
        CREATE TABLE receipt (command_key TEXT PRIMARY KEY, deliveries INTEGER NOT NULL);
        CREATE TABLE csv_check (ticket TEXT NOT NULL);
    """)


def write_page(sender: sqlite3.Connection) -> None:
    """事务由调用方提交，消息与游标共用一次提交。"""
    sender.executemany(
        "INSERT INTO inbox_event VALUES (?, ?, ?, ?, ?) ON CONFLICT(source, msgid) DO NOTHING",
        PAGE,
    )
    max_seq = max(row[2] for row in PAGE)
    sender.execute("UPDATE source_cursor SET seq = MAX(seq, ?) WHERE source = ?", (max_seq, SOURCE))


def link_confirmed_reply(sender: sqlite3.Connection, msgid: str) -> None:
    """演练已核实回复仍在复核同一项 CSV 导出，沿其父消息的唯一绑定补证。"""
    sender.execute("""
        INSERT INTO evidence_link (source, msgid, ticket)
        SELECT e.source, e.msgid, MIN(b.ticket) FROM inbox_event e
        JOIN binding b ON b.source = e.source AND b.msgid = e.parent
        WHERE e.source = ? AND e.msgid = ?
        GROUP BY e.source, e.msgid HAVING COUNT(*) = 1
        ON CONFLICT(source, msgid, ticket) DO NOTHING
    """, (SOURCE, msgid))


def approve_csv_check(sender: sqlite3.Connection) -> None:
    """演练操作者明确批准核查，A1 标识这一次审批。"""
    with sender:
        sender.execute("INSERT INTO approval VALUES ('A1', 'CSV-218', 'operator')")
        sender.execute("INSERT INTO outbox (command_key, approval_id) VALUES ('A1:verify-csv', 'A1')")


def deliver_pending(sender: sqlite3.Connection, worker: sqlite3.Connection) -> str:
    key, ticket = sender.execute("""
        SELECT o.command_key, a.ticket FROM outbox o
        JOIN approval a ON a.id = o.approval_id WHERE o.sent = 0
    """).fetchone()
    with worker:
        first = worker.execute(
            "INSERT INTO receipt VALUES (?, 1) ON CONFLICT(command_key) DO NOTHING", (key,)
        )
        if first.rowcount == 1:
            worker.execute("INSERT INTO csv_check VALUES (?)", (ticket,))
        else:
            worker.execute("UPDATE receipt SET deliveries = deliveries + 1 WHERE command_key = ?", (key,))
    return key


def intake_counts(sender: sqlite3.Connection) -> tuple[int, int]:
    return sender.execute("""
        SELECT (SELECT COUNT(*) FROM inbox_event WHERE source = ?), seq
        FROM source_cursor WHERE source = ?
    """, (SOURCE, SOURCE)).fetchone()


def replay(directory: Path) -> None:
    sender_file = directory / "sender.db"
    worker_file = directory / "worker.db"
    with closing(sqlite3.connect(sender_file)) as sender, closing(sqlite3.connect(worker_file)) as worker:
        initialize(sender, worker)
        write_page(sender)
        assert sender.in_transaction
        # 关闭未提交的连接，模拟收完一页、提交前中断。

    with closing(sqlite3.connect(sender_file)) as sender, closing(sqlite3.connect(worker_file)) as worker:
        assert intake_counts(sender) == (0, 16)
        print("页提交前中断 → 原件 0，游标 16")
        for _ in range(2):
            with sender:
                write_page(sender)
        assert intake_counts(sender) == (2, 18)
        with sender:
            link_confirmed_reply(sender, "m18")
            link_confirmed_reply(sender, "m18")
        assert sender.execute("SELECT msgid, ticket FROM evidence_link").fetchall() == [("m18", "CSV-218")]
        assert sender.execute("SELECT COUNT(*) FROM outbox").fetchone() == (0,)
        print("整页重读 → 原件 2，游标 18，m18 关联 CSV-218，派工 0")
        approve_csv_check(sender)
        first_key = deliver_pending(sender, worker)
        assert worker.execute("SELECT ticket FROM csv_check").fetchall() == [("CSV-218",)]
        assert sender.execute("SELECT sent FROM outbox").fetchall() == [(0,)]
        print("审批 A1 后首次送达 → Worker 已记 1 次核查，发送方回执待记")
        # Worker 已提交，发送方此时重启，发件箱仍显示待发送。

    with closing(sqlite3.connect(sender_file)) as sender, closing(sqlite3.connect(worker_file)) as worker:
        second_key = deliver_pending(sender, worker)
        assert first_key == second_key == "A1:verify-csv"
        with sender:
            sender.execute("UPDATE outbox SET sent = 1 WHERE command_key = ?", (second_key,))
        assert worker.execute("SELECT command_key, deliveries FROM receipt").fetchall() == [(second_key, 2)]
        assert worker.execute("SELECT ticket FROM csv_check").fetchall() == [("CSV-218",)]
        assert sender.execute("SELECT COUNT(*) FROM outbox WHERE sent = 0").fetchone() == (0,)
        print("重启后重投 → 同一命令送达 2 次，本地核查 1 次，待发送 0")


if __name__ == "__main__":
    with TemporaryDirectory() as temp_dir:
        replay(Path(temp_dir))
