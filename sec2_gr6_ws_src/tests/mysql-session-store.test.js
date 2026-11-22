const assert = require('node:assert/strict');
const test = require('node:test');
const { MySQLSessionStore } = require('../src/db/mysql-session-store');

test('MySQL session store writes, reads, touches, and destroys session data', async () => {
  const rows = new Map();
  const pool = {
    async execute(sql, values) {
      if (sql.includes('INSERT INTO app_sessions')) {
        rows.set(values[0], { expires_at: values[1], session_data: values[2] });
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes('SELECT session_data')) {
        assert.match(sql, /expires_at > UTC_TIMESTAMP\(3\)/);
        assert.doesNotMatch(sql, /UTC_TIMESTAMP\(3\)\+/);
        const row = rows.get(values[0]);
        return [row ? [{ session_data: row.session_data }] : [], []];
      }
      if (sql.includes('UPDATE app_sessions')) {
        const row = rows.get(values[1]);
        if (row) row.expires_at = values[0];
        return [{ affectedRows: row ? 1 : 0 }, []];
      }
      if (sql.includes('DELETE FROM app_sessions WHERE session_id')) {
        rows.delete(values[0]);
        return [{ affectedRows: 1 }, []];
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    }
  };
  const store = new MySQLSessionStore(pool);
  const sessionData = {
    memberId: 4,
    cookie: { expires: new Date(Date.now() + 60_000).toISOString() }
  };
  const callStore = (method, ...args) => new Promise((resolve, reject) => {
    store[method](...args, (error, value) => error ? reject(error) : resolve(value));
  });

  await callStore('set', 'session-1', sessionData);
  assert.deepEqual(await callStore('get', 'session-1'), sessionData);
  await callStore('touch', 'session-1', sessionData);
  assert.equal(rows.has('session-1'), true);
  await callStore('destroy', 'session-1');
  assert.equal(await callStore('get', 'session-1'), null);
});
