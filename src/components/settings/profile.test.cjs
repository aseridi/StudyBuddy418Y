const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const ts = require('typescript')

function load(filename, imports = {}) {
  const source = fs.readFileSync(filename, 'utf8')
  const output = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText
  const module = { exports: {} }
  vm.runInNewContext(output, {
    module, exports: module.exports, console,
    require(name) {
      if (!(name in imports)) throw new Error(`Unexpected import: ${name}`)
      return imports[name]
    },
  }, { filename })
  return module.exports
}

const validation = load(path.join(__dirname, 'profile-validation.ts'))
const valid = { full_name: 'Muhammad Husnain', current_semester: 'Fall 2026', timezone: 'America/New_York' }

test('profile validation rejects malformed values', () => {
  for (const body of [null, [], 'profile', {}, { ...valid, full_name: ' ' },
    { ...valid, full_name: 'a'.repeat(101) }, { ...valid, current_semester: 42 },
    { ...valid, current_semester: 'a'.repeat(101) }, { ...valid, timezone: 'Invalid/Zone' },
    { ...valid, timezone: '' }, { ...valid, timezone: null }]) {
    assert.equal(typeof validation.validateProfile(body).error, 'string')
  }
})

test('normalizes names, permits an empty semester, and preserves valid existing time zones', () => {
  const result = validation.validateProfile({ ...valid, full_name: '  Muhammad   Husnain ', current_semester: ' ', timezone: 'Asia/Karachi', id: 'another-user' })
  assert.equal(JSON.stringify(result.values), JSON.stringify({ full_name: 'Muhammad Husnain', current_semester: '', timezone: 'Asia/Karachi' }))
})

function route({ user = { id: 'signed-in-user' }, authError = null, row = valid, dbError = null } = {}) {
  const calls = []
  const query = {
    update(values) { calls.push(['update', values]); return this },
    eq(column, value) { calls.push(['eq', column, value]); return this },
    select() { return this },
    async maybeSingle() { return { data: row, error: dbError } },
  }
  const { PUT } = load(path.resolve(__dirname, '../../app/api/profile/route.ts'), {
    'next/server': { NextResponse: { json: (body, options) => ({ body, status: options?.status ?? 200 }) } },
    '@/lib/supabase/server': { createClient: async () => ({
      auth: { getUser: async () => ({ data: { user }, error: authError }) },
      from(table) { calls.push(['from', table]); return query },
    }) },
    '@/components/settings/profile-validation': validation,
  })
  return { PUT, calls }
}

test('unauthenticated requests never access profiles', async () => {
  for (const options of [{ user: null }, { authError: { message: 'Expired' } }]) {
    const { PUT, calls } = route(options)
    assert.equal((await PUT({ json: async () => valid })).status, 401)
    assert.equal(calls.length, 0)
  }
})

test('malformed JSON and invalid fields do not update the database', async () => {
  for (const json of [async () => { throw new Error('Invalid JSON') }, async () => ({ ...valid, full_name: 42 })]) {
    const { PUT, calls } = route()
    assert.equal((await PUT({ json })).status, 400)
    assert.equal(calls.length, 0)
  }
})

test('updates only allowed fields belonging to the authenticated user', async () => {
  const { PUT, calls } = route()
  const response = await PUT({ json: async () => ({ ...valid, current_semester: '', id: 'victim', email: 'other@example.com', notification_preferences: { enabled: false } }) })
  assert.equal(response.status, 200)
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['from', 'profiles'],
    ['update', { full_name: valid.full_name, current_semester: null, timezone: valid.timezone }],
    ['eq', 'id', 'signed-in-user'],
  ]))
})

test('a missing profile returns 404', async () => {
  const { PUT } = route({ row: null })
  assert.equal((await PUT({ json: async () => valid })).status, 404)
})

test('database errors return a safe retry message', async () => {
  const { PUT } = route({ dbError: { message: 'Database detail' } })
  const response = await PUT({ json: async () => valid })
  assert.equal(response.status, 500)
  assert.ok(!response.body.error.includes('Database detail'))
})
