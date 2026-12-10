CREATE SCHEMA IF NOT EXISTS routing_sdk_example;
SET search_path TO routing_sdk_example;

CREATE TABLE IF NOT EXISTS events (
  id text PRIMARY KEY, thread text NOT NULL, seq integer NOT NULL, body text NOT NULL,
  UNIQUE (thread, seq)
);
CREATE TABLE IF NOT EXISTS matters (
  id text PRIMARY KEY, title text NOT NULL, acceptance text NOT NULL
);
CREATE TABLE IF NOT EXISTS receipts (
  run_id text NOT NULL, event_id text REFERENCES events NOT NULL,
  evidence_id text REFERENCES events NOT NULL,
  PRIMARY KEY (run_id, event_id)
);
CREATE TABLE IF NOT EXISTS matter_events (
  run_id text NOT NULL, event_id text NOT NULL, matter_id text REFERENCES matters NOT NULL,
  PRIMARY KEY (run_id, event_id, matter_id),
  FOREIGN KEY (run_id, event_id) REFERENCES receipts
);

INSERT INTO events VALUES
  ('e41', 'dm-1', 1, '瀑布图和时间轴我来联调，先把查询协议对齐。'),
  ('e42', 'dm-1', 2, '需要等其他验收项修完再开始吗？'),
  ('e43', 'dm-1', 3, '不用，直接开始搞这块。'),
  ('e44', 'group-2', 1, '筛选按钮的交互稿已经更新了。')
ON CONFLICT DO NOTHING;
INSERT INTO matters VALUES
  ('M17', '瀑布图与时间轴联调', '前后端对齐查询协议。'),
  ('M52', '查询下钻与耗时过滤', '点击耗时区间后列表正确过滤。')
ON CONFLICT DO NOTHING;
